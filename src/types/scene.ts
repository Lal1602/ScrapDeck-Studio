export type AspectRatio = '4:5' | '1:1' | '3:4';

export type DensityMode = 'light' | 'balanced' | 'maximalist';

export type OrnamentLevel = 'none' | 'minimal' | 'rich' | 'maximalist';

export type ThemeId =
  | 'snapcore'
  | 'street'
  | 'archive'
  | 'zine'
  | 'monolith'
  | 'herbarium'
  | 'risograph'
  | 'swiss';

export type QuoteMoodId = 'travel' | 'hangout' | 'poetic' | 'witty' | 'minimal';

export type FilmFilter =
  | 'none'
  | 'kodak'
  | 'fuji'
  | 'disposable'
  | 'vintage'
  | 'dreamy'
  | 'bw';

export type PaperTexture = 'none' | 'grain' | 'grid' | 'dot' | 'kraft' | 'linen' | 'topo-atlas';

export const SLIDE_WIDTH = 1080;

export const SLIDE_HEIGHT_MAP: Record<AspectRatio, number> = {
  '4:5': 1350,
  '1:1': 1080,
  '3:4': 1440,
};

export interface PhotoSlot {
  id: string;
  mediaId: string | null;
  panX: number; // -1 to 1
  panY: number; // -1 to 1
  zoom: number; // 1 to 3
  filter: FilmFilter;
  /** 'cover' fills frame; 'contain' shows uncropped on dark mat; 'editorial-mat' renders atmospheric gallery mat */
  fitMode?: 'cover' | 'contain' | 'editorial-mat';
  label?: string;
}

export interface BaseElement {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  flipX?: boolean;
  flipY?: boolean;
  zIndex: number;
  opacity: number;
  locked?: boolean;
  /** Which photo density tiers include this element */
  minDensity?: DensityMode;
  /** Which ornament richness tiers display this decorative element */
  ornamentTier?: OrnamentLevel;
}

export type TornEdgeSide = 'none' | 'left' | 'right' | 'both' | 'diagonal-left' | 'diagonal-right' | 'top' | 'bottom';

export type BackgroundBlendMode = 'soft-feather' | 'brush-fade' | 'diagonal-torn' | 'torn-edge' | 'none';

export interface BackgroundElement extends BaseElement {
  kind: 'background';
  fillType: 'photo' | 'solid' | 'gradient';
  color: string;
  colorEnd?: string;
  gradientAngle?: number;
  paperTexture: PaperTexture;
  slot?: PhotoSlot;
  /** Controls how the right seam blends into the next slide backdrop */
  blendMode?: BackgroundBlendMode;
  /** Width in px of the cross-fade feather zone centered on the slide seam */
  featherWidth?: number;
  tornEdge: TornEdgeSide;
  tornSeed: number;
  tornPaperColor?: string;
  tornShadow?: boolean;
}

export type PhotoFrameVariant =
  | 'polaroid'
  | 'torn-photo'
  | 'photobooth'
  | 'filmstrip'
  | 'postage-stamp'
  | 'mini-grid'
  | 'digicam'
  | 'airdrop'
  | 'macos-window'
  | 'spiral-notebook'
  | 'postcard'
  | 'phone-mockup'
  | 'plain-rounded'
  | 'airplane-window'
  | 'crt-monitor'
  // V7 Highcraft Bespoke Frame Primitives (100% exclusive per new template world)
  | 'museum-mat'
  | 'arch-niche'
  | 'folio-plate'
  | 'specimen-mount'
  | 'pressed-frame'
  | 'wax-seal-card'
  | 'deckle-folio'
  | 'botanical-film'
  | 'riso-duotone-frame'
  | 'obi-strip-card'
  | 'contact-loupe'
  | 'blueprint-frame'
  | 'swiss-module'
  | 'index-folio';

export interface PhotoFrameElement extends BaseElement {
  kind: 'photoFrame';
  variant: PhotoFrameVariant;
  slots: PhotoSlot[];
  frameColor: string;
  accentColor: string;
  caption: string;
  subCaption?: string;
  captionFont?: string;
  gridLayout?: '1x3' | '1x4' | '2x2' | '2x3' | '3x2' | 'horizontal-3' | 'horizontal-4' | 'horizontal-5' | 'bento-5';
  tapeStyle?: 'none' | 'top-center' | 'top-corners' | 'side-left';
  tapeColor?: string;
  tornSeed?: number;
  showShadow?: boolean;
}

export type CutoutOutlineStyle = 'solid-white' | 'wobbly-white' | 'torn-white' | 'dashed' | 'none';
export type CutoutShapeMask = 'free' | 'organic' | 'scissor-poly' | 'circle' | 'heart' | 'star' | 'cloud' | 'torn';

export interface CutoutElement extends BaseElement {
  kind: 'cutout';
  mediaId: string | null;
  outlineStyle: CutoutOutlineStyle;
  outlineColor: string;
  outlineWidth: number;
  shapeMask: CutoutShapeMask;
  shadow: boolean;
  seed: number;
  filter: FilmFilter;
  panX?: number;
  panY?: number;
  zoom?: number;
}

export type WidgetVariant =
  | 'receipt'
  | 'imessage'
  | 'spotify'
  | 'ios-pill'
  | 'sticky-note'
  | 'ticket-stub'
  | 'macos-dock'
  | 'camera-hud'
  | 'book-quote'
  | 'starburst-badge'
  | 'micro-callout'
  // V7 Highcraft Bespoke Widget Primitives
  | 'gallery-placard'
  | 'specimen-label'
  | 'field-compass'
  | 'expedition-pass'
  | 'riso-stamp'
  | 'vertical-obi'
  | 'drafting-scale'
  | 'spec-table';

export interface ReceiptItem {
  label: string;
  value: string;
}

export interface WidgetElement extends BaseElement {
  kind: 'widget';
  variant: WidgetVariant;
  title: string;
  subtitle: string;
  dateText: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  items?: ReceiptItem[];
  showBinderClip?: boolean;
  arrowDir?: 'down-left' | 'down-right' | 'up-left' | 'up-right' | 'left' | 'right';
  seed?: number;
}

export type TextVariant =
  | 'standard'
  | 'ransom-note'
  | 'tape-label'
  | 'highlighter'
  | 'outlined-bubble'
  | 'curved-arch'
  | 'hollow-chalk'
  // V7 Highcraft Expressive Typography Primitives
  | 'vertical-margin'
  | 'editorial-numeral'
  | 'editorial-pullquote';

export interface TextElement extends BaseElement {
  kind: 'text';
  variant: TextVariant;
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  bgColor?: string;
  strokeColor?: string;
  align: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  curveStrength?: number; // for curved-arch (-100 to 100)
  seed?: number;
}

export type StickerVariant =
  | 'washi-tape'
  | 'sparkle'
  | 'star-doodle'
  | 'arrow-curve'
  | 'swirl'
  | 'thought-bubble'
  | 'focus-bracket'
  | 'date-stamp'
  | 'paper-clip'
  | 'binder-clip'
  | 'brass-clip'
  | 'barcode-tag'
  | 'checker-strip'
  | 'grid-patch'
  | 'exclamation'
  | 'critter-peek'
  | 'critter-float'
  | 'critter-cloud'
  // 12 Original Editorial Line-Art & Indie Quirky Zine Illustrations (Zero-Repeat Cast)
  | 'art-oneline-face'
  | 'art-pointing-hand'
  | 'art-peace-hand'
  | 'art-walking-figure'
  | 'art-abstract-eye'
  | 'art-star-walker'
  | 'art-crescent-grin'
  | 'mascot-oneline-cat'
  | 'mascot-long-dog'
  | 'mascot-camera-ghost'
  | 'mascot-perched-bird'
  | 'mascot-headphone-cloud'
  | 'wavy-contour'
  | 'chalk-rays'
  | 'chalk-spiral'
  | 'chalk-question'
  | 'organic-blob-outline'
  | 'mini-crown'
  | 'dotted-star-trail'
  | 'wind-puffs'
  // V7 Highcraft Bespoke Ornaments & Technical Engravings
  | 'brass-rule'
  | 'museum-seal'
  | 'botanical-fern'
  | 'botanical-leaf'
  | 'compass-rose'
  | 'scale-ruler'
  | 'riso-crop-marks'
  | 'riso-halftone-orb'
  | 'swiss-crosshair'
  | 'swiss-axis-arrow'
  // V8 12 Sovereign Editorial Collector Ornaments (3 per Highcraft World)
  | 'monolith-arch-line'
  | 'monolith-corner-frame'
  | 'monolith-plinth-tag'
  | 'botanical-pressed-flower'
  | 'botanical-moth'
  | 'botanical-wax-seal'
  | 'riso-registration-bar'
  | 'riso-wave-ribbon'
  | 'riso-burst-seal'
  | 'swiss-dimension-line'
  | 'swiss-grid-matrix'
  | 'swiss-angle-arc'
  // V9 Herbarium Field Atlas & Tactile Ephemera Ornaments
  | 'herbarium-vellum-scrap'
  | 'herbarium-expedition-stamp'
  | 'herbarium-topo-badge'
  | 'herbarium-dried-sprig'
  | 'herbarium-kraft-swatch'
  | 'herbarium-trail-tag'
  | 'herbarium-ink-arrow'
  | 'herbarium-pinned-note';

export interface StickerElement extends BaseElement {
  kind: 'sticker';
  variant: StickerVariant;
  color: string;
  secondaryColor?: string;
  strokeWidth?: number;
  pattern?: 'solid' | 'checker' | 'stripe' | 'polka' | 'kraft';
  seed?: number;
}

export type BrushStyle = 'chalk' | 'marker' | 'gel-pen' | 'dashed';

export interface DrawingElement extends BaseElement {
  kind: 'drawing';
  brushStyle: BrushStyle;
  color: string;
  strokeWidth: number;
  /** Points relative to (x, y) in element local pixel coordinates */
  points: Array<{ x: number; y: number }>;
  /** Natural bounding dimensions when stroke was drawn so resizing scales stroke cleanly */
  origWidth?: number;
  origHeight?: number;
  seed: number;
}

export type SceneElement =
  | BackgroundElement
  | PhotoFrameElement
  | CutoutElement
  | WidgetElement
  | TextElement
  | StickerElement
  | DrawingElement;

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
  aspectRatio: number;
  lastModified: number;
  /** Original capture timestamp (ms) parsed from EXIF DateTimeOriginal (JPEG/HEIC/TIFF), falling back to lastModified */
  takenAt?: number;
  /** 64-bit perceptual difference hash (16-char hex) for instant local burst/duplicate detection */
  visualHash?: string;
  /** Laplacian focus sharpness metric (higher = crisper shot) for picking best burst frame */
  sharpnessScore?: number;
  dominantHue: number; // 0..360
  dominantSat: number; // 0..100
  dominantLight: number; // 0..100
  dominantHex: string;
  isDemo: boolean;
  isCutout?: boolean;
  sourceMediaId?: string;
}

export interface CarouselProject {
  id: string;
  name: string;
  themeId: ThemeId;
  quoteMood?: QuoteMoodId;
  aspectRatio: AspectRatio;
  slideCount: number; // 4..20
  density: DensityMode;
  /** Optional user-defined exact foreground slot target (sticky across theme switches until Reset Auto / Density change) */
  customSlotTarget?: number;
  /** 0-indexed slide numbers explicitly locked/pinned by the user so they never reset on slot/auto-fill changes */
  lockedSlides?: number[];
  ornamentLevel: OrnamentLevel;
  globalFilter: FilmFilter;
  paperGrainOpacity: number; // 0..0.35
  crumpledPaperOpacity: number; // 0..0.35 (Image 7 tactile zine paper creases)
  canvasBgColor: string;
  elements: SceneElement[];
  updatedAt: number;
}
