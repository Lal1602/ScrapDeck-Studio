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
  SceneElement,
  SLIDE_WIDTH,
  StickerElement,
  StickerVariant,
  TextElement,
  ThemeId,
  WidgetElement,
} from '../types/scene';
import { getSlideHeight } from '../utils/geometry';
import { THEME_DEFINITIONS } from './themes';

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

type ArchetypeId =
  | 'cover-snapcore'
  | 'finder-dock-cluster'
  | 'digicam-street-rip'
  | 'spiral-spread'
  | 'photobooth-receipt'
  | 'filmstrip-bridge'
  | 'airdrop-overlap'
  | 'strip-bento-stack'
  | 'phone-camera-hud'
  | 'stamp-archive'
  | 'window-transit'
  | 'zine-maximal-wall'
  | 'finale-signoff';

const THEME_CHOREOGRAPHY: Record<ThemeId, ArchetypeId[]> = {
  snapcore: [
    'cover-snapcore',
    'finder-dock-cluster',
    'airdrop-overlap',
    'phone-camera-hud',
    'digicam-street-rip',
    'strip-bento-stack',
    'filmstrip-bridge',
    'finder-dock-cluster',
    'photobooth-receipt',
    'spiral-spread', // 2 slides
    'airdrop-overlap',
    'window-transit',
    'phone-camera-hud',
    'stamp-archive',
    'digicam-street-rip',
    'zine-maximal-wall',
    'finder-dock-cluster',
    'finale-signoff',
  ],
  street: [
    'cover-snapcore',
    'digicam-street-rip',
    'photobooth-receipt',
    'strip-bento-stack',
    'filmstrip-bridge',
    'airdrop-overlap',
    'digicam-street-rip',
    'phone-camera-hud',
    'zine-maximal-wall',
    'finder-dock-cluster',
    'spiral-spread', // 2 slides
    'photobooth-receipt',
    'window-transit',
    'digicam-street-rip',
    'filmstrip-bridge',
    'strip-bento-stack',
    'airdrop-overlap',
    'finale-signoff',
  ],
  archive: [
    'cover-snapcore',
    'filmstrip-bridge',
    'spiral-spread', // 2 slides
    'stamp-archive',
    'strip-bento-stack',
    'photobooth-receipt',
    'window-transit',
    'digicam-street-rip',
    'spiral-spread', // 2 slides
    'filmstrip-bridge',
    'finder-dock-cluster',
    'stamp-archive',
    'zine-maximal-wall',
    'airdrop-overlap',
    'spiral-spread', // 2 slides
    'finale-signoff',
  ],
  zine: [
    'cover-snapcore',
    'zine-maximal-wall',
    'photobooth-receipt',
    'filmstrip-bridge',
    'airdrop-overlap',
    'strip-bento-stack',
    'digicam-street-rip',
    'stamp-archive',
    'zine-maximal-wall',
    'spiral-spread', // 2 slides
    'finder-dock-cluster',
    'phone-camera-hud',
    'photobooth-receipt',
    'window-transit',
    'zine-maximal-wall',
    'filmstrip-bridge',
    'airdrop-overlap',
    'finale-signoff',
  ],
};

// Short, witty, unisex casual copy (Ref 2 JFK & Ref 5 Snapcore style — ZERO girly fluff!)
const UNISEX_CAPTIONS = [
  'CORE MEMO',
  'NO SKIP DAY',
  'LATE NIGHT',
  'PANAS POLL',
  'WEEKEND LOG',
  'STILL FRAMES',
  'OUTSIDE:',
  'INSIDE:',
  'CAMERA ROLL',
  'GOOD RUN',
  'OFF THE CLOCK',
  'RANDOM DUMP',
  'RAW SHOT',
  'GOLDEN HOUR',
  'CITY WALK',
  'SAVED',
  'RECAP #20',
  'AFTER HOURS',
  'SIDE QUEST',
  'ON FILM',
];

const RECEIPT_PRESETS = [
  {
    title: 'WEEKEND LOG',
    subtitle: 'CORE MEMO ARCHIVE',
    items: [
      { label: '01. BLACK COFFEE', value: '10/10' },
      { label: '02. CITY WALK', value: '8.4KM' },
      { label: '03. CAMERA ROLL', value: '99+' },
      { label: '04. LATE DINNER', value: 'SOLID' },
      { label: '05. NO SKIP DAY', value: 'DONE' },
    ],
  },
  {
    title: 'DUMP CHECKOUT',
    subtitle: 'VOL. 20 / 2026',
    items: [
      { label: '01. SUNSET VIEW', value: '17:52' },
      { label: '02. STREET FOOD', value: 'ELITE' },
      { label: '03. FILM ROLL', value: '36EXP' },
      { label: '04. SIDE QUEST', value: 'CLEAR' },
      { label: '05. CORE MEMORY', value: 'SAVED' },
    ],
  },
  {
    title: 'RECAP RECEIPT',
    subtitle: 'OFF THE CLOCK',
    items: [
      { label: '01. MORNING RUN', value: '06:30' },
      { label: '02. ESPRESSO', value: '2X' },
      { label: '03. NIGHT DRIVE', value: '23:15' },
      { label: '04. GOOD VIBES', value: '100%' },
    ],
  },
];

const SPOTIFY_PRESETS = [
  { title: 'Late Night Drive', subtitle: 'Now Playing • Urban Mix' },
  { title: 'City Lights & Coffee', subtitle: 'On Repeat • Archive Radio' },
  { title: 'Sunset Blvd Tape', subtitle: 'Spotify • Weekend Log' },
  { title: 'After Hours Session', subtitle: 'Playing • 2026 Soundtrack' },
];

const IMESSAGE_PRESETS = [
  'kirim raw filenya dong',
  'parah ini cakep bgt shotnya',
  'gas repeat minggu depan',
  'masuk core memo fix',
  'camera roll langsung penuh',
];

const IOS_PILLS = [
  { title: 'Do Not Disturb', subtitle: 'Off the clock mode' },
  { title: 'Photo Saved', subtitle: 'Added to Core Memo 2026' },
  { title: 'Jakarta · 29°C', subtitle: 'Panas poll, langit bersih' },
  { title: 'Camera Roll', subtitle: '20 slides ready to post' },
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

  // Count how many photo frames already inhabit each slide so extra slots distribute evenly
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

        // Score strongly prefers zero photo overlap, low widget overlap, and less-crowded slides
        const seamMargin = Math.min(relX, SLIDE_WIDTH - (relX + boxW));
        const edgePenalty = seamMargin < 40 ? 0.15 : 0;
        const score = worstPhoto * 12 + worstOther * 3.5 + slideLoad[s] * 0.22 + edgePenalty;

        if (!best || score < best.score) {
          best = { slideIndex: s, x: Math.round(cand.x), y: Math.round(cand.y), photoOverlap: worstPhoto, score };
          // Early out if we found an ideal zero-overlap spot on a lightly-loaded slide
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
 * V6 SMART EDGE-NESTING PASS:
 * Audits decorative badges, stickers, indie mascots, and callouts across all slides AFTER
 * maximalist packing so none ever bury a photo's faces or interior sub-slots.
 * Elements colliding with photo interiors automatically glide into the nearest negative-space
 * pocket or subtle outer-bezel kiss on the same slide (compact-scaling bulky badges if needed).
 */
export function applySmartEdgeNesting(
  elements: SceneElement[],
  slideCount: number,
  slideHeight: number
): void {
  const photoObstacles = elements.filter(
    (el): el is PhotoFrameElement | CutoutElement => el.kind === 'photoFrame' || el.kind === 'cutout'
  );

  // Build protected photo interior core boxes (multi-slot grids protect 92% of their area since faces reach corners)
  const photoCores: Array<{ el: PhotoFrameElement | CutoutElement; core: RectBox; outer: RectBox }> = photoObstacles.map(
    (ph) => {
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
    }
  );

  const NESTABLE_WIDGETS = new Set(['starburst-badge', 'micro-callout', 'imessage', 'ios-pill', 'spotify']);
  const SKIP_STICKERS = new Set(['chalk-rays', 'wavy-contour', 'washi-tape', 'paper-clip', 'binder-clip']);

  for (const el of elements) {
    if (el.kind === 'background' || el.kind === 'photoFrame' || el.kind === 'cutout' || el.kind === 'drawing') {
      continue;
    }
    if (el.kind === 'text') continue;
    if (el.kind === 'widget' && !NESTABLE_WIDGETS.has(el.variant)) continue;
    if (el.kind === 'sticker' && SKIP_STICKERS.has(el.variant)) continue;

    // Brass clips intentionally grip the top edge of a photo — only relocate if buried > 32% inside another photo
    const isTopClip = el.kind === 'sticker' && el.variant === 'brass-clip';
    // Seam-crossing Long-Dog stays anchored across the seam horizontally; only adjust Y if covering a photo core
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
      // If full-scale already found a virtually zero-core-overlap pocket, no need to shrink!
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
    targetForegroundSlots?: number;
  }
): CarouselProject {
  const safeSlideCount = Math.max(4, Math.min(20, Math.round(slideCount)));
  const theme = THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore;
  const fillDemo = options?.fillWithDemo ?? true;
  const fillBgDemo = options?.fillBackgroundsWithDemo ?? fillDemo;
  const baseH = 1350;
  const targetH = getSlideHeight(aspectRatio);
  const scaleY = targetH / baseH;

  let uid = 1;
  let landIdx = 0;
  let portIdx = 0;
  let sqIdx = 0;
  let capIdx = 0;
  let slotNum = 1;

  const nextId = (prefix: string) => `${prefix}-${uid++}`;
  const slotTag = (tag: string) => `${String(slotNum++).padStart(2, '0')} · ${tag}`;
  const pickLand = () => (fillDemo ? DEMO_LANDSCAPE_IDS[landIdx++ % DEMO_LANDSCAPE_IDS.length] : null);
  const pickPort = () => (fillDemo ? DEMO_PORTRAIT_IDS[portIdx++ % DEMO_PORTRAIT_IDS.length] : null);
  const pickSq = () => (fillDemo ? DEMO_SQUARE_IDS[sqIdx++ % DEMO_SQUARE_IDS.length] : null);
  const pickCap = () => UNISEX_CAPTIONS[capIdx++ % UNISEX_CAPTIONS.length];
  const pickAccent = (i: number) => theme.accentColors[i % theme.accentColors.length];
  const pickTape = (i: number) => theme.tapeColors[i % theme.tapeColors.length];

  const allElements: SceneElement[] = [];
  const push = (el: SceneElement) => {
    const req = el.minDensity ?? 'light';
    if (densityRank(density) >= densityRank(req)) {
      allElements.push(el);
    }
  };

  // Theme-tuned expressive chalk & ink ornament palette (Refs 1–9!)
  const doodlePrimary =
    themeId === 'snapcore'
      ? '#93e5f8'
      : themeId === 'street'
        ? '#fde047'
        : themeId === 'archive'
          ? '#f5f2eb'
          : '#93e5f8';
  const doodleSecondary =
    themeId === 'snapcore'
      ? '#ffffff'
      : themeId === 'street'
        ? '#93e5f8'
        : themeId === 'archive'
          ? '#fde047'
          : '#fde047';
  const calloutPhrases = [
    'fresh fresh',
    'walk walk',
    'raw shot!',
    'panas poll',
    'core memo',
    'no skip!',
    'late night',
    'good run!',
    'real cam',
    'saved!',
  ];
  const bookQuotes = [
    {
      title: 'FIELD LOG',
      text: 'Someday, we will find what we are looking for. Or maybe something much greater than that.',
    },
    {
      title: 'STILL FRAMES',
      text: 'Nothing stays precisely the same. There is still so much more to see and become.',
    },
    {
      title: 'CHAPTER 20',
      text: 'If you want something worth remembering, reach out, capture it, and keep moving.',
    },
  ];
  const starburstTitles = ['NO SKIP!', 'CORE MEMO!', 'GOOD RUN!', 'VOL. 20!'];

  // Expand choreography to exact safeSlideCount, cover first & finale last
  const rawList = THEME_CHOREOGRAPHY[themeId] ?? THEME_CHOREOGRAPHY.snapcore;
  const middlePool = rawList.slice(1, rawList.length - 1);

  interface PlannedStep {
    archetype: ArchetypeId;
    slideIndex: number;
    span: number;
  }

  const plan: PlannedStep[] = [{ archetype: 'cover-snapcore', slideIndex: 0, span: 1 }];
  let cursorSlide = 1;
  let poolIdx = 0;
  while (cursorSlide < safeSlideCount - 1) {
    const remaining = safeSlideCount - 1 - cursorSlide;
    let arch = middlePool[poolIdx % middlePool.length];
    poolIdx++;
    if (arch === 'spiral-spread' && remaining < 2) {
      arch = 'stamp-archive';
    }
    const span = arch === 'spiral-spread' ? 2 : 1;
    plan.push({ archetype: arch, slideIndex: cursorSlide, span });
    cursorSlide += span;
  }
  plan.push({ archetype: 'finale-signoff', slideIndex: safeSlideCount - 1, span: 1 });

  /**
   * HYBRID FLOW SEAMLESS PANORAMIC BACKDROPS (V4):
   * - Spans 2–3 consecutive slides with one continuous panoramic photograph so ~55% of seams have ZERO cut.
   * - Remaining chapter seams overlap ±165px (330px blend zone) with strictly decreasing monotonic zIndex (20 -> 6)
   *   so higher-zIndex left backdrop cleanly melts via silky S-curve Soft Feather, organic Brush Fade, or Diagonal Torn Paper.
   * - Demo backdrop photos follow measured real RGB luminance & hue waves so adjacent scenes NEVER jump dark <-> blinding bright!
   */
  const HARMONIZED_BG_BY_THEME: Record<ThemeId, string[]> = {
    snapcore: [
      'demo-12', 'demo-07', 'demo-01', 'demo-09', 'demo-11',
      'demo-08', 'demo-03', 'demo-05', 'demo-10', 'demo-02', 'demo-04', 'demo-06',
    ],
    street: [
      'demo-07', 'demo-01', 'demo-11', 'demo-05', 'demo-03',
      'demo-10', 'demo-02', 'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-12',
    ],
    archive: [
      'demo-03', 'demo-08', 'demo-10', 'demo-02', 'demo-04',
      'demo-06', 'demo-04', 'demo-05', 'demo-11', 'demo-09', 'demo-01', 'demo-07',
    ],
    zine: [
      'demo-05', 'demo-03', 'demo-08', 'demo-10', 'demo-02',
      'demo-04', 'demo-06', 'demo-04', 'demo-09', 'demo-11', 'demo-01', 'demo-07',
    ],
  };

  const PANORAMA_SPANS_BY_THEME: Record<ThemeId, number[]> = {
    snapcore: [2, 2, 1, 2, 2, 3, 2, 2, 2, 2],
    street: [2, 1, 2, 2, 1, 2, 2, 2, 2, 2, 2],
    archive: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    zine: [2, 1, 2, 1, 2, 2, 2, 2, 2, 2, 2],
  };

  const SEAM_BLEND_BY_THEME: Record<ThemeId, BackgroundBlendMode[]> = {
    snapcore: ['soft-feather', 'brush-fade', 'soft-feather', 'soft-feather', 'brush-fade'],
    street: ['soft-feather', 'brush-fade', 'diagonal-torn', 'soft-feather', 'brush-fade'],
    archive: ['soft-feather', 'brush-fade', 'soft-feather', 'diagonal-torn'],
    zine: ['diagonal-torn', 'brush-fade', 'soft-feather', 'diagonal-torn', 'brush-fade'],
  };

  const buildHybridSeamlessBackdrops = () => {
    const rawSpans = PANORAMA_SPANS_BY_THEME[themeId] ?? PANORAMA_SPANS_BY_THEME.snapcore;
    const chapters: Array<{ startSlide: number; span: number }> = [];
    let slideCursor = 0;
    let spanIdx = 0;
    while (slideCursor < safeSlideCount) {
      const rem = safeSlideCount - slideCursor;
      const desired = rawSpans[spanIdx % rawSpans.length];
      const span = Math.min(rem, desired);
      chapters.push({ startSlide: slideCursor, span });
      slideCursor += span;
      spanIdx++;
    }

    const bgSeq = options?.scenicPreset
      ? SCENIC_BG_PRESETS[options.scenicPreset].mediaIds
      : HARMONIZED_BG_BY_THEME[themeId] ?? HARMONIZED_BG_BY_THEME.snapcore;
    const blendCycle = SEAM_BLEND_BY_THEME[themeId] ?? SEAM_BLEND_BY_THEME.snapcore;
    const overlapHalf = 165;
    const totalW = safeSlideCount * SLIDE_WIDTH;

    chapters.forEach((chap, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === chapters.length - 1;
      const startX = isFirst ? 0 : chap.startSlide * SLIDE_WIDTH - overlapHalf;
      const endX = isLast ? totalW : (chap.startSlide + chap.span) * SLIDE_WIDTH + overlapHalf;
      const width = endX - startX;

      const blendMode: BackgroundBlendMode = isLast ? 'none' : blendCycle[idx % blendCycle.length];
      const tornEdge: BackgroundElement['tornEdge'] =
        blendMode === 'diagonal-torn' ? 'diagonal-right' : blendMode === 'torn-edge' ? 'right' : 'none';
      const featherWidth = blendMode === 'brush-fade' ? 350 : 330;
      const slideLabel =
        chap.span > 1
          ? `Panorama Slide ${chap.startSlide + 1}–${chap.startSlide + chap.span}`
          : `Backdrop Slide ${chap.startSlide + 1}`;
      const mediaId = fillBgDemo ? bgSeq[idx % bgSeq.length] : null;

      push({
        id: nextId('bg'),
        kind: 'background',
        name: slideLabel,
        x: startX,
        y: 0,
        width,
        height: baseH,
        rotation: 0,
        // Strictly monotonically decreasing so left segment's feathered/torn right edge ALWAYS sits above next segment!
        zIndex: Math.max(2, 20 - idx),
        opacity: 1,
        fillType: 'photo',
        color: '#18181b',
        paperTexture: 'none',
        slot: makeSlot(nextId('slot'), mediaId, slotTag(chap.span > 1 ? `PANO ${chap.span}S` : 'BG')),
        blendMode,
        featherWidth,
        tornEdge,
        tornSeed: 700 + idx * 53 + themeId.length * 19,
        tornPaperColor: '#f5f2eb',
        tornShadow: true,
      } as BackgroundElement);
    });
  };

  buildHybridSeamlessBackdrops();

  // Retained as a safe no-op helper for archetype blocks (backdrops are now panoramically unified above)
  const addFullBleedPhotoBg = (
    _slideIdx: number,
    _span: number,
    _seed: number,
    _tornEdge: BackgroundElement['tornEdge']
  ) => {
    void _slideIdx;
    void _span;
    void _seed;
    void _tornEdge;
  };

  for (const step of plan) {
    const s = step.slideIndex;
    const sx = s * SLIDE_WIDTH;
    const hasNext = s + step.span < safeSlideCount;
    const seed = 600 + s * 41 + themeId.length * 23;

    switch (step.archetype) {
      case 'cover-snapcore': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // Crisp Editorial / Street Cover Headline
        if (themeId === 'zine') {
          push({
            id: nextId('txt'),
            kind: 'text',
            name: 'Judul Cover Zine',
            variant: 'ransom-note',
            content: 'PHOTO DUMP',
            x: sx + 56,
            y: 64,
            width: 960,
            height: 150,
            rotation: -1.5,
            zIndex: 62,
            opacity: 1,
            fontFamily: theme.headlineFont,
            fontSize: 72,
            fontWeight: 700,
            color: '#141518',
            align: 'left',
            seed: seed + 1,
          } as TextElement);
        } else if (themeId === 'street') {
          push({
            id: nextId('txt'),
            kind: 'text',
            name: 'Judul Street Cover',
            variant: 'outlined-bubble',
            content: 'ONE DAY\nFUN LOG',
            x: sx + 64,
            y: 66,
            width: 640,
            height: 230,
            rotation: -2,
            zIndex: 62,
            opacity: 1,
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: 96,
            fontWeight: 800,
            color: '#ffffff',
            strokeColor: '#111318',
            align: 'left',
            lineHeight: 0.96,
          } as TextElement);
        } else {
          push({
            id: nextId('txt'),
            kind: 'text',
            name: 'Judul Cover Utama',
            variant: 'standard',
            content: themeId === 'archive' ? 'STILL FRAMES' : 'CORE MEMO',
            x: sx + 62,
            y: 62,
            width: 820,
            height: 130,
            rotation: 0,
            zIndex: 62,
            opacity: 1,
            fontFamily: themeId === 'archive' ? '"Instrument Serif", Georgia, serif' : '"Plus Jakarta Sans", sans-serif',
            fontSize: themeId === 'archive' ? 114 : 94,
            fontWeight: 800,
            color: '#ffffff',
            strokeColor: 'rgba(10, 12, 16, 0.55)',
            align: 'left',
          } as TextElement);
        }

        // Dark frosted iOS status pill right under title
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Status Pill Cover',
          variant: 'ios-pill',
          x: sx + 68,
          y: themeId === 'street' ? 300 : 204,
          width: 445,
          height: 78,
          rotation: 0,
          zIndex: 63,
          opacity: 1,
          title: 'RECAP VOL. 20 · 2026',
          subtitle: 'Swipe terus — 20 slide seamless',
          dateText: 'now',
          bgColor: 'rgba(18, 20, 26, 0.84)',
          textColor: '#ffffff',
          accentColor: pickAccent(0),
        } as WidgetElement);

        // Dense Overlapping Cluster on Cover:
        // 1) Left vertical 3-photo tight strip (like Ref 5 Snapcore Slide 1!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Strip Cover 3 Foto',
          variant: 'mini-grid',
          gridLayout: '1x3',
          x: sx + 52,
          y: 410,
          width: 270,
          height: 830,
          rotation: -1.2,
          zIndex: 28,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('COVER')),
            makeSlot(nextId('slot'), pickPort(), slotTag('COVER')),
            makeSlot(nextId('slot'), pickSq(), slotTag('COVER')),
          ],
          frameColor: '#ffffff',
          accentColor: pickAccent(0),
          caption: '',
          showShadow: true,
        } as PhotoFrameElement);

        // 2) Overlapping AirDrop card right across the strip (Ref 5 iconic Slide 1!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'AirDrop Cover Utama',
          variant: 'airdrop',
          x: sx + 265,
          y: 525,
          width: 465,
          height: 575,
          rotation: 2.2,
          zIndex: 36,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('HERO'))],
          frameColor: 'rgba(250, 251, 253, 0.96)',
          accentColor: '#007aff',
          caption: 'AirDrop',
          subCaption: '"Camera Roll" wants to share a photo.',
          showShadow: true,
        } as PhotoFrameElement);

        // 3) SEAM BRIDGE 1 -> 2: Metallic Digicam gracefully crossing Slide 1→2 without covering Slide 2's top-left grid
        if (hasNext) {
          push({
            id: nextId('frame'),
            kind: 'photoFrame',
            name: 'Digicam Lintas Slide 1→2',
            variant: 'digicam',
            x: sx + 625,
            y: 268,
            width: 515,
            height: 340,
            rotation: -4.5,
            zIndex: 44,
            opacity: 1,
            slots: [makeSlot(nextId('slot'), pickLand(), slotTag('DIGICAM'))],
            frameColor: '#cbd5e1',
            accentColor: '#ef4444',
            caption: 'REC',
            showShadow: true,
          } as PhotoFrameElement);
        }

        // Camera Focus Reticle + Date Stamp micro-details
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Date Stamp Cover',
          variant: 'date-stamp',
          x: sx + 740,
          y: 1215,
          width: 280,
          height: 62,
          rotation: 0,
          zIndex: 64,
          opacity: 0.92,
          color: '#ff7b29',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Focus Reticle',
          variant: 'focus-bracket',
          x: sx + 870,
          y: 74,
          width: 120,
          height: 120,
          rotation: 0,
          zIndex: 62,
          opacity: 0.78,
          color: '#ffffff',
        } as StickerElement);

        // V3/V4 EXPRESSIVE CONTOUR & CALLOUT ON COVER (Curated Indie Characters placed in zero-repeat pass below)
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Kontur Siluet Cover',
          variant: 'wavy-contour',
          x: sx + 195,
          y: 385,
          width: 590,
          height: 190,
          rotation: -2,
          zIndex: 64,
          opacity: 0.94,
          color: doodlePrimary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Callout Cover',
          variant: 'micro-callout',
          x: sx + 715,
          y: 945,
          width: 235,
          height: 145,
          rotation: -4,
          zIndex: 66,
          opacity: 1,
          title: 'fresh fresh',
          subtitle: '',
          dateText: '',
          bgColor: 'transparent',
          textColor: '#ffffff',
          accentColor: doodleSecondary,
          arrowDir: 'up-left',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spidol ?! Cover',
          variant: 'chalk-question',
          x: sx + 625,
          y: 120,
          width: 145,
          height: 145,
          rotation: 8,
          zIndex: 66,
          opacity: 0.94,
          color: doodleSecondary,
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'finder-dock-cluster': {
        addFullBleedPhotoBg(s, 1, seed, 'right');

        // Crisp macOS Finder 5-Photo Bento Gallery (Ref 5 centerpiece!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'macOS Galeri 5 Foto',
          variant: 'macos-window',
          gridLayout: 'bento-5',
          x: sx + 56,
          y: 120,
          width: 735,
          height: 590,
          rotation: -1,
          zIndex: 30,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickLand(), slotTag('GALLERY')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
          ],
          frameColor: '#f8fafc',
          accentColor: '#007aff',
          caption: 'Photos / Core Memo 2026',
          showShadow: true,
        } as PhotoFrameElement);

        // Dark iOS Notification overlapping top-left corner of Finder
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'iOS Focus Pill',
          variant: 'ios-pill',
          x: sx + 520,
          y: 44,
          width: 470,
          height: 78,
          rotation: 1,
          zIndex: 54,
          opacity: 1,
          title: IOS_PILLS[s % IOS_PILLS.length].title,
          subtitle: IOS_PILLS[s % IOS_PILLS.length].subtitle,
          dateText: 'now',
          bgColor: 'rgba(18, 20, 26, 0.88)',
          textColor: '#ffffff',
          accentColor: pickAccent(s),
        } as WidgetElement);

        // Overlapping clean framed card tucking under bottom-left of Finder
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Overlapping Finder',
          variant: 'polaroid',
          x: sx + 74,
          y: 660,
          width: 420,
          height: 490,
          rotation: -4.5,
          zIndex: 36,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SNAP'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Floating macOS Glass Dock at bottom (Ref 5 iconic signature!)
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'macOS Floating Dock',
          variant: 'macos-dock',
          x: sx + 125,
          y: 1210,
          width: 525,
          height: 82,
          rotation: 0,
          zIndex: 58,
          opacity: 1,
          title: '',
          subtitle: '',
          dateText: '',
          bgColor: 'rgba(245, 247, 250, 0.78)',
          textColor: '#18181b',
          accentColor: '#007aff',
        } as WidgetElement);

        // Seam-crossing overlapping Polaroid on right edge
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Frame Lintas Slide Finder',
          variant: 'plain-rounded',
          x: hasNext ? sx + 735 : sx + 565,
          y: 620,
          width: 460,
          height: 520,
          rotation: 3.5,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: '',
          showShadow: true,
        } as PhotoFrameElement);

        // iMessage bubble overlapping polaroid corner
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Chat Bubble',
          variant: 'imessage',
          x: sx + 430,
          y: 985,
          width: 350,
          height: 76,
          rotation: -2,
          zIndex: 55,
          opacity: 1,
          title: IMESSAGE_PRESETS[s % IMESSAGE_PRESETS.length],
          subtitle: '',
          dateText: '18:24',
          bgColor: '#007aff',
          textColor: '#ffffff',
          accentColor: '#60a5fa',
        } as WidgetElement);

        // V3/V4 ORNAMENTS: Sketchy Mini Crown + Chalk Spiral + Wind Puffs
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Mahkota Tinta Tipis',
          variant: 'mini-crown',
          x: sx + 220,
          y: 590,
          width: 115,
          height: 115,
          rotation: -10,
          zIndex: 64,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Coretan Spiral @',
          variant: 'chalk-spiral',
          x: sx + 495,
          y: 745,
          width: 135,
          height: 135,
          rotation: -8,
          zIndex: 63,
          opacity: 0.92,
          color: doodleSecondary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Aksen Burst Finder',
          variant: 'wind-puffs',
          x: sx + 850,
          y: 465,
          width: 140,
          height: 120,
          rotation: 12,
          zIndex: 64,
          opacity: 0.9,
          color: '#ffffff',
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'digicam-street-rip': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // Crisp white street label top-left (like "Outside:" / "Panas Poll" in Ref 2!)
        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Label Street',
          variant: 'highlighter',
          content: s % 2 === 0 ? 'OUTSIDE · DAYLIGHT' : 'PANAS POLL · 15:40',
          x: sx + 64,
          y: 66,
          width: 440,
          height: 62,
          rotation: -1.5,
          zIndex: 60,
          opacity: 1,
          fontFamily: theme.monoFont,
          fontSize: 24,
          fontWeight: 700,
          color: '#ffffff',
          bgColor: 'rgba(18, 20, 26, 0.88)',
          align: 'left',
        } as TextElement);

        // Dense overlapping trio:
        // 1) 2x2 Tight Crisp Mini-Grid top-left
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Grid 2×2 Street',
          variant: 'mini-grid',
          gridLayout: '2x2',
          x: sx + 54,
          y: 155,
          width: 560,
          height: 560,
          rotation: -2.2,
          zIndex: 28,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
            makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          ],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: 'CAMERA ROLL',
          tapeStyle: 'top-corners',
          tapeColor: pickTape(s),
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // 2) Overlapping Polaroid tucking over right edge of 2x2 Grid
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Street Kanan',
          variant: 'polaroid',
          x: sx + 560,
          y: 96,
          width: 435,
          height: 515,
          rotation: 4.5,
          zIndex: 34,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STREET'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s + 1),
          showShadow: true,
        } as PhotoFrameElement);

        // 3) Metallic Pocket Digicam overlapping lower half & crossing into next slide!
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Digicam Lintas Slide',
          variant: 'digicam',
          x: hasNext ? sx + 555 : sx + 410,
          y: 720,
          width: 635,
          height: 410,
          rotation: -3.5,
          zIndex: 44,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('DIGICAM'))],
          frameColor: '#cbd5e1',
          accentColor: '#ef4444',
          caption: 'REC',
          showShadow: true,
        } as PhotoFrameElement);

        // 4) Torn-photo overlapping bottom-left corner under Digicam
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Torn Photo Bawah Kiri',
          variant: 'torn-photo',
          x: sx + 52,
          y: 760,
          width: 465,
          height: 470,
          rotation: 2.8,
          zIndex: 32,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('TORN'))],
          frameColor: '#f5f2eb',
          accentColor: pickAccent(s + 2),
          caption: '',
          tornSeed: seed + 17,
          showShadow: true,
        } as PhotoFrameElement);

        // V3/V6 Sleek Editorial Starburst Badge nested in the open right pocket (never covers faces in CAMERA ROLL!)
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Badge Starburst Street',
          variant: 'starburst-badge',
          x: sx + 742,
          y: 572,
          width: 245,
          height: 138,
          rotation: -5,
          zIndex: 61,
          opacity: 1,
          title: starburstTitles[s % starburstTitles.length],
          subtitle: 'RAW DUMP',
          dateText: '',
          bgColor: '#fde047',
          textColor: '#dc2626',
          accentColor: '#141518',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Outline Blob Kapur',
          variant: 'organic-blob-outline',
          x: sx + 125,
          y: 1125,
          width: 195,
          height: 195,
          rotation: -8,
          zIndex: 63,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Micro Callout Street',
          variant: 'micro-callout',
          x: sx + 530,
          y: 618,
          width: 215,
          height: 118,
          rotation: 3,
          zIndex: 64,
          opacity: 1,
          title: calloutPhrases[s % calloutPhrases.length],
          subtitle: '',
          dateText: '',
          bgColor: 'transparent',
          textColor: '#ffffff',
          accentColor: doodlePrimary,
          arrowDir: 'down-right',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Kontur Street',
          variant: 'wavy-contour',
          x: sx + 515,
          y: 1110,
          width: 530,
          height: 165,
          rotation: 2,
          zIndex: 65,
          opacity: 0.92,
          color: doodlePrimary,
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'spiral-spread': {
        // 2-SLIDE SIGNATURE SPREAD: Continuous 2-slide photo wall + Open Archival Sketchbook straddling seam!
        addFullBleedPhotoBg(s, 2, seed, 'right');
        const seamX = (s + 1) * SLIDE_WIDTH;

        // Open Spiral Sketchbook (matte charcoal for Snapcore/Street, archival ivory for Archive/Zine)
        const darkBook = themeId === 'snapcore' || themeId === 'street';
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Buku Spiral Lintas Slide',
          variant: 'spiral-notebook',
          x: seamX - 555,
          y: 345,
          width: 1110,
          height: 685,
          rotation: -1,
          zIndex: 34,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickPort(), slotTag('BOOK')),
            makeSlot(nextId('slot'), pickSq(), slotTag('BOOK')),
            makeSlot(nextId('slot'), pickSq(), slotTag('BOOK')),
            makeSlot(nextId('slot'), pickPort(), slotTag('BOOK')),
          ],
          frameColor: darkBook ? '#1c1e24' : '#f6f2e9',
          accentColor: pickAccent(s),
          caption: 'STILL FRAMES · ARCHIVE 2026',
          subCaption: 'CHAPTER 04 · FIELD LOG',
          captionFont: theme.monoFont,
          showShadow: true,
        } as PhotoFrameElement);

        // Left slide overlapping torn photo top-left (tucks behind book corner)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Torn Photo Spread Kiri',
          variant: 'torn-photo',
          x: sx + 54,
          y: 56,
          width: 470,
          height: 390,
          rotation: -3.5,
          zIndex: 28,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SPREAD'))],
          frameColor: '#f5f2eb',
          accentColor: pickAccent(s),
          caption: '',
          tornSeed: seed + 31,
          showShadow: true,
        } as PhotoFrameElement);

        // Left slide bottom overlapping stamp + camera HUD
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Prangko Spread Kiri',
          variant: 'postage-stamp',
          x: sx + 64,
          y: 925,
          width: 345,
          height: 375,
          rotation: 4.5,
          zIndex: 40,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('STAMP'))],
          frameColor: '#f8f6f0',
          accentColor: '#27272a',
          caption: 'ARCHIVE',
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Right slide Spotify Dark Glass Card overlapping top of notebook
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Spotify Soundtrack',
          variant: 'spotify',
          x: seamX + 60,
          y: 92,
          width: 500,
          height: 146,
          rotation: 1,
          zIndex: 48,
          opacity: 1,
          title: SPOTIFY_PRESETS[s % SPOTIFY_PRESETS.length].title,
          subtitle: SPOTIFY_PRESETS[s % SPOTIFY_PRESETS.length].subtitle,
          dateText: '02:14 / 03:42',
          bgColor: 'rgba(18, 20, 26, 0.9)',
          textColor: '#ffffff',
          accentColor: '#22c55e',
        } as WidgetElement);

        // Right slide overlapping Polaroids (tight dense cluster!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Spread Kanan',
          variant: 'polaroid',
          x: seamX + 580,
          y: 135,
          width: 445,
          height: 520,
          rotation: 4,
          zIndex: 38,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SPREAD'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Frame Lintas Spread→Next',
          variant: 'plain-rounded',
          x: seamX + 665,
          y: 745,
          width: 475,
          height: 515,
          rotation: -3.5,
          zIndex: 44,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 2),
          caption: '',
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // V3 Brass Gold Clip, Curved Arched Text, Dotted Star Trail & Torn Book Quote Scrap!
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Klip Kuningan Brass',
          variant: 'brass-clip',
          x: sx + 215,
          y: 12,
          width: 155,
          height: 145,
          rotation: -3,
          zIndex: 64,
          opacity: 1,
          color: '#d4af37',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Teks Lengkung Spread',
          variant: 'curved-arch',
          content: 'UNTIL WE MEET AGAIN · STILL FRAMES',
          x: sx + 515,
          y: 110,
          width: 680,
          height: 200,
          rotation: -2,
          zIndex: 62,
          opacity: 1,
          fontFamily: '"Shantell Sans", cursive',
          fontSize: 31,
          fontWeight: 700,
          color: '#fde047',
          align: 'center',
          curveStrength: 74,
          ornamentTier: 'rich',
        } as TextElement);

        const bq = bookQuotes[s % bookQuotes.length];
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Sobekan Kutipan Buku',
          variant: 'book-quote',
          x: sx + 425,
          y: 1030,
          width: 465,
          height: 280,
          rotation: -3.5,
          zIndex: 54,
          opacity: 1,
          title: bq.title,
          subtitle: bq.text,
          dateText: 'p. 20',
          bgColor: '#f2ece0',
          textColor: '#1f1d1a',
          accentColor: '#141518',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Jejak Bintang Spread',
          variant: 'dotted-star-trail',
          x: seamX + 125,
          y: 1055,
          width: 495,
          height: 155,
          rotation: -4,
          zIndex: 63,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);
        break;
      }

      case 'photobooth-receipt': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // Matte Black Photoism 4-Cut Strip (Ref 2 signature!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Photoism 4-Cut Strip',
          variant: 'photobooth',
          gridLayout: '1x4',
          x: sx + 58,
          y: 76,
          width: 335,
          height: 1190,
          rotation: -2.8,
          zIndex: 34,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickPort(), slotTag('BOOTH')),
            makeSlot(nextId('slot'), pickSq(), slotTag('BOOTH')),
            makeSlot(nextId('slot'), pickPort(), slotTag('BOOTH')),
            makeSlot(nextId('slot'), pickSq(), slotTag('BOOTH')),
          ],
          frameColor: '#141518',
          accentColor: '#e4e4e7',
          caption: 'photoism · 26',
          showShadow: true,
        } as PhotoFrameElement);

        // Thermal Receipt w/ 3D Black Binder Clip overlapping top-right (Ref 3!)
        const rec = RECEIPT_PRESETS[s % RECEIPT_PRESETS.length];
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Struk + Binder Clip',
          variant: 'receipt',
          x: sx + 455,
          y: 72,
          width: 440,
          height: 625,
          rotation: 3.2,
          zIndex: 38,
          opacity: 1,
          title: rec.title,
          subtitle: rec.subtitle,
          dateText: 'DEC 2026 · #0020',
          bgColor: '#faf8f2',
          textColor: '#18181b',
          accentColor: pickAccent(s),
          items: rec.items,
          showBinderClip: true,
          seed: seed + 18,
        } as WidgetElement);

        // Overlapping Polaroid tucking right over receipt bottom & crossing seam!
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Seam Receipt',
          variant: 'polaroid',
          x: hasNext ? sx + 645 : sx + 520,
          y: 725,
          width: 490,
          height: 545,
          rotation: -4,
          zIndex: 44,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);

        // Overlapping postage stamp bridging photobooth & polaroid
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Prangko Overlap',
          variant: 'postage-stamp',
          x: sx + 355,
          y: 830,
          width: 315,
          height: 360,
          rotation: 5.5,
          zIndex: 40,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('STAMP'))],
          frameColor: '#f8f6f0',
          accentColor: '#18181b',
          caption: '35MM',
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Crisp barcode tag + V3 Expressive Chalk ?! + Wavy Silhouette Contour + Micro-Callout
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Barcode Tag',
          variant: 'barcode-tag',
          x: sx + 815,
          y: 595,
          width: 210,
          height: 82,
          rotation: -6,
          zIndex: 55,
          opacity: 0.96,
          color: '#18181b',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spidol ?! Booth',
          variant: 'chalk-question',
          x: sx + 875,
          y: 78,
          width: 155,
          height: 155,
          rotation: 10,
          zIndex: 64,
          opacity: 0.95,
          color: doodlePrimary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Kontur Booth',
          variant: 'wavy-contour',
          x: sx + 225,
          y: 660,
          width: 560,
          height: 175,
          rotation: -3,
          zIndex: 63,
          opacity: 0.94,
          color: doodleSecondary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Callout Booth',
          variant: 'micro-callout',
          x: sx + 375,
          y: 1155,
          width: 245,
          height: 140,
          rotation: -2,
          zIndex: 65,
          opacity: 1,
          title: calloutPhrases[(s + 2) % calloutPhrases.length],
          subtitle: '',
          dateText: '',
          bgColor: 'transparent',
          textColor: '#ffffff',
          accentColor: '#ffffff',
          arrowDir: 'up-left',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spiral Booth Extra',
          variant: 'chalk-spiral',
          x: sx + 890,
          y: 350,
          width: 135,
          height: 135,
          rotation: 6,
          zIndex: 64,
          opacity: 0.92,
          color: '#ffffff',
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'filmstrip-bridge': {
        addFullBleedPhotoBg(s, 1, seed, 'right');

        // Overlapping upper photo cluster
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Film Kiri',
          variant: 'polaroid',
          x: sx + 58,
          y: 74,
          width: 475,
          height: 555,
          rotation: -3.2,
          zIndex: 28,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FILM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Torn Photo Film Kanan',
          variant: 'torn-photo',
          x: sx + 505,
          y: 112,
          width: 505,
          height: 465,
          rotation: 3.5,
          zIndex: 32,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('FILM'))],
          frameColor: '#f5f2eb',
          accentColor: pickAccent(s + 1),
          caption: '',
          tornSeed: seed + 44,
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // SIGNATURE SEAM BRIDGE: 4-Frame 35mm Kodak Filmstrip straddling slide seam cleanly without covering next slide's left strip!
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: '35mm Filmstrip Lintas Slide',
          variant: 'filmstrip',
          gridLayout: 'horizontal-4',
          x: hasNext ? sx + 88 : sx + 48,
          y: 645,
          width: hasNext ? 1055 : 985,
          height: 330,
          rotation: -2,
          zIndex: 44,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
            makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
            makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
            makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          ],
          frameColor: '#141518',
          accentColor: '#f59e0b',
          caption: 'KODAK 400 · FILM ROLL',
          showShadow: true,
        } as PhotoFrameElement);

        // Camera HUD pill + editorial caption bottom
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Camera HUD Pill',
          variant: 'camera-hud',
          x: sx + 64,
          y: 1095,
          width: 470,
          height: 82,
          rotation: 0,
          zIndex: 55,
          opacity: 1,
          title: 'RAW 35MM',
          subtitle: '',
          dateText: '',
          bgColor: 'rgba(15, 16, 20, 0.84)',
          textColor: '#ffffff',
          accentColor: '#f59e0b',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Date Stamp Film',
          variant: 'date-stamp',
          x: sx + 690,
          y: 1110,
          width: 280,
          height: 60,
          rotation: 0,
          zIndex: 62,
          opacity: 0.9,
          color: '#ff7b29',
        } as StickerElement);

        // V3/V4 ORNAMENTS: Radial Chalk Sunbeam Rays + Chalk Star + Dotted Trail!
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Berkas Sinar Kapur',
          variant: 'chalk-rays',
          x: sx + 22,
          y: 4,
          width: 555,
          height: 265,
          rotation: -3,
          zIndex: 25,
          opacity: 0.85,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Bintang Kapur Film',
          variant: 'star-doodle',
          x: sx + 455,
          y: 515,
          width: 135,
          height: 135,
          rotation: 14,
          zIndex: 63,
          opacity: 0.94,
          color: doodleSecondary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Jejak Bintang Film',
          variant: 'dotted-star-trail',
          x: sx + 535,
          y: 1165,
          width: 470,
          height: 140,
          rotation: 4,
          zIndex: 63,
          opacity: 0.92,
          color: '#ffffff',
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'airdrop-overlap': {
        addFullBleedPhotoBg(s, 1, seed, 'right');

        // Crisp Apple AirDrop popup left
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'AirDrop Utama',
          variant: 'airdrop',
          x: sx + 56,
          y: 92,
          width: 490,
          height: 605,
          rotation: -2,
          zIndex: 34,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('AIRDROP'))],
          frameColor: 'rgba(250, 251, 253, 0.96)',
          accentColor: '#007aff',
          caption: 'AirDrop',
          subCaption: '"iPhone" would like to share a photo.',
          showShadow: true,
        } as PhotoFrameElement);

        // Overlapping 2x2 Tight Crisp Grid bottom-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Grid 2×2 Overlap',
          variant: 'mini-grid',
          gridLayout: '2x2',
          x: sx + 455,
          y: 660,
          width: 565,
          height: 565,
          rotation: 2.5,
          zIndex: 36,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
          ],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: 'NO FILTER',
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Seam-crossing Polaroid top-right (overlapping AirDrop edge & next slide!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Seam AirDrop',
          variant: 'polaroid',
          x: hasNext ? sx + 685 : sx + 585,
          y: 112,
          width: 455,
          height: 525,
          rotation: 4.5,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-corners',
          tapeColor: pickTape(s + 1),
          showShadow: true,
        } as PhotoFrameElement);

        // Sharp Scissor-Cut Polygon Editorial Cutout (Ref 4!) + Wavy Contour + Peeking Critter!
        push({
          id: nextId('cut'),
          kind: 'cutout',
          name: 'Guntingan Polygon Editorial',
          x: sx + 66,
          y: 780,
          width: 400,
          height: 430,
          rotation: -4,
          zIndex: 44,
          opacity: 1,
          mediaId: pickSq(),
          outlineStyle: 'solid-white',
          outlineColor: '#ffffff',
          outlineWidth: 11,
          shapeMask: 'scissor-poly',
          shadow: true,
          seed: seed + 16,
          filter: 'none',
        } as CutoutElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Chat iMessage',
          variant: 'imessage',
          x: sx + 115,
          y: 715,
          width: 360,
          height: 74,
          rotation: -1.5,
          zIndex: 55,
          opacity: 1,
          title: IMESSAGE_PRESETS[(s + 1) % IMESSAGE_PRESETS.length],
          subtitle: '',
          dateText: '19:05',
          bgColor: '#007aff',
          textColor: '#ffffff',
          accentColor: '#93c5fd',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Thought Bubble',
          variant: 'thought-bubble',
          x: sx + 530,
          y: 525,
          width: 140,
          height: 120,
          rotation: -6,
          zIndex: 56,
          opacity: 0.95,
          color: '#ffffff',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Kontur AirDrop',
          variant: 'wavy-contour',
          x: sx + 435,
          y: 585,
          width: 590,
          height: 175,
          rotation: 3,
          zIndex: 63,
          opacity: 0.94,
          color: doodlePrimary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spiral AirDrop',
          variant: 'chalk-spiral',
          x: sx + 535,
          y: 165,
          width: 130,
          height: 130,
          rotation: -12,
          zIndex: 64,
          opacity: 0.92,
          color: doodleSecondary,
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'strip-bento-stack': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // Crisp 1x4 Vertical Photo Strip left (Ref 4/5 clean high-density!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Strip Vertikal 4 Foto',
          variant: 'mini-grid',
          gridLayout: '1x4',
          x: sx + 52,
          y: 66,
          width: 300,
          height: 1210,
          rotation: 0,
          zIndex: 28,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
            makeSlot(nextId('slot'), pickPort(), slotTag('STRIP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
            makeSlot(nextId('slot'), pickPort(), slotTag('STRIP')),
          ],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: 'FRAMES 01–04',
          showShadow: true,
        } as PhotoFrameElement);

        // Overlapping Hero Polaroid top-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Fokus Strip',
          variant: 'polaroid',
          x: sx + 395,
          y: 86,
          width: 535,
          height: 615,
          rotation: 2.5,
          zIndex: 34,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('HERO'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);

        // Retro 90s Beige CRT Monitor overlapping right-bottom & crossing seam (Ref 5!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Retro CRT Monitor',
          variant: 'crt-monitor',
          x: hasNext ? sx + 535 : sx + 445,
          y: 725,
          width: 555,
          height: 555,
          rotation: -2.2,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('CRT'))],
          frameColor: '#d6cfc0',
          accentColor: '#34d399',
          caption: 'CRT-98 · ARCHIVE',
          showShadow: true,
        } as PhotoFrameElement);

        // Brass Gold Clip gripping Hero Polaroid (Ref 4!) + Mini Crown + Micro-Callout + Organic Blob!
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Klip Brass Polaroid',
          variant: 'brass-clip',
          x: sx + 590,
          y: 26,
          width: 150,
          height: 140,
          rotation: 3,
          zIndex: 62,
          opacity: 1,
          color: '#d4af37',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Mahkota Tinta Strip',
          variant: 'mini-crown',
          x: sx + 375,
          y: 22,
          width: 115,
          height: 115,
          rotation: -14,
          zIndex: 64,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Callout CRT',
          variant: 'micro-callout',
          x: sx + 345,
          y: 715,
          width: 245,
          height: 145,
          rotation: -3,
          zIndex: 64,
          opacity: 1,
          title: 'retro cam!',
          subtitle: '',
          dateText: '',
          bgColor: 'transparent',
          textColor: '#ffffff',
          accentColor: doodlePrimary,
          arrowDir: 'down-right',
          ornamentTier: 'rich',
        } as WidgetElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Outline Blob Strip',
          variant: 'organic-blob-outline',
          x: sx + 355,
          y: 1085,
          width: 180,
          height: 180,
          rotation: 8,
          zIndex: 63,
          opacity: 0.92,
          color: doodleSecondary,
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'phone-camera-hud': {
        addFullBleedPhotoBg(s, 1, seed, 'right');

        // Dark-Mode Smartphone Camera Roll (4 crisp photos!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'HP Camera Roll 4 Foto',
          variant: 'phone-mockup',
          gridLayout: '2x2',
          x: sx + 64,
          y: 92,
          width: 485,
          height: 875,
          rotation: -2.5,
          zIndex: 34,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickPort(), slotTag('ROLL')),
            makeSlot(nextId('slot'), pickPort(), slotTag('ROLL')),
            makeSlot(nextId('slot'), pickPort(), slotTag('ROLL')),
            makeSlot(nextId('slot'), pickPort(), slotTag('ROLL')),
          ],
          frameColor: '#18181b',
          accentColor: '#38bdf8',
          caption: 'Camera Roll',
          showShadow: true,
        } as PhotoFrameElement);

        // Overlapping Polaroid top-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Phone Kanan',
          variant: 'polaroid',
          x: sx + 545,
          y: 82,
          width: 455,
          height: 530,
          rotation: 3.5,
          zIndex: 30,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SNAP'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Overlapping Seam Polaroid bottom-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Frame Seam Phone',
          variant: 'plain-rounded',
          x: hasNext ? sx + 660 : sx + 555,
          y: 675,
          width: 485,
          height: 535,
          rotation: -3.5,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: '',
          showShadow: true,
        } as PhotoFrameElement);

        // Spotify Dark Glass Card overlapping bottom of phone
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Spotify Pill',
          variant: 'spotify',
          x: sx + 74,
          y: 1045,
          width: 505,
          height: 146,
          rotation: 1,
          zIndex: 52,
          opacity: 1,
          title: SPOTIFY_PRESETS[(s + 2) % SPOTIFY_PRESETS.length].title,
          subtitle: SPOTIFY_PRESETS[(s + 2) % SPOTIFY_PRESETS.length].subtitle,
          dateText: '01:52 / 03:28',
          bgColor: 'rgba(18, 20, 26, 0.92)',
          textColor: '#ffffff',
          accentColor: '#22c55e',
        } as WidgetElement);

        // Camera HUD + V3 Floating Abstract Critter, Wind Puffs & Chalk ?!
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Focus Reticle Phone',
          variant: 'focus-bracket',
          x: sx + 520,
          y: 600,
          width: 115,
          height: 115,
          rotation: 0,
          zIndex: 54,
          opacity: 0.85,
          color: '#ffffff',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Angin Phone',
          variant: 'wind-puffs',
          x: sx + 880,
          y: 545,
          width: 145,
          height: 130,
          rotation: -8,
          zIndex: 64,
          opacity: 0.92,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spidol ?! Phone',
          variant: 'chalk-question',
          x: sx + 555,
          y: 1140,
          width: 150,
          height: 150,
          rotation: 6,
          zIndex: 64,
          opacity: 0.94,
          color: doodleSecondary,
          ornamentTier: 'rich',
        } as StickerElement);
        break;
      }

      case 'stamp-archive': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // 3 Overlapping Monochrome Archival Postage Stamps across upper half!
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Prangko Archive 1',
          variant: 'postage-stamp',
          x: sx + 52,
          y: 74,
          width: 355,
          height: 410,
          rotation: -3.5,
          zIndex: 28,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
          frameColor: '#f8f6f0',
          accentColor: '#18181b',
          caption: 'AIR MAIL · 01',
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Prangko Archive 2',
          variant: 'postage-stamp',
          x: sx + 380,
          y: 54,
          width: 355,
          height: 410,
          rotation: 2.5,
          zIndex: 32,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('STAMP'))],
          frameColor: '#f8f6f0',
          accentColor: '#18181b',
          caption: 'ARCHIVE · 02',
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Prangko Seam 3',
          variant: 'postage-stamp',
          x: hasNext ? sx + 795 : sx + 685,
          y: 92,
          width: 360,
          height: 415,
          rotation: -2.5,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
          frameColor: '#f8f6f0',
          accentColor: '#18181b',
          caption: 'EXPRESS · 03',
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Archival Postcard overlapping bottom of stamps
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Postcard Archive',
          variant: 'postcard',
          x: sx + 64,
          y: 520,
          width: 665,
          height: 420,
          rotation: 1.5,
          zIndex: 36,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('POSTCARD'))],
          frameColor: '#f5f1e8',
          accentColor: '#18181b',
          caption: 'FIELD ARCHIVE',
          subCaption: 'rangkuman singkat perjalanan & momen acak minggu ini.',
          captionFont: theme.bodyFont,
          showShadow: true,
        } as PhotoFrameElement);

        // Boarding Pass Ticket Stub (fixed spacing!)
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Tiket Archive',
          variant: 'ticket-stub',
          x: sx + 64,
          y: 1005,
          width: 550,
          height: 225,
          rotation: -2,
          zIndex: 46,
          opacity: 1,
          title: 'BOARDING PASS · ARCHIVE',
          subtitle: 'JKT → GOOD RUN ONLY',
          dateText: 'SEAT 20A · 2026',
          bgColor: '#f4f0e6',
          textColor: '#18181b',
          accentColor: pickAccent(s),
        } as WidgetElement);

        // Overlapping torn photo bottom-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Torn Photo Archive',
          variant: 'torn-photo',
          x: sx + 640,
          y: 805,
          width: 405,
          height: 445,
          rotation: 4,
          zIndex: 40,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('EXTRA'))],
          frameColor: '#ffffff',
          accentColor: '#18181b',
          caption: '',
          tornSeed: seed + 61,
          showShadow: true,
          minDensity: 'maximalist',
        } as PhotoFrameElement);

        // V3 ORNAMENTS ON STAMP ARCHIVE: Hollow Chalk Block Letters (Ref 7!), Dotted Star Trail & Brass Clip!
        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Huruf Kapur Hollow',
          variant: 'hollow-chalk',
          content: 'GET BUSY LIVING',
          x: sx + 380,
          y: 445,
          width: 650,
          height: 92,
          rotation: -1.5,
          zIndex: 62,
          opacity: 0.95,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: 64,
          fontWeight: 800,
          color: '#ffffff',
          align: 'right',
          ornamentTier: 'rich',
        } as TextElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Jejak Bintang Archive',
          variant: 'dotted-star-trail',
          x: sx + 605,
          y: 940,
          width: 440,
          height: 135,
          rotation: -8,
          zIndex: 63,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Klip Brass Postcard',
          variant: 'brass-clip',
          x: sx + 740,
          y: 525,
          width: 145,
          height: 135,
          rotation: 12,
          zIndex: 64,
          opacity: 1,
          color: '#d4af37',
          ornamentTier: 'rich',
        } as StickerElement);
        break;
      }

      case 'window-transit': {
        addFullBleedPhotoBg(s, 1, seed, 'diagonal-right');

        // Airplane Window left
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Jendela Pesawat',
          variant: 'airplane-window',
          x: sx + 56,
          y: 96,
          width: 420,
          height: 575,
          rotation: -1.8,
          zIndex: 30,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('WINDOW'))],
          frameColor: '#e2e8f0',
          accentColor: '#64748b',
          caption: 'WINDOW SEAT',
          showShadow: true,
        } as PhotoFrameElement);

        // 3-Cut Matte Black Photobooth overlapping center-right
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Strip 3-Cut Transit',
          variant: 'photobooth',
          gridLayout: '1x3',
          x: sx + 520,
          y: 78,
          width: 330,
          height: 960,
          rotation: 3.2,
          zIndex: 34,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('TRANSIT')),
            makeSlot(nextId('slot'), pickSq(), slotTag('TRANSIT')),
            makeSlot(nextId('slot'), pickSq(), slotTag('TRANSIT')),
          ],
          frameColor: '#141518',
          accentColor: '#e4e4e7',
          caption: 'TRANSIT · 2026',
          showShadow: true,
        } as PhotoFrameElement);

        // Clean single-line editorial Ransom Note (fixed wrapping!)
        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Tag Transit',
          variant: 'ransom-note',
          content: 'ESCAPE',
          x: sx + 64,
          y: 705,
          width: 430,
          height: 105,
          rotation: -3,
          zIndex: 58,
          opacity: 1,
          fontFamily: theme.headlineFont,
          fontSize: 56,
          fontWeight: 700,
          color: '#141518',
          align: 'left',
          seed: seed + 72,
        } as TextElement);

        // Overlapping Polaroid bottom-left
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Transit Bawah',
          variant: 'polaroid',
          x: sx + 74,
          y: 825,
          width: 410,
          height: 465,
          rotation: 3.5,
          zIndex: 36,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickLand(), slotTag('TRIP'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: 'OUT OF OFFICE',
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Seam-crossing Sharp Scissor-Cut Polygon Photo Cutout (Ref 4!) + Chalk Rays + Peeking Critter + Callout!
        if (hasNext) {
          push({
            id: nextId('cut'),
            kind: 'cutout',
            name: 'Guntingan Polygon Seam',
            x: sx + 835,
            y: 745,
            width: 400,
            height: 430,
            rotation: 6,
            zIndex: 48,
            opacity: 1,
            mediaId: pickPort(),
            outlineStyle: 'solid-white',
            outlineColor: '#ffffff',
            outlineWidth: 11,
            shapeMask: 'scissor-poly',
            shadow: true,
            seed: seed + 9,
            filter: 'none',
          } as CutoutElement);
        }

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Berkas Sinar Transit',
          variant: 'chalk-rays',
          x: sx + 32,
          y: 12,
          width: 475,
          height: 230,
          rotation: -4,
          zIndex: 25,
          opacity: 0.82,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Callout Transit',
          variant: 'micro-callout',
          x: sx + 485,
          y: 1095,
          width: 245,
          height: 145,
          rotation: 3,
          zIndex: 64,
          opacity: 1,
          title: 'out of office',
          subtitle: '',
          dateText: '',
          bgColor: 'transparent',
          textColor: '#ffffff',
          accentColor: doodleSecondary,
          arrowDir: 'up-right',
          ornamentTier: 'rich',
        } as WidgetElement);
        break;
      }

      case 'zine-maximal-wall': {
        addFullBleedPhotoBg(s, 1, seed, 'right');

        // Matte Charcoal & Cream Checker Strip edge detail
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Pita Kotak Editorial',
          variant: 'checker-strip',
          x: sx + 32,
          y: 0,
          width: 48,
          height: baseH,
          rotation: 0,
          zIndex: 24,
          opacity: 0.9,
          color: '#141518',
          secondaryColor: '#f5f2eb',
        } as StickerElement);

        // Editorial Ransom-Note Title top
        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Judul Zine',
          variant: 'ransom-note',
          content: 'CORE DUMP',
          x: sx + 108,
          y: 58,
          width: 780,
          height: 120,
          rotation: -1.5,
          zIndex: 60,
          opacity: 1,
          fontFamily: theme.headlineFont,
          fontSize: 60,
          fontWeight: 700,
          color: '#141518',
          align: 'left',
          seed: seed + 93,
        } as TextElement);

        // 3-Frame Filmstrip overlapping upper band
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Filmstrip 3 Frame',
          variant: 'filmstrip',
          gridLayout: 'horizontal-3',
          x: sx + 96,
          y: 205,
          width: 925,
          height: 325,
          rotation: 1.2,
          zIndex: 30,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('ZINE')),
            makeSlot(nextId('slot'), pickSq(), slotTag('ZINE')),
            makeSlot(nextId('slot'), pickSq(), slotTag('ZINE')),
          ],
          frameColor: '#141518',
          accentColor: '#f59e0b',
          caption: 'CINESTILL 800T',
          showShadow: true,
          minDensity: 'balanced',
        } as PhotoFrameElement);

        // Tight overlapping lower cluster: Torn Photo + Seam Polaroid + Cutout
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Torn Photo Zine',
          variant: 'torn-photo',
          x: sx + 104,
          y: 575,
          width: 475,
          height: 515,
          rotation: -3.5,
          zIndex: 34,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ZINE'))],
          frameColor: '#f5f2eb',
          accentColor: pickAccent(s),
          caption: '',
          tornSeed: seed + 95,
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Seam Zine',
          variant: 'polaroid',
          x: hasNext ? sx + 635 : sx + 565,
          y: 615,
          width: 475,
          height: 560,
          rotation: 4,
          zIndex: 42,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: 'RAW ARCHIVE',
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);

        // Minimal editorial memo overlapping bottom-left
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Archive Memo',
          variant: 'sticky-note',
          x: sx + 125,
          y: 1030,
          width: 390,
          height: 245,
          rotation: 2.2,
          zIndex: 52,
          opacity: 1,
          title: 'LOG #020',
          subtitle: 'kumpulan frame random paling solid minggu ini.',
          dateText: '— 2026',
          bgColor: '#f5f2eb',
          textColor: '#18181b',
          accentColor: pickAccent(s),
        } as WidgetElement);

        // Sketchy Chalk Stars + V3 Wavy Chalk Contour, Floating Abstract Critter & Chalk ?!
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Bintang Kapur Zine',
          variant: 'star-doodle',
          x: sx + 905,
          y: 52,
          width: 135,
          height: 135,
          rotation: 10,
          zIndex: 62,
          opacity: 0.94,
          color: doodleSecondary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Garis Kontur Zine',
          variant: 'wavy-contour',
          x: sx + 165,
          y: 505,
          width: 650,
          height: 185,
          rotation: -2,
          zIndex: 63,
          opacity: 0.94,
          color: doodlePrimary,
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Spidol ?! Zine',
          variant: 'chalk-question',
          x: sx + 485,
          y: 525,
          width: 145,
          height: 145,
          rotation: -10,
          zIndex: 65,
          opacity: 0.94,
          color: '#ffffff',
          ornamentTier: 'maximalist',
        } as StickerElement);
        break;
      }

      case 'finale-signoff': {
        addFullBleedPhotoBg(s, 1, seed, 'none');

        // Bold Unisex Closing Headline
        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Judul Penutup',
          variant: themeId === 'zine' ? 'ransom-note' : 'standard',
          content: themeId === 'zine' ? 'END OF ROLL' : 'END OF ROLL',
          x: sx + 85,
          y: 76,
          width: 910,
          height: 145,
          rotation: 0,
          zIndex: 62,
          opacity: 1,
          fontFamily: themeId === 'archive' ? '"Instrument Serif", Georgia, serif' : '"Plus Jakarta Sans", sans-serif',
          fontSize: themeId === 'zine' ? 68 : 96,
          fontWeight: 800,
          color: themeId === 'zine' ? '#141518' : '#ffffff',
          strokeColor: 'rgba(10, 12, 16, 0.5)',
          align: 'center',
          seed: seed + 101,
        } as TextElement);

        // Balanced Finale Polaroid Trio Fan (corner-kiss <7%, every subject fully visible!)
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Finale 1',
          variant: 'polaroid',
          x: sx + 32,
          y: 315,
          width: 350,
          height: 425,
          rotation: -6,
          zIndex: 30,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FINALE'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(0),
          caption: 'PART 01',
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(0),
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Finale 2',
          variant: 'polaroid',
          x: sx + 365,
          y: 265,
          width: 355,
          height: 435,
          rotation: 0.8,
          zIndex: 36,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickSq(), slotTag('FINALE'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(1),
          caption: 'CORE MEMO',
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(1),
          showShadow: true,
        } as PhotoFrameElement);

        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: 'Polaroid Finale 3',
          variant: 'polaroid',
          x: sx + 698,
          y: 320,
          width: 350,
          height: 425,
          rotation: 6.5,
          zIndex: 32,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FINALE'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(2),
          caption: 'NEXT DUMP →',
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(2),
          showShadow: true,
        } as PhotoFrameElement);

        // Clean Boarding Pass Finale Card (fixed spacing, zero overlap!)
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Tiket Penutup',
          variant: 'ticket-stub',
          x: sx + 165,
          y: 865,
          width: 750,
          height: 235,
          rotation: -1,
          zIndex: 48,
          opacity: 1,
          title: 'RECAP COMPLETE · VOL. 20',
          subtitle: 'SAVE POST · SEE YOU NEXT DUMP',
          dateText: `SLIDE ${safeSlideCount}/${safeSlideCount} · 2026`,
          bgColor: '#f5f2eb',
          textColor: '#18181b',
          accentColor: pickAccent(0),
        } as WidgetElement);

        // macOS Dock or Camera HUD anchor bottom
        push({
          id: nextId('wdg'),
          kind: 'widget',
          name: 'Camera HUD Penutup',
          variant: 'camera-hud',
          x: sx + 305,
          y: 1175,
          width: 470,
          height: 80,
          rotation: 0,
          zIndex: 54,
          opacity: 1,
          title: 'SAVED TO ARCHIVE',
          subtitle: '',
          dateText: '',
          bgColor: 'rgba(15, 16, 20, 0.86)',
          textColor: '#ffffff',
          accentColor: pickAccent(0),
        } as WidgetElement);

        // V3/V4 FINALE SHOWSTOPPER: Radial Chalk Rays + Curved Arch Farewell (Indie Character placed via zero-repeat cast)
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Berkas Sinar Finale',
          variant: 'chalk-rays',
          x: sx + 140,
          y: 120,
          width: 800,
          height: 360,
          rotation: 0,
          zIndex: 25,
          opacity: 0.85,
          color: '#ffffff',
          ornamentTier: 'rich',
        } as StickerElement);

        push({
          id: nextId('txt'),
          kind: 'text',
          name: 'Teks Lengkung Finale',
          variant: 'curved-arch',
          content: 'UNTIL WE MEET AGAIN IN ANOTHER PLACE & TIME',
          x: sx + 95,
          y: 165,
          width: 890,
          height: 210,
          rotation: 0,
          zIndex: 63,
          opacity: 1,
          fontFamily: '"Shantell Sans", cursive',
          fontSize: 30,
          fontWeight: 700,
          color: '#fde047',
          align: 'center',
          curveStrength: 86,
          ornamentTier: 'rich',
        } as TextElement);
        break;
      }
    }
  }

  /**
   * CURATED ZERO-REPEAT INDIE LINE-ART & MASCOT CAST (V4):
   * Places ONLY 6–7 hand-inked editorial illustrations across 20 slides (spaced 2–3 slides apart),
   * strictly enforcing ZERO duplicates within any carousel. Includes a seam-straddling Long-Dog!
   */
  interface CastSlotSpec {
    variant: StickerVariant;
    label: string;
    relX: number; // local X inside target slide (or seam-crossing when crossesSeam=true)
    y: number;
    width: number;
    height: number;
    rotation: number;
    crossesSeam?: boolean;
  }

  const THEME_CAST: Record<ThemeId, CastSlotSpec[]> = {
    snapcore: [
      { variant: 'art-oneline-face', label: 'Wajah 1-Garis Cover', relX: 835, y: 700, width: 195, height: 195, rotation: -6 },
      { variant: 'mascot-perched-bird', label: 'Burung Bertengger', relX: 790, y: 34, width: 175, height: 175, rotation: 5 },
      { variant: 'mascot-long-dog', label: 'Long-Dog Lintas Slide', relX: 855, y: 1125, width: 455, height: 145, rotation: -2, crossesSeam: true },
      { variant: 'art-pointing-hand', label: 'Tangan Tunjuk Zine', relX: 760, y: 540, width: 265, height: 145, rotation: -8 },
      { variant: 'mascot-headphone-cloud', label: 'Awan Headphone', relX: 805, y: 62, width: 195, height: 195, rotation: 6 },
      { variant: 'art-star-walker', label: 'Bintang Jalan Santai', relX: 815, y: 1090, width: 195, height: 195, rotation: -5 },
      { variant: 'mascot-camera-ghost', label: 'Hantu Kamera Finale', relX: 830, y: 1075, width: 195, height: 195, rotation: -7 },
    ],
    street: [
      { variant: 'art-peace-hand', label: 'Tangan Peace Cover', relX: 835, y: 695, width: 190, height: 190, rotation: 8 },
      { variant: 'art-walking-figure', label: 'Figur Jalan 1-Garis', relX: 825, y: 1055, width: 195, height: 195, rotation: -4 },
      { variant: 'mascot-long-dog', label: 'Long-Dog Lintas Slide', relX: 860, y: 1110, width: 455, height: 145, rotation: 2, crossesSeam: true },
      { variant: 'art-abstract-eye', label: 'Mata Editorial Indie', relX: 795, y: 55, width: 205, height: 205, rotation: -6 },
      { variant: 'mascot-camera-ghost', label: 'Hantu Kamera Vintage', relX: 815, y: 1045, width: 195, height: 195, rotation: 6 },
      { variant: 'mascot-oneline-cat', label: 'Kucing 1-Garis Santai', relX: 725, y: 38, width: 275, height: 148, rotation: -3 },
      { variant: 'art-crescent-grin', label: 'Bulan Sabit Finale', relX: 38, y: 1080, width: 195, height: 195, rotation: 8 },
    ],
    archive: [
      { variant: 'art-oneline-face', label: 'Wajah 1-Garis Archive', relX: 840, y: 710, width: 195, height: 195, rotation: -5 },
      { variant: 'mascot-oneline-cat', label: 'Kucing 1-Garis Archive', relX: 720, y: 42, width: 280, height: 150, rotation: 3 },
      { variant: 'art-walking-figure', label: 'Figur Jalan Sketsa', relX: 820, y: 1065, width: 195, height: 195, rotation: -3 },
      { variant: 'art-crescent-grin', label: 'Bulan Sabit Nyengir', relX: 825, y: 58, width: 190, height: 190, rotation: 9 },
      { variant: 'mascot-long-dog', label: 'Long-Dog Lintas Slide', relX: 855, y: 1118, width: 455, height: 145, rotation: -2, crossesSeam: true },
      { variant: 'mascot-perched-bird', label: 'Burung Bertengger', relX: 810, y: 52, width: 175, height: 175, rotation: -6 },
      { variant: 'art-abstract-eye', label: 'Mata Editorial Finale', relX: 825, y: 1080, width: 200, height: 200, rotation: 5 },
    ],
    zine: [
      { variant: 'art-star-walker', label: 'Bintang Jalan Zine', relX: 830, y: 700, width: 195, height: 195, rotation: -6 },
      { variant: 'art-pointing-hand', label: 'Tangan Tunjuk Zine', relX: 765, y: 52, width: 265, height: 145, rotation: 6 },
      { variant: 'mascot-camera-ghost', label: 'Hantu Kamera Zine', relX: 825, y: 1060, width: 195, height: 195, rotation: -7 },
      { variant: 'art-peace-hand', label: 'Tangan Peace Sketsa', relX: 825, y: 65, width: 190, height: 190, rotation: 9 },
      { variant: 'mascot-long-dog', label: 'Long-Dog Lintas Slide', relX: 855, y: 1118, width: 455, height: 145, rotation: 2, crossesSeam: true },
      { variant: 'mascot-headphone-cloud', label: 'Awan Headphone', relX: 805, y: 58, width: 195, height: 195, rotation: -5 },
      { variant: 'art-oneline-face', label: 'Wajah 1-Garis Finale', relX: 38, y: 1075, width: 195, height: 195, rotation: 7 },
    ],
  };

  const castList = THEME_CAST[themeId] ?? THEME_CAST.snapcore;
  // Scale curated character count proportionally with slideCount: 4 slides -> 2, 10 slides -> 4, 20 slides -> 7
  const desiredCastCount = Math.max(2, Math.min(castList.length, Math.round(safeSlideCount / 2.85)));
  const inkLineColor = themeId === 'archive' ? '#f8f5ee' : '#ffffff';
  const inkAccentColor = themeId === 'archive' ? '#e5c878' : doodlePrimary;
  const usedVariants = new Set<StickerVariant>();

  for (let i = 0; i < desiredCastCount; i++) {
    const spec = castList[i];
    if (!spec || usedVariants.has(spec.variant)) continue;
    usedVariants.add(spec.variant);

    const targetSlide =
      desiredCastCount === 1
        ? 0
        : i === desiredCastCount - 1
          ? safeSlideCount - 1
          : Math.min(safeSlideCount - 2, Math.round((i / (desiredCastCount - 1)) * (safeSlideCount - 1)));

    const canCross = spec.crossesSeam && targetSlide < safeSlideCount - 1;
    const x = canCross
      ? (targetSlide + 1) * SLIDE_WIDTH - Math.round(spec.width * 0.5)
      : targetSlide * SLIDE_WIDTH + Math.min(spec.relX, SLIDE_WIDTH - spec.width - 28);

    push({
      id: nextId('stk'),
      kind: 'sticker',
      name: spec.label,
      variant: spec.variant,
      x,
      y: spec.y,
      width: spec.width,
      height: spec.height,
      rotation: spec.rotation,
      zIndex: 66,
      opacity: 0.96,
      color: inkLineColor,
      secondaryColor: inkAccentColor,
      ornamentTier: 'rich',
    } as StickerElement);
  }

  // V5 ANTI-OVERLAP MAXIMALIST PHOTO-DUMP PACKER:
  // 1) First expands existing multi-slot containers internally (0% added overlap!)
  // 2) Only inserts compact extra frames into collision-free empty background zones (<12% overlap max!)
  if (density === 'maximalist') {
    const defaultTargetFg = Math.round(safeSlideCount * 7.6); // ~152 foreground slots on 20 slides
    const targetFgSlots =
      typeof options?.targetForegroundSlots === 'number' && options.targetForegroundSlots > 0
        ? options.targetForegroundSlots
        : defaultTargetFg;

    let currentFg = countForegroundPhotoSlots(allElements);

    // Phase 1: Zero-overlap internal container upgrades (same outer bounding box -> zero extra collision!)
    for (const el of allElements) {
      if (currentFg >= targetFgSlots) break;
      if (el.kind !== 'photoFrame') continue;

      if (el.variant === 'mini-grid' && el.gridLayout === '2x2' && el.slots.length === 4) {
        el.gridLayout = '2x3';
        el.slots.push(
          makeSlot(nextId('slot'), pickLand(), slotTag('MAX')),
          makeSlot(nextId('slot'), pickLand(), slotTag('MAX'))
        );
        currentFg += 2;
      } else if (el.variant === 'mini-grid' && el.gridLayout === '1x3' && el.slots.length === 3) {
        el.gridLayout = '1x4';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('MAX')));
        currentFg += 1;
      } else if (el.variant === 'phone-mockup' && el.slots.length === 4) {
        el.gridLayout = '2x3';
        el.slots.push(
          makeSlot(nextId('slot'), pickSq(), slotTag('MAX')),
          makeSlot(nextId('slot'), pickSq(), slotTag('MAX'))
        );
        currentFg += 2;
      } else if (el.variant === 'macos-window' && el.slots.length === 5) {
        el.gridLayout = '3x2';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('MAX')));
        currentFg += 1;
      } else if (el.variant === 'spiral-notebook' && el.slots.length === 4) {
        el.slots.push(
          makeSlot(nextId('slot'), pickSq(), slotTag('BOOK')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK'))
        );
        currentFg += 2;
      } else if (el.variant === 'filmstrip' && el.slots.length === 3) {
        el.gridLayout = 'horizontal-4';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('35MM')));
        currentFg += 1;
      } else if (el.variant === 'filmstrip' && el.slots.length === 4) {
        el.gridLayout = 'horizontal-5';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('35MM')));
        currentFg += 1;
      }
    }

    // Phase 2: 2D Collision-Aware Low-Overlap Placer (only if still below targetFgSlots)
    const extraKinds: Array<{ kind: 'grid2x2' | 'polaroid' | 'stamp'; w: number; h: number; slots: number; rot: number }> = [
      { kind: 'grid2x2', w: 325, h: 325, slots: 4, rot: 3.2 },
      { kind: 'polaroid', w: 280, h: 335, slots: 1, rot: -4.2 },
      { kind: 'stamp', w: 250, h: 290, slots: 1, rot: 4.0 },
      { kind: 'grid2x2', w: 315, h: 315, slots: 4, rot: -3.5 },
    ];

    let attempt = 0;
    const maxAttempts = safeSlideCount * 3;

    while (currentFg < targetFgSlots && attempt < maxAttempts) {
      const rem = targetFgSlots - currentFg;
      // Pick 2x2 grid when we still need >= 3 slots; otherwise pick 1-slot polaroid or stamp so we don't overshoot!
      const spec =
        rem >= 3
          ? extraKinds[attempt % extraKinds.length]
          : attempt % 2 === 0
            ? extraKinds[1]
            : extraKinds[2];

      // Strictly prefer < 10% photo overlap & < 12% widget/ticket overlap first; relax only if canvas is very dense
      const spot =
        findCollisionFreeSpot(safeSlideCount, baseH, spec.w, spec.h, allElements, attempt, 0.1, 0.12) ??
        findCollisionFreeSpot(safeSlideCount, baseH, spec.w, spec.h, allElements, attempt, 0.15, 0.22);

      if (!spot) {
        // Fallback: try a smaller 1-slot stamp if 2x2 grid couldn't fit cleanly
        if (spec.kind === 'grid2x2') {
          const smallSpot = findCollisionFreeSpot(safeSlideCount, baseH, 240, 280, allElements, attempt, 0.15, 0.34);
          if (smallSpot) {
            const s = smallSpot.slideIndex;
            push({
              id: nextId('frame'),
              kind: 'photoFrame',
              name: `Prangko Ekstra Slide ${s + 1}`,
              variant: 'postage-stamp',
              x: smallSpot.x,
              y: smallSpot.y,
              width: 240,
              height: 280,
              rotation: attempt % 2 === 0 ? 3.5 : -3.5,
              zIndex: 47,
              opacity: 1,
              slots: [makeSlot(nextId('slot'), pickPort(), slotTag('DUMP'))],
              frameColor: '#f8f6f0',
              accentColor: '#18181b',
              caption: '35MM',
              showShadow: true,
            } as PhotoFrameElement);
            currentFg += 1;
            attempt++;
            continue;
          }
        }
        break;
      }

      const s = spot.slideIndex;
      if (spec.kind === 'grid2x2') {
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: `Mini-Grid Ekstra Slide ${s + 1}`,
          variant: 'mini-grid',
          gridLayout: '2x2',
          x: spot.x,
          y: spot.y,
          width: spec.w,
          height: spec.h,
          rotation: spec.rot,
          zIndex: 47,
          opacity: 1,
          slots: [
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
            makeSlot(nextId('slot'), pickSq(), slotTag('DUMP')),
          ],
          frameColor: '#ffffff',
          accentColor: pickAccent(s),
          caption: `ROLL #${String(s + 1).padStart(2, '0')}`,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s),
          showShadow: true,
        } as PhotoFrameElement);
        currentFg += 4;
      } else if (spec.kind === 'stamp') {
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: `Prangko Ekstra Slide ${s + 1}`,
          variant: 'postage-stamp',
          x: spot.x,
          y: spot.y,
          width: spec.w,
          height: spec.h,
          rotation: spec.rot,
          zIndex: 48,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('DUMP'))],
          frameColor: '#f8f6f0',
          accentColor: '#18181b',
          caption: '35MM',
          showShadow: true,
        } as PhotoFrameElement);
        currentFg += 1;
      } else {
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: `Polaroid Ekstra Slide ${s + 1}`,
          variant: 'polaroid',
          x: spot.x,
          y: spot.y,
          width: spec.w,
          height: spec.h,
          rotation: spec.rot,
          zIndex: 47,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('DUMP'))],
          frameColor: '#ffffff',
          accentColor: pickAccent(s + 1),
          caption: pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(s + 1),
          showShadow: true,
        } as PhotoFrameElement);
        currentFg += 1;
      }
      attempt++;
    }
  }

  // V6 SMART EDGE-NESTING: Automatically glide any badges/stickers/mascots off photo interiors into clean negative-space pockets!
  applySmartEdgeNesting(allElements, safeSlideCount, baseH);

  // Adapt vertical coordinates cleanly when aspectRatio !== '4:5'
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

  return {
    id: `proj-${themeId}-${Date.now()}`,
    name: options?.projectName ?? `${theme.name} (${safeSlideCount} Slide)`,
    themeId,
    aspectRatio,
    slideCount: safeSlideCount,
    density,
    ornamentLevel: options?.ornamentLevel ?? 'rich',
    globalFilter: theme.defaultFilter,
    paperGrainOpacity: theme.paperGrainOpacity,
    crumpledPaperOpacity: themeId === 'archive' ? 0.14 : themeId === 'zine' ? 0.1 : 0,
    canvasBgColor: theme.canvasBgColor,
    elements: adaptedElements,
    updatedAt: Date.now(),
  };
}

/**
 * Dynamically appends compact, collision-aware photo frames across slides when a user uploads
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
  const slideH = getSlideHeight(aspectRatio);
  const created: PhotoFrameElement[] = [];
  const occupied: SceneElement[] = [...existingElements];
  let remaining = extraSlotsNeeded;
  let idx = 0;

  const fallbackSpots = [
    { x: 690, y: 840, rot: -4 },
    { x: 48, y: 40, rot: 3.5 },
    { x: 680, y: 48, rot: -3.2 },
    { x: 56, y: 860, rot: 4.2 },
  ];

  while (remaining > 0) {
    const wantGrid = remaining >= 4;
    const boxW = wantGrid ? 320 : 275;
    const boxH = wantGrid ? 320 : 330;
    const rot = idx % 2 === 0 ? -3.6 : 3.6;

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

    if (wantGrid) {
      const frame: PhotoFrameElement = {
        id: `extra-grid-${stamp}-${idx}`,
        kind: 'photoFrame',
        name: `Ekstra Grid Slide ${s + 1}`,
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: xPos,
        y: yPos,
        width: boxW,
        height: boxH,
        rotation: rot,
        zIndex: baseZIndex + (idx % 4),
        opacity: 1,
        slots: [
          makeSlot(`extra-s-${stamp}-${idx}-0`, null, 'EXTRA'),
          makeSlot(`extra-s-${stamp}-${idx}-1`, null, 'EXTRA'),
          makeSlot(`extra-s-${stamp}-${idx}-2`, null, 'EXTRA'),
          makeSlot(`extra-s-${stamp}-${idx}-3`, null, 'EXTRA'),
        ],
        frameColor: '#ffffff',
        accentColor: theme.accentColors[idx % theme.accentColors.length],
        caption: `EXTRA #${idx + 1}`,
        tapeStyle: 'top-center',
        tapeColor: theme.tapeColors[idx % theme.tapeColors.length],
        showShadow: true,
      };
      created.push(frame);
      occupied.push(frame);
      remaining -= 4;
    } else {
      const frame: PhotoFrameElement = {
        id: `extra-pol-${stamp}-${idx}`,
        kind: 'photoFrame',
        name: `Ekstra Polaroid Slide ${s + 1}`,
        variant: 'polaroid',
        x: xPos,
        y: yPos,
        width: boxW,
        height: boxH,
        rotation: rot,
        zIndex: baseZIndex + (idx % 4),
        opacity: 1,
        slots: [makeSlot(`extra-s-${stamp}-${idx}-0`, null, 'EXTRA')],
        frameColor: '#ffffff',
        accentColor: theme.accentColors[idx % theme.accentColors.length],
        caption: UNISEX_CAPTIONS[idx % UNISEX_CAPTIONS.length],
        captionFont: theme.monoFont,
        tapeStyle: 'top-center',
        tapeColor: theme.tapeColors[idx % theme.tapeColors.length],
        showShadow: true,
      };
      created.push(frame);
      occupied.push(frame);
      remaining -= 1;
    }
    idx++;
  }

  return created;
}
