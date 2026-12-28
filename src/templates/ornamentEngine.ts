import {
  OrnamentLevel,
  PhotoFrameElement,
  QuoteMoodId,
  SceneElement,
  SLIDE_WIDTH,
  StickerElement,
  StickerVariant,
  ThemeId,
  WidgetElement,
} from '../types/scene';
import { QUOTE_MOOD_PACKS } from '../data/quotes';
import { isHerbariumDarkSlide } from './themeWorlds';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface OrnamentSpec {
  variant: StickerVariant;
  w: number;
  h: number;
  rot?: number;
  opacity?: number;
  useSecondaryAsPrimary?: boolean;
  anchorMode?: 'pocket' | 'frame-corner' | 'frame-top' | 'seam';
}

interface SlidePalette {
  primary: string;
  secondary: string;
  tape: string;
  calloutBg: string;
  calloutText: string;
  calloutArrow: string;
}

/**
 * Single source of truth for 4-level ornament visibility across SeamlessCanvas AND HD Export:
 * - 'none'       : 0 ornaments (only core photos, text, core widgets, and user-added elements)
 * - 'minimal'    : Clean Heroic mode — 1–2 bold charismatic statement ornaments per slide
 * - 'rich'       : Estetik Kaya mode — 2–3 refined curatorial edge/margin accents per slide
 * - 'maximalist' : Full Layered mode — heroic + curatorial + seam bridges + micro-callouts
 */
export function isElementVisibleAtOrnamentLevel(
  el: Pick<SceneElement, 'ornamentTier'>,
  level: OrnamentLevel = 'rich'
): boolean {
  const tier = el.ornamentTier;
  if (!tier) return true; // Core content or user-added elements always stay visible
  if (level === 'none') return false;
  if (tier === 'minimal') return level === 'minimal' || level === 'maximalist';
  if (tier === 'rich') return level === 'rich' || level === 'maximalist';
  if (tier === 'maximalist') return level === 'maximalist';
  return true;
}

/** Checks whether a project already contains our synthesized 3-layer ornament system */
export function hasSynthesizedOrnamentLayers(elements: SceneElement[]): boolean {
  let hasMin = false;
  let hasRich = false;
  let hasMax = false;
  for (const el of elements) {
    if (!el.id.startsWith('auto-orn-')) continue;
    if (el.ornamentTier === 'minimal') hasMin = true;
    else if (el.ornamentTier === 'rich') hasRich = true;
    else if (el.ornamentTier === 'maximalist') hasMax = true;
    if (hasMin && hasRich && hasMax) return true;
  }
  return false;
}

function overlapArea(a: Rect, b: Rect): number {
  const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return ox * oy;
}

function overlapRatioOfA(a: Rect, b: Rect): number {
  const area = Math.max(1, a.w * a.h);
  return overlapArea(a, b) / area;
}

function resolveSlideOrnamentPalette(themeId: ThemeId, slideIdx: number): SlidePalette {
  switch (themeId) {
    case 'monolith':
      return {
        primary: '#cca967',
        secondary: '#f0e7d6',
        tape: 'rgba(204, 169, 103, 0.44)',
        calloutBg: '#24201c',
        calloutText: '#f0e7d6',
        calloutArrow: '#cca967',
      };
    case 'herbarium': {
      const isDark = isHerbariumDarkSlide(slideIdx);
      return isDark
        ? {
            primary: '#f2ecdd',
            secondary: '#e6b29a',
            tape: 'rgba(212, 222, 199, 0.52)',
            calloutBg: '#efe5cf',
            calloutText: '#16251c',
            calloutArrow: '#d4dec7',
          }
        : {
            primary: '#16251c',
            secondary: '#9e422f',
            tape: 'rgba(222, 211, 190, 0.78)',
            calloutBg: '#213328',
            calloutText: '#f2ecdd',
            calloutArrow: '#16251c',
          };
    }
    case 'risograph': {
      const isIndigo = slideIdx % 10 === 0 || slideIdx % 10 === 1 || slideIdx % 10 === 9;
      return isIndigo
        ? {
            primary: '#f6f0e4',
            secondary: '#e8a838',
            tape: 'rgba(232, 168, 56, 0.56)',
            calloutBg: '#f6f0e4',
            calloutText: '#b52a19',
            calloutArrow: '#e8a838',
          }
        : {
            primary: '#1d3f7a',
            secondary: '#b52a19',
            tape: 'rgba(181, 42, 25, 0.44)',
            calloutBg: '#1d3f7a',
            calloutText: '#f6f0e4',
            calloutArrow: '#b52a19',
          };
    }
    case 'swiss': {
      const isDark = slideIdx % 10 === 2 || slideIdx % 10 === 3 || slideIdx % 10 === 8;
      return isDark
        ? {
            primary: '#efede7',
            secondary: '#ff5b4d',
            tape: 'rgba(255, 91, 77, 0.45)',
            calloutBg: '#242933',
            calloutText: '#efede7',
            calloutArrow: '#6ea3f2',
          }
        : {
            primary: '#18191c',
            secondary: '#b82218',
            tape: 'rgba(184, 34, 24, 0.42)',
            calloutBg: '#18191c',
            calloutText: '#f2f0ea',
            calloutArrow: '#1b498c',
          };
    }
    case 'snapcore':
      return {
        primary: '#f8fafc',
        secondary: '#38bdf8',
        tape: 'rgba(248, 250, 252, 0.52)',
        calloutBg: 'rgba(15, 23, 42, 0.86)',
        calloutText: '#f8fafc',
        calloutArrow: '#7dd3fc',
      };
    case 'street':
      return {
        primary: '#f8fafc',
        secondary: '#f59e0b',
        tape: 'rgba(244, 242, 236, 0.54)',
        calloutBg: '#141518',
        calloutText: '#fde047',
        calloutArrow: '#f8fafc',
      };
    case 'archive':
      return {
        primary: '#faf6ee',
        secondary: '#f59e0b',
        tape: 'rgba(242, 232, 213, 0.62)',
        calloutBg: '#27231e',
        calloutText: '#faf6ee',
        calloutArrow: '#f59e0b',
      };
    case 'zine':
    default:
      return {
        primary: '#f8fafc',
        secondary: '#fde047',
        tape: 'rgba(244, 239, 230, 0.58)',
        calloutBg: '#dc2626',
        calloutText: '#f8fafc',
        calloutArrow: '#fde047',
      };
  }
}

/** 100% Theme-Sovereign Ornament Catalogs — zero foreign style contamination across the 8 themes */
const THEME_ORNAMENT_CATALOGS: Record<
  ThemeId,
  {
    heroMinimal: OrnamentSpec[];
    curatorialRich: OrnamentSpec[];
    seamBridges: OrnamentSpec[];
    maximalistAccents: OrnamentSpec[];
    useMicroCallout: boolean;
  }
> = {
  // 1. ATELIER MONOLITH — Quiet luxury brushed brass & museum architecture (0% cartoon)
  monolith: {
    heroMinimal: [
      { variant: 'monolith-arch-line', w: 148, h: 148, rot: 0, opacity: 0.88 },
      { variant: 'museum-seal', w: 138, h: 138, rot: -6, opacity: 0.9 },
      { variant: 'monolith-plinth-tag', w: 162, h: 112, rot: 0, opacity: 0.92 },
    ],
    curatorialRich: [
      { variant: 'monolith-corner-frame', w: 86, h: 86, rot: 0, opacity: 0.86, anchorMode: 'frame-corner' },
      { variant: 'brass-rule', w: 220, h: 38, rot: 0, opacity: 0.84, anchorMode: 'pocket' },
      { variant: 'monolith-plinth-tag', w: 128, h: 88, rot: 0, opacity: 0.85, anchorMode: 'pocket' },
      { variant: 'museum-seal', w: 96, h: 96, rot: 4, opacity: 0.82, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'brass-rule', w: 300, h: 42, rot: 0, opacity: 0.9 },
      { variant: 'monolith-arch-line', w: 146, h: 146, rot: 0, opacity: 0.86 },
      { variant: 'monolith-plinth-tag', w: 170, h: 112, rot: 0, opacity: 0.92 },
    ],
    maximalistAccents: [
      { variant: 'monolith-corner-frame', w: 92, h: 92, rot: 180, opacity: 0.88, anchorMode: 'frame-corner' },
      { variant: 'brass-rule', w: 210, h: 36, rot: 0, opacity: 0.85, anchorMode: 'pocket' },
    ],
    useMicroCallout: false,
  },

  // 2. BOTANICAL FIELD HERBARIUM — Rich Field Atlas Ephemera (Topo badges, Stamps, Vellum, Dried Sprigs, Trail Tags & Indie Ink)
  herbarium: {
    heroMinimal: [
      { variant: 'herbarium-dried-sprig', w: 168, h: 168, rot: -6, opacity: 0.94 },
      { variant: 'herbarium-expedition-stamp', w: 148, h: 148, rot: -8, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'herbarium-topo-badge', w: 158, h: 158, rot: 4, opacity: 0.94 },
      { variant: 'herbarium-trail-tag', w: 146, h: 156, rot: 7, opacity: 0.94 },
      { variant: 'botanical-pressed-flower', w: 156, h: 156, rot: -5, opacity: 0.92 },
      { variant: 'herbarium-kraft-swatch', w: 162, h: 144, rot: -4, opacity: 0.94 },
      { variant: 'botanical-moth', w: 152, h: 152, rot: 8, opacity: 0.9 },
    ],
    curatorialRich: [
      { variant: 'herbarium-pinned-note', w: 152, h: 112, rot: -5, opacity: 0.94, anchorMode: 'pocket' },
      { variant: 'botanical-wax-seal', w: 84, h: 84, rot: -8, opacity: 0.95, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'herbarium-vellum-scrap', w: 148, h: 140, rot: 5, opacity: 0.88, anchorMode: 'pocket' },
      { variant: 'herbarium-ink-arrow', w: 118, h: 108, rot: -6, opacity: 0.9, anchorMode: 'pocket' },
      { variant: 'brass-clip', w: 62, h: 92, rot: -8, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-top' },
      { variant: 'scale-ruler', w: 188, h: 42, rot: 0, opacity: 0.84, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'herbarium-vellum-scrap', w: 220, h: 175, rot: -4, opacity: 0.9 },
      { variant: 'herbarium-expedition-stamp', w: 156, h: 156, rot: 10, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'herbarium-kraft-swatch', w: 210, h: 165, rot: 5, opacity: 0.94 },
      { variant: 'herbarium-dried-sprig', w: 195, h: 165, rot: 22, opacity: 0.92 },
      { variant: 'herbarium-topo-badge', w: 164, h: 164, rot: -5, opacity: 0.94 },
    ],
    maximalistAccents: [
      { variant: 'herbarium-ink-arrow', w: 112, h: 102, rot: 8, opacity: 0.9, anchorMode: 'pocket' },
      { variant: 'herbarium-trail-tag', w: 122, h: 132, rot: -9, opacity: 0.92, anchorMode: 'pocket' },
      { variant: 'botanical-wax-seal', w: 80, h: 80, rot: 12, opacity: 0.94, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'herbarium-pinned-note', w: 144, h: 106, rot: 6, opacity: 0.92, anchorMode: 'pocket' },
    ],
    useMicroCallout: false,
  },

  // 3. TOKYO RISOGRAPH PRESS — Japanese indie print registration, halftone & bursts (0% cartoon)
  risograph: {
    heroMinimal: [
      { variant: 'riso-halftone-orb', w: 156, h: 156, rot: 0, opacity: 0.9 },
      { variant: 'riso-burst-seal', w: 144, h: 144, rot: -8, opacity: 0.94, useSecondaryAsPrimary: true },
      { variant: 'riso-registration-bar', w: 176, h: 110, rot: 0, opacity: 0.9 },
      { variant: 'riso-crop-marks', w: 142, h: 142, rot: 0, opacity: 0.9 },
    ],
    curatorialRich: [
      { variant: 'riso-crop-marks', w: 94, h: 94, rot: 0, opacity: 0.88, anchorMode: 'frame-corner' },
      { variant: 'riso-registration-bar', w: 148, h: 86, rot: 0, opacity: 0.86, anchorMode: 'pocket' },
      { variant: 'riso-burst-seal', w: 96, h: 96, rot: 8, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'riso-halftone-orb', w: 104, h: 104, rot: 0, opacity: 0.84, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'riso-wave-ribbon', w: 290, h: 94, rot: 0, opacity: 0.92 },
      { variant: 'riso-registration-bar', w: 230, h: 96, rot: 0, opacity: 0.9 },
      { variant: 'riso-burst-seal', w: 138, h: 138, rot: -10, opacity: 0.94, useSecondaryAsPrimary: true },
    ],
    maximalistAccents: [
      { variant: 'riso-crop-marks', w: 92, h: 92, rot: 0, opacity: 0.88, anchorMode: 'frame-corner' },
      { variant: 'riso-wave-ribbon', w: 190, h: 72, rot: -4, opacity: 0.86, anchorMode: 'pocket' },
    ],
    useMicroCallout: false,
  },

  // 4. SWISS ARCHITECTURAL GRID — Constructivist drafting geometry & measurements (0% cartoon)
  swiss: {
    heroMinimal: [
      { variant: 'swiss-angle-arc', w: 152, h: 152, rot: 0, opacity: 0.9 },
      { variant: 'swiss-grid-matrix', w: 144, h: 144, rot: 0, opacity: 0.9 },
      { variant: 'swiss-crosshair', w: 144, h: 144, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'swiss-axis-arrow', w: 196, h: 96, rot: 0, opacity: 0.92 },
    ],
    curatorialRich: [
      { variant: 'swiss-dimension-line', w: 186, h: 68, rot: 0, opacity: 0.88, anchorMode: 'frame-top' },
      { variant: 'swiss-grid-matrix', w: 96, h: 96, rot: 0, opacity: 0.86, anchorMode: 'pocket' },
      { variant: 'swiss-crosshair', w: 92, h: 92, rot: 0, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'swiss-angle-arc', w: 102, h: 102, rot: 0, opacity: 0.85, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'swiss-dimension-line', w: 280, h: 74, rot: 0, opacity: 0.92 },
      { variant: 'swiss-axis-arrow', w: 260, h: 90, rot: 0, opacity: 0.92 },
      { variant: 'swiss-grid-matrix', w: 140, h: 140, rot: 0, opacity: 0.88 },
    ],
    maximalistAccents: [
      { variant: 'swiss-crosshair', w: 88, h: 88, rot: 0, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'swiss-dimension-line', w: 175, h: 64, rot: 0, opacity: 0.86, anchorMode: 'pocket' },
    ],
    useMicroCallout: false,
  },

  // 5. SNAPCORE GLASS — Apple desktop editorial + airy line-art & crisp UI marks
  snapcore: {
    heroMinimal: [
      { variant: 'mascot-headphone-cloud', w: 162, h: 162, rot: -5, opacity: 0.94 },
      { variant: 'art-oneline-face', w: 152, h: 152, rot: 5, opacity: 0.92 },
      { variant: 'mascot-camera-ghost', w: 156, h: 156, rot: -4, opacity: 0.94 },
      { variant: 'art-star-walker', w: 152, h: 152, rot: 6, opacity: 0.94 },
      { variant: 'mascot-perched-bird', w: 156, h: 156, rot: -4, opacity: 0.94 },
      { variant: 'art-peace-hand', w: 148, h: 148, rot: 8, opacity: 0.92 },
    ],
    curatorialRich: [
      { variant: 'focus-bracket', w: 108, h: 108, rot: 0, opacity: 0.86, anchorMode: 'frame-corner' },
      { variant: 'sparkle', w: 84, h: 84, rot: 0, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'washi-tape', w: 132, h: 34, rot: -7, opacity: 0.84, anchorMode: 'frame-top' },
      { variant: 'date-stamp', w: 158, h: 46, rot: 0, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'wind-puffs', w: 112, h: 84, rot: -4, opacity: 0.84, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'dotted-star-trail', w: 280, h: 108, rot: -3, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'wavy-contour', w: 295, h: 92, rot: 0, opacity: 0.9, useSecondaryAsPrimary: true },
      { variant: 'mascot-long-dog', w: 280, h: 115, rot: 0, opacity: 0.94 },
      { variant: 'arrow-curve', w: 225, h: 98, rot: 0, opacity: 0.9, useSecondaryAsPrimary: true },
    ],
    maximalistAccents: [
      { variant: 'mini-crown', w: 88, h: 72, rot: -10, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-top' },
      { variant: 'thought-bubble', w: 122, h: 98, rot: -6, opacity: 0.9, anchorMode: 'pocket' },
      { variant: 'chalk-rays', w: 108, h: 92, rot: 12, opacity: 0.88, anchorMode: 'frame-corner' },
    ],
    useMicroCallout: false,
  },

  // 6. STREET DIGICAM — Raw night-flash 2000s camera dump + quirky street sketches
  street: {
    heroMinimal: [
      { variant: 'art-walking-figure', w: 156, h: 156, rot: 4, opacity: 0.94 },
      { variant: 'mascot-oneline-cat', w: 160, h: 160, rot: -5, opacity: 0.94 },
      { variant: 'art-pointing-hand', w: 154, h: 154, rot: -8, opacity: 0.94 },
      { variant: 'art-abstract-eye', w: 154, h: 154, rot: 5, opacity: 0.92 },
      { variant: 'mascot-camera-ghost', w: 156, h: 156, rot: -6, opacity: 0.94 },
      { variant: 'art-crescent-grin', w: 150, h: 150, rot: 8, opacity: 0.94 },
    ],
    curatorialRich: [
      { variant: 'date-stamp', w: 162, h: 48, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'focus-bracket', w: 112, h: 112, rot: 0, opacity: 0.88, anchorMode: 'frame-corner' },
      { variant: 'barcode-tag', w: 146, h: 58, rot: -3, opacity: 0.9, anchorMode: 'pocket' },
      { variant: 'chalk-rays', w: 106, h: 94, rot: 10, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'exclamation', w: 94, h: 94, rot: 8, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
    ],
    seamBridges: [
      { variant: 'wavy-contour', w: 300, h: 96, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'arrow-curve', w: 235, h: 102, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'dotted-star-trail', w: 275, h: 110, rot: 4, opacity: 0.9, useSecondaryAsPrimary: true },
      { variant: 'swirl', w: 230, h: 102, rot: -4, opacity: 0.9 },
    ],
    maximalistAccents: [
      { variant: 'chalk-question', w: 98, h: 86, rot: 12, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'washi-tape', w: 136, h: 36, rot: 6, opacity: 0.86, anchorMode: 'frame-top' },
    ],
    useMicroCallout: true,
  },

  // 7. ANALOG JOURNAL — Warm 35mm travel diary + brass clips & gentle one-line mascots
  archive: {
    heroMinimal: [
      { variant: 'mascot-perched-bird', w: 158, h: 158, rot: -4, opacity: 0.94 },
      { variant: 'art-oneline-face', w: 152, h: 152, rot: 4, opacity: 0.92 },
      { variant: 'mascot-oneline-cat', w: 160, h: 160, rot: -6, opacity: 0.94 },
      { variant: 'art-crescent-grin', w: 148, h: 148, rot: 6, opacity: 0.92 },
      { variant: 'art-star-walker', w: 152, h: 152, rot: -5, opacity: 0.94 },
    ],
    curatorialRich: [
      { variant: 'brass-clip', w: 66, h: 98, rot: -8, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-top' },
      { variant: 'washi-tape', w: 136, h: 36, rot: -8, opacity: 0.86, anchorMode: 'frame-top' },
      { variant: 'date-stamp', w: 156, h: 46, rot: 0, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'sparkle', w: 86, h: 86, rot: 0, opacity: 0.88, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'paper-clip', w: 58, h: 92, rot: 12, opacity: 0.88, anchorMode: 'frame-corner' },
    ],
    seamBridges: [
      { variant: 'mascot-long-dog', w: 290, h: 118, rot: 0, opacity: 0.94 },
      { variant: 'dotted-star-trail', w: 280, h: 110, rot: -4, opacity: 0.9, useSecondaryAsPrimary: true },
      { variant: 'arrow-curve', w: 230, h: 100, rot: 0, opacity: 0.9, useSecondaryAsPrimary: true },
    ],
    maximalistAccents: [
      { variant: 'mini-crown', w: 86, h: 70, rot: -10, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'frame-top' },
      { variant: 'wind-puffs', w: 110, h: 82, rot: 6, opacity: 0.86, anchorMode: 'pocket' },
      { variant: 'brass-clip', w: 66, h: 98, rot: 10, opacity: 0.92, useSecondaryAsPrimary: true, anchorMode: 'frame-top' },
    ],
    useMicroCallout: false,
  },

  // 8. CULTURE ZINE DUMP — Raw punk print zine + binder clips, chalk & expressive hands
  zine: {
    heroMinimal: [
      { variant: 'art-pointing-hand', w: 158, h: 158, rot: -8, opacity: 0.94 },
      { variant: 'art-abstract-eye', w: 154, h: 154, rot: 6, opacity: 0.94 },
      { variant: 'art-peace-hand', w: 152, h: 152, rot: -6, opacity: 0.94 },
      { variant: 'art-walking-figure', w: 156, h: 156, rot: 5, opacity: 0.94 },
      { variant: 'mascot-oneline-cat', w: 158, h: 158, rot: -5, opacity: 0.94 },
      { variant: 'art-star-walker', w: 154, h: 154, rot: 8, opacity: 0.94 },
    ],
    curatorialRich: [
      { variant: 'binder-clip', w: 74, h: 84, rot: -6, opacity: 0.94, anchorMode: 'frame-top' },
      { variant: 'washi-tape', w: 138, h: 36, rot: 7, opacity: 0.86, anchorMode: 'frame-top' },
      { variant: 'barcode-tag', w: 148, h: 58, rot: -4, opacity: 0.92, anchorMode: 'pocket' },
      { variant: 'chalk-spiral', w: 96, h: 96, rot: 0, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'pocket' },
      { variant: 'star-doodle', w: 92, h: 92, rot: 12, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
    ],
    seamBridges: [
      { variant: 'wavy-contour', w: 300, h: 96, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'swirl', w: 240, h: 102, rot: -6, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'dotted-star-trail', w: 280, h: 108, rot: 3, opacity: 0.92, useSecondaryAsPrimary: true },
      { variant: 'arrow-curve', w: 230, h: 100, rot: 0, opacity: 0.92, useSecondaryAsPrimary: true },
    ],
    maximalistAccents: [
      { variant: 'chalk-question', w: 96, h: 86, rot: -10, opacity: 0.94, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'chalk-rays', w: 108, h: 92, rot: 14, opacity: 0.9, useSecondaryAsPrimary: true, anchorMode: 'frame-corner' },
      { variant: 'organic-blob-outline', w: 132, h: 112, rot: -8, opacity: 0.86, anchorMode: 'pocket' },
    ],
    useMicroCallout: false,
  },
};

function findSafePocket(
  slideIdx: number,
  slideH: number,
  w: number,
  h: number,
  solidRects: Rect[],
  photoCoreRects: Rect[],
  textRects: Rect[],
  placedOrnRects: Rect[],
  seedOffset: number
): { x: number; y: number } | null {
  const sx = slideIdx * SLIDE_WIDTH;
  const minX = sx + 20;
  const maxX = sx + SLIDE_WIDTH - w - 20;
  const minY = 22;
  const maxY = slideH - h - 22;
  if (maxX <= minX || maxY <= minY) return null;

  // Fine grid of candidate margin/corner/interior pockets
  const cols = 10;
  const rows = 12;
  const candidates: Array<{ x: number; y: number; score: number }> = [];

  for (let r = 0; r <= rows; r++) {
    const y = Math.round(minY + (r / rows) * (maxY - minY));
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(minX + (c / cols) * (maxX - minX));
      const cand: Rect = { x, y, w, h };

      // Hard rule 1: 0% overlap with any photo interior face/subject safe zone!
      let hitsCore = false;
      for (const core of photoCoreRects) {
        if (overlapArea(cand, core) > 0) {
          hitsCore = true;
          break;
        }
      }
      if (hitsCore) continue;

      // Hard rule 2: 0% overlap with text headlines/quotes!
      let hitsText = false;
      for (const tr of textRects) {
        if (overlapRatioOfA(cand, tr) > 0.04) {
          hitsText = true;
          break;
        }
      }
      if (hitsText) continue;

      // Hard rule 3: no stacking ornaments on top of each other!
      let hitsOrn = false;
      for (const orn of placedOrnRects) {
        if (overlapRatioOfA(cand, orn) > 0.08) {
          hitsOrn = true;
          break;
        }
      }
      if (hitsOrn) continue;

      // Soft cost: prefer completely open breathing space, allowing tiny outer-border touch (<= 22%)
      let maxSolidRatio = 0;
      let totalSolidRatio = 0;
      for (const sr of solidRects) {
        const ratio = overlapRatioOfA(cand, sr);
        if (ratio > maxSolidRatio) maxSolidRatio = ratio;
        totalSolidRatio += ratio;
      }
      if (maxSolidRatio > 0.24) continue;

      // Slight deterministic variety bias so consecutive slides don't always cluster in the exact same corner
      const targetX = minX + (((slideIdx * 37 + seedOffset * 53) % 100) / 100) * (maxX - minX);
      const targetY = minY + (((slideIdx * 61 + seedOffset * 29) % 100) / 100) * (maxY - minY);
      const distPenalty = (Math.hypot(x - targetX, y - targetY) / 1500) * 0.14;
      const score = totalSolidRatio * 3.0 + distPenalty;
      candidates.push({ x, y, score });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.score - b.score);
  return { x: candidates[0].x, y: candidates[0].y };
}

function findFrameEdgeAnchor(
  slideIdx: number,
  slideH: number,
  w: number,
  h: number,
  anchorMode: 'frame-corner' | 'frame-top',
  slideFrames: PhotoFrameElement[],
  photoCoreRects: Rect[],
  textRects: Rect[],
  placedOrnRects: Rect[],
  seedOffset: number
): { x: number; y: number } | null {
  if (slideFrames.length === 0) return null;
  const sx = slideIdx * SLIDE_WIDTH;
  const ordered = slideFrames.map((_, idx) => slideFrames[(idx + slideIdx + seedOffset) % slideFrames.length]);

  for (const frame of ordered) {
    const spots: Array<{ x: number; y: number }> =
      anchorMode === 'frame-top'
        ? [
            { x: Math.round(frame.x + frame.width * 0.5 - w * 0.5), y: Math.round(frame.y - h * 0.58) },
            { x: Math.round(frame.x + frame.width * 0.28 - w * 0.5), y: Math.round(frame.y - h * 0.55) },
            { x: Math.round(frame.x + frame.width * 0.72 - w * 0.5), y: Math.round(frame.y - h * 0.55) },
            { x: Math.round(frame.x + frame.width * 0.5 - w * 0.5), y: Math.round(frame.y + frame.height - h * 0.42) },
          ]
        : [
            { x: Math.round(frame.x - w * 0.35), y: Math.round(frame.y - h * 0.35) },
            { x: Math.round(frame.x + frame.width - w * 0.65), y: Math.round(frame.y - h * 0.35) },
            { x: Math.round(frame.x + frame.width - w * 0.65), y: Math.round(frame.y + frame.height - h * 0.65) },
            { x: Math.round(frame.x - w * 0.35), y: Math.round(frame.y + frame.height - h * 0.65) },
          ];

    for (const pt of spots) {
      if (pt.x < sx + 10 || pt.x + w > sx + SLIDE_WIDTH - 10) continue;
      if (pt.y < 12 || pt.y + h > slideH - 12) continue;
      const cand: Rect = { x: pt.x, y: pt.y, w, h };

      let bad = false;
      for (const core of photoCoreRects) {
        if (overlapArea(cand, core) > 0) {
          bad = true;
          break;
        }
      }
      if (bad) continue;
      for (const tr of textRects) {
        if (overlapRatioOfA(cand, tr) > 0.04) {
          bad = true;
          break;
        }
      }
      if (bad) continue;
      for (const orn of placedOrnRects) {
        if (overlapRatioOfA(cand, orn) > 0.1) {
          bad = true;
          break;
        }
      }
      if (bad) continue;
      return pt;
    }
  }
  return null;
}

function findSeamBridgeSpot(
  seamSlideIdx: number,
  slideH: number,
  w: number,
  h: number,
  photoCoreRects: Rect[],
  textRects: Rect[],
  placedOrnRects: Rect[]
): { x: number; y: number } | null {
  const seamX = (seamSlideIdx + 1) * SLIDE_WIDTH;
  const x = Math.round(seamX - w / 2);
  // Test vertical bands along the seam (top, upper-mid, mid, lower-mid, bottom)
  const preferredYs =
    seamSlideIdx % 3 === 0
      ? [34, slideH - h - 34, Math.round(slideH * 0.48), Math.round(slideH * 0.24), Math.round(slideH * 0.72)]
      : seamSlideIdx % 3 === 1
        ? [slideH - h - 34, 34, Math.round(slideH * 0.56), Math.round(slideH * 0.28), Math.round(slideH * 0.76)]
        : [Math.round(slideH * 0.45), 34, slideH - h - 34, Math.round(slideH * 0.22), Math.round(slideH * 0.74)];

  for (let pass = 0; pass < 2; pass++) {
    const ys =
      pass === 0
        ? preferredYs
        : Array.from({ length: 14 }, (_, i) => Math.round(28 + (i / 13) * (slideH - h - 56)));
    for (const y of ys) {
      if (y < 18 || y + h > slideH - 18) continue;
      const cand: Rect = { x, y, w, h };
      let blocked = false;
      for (const core of photoCoreRects) {
        if (overlapArea(cand, core) > 0) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (const tr of textRects) {
        if (overlapRatioOfA(cand, tr) > 0.05) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (const orn of placedOrnRects) {
        if (overlapRatioOfA(cand, orn) > 0.1) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      return { x, y };
    }
  }
  return null;
}

/**
 * Synthesizes 3 clean, collision-safe, theme-sovereign ornament layers (`minimal`, `rich`, `maximalist`)
 * across all slides of a project. 100% idempotent — safe for both fresh generation and live auto-backfill
 * on projects that already contain 126+ user photos!
 */
export function synthesizeThemeOrnaments(
  elements: SceneElement[],
  themeId: ThemeId,
  slideCount: number,
  slideH: number,
  quoteMood: QuoteMoodId = 'hangout'
): SceneElement[] {
  // 1. Strip any previously auto-synthesized ornaments (idempotent!) & tag built-in template stickers as 'rich'
  const baseElements: SceneElement[] = [];
  for (const el of elements) {
    if (el.id.startsWith('auto-orn-')) continue;
    // Legacy template stickers (not user-added) are promoted to 'rich' so Zero Ornamen ('none') = 0 built-in stickers!
    if (el.kind === 'sticker' && !el.id.startsWith('user-stk-') && !el.ornamentTier) {
      baseElements.push({ ...el, ornamentTier: 'rich' });
    } else {
      baseElements.push(el);
    }
  }

  // 2. Build spatial obstacle maps from actual canvas layout
  const solidRects: Rect[] = [];
  const photoCoreRects: Rect[] = [];
  const textRects: Rect[] = [];
  const framesBySlide: PhotoFrameElement[][] = Array.from({ length: slideCount }, () => []);
  const existingRichCountBySlide = new Array<number>(slideCount).fill(0);
  const existingOrnRects: Rect[] = [];

  for (const el of baseElements) {
    if (el.kind === 'background' || el.kind === 'drawing') continue;
    if (el.kind === 'sticker') {
      existingOrnRects.push({ x: el.x, y: el.y, w: el.width, h: el.height });
      const sIdx = Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));
      if (el.ornamentTier === 'rich') existingRichCountBySlide[sIdx]++;
      continue;
    }

    solidRects.push({ x: el.x - 6, y: el.y - 6, w: el.width + 12, h: el.height + 12 });

    if (el.kind === 'text') {
      textRects.push({ x: el.x - 10, y: el.y - 8, w: el.width + 20, h: el.height + 16 });
    } else if (el.kind === 'photoFrame') {
      // Inner 66% subject/face core is strictly off-limits for all ornaments!
      const insetX = Math.round(el.width * 0.17);
      const insetY = Math.round(el.height * 0.17);
      photoCoreRects.push({
        x: el.x + insetX,
        y: el.y + insetY,
        w: Math.max(24, el.width - insetX * 2),
        h: Math.max(24, el.height - insetY * 2),
      });
      const sIdx = Math.max(0, Math.min(slideCount - 1, Math.floor((el.x + el.width / 2) / SLIDE_WIDTH)));
      framesBySlide[sIdx].push(el);
    } else if (el.kind === 'cutout') {
      const insetX = Math.round(el.width * 0.18);
      const insetY = Math.round(el.height * 0.18);
      photoCoreRects.push({
        x: el.x + insetX,
        y: el.y + insetY,
        w: Math.max(24, el.width - insetX * 2),
        h: Math.max(24, el.height - insetY * 2),
      });
    }
  }

  const catalog = THEME_ORNAMENT_CATALOGS[themeId] ?? THEME_ORNAMENT_CATALOGS.snapcore;
  const pack = QUOTE_MOOD_PACKS[quoteMood] ?? QUOTE_MOOD_PACKS.hangout;
  const calloutPhrases = pack.callouts.length > 0 ? pack.callouts : ['best frame', 'core memory', 'golden hour', 'keep rolling'];

  const synthesized: SceneElement[] = [];
  const placedAllRects: Rect[] = [...existingOrnRects];
  let seq = 1;

  const makeSticker = (
    tier: OrnamentLevel,
    spec: OrnamentSpec,
    x: number,
    y: number,
    slideIdx: number,
    palette: SlidePalette,
    zIndex: number
  ): StickerElement => {
    const color =
      spec.variant === 'washi-tape'
        ? palette.tape
        : spec.useSecondaryAsPrimary
          ? palette.secondary
          : palette.primary;
    const secondaryColor = spec.useSecondaryAsPrimary ? palette.primary : palette.secondary;
    return {
      id: `auto-orn-${tier}-${slideIdx + 1}-${seq++}`,
      kind: 'sticker',
      name: `Ornamen ${tier === 'minimal' ? 'Hero' : tier === 'rich' ? 'Kuratorial' : 'Maximalist'} S${slideIdx + 1}`,
      variant: spec.variant,
      x,
      y,
      width: spec.w,
      height: spec.h,
      rotation: spec.rot ?? 0,
      zIndex,
      opacity: spec.opacity ?? 0.9,
      color,
      secondaryColor,
      seed: 400 + slideIdx * 23 + seq * 13,
      ornamentTier: tier,
    };
  };

  for (let s = 0; s < slideCount; s++) {
    const palette = resolveSlideOrnamentPalette(themeId, s);
    const slideFrames = framesBySlide[s];

    // ------------------------------------------------------------------
    // LAYER 1: MINIMALIST (Clean Heroic — 1..2 bold charming statement ornaments per slide)
    // ------------------------------------------------------------------
    const heroTarget = s % 2 === 0 ? 2 : 1;
    let heroPlaced = 0;
    for (let hIdx = 0; hIdx < heroTarget + 1 && heroPlaced < heroTarget; hIdx++) {
      const spec = catalog.heroMinimal[(s * 2 + hIdx) % catalog.heroMinimal.length];
      // Try hero size first, then slightly trimmed hero size if slide is very dense (e.g. 155+ photos)
      const scales = [1, 0.84, 0.72];
      let spot: { x: number; y: number } | null = null;
      let chosenW = spec.w;
      let chosenH = spec.h;

      for (const sc of scales) {
        chosenW = Math.round(spec.w * sc);
        chosenH = Math.round(spec.h * sc);
        spot =
          findSafePocket(s, slideH, chosenW, chosenH, solidRects, photoCoreRects, textRects, placedAllRects, hIdx + 1) ??
          findFrameEdgeAnchor(s, slideH, chosenW, chosenH, 'frame-corner', slideFrames, photoCoreRects, textRects, placedAllRects, hIdx + 1);
        if (spot) break;
      }

      if (spot) {
        const el = makeSticker('minimal', { ...spec, w: chosenW, h: chosenH }, spot.x, spot.y, s, palette, 63);
        synthesized.push(el);
        placedAllRects.push({ x: spot.x, y: spot.y, w: chosenW, h: chosenH });
        heroPlaced++;
      }
    }

    // ------------------------------------------------------------------
    // LAYER 2: ESTETIK KAYA (Refined Curatorial — 2..3 delicate edge/margin accents per slide)
    // ------------------------------------------------------------------
    const richNeeded = Math.max(2, 3 - existingRichCountBySlide[s]);
    let richPlaced = 0;
    for (let rIdx = 0; rIdx < richNeeded + 2 && richPlaced < richNeeded; rIdx++) {
      const spec = catalog.curatorialRich[(s * 2 + rIdx) % catalog.curatorialRich.length];
      const anchor = spec.anchorMode ?? 'pocket';
      let spot: { x: number; y: number } | null = null;
      let w = spec.w;
      let h = spec.h;

      if (anchor === 'frame-corner' || anchor === 'frame-top') {
        spot =
          findFrameEdgeAnchor(s, slideH, w, h, anchor, slideFrames, photoCoreRects, textRects, placedAllRects, rIdx + 3) ??
          findSafePocket(s, slideH, w, h, solidRects, photoCoreRects, textRects, placedAllRects, rIdx + 5);
      } else {
        const pocket = findSafePocket(s, slideH, w, h, solidRects, photoCoreRects, textRects, placedAllRects, rIdx + 5);
        if (pocket) {
          spot = pocket;
        } else {
          w = Math.round(w * 0.85);
          h = Math.round(h * 0.85);
          spot = findFrameEdgeAnchor(s, slideH, w, h, 'frame-corner', slideFrames, photoCoreRects, textRects, placedAllRects, rIdx + 3);
        }
      }

      if (spot) {
        const el = makeSticker('rich', { ...spec, w, h }, spot.x, spot.y, s, palette, 62);
        synthesized.push(el);
        placedAllRects.push({ x: spot.x, y: spot.y, w, h });
        richPlaced++;
      }
    }

    // ------------------------------------------------------------------
    // LAYER 3: MAXIMALIST (Seam Bridges + Micro-Callouts + Layered Collector Accents)
    // ------------------------------------------------------------------
    // 3A. Cross-Slide Seam Bridge (stitched across slide s -> s+1)
    if (s < slideCount - 1) {
      const bridgeSpec = catalog.seamBridges[s % catalog.seamBridges.length];
      const bridgeSpot = findSeamBridgeSpot(
        s,
        slideH,
        bridgeSpec.w,
        bridgeSpec.h,
        photoCoreRects,
        textRects,
        placedAllRects
      );
      if (bridgeSpot) {
        const el = makeSticker('maximalist', bridgeSpec, bridgeSpot.x, bridgeSpot.y, s, palette, 66);
        el.name = `Jembatan Seam ${s + 1}→${s + 2}`;
        synthesized.push(el);
        placedAllRects.push({ x: bridgeSpot.x, y: bridgeSpot.y, w: bridgeSpec.w, h: bridgeSpec.h });
      }
    }

    // 3B. Street Digicam exclusive Micro-Callout OR secondary maximalist collector accent for other themes
    if (catalog.useMicroCallout) {
      const cw = 204;
      const ch = 104;
      const callSpot = findSafePocket(s, slideH, cw, ch, solidRects, photoCoreRects, textRects, placedAllRects, 11);
      if (callSpot) {
        const dirs: Array<WidgetElement['arrowDir']> = ['down-left', 'down-right', 'up-left', 'up-right'];
        const calloutEl: WidgetElement = {
          id: `auto-orn-maximalist-${s + 1}-${seq++}`,
          kind: 'widget',
          name: `Micro Callout S${s + 1}`,
          variant: 'micro-callout',
          x: callSpot.x,
          y: callSpot.y,
          width: cw,
          height: ch,
          rotation: s % 2 === 0 ? -3 : 3,
          zIndex: 65,
          opacity: 0.96,
          title: calloutPhrases[s % calloutPhrases.length],
          subtitle: '',
          dateText: '',
          bgColor: palette.calloutBg,
          textColor: palette.calloutText,
          accentColor: palette.calloutArrow,
          arrowDir: dirs[s % dirs.length],
          ornamentTier: 'maximalist',
        };
        synthesized.push(calloutEl);
        placedAllRects.push({ x: callSpot.x, y: callSpot.y, w: cw, h: ch });
      }
    }

    // 3C. Extra layered corner/margin maximalist accents (2 for non-callout themes, 1 for street)
    const extraCount = catalog.useMicroCallout ? 1 : 2;
    for (let mIdx = 0; mIdx < extraCount; mIdx++) {
      const maxSpec = catalog.maximalistAccents[(s + mIdx) % catalog.maximalistAccents.length];
      const maxAnchor = maxSpec.anchorMode ?? 'frame-corner';
      const maxSpot =
        maxAnchor === 'frame-corner' || maxAnchor === 'frame-top'
          ? findFrameEdgeAnchor(s, slideH, maxSpec.w, maxSpec.h, maxAnchor, slideFrames, photoCoreRects, textRects, placedAllRects, 9 + mIdx * 4) ??
            findSafePocket(s, slideH, maxSpec.w, maxSpec.h, solidRects, photoCoreRects, textRects, placedAllRects, 9 + mIdx * 4)
          : findSafePocket(s, slideH, maxSpec.w, maxSpec.h, solidRects, photoCoreRects, textRects, placedAllRects, 9 + mIdx * 4);
      if (maxSpot) {
        const el = makeSticker('maximalist', maxSpec, maxSpot.x, maxSpot.y, s, palette, 64);
        synthesized.push(el);
        placedAllRects.push({ x: maxSpot.x, y: maxSpot.y, w: maxSpec.w, h: maxSpec.h });
      }
    }
  }

  return [...baseElements, ...synthesized];
}
