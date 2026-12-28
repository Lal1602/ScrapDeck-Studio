import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  Move,
  PenTool,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { BrushStyle, SceneElement, SLIDE_WIDTH } from '../../types/scene';
import {
  countForegroundPhotoSlots,
  countPhotoSlots,
  getSlotTargetBounds,
  solveOptimalSlideCountForTargetSlots,
} from '../../templates/blueprintEngine';
import { isElementVisibleAtOrnamentLevel } from '../../templates/ornamentEngine';
import { getCrumpledPaperDataUrl, getFilmGrainDataUrl } from '../../utils/filters';
import { crossesSlideSeam, getSlideHeight, getTotalWidth } from '../../utils/geometry';
import { BackgroundView } from './BackgroundView';
import { CutoutView } from './CutoutView';
import { buildSmoothStrokePath, DrawingView } from './DrawingView';
import { PhotoFrameView } from './PhotoFrameView';
import { SlotRef } from './PhotoSlotView';
import { StickerView } from './StickerView';
import { TextView } from './TextView';
import { WidgetView } from './WidgetView';

const BRUSH_SWATCHES = ['#ffffff', '#93e5f8', '#fde047', '#a3b18a', '#141518', '#3b82f6', '#ef4444'];

const SOLID_BOX_STICKERS = new Set([
  'washi-tape',
  'checker-strip',
  'date-stamp',
  'barcode-tag',
  'grid-patch',
  'brass-clip',
  'binder-clip',
  'thought-bubble',
]);

function isSparseVectorElement(el: SceneElement): boolean {
  if (el.kind === 'drawing') return true;
  if (el.kind === 'sticker' && !SOLID_BOX_STICKERS.has(el.variant)) return true;
  return false;
}

function buildElementTransform(el: SceneElement): string | undefined {
  const parts: string[] = [];
  if (el.rotation !== 0) parts.push(`rotate(${el.rotation}deg)`);
  if (el.flipX || el.flipY) parts.push(`scale(${el.flipX ? -1 : 1}, ${el.flipY ? -1 : 1})`);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

type DragMode =
  | { kind: 'move'; startX: number; startY: number; origX: number; origY: number }
  | {
      kind: 'resize';
      handle: ResizeHandle;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
      origRot: number;
    }
  | { kind: 'rotate'; centerX: number; centerY: number; startAngle: number; origRot: number };

interface SwapDragState {
  from: SlotRef;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  isDragging: boolean;
  hoverTarget: SlotRef | null;
}

interface CropPanDragState {
  elementId: string;
  slotIndex: number;
  startX: number;
  startY: number;
  origPanX: number;
  origPanY: number;
  rotDeg: number;
  extraX: number;
  extraY: number;
}

function findPhotoSlotAtClientPoint(clientX: number, clientY: number, exclude: SlotRef): SlotRef | null {
  if (typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function') return null;
  const els = document.elementsFromPoint(clientX, clientY);
  for (const node of els) {
    const slotEl = (node as HTMLElement).closest?.('[data-element-id][data-slot-index]') as HTMLElement | null;
    if (!slotEl) continue;
    const elId = slotEl.dataset.elementId;
    const sIdx = Number(slotEl.dataset.slotIndex);
    if (!elId || !Number.isFinite(sIdx) || (sIdx < 0 && sIdx !== -2)) continue;
    if (elId === exclude.elementId && sIdx === exclude.slotIndex) continue;
    return { elementId: elId, slotIndex: sIdx };
  }
  return null;
}

export const SeamlessCanvas: React.FC = () => {
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const selectedId = useStudioStore((s) => s.selectedId);
  const selectedSlotIndex = useStudioStore((s) => s.selectedSlotIndex);
  const swapSource = useStudioStore((s) => s.swapSource);
  const cropTarget = useStudioStore((s) => s.cropTarget);
  const isLayoutLocked = useStudioStore((s) => s.isLayoutLocked);
  const showSeamGuides = useStudioStore((s) => s.showSeamGuides);
  const zoom = useStudioStore((s) => s.zoom);
  const activeSlideIndex = useStudioStore((s) => s.activeSlideIndex);
  const isBrushMode = useStudioStore((s) => s.isBrushMode);
  const brushStyle = useStudioStore((s) => s.brushStyle);
  const brushColor = useStudioStore((s) => s.brushColor);
  const brushWidth = useStudioStore((s) => s.brushWidth);

  const selectElement = useStudioStore((s) => s.selectElement);
  const setSwapSource = useStudioStore((s) => s.setSwapSource);
  const setCropTarget = useStudioStore((s) => s.setCropTarget);
  const updateElement = useStudioStore((s) => s.updateElement);
  const updatePhotoSlot = useStudioStore((s) => s.updatePhotoSlot);
  const pushHistory = useStudioStore((s) => s.pushHistory);
  const assignMediaToSlot = useStudioStore((s) => s.assignMediaToSlot);
  const swapPhotoSlots = useStudioStore((s) => s.swapPhotoSlots);
  const autoFitFramesToPhotos = useStudioStore((s) => s.autoFitFramesToPhotos);
  const setCustomSlotTarget = useStudioStore((s) => s.setCustomSlotTarget);
  const notify = useStudioStore((s) => s.notify);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setActiveSlideIndex = useStudioStore((s) => s.setActiveSlideIndex);
  const setBrushMode = useStudioStore((s) => s.setBrushMode);
  const setBrushStyle = useStudioStore((s) => s.setBrushStyle);
  const setBrushColor = useStudioStore((s) => s.setBrushColor);
  const setBrushWidth = useStudioStore((s) => s.setBrushWidth);
  const addDrawingStroke = useStudioStore((s) => s.addDrawingStroke);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const deleteElement = useStudioStore((s) => s.deleteElement);
  const duplicateElement = useStudioStore((s) => s.duplicateElement);
  const nudgeElementAcrossSeam = useStudioStore((s) => s.nudgeElementAcrossSeam);
  const toggleSlideLock = useStudioStore((s) => s.toggleSlideLock);

  const lockedSlideSet = useMemo(() => new Set(project.lockedSlides ?? []), [project.lockedSlides]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{ elementId: string; mode: DragMode } | null>(null);
  const [swapDrag, setSwapDrag] = useState<SwapDragState | null>(null);
  const swapDragRef = useRef<SwapDragState | null>(null);
  const [cropPanDrag, setCropPanDrag] = useState<CropPanDragState | null>(null);
  const cropPanDragRef = useRef<CropPanDragState | null>(null);
  const cropHistoryRecordedRef = useRef(false);
  const [liveStroke, setLiveStroke] = useState<Array<{ x: number; y: number }> | null>(null);
  const liveStrokeRef = useRef<Array<{ x: number; y: number }> | null>(null);
  const [viewportMetrics, setViewportMetrics] = useState({ scrollLeft: 0, clientWidth: 1400, clientHeight: 760 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const [overlapStackIds, setOverlapStackIds] = useState<string[]>([]);
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [showSlotPopover, setShowSlotPopover] = useState(false);
  const [slotDraftValue, setSlotDraftValue] = useState<string>('');
  const slotPopoverRef = useRef<HTMLDivElement>(null);
  const historyRecordedRef = useRef(false);

  const slideH = getSlideHeight(project.aspectRatio);
  const totalW = getTotalWidth(project.slideCount);
  const grainUrl = useMemo(() => getFilmGrainDataUrl(), []);
  const crumpledUrl = useMemo(() => getCrumpledPaperDataUrl(), []);

  const activeOrnamentLevel = project.ornamentLevel ?? 'rich';

  const sortedElements = useMemo(
    () =>
      project.elements
        .filter((el) => isElementVisibleAtOrnamentLevel(el, activeOrnamentLevel))
        .sort((a, b) => a.zIndex - b.zIndex),
    [project.elements, activeOrnamentLevel]
  );

  const totalPhotoSlots = useMemo(() => countPhotoSlots(project.elements), [project.elements]);
  const fgPhotoSlots = useMemo(() => countForegroundPhotoSlots(project.elements), [project.elements]);
  const userPhotoCount = useMemo(
    () => Object.values(mediaMap).filter((m) => !m.isDemo && !m.isCutout).length,
    [mediaMap]
  );
  const slotBounds = useMemo(() => getSlotTargetBounds(), []);
  const previewTargetNum = Math.max(
    slotBounds.min,
    Math.min(slotBounds.max, parseInt(slotDraftValue, 10) || fgPhotoSlots)
  );
  const previewSolved = useMemo(
    () =>
      showSlotPopover
        ? solveOptimalSlideCountForTargetSlots(project.themeId, project.aspectRatio, project.density, previewTargetNum)
        : { slideCount: project.slideCount, naturalSlots: fgPhotoSlots },
    [showSlotPopover, project.themeId, project.aspectRatio, project.density, previewTargetNum, project.slideCount, fgPhotoSlots]
  );

  useEffect(() => {
    if (!showSlotPopover) return;
    const onPointerDown = (e: PointerEvent) => {
      if (slotPopoverRef.current && !slotPopoverRef.current.contains(e.target as Node)) {
        setShowSlotPopover(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSlotPopover(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [showSlotPopover]);

  const applySlotTargetDraft = (rawValue?: number) => {
    const parsed = rawValue !== undefined ? rawValue : parseInt(slotDraftValue, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(slotBounds.min, Math.min(slotBounds.max, Math.round(parsed)));
    setSlotDraftValue(String(clamped));
    setCustomSlotTarget(clamped);
    setShowSlotPopover(false);
  };
  const filledFgSlots = useMemo(() => {
    let filled = 0;
    for (const el of project.elements) {
      if (el.kind === 'photoFrame') {
        for (const sl of el.slots) {
          if (sl.mediaId) filled++;
        }
      } else if (el.kind === 'cutout' && el.shapeMask !== 'free' && el.mediaId) {
        filled++;
      }
    }
    return filled;
  }, [project.elements]);

  // Fit slides comfortably vertically on mount (no vertical scrollbar until zoomed-in) & track viewport size
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ch = el.clientHeight || 760;
    const fitZoom = Math.max(0.22, Math.min(0.62, (ch - 96) / slideH));
    setZoom(Number(fitZoom.toFixed(2)));
    setViewportMetrics({ scrollLeft: el.scrollLeft, clientWidth: el.clientWidth || 1400, clientHeight: ch });

    const ro = new ResizeObserver(() => {
      if (!scrollRef.current) return;
      setViewportMetrics((prev) => ({
        ...prev,
        clientWidth: scrollRef.current?.clientWidth || prev.clientWidth,
        clientHeight: scrollRef.current?.clientHeight || prev.clientHeight,
      }));
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show vertical scrollbar ONLY when canvas is zoomed-in taller than the viewport
  const isZoomedVertically =
    viewportMetrics.clientHeight > 0 && Math.ceil(slideH * zoom) + 84 > viewportMetrics.clientHeight;

  useEffect(() => {
    if (!isZoomedVertically && scrollRef.current && scrollRef.current.scrollTop !== 0) {
      scrollRef.current.scrollTop = 0;
    }
  }, [isZoomedVertically]);

  // Native non-passive wheel handler:
  //   - Ctrl+Scroll (or trackpad pinch): smooth cursor-anchored canvas zoom (blocks browser page zoom!)
  //   - Shift+Scroll: strictly horizontal pan along the 20-slide strip (zero vertical jitter!)
  //   - Plain vertical scroll: scrolls vertically when zoomed-in (never hijacks sideways!)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const curZoom = zoomRef.current;
        const step = e.deltaY < 0 ? Math.max(0.04, curZoom * 0.1) : -Math.max(0.04, curZoom * 0.1);
        const nextZoom = Number(Math.max(0.18, Math.min(1.5, curZoom + step)).toFixed(2));
        if (nextZoom === curZoom) return;

        const rect = el.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const canvasX = (el.scrollLeft + mx - 64) / curZoom;
        const canvasY = (el.scrollTop + my - 40) / curZoom;

        zoomRef.current = nextZoom;
        setZoom(nextZoom);

        window.requestAnimationFrame(() => {
          const targetLeft = Math.max(0, canvasX * nextZoom + 64 - mx);
          const targetTop = Math.max(0, canvasY * nextZoom + 40 - my);
          el.scrollLeft = targetLeft;
          if (Math.ceil(slideH * nextZoom) + 84 > el.clientHeight) {
            el.scrollTop = targetTop;
          } else {
            el.scrollTop = 0;
          }
        });
        return;
      }

      if (e.shiftKey) {
        e.preventDefault();
        const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        el.scrollLeft += delta;
        return;
      }

      // Plain vertical wheel when NOT zoomed-in: absorb cleanly so vertical scrollbar never flickers
      // and horizontal scroll strictly requires Shift+Scroll (or horizontal trackpad swipe deltaX)
      const verticalOverflow = Math.ceil(slideH * zoomRef.current) + 84 > el.clientHeight;
      if (!verticalOverflow && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        e.preventDefault();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [slideH, setZoom]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }

      if ((e.key === 'Escape' || e.key === 'Enter') && cropTarget) {
        e.preventDefault();
        setCropTarget(null);
        return;
      }

      if (e.key === 'Escape' && swapSource) {
        e.preventDefault();
        setSwapSource(null);
        return;
      }

      if (e.key === 'Escape' && isBrushMode) {
        e.preventDefault();
        setBrushMode(false);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setBrushMode(!isBrushMode);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !isLayoutLocked) {
        const el = project.elements.find((item) => item.id === selectedId);
        if (el && el.kind !== 'background') {
          e.preventDefault();
          deleteElement(selectedId);
        }
        return;
      }

      if (cropTarget && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const el = project.elements.find((item) => item.id === cropTarget.elementId);
        if (!el) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.14 : 0.05;
        const curPanX =
          el.kind === 'photoFrame'
            ? (el.slots[cropTarget.slotIndex]?.panX ?? 0)
            : el.kind === 'cutout'
              ? (el.panX ?? 0)
              : el.kind === 'background'
                ? (el.slot?.panX ?? 0)
                : 0;
        const curPanY =
          el.kind === 'photoFrame'
            ? (el.slots[cropTarget.slotIndex]?.panY ?? 0)
            : el.kind === 'cutout'
              ? (el.panY ?? 0)
              : el.kind === 'background'
                ? (el.slot?.panY ?? 0)
                : 0;
        const dpx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dpy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updatePhotoSlot(
          cropTarget.elementId,
          cropTarget.slotIndex,
          {
            panX: Number(Math.max(-1, Math.min(1, curPanX + dpx)).toFixed(3)),
            panY: Number(Math.max(-1, Math.min(1, curPanY + dpy)).toFixed(3)),
          },
          true
        );
        return;
      }

      if (selectedId && !isLayoutLocked && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const el = project.elements.find((item) => item.id === selectedId);
        if (!el || el.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 20 : 4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateElement(el.id, { x: el.x + dx, y: el.y + dy }, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, isLayoutLocked, isBrushMode, swapSource, cropTarget, setSwapSource, setCropTarget, setBrushMode, project.elements, undo, redo, deleteElement, duplicateElement, updateElement, updatePhotoSlot]);

  // Direct Canva/IG-style in-frame Crop/Pan pointer tracking (1:1 rotation-aware pixel tracking!)
  useEffect(() => {
    if (!cropPanDrag) return;

    const onMove = (e: PointerEvent) => {
      const cur = cropPanDragRef.current;
      if (!cur) return;
      if (!cropHistoryRecordedRef.current) {
        pushHistory();
        cropHistoryRecordedRef.current = true;
      }

      const gdx = (e.clientX - cur.startX) / zoom;
      const gdy = (e.clientY - cur.startY) / zoom;
      const rad = (-cur.rotDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const localDx = gdx * cos - gdy * sin;
      const localDy = gdx * sin + gdy * cos;

      const nextPanX =
        cur.extraX > 4
          ? Number(Math.max(-1, Math.min(1, cur.origPanX + localDx / (0.5 * cur.extraX))).toFixed(3))
          : cur.origPanX;
      const nextPanY =
        cur.extraY > 4
          ? Number(Math.max(-1, Math.min(1, cur.origPanY + localDy / (0.5 * cur.extraY))).toFixed(3))
          : cur.origPanY;

      updatePhotoSlot(cur.elementId, cur.slotIndex, { panX: nextPanX, panY: nextPanY }, false);
    };

    const onUp = () => {
      cropPanDragRef.current = null;
      cropHistoryRecordedRef.current = false;
      setCropPanDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [cropPanDrag !== null, zoom, pushHistory, updatePhotoSlot]);

  const handleBeginCropMode = (elementId: string, slotIndex: number) => {
    const el = project.elements.find((item) => item.id === elementId);
    if (!el) return;
    // If slot was in 'contain' or 'editorial-mat' mode, switch to 'cover' so cropping/panning works immediately
    if (el.kind === 'photoFrame' && el.slots[slotIndex]?.fitMode && el.slots[slotIndex]?.fitMode !== 'cover') {
      updatePhotoSlot(elementId, slotIndex, { fitMode: 'cover' }, true);
    }
    setCropTarget({ elementId, slotIndex });
  };

  const handleBeginCropPan = (e: React.PointerEvent, elementId: string, slotIndex: number) => {
    if (e.button !== 0 || isBrushMode) return;
    const el = project.elements.find((item) => item.id === elementId);
    if (!el) return;

    let mediaId: string | null = null;
    let origPanX = 0;
    let origPanY = 0;
    let slotZoom = 1;
    if (el.kind === 'photoFrame') {
      const sl = el.slots[slotIndex];
      if (!sl?.mediaId) return;
      mediaId = sl.mediaId;
      origPanX = sl.panX;
      origPanY = sl.panY;
      slotZoom = Math.max(1, sl.zoom);
    } else if (el.kind === 'cutout') {
      if (!el.mediaId) return;
      mediaId = el.mediaId;
      origPanX = el.panX ?? 0;
      origPanY = el.panY ?? 0;
      slotZoom = Math.max(1, el.zoom ?? 1);
    } else if (el.kind === 'background' && el.slot?.mediaId) {
      mediaId = el.slot.mediaId;
      origPanX = el.slot.panX;
      origPanY = el.slot.panY;
      slotZoom = Math.max(1, el.slot.zoom);
    }
    if (!mediaId) return;

    const asset = mediaMap[mediaId];
    const iw = asset?.width || 1200;
    const ih = asset?.height || 1200;

    // Measure actual unrotated slot box size in canvas pixels
    const slotRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const slotW = Math.max(60, slotRect.width / zoom);
    const slotH = Math.max(60, slotRect.height / zoom);
    const scaleCover = Math.max(slotW / iw, slotH / ih) * slotZoom;
    const extraX = Math.max(0, iw * scaleCover - slotW);
    const extraY = Math.max(0, ih * scaleCover - slotH);

    cropHistoryRecordedRef.current = false;
    const drag: CropPanDragState = {
      elementId,
      slotIndex,
      startX: e.clientX,
      startY: e.clientY,
      origPanX,
      origPanY,
      rotDeg: el.rotation || 0,
      extraX,
      extraY,
    };
    cropPanDragRef.current = drag;
    setCropPanDrag(drag);
  };

  // Pure Pointer-Events Dual Swap Gesture:
  // - Click Swap (<8px movement) -> toggles Click-to-Swap mode (works across all 20 slides!)
  // - Hold & Drag Swap (>=8px)   -> live floating ghost thumbnail + elementsFromPoint hit-test + instant swap on drop!
  useEffect(() => {
    if (!swapDrag) return;

    const onMove = (e: PointerEvent) => {
      const cur = swapDragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const isDragging = cur.isDragging || dist >= 8;

      // Gentle horizontal auto-scroll when dragging near viewport edges so users can drag-swap across neighboring slides
      const scroller = scrollRef.current;
      if (isDragging && scroller) {
        const rect = scroller.getBoundingClientRect();
        if (e.clientX < rect.left + 72) {
          scroller.scrollLeft -= 22;
        } else if (e.clientX > rect.right - 72) {
          scroller.scrollLeft += 22;
        }
      }

      const hoverTarget = isDragging ? findPhotoSlotAtClientPoint(e.clientX, e.clientY, cur.from) : null;
      const next: SwapDragState = {
        ...cur,
        curX: e.clientX,
        curY: e.clientY,
        isDragging,
        hoverTarget,
      };
      swapDragRef.current = next;
      setSwapDrag(next);
    };

    const onUp = (e: PointerEvent) => {
      const cur = swapDragRef.current;
      swapDragRef.current = null;
      setSwapDrag(null);
      if (!cur) return;

      if (cur.isDragging) {
        const target = findPhotoSlotAtClientPoint(e.clientX, e.clientY, cur.from) ?? cur.hoverTarget;
        if (target) {
          swapPhotoSlots(cur.from.elementId, cur.from.slotIndex, target.elementId, target.slotIndex);
          selectElement(target.elementId, target.slotIndex);
        } else {
          notify('Lepaskan di atas bingkai foto lain untuk menukar (atau klik sekali tombol Swap untuk Mode Tukar).', 'info');
        }
      } else {
        // Click without drag -> toggle Click-to-Swap Mode!
        const activeSwap = useStudioStore.getState().swapSource;
        if (
          activeSwap &&
          activeSwap.elementId === cur.from.elementId &&
          activeSwap.slotIndex === cur.from.slotIndex
        ) {
          setSwapSource(null);
        } else {
          setSwapSource(cur.from);
        }
      }
    };

    const onCancel = () => {
      swapDragRef.current = null;
      setSwapDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onCancel);
    };
  }, [swapDrag !== null, swapPhotoSlots, selectElement, setSwapSource, notify]);

  const handleBeginSwapGesture = (e: React.PointerEvent, elementId: string, slotIndex: number) => {
    if (e.button !== 0 || isBrushMode) return;
    e.stopPropagation();
    e.preventDefault();
    const initial: SwapDragState = {
      from: { elementId, slotIndex },
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
      isDragging: false,
      hoverTarget: null,
    };
    swapDragRef.current = initial;
    setSwapDrag(initial);
  };

  // Global pointer move/up during drag/resize/rotate
  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: PointerEvent) => {
      if (!historyRecordedRef.current) {
        pushHistory();
        historyRecordedRef.current = true;
      }
      const { elementId, mode } = dragState;
      if (mode.kind === 'move') {
        const dx = (e.clientX - mode.startX) / zoom;
        const dy = (e.clientY - mode.startY) / zoom;
        updateElement(elementId, {
          x: Math.round(mode.origX + dx),
          y: Math.round(mode.origY + dy),
        });
      } else if (mode.kind === 'resize') {
        const gdx = (e.clientX - mode.startX) / zoom;
        const gdy = (e.clientY - mode.startY) / zoom;
        const rad = (mode.origRot * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // Project pointer delta onto rotated element's local axes so anchor edge/corner stays pinned!
        const localDx = gdx * cos + gdy * sin;
        const localDy = -gdx * sin + gdy * cos;

        const hasE = mode.handle.includes('e');
        const hasW = mode.handle.includes('w');
        const hasS = mode.handle.includes('s');
        const hasN = mode.handle.includes('n');
        const isCorner = (hasE || hasW) && (hasS || hasN);
        const minSize = 36;

        const rawDW = hasE ? localDx : hasW ? -localDx : 0;
        const rawDH = hasS ? localDy : hasN ? -localDy : 0;

        const nextW = Math.max(minSize, mode.origW + rawDW);
        let nextH = Math.max(minSize, mode.origH + rawDH);

        if (e.shiftKey && isCorner) {
          const aspect = mode.origW / Math.max(1, mode.origH);
          nextH = Math.max(minSize, nextW / aspect);
        }

        const actualDW = nextW - mode.origW;
        const actualDH = nextH - mode.origH;
        const shiftU = hasE ? actualDW / 2 : hasW ? -actualDW / 2 : 0;
        const shiftV = hasS ? actualDH / 2 : hasN ? -actualDH / 2 : 0;

        const origCx = mode.origX + mode.origW / 2;
        const origCy = mode.origY + mode.origH / 2;
        const newCx = origCx + shiftU * cos - shiftV * sin;
        const newCy = origCy + shiftU * sin + shiftV * cos;

        updateElement(elementId, {
          x: Math.round(newCx - nextW / 2),
          y: Math.round(newCy - nextH / 2),
          width: Math.round(nextW),
          height: Math.round(nextH),
        });
      } else if (mode.kind === 'rotate') {
        const angle = (Math.atan2(e.clientY - mode.centerY, e.clientX - mode.centerX) * 180) / Math.PI;
        let nextRot = mode.origRot + (angle - mode.startAngle);
        if (e.shiftKey) {
          nextRot = Math.round(nextRot / 5) * 5;
        } else if (Math.abs(nextRot % 90) < 2.5) {
          nextRot = Math.round(nextRot / 90) * 90;
        }
        updateElement(elementId, { rotation: Number(nextRot.toFixed(1)) });
      }
    };

    const onUp = () => {
      setDragState(null);
      historyRecordedRef.current = false;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [dragState, zoom, pushHistory, updateElement]);

  // Update active slide index & virtualized visible window smoothly as user scrolls
  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const sl = container.scrollLeft;
    const cw = container.clientWidth || 1400;
    const ch = container.clientHeight || 760;
    setViewportMetrics((prev) =>
      Math.abs(prev.scrollLeft - sl) > 24 || prev.clientWidth !== cw || prev.clientHeight !== ch
        ? { scrollLeft: sl, clientWidth: cw, clientHeight: ch }
        : prev
    );
    const centerPx = sl + cw / 2 - 64;
    const canvasX = centerPx / zoom;
    const idx = Math.max(0, Math.min(project.slideCount - 1, Math.floor(canvasX / SLIDE_WIDTH)));
    if (idx !== activeSlideIndex) {
      setActiveSlideIndex(idx);
    }
  };

  const scrollToSlide = (idx: number) => {
    const container = scrollRef.current;
    if (!container) return;
    setActiveSlideIndex(idx);
    const slideCenter = (idx * SLIDE_WIDTH + SLIDE_WIDTH / 2) * zoom + 64;
    const targetLeft = Math.max(0, slideCenter - container.clientWidth / 2);
    setViewportMetrics((prev) => ({
      scrollLeft: targetLeft,
      clientWidth: container.clientWidth || prev.clientWidth,
      clientHeight: container.clientHeight || prev.clientHeight,
    }));
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  const findOverlappingIdsAtClientPoint = (clientX: number, clientY: number): string[] => {
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return [];
    const px = (clientX - rect.left) / zoom;
    const py = (clientY - rect.top) / zoom;
    const hits: SceneElement[] = [];
    for (let i = sortedElements.length - 1; i >= 0; i--) {
      const item = sortedElements[i];
      if (item.kind === 'background') continue;
      const cx = item.x + item.width / 2;
      const cy = item.y + item.height / 2;
      const dx = px - cx;
      const dy = py - cy;
      const rad = (-item.rotation * Math.PI) / 180;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= item.width / 2 + 8 && Math.abs(ly) <= item.height / 2 + 8) {
        hits.push(item);
      }
    }
    return hits.map((h) => h.id);
  };

  const startMove = (e: React.PointerEvent, el: SceneElement) => {
    if (isBrushMode) return;
    if (e.button !== 0) return;
    e.stopPropagation();

    const stack = findOverlappingIdsAtClientPoint(e.clientX, e.clientY);
    setOverlapStackIds(stack);
    setShowLayerMenu(false);

    // Alt+Click cycles cleanly through overlapping stacked layers!
    let targetEl = el;
    if (e.altKey && stack.length > 1) {
      const curIdx = selectedId ? stack.indexOf(selectedId) : -1;
      const nextId = stack[(curIdx + 1) % stack.length];
      const found = sortedElements.find((s) => s.id === nextId);
      if (found) targetEl = found;
    }

    // Detect exact clicked slot inside multi-slot PhotoFrames or Cutouts immediately on pointerdown
    const slotNode = (e.target as HTMLElement | null)?.closest?.('[data-slot-index]') as HTMLElement | null;
    const clickedSlotIdx =
      slotNode && targetEl.kind === 'photoFrame'
        ? Number(slotNode.dataset.slotIndex)
        : targetEl.kind === 'cutout'
          ? -2
          : targetEl.kind === 'background'
            ? -1
            : 0;
    const safeSlotIdx = Number.isFinite(clickedSlotIdx) ? clickedSlotIdx : 0;

    // If Crop Mode is active on this exact slot, let PhotoSlotView/CutoutView handle direct pan dragging!
    if (cropTarget && cropTarget.elementId === targetEl.id && cropTarget.slotIndex === safeSlotIdx) {
      return;
    }

    // If Click-to-Swap Mode is active and user clicks another foreground photo frame OR cutout -> swap immediately!
    if (
      swapSource &&
      ((targetEl.kind === 'photoFrame' && safeSlotIdx >= 0) || targetEl.kind === 'cutout')
    ) {
      if (swapSource.elementId === targetEl.id && swapSource.slotIndex === safeSlotIdx) {
        setSwapSource(null);
      } else {
        swapPhotoSlots(swapSource.elementId, swapSource.slotIndex, targetEl.id, safeSlotIdx);
        selectElement(targetEl.id, safeSlotIdx);
      }
      return;
    }

    selectElement(targetEl.id, safeSlotIdx);
    if (isLayoutLocked || targetEl.locked || targetEl.kind === 'background') return;
    historyRecordedRef.current = false;
    setDragState({
      elementId: targetEl.id,
      mode: {
        kind: 'move',
        startX: e.clientX,
        startY: e.clientY,
        origX: targetEl.x,
        origY: targetEl.y,
      },
    });
  };

  const startResize = (e: React.PointerEvent, el: SceneElement, handle: ResizeHandle) => {
    e.stopPropagation();
    e.preventDefault();
    if (isLayoutLocked || el.locked) return;
    historyRecordedRef.current = false;
    setDragState({
      elementId: el.id,
      mode: {
        kind: 'resize',
        handle,
        startX: e.clientX,
        startY: e.clientY,
        origX: el.x,
        origY: el.y,
        origW: el.width,
        origH: el.height,
        origRot: el.rotation,
      },
    });
  };

  const startRotate = (e: React.PointerEvent, el: SceneElement) => {
    e.stopPropagation();
    e.preventDefault();
    if (isLayoutLocked || el.locked || !artboardRef.current) return;
    const rect = artboardRef.current.getBoundingClientRect();
    const centerX = rect.left + (el.x + el.width / 2) * zoom;
    const centerY = rect.top + (el.y + el.height / 2) * zoom;
    const startAngle = (Math.atan2(e.clientY - centerY, e.clientX - centerX) * 180) / Math.PI;
    historyRecordedRef.current = false;
    setDragState({
      elementId: el.id,
      mode: {
        kind: 'rotate',
        centerX,
        centerY,
        startAngle,
        origRot: el.rotation,
      },
    });
  };

  const selectedElement = project.elements.find((e) => e.id === selectedId);
  const selectedCrossesSeam = selectedElement
    ? crossesSlideSeam(selectedElement.x, selectedElement.width, project.slideCount)
    : false;

  // GPU-safe virtual window: keeps active transformed layer <= ~5400px (never hits 16384px D3D11 GPU cap!)
  const { winStartX, winWidth, visibleElements } = useMemo(() => {
    const leftCanvasX = Math.max(0, (viewportMetrics.scrollLeft - 64) / zoom);
    const rightCanvasX = leftCanvasX + viewportMetrics.clientWidth / zoom;
    const startSlide = Math.max(0, Math.floor(leftCanvasX / SLIDE_WIDTH) - 1);
    const endSlide = Math.min(project.slideCount - 1, Math.ceil(rightCanvasX / SLIDE_WIDTH) + 1);
    const sX = startSlide * SLIDE_WIDTH;
    const eX = (endSlide + 1) * SLIDE_WIDTH;
    const vis = sortedElements.filter((el) => {
      if (el.id === selectedId) return true;
      return el.x + el.width + 80 >= sX && el.x - 80 <= eX;
    });
    return {
      winStartX: sX,
      winWidth: Math.max(SLIDE_WIDTH, eX - sX),
      visibleElements: vis,
    };
  }, [viewportMetrics, zoom, project.slideCount, sortedElements, selectedId]);

  // Freehand Chalk / Marker drawing directly across the seamless 20-slide panorama
  const getCanvasPoint = (e: React.PointerEvent) => {
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  const handleBrushPointerDown = (e: React.PointerEvent) => {
    if (!isBrushMode || e.button !== 0) return;
    e.stopPropagation();
    const pt = getCanvasPoint(e);
    if (!pt) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pts = [pt];
    liveStrokeRef.current = pts;
    setLiveStroke(pts);
  };

  const handleBrushPointerMove = (e: React.PointerEvent) => {
    if (!liveStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    const last = liveStrokeRef.current[liveStrokeRef.current.length - 1];
    const dx = pt.x - last.x;
    const dy = pt.y - last.y;
    if (dx * dx + dy * dy < 14) return;
    const next = [...liveStrokeRef.current, pt];
    liveStrokeRef.current = next;
    setLiveStroke(next);
  };

  const handleBrushPointerUp = () => {
    if (!liveStrokeRef.current) return;
    const finished = liveStrokeRef.current;
    liveStrokeRef.current = null;
    setLiveStroke(null);
    if (finished.length >= 2) {
      addDrawingStroke(finished);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full relative studio-canvas-bg">
      {/* Scrollable Seamless Panorama Strip (Vertical scrollbar hides when fitted, reappears when zoomed-in) */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.canvasBackdrop === 'true') {
            selectElement(null);
            setSwapSource(null);
            setOverlapStackIds([]);
            setShowLayerMenu(false);
          }
        }}
        className={`flex-1 overflow-x-auto relative ${isZoomedVertically ? 'overflow-y-auto' : 'overflow-y-hidden'}`}
      >
        <div
          data-canvas-backdrop="true"
          className={`inline-flex flex-col items-start px-16 ${
            isZoomedVertically ? 'pt-8 pb-14 justify-start' : 'py-4 justify-center'
          }`}
          style={{
            minWidth: `${totalW * zoom + 128}px`,
            minHeight: isZoomedVertically ? `${slideH * zoom + 112}px` : '100%',
          }}
        >
          {/* Slide Number Labels Header Row (with Per-Slide Lock Toggle) */}
          <div className="flex mb-2.5 select-none" style={{ width: `${totalW * zoom}px` }}>
            {Array.from({ length: project.slideCount }, (_, idx) => {
              const isSlideLocked = lockedSlideSet.has(idx);
              return (
                <div
                  key={idx}
                  style={{ width: `${SLIDE_WIDTH * zoom}px` }}
                  className={`px-2 py-1 text-xs font-semibold flex items-center justify-between gap-2 border-l first:border-l-0 border-white/10 transition ${
                    isSlideLocked
                      ? 'bg-amber-400/10 border-b-2 border-b-amber-400/75 rounded-t-md'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToSlide(idx);
                    }}
                    className={`text-left font-semibold transition cursor-pointer ${
                      activeSlideIndex === idx
                        ? 'text-amber-300'
                        : isSlideLocked
                          ? 'text-amber-200/90 hover:text-amber-100'
                          : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    SLIDE {String(idx + 1).padStart(2, '0')}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSlideLock(idx);
                      }}
                      title={
                        isSlideLocked
                          ? `Slide ${idx + 1} terkunci — aman dari Auto-Fit, ubah jumlah slot, atau ganti tema. Klik untuk buka kunci.`
                          : `Kunci Slide ${idx + 1} agar headline, foto, dan crop tidak ikut kereset saat ubah tema atau jumlah slot.`
                      }
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                        isSlideLocked
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200 hover:bg-amber-400/30'
                          : 'bg-zinc-900/70 border-zinc-700/70 text-zinc-400 hover:text-amber-200 hover:border-amber-400/45'
                      }`}
                    >
                      {isSlideLocked ? <Lock className="w-2.5 h-2.5 shrink-0" /> : <Unlock className="w-2.5 h-2.5 shrink-0" />}
                      <span>{isSlideLocked ? 'Terkunci' : 'Kunci'}</span>
                    </button>
                    <span className="text-[10px] opacity-60 font-mono text-zinc-400 hidden sm:inline">
                      1080×{slideH}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scaled Virtual Artboard Wrapper (outer container defines full 20-slide scroll width safely) */}
          <div
            ref={artboardRef}
            onPointerDown={handleBrushPointerDown}
            onPointerMove={handleBrushPointerMove}
            onPointerUp={handleBrushPointerUp}
            onPointerCancel={handleBrushPointerUp}
            className={`relative shadow-[0_28px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/15 overflow-hidden ${
              isBrushMode ? 'cursor-crosshair ring-2 ring-sky-400/80' : ''
            }`}
            style={{
              width: `${totalW * zoom}px`,
              height: `${slideH * zoom}px`,
              backgroundColor: project.canvasBgColor,
            }}
          >
            {/* Windowed GPU-safe active strip (width <= ~5400px, immune to 16384px texture limits!) */}
            <div
              className="origin-top-left absolute top-0 overflow-hidden"
              style={{
                left: `${winStartX * zoom}px`,
                width: `${winWidth}px`,
                height: `${slideH}px`,
                transform: `scale(${zoom})`,
                backgroundColor: project.canvasBgColor,
              }}
            >
              {/* Render visible elements in Z-order */}
              {visibleElements.map((el) => {
                const isSelected = el.id === selectedId;
                const canTransform = !isLayoutLocked && !el.locked && el.kind !== 'background';
                const sparseVector = isSparseVectorElement(el);

                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => startMove(e, el)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      left: `${el.x - winStartX}px`,
                      top: `${el.y}px`,
                      width: `${el.width}px`,
                      height: `${el.height}px`,
                      transform: buildElementTransform(el),
                      zIndex: el.zIndex,
                      opacity: el.opacity,
                      cursor: canTransform ? 'move' : 'pointer',
                      // Sparse vector doodles & freehand strokes let empty transparent air pass clicks underneath!
                      pointerEvents: sparseVector && !isSelected ? 'none' : 'auto',
                    }}
                    className="group"
                  >
                    {el.kind === 'background' && (
                      <BackgroundView
                        element={el}
                        mediaMap={mediaMap}
                        globalFilter={project.globalFilter}
                        isSelected={isSelected}
                        onSelect={selectElement}
                        onAssignMedia={assignMediaToSlot}
                        onSwapSlots={swapPhotoSlots}
                      />
                    )}
                    {el.kind === 'photoFrame' && (
                      <PhotoFrameView
                        element={el}
                        mediaMap={mediaMap}
                        globalFilter={project.globalFilter}
                        selectedSlotIndex={selectedSlotIndex}
                        isSelected={isSelected}
                        swapSource={swapDrag?.isDragging ? swapDrag.from : swapSource}
                        swapHoverTarget={swapDrag?.hoverTarget ?? null}
                        cropTarget={cropTarget}
                        onSelectSlot={selectElement}
                        onAssignMedia={assignMediaToSlot}
                        onSwapSlots={swapPhotoSlots}
                        onBeginSwapGesture={handleBeginSwapGesture}
                        onBeginCropMode={handleBeginCropMode}
                        onBeginCropPan={handleBeginCropPan}
                      />
                    )}
                    {el.kind === 'cutout' && (
                      <CutoutView
                        element={el}
                        mediaMap={mediaMap}
                        globalFilter={project.globalFilter}
                        isSelected={isSelected}
                        isCropActive={Boolean(cropTarget && cropTarget.elementId === el.id && cropTarget.slotIndex === -2)}
                        swapSource={swapDrag?.isDragging ? swapDrag.from : swapSource}
                        swapHoverTarget={swapDrag?.hoverTarget ?? null}
                        onAssignMedia={assignMediaToSlot}
                        onBeginSwapGesture={handleBeginSwapGesture}
                        onBeginCropMode={handleBeginCropMode}
                        onBeginCropPan={handleBeginCropPan}
                      />
                    )}
                    {el.kind === 'widget' && <WidgetView element={el} />}
                    {el.kind === 'text' && <TextView element={el} />}
                    {el.kind === 'sticker' && <StickerView element={el} />}
                    {el.kind === 'drawing' && <DrawingView element={el} />}
                  </div>
                );
              })}

              {/* TOP-LEVEL SELECTION TRANSFORM OVERLAY (zIndex 960: ALWAYS above every sticker, frame & seam guide!) */}
              {!isBrushMode &&
                !cropTarget &&
                selectedElement &&
                selectedElement.kind !== 'background' &&
                (() => {
                  const canTransform = !isLayoutLocked && !selectedElement.locked;
                  const nearTop = selectedElement.y < 95;
                  const nearBottom = selectedElement.y + selectedElement.height > slideH - 95;
                  const rotatePlacement = nearTop ? (nearBottom ? 'inside-top' : 'bottom') : 'top';
                  const isVectorSelected = isSparseVectorElement(selectedElement);

                  return (
                    <div
                      onPointerDown={(e) => {
                        if (isVectorSelected) {
                          startMove(e, selectedElement);
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        left: `${selectedElement.x - winStartX}px`,
                        top: `${selectedElement.y}px`,
                        width: `${selectedElement.width}px`,
                        height: `${selectedElement.height}px`,
                        transform: selectedElement.rotation !== 0 ? `rotate(${selectedElement.rotation}deg)` : undefined,
                        zIndex: 960,
                        // For PhotoFrames/Widgets, keep interior click-through so multi-slot clicks & Swap handle work cleanly!
                        pointerEvents: isVectorSelected && canTransform ? 'auto' : 'none',
                        cursor: isVectorSelected && canTransform ? 'move' : undefined,
                      }}
                      className="ring-[4px] ring-sky-400 shadow-[0_0_0_2px_rgba(15,23,42,0.55)]"
                    >
                      {canTransform && (
                        <>
                          {/* 4 Corner Resize Knobs */}
                          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => startResize(e, selectedElement, corner)}
                              onClick={(e) => e.stopPropagation()}
                              title="Tarik sudut untuk ubah ukuran (tahan Shift untuk kunci rasio)"
                              style={{ pointerEvents: 'auto' }}
                              className={`absolute w-8 h-8 bg-white border-[4px] border-sky-500 rounded-full shadow-xl ${
                                corner === 'nw'
                                  ? '-top-4 -left-4 cursor-nwse-resize'
                                  : corner === 'ne'
                                    ? '-top-4 -right-4 cursor-nesw-resize'
                                    : corner === 'sw'
                                      ? '-bottom-4 -left-4 cursor-nesw-resize'
                                      : '-bottom-4 -right-4 cursor-nwse-resize'
                              }`}
                            />
                          ))}

                          {/* 4 Side Edge Handles (Horizontal & Vertical Resize!) */}
                          <div
                            onPointerDown={(e) => startResize(e, selectedElement, 'n')}
                            onClick={(e) => e.stopPropagation()}
                            title="Tarik atas untuk ubah tinggi vertikal"
                            style={{ pointerEvents: 'auto' }}
                            className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-5 bg-white border-[3.5px] border-sky-500 rounded-full shadow-lg cursor-ns-resize"
                          />
                          <div
                            onPointerDown={(e) => startResize(e, selectedElement, 's')}
                            onClick={(e) => e.stopPropagation()}
                            title="Tarik bawah untuk ubah tinggi vertikal"
                            style={{ pointerEvents: 'auto' }}
                            className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-14 h-5 bg-white border-[3.5px] border-sky-500 rounded-full shadow-lg cursor-ns-resize"
                          />
                          <div
                            onPointerDown={(e) => startResize(e, selectedElement, 'w')}
                            onClick={(e) => e.stopPropagation()}
                            title="Tarik kiri untuk ubah lebar horizontal"
                            style={{ pointerEvents: 'auto' }}
                            className="absolute top-1/2 -left-2.5 -translate-y-1/2 w-5 h-14 bg-white border-[3.5px] border-sky-500 rounded-full shadow-lg cursor-ew-resize"
                          />
                          <div
                            onPointerDown={(e) => startResize(e, selectedElement, 'e')}
                            onClick={(e) => e.stopPropagation()}
                            title="Tarik kanan untuk ubah lebar horizontal"
                            style={{ pointerEvents: 'auto' }}
                            className="absolute top-1/2 -right-2.5 -translate-y-1/2 w-5 h-14 bg-white border-[3.5px] border-sky-500 rounded-full shadow-lg cursor-ew-resize"
                          />

                          {/* Smart Auto-Positioned Rotate + Move Knob Cluster (never clipped off & lets buried objects move easily!) */}
                          <div
                            className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-2 ${
                              rotatePlacement === 'top'
                                ? '-top-16'
                                : rotatePlacement === 'bottom'
                                  ? '-bottom-16'
                                  : 'top-5'
                            }`}
                          >
                            <div
                              onPointerDown={(e) => startMove(e, selectedElement)}
                              onClick={(e) => e.stopPropagation()}
                              title="Tarik untuk geser elemen (termasuk yang tertumpuk di bawah)"
                              style={{ pointerEvents: 'auto' }}
                              className="w-11 h-11 rounded-full bg-zinc-950 hover:bg-zinc-800 text-sky-300 flex items-center justify-center shadow-xl cursor-move border-2 border-sky-400"
                            >
                              <Move className="w-5 h-5" />
                            </div>
                            <div
                              onPointerDown={(e) => startRotate(e, selectedElement)}
                              onClick={(e) => e.stopPropagation()}
                              title="Tarik untuk putar bebas (tahan Shift untuk snap 5°)"
                              style={{ pointerEvents: 'auto' }}
                              className="w-11 h-11 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shadow-xl cursor-grab active:cursor-grabbing border-2 border-white"
                            >
                              <RotateCw className="w-5 h-5" />
                            </div>
                          </div>
                          {rotatePlacement !== 'inside-top' && (
                            <div
                              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[3px] h-6 bg-sky-400 ${
                                rotatePlacement === 'top' ? '-top-6' : '-bottom-6'
                              }`}
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

              {/* Live Freehand Brush Stroke Preview */}
              {liveStroke && liveStroke.length >= 2 && (
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  style={{ zIndex: 890 }}
                  viewBox={`0 0 ${winWidth} ${slideH}`}
                >
                  <path
                    d={buildSmoothStrokePath(liveStroke.map((p) => ({ x: p.x - winStartX, y: p.y })))}
                    fill="none"
                    stroke={brushColor}
                    strokeWidth={brushStyle === 'gel-pen' ? Math.max(2, brushWidth * 0.55) : brushWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={brushStyle === 'dashed' ? `${brushWidth * 2.1} ${brushWidth * 1.6}` : undefined}
                  />
                </svg>
              )}

              {/* Global Subtle Film Paper Grain Overlay */}
              {project.paperGrainOpacity > 0 && grainUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    zIndex: 900,
                    backgroundImage: `url(${grainUrl})`,
                    backgroundRepeat: 'repeat',
                    opacity: project.paperGrainOpacity,
                    mixBlendMode: 'overlay',
                  }}
                />
              )}

              {/* Optional Tactile Crumpled Paper Overlay (Ref 7 Zine Look) */}
              {(project.crumpledPaperOpacity ?? 0) > 0 && crumpledUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    zIndex: 905,
                    backgroundImage: `url(${crumpledUrl})`,
                    backgroundRepeat: 'repeat',
                    opacity: project.crumpledPaperOpacity,
                    mixBlendMode: 'soft-light',
                  }}
                />
              )}

              {/* Seamless Slide Cut Guides (every 1080px within visible window) */}
              {showSeamGuides && (
                <div className="pointer-events-none absolute inset-0" style={{ zIndex: 950 }}>
                  {Array.from({ length: project.slideCount - 1 }, (_, i) => {
                    const seamX = (i + 1) * SLIDE_WIDTH;
                    if (seamX < winStartX || seamX > winStartX + winWidth) return null;
                    return (
                      <div
                        key={i}
                        style={{ left: `${seamX - winStartX}px` }}
                        className="absolute top-0 bottom-0 w-0 border-l-[3px] border-dashed border-amber-400/75 shadow-[0_0_8px_rgba(0,0,0,0.65)]"
                      >
                        <div className="absolute top-5 -translate-x-1/2 px-2.5 py-1 rounded-full bg-zinc-950/85 border border-amber-400/70 text-amber-300 text-[18px] font-bold font-mono whitespace-nowrap">
                          {i + 1} ↔ {i + 2}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Freehand Brush Palette Dock when Brush Mode is active */}
      {isBrushMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-zinc-950/95 border border-sky-400/50 shadow-2xl text-xs">
          <span className="inline-flex items-center gap-1.5 text-sky-300 font-extrabold">
            <PenTool className="w-3.5 h-3.5" />
            Kuas Coret
          </span>

          <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
            {(
              [
                ['chalk', 'Kapur'],
                ['marker', 'Spidol'],
                ['gel-pen', 'Pena Gel'],
                ['dashed', 'Jahit'],
              ] as Array<[BrushStyle, string]>
            ).map(([style, label]) => (
              <button
                key={style}
                type="button"
                onClick={() => setBrushStyle(style)}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition ${
                  brushStyle === style ? 'bg-sky-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {BRUSH_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setBrushColor(hex)}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border-2 transition ${
                  brushColor.toLowerCase() === hex ? 'border-amber-400 scale-110' : 'border-zinc-600'
                }`}
                title={hex}
              />
            ))}
            <input
              type="color"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
              title="Warna kuas bebas"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-zinc-400">{brushWidth}px</span>
            <input
              type="range"
              min={3}
              max={28}
              value={brushWidth}
              onChange={(e) => setBrushWidth(Number(e.target.value))}
              className="w-20 accent-sky-400"
            />
          </div>

          <button
            type="button"
            onClick={undo}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
            title="Undo coretan terakhir (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setBrushMode(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold"
          >
            <X className="w-3.5 h-3.5" /> Selesai
          </button>
        </div>
      )}

      {/* Direct In-Frame Crop & Pan Mode Floating Bar (Canva/IG style!) */}
      {!isBrushMode &&
        cropTarget &&
        (() => {
          const cropEl = project.elements.find((e) => e.id === cropTarget.elementId);
          const activeSlotZoom =
            cropEl?.kind === 'photoFrame'
              ? (cropEl.slots[cropTarget.slotIndex]?.zoom ?? 1)
              : cropEl?.kind === 'cutout'
                ? (cropEl.zoom ?? 1)
                : cropEl?.kind === 'background'
                  ? (cropEl.slot?.zoom ?? 1)
                  : 1;
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-zinc-950/95 border-2 border-emerald-400/80 shadow-2xl text-xs"
            >
              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold whitespace-nowrap">
                <Crop className="w-4 h-4" />
                Atur Crop
              </span>
              <span className="text-[11px] text-zinc-400 hidden sm:inline whitespace-nowrap">
                Seret isi foto langsung
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoSlot(
                      cropTarget.elementId,
                      cropTarget.slotIndex,
                      { zoom: Number(Math.max(1, activeSlotZoom - 0.15).toFixed(2)) },
                      true
                    )
                  }
                  className="p-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                  title="Perkecil Zoom Crop"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={2.8}
                  step={0.05}
                  value={activeSlotZoom}
                  onChange={(e) =>
                    updatePhotoSlot(
                      cropTarget.elementId,
                      cropTarget.slotIndex,
                      { zoom: Number(e.target.value) },
                      false
                    )
                  }
                  className="w-24 accent-emerald-400"
                  title="Zoom isi foto untuk geser lebih leluasa"
                />
                <button
                  type="button"
                  onClick={() =>
                    updatePhotoSlot(
                      cropTarget.elementId,
                      cropTarget.slotIndex,
                      { zoom: Number(Math.min(2.8, activeSlotZoom + 0.15).toFixed(2)) },
                      true
                    )
                  }
                  className="p-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                  title="Perbesar Zoom Crop"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <span className="font-mono text-[11px] text-emerald-200 w-10 text-right">
                  {activeSlotZoom.toFixed(2)}×
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  updatePhotoSlot(cropTarget.elementId, cropTarget.slotIndex, { panX: 0, panY: 0, zoom: 1 }, true)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold transition whitespace-nowrap"
                title="Kembalikan posisi crop & zoom ke tengah"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setCropTarget(null)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold transition whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Selesai
              </button>
            </div>
          );
        })()}

      {/* Click-to-Swap Mode Active Banner (works across all 20 slides!) */}
      {!isBrushMode && !cropTarget && swapSource && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-4 py-2 rounded-full bg-amber-400 text-zinc-950 shadow-2xl border-2 border-amber-200 text-xs font-extrabold"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" />
          <span>Mode Tukar Foto Aktif — Klik foto tujuan di slide mana pun untuk bertukar!</span>
          <button
            type="button"
            onClick={() => setSwapSource(null)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-950 text-amber-300 hover:bg-zinc-800 text-[11px] font-bold transition"
          >
            <X className="w-3 h-3" /> Batal (Esc)
          </button>
        </div>
      )}

      {/* Floating Transform + Flip + Crop + Swap + Layer Stack Bar when element selected */}
      {!isBrushMode && !swapSource && !cropTarget && selectedElement && selectedElement.kind !== 'background' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-950/95 border border-zinc-700/90 shadow-2xl text-xs"
        >
          <span className="font-semibold text-zinc-200 max-w-[140px] truncate">{selectedElement.name}</span>

          {selectedCrossesSeam && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30 whitespace-nowrap">
              Lintas Slide
            </span>
          )}

          {(selectedElement.kind === 'photoFrame' ||
            (selectedElement.kind === 'cutout' && selectedElement.shapeMask !== 'free')) && (
            <>
              <div className="h-4 w-px bg-zinc-700 mx-0.5" />
              <button
                type="button"
                onClick={() => {
                  const sIdx =
                    selectedElement.kind === 'cutout'
                      ? -2
                      : Math.max(0, Math.min(selectedElement.slots.length - 1, selectedSlotIndex));
                  handleBeginCropMode(selectedElement.id, sIdx);
                }}
                title="Geser & zoom posisi isi foto langsung di dalam bingkai (atau double-klik foto)"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold transition whitespace-nowrap"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Atur Crop</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSwapSource({
                    elementId: selectedElement.id,
                    slotIndex:
                      selectedElement.kind === 'cutout'
                        ? -2
                        : Math.max(0, Math.min(selectedElement.slots.length - 1, selectedSlotIndex)),
                  })
                }
                title="Klik lalu klik foto lain di slide mana pun untuk bertukar posisi"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold transition whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Tukar Foto</span>
              </button>
              {selectedElement.kind === 'photoFrame' && selectedElement.slots.length === 1 && (
                <button
                  type="button"
                  onClick={() => autoFitFramesToPhotos(selectedElement.id)}
                  title="Sesuaikan ukuran bingkai dengan rasio foto aslinya agar tidak terpotong"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-semibold transition whitespace-nowrap"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Auto-Fit</span>
                </button>
              )}
            </>
          )}

          {!isLayoutLocked && !selectedElement.locked && (
            <>
              <div className="h-4 w-px bg-zinc-700 mx-0.5" />
              <button
                type="button"
                onClick={() => updateElement(selectedElement.id, { flipX: !selectedElement.flipX }, true)}
                title="Balik Horizontal (Cermin Kiri ↔ Kanan)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border transition whitespace-nowrap ${
                  selectedElement.flipX
                    ? 'bg-sky-400 text-zinc-950 border-sky-300 font-bold'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>Flip H</span>
              </button>
              <button
                type="button"
                onClick={() => updateElement(selectedElement.id, { flipY: !selectedElement.flipY }, true)}
                title="Balik Vertikal (Atas ↕ Bawah)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border transition whitespace-nowrap ${
                  selectedElement.flipY
                    ? 'bg-sky-400 text-zinc-950 border-sky-300 font-bold'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
                }`}
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
                <span>Flip V</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateElement(
                    selectedElement.id,
                    { rotation: Math.round(((selectedElement.rotation + 90) % 360) * 10) / 10 },
                    true
                  )
                }
                title="Putar +90° searah jarum jam"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 transition whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>90°</span>
              </button>
              <button
                type="button"
                onClick={() => nudgeElementAcrossSeam(selectedElement.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition whitespace-nowrap"
                title="Posisikan elemen tepat menembus batas slide berikutnya"
              >
                <Magnet className="w-3 h-3" />
                <span>Lintas Batas</span>
              </button>
            </>
          )}

          {/* Overlapping Stack Layer Picker */}
          {overlapStackIds.length > 1 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLayerMenu((v) => !v)}
                title="Pilih objek lain yang tertumpuk di titik ini (atau Alt+Klik di kanvas)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border transition whitespace-nowrap ${
                  showLayerMenu
                    ? 'bg-amber-400 text-zinc-950 border-amber-300 font-bold'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-sky-300 border-sky-500/40'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Layer ({overlapStackIds.length})</span>
              </button>
              {showLayerMenu && (
                <div className="absolute right-0 top-9 w-56 rounded-xl bg-zinc-950 border border-zinc-700 shadow-2xl p-1.5 space-y-1 z-50">
                  <div className="px-2 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Objek Bertumpuk (Atas → Bawah)
                  </div>
                  {overlapStackIds.map((oid, idx) => {
                    const item = project.elements.find((e) => e.id === oid);
                    if (!item) return null;
                    const active = item.id === selectedId;
                    return (
                      <button
                        key={oid}
                        type="button"
                        onClick={() => {
                          selectElement(item.id, 0);
                          setShowLayerMenu(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] flex items-center justify-between gap-2 transition ${
                          active
                            ? 'bg-sky-500/25 text-sky-200 font-bold border border-sky-400/50'
                            : 'hover:bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {item.name}
                        </span>
                        <span className="text-[9px] font-mono text-zinc-400 shrink-0">z{item.zIndex}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(isLayoutLocked || selectedElement.locked) && (
            <span className="inline-flex items-center gap-1 text-amber-300 whitespace-nowrap">
              <Lock className="w-3 h-3" /> Terkunci
            </span>
          )}
        </div>
      )}

      {/* Live Floating Ghost Thumbnail during Pointer Drag-to-Swap */}
      {swapDrag?.isDragging &&
        (() => {
          const srcEl = project.elements.find((e) => e.id === swapDrag.from.elementId);
          const srcMediaId =
            srcEl?.kind === 'photoFrame'
              ? srcEl.slots[swapDrag.from.slotIndex]?.mediaId
              : srcEl?.kind === 'cutout'
                ? srcEl.mediaId
                : null;
          const srcAsset = srcMediaId ? mediaMap[srcMediaId] : undefined;
          const hasTarget = Boolean(swapDrag.hoverTarget);
          return (
            <div
              className="fixed z-50 pointer-events-none select-none flex flex-col items-center gap-1"
              style={{
                left: `${swapDrag.curX + 16}px`,
                top: `${swapDrag.curY + 16}px`,
              }}
            >
              <div
                className={`w-24 h-24 rounded-xl overflow-hidden border-[3px] shadow-2xl bg-zinc-900 ${
                  hasTarget ? 'border-emerald-400 scale-105' : 'border-amber-400'
                } transition-transform`}
              >
                {srcAsset ? (
                  <img src={srcAsset.url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                    Slot
                  </div>
                )}
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-lg whitespace-nowrap ${
                  hasTarget ? 'bg-emerald-400 text-zinc-950' : 'bg-zinc-950/90 text-amber-300 border border-amber-400/50'
                }`}
              >
                {hasTarget ? 'Lepas untuk Tukar!' : 'Tarik ke foto tujuan...'}
              </span>
            </div>
          );
        })()}

      {/* Bottom Slide Minimap Navigator + Zoom Bar */}
      <div className="h-12 bg-[#16181e] border-t border-zinc-800/90 px-4 flex items-center justify-between gap-4 shrink-0 z-20">
        {/* Slide jump pills 1..20 */}
        <div className="flex items-center gap-1 overflow-x-auto py-1 flex-1 min-w-0">
          <span className="text-[11px] font-semibold text-zinc-400 mr-1.5 shrink-0">SLIDE:</span>
          {Array.from({ length: project.slideCount }, (_, idx) => {
            const isSlideLocked = lockedSlideSet.has(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                title={isSlideLocked ? `Slide ${idx + 1} terkunci (aman dari reset)` : `Lompat ke Slide ${idx + 1}`}
                className={`min-w-[28px] h-7 px-1.5 rounded-md text-xs font-mono font-semibold transition shrink-0 inline-flex items-center justify-center gap-0.5 ${
                  activeSlideIndex === idx
                    ? 'bg-amber-400 text-zinc-950 shadow-sm'
                    : isSlideLocked
                      ? 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/55 hover:bg-amber-400/25'
                      : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <span>{idx + 1}</span>
                {isSlideLocked && <Lock className="w-2.5 h-2.5 shrink-0 opacity-90" />}
              </button>
            );
          })}
        </div>

        {/* Live Photo Counter (Interactive Precision Manual Slot Target) + Zoom Controls */}
        <div className="flex items-center gap-3 shrink-0 text-xs">
          <div ref={slotPopoverRef} className="relative">
            <button
              type="button"
              onClick={() => {
                if (!showSlotPopover) {
                  setSlotDraftValue(String(project.customSlotTarget ?? fgPhotoSlots));
                }
                setShowSlotPopover((prev) => !prev);
              }}
              className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-medium transition cursor-pointer ${
                showSlotPopover
                  ? 'bg-zinc-800 border-amber-400/80 text-zinc-100 shadow-sm'
                  : project.customSlotTarget !== undefined
                    ? 'bg-zinc-800/95 border-sky-400/55 hover:border-sky-400 text-zinc-200'
                    : 'bg-zinc-800/90 border-zinc-700/70 hover:border-amber-400/60 text-zinc-300'
              }`}
              title={`Klik untuk atur target jumlah Slot Frame secara manual (Total termasuk ${totalPhotoSlots - fgPhotoSlots} background: ${totalPhotoSlots} slot)`}
            >
              {project.customSlotTarget !== undefined && (
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" title="Target slot manual aktif" />
              )}
              <span>Slot Frame:</span>
              <span className="text-amber-300 font-bold tabular-nums">
                {filledFgSlots}/{fgPhotoSlots}
              </span>
              <SlidersHorizontal className="w-3 h-3 text-zinc-400 group-hover:text-amber-300 transition ml-0.5" />
            </button>

            {showSlotPopover && (
              <div className="absolute bottom-[calc(100%+10px)] right-0 z-[980] w-[282px] rounded-xl bg-[#111318]/96 backdrop-blur-md border border-zinc-700/85 shadow-[0_20px_50px_rgba(0,0,0,0.68)] p-3.5 text-zinc-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11.5px] font-bold text-zinc-100 tracking-tight">Target Slot Frame</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wider ${
                        project.customSlotTarget !== undefined
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                          : 'bg-zinc-800 text-zinc-400 border border-zinc-700/80'
                      }`}
                    >
                      {project.customSlotTarget !== undefined ? 'Manual' : 'Auto'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSlotPopover(false)}
                    className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
                    aria-label="Tutup pengaturan slot"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Precision Numeric Stepper */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const cur = parseInt(slotDraftValue, 10) || fgPhotoSlots;
                        setSlotDraftValue(String(Math.max(slotBounds.min, cur - 5)));
                      }}
                      className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 flex items-center justify-center transition shrink-0"
                      title="Kurangi 5 slot"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={slotBounds.min}
                      max={slotBounds.max}
                      value={slotDraftValue}
                      onChange={(e) => setSlotDraftValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applySlotTargetDraft();
                        }
                      }}
                      aria-label="Jumlah target slot frame manual"
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-400 focus:outline-none text-center text-sm font-mono font-bold text-amber-300 tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cur = parseInt(slotDraftValue, 10) || fgPhotoSlots;
                        setSlotDraftValue(String(Math.min(slotBounds.max, cur + 5)));
                      }}
                      className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 flex items-center justify-center transition shrink-0"
                      title="Tambah 5 slot"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono px-0.5">
                    <span className="text-sky-300 font-semibold">
                      → {previewSolved.slideCount} slide (≈ {(previewTargetNum / Math.max(1, previewSolved.slideCount)).toFixed(1)}/slide)
                    </span>
                    <span>
                      {slotBounds.min}–{slotBounds.max}
                    </span>
                  </div>
                </div>

                {/* Quick Curated Presets */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Preset Cepat</div>
                  <div className="flex flex-wrap gap-1.5">
                    {userPhotoCount > 0 && (
                      <button
                        type="button"
                        onClick={() => applySlotTargetDraft(userPhotoCount)}
                        className="px-2 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 text-[10.5px] font-bold transition"
                      >
                        Pas Fotoku ({userPhotoCount})
                      </button>
                    )}
                    {[40, 80, 120, 160, 200]
                      .filter((v) => v >= slotBounds.min && v <= slotBounds.max)
                      .map((presetVal) => {
                        const isCurrent = fgPhotoSlots === presetVal;
                        return (
                          <button
                            key={presetVal}
                            type="button"
                            onClick={() => applySlotTargetDraft(presetVal)}
                            className={`px-2 py-1 rounded-md text-[10.5px] font-mono font-semibold border transition ${
                              isCurrent
                                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-300'
                            }`}
                          >
                            {presetVal}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/90">
                  <button
                    type="button"
                    disabled={project.customSlotTarget === undefined}
                    onClick={() => {
                      setCustomSlotTarget(null);
                      setShowSlotPopover(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700/80 text-zinc-300 text-[11px] font-semibold transition"
                  >
                    Reset Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => applySlotTargetDraft()}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[11px] font-extrabold transition shadow-sm"
                  >
                    Terapkan ({previewTargetNum} slot · {previewSolved.slideCount} slide)
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 bg-zinc-800/90 border border-zinc-700/70 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom(Number((zoom - 0.08).toFixed(2)))}
              className="p-1.5 rounded hover:bg-zinc-700 text-zinc-300"
              title="Zoom Out"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const el = scrollRef.current;
                if (!el) return;
                const fit = Math.max(0.22, Math.min(0.65, (el.clientHeight - 96) / slideH));
                setZoom(Number(fit.toFixed(2)));
              }}
              className="px-2 py-1 text-zinc-200 font-mono text-[11px] hover:bg-zinc-700 rounded"
              title="Pas dengan tinggi layar · Ctrl+Scroll untuk Zoom · Shift+Scroll untuk geser samping"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom(Number((zoom + 0.08).toFixed(2)))}
              className="p-1.5 rounded hover:bg-zinc-700 text-zinc-300"
              title="Zoom In"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
