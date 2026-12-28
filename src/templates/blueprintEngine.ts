import {
  AspectRatio,
  BackgroundBlendMode,
  BackgroundElement,
  CarouselProject,
  CutoutElement,
  DensityMode,
  OrnamentLevel,
  PhotoFrameElement,
  PhotoSlot,
  QuoteMoodId,
  SceneElement,
  SLIDE_WIDTH,
  ThemeId,
} from '../types/scene';
import { getSlideHeight } from '../utils/geometry';
import { createUniqueCalloutDeck, createUniqueCaptionDeck, createUniqueQuoteDeck } from '../data/quotes';
import { THEME_DEFINITIONS } from './themes';
import {
  buildSovereignThemeElements,
  buildTactileSeamlessBackdrops,
  getDefaultQuoteMood,
  getMoodPack,
  getThemeExclusiveExtraSpec,
  upgradeThemeFramesInternally,
} from './themeWorlds';
import { synthesizeThemeOrnaments } from './ornamentEngine';

const DEMO_LANDSCAPE_IDS = [
  'demo-01', 'demo-02', 'demo-03', 'demo-04', 'demo-05', 'demo-06',
  'demo-07', 'demo-08', 'demo-09', 'demo-10', 'demo-11', 'demo-12',
];
const DEMO_PORTRAIT_IDS = [
  'demo-13', 'demo-14', 'demo-15', 'demo-16', 'demo-17', 'demo-18',
  'demo-19', 'demo-20', 'demo-21', 'demo-22', 'demo-23', 'demo-24',
];
const DEMO_SQUARE_IDS = [
  'demo-25', 'demo-26', 'demo-27', 'demo-28', 'demo-29', 'demo-30',
  'demo-31', 'demo-32',
];

export type ScenicBgPresetId = 'alpine-snow' | 'coastal-blue' | 'analog-mist' | 'urban-dusk';

export interface ScenicBgPreset {
  id: ScenicBgPresetId;
  name: string;
  desc: string;
  swatches: [string, string, string];
  mediaIds: string[];
}

export const SCENIC_BG_PRESETS: Record<ScenicBgPresetId, ScenicBgPreset> = {
  'alpine-snow': {
    id: 'alpine-snow',
    name: 'Alpine Snow & Sky',
    desc: 'Langit biru salju → laut tebing → kabut gunung → senja hangat',
    swatches: ['#8794af', '#6592b4', '#664329'],
    mediaIds: [
      'demo-07', 'demo-01', 'demo-11', 'demo-05', 'demo-03',
      'demo-10', 'demo-02', 'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-12',
    ],
  },
  'coastal-blue': {
    id: 'coastal-blue',
    name: 'Coastal Sky & Ocean',
    desc: 'Langit cerah → biru laut → pesisir hijau → twilight malam',
    swatches: ['#8a97a6', '#4a7d9d', '#2e4956'],
    mediaIds: [
      'demo-12', 'demo-07', 'demo-01', 'demo-09', 'demo-11',
      'demo-08', 'demo-03', 'demo-05', 'demo-10', 'demo-02', 'demo-04', 'demo-06',
    ],
  },
  'analog-mist': {
    id: 'analog-mist',
    name: 'Analog Mist & Earth',
    desc: 'Kabut pinus → tebing hangat → twilight film → langit bersih',
    swatches: ['#777a75', '#655f50', '#664329'],
    mediaIds: [
      'demo-03', 'demo-08', 'demo-10', 'demo-02', 'demo-04',
      'demo-06', 'demo-04', 'demo-05', 'demo-11', 'demo-09', 'demo-01', 'demo-07',
    ],
  },
  'urban-dusk': {
    id: 'urban-dusk',
    name: 'Urban Slate & Dusk',
    desc: 'Arsitektur kaca → kabut kota → senja amber → langit pagi',
    swatches: ['#72727a', '#2e3a3b', '#6592b4'],
    mediaIds: [
      'demo-05', 'demo-03', 'demo-08', 'demo-10', 'demo-02',
      'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-11', 'demo-01', 'demo-07',
    ],
  },
};

export const SCENIC_BG_PRESET_LIST: ScenicBgPreset[] = [
  SCENIC_BG_PRESETS['alpine-snow'],
  SCENIC_BG_PRESETS['coastal-blue'],
  SCENIC_BG_PRESETS['analog-mist'],
  SCENIC_BG_PRESETS['urban-dusk'],
];

export function countPhotoSlots(elements: SceneElement[]): number {
  let count = 0;
  for (const el of elements) {
    if (el.kind === 'background' && el.fillType === 'photo' && el.slot) {
      count += 1;
    } else if (el.kind === 'photoFrame') {
      count += el.slots.length;
    } else if (el.kind === 'cutout' && el.shapeMask !== 'free') {
      count += 1;
    }
  }
  return count;
}

export function countForegroundPhotoSlots(elements: SceneElement[]): number {
  let count = 0;
  for (const el of elements) {
    if (el.kind === 'photoFrame') {
      count += el.slots.length;
    } else if (el.kind === 'cutout' && el.shapeMask !== 'free') {
      count += 1;
    }
  }
  return count;
}

/** Safe lower/upper bounds for manual Slot Frame calibration given slideCount (or global 4..20 slide range) */
export function getSlotTargetBounds(slideCount?: number): { min: number; max: number } {
  if (slideCount === undefined) {
    return { min: 4, max: 300 };
  }
  const safeSlides = Math.max(4, Math.min(20, Math.round(slideCount)));
  return {
    min: safeSlides,
    max: Math.min(300, Math.max(safeSlides, safeSlides * 15)),
  };
}

const naturalSlotCache = new Map<string, number[]>();

/**
 * Computes the natural foreground slot count for a theme across every slide count 4..20 (cached).
 * Used to automatically scale slideCount down/up when the user enters a manual Slot Frame target
 * (e.g. 129 -> 100 automatically becomes ~15–16 intact slides instead of leaving hollow frames!).
 */
export function getNaturalSlotsBySlideCount(
  themeId: ThemeId,
  aspectRatio: AspectRatio,
  density: DensityMode
): number[] {
  const key = `${themeId}|${aspectRatio}|${density}`;
  const hit = naturalSlotCache.get(key);
  if (hit) return hit;

  const table: number[] = [];
  for (let s = 4; s <= 20; s++) {
    const probe = generateThemeProject(themeId, s, aspectRatio, density, {
      fillWithDemo: false,
      fillBackgroundsWithDemo: false,
      skipOrnaments: true,
    });
    table.push(countForegroundPhotoSlots(probe.elements));
  }
  naturalSlotCache.set(key, table);
  return table;
}

/**
 * Solves the optimal slideCount (4..20) whose natural template capacity best matches `targetSlots`
 * so shrinking/growing Slot Frame adjusts the number of slides cleanly without hollow frames!
 */
export function solveOptimalSlideCountForTargetSlots(
  themeId: ThemeId,
  aspectRatio: AspectRatio,
  density: DensityMode,
  targetSlots: number
): { slideCount: number; naturalSlots: number } {
  const safeTarget = Math.max(4, Math.min(300, Math.round(targetSlots)));
  const table = getNaturalSlotsBySlideCount(themeId, aspectRatio, density);

  let bestSlide = 4;
  let bestNat = table[0];
  let bestDiff = Infinity;

  for (let i = 0; i < table.length; i++) {
    const s = i + 4;
    const nat = table[i];
    const diff = Math.abs(nat - safeTarget);
    // On exact tie, prefer the slide count with >= targetSlots (or slightly fewer slides if closer)
    if (diff < bestDiff || (diff === bestDiff && nat >= safeTarget && bestNat < safeTarget)) {
      bestDiff = diff;
      bestSlide = s;
      bestNat = nat;
    }
  }
  return { slideCount: bestSlide, naturalSlots: bestNat };
}

function getExpandableFrameCap(variant: PhotoFrameElement['variant']): number {
  switch (variant) {
    case 'folio-plate':
    case 'specimen-mount':
    case 'deckle-folio':
    case 'riso-duotone-frame':
    case 'contact-loupe':
    case 'swiss-module':
    case 'torn-photo':
    case 'macos-window':
    case 'phone-mockup':
    case 'mini-grid':
    case 'spiral-notebook':
      return 6;
    case 'filmstrip':
    case 'botanical-film':
      return 5;
    case 'index-folio':
      return 4;
    case 'museum-mat':
      return 3;
    case 'pressed-frame':
    case 'obi-strip-card':
    case 'blueprint-frame':
      return 2;
    default:
      return 1;
  }
}

function syncFrameGridLayout(frame: PhotoFrameElement): void {
  const n = frame.slots.length;
  if (frame.variant === 'macos-window') {
    frame.gridLayout = n >= 6 ? '3x2' : n === 5 ? 'bento-5' : n >= 3 ? '2x2' : undefined;
  } else if (frame.variant === 'phone-mockup') {
    frame.gridLayout = n >= 5 ? '2x3' : '2x2';
  } else if (frame.variant === 'mini-grid') {
    frame.gridLayout = n >= 5 ? '2x3' : n === 4 ? '2x2' : n === 3 ? '1x3' : undefined;
  } else if (frame.variant === 'filmstrip' || frame.variant === 'botanical-film') {
    frame.gridLayout = n >= 5 ? 'horizontal-5' : n === 4 ? 'horizontal-4' : 'horizontal-3';
  }
}

/**
 * Exact 2-way foreground slot calibration (shrink OR grow) across all slides:
 * - Shrinking: trims multi-slot frames round-robin across slides first (so Bento expands to 100% with zero empty holes),
 *   then removes secondary frames only from slides with >= 2 frames (never leaving an empty slide).
 * - Growing: expands existing theme-exclusive multi-slot containers round-robin 1 slot at a time first,
 *   then appends collision-free theme-exclusive frames sized to hit `targetFgSlots` to the exact integer.
 */
export function calibrateProjectForegroundSlots(
  elements: SceneElement[],
  themeId: ThemeId,
  slideCount: number,
  baseH: number,
  targetFgSlots: number,
  helpers: {
    nextId: (prefix: string) => string;
    slotTag: (tag: string) => string;
    pickSq: () => string | null;
    pickCap: () => string;
  }
): void {
  const { min, max } = getSlotTargetBounds(slideCount);
  const target = Math.max(min, Math.min(max, Math.round(targetFgSlots)));
  const theme = THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore;
  const { nextId, slotTag, pickSq, pickCap } = helpers;

  const slideOf = (el: SceneElement) =>
    Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));

  const countSlotsPerSlide = () => {
    const counts = new Array<number>(slideCount).fill(0);
    for (const el of elements) {
      if (el.kind === 'photoFrame') counts[slideOf(el)] += el.slots.length;
      else if (el.kind === 'cutout' && el.shapeMask !== 'free') counts[slideOf(el)] += 1;
    }
    return counts;
  };

  let currentFg = countForegroundPhotoSlots(elements);

  // -------------------- A. SHRINKING (currentFg > target) --------------------
  // Phase A1: Proportionally trim internal slots inside multi-slot frames round-robin from busiest slides
  while (currentFg > target) {
    const counts = countSlotsPerSlide();
    const candidatesBySlide = new Map<number, PhotoFrameElement[]>();
    for (const el of elements) {
      if (el.kind === 'photoFrame' && el.slots.length > 1) {
        const s = slideOf(el);
        const list = candidatesBySlide.get(s) ?? [];
        list.push(el);
        candidatesBySlide.set(s, list);
      }
    }
    if (candidatesBySlide.size === 0) break;

    let bestSlide = -1;
    let bestCount = -1;
    for (const [s] of candidatesBySlide) {
      if (counts[s] > bestCount) {
        bestCount = counts[s];
        bestSlide = s;
      }
    }
    const slideFrames = candidatesBySlide.get(bestSlide)!;
    // Prefer trimming pure adaptive Bento frames first before iconic device mockups (macos-window / phone-mockup)
    const isFixedProp = (v: PhotoFrameElement['variant']) =>
      v === 'macos-window' || v === 'phone-mockup' || v === 'spiral-notebook';
    slideFrames.sort((a, b) => {
      const pa = isFixedProp(a.variant) ? 1 : 0;
      const pb = isFixedProp(b.variant) ? 1 : 0;
      if (pa !== pb) return pa - pb;
      return b.slots.length - a.slots.length;
    });
    const frame = slideFrames[0];
    frame.slots.pop();
    syncFrameGridLayout(frame);
    currentFg -= 1;
  }

  // Phase A2: If still above target, remove secondary single-slot frames/cutouts ONLY on slides that keep >= 1 hero frame
  while (currentFg > target) {
    const fgBySlide: SceneElement[][] = Array.from({ length: slideCount }, () => []);
    for (const el of elements) {
      if (el.kind === 'photoFrame' || (el.kind === 'cutout' && el.shapeMask !== 'free')) {
        fgBySlide[slideOf(el)].push(el);
      }
    }

    let bestSlide = -1;
    let bestLen = 1; // strictly require >= 2 items on the slide so >= 1 always remains!
    for (let s = 0; s < slideCount; s++) {
      if (fgBySlide[s].length > bestLen) {
        bestLen = fgBySlide[s].length;
        bestSlide = s;
      }
    }
    if (bestSlide === -1) break;

    const group = fgBySlide[bestSlide];
    // Prefer removing decorative template cutouts first, then smallest-area secondary single-slot photoFrame
    const templateCutout = group.find((e) => e.kind === 'cutout' && e.shapeMask !== 'free');
    let victim: SceneElement | undefined = templateCutout;
    if (!victim) {
      const singles = group
        .filter((e): e is PhotoFrameElement => e.kind === 'photoFrame' && e.slots.length === 1)
        .sort((a, b) => a.width * a.height - b.width * b.height);
      victim = singles[0];
    }
    if (!victim) break;

    const idx = elements.indexOf(victim);
    if (idx === -1) break;
    elements.splice(idx, 1);
    currentFg -= 1;
  }

  // -------------------- B. GROWING (currentFg < target) --------------------
  // Phase B1: Round-robin 1-slot-at-a-time expansion inside existing theme-exclusive multi-slot containers
  while (currentFg < target) {
    const counts = countSlotsPerSlide();
    const expandableBySlide = new Map<number, PhotoFrameElement[]>();
    for (const el of elements) {
      if (el.kind === 'photoFrame' && el.slots.length < getExpandableFrameCap(el.variant)) {
        const s = slideOf(el);
        const list = expandableBySlide.get(s) ?? [];
        list.push(el);
        expandableBySlide.set(s, list);
      }
    }
    if (expandableBySlide.size === 0) break;

    let bestSlide = -1;
    let lowestCount = Infinity;
    for (const [s] of expandableBySlide) {
      if (counts[s] < lowestCount) {
        lowestCount = counts[s];
        bestSlide = s;
      }
    }
    const list = expandableBySlide.get(bestSlide)!;
    list.sort((a, b) => a.slots.length - b.slots.length);
    const frame = list[0];
    frame.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('FIT')));
    syncFrameGridLayout(frame);
    currentFg += 1;
  }

  // Phase B2: Collision-aware theme-exclusive extra frames sized to hit `target` to the EXACT integer
  if (currentFg < target) {
    const extraSpec = getThemeExclusiveExtraSpec(themeId);
    const fallbackSpots = [
      { x: 690, y: 840 },
      { x: 48, y: 40 },
      { x: 680, y: 48 },
      { x: 56, y: 860 },
    ];
    let attempt = 0;
    const maxAttempts = slideCount * 6;

    while (currentFg < target && attempt < maxAttempts) {
      const rem = target - currentFg;
      let useMulti = rem >= 3 && extraSpec.multiSlots > 1;
      let w = useMulti ? extraSpec.multiW : extraSpec.singleW;
      let h = useMulti ? extraSpec.multiH : extraSpec.singleH;

      let spot =
        findCollisionFreeSpot(slideCount, baseH, w, h, elements, attempt, 0.1, 0.14) ??
        findCollisionFreeSpot(slideCount, baseH, w, h, elements, attempt, 0.16, 0.28);

      if (!spot && useMulti) {
        useMulti = false;
        w = Math.min(extraSpec.singleW, 240);
        h = Math.min(extraSpec.singleH, 265);
        spot =
          findCollisionFreeSpot(slideCount, baseH, w, h, elements, attempt, 0.12, 0.22) ??
          findCollisionFreeSpot(slideCount, baseH, w, h, elements, attempt, 0.2, 0.42);
      }

      const slotCountToAdd = useMulti ? Math.min(rem, extraSpec.multiSlots) : 1;
      const fallbackSlide = attempt % slideCount;
      const fb = fallbackSpots[attempt % fallbackSpots.length];
      const s = spot ? spot.slideIndex : fallbackSlide;
      const xPos = spot ? spot.x : fallbackSlide * SLIDE_WIDTH + fb.x;
      const yPos = spot
        ? spot.y
        : Math.min(Math.max(24, Math.round((fb.y / 1350) * baseH)), Math.max(24, baseH - h - 24));

      const newFrame: PhotoFrameElement = {
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Frame Ekstra Slide ${s + 1}`,
        variant: useMulti ? extraSpec.multiVariant : extraSpec.singleVariant,
        gridLayout: useMulti ? extraSpec.multiGridLayout : undefined,
        x: xPos,
        y: yPos,
        width: w,
        height: h,
        rotation: theme.usesTactileCanvas ? 0 : attempt % 2 === 0 ? 2.4 : -2.4,
        zIndex: 47 + (attempt % 3),
        opacity: 1,
        slots: Array.from({ length: slotCountToAdd }, () => makeSlot(nextId('slot'), pickSq(), slotTag('DUMP'))),
        frameColor: extraSpec.frameColor,
        accentColor: extraSpec.accentColor,
        caption: pickCap(),
        captionFont: theme.monoFont,
        showShadow: true,
      };
      syncFrameGridLayout(newFrame);
      elements.push(newFrame);
      currentFg += slotCountToAdd;
      attempt++;
    }
  }
}

function makeSlot(id: string, mediaId: string | null, label?: string): PhotoSlot {
  return {
    id,
    mediaId,
    panX: 0,
    panY: 0,
    zoom: 1,
    filter: 'none',
    label,
  };
}

function densityRank(d: DensityMode): number {
  if (d === 'light') return 0;
  if (d === 'balanced') return 1;
  return 2;
}

interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes intersection area divided by the smaller box's area (0..1).
 * Used to guarantee extra frames NEVER bury another photo's face or center.
 */
export function computeRectOverlapRatio(a: RectBox, b: RectBox): number {
  const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = ix * iy;
  if (inter <= 0) return 0;
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return minArea > 0 ? inter / minArea : 0;
}

function findCollisionFreeSpot(
  slideCount: number,
  slideHeight: number,
  boxW: number,
  boxH: number,
  existing: SceneElement[],
  preferredSlideOffset: number,
  maxPhotoOverlap = 0.11,
  maxOtherOverlap = 0.24
): { slideIndex: number; x: number; y: number; photoOverlap: number } | null {
  const photoObstacles = existing.filter((el) => el.kind === 'photoFrame' || el.kind === 'cutout');
  const otherObstacles = existing.filter((el) => el.kind === 'widget' || el.kind === 'text');

  const slideLoad = new Array<number>(slideCount).fill(0);
  for (const el of photoObstacles) {
    const sIdx = Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width * 0.5) / SLIDE_WIDTH)));
    slideLoad[sIdx]++;
  }

  let best: { slideIndex: number; x: number; y: number; photoOverlap: number; score: number } | null = null;
  const padX = 28;
  const padY = 34;
  const maxRelX = Math.max(padX, SLIDE_WIDTH - boxW - padX);
  const maxY = Math.max(padY, slideHeight - boxH - padY);

  for (let i = 0; i < slideCount; i++) {
    const s = (preferredSlideOffset + i) % slideCount;
    const sx = s * SLIDE_WIDTH;
    const slidePhotos = photoObstacles.filter((el) => el.x < sx + SLIDE_WIDTH + 60 && el.x + el.width > sx - 60);
    const slideOthers = otherObstacles.filter((el) => el.x < sx + SLIDE_WIDTH + 60 && el.x + el.width > sx - 60);

    for (let relX = padX; relX <= maxRelX; relX += 52) {
      for (let y = padY; y <= maxY; y += 58) {
        const cand: RectBox = { x: sx + relX, y, width: boxW, height: boxH };

        let worstPhoto = 0;
        for (const p of slidePhotos) {
          const r = computeRectOverlapRatio(cand, p);
          if (r > worstPhoto) {
            worstPhoto = r;
            if (worstPhoto > maxPhotoOverlap) break;
          }
        }
        if (worstPhoto > maxPhotoOverlap) continue;

        let worstOther = 0;
        for (const o of slideOthers) {
          const r = computeRectOverlapRatio(cand, o);
          if (r > worstOther) {
            worstOther = r;
            if (worstOther > maxOtherOverlap) break;
          }
        }
        if (worstOther > maxOtherOverlap) continue;

        const seamMargin = Math.min(relX, SLIDE_WIDTH - (relX + boxW));
        const edgePenalty = seamMargin < 40 ? 0.15 : 0;
        const score = worstPhoto * 12 + worstOther * 3.5 + slideLoad[s] * 0.22 + edgePenalty;

        if (!best || score < best.score) {
          best = { slideIndex: s, x: Math.round(cand.x), y: Math.round(cand.y), photoOverlap: worstPhoto, score };
          if (worstPhoto === 0 && worstOther === 0 && slideLoad[s] <= 4) {
            return { slideIndex: best.slideIndex, x: best.x, y: best.y, photoOverlap: 0 };
          }
        }
      }
    }
  }

  return best
    ? { slideIndex: best.slideIndex, x: best.x, y: best.y, photoOverlap: best.photoOverlap }
    : null;
}

/**
 * SMART EDGE-NESTING PASS:
 * Glides decorative badges, stickers, and callouts into clean negative-space pockets so none cover photo faces.
 */
export function applySmartEdgeNesting(
  elements: SceneElement[],
  slideCount: number,
  slideHeight: number
): void {
  const photoObstacles = elements.filter(
    (el): el is PhotoFrameElement | CutoutElement => el.kind === 'photoFrame' || el.kind === 'cutout'
  );

  const photoCores = photoObstacles.map((ph) => {
    const isMulti = ph.kind === 'photoFrame' && ph.slots.length > 1;
    const insetX = isMulti ? 12 : Math.round(ph.width * 0.11);
    const insetY = isMulti ? 18 : Math.round(ph.height * 0.11);
    return {
      el: ph,
      outer: { x: ph.x, y: ph.y, width: ph.width, height: ph.height },
      core: {
        x: ph.x + insetX,
        y: ph.y + insetY,
        width: Math.max(40, ph.width - insetX * 2),
        height: Math.max(40, ph.height - insetY * 2),
      },
    };
  });

  const NESTABLE_WIDGETS = new Set(['starburst-badge', 'micro-callout', 'imessage', 'ios-pill', 'spotify']);
  const SKIP_STICKERS = new Set(['chalk-rays', 'wavy-contour', 'washi-tape', 'paper-clip', 'binder-clip', 'checker-strip']);

  for (const el of elements) {
    if (el.kind === 'background' || el.kind === 'photoFrame' || el.kind === 'cutout' || el.kind === 'drawing') {
      continue;
    }
    if (el.kind === 'text') continue;
    if (el.kind === 'widget' && !NESTABLE_WIDGETS.has(el.variant)) continue;
    if (el.kind === 'sticker' && SKIP_STICKERS.has(el.variant)) continue;

    const isTopClip = el.kind === 'sticker' && el.variant === 'brass-clip';
    const isSeamMascot = el.kind === 'sticker' && el.variant === 'mascot-long-dog';
    const coreThreshold = isTopClip ? 0.32 : el.kind === 'widget' && el.variant === 'starburst-badge' ? 0.05 : 0.1;

    const currentBox: RectBox = { x: el.x, y: el.y, width: el.width, height: el.height };
    let worstCore = 0;
    for (const p of photoCores) {
      const r = computeRectOverlapRatio(currentBox, p.core);
      if (r > worstCore) worstCore = r;
    }
    if (worstCore <= coreThreshold) continue;

    const slideIdx = Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width * 0.5) / SLIDE_WIDTH)));
    const sx = slideIdx * SLIDE_WIDTH;
    const peerDecos = elements.filter(
      (o) =>
        o.id !== el.id &&
        (o.kind === 'widget' || o.kind === 'sticker' || o.kind === 'text') &&
        o.x < sx + SLIDE_WIDTH + 120 &&
        o.x + o.width > sx - 120
    );
    const localPhotos = photoCores.filter(
      (p) => p.outer.x < sx + SLIDE_WIDTH + 180 && p.outer.x + p.outer.width > sx - 180
    );

    const scales = el.kind === 'widget' && el.variant === 'starburst-badge' ? [1, 0.84] : [1, 0.86];
    let foundBest = false;
    let bestX = el.x;
    let bestY = el.y;
    let bestW = el.width;
    let bestH = el.height;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const sc of scales) {
      const bw = Math.round(el.width * sc);
      const bh = Math.round(el.height * sc);
      const minX = isSeamMascot ? el.x : sx + 22;
      const maxX = isSeamMascot ? el.x : Math.max(sx + 22, sx + SLIDE_WIDTH - bw - 22);
      const stepX = isSeamMascot ? 1 : 38;
      const minY = 24;
      const maxY = Math.max(24, slideHeight - bh - 24);

      for (let cx = minX; cx <= maxX; cx += stepX) {
        for (let cy = minY; cy <= maxY; cy += 40) {
          const cand: RectBox = { x: cx, y: cy, width: bw, height: bh };
          let wCore = 0;
          let wOuter = 0;
          for (const p of localPhotos) {
            const rc = computeRectOverlapRatio(cand, p.core);
            if (rc > wCore) wCore = rc;
            const ro = computeRectOverlapRatio(cand, p.outer);
            if (ro > wOuter) wOuter = ro;
          }
          let wPeer = 0;
          for (const pd of peerDecos) {
            if (pd.kind === 'sticker' && (pd.variant === 'chalk-rays' || pd.variant === 'wavy-contour')) continue;
            const rp = computeRectOverlapRatio(cand, pd);
            if (rp > wPeer) wPeer = rp;
          }

          const dist = Math.hypot(cx - el.x, cy - el.y);
          const scalePenalty = sc < 1 ? 0.35 : 0;
          const score = wCore * 30 + wOuter * 3.5 + wPeer * 7 + dist * 0.0014 + scalePenalty;
          if (score < bestScore) {
            foundBest = true;
            bestX = Math.round(cx);
            bestY = Math.round(cy);
            bestW = bw;
            bestH = bh;
            bestScore = score;
          }
        }
      }
      if (foundBest && bestScore < 1.2) break;
    }

    if (foundBest) {
      el.x = bestX;
      el.y = bestY;
      el.width = bestW;
      el.height = bestH;
    }
  }
}

export function generateThemeProject(
  themeId: ThemeId,
  slideCount: number,
  aspectRatio: AspectRatio,
  density: DensityMode,
  options?: {
    fillWithDemo?: boolean;
    fillBackgroundsWithDemo?: boolean;
    scenicPreset?: ScenicBgPresetId;
    projectName?: string;
    ornamentLevel?: OrnamentLevel;
    quoteMood?: QuoteMoodId;
    targetForegroundSlots?: number;
    customSlotTarget?: number;
    skipOrnaments?: boolean;
  }
): CarouselProject {
  const safeSlideCount = Math.max(4, Math.min(20, Math.round(slideCount)));
  const theme = THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore;
  const mood = options?.quoteMood ?? getDefaultQuoteMood(themeId);
  const pack = getMoodPack(mood, themeId);
  const fillDemo = options?.fillWithDemo ?? true;
  const fillBgDemo = options?.fillBackgroundsWithDemo ?? fillDemo;
  const baseH = 1350;
  const targetH = getSlideHeight(aspectRatio);
  const scaleY = targetH / baseH;

  let uid = 1;
  let landIdx = 0;
  let portIdx = 0;
  let sqIdx = 0;
  let slotNum = 1;

  const nextId = (prefix: string) => `${prefix}-${uid++}`;
  const slotTag = (tag: string) => `${String(slotNum++).padStart(2, '0')} · ${tag}`;
  const pickLand = () => (fillDemo ? DEMO_LANDSCAPE_IDS[landIdx++ % DEMO_LANDSCAPE_IDS.length] : null);
  const pickPort = () => (fillDemo ? DEMO_PORTRAIT_IDS[portIdx++ % DEMO_PORTRAIT_IDS.length] : null);
  const pickSq = () => (fillDemo ? DEMO_SQUARE_IDS[sqIdx++ % DEMO_SQUARE_IDS.length] : null);
  const pickCap = createUniqueCaptionDeck(mood);
  const pickQuote = createUniqueQuoteDeck(mood);
  const pickCallout = createUniqueCalloutDeck(mood);
  const pickAccent = (i: number) => theme.accentColors[i % theme.accentColors.length];
  const pickTape = (i: number) => theme.tapeColors[i % theme.tapeColors.length];

  const allElements: SceneElement[] = [];
  const push = (el: SceneElement) => {
    const req = el.minDensity ?? 'light';
    if (densityRank(density) >= densityRank(req)) {
      allElements.push(el);
    }
  };

  // 1. BACKDROPS: Tactile material worlds for the 4 new Highcraft themes (unless scenicPreset explicitly forced),
  //    or Hybrid Flow Seamless Panoramic Photo Backdrops for the 4 classic photo-wall themes!
  const useTactile = theme.usesTactileCanvas && !options?.scenicPreset;
  if (useTactile) {
    const tactileBgs = buildTactileSeamlessBackdrops(themeId, safeSlideCount, baseH, nextId, {
      allowHybridScenicPhotos: options?.fillBackgroundsWithDemo !== false,
    });
    allElements.push(...tactileBgs);
  } else {
    const HARMONIZED_BG_BY_THEME: Record<string, string[]> = {
      snapcore: ['demo-12', 'demo-07', 'demo-01', 'demo-09', 'demo-11', 'demo-08', 'demo-03', 'demo-05', 'demo-10', 'demo-02', 'demo-04', 'demo-06'],
      street: ['demo-07', 'demo-01', 'demo-11', 'demo-05', 'demo-03', 'demo-10', 'demo-02', 'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-12'],
      archive: ['demo-03', 'demo-08', 'demo-10', 'demo-02', 'demo-04', 'demo-06', 'demo-04', 'demo-05', 'demo-11', 'demo-09', 'demo-01', 'demo-07'],
      zine: ['demo-05', 'demo-03', 'demo-08', 'demo-10', 'demo-02', 'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-11', 'demo-01', 'demo-07'],
    };
    const SEAM_BLEND_BY_THEME: Record<string, BackgroundBlendMode[]> = {
      snapcore: ['soft-feather', 'brush-fade', 'soft-feather', 'soft-feather', 'brush-fade'],
      street: ['soft-feather', 'brush-fade', 'diagonal-torn', 'soft-feather', 'brush-fade'],
      archive: ['soft-feather', 'brush-fade', 'soft-feather', 'diagonal-torn'],
      zine: ['diagonal-torn', 'brush-fade', 'soft-feather', 'diagonal-torn', 'brush-fade'],
    };
    const spans = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
    const chapters: Array<{ startSlide: number; span: number }> = [];
    let slideCursor = 0;
    let spanIdx = 0;
    while (slideCursor < safeSlideCount) {
      const span = Math.min(safeSlideCount - slideCursor, spans[spanIdx % spans.length]);
      chapters.push({ startSlide: slideCursor, span });
      slideCursor += span;
      spanIdx++;
    }
    const bgSeq = options?.scenicPreset
      ? SCENIC_BG_PRESETS[options.scenicPreset].mediaIds
      : HARMONIZED_BG_BY_THEME[themeId] ?? SCENIC_BG_PRESETS['alpine-snow'].mediaIds;
    const blendCycle = SEAM_BLEND_BY_THEME[themeId] ?? SEAM_BLEND_BY_THEME.snapcore;
    const overlapHalf = 165;
    const totalW = safeSlideCount * SLIDE_WIDTH;

    chapters.forEach((chap, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === chapters.length - 1;
      const startX = isFirst ? 0 : chap.startSlide * SLIDE_WIDTH - overlapHalf;
      const endX = isLast ? totalW : (chap.startSlide + chap.span) * SLIDE_WIDTH + overlapHalf;
      const blendMode: BackgroundBlendMode = isLast ? 'none' : blendCycle[idx % blendCycle.length];
      const tornEdge: BackgroundElement['tornEdge'] =
        blendMode === 'diagonal-torn' ? 'diagonal-right' : blendMode === 'torn-edge' ? 'right' : 'none';
      const slideLabel =
        chap.span > 1 ? `Slide ${chap.startSlide + 1}–${chap.startSlide + chap.span}` : `Slide ${chap.startSlide + 1}`;
      allElements.push({
        id: nextId('bg'),
        kind: 'background',
        name: `Panorama ${slideLabel}`,
        x: startX,
        y: 0,
        width: endX - startX,
        height: baseH,
        rotation: 0,
        zIndex: Math.max(4, 20 - idx),
        opacity: 1,
        locked: true,
        fillType: 'photo',
        color: theme.canvasBgColor,
        paperTexture: 'grain',
        slot: makeSlot(nextId('bgslot'), fillBgDemo ? bgSeq[idx % bgSeq.length] : null, `BG ${slideLabel}`),
        blendMode,
        featherWidth: blendMode === 'brush-fade' ? 350 : 330,
        tornEdge,
        tornSeed: 100 + idx * 31,
        tornPaperColor: '#f5f2eb',
        tornShadow: blendMode === 'diagonal-torn',
      });
    });
  }

  // 2. SOVEREIGN 100%-DISTINCT WORLD ELEMENTS (ZERO shared frame/widget variants across the 8 templates!)
  buildSovereignThemeElements({
    themeId,
    theme,
    mood,
    pack,
    slideCount: safeSlideCount,
    baseH,
    density,
    nextId,
    slotTag,
    makeSlot,
    pickLand,
    pickPort,
    pickSq,
    pickCap,
    pickQuote,
    pickCallout,
    pickAccent,
    pickTape,
    push,
  });

  // 3. EXACT 2-WAY SLOT CALIBRATION OR DENSITY PACKING (Strictly Theme-Exclusive! Zero foreign frame leaks!)
  const hasExplicitTarget = typeof options?.targetForegroundSlots === 'number' && options.targetForegroundSlots > 0;
  if (hasExplicitTarget) {
    calibrateProjectForegroundSlots(allElements, themeId, safeSlideCount, baseH, options!.targetForegroundSlots!, {
      nextId,
      slotTag,
      pickSq,
      pickCap,
    });
  } else if (density === 'maximalist') {
    const defaultTargetFg = Math.round(safeSlideCount * 7.6); // ~152 foreground slots on 20 slides
    let currentFg = countForegroundPhotoSlots(allElements);

    // Phase 1: Zero-overlap internal container upgrades using ONLY this theme's own frames
    currentFg = upgradeThemeFramesInternally(themeId, allElements, defaultTargetFg, currentFg, {
      nextId,
      makeSlot,
      slotTag,
      pickSq,
      pickLand,
    });

    // Phase 2: Collision-aware extra theme-exclusive frames only if still below defaultTargetFg
    const extraSpec = getThemeExclusiveExtraSpec(themeId);
    let attempt = 0;
    const maxAttempts = safeSlideCount * 3;

    while (currentFg < defaultTargetFg && attempt < maxAttempts) {
      const rem = defaultTargetFg - currentFg;
      let useMulti = rem >= 3 && extraSpec.multiSlots > 1;
      let w = useMulti ? extraSpec.multiW : extraSpec.singleW;
      let h = useMulti ? extraSpec.multiH : extraSpec.singleH;

      let spot =
        findCollisionFreeSpot(safeSlideCount, baseH, w, h, allElements, attempt, 0.1, 0.12) ??
        findCollisionFreeSpot(safeSlideCount, baseH, w, h, allElements, attempt, 0.15, 0.24);

      if (!spot && useMulti) {
        useMulti = false;
        w = Math.min(extraSpec.singleW, 240);
        h = Math.min(extraSpec.singleH, 265);
        spot =
          findCollisionFreeSpot(safeSlideCount, baseH, w, h, allElements, attempt, 0.1, 0.14) ??
          findCollisionFreeSpot(safeSlideCount, baseH, w, h, allElements, attempt, 0.15, 0.26);
      }

      if (!spot) break;

      const s = spot.slideIndex;
      const slotCountToAdd = useMulti ? Math.min(rem, extraSpec.multiSlots) : 1;
      const slots: PhotoSlot[] = Array.from({ length: slotCountToAdd }, () =>
        makeSlot(nextId('slot'), pickSq(), slotTag('DUMP'))
      );

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Frame Ekstra Slide ${s + 1}`,
        variant: useMulti ? extraSpec.multiVariant : extraSpec.singleVariant,
        gridLayout: useMulti ? extraSpec.multiGridLayout : undefined,
        x: spot.x,
        y: spot.y,
        width: w,
        height: h,
        rotation: theme.usesTactileCanvas ? 0 : attempt % 2 === 0 ? 2.4 : -2.4,
        zIndex: 47,
        opacity: 1,
        slots,
        frameColor: extraSpec.frameColor,
        accentColor: extraSpec.accentColor,
        caption: pickCap(),
        captionFont: theme.monoFont,
        showShadow: true,
      } as PhotoFrameElement);
      currentFg += slotCountToAdd;
      attempt++;
    }
  }

  // 4. SMART EDGE-NESTING: Guarantee zero badges/stickers cover photo faces
  applySmartEdgeNesting(allElements, safeSlideCount, baseH);

  // 5. Adapt vertical coordinates cleanly when aspectRatio !== '4:5'
  const adaptedElements =
    Math.abs(scaleY - 1) < 0.001
      ? allElements
      : allElements.map((el) => {
          if (el.kind === 'background') {
            return { ...el, y: 0, height: targetH };
          }
          const newY = Math.round(el.y * scaleY);
          const newH = Math.round(el.height * (el.height > 700 ? scaleY : 0.55 + 0.45 * scaleY));
          return {
            ...el,
            y: Math.min(Math.max(12, newY), Math.max(12, targetH - newH - 12)),
            height: Math.min(targetH - 24, newH),
          };
        });

  // 6. Synthesize 3-tier Sovereign Ornament Layers (Minimalist Heroic / Estetik Kaya / Maximalist Seam+Layered)
  const finalElements = options?.skipOrnaments
    ? adaptedElements
    : synthesizeThemeOrnaments(adaptedElements, themeId, safeSlideCount, targetH, mood);

  return {
    id: `proj-${themeId}-${Date.now()}`,
    name: options?.projectName ?? `${theme.name} (${safeSlideCount} Slide)`,
    themeId,
    quoteMood: mood,
    aspectRatio,
    slideCount: safeSlideCount,
    density,
    customSlotTarget: options?.customSlotTarget,
    ornamentLevel: options?.ornamentLevel ?? 'rich',
    globalFilter: theme.defaultFilter,
    paperGrainOpacity: theme.paperGrainOpacity,
    crumpledPaperOpacity: themeId === 'zine' ? 0.12 : 0,
    canvasBgColor: theme.canvasBgColor,
    elements: finalElements,
    updatedAt: Date.now(),
  };
}

/**
 * Dynamically appends theme-exclusive, collision-aware photo frames when a user uploads
 * more personal photos than the current foreground slot count (e.g. 141, 175, or 200+ photos!).
 */
export function createExtraPhotoFramesForOverflow(
  slideCount: number,
  aspectRatio: AspectRatio,
  extraSlotsNeeded: number,
  themeId: ThemeId,
  baseZIndex = 49,
  existingElements: SceneElement[] = []
): PhotoFrameElement[] {
  if (extraSlotsNeeded <= 0) return [];
  const theme = THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore;
  const extraSpec = getThemeExclusiveExtraSpec(themeId);
  const pickExtraCap = createUniqueCaptionDeck(getDefaultQuoteMood(themeId));
  const slideH = getSlideHeight(aspectRatio);
  const created: PhotoFrameElement[] = [];
  const occupied: SceneElement[] = [...existingElements];
  let remaining = extraSlotsNeeded;
  let idx = 0;

  const fallbackSpots = [
    { x: 690, y: 840, rot: -2.5 },
    { x: 48, y: 40, rot: 2.2 },
    { x: 680, y: 48, rot: -2.0 },
    { x: 56, y: 860, rot: 2.4 },
  ];

  while (remaining > 0) {
    const wantMulti = remaining >= 3 && extraSpec.multiSlots > 1;
    const boxW = wantMulti ? extraSpec.multiW : extraSpec.singleW;
    const boxH = wantMulti ? extraSpec.multiH : extraSpec.singleH;
    const rot = theme.usesTactileCanvas ? 0 : idx % 2 === 0 ? -2.6 : 2.6;

    const spot =
      findCollisionFreeSpot(Math.max(1, slideCount), slideH, boxW, boxH, occupied, idx, 0.12, 0.28) ??
      findCollisionFreeSpot(Math.max(1, slideCount), slideH, boxW, boxH, occupied, idx, 0.22, 0.45);

    const fallbackSlide = idx % Math.max(1, slideCount);
    const sp = fallbackSpots[idx % fallbackSpots.length];
    const s = spot ? spot.slideIndex : fallbackSlide;
    const xPos = spot ? spot.x : fallbackSlide * SLIDE_WIDTH + sp.x;
    const yPos = spot
      ? spot.y
      : Math.min(Math.max(24, Math.round((sp.y / 1350) * slideH)), Math.max(24, slideH - boxH - 24));
    const stamp = Date.now();
    const slotCount = wantMulti ? Math.min(remaining, extraSpec.multiSlots) : 1;

    const frame: PhotoFrameElement = {
      id: `extra-${themeId}-${stamp}-${idx}`,
      kind: 'photoFrame',
      name: `Ekstra Frame Slide ${s + 1}`,
      variant: wantMulti ? extraSpec.multiVariant : extraSpec.singleVariant,
      gridLayout: wantMulti ? extraSpec.multiGridLayout : undefined,
      x: xPos,
      y: yPos,
      width: boxW,
      height: boxH,
      rotation: rot,
      zIndex: baseZIndex + (idx % 4),
      opacity: 1,
      slots: Array.from({ length: slotCount }, (_, si) => makeSlot(`extra-s-${stamp}-${idx}-${si}`, null, 'EXTRA')),
      frameColor: extraSpec.frameColor,
      accentColor: extraSpec.accentColor,
      caption: pickExtraCap(),
      captionFont: theme.monoFont,
      showShadow: true,
    };
    created.push(frame);
    occupied.push(frame);
    remaining -= slotCount;
    idx++;
  }

  return created;
}
