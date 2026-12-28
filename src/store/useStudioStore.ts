import { create } from 'zustand';
import {
  AspectRatio,
  BackgroundBlendMode,
  BrushStyle,
  CarouselProject,
  CutoutElement,
  DensityMode,
  DrawingElement,
  FilmFilter,
  MediaAsset,
  OrnamentLevel,
  PhotoFrameElement,
  PhotoFrameVariant,
  PhotoSlot,
  QuoteMoodId,
  SceneElement,
  SLIDE_WIDTH,
  StickerElement,
  StickerVariant,
  TextElement,
  TextVariant,
  ThemeId,
  WidgetElement,
  WidgetVariant,
} from '../types/scene';
import {
  createUniqueCalloutDeck,
  createUniqueCaptionDeck,
  createUniqueQuoteDeck,
  QUOTE_MOOD_PACKS,
} from '../data/quotes';
import { decodeUniversalImageFile, isSupportedImageFile } from '../utils/imageImport';
import {
  computeRectOverlapRatio,
  countForegroundPhotoSlots,
  createExtraPhotoFramesForOverflow,
  generateThemeProject,
  getSlotTargetBounds,
  SCENIC_BG_PRESETS,
  ScenicBgPresetId,
  solveOptimalSlideCountForTargetSlots,
} from '../templates/blueprintEngine';
import { THEME_DEFINITIONS } from '../templates/themes';
import { hasSynthesizedOrnamentLayers, synthesizeThemeOrnaments } from '../templates/ornamentEngine';
import {
  analyzeImageFromUrl,
  AutoFillMode,
  comparePhotoNamesNatural,
  computeSmartAssignments,
  estimateSlotAspectRatio,
} from '../utils/colorAnalysis';
import { generateDemoMediaAssets } from '../utils/demoPhotos';
import { getSlideHeight } from '../utils/geometry';
import {
  bakeRotatedImageBlob,
  detectVisualOrientationLocal,
  extractPhotoDateTaken,
  OrientationSuggestion,
  QuarterRotation,
} from '../utils/orientation';
import {
  deleteMediaRecord,
  loadAllUserMedia,
  loadProjectAutoDraft,
  loadProjectSyncMirror,
  parseProjectBundle,
  saveMediaRecord,
  saveProjectAutoDraft,
  saveProjectSyncMirror,
  serializeProjectBundle,
} from '../utils/storage';

export type LeftTab = 'photos' | 'frames' | 'widgets' | 'stickers' | 'themes';

const MAX_HISTORY = 50;

// In-memory Blob registry (kept outside Zustand reactive tree so undo/redo stays ultra-fast)
const mediaBlobRegistry = new Map<string, Blob>();
let activeInitPromise: Promise<void> | null = null;

export function getMediaBlob(id: string): Blob | undefined {
  return mediaBlobRegistry.get(id);
}

let autoSaveTimer: number | null = null;
let pendingAutoSaveProject: CarouselProject | null = null;
let flushListenerAttached = false;

function ensureBeforeUnloadFlush() {
  if (flushListenerAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  flushListenerAttached = true;
  const flushNow = () => {
    if (!pendingAutoSaveProject) return;
    saveProjectSyncMirror(pendingAutoSaveProject);
    saveProjectAutoDraft(pendingAutoSaveProject).catch(() => {});
  };
  window.addEventListener('beforeunload', flushNow);
  window.addEventListener('pagehide', flushNow);
}

function scheduleAutoSave(project: CarouselProject) {
  ensureBeforeUnloadFlush();
  pendingAutoSaveProject = project;
  // 1. Instant 0ms synchronous localStorage mirror -> immune to Ctrl+R / hard refresh!
  saveProjectSyncMirror(project);
  // Immediately mark saved state so UI badge reflects instant local persistence
  try {
    useStudioStore.setState({ lastSavedAt: Date.now() });
  } catch {
    // Store may still be initializing
  }
  // 2. Fast 180ms IndexedDB durability write
  if (autoSaveTimer !== null) {
    window.clearTimeout(autoSaveTimer);
  }
  autoSaveTimer = window.setTimeout(() => {
    const snapshot = pendingAutoSaveProject ?? project;
    saveProjectAutoDraft(snapshot)
      .then(() => {
        useStudioStore.setState({ lastSavedAt: Date.now() });
      })
      .catch(() => {
        // Ignore silent quota errors in private browsing
      });
  }, 180);
}

function cloneProject(p: CarouselProject): CarouselProject {
  return JSON.parse(JSON.stringify(p)) as CarouselProject;
}

export interface StudioState {
  initialized: boolean;
  project: CarouselProject;
  past: CarouselProject[];
  future: CarouselProject[];
  mediaMap: Record<string, MediaAsset>;

  // Editor UI state
  selectedId: string | null;
  selectedSlotIndex: number; // 0..n for photoFrame, -1 for background, -2 for cutout
  swapSource: { elementId: string; slotIndex: number } | null;
  cropTarget: { elementId: string; slotIndex: number } | null;
  isLayoutLocked: boolean;
  showSeamGuides: boolean;
  zoom: number;
  activeSlideIndex: number;
  activeLeftTab: LeftTab;
  showPreviewModal: boolean;
  showExportModal: boolean;
  showOrientationModal: boolean;
  showContactSheet: boolean;
  contactSheetMode: 'grid' | 'similar';
  selectedMediaIds: string[];
  uploadProgress: { active: boolean; current: number; total: number; label: string } | null;
  orientationSuggestions: Record<string, OrientationSuggestion>;
  isScanningOrientation: boolean;
  keepScenicBackgrounds: boolean;
  avoidSimilarNeighbors: boolean;
  lastSavedAt: number | null;
  activeScenicPreset: ScenicBgPresetId;
  isBrushMode: boolean;
  brushStyle: BrushStyle;
  brushColor: string;
  brushWidth: number;
  aiCutoutStatus: { busy: boolean; progress: number; label: string } | null;
  toast: { id: number; text: string; tone: 'info' | 'success' | 'error' } | null;

  // Lifecycle & persistence
  initialize: () => Promise<void>;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;

  // History
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Project-level actions
  switchTheme: (themeId: ThemeId, preserveUserPhotos?: boolean) => void;
  setSlideCount: (count: number) => void;
  setAspectRatio: (ratio: AspectRatio) => void;
  setDensity: (density: DensityMode) => void;
  setCustomSlotTarget: (target: number | null) => void;
  toggleSlideLock: (slideIndex: number) => void;
  setAvoidSimilarNeighbors: (avoid: boolean) => void;
  setOrnamentLevel: (level: OrnamentLevel) => void;
  setGlobalFilter: (filter: FilmFilter) => void;
  setAllBackgroundBlendMode: (mode: 'hybrid' | BackgroundBlendMode) => void;
  setKeepScenicBackgrounds: (keep: boolean) => void;
  applyScenicBackgroundPreset: (presetId: ScenicBgPresetId) => void;
  fitSlotsToUserPhotos: (mode?: AutoFillMode) => void;
  autoFitFramesToPhotos: (targetElementId?: string) => number;
  setAllSlotsFitMode: (mode: 'cover' | 'contain' | 'editorial-mat') => void;
  applyQuoteMoodPack: (mood: QuoteMoodId) => void;
  setPaperGrainOpacity: (val: number) => void;
  setCrumpledPaperOpacity: (val: number) => void;
  setProjectName: (name: string) => void;

  // Brush Mode
  setBrushMode: (active: boolean) => void;
  setBrushStyle: (style: BrushStyle) => void;
  setBrushColor: (color: string) => void;
  setBrushWidth: (width: number) => void;
  addDrawingStroke: (rawPoints: Array<{ x: number; y: number }>) => void;

  // Selection & Viewport
  selectElement: (id: string | null, slotIndex?: number) => void;
  setSwapSource: (source: { elementId: string; slotIndex: number } | null) => void;
  setCropTarget: (target: { elementId: string; slotIndex: number } | null) => void;
  setLayoutLocked: (locked: boolean) => void;
  setShowSeamGuides: (show: boolean) => void;
  setZoom: (zoom: number) => void;
  setActiveSlideIndex: (idx: number) => void;
  setActiveLeftTab: (tab: LeftTab) => void;
  setShowPreviewModal: (open: boolean) => void;
  setShowExportModal: (open: boolean) => void;
  setShowOrientationModal: (open: boolean) => void;
  setShowContactSheet: (open: boolean) => void;
  openContactSheetSimilar: () => void;
  setContactSheetMode: (mode: 'grid' | 'similar') => void;
  setSelectedMediaIds: (ids: string[]) => void;
  clearSelectedMediaIds: () => void;
  setOrientationSuggestions: (updates: Record<string, OrientationSuggestion>, replace?: boolean) => void;
  dismissOrientationSuggestion: (mediaId: string) => void;
  runLocalOrientationScan: (mediaIds?: string[]) => Promise<number>;
  rotateMediaAsset: (mediaId: string, deltaDeg: QuarterRotation) => Promise<void>;
  applyBatchOrientationFixes: (fixes: Array<{ mediaId: string; rotation: QuarterRotation }>) => Promise<number>;

  // Element editing
  updateElement: (id: string, patch: Partial<SceneElement>, recordHistory?: boolean) => void;
  updatePhotoSlot: (elementId: string, slotIndex: number, patch: Partial<PhotoSlot>, recordHistory?: boolean) => void;
  assignMediaToSlot: (elementId: string, slotIndex: number, mediaId: string | null) => void;
  swapPhotoSlots: (fromElId: string, fromSlotIdx: number, toElId: string, toSlotIdx: number) => void;
  reorderLayer: (id: string, direction: 'front' | 'forward' | 'backward' | 'back') => void;
  duplicateElement: (id: string) => void;
  deleteElement: (id: string) => void;
  nudgeElementAcrossSeam: (id: string) => void;

  // Add new scrapbook components onto current active slide
  addPhotoFrame: (variant: PhotoFrameVariant) => void;
  addWidget: (variant: WidgetVariant) => void;
  addText: (variant: TextVariant) => void;
  addSticker: (variant: StickerVariant) => void;
  addCutoutElement: (mediaId: string | null, targetSlide?: number) => void;

  // Bulk photo management
  uploadUserFiles: (files: FileList | File[]) => Promise<number>;
  removeUserMedia: (mediaId: string) => Promise<void>;
  removeUserMediaBatch: (mediaIds: string[]) => Promise<number>;
  smartAutoFill: (mode: AutoFillMode, options?: { onlyEmpty?: boolean; includeBackgrounds?: boolean }) => void;
  clearAllPhotoSlots: () => void;
  restoreDemoPhotos: () => void;
  registerCutoutMedia: (asset: MediaAsset, blob: Blob) => Promise<void>;
  setAiCutoutStatus: (status: { busy: boolean; progress: number; label: string } | null) => void;

  // Portable Project File Export / Import
  exportProjectJson: () => Promise<string>;
  importProjectJson: (jsonText: string) => Promise<void>;
}

const initialProject = generateThemeProject('snapcore', 20, '4:5', 'balanced', { fillWithDemo: true });

export const useStudioStore = create<StudioState>((set, get) => ({
  initialized: false,
  project: initialProject,
  past: [],
  future: [],
  mediaMap: {},

  selectedId: null,
  selectedSlotIndex: 0,
  swapSource: null,
  cropTarget: null,
  isLayoutLocked: false,
  showSeamGuides: true,
  zoom: 0.42,
  activeSlideIndex: 0,
  activeLeftTab: 'photos',
  showPreviewModal: false,
  showExportModal: false,
  showOrientationModal: false,
  showContactSheet: false,
  contactSheetMode: 'grid',
  selectedMediaIds: [],
  uploadProgress: null,
  orientationSuggestions: {},
  isScanningOrientation: false,
  keepScenicBackgrounds: true,
  avoidSimilarNeighbors: true,
  lastSavedAt: null,
  activeScenicPreset: 'alpine-snow',
  isBrushMode: false,
  brushStyle: 'chalk',
  brushColor: '#93e5f8',
  brushWidth: 11,
  aiCutoutStatus: null,
  toast: null,

  notify: (text, tone = 'info') => {
    const id = Date.now();
    set({ toast: { id, text, tone } });
    window.setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3400);
  },

  clearToast: () => set({ toast: null }),

  initialize: async () => {
    if (get().initialized) return;
    if (activeInitPromise) return activeInitPromise;

    activeInitPromise = (async () => {
      const map: Record<string, MediaAsset> = {};
      try {
        const demoAssets = generateDemoMediaAssets();
        for (const a of demoAssets) {
          map[a.id] = a;
        }
      } catch (err) {
        console.warn('[ScrapDeck] Demo media generator skipped:', err);
      }

      try {
        const { assets: userAssets, blobs } = await loadAllUserMedia();
        for (const a of userAssets) {
          map[a.id] = a;
        }
        blobs.forEach((b, k) => mediaBlobRegistry.set(k, b));

        // Compare IndexedDB draft vs synchronous localStorage mirror — ALWAYS restore the newest version!
        const [idbDraft, syncDraft] = await Promise.all([
          loadProjectAutoDraft().catch(() => null),
          Promise.resolve(loadProjectSyncMirror()),
        ]);
        const savedDraft =
          idbDraft && syncDraft
            ? (syncDraft.updatedAt ?? 0) >= (idbDraft.updatedAt ?? 0)
              ? syncDraft
              : idbDraft
            : syncDraft ?? idbDraft;

        // Non-blocking background visualHash backfill for photos uploaded before dHash existed
        const missingHashes = userAssets.filter((a) => !a.isCutout && !a.visualHash);
        if (missingHashes.length > 0 && typeof document !== 'undefined') {
          void (async () => {
            const updates: Record<string, MediaAsset> = {};
            for (let i = 0; i < missingHashes.length; i++) {
              const a = missingHashes[i];
              try {
                const { visualHash, sharpnessScore } = await analyzeImageFromUrl(a.url);
                if (!visualHash) continue;
                const patched: MediaAsset = { ...a, visualHash, sharpnessScore };
                updates[a.id] = patched;
                const blob = mediaBlobRegistry.get(a.id);
                if (blob) {
                  await saveMediaRecord(patched, blob).catch(() => {});
                }
                if (Object.keys(updates).length % 8 === 0) {
                  const batch = { ...updates };
                  set((s) => ({ mediaMap: { ...s.mediaMap, ...batch } }));
                }
              } catch {
                // Skip unreadable asset silently
              }
            }
            if (Object.keys(updates).length > 0) {
              set((s) => ({ mediaMap: { ...s.mediaMap, ...updates } }));
            }
          })();
        }

        if (savedDraft && Array.isArray(savedDraft.elements) && savedDraft.elements.length > 0) {
          const slideH = getSlideHeight(savedDraft.aspectRatio ?? '4:5');
          const hydratedElements = hasSynthesizedOrnamentLayers(savedDraft.elements)
            ? savedDraft.elements
            : synthesizeThemeOrnaments(
                savedDraft.elements,
                savedDraft.themeId ?? 'snapcore',
                savedDraft.slideCount ?? 20,
                slideH,
                savedDraft.quoteMood ?? THEME_DEFINITIONS[savedDraft.themeId ?? 'snapcore']?.defaultQuoteMood ?? 'hangout'
              );
          const normalizedDraft: CarouselProject = {
            ...savedDraft,
            elements: hydratedElements,
            ornamentLevel: savedDraft.ornamentLevel ?? 'rich',
            crumpledPaperOpacity: savedDraft.crumpledPaperOpacity ?? 0,
            lockedSlides: Array.isArray(savedDraft.lockedSlides) ? savedDraft.lockedSlides : [],
          };
          set({ mediaMap: map, project: normalizedDraft, initialized: true, lastSavedAt: normalizedDraft.updatedAt });
          return;
        }
      } catch {
        // Fallback cleanly to fresh default template with demo visuals
      }

      set({ mediaMap: map, initialized: true });
    })();

    try {
      await activeInitPromise;
    } finally {
      activeInitPromise = null;
    }
  },

  pushHistory: () => {
    const { project, past } = get();
    const nextPast = [...past.slice(-(MAX_HISTORY - 1)), cloneProject(project)];
    set({ past: nextPast, future: [] });
  },

  undo: () => {
    const { past, future, project } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    set({
      project: previous,
      past: past.slice(0, -1),
      future: [cloneProject(project), ...future.slice(0, MAX_HISTORY - 1)],
      selectedId: null,
    });
    scheduleAutoSave(previous);
  },

  redo: () => {
    const { past, future, project } = get();
    if (future.length === 0) return;
    const next = future[0];
    set({
      project: next,
      past: [...past, cloneProject(project)],
      future: future.slice(1),
      selectedId: null,
    });
    scheduleAutoSave(next);
  },

  switchTheme: (themeId, preserveUserPhotos = true) => {
    const state = get();
    state.pushHistory();
    const prevProject = state.project;
    const lockedList = (prevProject.lockedSlides ?? []).filter((s) => s >= 0);
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    const hasUser = preserveUserPhotos && userPhotos.length > 0;
    const targetDef = THEME_DEFINITIONS[themeId];
    const useScenic = !targetDef.usesTactileCanvas && state.keepScenicBackgrounds;
    const stickyTarget = prevProject.customSlotTarget;
    const resolvedSlideCount =
      stickyTarget !== undefined
        ? solveOptimalSlideCountForTargetSlots(themeId, prevProject.aspectRatio, prevProject.density, stickyTarget).slideCount
        : prevProject.slideCount;
    const nextProject = generateThemeProject(
      themeId,
      resolvedSlideCount,
      prevProject.aspectRatio,
      prevProject.density,
      {
        fillWithDemo: !hasUser,
        fillBackgroundsWithDemo: !hasUser || state.keepScenicBackgrounds,
        scenicPreset: useScenic ? state.activeScenicPreset : undefined,
        ornamentLevel: prevProject.ornamentLevel ?? 'rich',
        quoteMood: prevProject.quoteMood ?? targetDef.defaultQuoteMood,
        targetForegroundSlots: stickyTarget,
        customSlotTarget: stickyTarget,
      }
    );

    const activeLocked = lockedList.filter((s) => s < nextProject.slideCount);
    nextProject.lockedSlides = activeLocked;
    const lockedSet = new Set(activeLocked);

    // Transplant custom text ("1235 MDPL CORE"), photos & exact crop/pan/zoom on locked slides into the new theme!
    if (activeLocked.length > 0) {
      transplantLockedSlidesAcrossThemeSwitch(prevProject, nextProject, lockedSet);
    }

    if (hasUser) {
      const lockedMediaIds = collectLockedSlideMediaIds(nextProject, lockedSet);
      const assignments = computeSmartAssignments(nextProject.elements, userPhotos, 'ratio-fit', {
        includeBackgrounds: !targetDef.usesTactileCanvas && !state.keepScenicBackgrounds,
        onlyEmpty: false,
        allowRepeat: stickyTarget === undefined,
        avoidSimilarNeighbors: state.avoidSimilarNeighbors,
        excludeSlideIndices: lockedSet,
        excludeMediaIds: lockedMediaIds,
      });
      applyAssignmentsToProject(nextProject, assignments);
      fitSingleFramesInProject(nextProject, state.mediaMap);
      applySmartEditorialMatFallback(nextProject, state.mediaMap);
    }

    set({
      project: nextProject,
      selectedId: null,
      swapSource: null,
      cropTarget: null,
      activeSlideIndex: Math.min(state.activeSlideIndex, nextProject.slideCount - 1),
    });
    scheduleAutoSave(nextProject);
    const slotNote =
      stickyTarget !== undefined
        ? ` (${countForegroundPhotoSlots(nextProject.elements)} slot · ${nextProject.slideCount} slide)`
        : '';
    const lockNote = activeLocked.length > 0 ? ` · ${activeLocked.length} slide terkunci dipertahankan` : '';
    state.notify(`Tema diganti ke ${targetDef.name}${slotNote}${lockNote}`, 'success');
  },

  setSlideCount: (count) => {
    const safe = Math.max(4, Math.min(20, count));
    const state = get();
    if (safe === state.project.slideCount) return;
    state.pushHistory();
    const prevProject = state.project;
    const lockedList = (prevProject.lockedSlides ?? []).filter((s) => s >= 0 && s < safe);
    const lockedSet = new Set(lockedList);
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    const hasUser = userPhotos.length > 0;
    const themeDef = THEME_DEFINITIONS[prevProject.themeId];
    const preserveBackdrop = themeDef.usesTactileCanvas || state.keepScenicBackgrounds;
    const bounds = getSlotTargetBounds(safe);
    const stickyTarget =
      prevProject.customSlotTarget !== undefined
        ? Math.max(bounds.min, Math.min(bounds.max, prevProject.customSlotTarget))
        : undefined;
    const nextProject = generateThemeProject(
      prevProject.themeId,
      safe,
      prevProject.aspectRatio,
      prevProject.density,
      {
        fillWithDemo: !hasUser,
        fillBackgroundsWithDemo: !hasUser || state.keepScenicBackgrounds,
        scenicPreset: !themeDef.usesTactileCanvas && state.keepScenicBackgrounds ? state.activeScenicPreset : undefined,
        ornamentLevel: prevProject.ornamentLevel ?? 'rich',
        quoteMood: prevProject.quoteMood,
        targetForegroundSlots: stickyTarget,
        customSlotTarget: stickyTarget,
      }
    );
    if (lockedSet.size > 0) {
      preserveLockedSlidesInRebuild(prevProject, nextProject, lockedSet);
    }
    if (hasUser) {
      const lockedMediaIds = collectLockedSlideMediaIds(nextProject, lockedSet);
      const assignments = computeSmartAssignments(nextProject.elements, userPhotos, 'ratio-fit', {
        includeBackgrounds: !preserveBackdrop,
        onlyEmpty: false,
        allowRepeat: stickyTarget === undefined,
        avoidSimilarNeighbors: state.avoidSimilarNeighbors,
        excludeSlideIndices: lockedSet,
        excludeMediaIds: lockedMediaIds,
      });
      applyAssignmentsToProject(nextProject, assignments);
      fitSingleFramesInProject(nextProject, state.mediaMap);
      applySmartEditorialMatFallback(nextProject, state.mediaMap);
    }
    set({
      project: nextProject,
      selectedId: null,
      activeSlideIndex: Math.min(state.activeSlideIndex, safe - 1),
    });
    scheduleAutoSave(nextProject);
    state.notify(`Jumlah slide diatur ke ${safe} slide seamless`, 'info');
  },

  setAspectRatio: (ratio) => {
    const state = get();
    if (ratio === state.project.aspectRatio) return;
    state.pushHistory();
    const oldH = getSlideHeight(state.project.aspectRatio);
    const newH = getSlideHeight(ratio);
    const scaleY = newH / oldH;
    const updated: CarouselProject = {
      ...state.project,
      aspectRatio: ratio,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind === 'background') {
          return { ...el, y: 0, height: newH };
        }
        const nextH = Math.round(el.height * (el.height > 700 ? scaleY : 0.55 + 0.45 * scaleY));
        const nextY = Math.min(Math.max(10, Math.round(el.y * scaleY)), Math.max(10, newH - nextH - 10));
        return { ...el, y: nextY, height: Math.min(newH - 20, nextH) };
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    state.notify(`Rasio kanvas diubah ke ${ratio} (1080 × ${newH} px)`, 'info');
  },

  setDensity: (density) => {
    const state = get();
    if (density === state.project.density && state.project.customSlotTarget === undefined) return;
    state.pushHistory();
    const prevProject = state.project;
    const lockedSet = new Set((prevProject.lockedSlides ?? []).filter((s) => s >= 0 && s < prevProject.slideCount));
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    const hasUser = userPhotos.length > 0;
    const themeDef = THEME_DEFINITIONS[prevProject.themeId];
    const preserveBackdrop = themeDef.usesTactileCanvas || state.keepScenicBackgrounds;
    const nextProject = generateThemeProject(
      prevProject.themeId,
      prevProject.slideCount,
      prevProject.aspectRatio,
      density,
      {
        fillWithDemo: !hasUser,
        fillBackgroundsWithDemo: !hasUser || state.keepScenicBackgrounds,
        scenicPreset: !themeDef.usesTactileCanvas && state.keepScenicBackgrounds ? state.activeScenicPreset : undefined,
        ornamentLevel: prevProject.ornamentLevel ?? 'rich',
        quoteMood: prevProject.quoteMood,
        customSlotTarget: undefined,
      }
    );
    if (lockedSet.size > 0) {
      preserveLockedSlidesInRebuild(prevProject, nextProject, lockedSet);
    }
    if (hasUser) {
      const lockedMediaIds = collectLockedSlideMediaIds(nextProject, lockedSet);
      const assignments = computeSmartAssignments(nextProject.elements, userPhotos, 'ratio-fit', {
        includeBackgrounds: !preserveBackdrop,
        onlyEmpty: false,
        avoidSimilarNeighbors: state.avoidSimilarNeighbors,
        excludeSlideIndices: lockedSet,
        excludeMediaIds: lockedMediaIds,
      });
      applyAssignmentsToProject(nextProject, assignments);
      fitSingleFramesInProject(nextProject, state.mediaMap);
      applySmartEditorialMatFallback(nextProject, state.mediaMap);
    }
    set({ project: nextProject, selectedId: null });
    scheduleAutoSave(nextProject);
    const fgSlots = countForegroundPhotoSlots(nextProject.elements);
    const label = density === 'light' ? 'Ringan' : density === 'balanced' ? 'Seimbang' : 'Maksimalis';
    state.notify(`Mode kepadatan: ${label} (${fgSlots} slot foto depan · Auto)`, 'info');
  },

  toggleSlideLock: (slideIndex) => {
    const state = get();
    const proj = state.project;
    if (slideIndex < 0 || slideIndex >= proj.slideCount) return;
    const cur = new Set(proj.lockedSlides ?? []);
    const nowLocked = !cur.has(slideIndex);
    if (nowLocked) cur.add(slideIndex);
    else cur.delete(slideIndex);
    const nextLocked = Array.from(cur).sort((a, b) => a - b);
    const updated: CarouselProject = {
      ...proj,
      lockedSlides: nextLocked,
      updatedAt: Date.now(),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    state.notify(
      nowLocked
        ? `Slide ${slideIndex + 1} dikunci — aman dari reset saat ubah jumlah slot, Auto-Fit, atau refresh!`
        : `Kunci Slide ${slideIndex + 1} dibuka`,
      nowLocked ? 'success' : 'info'
    );
  },

  setAvoidSimilarNeighbors: (avoid) => {
    set({ avoidSimilarNeighbors: avoid });
    get().notify(
      avoid
        ? 'Anti-Kluster aktif: foto mirip/burst dijauhkan lintas slide'
        : 'Anti-Kluster dimatikan: foto diisi mengikuti urutan mentah',
      'info'
    );
  },

  setCustomSlotTarget: (target) => {
    const state = get();
    const prevProject = state.project;
    const globalBounds = getSlotTargetBounds();
    const safeTarget =
      target === null ? undefined : Math.max(globalBounds.min, Math.min(globalBounds.max, Math.round(target)));

    // Slide-Count-First Auto-Calibration: ensure slideCount stays >= highest locked slide + 1!
    const existingLocked = (prevProject.lockedSlides ?? []).filter((s) => s >= 0 && s < prevProject.slideCount);
    const minSlidesForLocked = existingLocked.length > 0 ? Math.max(...existingLocked) + 1 : 4;
    const solvedSlides =
      safeTarget !== undefined
        ? solveOptimalSlideCountForTargetSlots(
            prevProject.themeId,
            prevProject.aspectRatio,
            prevProject.density,
            safeTarget
          ).slideCount
        : prevProject.slideCount;
    const nextSlideCount = Math.max(solvedSlides, Math.min(20, minSlidesForLocked));

    state.pushHistory();
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    const hasUser = userPhotos.length > 0;
    const themeDef = THEME_DEFINITIONS[prevProject.themeId];
    const useScenic = !themeDef.usesTactileCanvas && state.keepScenicBackgrounds;
    const lockedSet = new Set(existingLocked.filter((s) => s < nextSlideCount));

    // Preserve user-authored drawings, manual stickers, and transparent AI PNG cutouts on unlocked slides
    const maxCanvasX = nextSlideCount * SLIDE_WIDTH;
    const preservedCustom = prevProject.elements.filter((el) => {
      if (el.x >= maxCanvasX) return false;
      const sIdx = Math.max(0, Math.min(nextSlideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));
      if (lockedSet.has(sIdx)) return false; // locked slides are preserved in full below!
      return (
        el.kind === 'drawing' ||
        el.id.startsWith('user-stk-') ||
        (el.kind === 'cutout' &&
          el.mediaId &&
          (el.shapeMask === 'free' || Boolean(state.mediaMap[el.mediaId]?.isCutout)))
      );
    });

    const nextProject = generateThemeProject(
      prevProject.themeId,
      nextSlideCount,
      prevProject.aspectRatio,
      prevProject.density,
      {
        fillWithDemo: !hasUser,
        fillBackgroundsWithDemo: !hasUser || state.keepScenicBackgrounds,
        scenicPreset: useScenic ? state.activeScenicPreset : undefined,
        ornamentLevel: prevProject.ornamentLevel ?? 'rich',
        quoteMood: prevProject.quoteMood ?? themeDef.defaultQuoteMood,
        projectName: `${themeDef.name} (${nextSlideCount} Slide)`,
        targetForegroundSlots: safeTarget,
        customSlotTarget: safeTarget,
      }
    );
    nextProject.globalFilter = prevProject.globalFilter;
    nextProject.paperGrainOpacity = prevProject.paperGrainOpacity;
    nextProject.crumpledPaperOpacity = prevProject.crumpledPaperOpacity;
    if (preservedCustom.length > 0) {
      nextProject.elements.push(...(JSON.parse(JSON.stringify(preservedCustom)) as SceneElement[]));
    }

    // Restore 100% of locked slides bit-for-bit (headline "1235 MDPL CORE", frames, photos, crops, ornaments!)
    if (lockedSet.size > 0) {
      preserveLockedSlidesInRebuild(prevProject, nextProject, lockedSet);
    }

    if (useScenic) {
      const preset = SCENIC_BG_PRESETS[state.activeScenicPreset] ?? SCENIC_BG_PRESETS['alpine-snow'];
      const sortedBgs = nextProject.elements.filter((el) => el.kind === 'background').sort((a, b) => a.x - b.x);
      sortedBgs.forEach((bg, idx) => {
        if (bg.kind === 'background' && bg.slot && (!bg.slot.mediaId || !bg.slot.mediaId.startsWith('demo-'))) {
          bg.slot.mediaId = preset.mediaIds[idx % preset.mediaIds.length];
        }
      });
    }

    let filled = 0;
    if (hasUser) {
      const lockedMediaIds = collectLockedSlideMediaIds(nextProject, lockedSet);
      const assignments = computeSmartAssignments(nextProject.elements, userPhotos, 'ratio-fit', {
        includeBackgrounds: !themeDef.usesTactileCanvas && !state.keepScenicBackgrounds,
        onlyEmpty: false,
        allowRepeat: safeTarget === undefined,
        avoidSimilarNeighbors: state.avoidSimilarNeighbors,
        excludeSlideIndices: lockedSet,
        excludeMediaIds: lockedMediaIds,
      });
      filled = applyAssignmentsToProject(nextProject, assignments) + countFilledForegroundSlotsOnSlides(nextProject, lockedSet);
      fitSingleFramesInProject(nextProject, state.mediaMap);
      applySmartEditorialMatFallback(nextProject, state.mediaMap);
    }

    nextProject.updatedAt = Date.now();
    set({
      project: nextProject,
      selectedId: null,
      swapSource: null,
      cropTarget: null,
      activeSlideIndex: Math.min(state.activeSlideIndex, nextProject.slideCount - 1),
    });
    scheduleAutoSave(nextProject);
    const finalFg = countForegroundPhotoSlots(nextProject.elements);
    const lockTag = lockedSet.size > 0 ? ` · ${lockedSet.size} slide terkunci utuh` : '';
    if (safeTarget === undefined) {
      state.notify(`Target Slot Frame direset ke Auto (${finalFg} slot · ${nextProject.slideCount} slide${lockTag})`, 'info');
    } else if (hasUser) {
      const emptyLeft = Math.max(0, finalFg - filled);
      const extraNote = emptyLeft > 0 ? ` · ${emptyLeft} slot kosong siap drag-drop` : '';
      state.notify(
        `Slot Frame diatur ke ${finalFg} slot → ${nextProject.slideCount} slide (${filled}/${finalFg} terisi${extraNote}${lockTag})`,
        'success'
      );
    } else {
      state.notify(
        `Slot Frame diatur ke ${finalFg} slot → ${nextProject.slideCount} slide utuh tanpa lubang${lockTag}!`,
        'success'
      );
    }
  },

  setKeepScenicBackgrounds: (keep) => {
    set({ keepScenicBackgrounds: keep });
    get().notify(
      keep
        ? 'Background pemandangan dikunci — Auto-Fill hanya mengisi frame foto depan'
        : 'Background ikut diisi fotomu saat Auto-Fill',
      'info'
    );
  },

  applyScenicBackgroundPreset: (presetId) => {
    const state = get();
    const preset = SCENIC_BG_PRESETS[presetId];
    if (!preset) return;
    state.pushHistory();
    const sortedBgs = state.project.elements
      .filter((el) => el.kind === 'background')
      .sort((a, b) => a.x - b.x);
    const bgOrderMap = new Map<string, number>();
    sortedBgs.forEach((b, i) => bgOrderMap.set(b.id, i));

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind !== 'background') return el;
        const idx = bgOrderMap.get(el.id) ?? 0;
        const mediaId = preset.mediaIds[idx % preset.mediaIds.length];
        return {
          ...el,
          fillType: 'photo',
          slot: {
            id: el.slot?.id ?? `bg-slot-${idx}`,
            mediaId,
            panX: 0,
            panY: 0,
            zoom: 1,
            filter: 'none',
            label: el.slot?.label ?? 'SCENIC',
          },
        };
      }),
    };
    set({ project: updated, keepScenicBackgrounds: true, activeScenicPreset: presetId });
    scheduleAutoSave(updated);
    state.notify(`Background pemandangan "${preset.name}" dipasang & dikunci!`, 'success');
  },

  fitSlotsToUserPhotos: (mode = 'ratio-fit') => {
    const state = get();
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    if (userPhotos.length === 0) {
      state.notify('Unggah fotomu dulu ke Photo Bin!', 'error');
      return;
    }

    state.pushHistory();
    const keepBg = state.keepScenicBackgrounds;
    const prevProject = state.project;
    // Preserve any user-authored brush drawings or true AI transparent PNG cutouts (never duplicate template polygon cutouts!)
    const preservedCustom = prevProject.elements.filter(
      (el) =>
        el.kind === 'drawing' ||
        (el.kind === 'cutout' &&
          el.mediaId &&
          (el.shapeMask === 'free' || Boolean(state.mediaMap[el.mediaId]?.isCutout)))
    );

    const prevDef = THEME_DEFINITIONS[prevProject.themeId];
    const useScenic = !prevDef.usesTactileCanvas && keepBg;
    // Sticky Manual Target + Locked Slide Protection!
    const existingLocked = (prevProject.lockedSlides ?? []).filter((s) => s >= 0 && s < prevProject.slideCount);
    const minSlidesForLocked = existingLocked.length > 0 ? Math.max(...existingLocked) + 1 : 4;
    const manualTarget = prevProject.customSlotTarget;
    const effectiveTarget = manualTarget !== undefined ? manualTarget : userPhotos.length;
    const nextDensity: DensityMode =
      manualTarget !== undefined ? prevProject.density : userPhotos.length > 105 ? 'maximalist' : prevProject.density;
    const solvedSlides =
      manualTarget !== undefined
        ? solveOptimalSlideCountForTargetSlots(prevProject.themeId, prevProject.aspectRatio, nextDensity, manualTarget)
            .slideCount
        : prevProject.slideCount;
    const resolvedSlideCount = Math.max(solvedSlides, Math.min(20, minSlidesForLocked));
    const lockedSet = new Set(existingLocked.filter((s) => s < resolvedSlideCount));

    // Rebuild cleanly with exact 2-way calibration tuned to effectiveTarget so no photo covers another
    const working = generateThemeProject(
      prevProject.themeId,
      resolvedSlideCount,
      prevProject.aspectRatio,
      nextDensity,
      {
        fillWithDemo: false,
        fillBackgroundsWithDemo: keepBg,
        scenicPreset: useScenic ? state.activeScenicPreset : undefined,
        ornamentLevel: prevProject.ornamentLevel ?? 'rich',
        quoteMood: prevProject.quoteMood ?? prevDef.defaultQuoteMood,
        projectName: prevProject.name,
        targetForegroundSlots: effectiveTarget,
        customSlotTarget: manualTarget,
      }
    );
    working.globalFilter = prevProject.globalFilter;
    working.paperGrainOpacity = prevProject.paperGrainOpacity;
    working.crumpledPaperOpacity = prevProject.crumpledPaperOpacity;
    if (preservedCustom.length > 0) {
      const unlockedCustom = preservedCustom.filter((el) => {
        const sIdx = Math.max(0, Math.min(resolvedSlideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));
        return !lockedSet.has(sIdx);
      });
      if (unlockedCustom.length > 0) {
        working.elements.push(...(JSON.parse(JSON.stringify(unlockedCustom)) as SceneElement[]));
      }
    }

    if (lockedSet.size > 0) {
      preserveLockedSlidesInRebuild(prevProject, working, lockedSet);
    }

    // Safety net: only append overflow frames if calibrator still fell short of effectiveTarget
    const afterFg = countForegroundPhotoSlots(working.elements);
    const deficit = effectiveTarget - afterFg;
    if (deficit > 0) {
      const extras = createExtraPhotoFramesForOverflow(
        working.slideCount,
        working.aspectRatio,
        deficit,
        working.themeId,
        49,
        working.elements
      );
      working.elements.push(...extras);
    }

    // Ensure scenic backgrounds stay intact if keepScenicBackgrounds is enabled on photo-wall themes
    if (useScenic) {
      const preset = SCENIC_BG_PRESETS[state.activeScenicPreset] ?? SCENIC_BG_PRESETS['alpine-snow'];
      const sortedBgs = working.elements.filter((el) => el.kind === 'background').sort((a, b) => a.x - b.x);
      sortedBgs.forEach((bg, idx) => {
        if (bg.kind === 'background' && bg.slot && (!bg.slot.mediaId || !bg.slot.mediaId.startsWith('demo-'))) {
          bg.slot.mediaId = preset.mediaIds[idx % preset.mediaIds.length];
        }
      });
    }

    // Fill unlocked slots cleanly into ratio-matched foreground frames (excluding locked slides & their pinned photos!)
    const lockedMediaIds = collectLockedSlideMediaIds(working, lockedSet);
    const assignments = computeSmartAssignments(working.elements, userPhotos, mode, {
      includeBackgrounds: !prevDef.usesTactileCanvas && !keepBg,
      onlyEmpty: false,
      allowRepeat: manualTarget === undefined,
      avoidSimilarNeighbors: state.avoidSimilarNeighbors,
      excludeSlideIndices: lockedSet,
      excludeMediaIds: lockedMediaIds,
    });
    const filled = applyAssignmentsToProject(working, assignments) + countFilledForegroundSlotsOnSlides(working, lockedSet);

    // Gently auto-fit unlocked single-photo frames to match their assigned photo's natural aspect ratio cleanly
    const morphed = fitSingleFramesInProject(working, state.mediaMap);
    const matted = applySmartEditorialMatFallback(working, state.mediaMap);

    working.updatedAt = Date.now();
    set({
      project: working,
      selectedId: null,
      swapSource: null,
      cropTarget: null,
      activeSlideIndex: Math.min(state.activeSlideIndex, working.slideCount - 1),
    });
    scheduleAutoSave(working);
    const finalFg = countForegroundPhotoSlots(working.elements);
    const craftNote = matted > 0 ? ` · ${matted} fokus wajah` : morphed > 0 ? ` · ${morphed} bingkai disesuaikan` : '';
    const emptyLeft = Math.max(0, finalFg - filled);
    const modeTag = manualTarget !== undefined ? ` (target manual ${finalFg} slot)` : '';
    const lockTag = lockedSet.size > 0 ? ` · ${lockedSet.size} slide terkunci utuh` : '';
    const emptyNote = emptyLeft > 0 ? ` · ${emptyLeft} slot kosong siap drag-drop` : '';
    state.notify(
      `Siap! ${filled}/${finalFg} slot terisi pas rasio${modeTag}${lockTag}${emptyNote}${craftNote}!`,
      'success'
    );
  },

  autoFitFramesToPhotos: (targetElementId) => {
    const state = get();
    state.pushHistory();
    const working = cloneProject(state.project);
    const resized = fitSingleFramesInProject(working, state.mediaMap, targetElementId);
    if (resized === 0) {
      state.notify(
        targetElementId
          ? 'Bingkai ini sudah pas rasionya atau bertipe multi-slot (pakai tombol "Fit Utuh" di kanan).'
          : 'Semua bingkai tunggal sudah pas dengan rasio fotonya!',
        'info'
      );
      return 0;
    }
    working.updatedAt = Date.now();
    set({ project: working });
    scheduleAutoSave(working);
    state.notify(
      targetElementId
        ? 'Ukuran bingkai otomatis disesuaikan dengan rasio foto aslinya!'
        : `${resized} bingkai tunggal otomatis disesuaikan agar pas rasio foto tanpa crop!`,
      'success'
    );
    return resized;
  },

  setAllSlotsFitMode: (mode) => {
    const state = get();
    state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind !== 'photoFrame') return el;
        return {
          ...el,
          slots: el.slots.map((s) => ({ ...s, fitMode: mode, panX: 0, panY: 0, zoom: 1 })),
        };
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    state.notify(
      mode === 'editorial-mat'
        ? 'Semua bingkai diatur ke Mat Galeri (utuh tanpa crop + bingkai atmosfer museum)'
        : mode === 'contain'
          ? 'Semua bingkai diatur ke Fit Utuh (seluruh foto terlihat tanpa terpotong)'
          : 'Semua bingkai dikembalikan ke Isi Penuh (Cover)',
      'success'
    );
  },

  applyQuoteMoodPack: (mood) => {
    const state = get();
    const pack = QUOTE_MOOD_PACKS[mood];
    if (!pack) return;
    state.pushHistory();

    const lockedSet = new Set(state.project.lockedSlides ?? []);
    const nextCap = createUniqueCaptionDeck(mood);
    const nextQuote = createUniqueQuoteDeck(mood);
    const nextCallout = createUniqueCalloutDeck(mood);
    let chatIdx = 0;
    let songIdx = 0;
    let recIdx = 0;
    let headIdx = 0;

    const updated: CarouselProject = {
      ...state.project,
      quoteMood: mood,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (lockedSet.size > 0 && lockedSet.has(elementSlideIndex(el, state.project.slideCount))) {
          return el;
        }
        if (el.kind === 'photoFrame') {
          if (
            el.variant === 'polaroid' ||
            el.variant === 'museum-mat' ||
            el.variant === 'specimen-mount' ||
            el.variant === 'pressed-frame' ||
            el.variant === 'deckle-folio' ||
            el.variant === 'botanical-film' ||
            el.variant === 'obi-strip-card'
          ) {
            return { ...el, caption: nextCap() };
          }
          if (el.variant === 'postcard' || el.variant === 'wax-seal-card') {
            const q = nextQuote();
            return { ...el, caption: q.title, subCaption: q.text };
          }
          if (el.variant === 'spiral-notebook') {
            const q = nextQuote();
            return { ...el, caption: nextCap(), subCaption: q.title };
          }
          return el;
        }
        if (el.kind === 'widget') {
          if (
            el.variant === 'book-quote' ||
            el.variant === 'gallery-placard' ||
            el.variant === 'specimen-label' ||
            el.variant === 'sticky-note'
          ) {
            const q = nextQuote();
            return { ...el, title: q.title, subtitle: q.text, dateText: q.author ?? el.dateText };
          }
          if (el.variant === 'expedition-pass') {
            return { ...el, title: nextCap() };
          }
          if (el.variant === 'micro-callout') {
            return { ...el, title: nextCallout() };
          }
          if (el.variant === 'imessage') {
            return { ...el, title: pack.chatLines[chatIdx++ % pack.chatLines.length] };
          }
          if (el.variant === 'spotify') {
            const song = pack.soundtracks[songIdx++ % pack.soundtracks.length];
            return { ...el, title: song.title, subtitle: song.subtitle };
          }
          if (el.variant === 'receipt') {
            const rec = pack.receipts[recIdx++ % pack.receipts.length];
            return { ...el, title: rec.title, subtitle: rec.subtitle, items: rec.items };
          }
          return el;
        }
        if (el.kind === 'text') {
          if (el.variant === 'editorial-pullquote') {
            const q = nextQuote();
            return { ...el, content: q.text };
          }
          if (el.variant === 'highlighter' || el.variant === 'tape-label') {
            return { ...el, content: nextCap() };
          }
          if (el.variant === 'curved-arch') {
            const q = nextQuote();
            return { ...el, content: `${q.title} · ${nextCap()}` };
          }
          if (el.variant !== 'editorial-numeral' && el.variant !== 'vertical-margin' && el.x < SLIDE_WIDTH) {
            return { ...el, content: pack.headlines[headIdx++ % pack.headlines.length] };
          }
        }
        return el;
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    state.notify(`Paket quotes "${pack.name}" diterapkan ke seluruh ${updated.slideCount} slide!`, 'success');
  },

  setGlobalFilter: (filter) => {
    const state = get();
    state.pushHistory();
    const updated = { ...state.project, globalFilter: filter, updatedAt: Date.now() };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  setAllBackgroundBlendMode: (mode) => {
    const state = get();
    state.pushHistory();
    const bgs = state.project.elements
      .filter((el) => el.kind === 'background')
      .sort((a, b) => a.x - b.x);
    const lastBgId = bgs[bgs.length - 1]?.id;
    const hybridCycle: BackgroundBlendMode[] = ['soft-feather', 'brush-fade', 'diagonal-torn', 'soft-feather'];
    let idx = 0;

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind !== 'background') return el;
        if (el.id === lastBgId) {
          return { ...el, blendMode: 'none', tornEdge: 'none' };
        }
        const resolved: BackgroundBlendMode =
          mode === 'hybrid' ? hybridCycle[idx++ % hybridCycle.length] : mode;
        const tornEdge =
          resolved === 'diagonal-torn' ? 'diagonal-right' : resolved === 'torn-edge' ? 'right' : 'none';
        return {
          ...el,
          blendMode: resolved,
          tornEdge,
          featherWidth: el.featherWidth ?? 330,
        };
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    const labelMap: Record<string, string> = {
      hybrid: 'Hybrid Flow (Feather + Brush + Diagonal)',
      'soft-feather': '100% Soft Feather Halus',
      'brush-fade': '100% Brush Fade Organik',
      'diagonal-torn': 'Sobek Diagonal Editorial',
      'torn-edge': 'Sobek Kertas',
      none: 'Lurus',
    };
    state.notify(`Sambungan semua background: ${labelMap[mode] ?? mode}`, 'info');
  },

  setOrnamentLevel: (level) => {
    const state = get();
    const proj = state.project;
    // Instant auto-backfill on existing/loaded drafts WITHOUT touching, moving, or clearing a single user photo!
    let nextElements = proj.elements;
    if (!hasSynthesizedOrnamentLayers(proj.elements)) {
      const slideH = getSlideHeight(proj.aspectRatio);
      nextElements = synthesizeThemeOrnaments(
        proj.elements,
        proj.themeId,
        proj.slideCount,
        slideH,
        proj.quoteMood ?? THEME_DEFINITIONS[proj.themeId]?.defaultQuoteMood ?? 'hangout'
      );
    }
    const updated = { ...proj, elements: nextElements, ornamentLevel: level, updatedAt: Date.now() };
    set({ project: updated });
    scheduleAutoSave(updated);
    const labelMap: Record<OrnamentLevel, string> = {
      none: 'Zero Ornamen (Murni Foto)',
      minimal: 'Minimalist (Heroic Clean)',
      rich: 'Estetik Kaya (Kuratorial)',
      maximalist: 'Maximalist (Berlapis + Seam)',
    };
    state.notify(`Level ornamen: ${labelMap[level] ?? level}`, 'info');
  },

  setPaperGrainOpacity: (val) => {
    const state = get();
    const updated = { ...state.project, paperGrainOpacity: Math.max(0, Math.min(0.35, val)), updatedAt: Date.now() };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  setCrumpledPaperOpacity: (val) => {
    const state = get();
    const updated = { ...state.project, crumpledPaperOpacity: Math.max(0, Math.min(0.35, val)), updatedAt: Date.now() };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  setBrushMode: (active) => {
    set({
      isBrushMode: active,
      selectedId: active ? null : get().selectedId,
      swapSource: active ? null : get().swapSource,
      cropTarget: active ? null : get().cropTarget,
    });
    if (active) {
      get().notify('Mode Kuas aktif — langsung coret di atas foto atau batas slide! (Tekan Esc untuk keluar)', 'info');
    }
  },
  setBrushStyle: (style) => set({ brushStyle: style }),
  setBrushColor: (color) => set({ brushColor: color }),
  setBrushWidth: (width) => set({ brushWidth: Math.max(3, Math.min(32, width)) }),

  addDrawingStroke: (rawPoints) => {
    if (rawPoints.length < 2) return;
    const state = get();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of rawPoints) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = Math.max(16, state.brushWidth * 1.4);
    const x = Math.round(minX - pad);
    const y = Math.round(minY - pad);
    const width = Math.max(36, Math.round(maxX - minX + pad * 2));
    const height = Math.max(36, Math.round(maxY - minY + pad * 2));

    // Downsample gently so vector paths stay smooth & lightweight
    const simplified: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < rawPoints.length; i++) {
      const pt = rawPoints[i];
      if (i === 0 || i === rawPoints.length - 1) {
        simplified.push({ x: Number((pt.x - x).toFixed(1)), y: Number((pt.y - y).toFixed(1)) });
      } else {
        const prev = simplified[simplified.length - 1];
        const dx = pt.x - x - prev.x;
        const dy = pt.y - y - prev.y;
        if (dx * dx + dy * dy >= 36) {
          simplified.push({ x: Number((pt.x - x).toFixed(1)), y: Number((pt.y - y).toFixed(1)) });
        }
      }
    }

    state.pushHistory();
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 70) + 1;
    const drawEl: DrawingElement = {
      id: `draw-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind: 'drawing',
      name: `Coretan ${state.brushStyle}`,
      x,
      y,
      width,
      height,
      origWidth: width,
      origHeight: height,
      rotation: 0,
      zIndex: maxZ,
      opacity: 1,
      brushStyle: state.brushStyle,
      color: state.brushColor,
      strokeWidth: state.brushWidth,
      points: simplified,
      seed: Math.floor(Math.random() * 99999),
    };
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, drawEl],
    };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  setProjectName: (name) => {
    const state = get();
    const updated = { ...state.project, name, updatedAt: Date.now() };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  selectElement: (id, slotIndex = 0) => {
    const curCrop = get().cropTarget;
    const keepCrop = curCrop && curCrop.elementId === id && curCrop.slotIndex === slotIndex;
    set({
      selectedId: id,
      selectedSlotIndex: slotIndex,
      cropTarget: keepCrop ? curCrop : null,
    });
  },
  setSwapSource: (source) => {
    set({
      swapSource: source,
      cropTarget: source ? null : get().cropTarget,
      isBrushMode: source ? false : get().isBrushMode,
      selectedId: source ? source.elementId : get().selectedId,
      selectedSlotIndex: source ? source.slotIndex : get().selectedSlotIndex,
    });
    if (source) {
      get().notify('Mode Tukar Foto aktif — klik foto tujuan di slide mana pun untuk bertukar (Esc batal)', 'info');
    }
  },
  setCropTarget: (target) => {
    set({
      cropTarget: target,
      swapSource: target ? null : get().swapSource,
      isBrushMode: target ? false : get().isBrushMode,
      selectedId: target ? target.elementId : get().selectedId,
      selectedSlotIndex: target ? target.slotIndex : get().selectedSlotIndex,
    });
  },
  setLayoutLocked: (locked) => set({ isLayoutLocked: locked }),
  setShowSeamGuides: (show) => set({ showSeamGuides: show }),
  setZoom: (zoom) => set({ zoom: Math.max(0.16, Math.min(1.5, zoom)) }),
  setActiveSlideIndex: (idx) => set({ activeSlideIndex: idx }),
  setActiveLeftTab: (tab) => set({ activeLeftTab: tab }),
  setShowPreviewModal: (open) => set({ showPreviewModal: open }),
  setShowExportModal: (open) => set({ showExportModal: open }),
  setShowOrientationModal: (open) => set({ showOrientationModal: open }),
  setShowContactSheet: (open) => set({ showContactSheet: open, contactSheetMode: open ? get().contactSheetMode : 'grid' }),
  openContactSheetSimilar: () => set({ showContactSheet: true, contactSheetMode: 'similar' }),
  setContactSheetMode: (mode) => set({ contactSheetMode: mode }),
  setSelectedMediaIds: (ids) => set({ selectedMediaIds: ids }),
  clearSelectedMediaIds: () => set({ selectedMediaIds: [] }),

  setOrientationSuggestions: (updates, replace = false) =>
    set((s) => ({
      orientationSuggestions: replace ? updates : { ...s.orientationSuggestions, ...updates },
    })),

  dismissOrientationSuggestion: (mediaId) =>
    set((s) => {
      const next = { ...s.orientationSuggestions };
      delete next[mediaId];
      return { orientationSuggestions: next };
    }),

  runLocalOrientationScan: async (mediaIds) => {
    const state = get();
    const targetIds =
      mediaIds ??
      Object.values(state.mediaMap)
        .filter((m) => !m.isDemo && !m.isCutout)
        .map((m) => m.id);
    if (targetIds.length === 0) return 0;

    set({ isScanningOrientation: true });
    let flaggedCount = 0;
    const findings: Record<string, OrientationSuggestion> = {};
    try {
      for (const id of targetIds) {
        const blob = mediaBlobRegistry.get(id);
        if (!blob) continue;
        try {
          const sug = await detectVisualOrientationLocal(blob);
          findings[id] = sug;
          if (sug.rotation !== 0) flaggedCount++;
        } catch {
          // Skip unreadable image gracefully
        }
      }
      set((s) => ({
        orientationSuggestions: { ...s.orientationSuggestions, ...findings },
      }));
    } finally {
      set({ isScanningOrientation: false });
    }
    return flaggedCount;
  },

  rotateMediaAsset: async (mediaId, deltaDeg) => {
    const state = get();
    const asset = state.mediaMap[mediaId];
    const blob = mediaBlobRegistry.get(mediaId);
    if (!asset || asset.isDemo || !blob || deltaDeg === 0) return;

    const { blob: rotatedBlob, width, height } = await bakeRotatedImageBlob(blob, deltaDeg);
    const newUrl = URL.createObjectURL(rotatedBlob);
    const { color } = await analyzeImageFromUrl(newUrl);
    const updatedAsset: MediaAsset = {
      ...asset,
      url: newUrl,
      width,
      height,
      aspectRatio: width / Math.max(1, height),
      dominantHue: color.hue,
      dominantSat: color.sat,
      dominantLight: color.light,
      dominantHex: color.hex,
    };

    mediaBlobRegistry.set(mediaId, rotatedBlob);
    await saveMediaRecord(updatedAsset, rotatedBlob);

    const oldUrl = asset.url;
    set((s) => {
      const nextSugs = { ...s.orientationSuggestions };
      delete nextSugs[mediaId];
      return {
        mediaMap: { ...s.mediaMap, [mediaId]: updatedAsset },
        orientationSuggestions: nextSugs,
        project: { ...s.project, updatedAt: Date.now() },
      };
    });

    if (oldUrl && oldUrl.startsWith('blob:')) {
      window.setTimeout(() => URL.revokeObjectURL(oldUrl), 1500);
    }
    const label = deltaDeg === 270 ? '-90°' : `+${deltaDeg}°`;
    get().notify(`Foto "${asset.name}" diputar ${label} & rasio diperbarui`, 'success');
  },

  applyBatchOrientationFixes: async (fixes) => {
    const actionable = fixes.filter((f) => f.rotation !== 0);
    if (actionable.length === 0) {
      // Even when 0 rotations needed, clear dismissed suggestions cleanly
      set({ orientationSuggestions: {} });
      return 0;
    }

    let fixed = 0;
    const oldUrls: string[] = [];
    const updatedAssets: Record<string, MediaAsset> = {};

    for (const item of actionable) {
      const asset = get().mediaMap[item.mediaId];
      const blob = mediaBlobRegistry.get(item.mediaId);
      if (!asset || asset.isDemo || !blob) continue;
      try {
        const { blob: rotatedBlob, width, height } = await bakeRotatedImageBlob(blob, item.rotation);
        const newUrl = URL.createObjectURL(rotatedBlob);
        const { color } = await analyzeImageFromUrl(newUrl);
        const updatedAsset: MediaAsset = {
          ...asset,
          url: newUrl,
          width,
          height,
          aspectRatio: width / Math.max(1, height),
          dominantHue: color.hue,
          dominantSat: color.sat,
          dominantLight: color.light,
          dominantHex: color.hex,
        };
        mediaBlobRegistry.set(item.mediaId, rotatedBlob);
        await saveMediaRecord(updatedAsset, rotatedBlob);
        updatedAssets[item.mediaId] = updatedAsset;
        if (asset.url.startsWith('blob:')) oldUrls.push(asset.url);
        fixed++;
      } catch {
        // Continue remaining batch cleanly
      }
    }

    if (fixed > 0) {
      set((s) => {
        const nextSugs = { ...s.orientationSuggestions };
        for (const id of Object.keys(updatedAssets)) {
          delete nextSugs[id];
        }
        return {
          mediaMap: { ...s.mediaMap, ...updatedAssets },
          orientationSuggestions: nextSugs,
          project: { ...s.project, updatedAt: Date.now() },
        };
      });
      window.setTimeout(() => {
        oldUrls.forEach((u) => URL.revokeObjectURL(u));
      }, 1500);
      get().notify(`${fixed} foto berhasil diluruskan & dimensi portrait/landscape sinkron!`, 'success');
    }
    return fixed;
  },

  updateElement: (id, patch, recordHistory = false) => {
    const state = get();
    if (recordHistory) state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) =>
        el.id === id ? ({ ...el, ...patch } as SceneElement) : el
      ),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  updatePhotoSlot: (elementId, slotIndex, patch, recordHistory = false) => {
    const state = get();
    if (recordHistory) state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.id !== elementId) return el;
        if (el.kind === 'background' && el.slot && slotIndex === -1) {
          return { ...el, slot: { ...el.slot, ...patch } };
        }
        if (el.kind === 'photoFrame') {
          const nextSlots = el.slots.map((s, i) => (i === slotIndex ? { ...s, ...patch } : s));
          return { ...el, slots: nextSlots };
        }
        if (el.kind === 'cutout' && slotIndex === -2) {
          return {
            ...el,
            panX: patch.panX !== undefined ? patch.panX : el.panX,
            panY: patch.panY !== undefined ? patch.panY : el.panY,
            zoom: patch.zoom !== undefined ? patch.zoom : el.zoom,
            filter: patch.filter !== undefined ? patch.filter : el.filter,
          };
        }
        return el;
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  assignMediaToSlot: (elementId, slotIndex, mediaId) => {
    const state = get();
    state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.id !== elementId) return el;
        if (el.kind === 'background' && slotIndex === -1) {
          return {
            ...el,
            fillType: mediaId ? 'photo' : 'solid',
            slot: el.slot
              ? { ...el.slot, mediaId, panX: 0, panY: 0, zoom: 1 }
              : { id: `slot-${Date.now()}`, mediaId, panX: 0, panY: 0, zoom: 1, filter: 'none' },
          };
        }
        if (el.kind === 'photoFrame') {
          const nextSlots = el.slots.map((s, i) =>
            i === slotIndex ? { ...s, mediaId, panX: 0, panY: 0, zoom: 1 } : s
          );
          return { ...el, slots: nextSlots };
        }
        if (el.kind === 'cutout') {
          return { ...el, mediaId, panX: 0, panY: 0, zoom: 1 };
        }
        return el;
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
  },

  swapPhotoSlots: (fromElId, fromSlotIdx, toElId, toSlotIdx) => {
    if (fromElId === toElId && fromSlotIdx === toSlotIdx) return;
    const state = get();
    const readMedia = (elId: string, idx: number): string | null => {
      const el = state.project.elements.find((e) => e.id === elId);
      if (!el) return null;
      if (el.kind === 'background' && idx === -1) return el.slot?.mediaId ?? null;
      if (el.kind === 'photoFrame') return el.slots[idx]?.mediaId ?? null;
      if (el.kind === 'cutout') return el.mediaId;
      return null;
    };
    const mA = readMedia(fromElId, fromSlotIdx);
    const mB = readMedia(toElId, toSlotIdx);
    state.pushHistory();

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        let nextEl = el;
        const apply = (target: SceneElement, idx: number, val: string | null): SceneElement => {
          if (target.kind === 'background' && idx === -1 && target.slot) {
            return { ...target, slot: { ...target.slot, mediaId: val, panX: 0, panY: 0, zoom: 1 } };
          }
          if (target.kind === 'photoFrame') {
            return {
              ...target,
              slots: target.slots.map((s, i) => (i === idx ? { ...s, mediaId: val, panX: 0, panY: 0, zoom: 1 } : s)),
            };
          }
          if (target.kind === 'cutout') {
            return { ...target, mediaId: val, panX: 0, panY: 0, zoom: 1 };
          }
          return target;
        };
        if (nextEl.id === fromElId) nextEl = apply(nextEl, fromSlotIdx, mB);
        if (nextEl.id === toElId) nextEl = apply(nextEl, toSlotIdx, mA);
        return nextEl;
      }),
    };
    set({ project: updated, swapSource: null });
    scheduleAutoSave(updated);
    state.notify('Foto berhasil ditukar antar-slot', 'success');
  },

  reorderLayer: (id, direction) => {
    const state = get();
    const target = state.project.elements.find((e) => e.id === id);
    if (!target) return;
    state.pushHistory();
    const zValues = state.project.elements.map((e) => e.zIndex);
    const maxZ = Math.max(...zValues, 10);
    const minZ = Math.min(...zValues, 1);
    let nextZ = target.zIndex;
    if (direction === 'front') nextZ = maxZ + 1;
    else if (direction === 'forward') nextZ = target.zIndex + 3;
    else if (direction === 'backward') nextZ = Math.max(1, target.zIndex - 3);
    else nextZ = Math.max(1, minZ - 1);
    state.updateElement(id, { zIndex: nextZ }, false);
  },

  duplicateElement: (id) => {
    const state = get();
    const target = state.project.elements.find((e) => e.id === id);
    if (!target) return;
    state.pushHistory();
    const copy = JSON.parse(JSON.stringify(target)) as SceneElement;
    copy.id = `${target.kind}-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    copy.name = `${target.name} (Copy)`;
    copy.x += 44;
    copy.y += 44;
    copy.zIndex += 1;
    if (copy.kind === 'photoFrame') {
      copy.slots = copy.slots.map((s, idx) => ({ ...s, id: `slot-${Date.now()}-${idx}` }));
    }
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, copy],
    };
    set({ project: updated, selectedId: copy.id, selectedSlotIndex: 0 });
    scheduleAutoSave(updated);
  },

  deleteElement: (id) => {
    const state = get();
    state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.filter((e) => e.id !== id),
    };
    set({ project: updated, selectedId: state.selectedId === id ? null : state.selectedId });
    scheduleAutoSave(updated);
  },

  nudgeElementAcrossSeam: (id) => {
    const state = get();
    const target = state.project.elements.find((e) => e.id === id);
    if (!target) return;
    const slideIdx = Math.max(0, Math.min(state.project.slideCount - 2, Math.floor((target.x + target.width / 2) / SLIDE_WIDTH)));
    const seamX = (slideIdx + 1) * SLIDE_WIDTH;
    state.updateElement(id, { x: Math.round(seamX - target.width / 2) }, true);
    state.notify(`Elemen diposisikan tepat menembus batas Slide ${slideIdx + 1} ↔ ${slideIdx + 2}`, 'success');
  },

  addPhotoFrame: (variant) => {
    const state = get();
    state.pushHistory();
    const theme = THEME_DEFINITIONS[state.project.themeId];
    const sx = state.activeSlideIndex * SLIDE_WIDTH;
    const h = getSlideHeight(state.project.aspectRatio);
    const id = `frame-${Date.now()}`;
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 30) + 1;
    const makeS = (n: number): PhotoSlot[] =>
      Array.from({ length: n }, (_, i) => ({
        id: `slot-${Date.now()}-${i}`,
        mediaId: null,
        panX: 0,
        panY: 0,
        zoom: 1,
        filter: 'none',
        label: `Foto ${i + 1}`,
      }));

    const specs: Record<PhotoFrameVariant, Partial<PhotoFrameElement>> = {
      polaroid: { name: 'Polaroid Baru', width: 430, height: 505, slots: makeS(1), frameColor: '#ffffff', caption: 'CORE MEMO', tapeStyle: 'top-center', tapeColor: theme.tapeColors[0] },
      'torn-photo': { name: 'Foto Sobek', width: 455, height: 435, slots: makeS(1), frameColor: '#f5f2eb', caption: '', tornSeed: Math.floor(Math.random() * 9999) },
      photobooth: { name: 'Photoism 4-Cut', width: 325, height: Math.min(1150, h - 120), slots: makeS(4), gridLayout: '1x4', frameColor: '#141518', accentColor: '#e4e4e7', caption: 'photoism · 26' },
      filmstrip: { name: '35mm Filmstrip', width: 960, height: 325, slots: makeS(4), gridLayout: 'horizontal-4', frameColor: '#141518', accentColor: '#f59e0b', caption: 'KODAK 400' },
      'postage-stamp': { name: 'Prangko Archive', width: 345, height: 395, slots: makeS(1), frameColor: '#f8f6f0', accentColor: '#18181b', caption: 'ARCHIVE · 26' },
      'mini-grid': { name: 'Mini-Grid 2×2', width: 550, height: 550, slots: makeS(4), gridLayout: '2x2', frameColor: '#ffffff', caption: 'CAMERA ROLL', tapeStyle: 'top-corners', tapeColor: theme.tapeColors[1] },
      digicam: { name: 'Digicam LCD', width: 610, height: 395, slots: makeS(1), frameColor: '#cbd5e1', accentColor: '#ef4444', caption: 'REC' },
      airdrop: { name: 'AirDrop Popup', width: 475, height: 585, slots: makeS(1), frameColor: 'rgba(250,251,253,0.96)', accentColor: '#007aff', caption: 'AirDrop', subCaption: '"iPhone" would like to share a photo.' },
      'macos-window': { name: 'macOS Galeri 5 Foto', width: 720, height: 575, slots: makeS(5), gridLayout: 'bento-5', frameColor: '#f8fafc', accentColor: '#007aff', caption: 'Photos / Archive 2026' },
      'spiral-notebook': { name: 'Buku Spiral 4 Foto', width: 1080, height: 670, slots: makeS(4), frameColor: '#1c1e24', accentColor: theme.accentColors[0], caption: 'STILL FRAMES · 2026', subCaption: 'VOL. 04' },
      postcard: { name: 'Postcard Archive', width: 635, height: 405, slots: makeS(1), frameColor: '#f5f1e8', accentColor: '#18181b', caption: 'FIELD ARCHIVE', subCaption: 'catatan singkat perjalanan minggu ini.' },
      'phone-mockup': { name: 'HP Grid 4 Foto', width: 475, height: Math.min(840, h - 140), slots: makeS(4), gridLayout: '2x2', frameColor: '#18181b', accentColor: '#38bdf8', caption: 'Camera Roll' },
      'plain-rounded': { name: 'Kartu Border Bersih', width: 440, height: 495, slots: makeS(1), frameColor: '#ffffff', caption: '' },
      'airplane-window': { name: 'Jendela Pesawat', width: 405, height: 550, slots: makeS(1), frameColor: '#e2e8f0', accentColor: '#64748b', caption: 'WINDOW SEAT' },
      'crt-monitor': { name: 'Retro CRT Monitor', width: 510, height: 525, slots: makeS(1), frameColor: '#d6cfc0', accentColor: '#34d399', caption: 'RETRO CRT-98' },
      'museum-mat': { name: 'Museum Passe-Partout', width: 470, height: 540, slots: makeS(1), frameColor: '#f5f0e7', accentColor: '#a68754', caption: 'PLATE I', subCaption: 'ARCHIVAL' },
      'arch-niche': { name: 'Jendela Lengkung Galeri', width: 450, height: 670, slots: makeS(1), frameColor: '#f4efe6', accentColor: '#a68754', caption: 'ARCH NICHE' },
      'folio-plate': { name: 'Exhibition Folio 4-Plate', width: 780, height: 640, slots: makeS(4), frameColor: '#f5f0e7', accentColor: '#a68754', caption: 'EXHIBITION FOLIO', subCaption: 'PLATES 01–04' },
      'specimen-mount': { name: 'Herbarium Specimen 4-Up', width: 740, height: 640, slots: makeS(4), frameColor: '#f5f0e3', accentColor: '#2f4538', caption: 'SPECIMEN SHEET', subCaption: 'FIELD ARCHIVE' },
      'pressed-frame': { name: 'Pressed Cotton Frame', width: 460, height: 580, slots: makeS(1), frameColor: '#f7f2e7', accentColor: '#2f4538', caption: 'PRESSED FOLIO', subCaption: 'N 07° · E 112°' },
      'wax-seal-card': { name: 'Kartu Stempel Lilin', width: 760, height: 390, slots: makeS(1), frameColor: '#f4eee0', accentColor: '#8b5e3c', caption: 'FIELD NOTE', subCaption: 'Collected in calm afternoon light.' },
      'deckle-folio': { name: 'Deckle Cotton Folio', width: 520, height: 640, slots: makeS(2), frameColor: '#f4ede0', accentColor: '#24352a', caption: 'DECKLE FOLIO', subCaption: 'COTTON 320G', tornSeed: Math.floor(Math.random() * 9999) },
      'botanical-film': { name: 'Botanical 35mm Roll', width: 920, height: 385, slots: makeS(4), gridLayout: 'horizontal-4', frameColor: '#223127', accentColor: '#d9c6a3', caption: 'FIELD ROLL 35MM', subCaption: 'ISO 400 · NATURA' },
      'riso-duotone-frame': { name: 'Risograph Duotone 2-Up', width: 740, height: 495, slots: makeS(2), frameColor: '#f6f0e4', accentColor: '#d94832', caption: 'RISO PRESS', subCaption: '2-TONE INK' },
      'obi-strip-card': { name: 'Kartu Pita Obi Jepang', width: 530, height: 470, slots: makeS(1), frameColor: '#f6f0e4', accentColor: '#d94832', caption: 'TOKYO PRESS' },
      'contact-loupe': { name: 'Riso Contact Sheet 4-Up', width: 780, height: 590, slots: makeS(4), frameColor: '#1d355e', accentColor: '#e8a838', caption: 'CONTACT SHEET', subCaption: '01—04' },
      'blueprint-frame': { name: 'Drafting Blueprint Frame', width: 500, height: 520, slots: makeS(1), frameColor: '#f0eee8', accentColor: '#1b498c', caption: 'FIG. 01', subCaption: 'SCALE 1:100' },
      'swiss-module': { name: 'Swiss Grid Module 4-Up', width: 780, height: 600, slots: makeS(4), frameColor: '#f2f0ea', accentColor: '#d12c20', caption: 'MODULAR PLATE', subCaption: 'GRID 5:7' },
      'index-folio': { name: 'Swiss Index Folio', width: 520, height: 610, slots: makeS(2), frameColor: '#f2f0ea', accentColor: '#d12c20', caption: '01' },
    };

    const spec = specs[variant];
    const width = spec.width ?? 420;
    const height = spec.height ?? 480;
    const el: PhotoFrameElement = {
      id,
      kind: 'photoFrame',
      variant,
      name: spec.name ?? 'Frame Foto',
      x: sx + Math.round((SLIDE_WIDTH - width) / 2),
      y: Math.round((h - height) / 2),
      width,
      height,
      rotation: (Math.random() - 0.5) * 6,
      zIndex: maxZ,
      opacity: 1,
      slots: spec.slots ?? makeS(1),
      frameColor: spec.frameColor ?? '#ffffff',
      accentColor: spec.accentColor ?? theme.accentColors[0],
      caption: spec.caption ?? '',
      subCaption: spec.subCaption,
      captionFont: theme.scriptFont,
      gridLayout: spec.gridLayout,
      tapeStyle: spec.tapeStyle,
      tapeColor: spec.tapeColor,
      tornSeed: spec.tornSeed,
      showShadow: true,
    };

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, el],
    };
    set({ project: updated, selectedId: id, selectedSlotIndex: 0 });
    scheduleAutoSave(updated);
    state.notify(`${el.name} ditambahkan ke Slide ${state.activeSlideIndex + 1}`, 'success');
  },

  addWidget: (variant) => {
    const state = get();
    state.pushHistory();
    const theme = THEME_DEFINITIONS[state.project.themeId];
    const sx = state.activeSlideIndex * SLIDE_WIDTH;
    const h = getSlideHeight(state.project.aspectRatio);
    const id = `wdg-${Date.now()}`;
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 45) + 1;

    const specs: Record<WidgetVariant, Partial<WidgetElement>> = {
      receipt: {
        name: 'Struk + Binder Clip',
        width: 440,
        height: 625,
        title: 'WEEKEND LOG',
        subtitle: 'CORE MEMO ARCHIVE',
        dateText: 'DEC 2026 · #0020',
        bgColor: '#faf8f2',
        textColor: '#18181b',
        accentColor: theme.accentColors[0],
        showBinderClip: true,
        items: [
          { label: '01. BLACK COFFEE', value: '10/10' },
          { label: '02. CITY WALK', value: '8.4KM' },
          { label: '03. CAMERA ROLL', value: '99+' },
          { label: '04. NO SKIP DAY', value: 'DONE' },
        ],
      },
      imessage: {
        name: 'Chat iMessage',
        width: 355,
        height: 76,
        title: 'kirim raw filenya dong',
        subtitle: '',
        dateText: '18:24',
        bgColor: '#007aff',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      },
      spotify: {
        name: 'Spotify Now Playing',
        width: 495,
        height: 146,
        title: 'Late Night Drive',
        subtitle: 'Now Playing • Urban Mix',
        dateText: '02:05 / 03:40',
        bgColor: 'rgba(18, 20, 26, 0.92)',
        textColor: '#ffffff',
        accentColor: '#22c55e',
      },
      'ios-pill': {
        name: 'iOS Focus / Status Pill',
        width: 465,
        height: 78,
        title: 'Photo Saved',
        subtitle: 'Added to Core Memo 2026',
        dateText: 'now',
        bgColor: 'rgba(18, 20, 26, 0.88)',
        textColor: '#ffffff',
        accentColor: '#3b82f6',
      },
      'sticky-note': {
        name: 'Archive Memo',
        width: 375,
        height: 255,
        title: 'LOG #020',
        subtitle: 'kumpulan frame paling solid minggu ini.',
        dateText: '— 2026',
        bgColor: '#f5f2eb',
        textColor: '#18181b',
        accentColor: theme.accentColors[0],
      },
      'ticket-stub': {
        name: 'Boarding Pass Archive',
        width: 600,
        height: 230,
        title: 'BOARDING PASS · ARCHIVE',
        subtitle: 'JKT → GOOD RUN ONLY',
        dateText: 'SEAT 20A · 2026',
        bgColor: '#f5f2eb',
        textColor: '#18181b',
        accentColor: theme.accentColors[0],
      },
      'macos-dock': {
        name: 'macOS Floating Dock',
        width: 525,
        height: 82,
        title: '',
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(245, 247, 250, 0.78)',
        textColor: '#18181b',
        accentColor: '#007aff',
      },
      'camera-hud': {
        name: 'Camera Viewfinder HUD',
        width: 470,
        height: 80,
        title: 'RAW 35MM',
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(15, 16, 20, 0.86)',
        textColor: '#ffffff',
        accentColor: '#f59e0b',
      },
      'book-quote': {
        name: 'Sobekan Kutipan Buku',
        width: 430,
        height: 330,
        title: 'FIELD QUOTE',
        subtitle: 'Someday, we will find what we are looking for. Or maybe something much greater than that.',
        dateText: 'p. 20',
        bgColor: '#f2ece0',
        textColor: '#1f1d1a',
        accentColor: '#18181b',
      },
      'starburst-badge': {
        name: 'Badge Kertas Starburst',
        width: 390,
        height: 245,
        title: 'CORE MEMO!',
        subtitle: 'VOL. 20',
        dateText: '',
        bgColor: '#fde047',
        textColor: '#dc2626',
        accentColor: '#18181b',
      },
      'micro-callout': {
        name: 'Micro-Caption + Panah',
        width: 245,
        height: 155,
        title: 'walk walk',
        subtitle: '',
        dateText: '',
        bgColor: 'transparent',
        textColor: '#ffffff',
        accentColor: '#ffffff',
        arrowDir: 'down-left',
      },
      'gallery-placard': {
        name: 'Plakat Galeri Museum',
        width: 440,
        height: 300,
        title: 'CURATORIAL NOTE',
        subtitle: 'Restraint gives every frame the silence it needs to speak.',
        dateText: 'NO. 2026',
        bgColor: '#f5f0e7',
        textColor: '#221f1b',
        accentColor: '#a68754',
      },
      'specimen-label': {
        name: 'Label Spesimen Herbarium',
        width: 460,
        height: 280,
        title: 'FIELD ATLAS',
        subtitle: 'Collected under calm afternoon light, pressed & archived in sequence.',
        dateText: 'N 07° · E 112°',
        bgColor: '#f6f1e4',
        textColor: '#243228',
        accentColor: '#2f4538',
      },
      'field-compass': {
        name: 'Kompas Lapangan',
        width: 195,
        height: 195,
        title: 'N 07° · 2026',
        subtitle: '',
        dateText: '',
        bgColor: '#f4eee0',
        textColor: '#243228',
        accentColor: '#2f4538',
      },
      'expedition-pass': {
        name: 'Izin Ekspedisi Lapangan',
        width: 560,
        height: 210,
        title: 'HIGHLAND FIELD LOG',
        subtitle: 'Naturalist Field Dispatch & Route Index',
        dateText: 'PASS · 26',
        bgColor: '#f5eedc',
        textColor: '#213328',
        accentColor: '#9e422f',
        items: [
          { label: 'ELEVATION', value: '1235 MDPL' },
          { label: 'WEATHER', value: 'MISTY 17°C' },
          { label: 'SECTOR', value: 'N 07° · E 112°' },
        ],
      },
      'riso-stamp': {
        name: 'Stempel Risograph',
        width: 380,
        height: 290,
        title: 'LIMITED PRINT',
        subtitle: '2-tone risograph edition.',
        dateText: 'NO. 20',
        bgColor: '#f6f0e4',
        textColor: '#d94832',
        accentColor: '#1e3a6d',
      },
      'vertical-obi': {
        name: 'Pita Obi Vertikal Jepang',
        width: 86,
        height: 560,
        title: 'TOKYO PRESS · EDITION',
        subtitle: '',
        dateText: '26',
        bgColor: '#d94832',
        textColor: '#f6f0e4',
        accentColor: '#1e3a6d',
      },
      'drafting-scale': {
        name: 'Skala Drafting Arsitektur',
        width: 820,
        height: 68,
        title: 'SCALE 1:100',
        subtitle: 'SWISS GRID · MM',
        dateText: 'REV. 2026',
        bgColor: '#f0eee8',
        textColor: '#18191c',
        accentColor: '#d12c20',
      },
      'spec-table': {
        name: 'Tabel Spesifikasi Swiss',
        width: 360,
        height: 330,
        title: 'ARCHIVE SPEC',
        subtitle: 'EDITION 2026',
        dateText: 'REV. 20',
        bgColor: '#f2f0ea',
        textColor: '#18191c',
        accentColor: '#1b498c',
      },
    };

    const s = specs[variant];
    const width = s.width ?? 420;
    const height = s.height ?? 200;
    const el: WidgetElement = {
      id,
      kind: 'widget',
      variant,
      name: s.name ?? 'Widget',
      x: sx + Math.round((SLIDE_WIDTH - width) / 2),
      y: Math.round((h - height) / 2),
      width,
      height,
      rotation: (Math.random() - 0.5) * 4,
      zIndex: maxZ,
      opacity: 1,
      title: s.title ?? '',
      subtitle: s.subtitle ?? '',
      dateText: s.dateText ?? '',
      bgColor: s.bgColor ?? '#ffffff',
      textColor: s.textColor ?? '#18181b',
      accentColor: s.accentColor ?? '#3b82f6',
      items: s.items,
      showBinderClip: s.showBinderClip,
      seed: Math.floor(Math.random() * 9999),
    };

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, el],
    };
    set({ project: updated, selectedId: id });
    scheduleAutoSave(updated);
  },

  addText: (variant) => {
    const state = get();
    state.pushHistory();
    const theme = THEME_DEFINITIONS[state.project.themeId];
    const sx = state.activeSlideIndex * SLIDE_WIDTH;
    const h = getSlideHeight(state.project.aspectRatio);
    const id = `txt-${Date.now()}`;
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 60) + 1;

    const presets: Record<TextVariant, Partial<TextElement>> = {
      standard: { name: 'Judul Editorial', content: 'CORE MEMO', fontFamily: theme.headlineFont, fontSize: 82, color: '#ffffff', strokeColor: 'rgba(10,12,16,0.5)', width: 580, height: 120 },
      'ransom-note': { name: 'Judul Ransom-Note', content: 'PHOTO DUMP', fontFamily: theme.headlineFont, fontSize: 64, color: '#141518', bgColor: '#f5f2eb', width: 760, height: 130, seed: Math.floor(Math.random() * 9999) },
      'tape-label': { name: 'Label Dymo Tape', content: 'ARCHIVE #2026', fontFamily: theme.monoFont, fontSize: 22, color: '#ffffff', bgColor: '#141518', width: 390, height: 56 },
      highlighter: { name: 'Label Street Strip', content: 'OUTSIDE · 16:40', fontFamily: theme.monoFont, fontSize: 26, color: '#ffffff', bgColor: 'rgba(18,20,26,0.88)', width: 420, height: 64 },
      'outlined-bubble': { name: 'Judul Street Display', content: 'ONE DAY FUN', fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: 86, color: '#ffffff', strokeColor: '#111318', width: 640, height: 130 },
      'curved-arch': { name: 'Teks Lengkung Arch', content: 'UNTIL WE MEET AGAIN IN ANOTHER PLACE', fontFamily: '"Shantell Sans", cursive', fontSize: 34, color: '#fde047', width: 760, height: 220, curveStrength: 78 },
      'hollow-chalk': { name: 'Huruf Kapur Hollow', content: 'GET BUSY LIVING', fontFamily: '"Syne", sans-serif', fontSize: 74, color: '#ffffff', width: 720, height: 120 },
      'vertical-margin': { name: 'Teks Margin Vertikal', content: 'ISSUE 20 · ARCHIVE', fontFamily: theme.monoFont, fontSize: 20, color: '#1e3a6d', width: 62, height: 520 },
      'editorial-numeral': { name: 'Angka Editorial Raksasa', content: '01', fontFamily: theme.headlineFont, fontSize: 132, color: '#a68754', strokeColor: '#a68754', width: 210, height: 155 },
      'editorial-pullquote': { name: 'Pull-Quote Editorial', content: 'Restraint gives every frame the silence it needs to speak.', fontFamily: theme.bodyFont, fontSize: 26, color: '#221f1b', strokeColor: '#a68754', width: 640, height: 155 },
    };

    const p = presets[variant];
    const width = p.width ?? 500;
    const height = p.height ?? 120;
    const el: TextElement = {
      id,
      kind: 'text',
      variant,
      name: p.name ?? 'Teks',
      content: p.content ?? 'core memo',
      x: sx + Math.round((SLIDE_WIDTH - width) / 2),
      y: Math.round((h - height) / 2),
      width,
      height,
      rotation: -2,
      zIndex: maxZ,
      opacity: 1,
      fontFamily: p.fontFamily ?? theme.scriptFont,
      fontSize: p.fontSize ?? 64,
      fontWeight: 700,
      color: p.color ?? '#ffffff',
      bgColor: p.bgColor,
      strokeColor: p.strokeColor,
      align: 'center',
      seed: p.seed,
    };

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, el],
    };
    set({ project: updated, selectedId: id });
    scheduleAutoSave(updated);
  },

  addSticker: (variant) => {
    const state = get();
    state.pushHistory();
    const theme = THEME_DEFINITIONS[state.project.themeId];
    const sx = state.activeSlideIndex * SLIDE_WIDTH;
    const h = getSlideHeight(state.project.aspectRatio);
    const id = `user-stk-${Date.now()}`;
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 64) + 1;
    const isTape = variant === 'washi-tape';
    const isChecker = variant === 'checker-strip';
    const isDate = variant === 'date-stamp';
    const isBarcode = variant === 'barcode-tag';
    const isWide = variant === 'wavy-contour' || variant === 'chalk-rays' || variant === 'dotted-star-trail';
    const isLongMascot = variant === 'mascot-long-dog';
    const isMediumWideArt = variant === 'mascot-oneline-cat' || variant === 'art-pointing-hand';
    const isIndieArt = variant.startsWith('art-') || variant.startsWith('mascot-');
    const isCritter = variant === 'critter-peek' || variant === 'critter-float' || variant === 'critter-cloud';
    const width = isTape
      ? 240
      : isChecker
        ? 48
        : isDate
          ? 280
          : isBarcode
            ? 210
            : isWide
              ? 520
              : isLongMascot
                ? 440
                : isMediumWideArt
                  ? 280
                  : isIndieArt
                    ? 200
                    : isCritter
                      ? 185
                      : 150;
    const height = isTape
      ? 52
      : isChecker
        ? h
        : isDate
          ? 62
          : isBarcode
            ? 82
            : variant === 'chalk-rays'
              ? 260
              : isWide
                ? 180
                : isLongMascot
                  ? 140
                  : isMediumWideArt
                    ? 150
                    : isIndieArt
                      ? 200
                      : isCritter
                        ? 185
                        : 150;

    const defaultColor = isTape
      ? theme.tapeColors[0]
      : isDate
        ? '#ff7b29'
        : isBarcode || isChecker
          ? '#141518'
          : variant === 'critter-float' || variant === 'wavy-contour'
            ? '#93e5f8'
            : variant === 'critter-cloud'
              ? '#fde047'
              : '#ffffff';

    const el: StickerElement = {
      id,
      kind: 'sticker',
      variant,
      name: `Ornamen ${variant}`,
      x: sx + Math.round((SLIDE_WIDTH - width) / 2),
      y: isChecker ? 0 : Math.round((h - height) / 2),
      width,
      height,
      rotation: isTape ? -6 : 0,
      zIndex: maxZ,
      opacity: 0.96,
      color: defaultColor,
      secondaryColor: isIndieArt ? '#fde047' : '#141518',
      pattern: 'solid',
      seed: Math.floor(Math.random() * 9999),
    };

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, el],
    };
    set({ project: updated, selectedId: id });
    scheduleAutoSave(updated);
  },

  addCutoutElement: (mediaId, targetSlide) => {
    const state = get();
    state.pushHistory();
    const slideIdx = targetSlide ?? state.activeSlideIndex;
    const sx = slideIdx * SLIDE_WIDTH;
    const h = getSlideHeight(state.project.aspectRatio);
    const id = `cut-${Date.now()}`;
    const maxZ = Math.max(...state.project.elements.map((e) => e.zIndex), 54) + 1;
    const asset = mediaId ? state.mediaMap[mediaId] : undefined;
    const isAlreadyTransparent = Boolean(asset?.isCutout || asset?.name.toLowerCase().endsWith('.png'));

    const el: CutoutElement = {
      id,
      kind: 'cutout',
      name: asset ? `Stiker ${asset.name}` : 'Stiker Cutout',
      x: sx + 340,
      y: Math.round(h / 2 - 190),
      width: 380,
      height: 380,
      rotation: -5,
      zIndex: maxZ,
      opacity: 1,
      mediaId,
      outlineStyle: 'wobbly-white',
      outlineColor: '#ffffff',
      outlineWidth: 12,
      shapeMask: isAlreadyTransparent ? 'free' : 'organic',
      shadow: true,
      seed: Math.floor(Math.random() * 9999),
      filter: 'none',
    };

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: [...state.project.elements, el],
    };
    set({ project: updated, selectedId: id });
    scheduleAutoSave(updated);
  },

  uploadUserFiles: async (files) => {
    const allFiles = Array.from(files);
    // Preserve exact Windows Explorer / macOS Finder natural filename order on upload!
    const fileArr = allFiles
      .filter((f) => isSupportedImageFile(f))
      .sort((a, b) => comparePhotoNamesNatural(a.name, b.name));
    if (fileArr.length === 0) {
      if (allFiles.length > 0) {
        get().notify('Tidak ada file gambar yang valid ditemukan dalam pilihan tersebut.', 'error');
      }
      return 0;
    }

    const total = fileArr.length;
    set({
      uploadProgress: {
        active: true,
        current: 0,
        total,
        label: `Memproses 0/${total} foto...`,
      },
    });

    const newEntries: Record<string, MediaAsset> = {};
    const addedIds: string[] = [];
    let added = 0;
    let exifFixedCount = 0;
    let convertedCount = 0;
    let failedCount = 0;

    try {
      for (let i = 0; i < fileArr.length; i++) {
        const file = fileArr[i];
        set({
          uploadProgress: {
            active: true,
            current: i + 1,
            total,
            label: `Memuat ${i + 1}/${total} · ${file.name}`,
          },
        });
        try {
          // Extract real EXIF Date Taken from original JPEG/HEIC/TIFF bytes BEFORE conversion strips metadata!
          const exifTakenAt = await extractPhotoDateTaken(file);
          const { blob: readyBlob, wasExifFixed, wasConvertedFormat } = await decodeUniversalImageFile(file);
          if (wasExifFixed) exifFixedCount++;
          if (wasConvertedFormat) convertedCount++;

          const url = URL.createObjectURL(readyBlob);
          const { width, height, color, visualHash, sharpnessScore } = await analyzeImageFromUrl(url);
          const id = `user-${Date.now()}-${String(i).padStart(4, '0')}-${Math.random().toString(36).slice(2, 6)}`;
          const fallbackTime = file.lastModified || Date.now();
          const asset: MediaAsset = {
            id,
            name: file.name,
            url,
            width,
            height,
            aspectRatio: width / Math.max(1, height),
            lastModified: fallbackTime,
            takenAt: exifTakenAt ?? fallbackTime,
            visualHash,
            sharpnessScore,
            dominantHue: color.hue,
            dominantSat: color.sat,
            dominantLight: color.light,
            dominantHex: color.hex,
            isDemo: false,
            isCutout: false,
          };
          mediaBlobRegistry.set(id, readyBlob);
          await saveMediaRecord(asset, readyBlob);
          newEntries[id] = asset;
          addedIds.push(id);
          added++;

          // Commit incrementally every 4 photos during huge HEIC batches so user sees live thumbnails arrive immediately!
          if (added % 4 === 0) {
            const snapshot = { ...newEntries };
            set((s) => ({ mediaMap: { ...s.mediaMap, ...snapshot } }));
          }
        } catch {
          failedCount++;
        }
      }
    } finally {
      set({ uploadProgress: null });
    }

    if (added > 0) {
      set((s) => ({ mediaMap: { ...s.mediaMap, ...newEntries } }));
      const notes: string[] = [];
      if (convertedCount > 0) notes.push(`${convertedCount} HEIC/TIFF dikonversi`);
      if (exifFixedCount > 0) notes.push(`${exifFixedCount} EXIF diluruskan`);
      if (failedCount > 0) notes.push(`${failedCount} gagal dibaca`);
      const suffix = notes.length > 0 ? ` (${notes.join(', ')})` : '';
      get().notify(`${added} foto ditambahkan ke Photo Bin${suffix}`, 'success');

      void get()
        .runLocalOrientationScan(addedIds)
        .then((flagged) => {
          if (flagged > 0) {
            get().notify(
              `${flagged} foto terdeteksi miring ±90° — klik "Review & Luruskan" di Photo Bin!`,
              'info'
            );
          }
        });
    } else if (failedCount > 0) {
      get().notify(`Gagal membaca ${failedCount} file gambar. Pastikan file tidak rusak.`, 'error');
    }
    return added;
  },

  removeUserMedia: async (mediaId) => {
    await get().removeUserMediaBatch([mediaId]);
  },

  removeUserMediaBatch: async (mediaIds) => {
    const state = get();
    const idSet = new Set(
      mediaIds.filter((id) => {
        const asset = state.mediaMap[id];
        return Boolean(asset && !asset.isDemo);
      })
    );
    if (idSet.size === 0) return 0;

    state.pushHistory();
    const nextMap = { ...state.mediaMap };
    const nextSugs = { ...state.orientationSuggestions };

    for (const id of idSet) {
      const asset = nextMap[id];
      if (asset?.url) {
        try {
          URL.revokeObjectURL(asset.url);
        } catch {
          // Ignore non-blob URLs in test environments
        }
      }
      mediaBlobRegistry.delete(id);
      delete nextMap[id];
      delete nextSugs[id];
      await deleteMediaRecord(id).catch(() => {});
    }

    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind === 'background' && el.slot?.mediaId && idSet.has(el.slot.mediaId)) {
          return { ...el, slot: { ...el.slot, mediaId: null } };
        }
        if (el.kind === 'photoFrame') {
          return {
            ...el,
            slots: el.slots.map((s) => (s.mediaId && idSet.has(s.mediaId) ? { ...s, mediaId: null } : s)),
          };
        }
        if (el.kind === 'cutout' && el.mediaId && idSet.has(el.mediaId)) {
          return { ...el, mediaId: null };
        }
        return el;
      }),
    };

    set((s) => ({
      mediaMap: nextMap,
      orientationSuggestions: nextSugs,
      selectedMediaIds: s.selectedMediaIds.filter((id) => !idSet.has(id)),
      project: updated,
    }));
    scheduleAutoSave(updated);
    get().notify(`${idSet.size} foto dihapus dari Photo Bin`, 'info');
    return idSet.size;
  },

  smartAutoFill: (mode, options) => {
    const state = get();
    const userPhotos = Object.values(state.mediaMap).filter((m) => !m.isDemo && !m.isCutout);
    if (userPhotos.length === 0) {
      state.notify('Unggah fotomu dulu ke Photo Bin (bisa drag-drop puluhan foto sekaligus!)', 'error');
      return;
    }
    state.pushHistory();
    const nextProject = cloneProject(state.project);
    const themeDef = THEME_DEFINITIONS[nextProject.themeId];
    const includeBg = options?.includeBackgrounds ?? (!themeDef.usesTactileCanvas && !state.keepScenicBackgrounds);
    const hasManualTarget = nextProject.customSlotTarget !== undefined;
    const onlyEmpty = options?.onlyEmpty ?? false;
    const lockedSet = new Set((nextProject.lockedSlides ?? []).filter((s) => s >= 0 && s < nextProject.slideCount));
    const lockedMediaIds = collectLockedSlideMediaIds(nextProject, lockedSet);
    const slideOf = (el: SceneElement) =>
      Math.max(0, Math.min(nextProject.slideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));

    // When manual target is active & user has fewer photos than slots, clear ONLY unlocked foreground assignments first
    if (hasManualTarget && !onlyEmpty) {
      for (const el of nextProject.elements) {
        if (lockedSet.has(slideOf(el))) continue;
        if (el.kind === 'photoFrame') {
          el.slots.forEach((sl) => {
            sl.mediaId = null;
            sl.panX = 0;
            sl.panY = 0;
            sl.zoom = 1;
          });
        } else if (el.kind === 'cutout' && el.shapeMask !== 'free') {
          el.mediaId = null;
        }
      }
    }
    const assignments = computeSmartAssignments(nextProject.elements, userPhotos, mode, {
      includeBackgrounds: includeBg,
      onlyEmpty,
      allowRepeat: !hasManualTarget,
      avoidSimilarNeighbors: state.avoidSimilarNeighbors,
      excludeSlideIndices: lockedSet,
      excludeMediaIds: lockedMediaIds,
    });
    const filled = applyAssignmentsToProject(nextProject, assignments);
    fitSingleFramesInProject(nextProject, state.mediaMap);
    const matted = applySmartEditorialMatFallback(nextProject, state.mediaMap);

    nextProject.updatedAt = Date.now();
    set({ project: nextProject });
    scheduleAutoSave(nextProject);
    const modeLabel =
      mode === 'name-order'
        ? 'Urut Nama File (A→Z · persis folder)'
        : mode === 'chronological'
          ? 'Urut Waktu Foto (Date Taken)'
          : mode === 'color-harmony'
            ? 'Harmoni Warna Otomatis'
            : mode === 'ratio-fit'
              ? 'Pas Rasio Foto'
              : 'Acak Cerdas';
    const matNote = matted > 0 ? ` · ${matted} portrait fokus wajah` : '';
    const lockNote = lockedSet.size > 0 ? ` · ${lockedSet.size} slide terkunci aman` : '';
    const bgNote = !includeBg ? ' (BG terjaga)' : '';
    state.notify(`${filled} slot terisi otomatis (${modeLabel})${lockNote}${matNote}${bgNote}!`, 'success');
  },

  clearAllPhotoSlots: () => {
    const state = get();
    state.pushHistory();
    const updated: CarouselProject = {
      ...state.project,
      updatedAt: Date.now(),
      elements: state.project.elements.map((el) => {
        if (el.kind === 'background' && el.slot) {
          return { ...el, slot: { ...el.slot, mediaId: null } };
        }
        if (el.kind === 'photoFrame') {
          return { ...el, slots: el.slots.map((s) => ({ ...s, mediaId: null })) };
        }
        if (el.kind === 'cutout') {
          return { ...el, mediaId: null, panX: 0, panY: 0, zoom: 1 };
        }
        return el;
      }),
    };
    set({ project: updated });
    scheduleAutoSave(updated);
    state.notify('Semua slot foto dikosongkan — siap diisi fotomu!', 'info');
  },

  restoreDemoPhotos: () => {
    const state = get();
    state.pushHistory();
    const fresh = generateThemeProject(
      state.project.themeId,
      state.project.slideCount,
      state.project.aspectRatio,
      state.project.density,
      {
        fillWithDemo: true,
        projectName: state.project.name,
        ornamentLevel: state.project.ornamentLevel ?? 'rich',
      }
    );
    set({ project: fresh, selectedId: null });
    scheduleAutoSave(fresh);
    state.notify('Visual demo estetik dipulihkan', 'info');
  },

  registerCutoutMedia: async (asset, blob) => {
    mediaBlobRegistry.set(asset.id, blob);
    await saveMediaRecord(asset, blob).catch(() => {});
    set((s) => ({ mediaMap: { ...s.mediaMap, [asset.id]: asset } }));
  },

  setAiCutoutStatus: (status) => set({ aiCutoutStatus: status }),

  exportProjectJson: async () => {
    const { project, mediaMap } = get();
    return serializeProjectBundle(project, mediaMap, mediaBlobRegistry);
  },

  importProjectJson: async (jsonText) => {
    const state = get();
    const { project, restoredMedia } = await parseProjectBundle(jsonText);
    state.pushHistory();
    const additions: Record<string, MediaAsset> = {};
    for (const { asset, blob } of restoredMedia) {
      mediaBlobRegistry.set(asset.id, blob);
      additions[asset.id] = asset;
    }
    const normalizedProject: CarouselProject = {
      ...project,
      ornamentLevel: project.ornamentLevel ?? 'rich',
      crumpledPaperOpacity: project.crumpledPaperOpacity ?? 0,
    };
    set((s) => ({
      project: normalizedProject,
      mediaMap: { ...s.mediaMap, ...additions },
      selectedId: null,
      activeSlideIndex: 0,
    }));
    scheduleAutoSave(normalizedProject);
    state.notify(`Proyek "${normalizedProject.name}" berhasil dimuat!`, 'success');
  },
}));

function applyAssignmentsToProject(project: CarouselProject, assignments: Map<string, string>): number {
  let filled = 0;
  for (const el of project.elements) {
    if (el.kind === 'background' && el.slot) {
      const m = assignments.get(`${el.id}::-1`);
      if (m) {
        el.slot.mediaId = m;
        el.slot.panX = 0;
        el.slot.panY = 0;
        el.slot.zoom = 1;
        filled++;
      }
    } else if (el.kind === 'photoFrame') {
      el.slots.forEach((slot, idx) => {
        const m = assignments.get(`${el.id}::${idx}`);
        if (m) {
          slot.mediaId = m;
          slot.panX = 0;
          slot.panY = 0;
          slot.zoom = 1;
          filled++;
        }
      });
    } else if (el.kind === 'cutout' && el.shapeMask !== 'free') {
      const m = assignments.get(`${el.id}::-2`);
      if (m) {
        el.mediaId = m;
        el.panX = 0;
        el.panY = 0;
        el.zoom = 1;
        filled++;
      }
    }
  }
  return filled;
}

const AUTO_FIT_SINGLE_VARIANTS = new Set<PhotoFrameVariant>([
  'polaroid',
  'torn-photo',
  'plain-rounded',
  'postage-stamp',
  'postcard',
  'museum-mat',
  'folio-plate',
  'specimen-mount',
  'pressed-frame',
  'wax-seal-card',
  'riso-duotone-frame',
  'obi-strip-card',
  'blueprint-frame',
  'swiss-module',
  'index-folio',
]);

/**
 * 100% Cohesive Full-Bleed Smart Framing (Zero Auto-Shrink!):
 * Paired with Orientation-Pure Frame Clustering + Pinterest Asymmetric Bento + Auto-Flip Split Cards,
 * every slot renders clean edge-to-edge Full-Bleed (`cover`) by default with ZERO lone shrunken mini-boxes.
 * Automatically applies Upper-Third Portrait Focus (`panY = 0.42` -> object-position 29% from top)
 * whenever a portrait photo sits in a shorter/wider slot so heads & faces are never chopped off!
 * (Manual Paper Mount / Fit Utuh remains available anytime per-slot in RightInspector.)
 */
function elementSlideIndex(el: SceneElement, slideCount: number): number {
  return Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));
}

function collectLockedSlideMediaIds(project: CarouselProject, lockedSet: Set<number>): Set<string> {
  const ids = new Set<string>();
  if (lockedSet.size === 0) return ids;
  for (const el of project.elements) {
    if (el.kind === 'background') continue;
    if (!lockedSet.has(elementSlideIndex(el, project.slideCount))) continue;
    if (el.kind === 'photoFrame') {
      el.slots.forEach((sl) => {
        if (sl.mediaId) ids.add(sl.mediaId);
      });
    } else if (el.kind === 'cutout' && el.mediaId) {
      ids.add(el.mediaId);
    }
  }
  return ids;
}

function countFilledForegroundSlotsOnSlides(project: CarouselProject, slideSet: Set<number>): number {
  if (slideSet.size === 0) return 0;
  let filled = 0;
  for (const el of project.elements) {
    if (el.kind === 'background') continue;
    if (!slideSet.has(elementSlideIndex(el, project.slideCount))) continue;
    if (el.kind === 'photoFrame') filled += el.slots.filter((sl) => Boolean(sl.mediaId)).length;
    else if (el.kind === 'cutout' && el.shapeMask !== 'free' && el.mediaId) filled += 1;
  }
  return filled;
}

/**
 * Preserves locked slides 100% bit-for-bit across rebuilds (Slot Frame change, Slide Count, Density, Auto-Fit):
 * replaces only foreground elements on locked slides with exact deep-cloned elements from prevProject.
 */
function preserveLockedSlidesInRebuild(
  prevProject: CarouselProject,
  nextProject: CarouselProject,
  lockedSet: Set<number>
): void {
  if (lockedSet.size === 0) return;
  const keptNext = nextProject.elements.filter((el) => {
    if (el.kind === 'background') return true;
    return !lockedSet.has(elementSlideIndex(el, nextProject.slideCount));
  });
  const frozenPrev = prevProject.elements
    .filter((el) => {
      if (el.kind === 'background') return false;
      return lockedSet.has(elementSlideIndex(el, prevProject.slideCount));
    })
    .map((el) => JSON.parse(JSON.stringify(el)) as SceneElement);

  nextProject.elements = [...keptNext, ...frozenPrev];
  nextProject.lockedSlides = Array.from(lockedSet).sort((a, b) => a - b);
}

/**
 * On Theme Switch: lets locked slides adopt the new theme's cohesive visual aesthetic while faithfully
 * transplanting custom headlines/quotes (e.g. "1235 MDPL CORE"), chosen photos, AND exact crop/pan/zoom/filter!
 */
function transplantLockedSlidesAcrossThemeSwitch(
  prevProject: CarouselProject,
  nextProject: CarouselProject,
  lockedSet: Set<number>
): void {
  if (lockedSet.size === 0) return;
  for (const sIdx of lockedSet) {
    if (sIdx >= nextProject.slideCount) continue;

    // 1. Transplant Text contents (headlines & quotes) sorted top-to-bottom on slide sIdx
    const prevTexts = prevProject.elements
      .filter((el): el is TextElement => el.kind === 'text' && elementSlideIndex(el, prevProject.slideCount) === sIdx)
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const nextTexts = nextProject.elements
      .filter((el): el is TextElement => el.kind === 'text' && elementSlideIndex(el, nextProject.slideCount) === sIdx)
      .sort((a, b) => a.y - b.y || a.x - b.x);

    // Match primary large headline first (avoid overwriting decorative numerals like "01")
    const prevHeadline = prevTexts.find((t) => t.variant !== 'editorial-numeral' && t.variant !== 'vertical-margin');
    const nextHeadline = nextTexts.find((t) => t.variant !== 'editorial-numeral' && t.variant !== 'vertical-margin');
    if (prevHeadline && nextHeadline) {
      nextHeadline.content = prevHeadline.content;
    }
    const prevRest = prevTexts.filter((t) => t !== prevHeadline && t.variant !== 'editorial-numeral');
    const nextRest = nextTexts.filter((t) => t !== nextHeadline && t.variant !== 'editorial-numeral');
    for (let i = 0; i < Math.min(prevRest.length, nextRest.length); i++) {
      nextRest[i].content = prevRest[i].content;
    }

    // 2. Transplant Photo Slots (mediaId + exact panX/panY/zoom/fitMode/filter) in reading order
    const collectSlots = (proj: CarouselProject) => {
      const frames = proj.elements
        .filter((el): el is PhotoFrameElement => el.kind === 'photoFrame' && elementSlideIndex(el, proj.slideCount) === sIdx)
        .sort((a, b) => Math.floor(a.y / 180) - Math.floor(b.y / 180) || a.x - b.x);
      return frames.flatMap((f) => f.slots);
    };
    const prevSlots = collectSlots(prevProject).filter((sl) => Boolean(sl.mediaId));
    const nextSlots = collectSlots(nextProject);
    for (let i = 0; i < Math.min(prevSlots.length, nextSlots.length); i++) {
      const src = prevSlots[i];
      const dst = nextSlots[i];
      dst.mediaId = src.mediaId;
      dst.panX = src.panX;
      dst.panY = src.panY;
      dst.zoom = src.zoom;
      dst.fitMode = src.fitMode;
      dst.filter = src.filter;
    }
  }
}

function applySmartEditorialMatFallback(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>
): number {
  const lockedSet = new Set(project.lockedSlides ?? []);
  let upperThirdCount = 0;
  for (const el of project.elements) {
    if (el.kind !== 'photoFrame') continue;
    if (lockedSet.has(elementSlideIndex(el, project.slideCount))) continue;
    el.slots.forEach((slot, idx) => {
      if (!slot.mediaId) return;
      const asset = mediaMap[slot.mediaId];
      if (!asset || !asset.width || !asset.height) return;
      const photoRatio = Math.max(0.25, asset.aspectRatio || asset.width / asset.height);
      const slotRatio = estimateSlotAspectRatio(el, idx, mediaMap);

      slot.fitMode = 'cover';
      slot.panX = 0;
      slot.zoom = 1;
      if (photoRatio < 0.88 && slotRatio > photoRatio * 1.12) {
        slot.panY = 0.42;
        upperThirdCount++;
      } else {
        slot.panY = 0;
      }
    });
  }
  return upperThirdCount;
}

/**
 * Resizes single-slot photo frames so each frame's inner window matches its assigned photo's
 * natural aspect ratio, preserving visual center & area while preventing new sibling collisions.
 */
function fitSingleFramesInProject(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>,
  targetElementId?: string
): number {
  const slideH = getSlideHeight(project.aspectRatio);
  const totalW = project.slideCount * SLIDE_WIDTH;
  const lockedSet = new Set(project.lockedSlides ?? []);
  const allFrames = project.elements.filter((e): e is PhotoFrameElement => e.kind === 'photoFrame');
  let resizedCount = 0;

  for (const el of allFrames) {
    if (targetElementId && el.id !== targetElementId) continue;
    if (el.locked) continue;
    if (!targetElementId && lockedSet.has(elementSlideIndex(el, project.slideCount))) continue;
    if (el.slots.length !== 1 || !AUTO_FIT_SINGLE_VARIANTS.has(el.variant)) continue;

    const slot = el.slots[0];
    if (!slot?.mediaId) continue;
    const asset = mediaMap[slot.mediaId];
    if (!asset || !asset.width || !asset.height) continue;

    const photoRatio = Math.max(0.55, Math.min(1.85, asset.aspectRatio || asset.width / asset.height));
    const oldArea = Math.max(45000, el.width * el.height);
    const cx = el.x + el.width * 0.5;
    const cy = el.y + el.height * 0.5;

    let baseW = el.width;
    let baseH = el.height;

    if (el.variant === 'polaroid') {
      const padW = 36;
      const padH = 108;
      const innerArea = Math.max(25000, (el.width - padW) * (el.height - padH));
      const iw = Math.sqrt(innerArea * photoRatio);
      const ih = innerArea / iw;
      baseW = Math.max(230, Math.min(600, iw + padW));
      baseH = Math.max(260, Math.min(620, ih + padH));
    } else if (el.variant === 'postage-stamp') {
      const outerRatio = Math.max(0.62, Math.min(1.55, photoRatio * (0.78 / 0.836)));
      baseW = Math.max(220, Math.min(540, Math.sqrt(oldArea * outerRatio)));
      baseH = Math.max(220, Math.min(560, oldArea / baseW));
    } else if (el.variant === 'postcard' || el.variant === 'wax-seal-card') {
      // Split-Card Composition Guard: horizontal split for landscape photos, balanced Vertical Bookplate (>=360px wide!) for portraits
      if (photoRatio >= 1.05) {
        const outerRatio = Math.max(1.28, Math.min(1.72, photoRatio * (0.88 / 0.56)));
        baseW = Math.max(460, Math.min(680, Math.sqrt(oldArea * outerRatio)));
        baseH = Math.max(300, Math.min(480, oldArea / baseW));
      } else {
        const outerRatio = Math.max(0.74, Math.min(0.96, photoRatio * (0.63 / 0.88) + 0.25));
        baseW = Math.max(365, Math.min(520, Math.sqrt(oldArea * outerRatio)));
        baseH = Math.max(410, Math.min(560, oldArea / baseW));
      }
    } else {
      // torn-photo / plain-rounded / museum-mat / specimen-mount / pressed-frame / etc.
      const pad = 16;
      const innerArea = Math.max(25000, (el.width - pad) * (el.height - pad));
      const iw = Math.sqrt(innerArea * photoRatio);
      const ih = innerArea / iw;
      baseW = Math.max(230, Math.min(600, iw + pad));
      baseH = Math.max(260, Math.min(620, ih + pad));
    }

    // Smart Composition Guard: cap global auto-morph drift to ±28% from template blueprint
    // so NO frame ever turns into a skinny tower or breaks slide balance!
    if (!targetElementId) {
      baseW = Math.max(el.width * 0.76, Math.min(el.width * 1.28, baseW));
      baseH = Math.max(el.height * 0.76, Math.min(el.height * 1.28, baseH));
    }

    // Measure current max overlap with sibling photoFrames so auto-fit never introduces new collisions
    const siblings = allFrames.filter((o) => o.id !== el.id);
    const maxOverlapOf = (rect: { x: number; y: number; width: number; height: number }) => {
      let worst = 0;
      for (const s of siblings) {
        const r = computeRectOverlapRatio(rect, s);
        if (r > worst) worst = r;
      }
      return worst;
    };

    const prevMaxOverlap = maxOverlapOf(el);
    const allowedOverlap = Math.max(0.15, prevMaxOverlap + 0.03);

    let chosen: { x: number; y: number; width: number; height: number } | null = null;
    for (const shrink of [1, 0.9, 0.82]) {
      const w = Math.round(baseW * shrink);
      const h = Math.round(baseH * shrink);
      const x = Math.round(Math.max(18, Math.min(totalW - w - 18, cx - w * 0.5)));
      const y = Math.round(Math.max(20, Math.min(slideH - h - 20, cy - h * 0.5)));
      const cand = { x, y, width: w, height: h };
      if (targetElementId || maxOverlapOf(cand) <= allowedOverlap) {
        chosen = cand;
        break;
      }
    }

    if (!chosen) continue;

    const changed =
      Math.abs(chosen.width - el.width) >= 6 ||
      Math.abs(chosen.height - el.height) >= 6 ||
      slot.panX !== 0 ||
      slot.panY !== 0 ||
      slot.zoom !== 1;

    if (changed) {
      el.x = chosen.x;
      el.y = chosen.y;
      el.width = chosen.width;
      el.height = chosen.height;
      slot.panX = 0;
      slot.panY = 0;
      slot.zoom = 1;
      resizedCount++;
    }
  }

  return resizedCount;
}
