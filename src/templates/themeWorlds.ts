import {
  BackgroundBlendMode,
  BackgroundElement,
  CutoutElement,
  DensityMode,
  PhotoFrameElement,
  PhotoFrameVariant,
  PhotoSlot,
  QuoteMoodId,
  SceneElement,
  SLIDE_WIDTH,
  StickerElement,
  TextElement,
  ThemeId,
  WidgetElement,
} from '../types/scene';
import { QUOTE_MOOD_PACKS, QuoteMoodPack } from '../data/quotes';
import { THEME_DEFINITIONS, ThemeDefinition } from './themes';

export interface WorldBuilderContext {
  themeId: ThemeId;
  theme: ThemeDefinition;
  mood: QuoteMoodId;
  pack: QuoteMoodPack;
  slideCount: number;
  baseH: number;
  density: DensityMode;
  nextId: (prefix: string) => string;
  slotTag: (tag: string) => string;
  makeSlot: (id: string, mediaId: string | null, label?: string) => PhotoSlot;
  pickLand: () => string | null;
  pickPort: () => string | null;
  pickSq: () => string | null;
  pickCap: () => string;
  pickQuote: () => { title: string; text: string; author?: string };
  pickCallout: () => string;
  pickAccent: (i: number) => string;
  pickTape: (i: number) => string;
  push: (el: SceneElement) => void;
}

/** Single source of truth for which Herbarium slides sit on dark Eucalyptus/Misty-Forest backdrops (WCAG AA ink sync) */
export function isHerbariumDarkSlide(slideIdx: number): boolean {
  const m = ((slideIdx % 20) + 20) % 20;
  return (
    m === 2 || m === 3 ||
    m === 4 || m === 5 ||
    m === 8 || m === 9 ||
    m === 12 || m === 13 ||
    m === 14 || m === 15 ||
    m === 18
  );
}

/**
 * Tactile seamless canvas worlds for the 4 Highcraft templates (Monolith, Herbarium, Risograph, Swiss).
 * Herbarium uses Hybrid Topographic Field Atlas + 3 atmospheric misty nature photo chapters!
 * ZERO sterile pure #000000 / #FFFFFF, authentic paper/stone/drafting/topographic textures.
 */
export function buildTactileSeamlessBackdrops(
  themeId: ThemeId,
  slideCount: number,
  baseH: number,
  nextId: (prefix: string) => string,
  options?: { allowHybridScenicPhotos?: boolean }
): BackgroundElement[] {
  const allowHybridPhotos = options?.allowHybridScenicPhotos ?? true;
  type BackdropChapterSpec = {
    color: string;
    colorEnd: string;
    angle: number;
    texture: BackgroundElement['paperTexture'];
    scenicMediaId?: string;
  };
  const palettes: Record<'monolith' | 'herbarium' | 'risograph' | 'swiss', BackdropChapterSpec[]> = {
    // 1. ATELIER MONOLITH — Nocturnal Obsidian & Brushed Brass Gallery (100% Dark Luxury Monograph!)
    monolith: [
      { color: '#171614', colorEnd: '#201d19', angle: 132, texture: 'grain' },
      { color: '#201d19', colorEnd: '#2b241c', angle: 122, texture: 'linen' },
      { color: '#2b241c', colorEnd: '#1c1f24', angle: 145, texture: 'grain' },
      { color: '#1c1f24', colorEnd: '#27221b', angle: 128, texture: 'linen' },
      { color: '#27221b', colorEnd: '#171614', angle: 135, texture: 'grain' },
    ],
    // 2. BOTANICAL FIELD HERBARIUM — Hybrid Topographic Atlas (Moss Sage, Eucalyptus, Kraft, Terracotta) + 3 Misty Nature Chapters!
    herbarium: [
      { color: '#a5b896', colorEnd: '#92a982', angle: 135, texture: 'topo-atlas' },
      { color: '#213328', colorEnd: '#18271e', angle: 132, texture: 'topo-atlas' },
      { color: '#1d2e24', colorEnd: '#24382c', angle: 140, texture: 'topo-atlas', scenicMediaId: 'demo-03' },
      { color: '#dfd0b6', colorEnd: '#d0bb98', angle: 128, texture: 'topo-atlas' },
      { color: '#1f2e25', colorEnd: '#283b30', angle: 136, texture: 'topo-atlas', scenicMediaId: 'demo-08' },
      { color: '#d8bfb0', colorEnd: '#c8a692', angle: 140, texture: 'topo-atlas' },
      { color: '#1e3025', colorEnd: '#283f31', angle: 130, texture: 'topo-atlas' },
      { color: '#1c2d24', colorEnd: '#25392e', angle: 142, texture: 'topo-atlas', scenicMediaId: 'demo-07' },
      { color: '#e2d5bd', colorEnd: '#d3c09f', angle: 126, texture: 'topo-atlas' },
      { color: '#223429', colorEnd: '#a5b896', angle: 118, texture: 'topo-atlas' },
    ],
    // 3. TOKYO RISOGRAPH PRESS — Prussian Indigo, Coral Peach, Mustard Ochre & Mint-Teal Riso Paper Chapters!
    risograph: [
      { color: '#1d3f7a', colorEnd: '#244b8c', angle: 130, texture: 'dot' },
      { color: '#f0d3c3', colorEnd: '#e6c2ae', angle: 138, texture: 'grain' },
      { color: '#ebd79f', colorEnd: '#e2c782', angle: 125, texture: 'dot' },
      { color: '#c4dcd6', colorEnd: '#b2cfc8', angle: 140, texture: 'grain' },
      { color: '#f3ebda', colorEnd: '#1d3f7a', angle: 115, texture: 'dot' },
    ],
    // 4. SWISS ARCHITECTURAL GRID — Zurich Drafting Chalk, Graphite Blueprint, Steel Fog & Cool Concrete Grid!
    swiss: [
      { color: '#ecebe5', colorEnd: '#e1e0d9', angle: 135, texture: 'grid' },
      { color: '#1b1f26', colorEnd: '#242933', angle: 145, texture: 'grid' },
      { color: '#c8d2dd', colorEnd: '#bac6d4', angle: 135, texture: 'grid' },
      { color: '#dcdbd4', colorEnd: '#d0cfc7', angle: 130, texture: 'grid' },
      { color: '#21252c', colorEnd: '#ecebe5', angle: 120, texture: 'grid' },
    ],
  };

  const seq = palettes[themeId as keyof typeof palettes] ?? palettes.monolith;
  const chapters: Array<{ startSlide: number; span: number }> = [];
  let cursor = 0;
  let idx = 0;
  const spans = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  while (cursor < slideCount) {
    const span = Math.min(slideCount - cursor, spans[idx % spans.length]);
    chapters.push({ startSlide: cursor, span });
    cursor += span;
    idx++;
  }

  const totalW = slideCount * SLIDE_WIDTH;
  const overlapHalf = 185;
  return chapters.map((chap, i) => {
    const isFirst = i === 0;
    const isLast = i === chapters.length - 1;
    const startX = isFirst ? 0 : chap.startSlide * SLIDE_WIDTH - overlapHalf;
    const endX = isLast ? totalW : (chap.startSlide + chap.span) * SLIDE_WIDTH + overlapHalf;
    const spec = seq[i % seq.length];
    const blendMode: BackgroundBlendMode = isLast ? 'none' : 'soft-feather';
    const slideLabel =
      chap.span > 1 ? `Slide ${chap.startSlide + 1}–${chap.startSlide + chap.span}` : `Slide ${chap.startSlide + 1}`;
    const useScenicPhoto = Boolean(spec.scenicMediaId && allowHybridPhotos);
    return {
      id: nextId('bg'),
      kind: 'background',
      name: useScenicPhoto ? `Latar Alam Berkabut ${slideLabel}` : `Kanvas Atlas ${slideLabel}`,
      x: startX,
      y: 0,
      width: endX - startX,
      height: baseH,
      rotation: 0,
      zIndex: Math.max(4, 20 - i),
      opacity: 1,
      locked: true,
      fillType: useScenicPhoto ? 'photo' : 'gradient',
      color: spec.color,
      colorEnd: spec.colorEnd,
      gradientAngle: spec.angle,
      paperTexture: spec.texture,
      slot: useScenicPhoto
        ? {
            id: nextId('bgslot'),
            mediaId: spec.scenicMediaId!,
            panX: 0,
            panY: 0,
            zoom: 1.04,
            filter: 'vintage',
            fitMode: 'cover',
            label: `MIST BG ${slideLabel}`,
          }
        : undefined,
      blendMode,
      featherWidth: 375,
      tornEdge: 'none',
      tornSeed: 300 + i * 29,
    };
  });
}

// ============================================================================
// 1. SNAPCORE GLASS — 100% Exclusive Apple / macOS / iOS Desktop World
// Exclusive frames: macos-window, airdrop, phone-mockup, plain-rounded
// Exclusive widgets: macos-dock, ios-pill, imessage, spotify
// Exclusive stickers: art-oneline-face, mascot-headphone-cloud, focus-bracket, sparkle
// ============================================================================
function buildSnapcoreWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickAccent, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;

    if (s === 0) {
      // COVER: Apple Desktop Hero (macOS Gallery + iOS Pill + AirDrop Seam Bridge + Floating Dock)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Snapcore Cover',
        variant: 'standard',
        content: pack.headlines[0] || 'CORE MEMO',
        x: sx + 56,
        y: 52,
        width: 780,
        height: 118,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 92,
        fontWeight: 800,
        color: '#f8fafc',
        strokeColor: 'rgba(10,14,22,0.55)',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Status Pill Cover',
        variant: 'ios-pill',
        x: sx + 58,
        y: 186,
        width: 455,
        height: 76,
        rotation: 0,
        zIndex: 60,
        opacity: 1,
        title: `RECAP VOL. ${slideCount} · 2026`,
        subtitle: 'Swipe terus — Apple desktop seamless archive',
        dateText: 'now',
        bgColor: 'rgba(18, 20, 26, 0.88)',
        textColor: '#f8fafc',
        accentColor: '#007aff',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'macOS Galeri Cover',
        variant: 'macos-window',
        gridLayout: 'bento-5',
        x: sx + 52,
        y: 294,
        width: 670,
        height: 560,
        rotation: -1,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('DESKTOP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('DESKTOP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('DESKTOP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('DESKTOP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('DESKTOP')),
        ],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: 'Photos / Core Archive 2026',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'AirDrop Lintas Slide 1→2',
        variant: 'airdrop',
        x: hasNext ? sx + 748 : sx + 560,
        y: 350,
        width: 430,
        height: 540,
        rotation: 2.5,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('AIRDROP'))],
        frameColor: 'rgba(250, 251, 253, 0.96)',
        accentColor: '#007aff',
        caption: 'AirDrop',
        subCaption: '"Camera Roll" wants to share a photo.',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Spotify Cover',
        variant: 'spotify',
        x: sx + 56,
        y: 912,
        width: 495,
        height: 142,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: pack.soundtracks[0].title,
        subtitle: pack.soundtracks[0].subtitle,
        dateText: '01:28 / 03:42',
        bgColor: 'rgba(18, 20, 26, 0.92)',
        textColor: '#f8fafc',
        accentColor: '#22c55e',
      } as WidgetElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'macOS Dock Cover',
        variant: 'macos-dock',
        x: sx + 225,
        y: 1212,
        width: 530,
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
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: OS Desktop Signoff (iPhone Roll + Clean Cards + Spotify + macOS Dock)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Snapcore',
        variant: 'standard',
        content: 'SAVED TO CLOUD',
        x: sx + 74,
        y: 66,
        width: 932,
        height: 120,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 88,
        fontWeight: 800,
        color: '#f8fafc',
        strokeColor: 'rgba(10,14,22,0.55)',
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'HP Finale Roll',
        variant: 'phone-mockup',
        x: sx + 76,
        y: 230,
        width: 410,
        height: 760,
        rotation: -1.5,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
        ],
        frameColor: '#141518',
        accentColor: '#38bdf8',
        caption: 'Recents · Saved',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Kartu Finale Atas',
        variant: 'plain-rounded',
        x: sx + 530,
        y: 240,
        width: 475,
        height: 365,
        rotation: 1.5,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('FINAL'))],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Kartu Finale Bawah',
        variant: 'plain-rounded',
        x: sx + 540,
        y: 645,
        width: 465,
        height: 350,
        rotation: -1.2,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('FINAL'))],
        frameColor: '#f8fafc',
        accentColor: '#38bdf8',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'iMessage Penutup',
        variant: 'imessage',
        x: sx + 120,
        y: 1038,
        width: 410,
        height: 76,
        rotation: 0,
        zIndex: 56,
        opacity: 1,
        title: pack.chatLines[0],
        subtitle: '',
        dateText: '23:59',
        bgColor: '#007aff',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      } as WidgetElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'macOS Dock Penutup',
        variant: 'macos-dock',
        x: sx + 265,
        y: 1185,
        width: 550,
        height: 86,
        rotation: 0,
        zIndex: 58,
        opacity: 1,
        title: '',
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(245, 247, 250, 0.82)',
        textColor: '#18181b',
        accentColor: '#007aff',
      } as WidgetElement);
      continue;
    }

    // 4 rotating OS-Desktop slide patterns
    const pattern = (s - 1) % 4;
    if (pattern === 0) {
      // Finder Gallery + Twin Clean Cards + iMessage + Dock
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `macOS Galeri Slide ${s + 1}`,
        variant: 'macos-window',
        gridLayout: 'bento-5',
        x: sx + 185,
        y: 132,
        width: 785,
        height: 575,
        rotation: -0.8,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
        ],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: `Photos / Folder ${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `iOS Pill ${s + 1}`,
        variant: 'ios-pill',
        x: sx + 545,
        y: 38,
        width: 455,
        height: 76,
        rotation: 0,
        zIndex: 55,
        opacity: 1,
        title: 'Photo Saved',
        subtitle: `Synced to Archive Slide ${s + 1}`,
        dateText: 'now',
        bgColor: 'rgba(18, 20, 26, 0.88)',
        textColor: '#f8fafc',
        accentColor: pickAccent(s),
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Kiri ${s + 1}`,
        variant: 'plain-rounded',
        x: sx + 64,
        y: 745,
        width: 460,
        height: 430,
        rotation: -2.2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SNAP'))],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Seam ${s + 1}`,
        variant: 'plain-rounded',
        x: hasNext ? sx + 665 : sx + 565,
        y: 750,
        width: 470,
        height: 445,
        rotation: 2.0,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
        frameColor: '#f8fafc',
        accentColor: '#38bdf8',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Chat Bubble ${s + 1}`,
        variant: 'imessage',
        x: sx + 145,
        y: 1218,
        width: 390,
        height: 74,
        rotation: 0,
        zIndex: 56,
        opacity: 1,
        title: pack.chatLines[s % pack.chatLines.length],
        subtitle: '',
        dateText: '19:42',
        bgColor: '#007aff',
        textColor: '#ffffff',
        accentColor: '#60a5fa',
      } as WidgetElement);
    } else if (pattern === 1) {
      // iPhone Camera Roll + Dual Stacked Cards + Spotify
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `iPhone Roll ${s + 1}`,
        variant: 'phone-mockup',
        x: sx + 110,
        y: 108,
        width: 445,
        height: 870,
        rotation: -1.4,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
        ],
        frameColor: '#141518',
        accentColor: '#38bdf8',
        caption: 'Camera Roll',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Kanan Atas ${s + 1}`,
        variant: 'plain-rounded',
        x: sx + 592,
        y: 120,
        width: 430,
        height: 470,
        rotation: 2.2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SNAP'))],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `AirDrop Seam ${s + 1}`,
        variant: 'airdrop',
        x: hasNext ? sx + 665 : sx + 585,
        y: 642,
        width: 455,
        height: 550,
        rotation: -2.0,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
        frameColor: 'rgba(250, 251, 253, 0.96)',
        accentColor: '#007aff',
        caption: 'AirDrop',
        subCaption: '"iPhone" wants to share a photo.',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Spotify ${s + 1}`,
        variant: 'spotify',
        x: sx + 96,
        y: 1035,
        width: 500,
        height: 145,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: pack.soundtracks[s % pack.soundtracks.length].title,
        subtitle: pack.soundtracks[s % pack.soundtracks.length].subtitle,
        dateText: '02:05 / 03:40',
        bgColor: 'rgba(18, 20, 26, 0.92)',
        textColor: '#f8fafc',
        accentColor: '#22c55e',
      } as WidgetElement);
    } else if (pattern === 2) {
      // AirDrop Hero + macOS Gallery Bottom + iMessage
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `AirDrop Hero ${s + 1}`,
        variant: 'airdrop',
        x: sx + 120,
        y: 92,
        width: 450,
        height: 540,
        rotation: -2.0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('AIRDROP'))],
        frameColor: 'rgba(250, 251, 253, 0.96)',
        accentColor: '#007aff',
        caption: 'AirDrop',
        subCaption: '"Camera Roll" wants to share a photo.',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Kanan ${s + 1}`,
        variant: 'plain-rounded',
        x: sx + 605,
        y: 120,
        width: 420,
        height: 495,
        rotation: 2.5,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SNAP'))],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `macOS Bawah ${s + 1}`,
        variant: 'macos-window',
        gridLayout: 'bento-5',
        x: hasNext ? sx + 195 : sx + 120,
        y: 678,
        width: 795,
        height: 560,
        rotation: 0.8,
        zIndex: 38,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GALLERY')),
        ],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: 'Photos / Highlights 2026',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Focus Reticle ${s + 1}`,
        variant: 'focus-bracket',
        x: sx + 895,
        y: 42,
        width: 110,
        height: 110,
        rotation: 0,
        zIndex: 62,
        opacity: 0.88,
        color: '#f8fafc',
        ornamentTier: 'rich',
      } as StickerElement);
    } else {
      // Twin Clean Cards Left + iPhone Roll Right + Floating Dock
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Atas Kiri ${s + 1}`,
        variant: 'plain-rounded',
        x: sx + 100,
        y: 96,
        width: 445,
        height: 490,
        rotation: -2.0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SNAP'))],
        frameColor: '#f8fafc',
        accentColor: '#007aff',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Kartu Bawah Kiri ${s + 1}`,
        variant: 'plain-rounded',
        x: sx + 105,
        y: 632,
        width: 450,
        height: 475,
        rotation: 1.8,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickSq(), slotTag('SNAP'))],
        frameColor: '#f8fafc',
        accentColor: '#38bdf8',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `iPhone Roll Kanan ${s + 1}`,
        variant: 'phone-mockup',
        x: sx + 595,
        y: 135,
        width: 435,
        height: 880,
        rotation: 1.4,
        zIndex: 36,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('PHONE')),
        ],
        frameColor: '#141518',
        accentColor: '#007aff',
        caption: 'Favorites',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `macOS Dock ${s + 1}`,
        variant: 'macos-dock',
        x: sx + 265,
        y: 1185,
        width: 530,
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
    }
  }
}

// ============================================================================
// 2. STREET DUMP & DIGICAM — 100% Exclusive Pocket-Cam & Street Tape World
// Exclusive frames: digicam, photobooth, crt-monitor, mini-grid
// Exclusive widgets: camera-hud, starburst-badge, micro-callout
// Exclusive stickers: chalk-question, wavy-contour, organic-blob-outline, wind-puffs, art-peace-hand, mascot-long-dog
// ============================================================================
function buildStreetWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickSq, pickCap, pickCallout, pickAccent, pickTape, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;

    if (s === 0) {
      // COVER: Kinetic Street Cover (Syne Outlined Title + Photoism 4-Cut + Digicam Seam + Camera HUD)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Street Cover',
        variant: 'outlined-bubble',
        content: pack.headlines[0] || 'RAW DUMP 20',
        x: sx + 54,
        y: 48,
        width: 720,
        height: 185,
        rotation: -1.8,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 88,
        fontWeight: 800,
        color: '#f8fafc',
        strokeColor: '#111318',
        align: 'left',
        lineHeight: 0.96,
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Photoism Cover 4-Cut',
        variant: 'photobooth',
        x: sx + 56,
        y: 262,
        width: 305,
        height: 1010,
        rotation: -1.6,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
        ],
        frameColor: '#141518',
        accentColor: '#fde047',
        caption: 'PHOTOISM · 26',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Grid Street Cover',
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: sx + 405,
        y: 268,
        width: 560,
        height: 515,
        rotation: 1.8,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
        ],
        frameColor: '#f4f2ec',
        accentColor: '#ef4444',
        caption: 'CAMERA ROLL',
        tapeStyle: 'top-corners',
        tapeColor: pickTape(0),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Digicam Lintas 1→2',
        variant: 'digicam',
        x: hasNext ? sx + 560 : sx + 410,
        y: 830,
        width: 590,
        height: 375,
        rotation: -3.0,
        zIndex: 44,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('DIGICAM'))],
        frameColor: '#cbd5e1',
        accentColor: '#ef4444',
        caption: 'REC',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Camera HUD Cover',
        variant: 'camera-hud',
        x: sx + 405,
        y: 1228,
        width: 470,
        height: 78,
        rotation: 0,
        zIndex: 55,
        opacity: 1,
        title: 'RAW DIGICAM',
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(15, 16, 20, 0.86)',
        textColor: '#ffffff',
        accentColor: '#fde047',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Tangan Peace Street',
        variant: 'art-peace-hand',
        x: sx + 820,
        y: 52,
        width: 185,
        height: 185,
        rotation: 8,
        zIndex: 64,
        opacity: 0.96,
        color: '#ffffff',
        secondaryColor: '#fde047',
        ornamentTier: 'rich',
      } as StickerElement);
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Retro CRT + Dual Grid + Starburst + Camera HUD
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Street',
        variant: 'outlined-bubble',
        content: 'END OF TAPE',
        x: sx + 74,
        y: 58,
        width: 932,
        height: 130,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 84,
        fontWeight: 800,
        color: '#fde047',
        strokeColor: '#111318',
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'CRT Monitor Penutup',
        variant: 'crt-monitor',
        x: sx + 66,
        y: 225,
        width: 495,
        height: 505,
        rotation: -2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('CRT'))],
        frameColor: '#d6cfc0',
        accentColor: '#34d399',
        caption: 'CRT-98 · END',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Grid Penutup Street',
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: sx + 590,
        y: 235,
        width: 430,
        height: 490,
        rotation: 2,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
        ],
        frameColor: '#f4f2ec',
        accentColor: '#ef4444',
        caption: 'BEST CUTS',
        tapeStyle: 'top-center',
        tapeColor: pickTape(1),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Digicam Finale',
        variant: 'digicam',
        x: sx + 225,
        y: 785,
        width: 630,
        height: 395,
        rotation: 1.5,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('FINAL'))],
        frameColor: '#cbd5e1',
        accentColor: '#ef4444',
        caption: 'SAVED',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Camera HUD Finale',
        variant: 'camera-hud',
        x: sx + 305,
        y: 1218,
        width: 470,
        height: 78,
        rotation: 0,
        zIndex: 55,
        opacity: 1,
        title: `VOL. ${slideCount} COMPLETE`,
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(15, 16, 20, 0.88)',
        textColor: '#ffffff',
        accentColor: '#fde047',
      } as WidgetElement);
      continue;
    }

    const pattern = (s - 1) % 3;
    if (pattern === 0) {
      // Street Strip 1x4 Left + CRT Monitor Top-Right + Digicam Bottom-Right + Starburst
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Strip Vertikal ${s + 1}`,
        variant: 'mini-grid',
        gridLayout: '1x4',
        x: sx + 125,
        y: 74,
        width: 285,
        height: 1185,
        rotation: 0,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
          makeSlot(nextId('slot'), pickSq(), slotTag('STRIP')),
        ],
        frameColor: '#f4f2ec',
        accentColor: pickAccent(s),
        caption: 'FRAMES 01–04',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `CRT Monitor ${s + 1}`,
        variant: 'crt-monitor',
        x: sx + 455,
        y: 105,
        width: 555,
        height: 555,
        rotation: 2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('CRT'))],
        frameColor: '#d6cfc0',
        accentColor: '#34d399',
        caption: 'CRT-98 · ARCHIVE',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Digicam Seam ${s + 1}`,
        variant: 'digicam',
        x: hasNext ? sx + 530 : sx + 445,
        y: 745,
        width: 600,
        height: 385,
        rotation: -2.6,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('DIGICAM'))],
        frameColor: '#cbd5e1',
        accentColor: '#ef4444',
        caption: 'REC',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Badge Starburst ${s + 1}`,
        variant: 'starburst-badge',
        x: sx + 745,
        y: 1145,
        width: 245,
        height: 138,
        rotation: -4,
        zIndex: 61,
        opacity: 1,
        title: pickCap(),
        subtitle: 'RAW DUMP',
        dateText: '',
        bgColor: '#fde047',
        textColor: '#dc2626',
        accentColor: '#141518',
        ornamentTier: 'rich',
      } as WidgetElement);
    } else if (pattern === 1) {
      // Photoism 4-Cut + 2x2 Grid + Highlighter Street Strip + Callout
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Label Street ${s + 1}`,
        variant: 'highlighter',
        content: `${pickCap()} · 15:40`,
        x: sx + 125,
        y: 52,
        width: 440,
        height: 62,
        rotation: -1.5,
        zIndex: 60,
        opacity: 1,
        fontFamily: theme.monoFont,
        fontSize: 23,
        fontWeight: 700,
        color: '#ffffff',
        bgColor: 'rgba(18, 20, 26, 0.9)',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Grid 2×2 Street ${s + 1}`,
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: sx + 125,
        y: 145,
        width: 550,
        height: 555,
        rotation: -1.6,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
        ],
        frameColor: '#f4f2ec',
        accentColor: pickAccent(s),
        caption: 'CAMERA ROLL',
        tapeStyle: 'top-corners',
        tapeColor: pickTape(s),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Photoism Kanan ${s + 1}`,
        variant: 'photobooth',
        x: sx + 718,
        y: 92,
        width: 305,
        height: 1085,
        rotation: 1.8,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOTH')),
        ],
        frameColor: '#141518',
        accentColor: '#fde047',
        caption: 'PHOTOISM',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Digicam Bawah ${s + 1}`,
        variant: 'digicam',
        x: sx + 110,
        y: 760,
        width: 575,
        height: 370,
        rotation: 2.0,
        zIndex: 38,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('DIGICAM'))],
        frameColor: '#cbd5e1',
        accentColor: '#ef4444',
        caption: 'REC',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Callout Street ${s + 1}`,
        variant: 'micro-callout',
        x: sx + 225,
        y: 1165,
        width: 245,
        height: 130,
        rotation: -2,
        zIndex: 63,
        opacity: 1,
        title: pickCallout(),
        subtitle: '',
        dateText: '',
        bgColor: 'transparent',
        textColor: '#ffffff',
        accentColor: '#93e5f8',
        arrowDir: 'up-left',
        ornamentTier: 'rich',
      } as WidgetElement);
    } else {
      // Twin 2x2 Mini-Grids + CRT Monitor + Chalk Doodle
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Grid Atas ${s + 1}`,
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: sx + 74,
        y: 96,
        width: 475,
        height: 505,
        rotation: -2.0,
        zIndex: 30,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
        ],
        frameColor: '#f4f2ec',
        accentColor: pickAccent(s),
        caption: `ROLL #${String(s + 1).padStart(2, '0')}`,
        tapeStyle: 'top-center',
        tapeColor: pickTape(s),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `CRT Kanan Atas ${s + 1}`,
        variant: 'crt-monitor',
        x: sx + 575,
        y: 110,
        width: 460,
        height: 475,
        rotation: 2.2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('CRT'))],
        frameColor: '#d6cfc0',
        accentColor: '#34d399',
        caption: 'MONITOR 98',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Grid Bawah ${s + 1}`,
        variant: 'mini-grid',
        gridLayout: '2x2',
        x: sx + 85,
        y: 660,
        width: 475,
        height: 505,
        rotation: 1.6,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickSq(), slotTag('GRID')),
        ],
        frameColor: '#18181b',
        accentColor: '#fde047',
        caption: 'NIGHT SHOT',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Camera HUD ${s + 1}`,
        variant: 'camera-hud',
        x: sx + 590,
        y: 720,
        width: 440,
        height: 80,
        rotation: 0,
        zIndex: 54,
        opacity: 1,
        title: 'ISO 400 · RAW',
        subtitle: '',
        dateText: '',
        bgColor: 'rgba(15, 16, 20, 0.88)',
        textColor: '#ffffff',
        accentColor: '#fde047',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Spidol ?! ${s + 1}`,
        variant: 'chalk-question',
        x: sx + 665,
        y: 865,
        width: 155,
        height: 155,
        rotation: 8,
        zIndex: 63,
        opacity: 0.94,
        color: '#93e5f8',
        ornamentTier: 'rich',
      } as StickerElement);
    }
  }
}

// ============================================================================
// 3. ANALOG FILM ARCHIVE — 100% Exclusive 35mm Darkroom & Field Travel World
// Exclusive frames: filmstrip, spiral-notebook, postage-stamp, postcard, airplane-window
// Exclusive widgets: ticket-stub
// Exclusive stickers: brass-clip, date-stamp, dotted-star-trail, chalk-rays, mascot-oneline-cat
// ============================================================================
function buildArchiveWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickCap, pickQuote, pickAccent, push } = ctx;

  let s = 0;
  while (s < slideCount) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;

    if (s === 0) {
      // COVER: Editorial 35mm Filmstrip Cover (Instrument Serif + Airplane Window + Filmstrip + Postcard)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Archive Cover',
        variant: 'standard',
        content: pack.headlines[0] || 'STILL FRAMES',
        x: sx + 58,
        y: 44,
        width: 960,
        height: 132,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 112,
        fontWeight: 600,
        color: '#f5f1e8',
        strokeColor: 'rgba(18,16,12,0.58)',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Jendela Pesawat Cover',
        variant: 'airplane-window',
        x: sx + 62,
        y: 215,
        width: 390,
        height: 545,
        rotation: -1.8,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('WINDOW'))],
        frameColor: '#e2e8f0',
        accentColor: '#d97706',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      const q0 = pickQuote();
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Postcard Cover',
        variant: 'postcard',
        x: sx + 482,
        y: 235,
        width: 550,
        height: 365,
        rotation: 2.0,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('POSTCARD'))],
        frameColor: '#f5f1e8',
        accentColor: '#1c1b18',
        caption: q0.title,
        subCaption: q0.text,
        captionFont: theme.bodyFont,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: '35mm Filmstrip Cover',
        variant: 'filmstrip',
        gridLayout: 'horizontal-4',
        x: hasNext ? sx + 88 : sx + 58,
        y: 830,
        width: hasNext ? 1055 : 964,
        height: 335,
        rotation: -1.2,
        zIndex: 44,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
        ],
        frameColor: '#141518',
        accentColor: '#d97706',
        caption: 'KODAK GOLD 200 · ROLL 01',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Date Stamp Cover',
        variant: 'date-stamp',
        x: sx + 695,
        y: 1218,
        width: 280,
        height: 60,
        rotation: 0,
        zIndex: 62,
        opacity: 0.92,
        color: '#ff7b29',
      } as StickerElement);
      s += 1;
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Archival Postage Stamp Trio + Postcard + Boarding Pass Ticket
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Teks Lengkung Archive',
        variant: 'curved-arch',
        content: 'UNTIL WE MEET AGAIN · END OF 35MM ROLL',
        x: sx + 85,
        y: 48,
        width: 910,
        height: 185,
        rotation: 0,
        zIndex: 63,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 38,
        fontWeight: 600,
        color: '#f5f1e8',
        align: 'center',
        curveStrength: 70,
      } as TextElement);

      for (let k = 0; k < 3; k++) {
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: `Prangko Finale ${k + 1}`,
          variant: 'postage-stamp',
          x: sx + 48 + k * 338,
          y: 255 + (k === 1 ? -18 : 10),
          width: 312,
          height: 365,
          rotation: k === 0 ? -3.5 : k === 2 ? 3.5 : 0.6,
          zIndex: 32 + k,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
          frameColor: '#f5f1e8',
          accentColor: '#1c1b18',
          caption: `ROLL 0${k + 1}`,
          showShadow: true,
        } as PhotoFrameElement);
      }

      const qEnd = pickQuote();
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Postcard Finale',
        variant: 'postcard',
        x: sx + 165,
        y: 668,
        width: 750,
        height: 340,
        rotation: -0.8,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('POSTCARD'))],
        frameColor: '#f5f1e8',
        accentColor: '#4d6b53',
        caption: qEnd.title,
        subCaption: qEnd.text,
        captionFont: theme.bodyFont,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Boarding Pass Penutup',
        variant: 'ticket-stub',
        x: sx + 165,
        y: 1055,
        width: 750,
        height: 215,
        rotation: 0.8,
        zIndex: 48,
        opacity: 1,
        title: `ARCHIVE COMPLETE · VOL. ${slideCount}`,
        subtitle: '35MM FILM ROLL DEVELOPED · SAVE FOR LATER',
        dateText: `SLIDE ${slideCount}/${slideCount} · 2026`,
        bgColor: '#f5f1e8',
        textColor: '#1c1b18',
        accentColor: '#d97706',
      } as WidgetElement);
      s += 1;
      continue;
    }

    // Alternate: 2-Slide Spiral Notebook Spread vs Stamp/Postcard/Filmstrip/Window pages
    const rem = slideCount - 1 - s;
    if (s % 4 === 1 && rem >= 2) {
      const seamX = (s + 1) * SLIDE_WIDTH;
      const q = pickQuote();

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Buku Spiral ${s + 1}–${s + 2}`,
        variant: 'spiral-notebook',
        x: seamX - 555,
        y: 350,
        width: 1110,
        height: 675,
        rotation: -0.8,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK')),
        ],
        frameColor: '#f5f1e8',
        accentColor: '#d97706',
        caption: pickCap(),
        subCaption: q.title,
        captionFont: theme.monoFont,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Prangko Spread Kiri ${s + 1}`,
        variant: 'postage-stamp',
        x: sx + 74,
        y: 74,
        width: 345,
        height: 390,
        rotation: -3.2,
        zIndex: 30,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
        frameColor: '#f5f1e8',
        accentColor: '#1c1b18',
        caption: 'AIR MAIL',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Prangko Spread Bawah ${s + 1}`,
        variant: 'postage-stamp',
        x: sx + 82,
        y: 880,
        width: 340,
        height: 385,
        rotation: 3.5,
        zIndex: 38,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
        frameColor: '#f5f1e8',
        accentColor: '#4d6b53',
        caption: 'ARCHIVE',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Jendela Spread Kanan ${s + 2}`,
        variant: 'airplane-window',
        x: seamX + 610,
        y: 112,
        width: 395,
        height: 550,
        rotation: 2.0,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('WINDOW'))],
        frameColor: '#e2e8f0',
        accentColor: '#d97706',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Tiket Spread ${s + 2}`,
        variant: 'ticket-stub',
        x: seamX + 345,
        y: 1068,
        width: 655,
        height: 210,
        rotation: -1.2,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `CH. ${String(s + 1).padStart(2, '0')} · 2026`,
        bgColor: '#f5f1e8',
        textColor: '#1c1b18',
        accentColor: '#4d6b53',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Klip Kuningan ${s + 1}`,
        variant: 'brass-clip',
        x: sx + 175,
        y: 18,
        width: 145,
        height: 135,
        rotation: -3,
        zIndex: 62,
        opacity: 1,
        color: '#d4af37',
        ornamentTier: 'rich',
      } as StickerElement);

      s += 2;
      continue;
    }

    const q = pickQuote();
    if (s % 2 === 0) {
      // Stamp Archive + Postcard + Horizontal 35mm Filmstrip
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Prangko Kiri ${s + 1}`,
        variant: 'postage-stamp',
        x: sx + 74,
        y: 72,
        width: 345,
        height: 395,
        rotation: -3.0,
        zIndex: 30,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
        frameColor: '#f5f1e8',
        accentColor: '#1c1b18',
        caption: `AIR MAIL · ${s + 1}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Postcard Kanan ${s + 1}`,
        variant: 'postcard',
        x: sx + 455,
        y: 86,
        width: 565,
        height: 375,
        rotation: 1.8,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('POSTCARD'))],
        frameColor: '#f5f1e8',
        accentColor: pickAccent(s),
        caption: q.title,
        subCaption: q.text,
        captionFont: theme.bodyFont,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Filmstrip 35mm ${s + 1}`,
        variant: 'filmstrip',
        gridLayout: 'horizontal-4',
        x: hasNext ? sx + 88 : sx + 54,
        y: 545,
        width: hasNext ? 1055 : 972,
        height: 335,
        rotation: -1.4,
        zIndex: 44,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('35MM')),
        ],
        frameColor: '#141518',
        accentColor: '#d97706',
        caption: `KODAK 400 · ROLL ${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Tiket Archive ${s + 1}`,
        variant: 'ticket-stub',
        x: sx + 78,
        y: 985,
        width: 625,
        height: 215,
        rotation: 1.2,
        zIndex: 48,
        opacity: 1,
        title: pickCap(),
        subtitle: q.text,
        dateText: `FRAME ${String(s + 1).padStart(2, '0')} · 2026`,
        bgColor: '#f5f1e8',
        textColor: '#1c1b18',
        accentColor: '#d97706',
      } as WidgetElement);
    } else {
      // Airplane Window + Vertical 35mm Filmstrip + Postage Stamp
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Jendela Transit ${s + 1}`,
        variant: 'airplane-window',
        x: sx + 96,
        y: 96,
        width: 440,
        height: 610,
        rotation: -1.6,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('WINDOW'))],
        frameColor: '#e2e8f0',
        accentColor: '#d97706',
        caption: '',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Filmstrip Vertikal ${s + 1}`,
        variant: 'filmstrip',
        gridLayout: 'horizontal-3',
        x: sx + 605,
        y: 86,
        width: 390,
        height: 1145,
        rotation: 1.5,
        zIndex: 36,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickLand(), slotTag('35MM')),
          makeSlot(nextId('slot'), pickLand(), slotTag('35MM')),
        ],
        frameColor: '#141518',
        accentColor: '#d97706',
        caption: '35MM',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Prangko Transit ${s + 1}`,
        variant: 'postage-stamp',
        x: sx + 125,
        y: 775,
        width: 395,
        height: 445,
        rotation: 2.8,
        zIndex: 38,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('STAMP'))],
        frameColor: '#f5f1e8',
        accentColor: '#4d6b53',
        caption: 'TRANSIT · 26',
        showShadow: true,
      } as PhotoFrameElement);
    }
    s += 1;
  }
}

// ============================================================================
// 4. CULTURE ZINE DUMP — 100% Exclusive Punk-Editorial Cut & Paste Print World
// Exclusive frames: torn-photo, polaroid (+ scissor-poly cutout)
// Exclusive widgets: receipt, book-quote, sticky-note
// Exclusive stickers: checker-strip, barcode-tag, binder-clip, star-doodle, art-star-walker
// ============================================================================
function buildZineWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickCap, pickQuote, pickAccent, pickTape, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;
    const q = pickQuote();

    if (s === 0) {
      // COVER: Punk-Editorial Zine (Ransom-Note Headline + Torn Photo Hero + Scissor-Poly Cutout + Thermal Receipt!)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Cover Zine',
        variant: 'ransom-note',
        content: pack.headlines[0] || 'PHOTO DUMP',
        x: sx + 48,
        y: 52,
        width: 980,
        height: 145,
        rotation: -1.4,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 66,
        fontWeight: 700,
        color: '#141518',
        align: 'left',
        seed: 701,
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Torn Hero Cover',
        variant: 'torn-photo',
        x: sx + 54,
        y: 235,
        width: 555,
        height: 620,
        rotation: -2.4,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ZINE'))],
        frameColor: '#f4efe6',
        accentColor: '#dc2626',
        caption: '',
        tornSeed: 109,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Struk Cover Zine',
        variant: 'receipt',
        x: sx + 648,
        y: 235,
        width: 365,
        height: 550,
        rotation: 2.2,
        zIndex: 38,
        opacity: 1,
        title: pack.receipts[0].title,
        subtitle: pack.receipts[0].subtitle,
        dateText: 'ISSUE 20 · 2026',
        bgColor: '#faf8f2',
        textColor: '#18181b',
        accentColor: '#dc2626',
        items: pack.receipts[0].items,
        showBinderClip: true,
        seed: 202,
      } as WidgetElement);

      push({
        id: nextId('cut'),
        kind: 'cutout',
        name: 'Guntingan Cover Zine',
        x: sx + 68,
        y: 895,
        width: 390,
        height: 405,
        rotation: 3.5,
        zIndex: 42,
        opacity: 1,
        mediaId: pickSq(),
        outlineStyle: 'solid-white',
        outlineColor: '#f7f4ee',
        outlineWidth: 11,
        shapeMask: 'scissor-poly',
        shadow: true,
        seed: 311,
        filter: 'none',
      } as CutoutElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Polaroid Seam Zine 1→2',
        variant: 'polaroid',
        x: hasNext ? sx + 645 : sx + 520,
        y: 815,
        width: 445,
        height: 495,
        rotation: -3.2,
        zIndex: 44,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickSq(), slotTag('ZINE'))],
        frameColor: '#f7f4ee',
        accentColor: '#dc2626',
        caption: pickCap(),
        captionFont: theme.monoFont,
        tapeStyle: 'top-center',
        tapeColor: pickTape(0),
        showShadow: true,
      } as PhotoFrameElement);

      if (hasNext) {
        push({
          id: nextId('stk'),
          kind: 'sticker',
          name: 'Pita Kotak Zine 1→2',
          variant: 'checker-strip',
          x: sx + SLIDE_WIDTH - 24,
          y: 0,
          width: 48,
          height: 1350,
          rotation: 0,
          zIndex: 24,
          opacity: 0.9,
          color: '#141518',
          secondaryColor: '#f4efe6',
        } as StickerElement);
      }
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Zine Signoff (Ransom-Note + Polaroid Fan + Book Quote + Barcode)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Zine',
        variant: 'ransom-note',
        content: 'END OF ISSUE',
        x: sx + 74,
        y: 62,
        width: 932,
        height: 140,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 62,
        fontWeight: 700,
        color: '#141518',
        align: 'center',
        seed: 999,
      } as TextElement);

      for (let k = 0; k < 3; k++) {
        push({
          id: nextId('frame'),
          kind: 'photoFrame',
          name: `Polaroid Finale Zine ${k + 1}`,
          variant: 'polaroid',
          x: sx + 34 + k * 336,
          y: 258 + (k === 1 ? -16 : 14),
          width: 344,
          height: 415,
          rotation: k === 0 ? -5.5 : k === 2 ? 5.5 : 0.8,
          zIndex: 32 + k,
          opacity: 1,
          slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FINALE'))],
          frameColor: '#f7f4ee',
          accentColor: pickAccent(k),
          caption: k === 2 ? 'NEXT ISSUE →' : pickCap(),
          captionFont: theme.monoFont,
          tapeStyle: 'top-center',
          tapeColor: pickTape(k),
          showShadow: true,
        } as PhotoFrameElement);
      }

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Kutipan Buku Finale',
        variant: 'book-quote',
        x: sx + 82,
        y: 748,
        width: 560,
        height: 315,
        rotation: -1.8,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: 'p. 20',
        bgColor: '#f2ece0',
        textColor: '#1f1d1a',
        accentColor: '#dc2626',
      } as WidgetElement);

      push({
        id: nextId('cut'),
        kind: 'cutout',
        name: 'Guntingan Finale',
        x: sx + 670,
        y: 735,
        width: 355,
        height: 375,
        rotation: 4,
        zIndex: 44,
        opacity: 1,
        mediaId: pickSq(),
        outlineStyle: 'solid-white',
        outlineColor: '#f7f4ee',
        outlineWidth: 11,
        shapeMask: 'scissor-poly',
        shadow: true,
        seed: 888,
        filter: 'none',
      } as CutoutElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Barcode Finale',
        variant: 'barcode-tag',
        x: sx + 435,
        y: 1180,
        width: 220,
        height: 84,
        rotation: 0,
        zIndex: 58,
        opacity: 0.96,
        color: '#18181b',
      } as StickerElement);
      continue;
    }

    const pattern = (s - 1) % 3;
    if (pattern === 0) {
      // Torn Photo Trio + Sticky Note + Book Quote
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Torn Kiri Atas ${s + 1}`,
        variant: 'torn-photo',
        x: sx + 74,
        y: 78,
        width: 485,
        height: 495,
        rotation: -2.6,
        zIndex: 30,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickSq(), slotTag('TORN'))],
        frameColor: '#f4efe6',
        accentColor: '#dc2626',
        caption: '',
        tornSeed: s * 37 + 11,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Polaroid Kanan Atas ${s + 1}`,
        variant: 'polaroid',
        x: sx + 595,
        y: 92,
        width: 420,
        height: 500,
        rotation: 3.2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ZINE'))],
        frameColor: '#f7f4ee',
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
        name: `Torn Bawah Kiri ${s + 1}`,
        variant: 'torn-photo',
        x: sx + 68,
        y: 635,
        width: 495,
        height: 550,
        rotation: 2.0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('TORN'))],
        frameColor: '#f4efe6',
        accentColor: '#1d4ed8',
        caption: '',
        tornSeed: s * 41 + 29,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Kutipan Buku ${s + 1}`,
        variant: 'book-quote',
        x: sx + 592,
        y: 660,
        width: 430,
        height: 295,
        rotation: -2.2,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `p. ${s + 1}`,
        bgColor: '#f2ece0',
        textColor: '#1f1d1a',
        accentColor: '#dc2626',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Barcode ${s + 1}`,
        variant: 'barcode-tag',
        x: sx + 740,
        y: 1025,
        width: 215,
        height: 82,
        rotation: -4,
        zIndex: 55,
        opacity: 0.95,
        color: '#18181b',
      } as StickerElement);
    } else if (pattern === 1) {
      // Polaroid Pair + Scissor-Poly Cutout + Thermal Receipt
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Polaroid Kiri ${s + 1}`,
        variant: 'polaroid',
        x: sx + 74,
        y: 86,
        width: 445,
        height: 525,
        rotation: -3.2,
        zIndex: 30,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ZINE'))],
        frameColor: '#f7f4ee',
        accentColor: pickAccent(s),
        caption: pickCap(),
        captionFont: theme.monoFont,
        tapeStyle: 'top-center',
        tapeColor: pickTape(s),
        showShadow: true,
      } as PhotoFrameElement);

      const rec = pack.receipts[s % pack.receipts.length];
      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Struk Zine ${s + 1}`,
        variant: 'receipt',
        x: sx + 600,
        y: 78,
        width: 395,
        height: 560,
        rotation: 2.0,
        zIndex: 38,
        opacity: 1,
        title: rec.title,
        subtitle: rec.subtitle,
        dateText: `DEC 2026 · #0${s + 1}`,
        bgColor: '#faf8f2',
        textColor: '#18181b',
        accentColor: '#dc2626',
        items: rec.items,
        showBinderClip: true,
        seed: s * 53 + 19,
      } as WidgetElement);

      push({
        id: nextId('cut'),
        kind: 'cutout',
        name: `Guntingan Zine ${s + 1}`,
        x: sx + 78,
        y: 678,
        width: 440,
        height: 470,
        rotation: 2.8,
        zIndex: 36,
        opacity: 1,
        mediaId: pickSq(),
        outlineStyle: 'solid-white',
        outlineColor: '#f7f4ee',
        outlineWidth: 11,
        shapeMask: 'scissor-poly',
        shadow: true,
        seed: s * 61 + 5,
        filter: 'none',
      } as CutoutElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Polaroid Seam ${s + 1}`,
        variant: 'polaroid',
        x: hasNext ? sx + 625 : sx + 565,
        y: 705,
        width: 435,
        height: 505,
        rotation: -2.8,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('SEAM'))],
        frameColor: '#f7f4ee',
        accentColor: '#1d4ed8',
        caption: pickCap(),
        captionFont: theme.monoFont,
        tapeStyle: 'top-center',
        tapeColor: pickTape(s + 1),
        showShadow: true,
      } as PhotoFrameElement);
    } else {
      // Ransom Header + 3 Editorial Torn & Polaroid Cards + Archive Memo Sticky
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Ransom Subhead ${s + 1}`,
        variant: 'ransom-note',
        content: pickCap(),
        x: sx + 78,
        y: 56,
        width: 660,
        height: 115,
        rotation: -1,
        zIndex: 60,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 52,
        fontWeight: 700,
        color: '#141518',
        align: 'left',
        seed: s * 73 + 9,
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Torn Wall ${s + 1}`,
        variant: 'torn-photo',
        x: sx + 74,
        y: 215,
        width: 520,
        height: 520,
        rotation: -2.0,
        zIndex: 30,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickSq(), slotTag('TORN'))],
        frameColor: '#f4efe6',
        accentColor: '#dc2626',
        caption: '',
        tornSeed: s * 47 + 3,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Polaroid Wall ${s + 1}`,
        variant: 'polaroid',
        x: sx + 625,
        y: 235,
        width: 405,
        height: 495,
        rotation: 2.6,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ZINE'))],
        frameColor: '#f7f4ee',
        accentColor: '#1d4ed8',
        caption: pickCap(),
        captionFont: theme.monoFont,
        tapeStyle: 'top-center',
        tapeColor: pickTape(s),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Memo Zine ${s + 1}`,
        variant: 'sticky-note',
        x: sx + 94,
        y: 805,
        width: 395,
        height: 365,
        rotation: -2.5,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `LOG #${String(s + 1).padStart(2, '0')}`,
        bgColor: '#f3efe6',
        textColor: '#18181b',
        accentColor: '#dc2626',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Torn Bawah Kanan ${s + 1}`,
        variant: 'torn-photo',
        x: sx + 530,
        y: 785,
        width: 490,
        height: 470,
        rotation: 1.8,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('TORN'))],
        frameColor: '#f4efe6',
        accentColor: '#dc2626',
        caption: '',
        tornSeed: s * 59 + 13,
        showShadow: true,
      } as PhotoFrameElement);
    }
  }
}

// ============================================================================
// 5. ATELIER MONOLITH GALLERY (NEW) — Quiet Luxury Museum Exhibition World
// Exclusive frames: museum-mat, arch-niche, folio-plate
// Exclusive widgets: gallery-placard
// Exclusive stickers: brass-rule, museum-seal
// ============================================================================
function buildMonolithWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickCap, pickQuote, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;
    // Obsidian & Brushed Brass Nocturne: EVERY slide is a seductive dark museum gallery with champagne ink & brass rules!
    const inkColor = '#f0e7d6';
    const brassColor = '#cca967';
    // Deep smoked espresso mats across gallery, with spotlight champagne limestone plates on every 4th slide for dramatic contrast
    const plateBg = s % 4 === 2 ? '#ece3d4' : '#24201c';
    const placardBg = '#211d19';
    const q = pickQuote();

    if (s === 0) {
      // COVER: Nocturnal Exhibition Opening (Obsidian + Giant Brushed-Brass 01 + Champagne Serif + Arch Niche + Dark Placard)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Numeral Cover Monolith',
        variant: 'editorial-numeral',
        content: '01',
        x: sx + 68,
        y: 62,
        width: 220,
        height: 155,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 138,
        fontWeight: 500,
        color: brassColor,
        strokeColor: brassColor,
        align: 'left',
      } as TextElement);

      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Pameran Monolith',
        variant: 'standard',
        content: pack.headlines[0] || 'EXHIBITION 20',
        x: sx + 68,
        y: 235,
        width: 520,
        height: 145,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 78,
        fontWeight: 600,
        color: inkColor,
        align: 'left',
        lineHeight: 0.98,
      } as TextElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Garis Kuningan Cover',
        variant: 'brass-rule',
        x: sx + 68,
        y: 382,
        width: 390,
        height: 44,
        rotation: 0,
        zIndex: 60,
        opacity: 0.92,
        color: brassColor,
      } as StickerElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Plakat Galeri Cover',
        variant: 'gallery-placard',
        x: sx + 68,
        y: 445,
        width: 425,
        height: 315,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `VOL. ${slideCount} · 2026`,
        bgColor: placardBg,
        textColor: inkColor,
        accentColor: brassColor,
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Arch Niche Cover',
        variant: 'arch-niche',
        x: sx + 538,
        y: 86,
        width: 475,
        height: 705,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ARCH'))],
        frameColor: '#27221d',
        accentColor: brassColor,
        caption: 'PLATE I · NOCTURNE',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Museum Diptych Seam 1→2',
        variant: 'museum-mat',
        x: hasNext ? sx + 125 : sx + 68,
        y: 842,
        width: hasNext ? 1040 : 944,
        height: 430,
        rotation: 0,
        zIndex: 42,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('PLATE')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PLATE')),
        ],
        frameColor: '#24201c',
        accentColor: brassColor,
        caption: 'SERIES I · OPENING SEQUENCE',
        subCaption: 'GALLERY 01',
        showShadow: true,
      } as PhotoFrameElement);
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Museum Closing Exhibition (Seal + Triptych Mat + Closing Placard)
      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Stempel Atelier Finale',
        variant: 'museum-seal',
        x: sx + 470,
        y: 52,
        width: 140,
        height: 140,
        rotation: 0,
        zIndex: 62,
        opacity: 0.92,
        color: brassColor,
      } as StickerElement);

      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Monolith',
        variant: 'standard',
        content: 'FINIS · EXHIBITION',
        x: sx + 84,
        y: 204,
        width: 912,
        height: 98,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 78,
        fontWeight: 600,
        color: inkColor,
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Triptych Penutup Museum',
        variant: 'museum-mat',
        x: sx + 68,
        y: 340,
        width: 944,
        height: 525,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FINAL')),
        ],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: 'CLOSING TRIPTYCH',
        subCaption: `EDITION 2026`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Plakat Penutup Galeri',
        variant: 'gallery-placard',
        x: sx + 175,
        y: 928,
        width: 730,
        height: 310,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `PLATE ${slideCount}/${slideCount}`,
        bgColor: placardBg,
        textColor: inkColor,
        accentColor: brassColor,
      } as WidgetElement);
      continue;
    }

    const pattern = (s - 1) % 3;
    if (pattern === 0) {
      // Exhibition Folio 4-Plate + Side Editorial Pull-Quote + Brass Rule
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Numeral Slide ${s + 1}`,
        variant: 'editorial-numeral',
        content: String(s + 1).padStart(2, '0'),
        x: sx + 74,
        y: 66,
        width: 190,
        height: 130,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 118,
        fontWeight: 500,
        color: brassColor,
        strokeColor: brassColor,
        align: 'left',
      } as TextElement);

      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Pull-Quote Monolith ${s + 1}`,
        variant: 'editorial-pullquote',
        content: q.text,
        x: sx + 295,
        y: 78,
        width: 710,
        height: 145,
        rotation: 0,
        zIndex: 58,
        opacity: 1,
        fontFamily: theme.bodyFont,
        fontSize: 24,
        fontWeight: 500,
        color: inkColor,
        strokeColor: brassColor,
        align: 'left',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Folio Plate ${s + 1}`,
        variant: 'folio-plate',
        x: sx + 74,
        y: 268,
        width: 932,
        height: 970,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
        ],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: `EXHIBITION FOLIO · ${pickCap()}`,
        subCaption: `ROOM ${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);
    } else if (pattern === 1) {
      // Architectural Arch Niche + Solo Museum Mat + Gallery Placard
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Arch Niche ${s + 1}`,
        variant: 'arch-niche',
        x: sx + 74,
        y: 88,
        width: 455,
        height: 700,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('ARCH'))],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: pickCap(),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Museum Mat Kanan ${s + 1}`,
        variant: 'museum-mat',
        x: sx + 568,
        y: 88,
        width: 445,
        height: 550,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('PLATE'))],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: `PLATE ${String(s + 1).padStart(2, '0')}`,
        subCaption: 'MONOLITH',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Plakat Galeri ${s + 1}`,
        variant: 'gallery-placard',
        x: sx + 568,
        y: 678,
        width: 445,
        height: 295,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `NO. ${String(s + 1).padStart(2, '0')}`,
        bgColor: placardBg,
        textColor: inkColor,
        accentColor: brassColor,
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Museum Mat Bawah ${s + 1}`,
        variant: 'museum-mat',
        x: sx + 74,
        y: 842,
        width: 455,
        height: 415,
        rotation: 0,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('PLATE'))],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: 'DETAIL STUDY',
        subCaption: '1:1',
        showShadow: true,
      } as PhotoFrameElement);
    } else {
      // Wide Gallery Triptych + Asymmetric Bottom Folio Plate
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Triptych Galeri ${s + 1}`,
        variant: 'museum-mat',
        x: sx + 68,
        y: 84,
        width: 944,
        height: 495,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('TRIPTYCH')),
          makeSlot(nextId('slot'), pickPort(), slotTag('TRIPTYCH')),
          makeSlot(nextId('slot'), pickPort(), slotTag('TRIPTYCH')),
        ],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: `SEQUENCE ${String(s + 1).padStart(2, '0')} · ${pickCap()}`,
        subCaption: 'TRIPTYCH',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Folio Bawah ${s + 1}`,
        variant: 'folio-plate',
        x: hasNext ? sx + 150 : sx + 68,
        y: 642,
        width: hasNext ? 995 : 944,
        height: 615,
        rotation: 0,
        zIndex: 38,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')),
        ],
        frameColor: plateBg,
        accentColor: brassColor,
        caption: 'CURATED PAIR',
        subCaption: `SLIDE ${s + 1}`,
        showShadow: true,
      } as PhotoFrameElement);
    }
  }
}

// ============================================================================
// 6. BOTANICAL FIELD HERBARIUM (NEW) — Tactile Cotton Rag Naturalist Journal
// Exclusive frames: specimen-mount, pressed-frame, wax-seal-card
// Exclusive widgets: specimen-label, field-compass
// Exclusive stickers: botanical-fern, botanical-leaf, compass-rose, scale-ruler
// ============================================================================
function buildHerbariumWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickCap, pickQuote, push } = ctx;

  const EXPEDITION_METRICS = [
    [
      { label: 'ELEVATION', value: '1235 MDPL' },
      { label: 'WEATHER', value: 'MISTY 17°C' },
      { label: 'SECTOR', value: 'N 07° · E 112°' },
    ],
    [
      { label: 'TRAIL', value: 'RIDGE PASS' },
      { label: 'LIGHT', value: '06:15 DAWN' },
      { label: 'CANOPY', value: 'PINE · MOSS' },
    ],
    [
      { label: 'DISTANCE', value: '9.4 KM' },
      { label: 'SKY', value: 'DRIFT CLOUD' },
      { label: 'FILM', value: 'ISO 400' },
    ],
    [
      { label: 'CAMP', value: 'POST 04' },
      { label: 'TEMP', value: '15°C COOL' },
      { label: 'LOG', value: 'VERIFIED' },
    ],
  ];

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;
    // Matches Deep Eucalyptus Pine + Misty Forest Photo chapters for razor-sharp WCAG AA contrast!
    const isDark = isHerbariumDarkSlide(s);
    const inkColor = isDark ? '#f2ecdd' : '#16251c';
    const boardBg = isDark ? '#efe5cf' : '#213328';
    const boardAccent = isDark ? '#213328' : '#d4dec7';
    const vellumTint = isDark ? '#e6decb' : '#f7f1e3';

    if (s === 0) {
      // COVER: Moss Sage Topographic Field Atlas Cover (Preserves Slide 1 iconic hero composition + richer ephemera!)
      const qCover = pickQuote();
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Herbarium Cover',
        variant: 'standard',
        content: pack.headlines[0] || 'FIELD ATLAS',
        x: sx + 66,
        y: 56,
        width: 720,
        height: 126,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 94,
        fontWeight: 600,
        color: '#16251c',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Kompas Cover',
        variant: 'field-compass',
        x: sx + 818,
        y: 44,
        width: 195,
        height: 195,
        rotation: 0,
        zIndex: 56,
        opacity: 1,
        title: 'N 07° · 2026',
        subtitle: '',
        dateText: '',
        bgColor: '#233328',
        textColor: '#f2ecdd',
        accentColor: '#c9d6ba',
      } as WidgetElement);

      // Subtle layered vellum scrap tucked behind the top-left specimen frame
      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Alas Vellum Cover',
        variant: 'herbarium-vellum-scrap',
        x: sx + 34,
        y: 196,
        width: 240,
        height: 210,
        rotation: -5,
        zIndex: 25,
        opacity: 0.78,
        color: '#213328',
        secondaryColor: '#f7f1e3',
        ornamentTier: 'rich',
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Pressed Frame Cover',
        variant: 'pressed-frame',
        x: sx + 66,
        y: 222,
        width: 470,
        height: 610,
        rotation: -1.4,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FIELD'))],
        frameColor: '#233328',
        accentColor: '#d4dec7',
        caption: pickCap(),
        subCaption: 'N 07° · E 112°',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Specimen Mount Cover',
        variant: 'specimen-mount',
        x: sx + 574,
        y: 268,
        width: 445,
        height: 555,
        rotation: 1.5,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
        ],
        frameColor: '#efe5cf',
        accentColor: '#9e422f',
        caption: pickCap(),
        subCaption: '4 PLATES',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Wax Seal Seam 1→2',
        variant: 'wax-seal-card',
        x: hasNext ? sx + 225 : sx + 110,
        y: 882,
        width: 820,
        height: 385,
        rotation: -0.8,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SEAL'))],
        frameColor: '#f5eee0',
        accentColor: '#9e422f',
        caption: qCover.title,
        subCaption: qCover.text,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Ranting Cat Air Cover',
        variant: 'herbarium-dried-sprig',
        x: sx + 44,
        y: 892,
        width: 175,
        height: 175,
        rotation: -8,
        zIndex: 62,
        opacity: 0.94,
        color: '#1c2d22',
        secondaryColor: '#9e422f',
        ornamentTier: 'rich',
      } as StickerElement);
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Botanical 35mm Contact Roll + Handmade Deckle Folio + Wax Seal Closing Dispatch + Expedition Stamp
      const qFinale = pickQuote();
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Herbarium',
        variant: 'standard',
        content: 'END OF FIELD LOG',
        x: sx + 74,
        y: 52,
        width: 932,
        height: 106,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 82,
        fontWeight: 600,
        color: inkColor,
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Botanical 35mm Roll Finale',
        variant: 'botanical-film',
        gridLayout: 'horizontal-4',
        x: sx + 70,
        y: 186,
        width: 940,
        height: 385,
        rotation: -0.5,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FINAL')),
        ],
        frameColor: '#223127',
        accentColor: '#d9c6a3',
        caption: pickCap(),
        subCaption: 'ROLL FINALE · 35MM',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Deckle Folio Finale',
        variant: 'deckle-folio',
        x: sx + 70,
        y: 618,
        width: 455,
        height: 595,
        rotation: -1.1,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
        ],
        frameColor: '#f4ede0',
        accentColor: '#24352a',
        caption: pickCap(),
        subCaption: 'PLATES 19–20',
        tornSeed: 901,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Wax Seal Finale',
        variant: 'wax-seal-card',
        x: sx + 556,
        y: 618,
        width: 454,
        height: 378,
        rotation: 0.9,
        zIndex: 38,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SEAL'))],
        frameColor: '#f5eee0',
        accentColor: '#9e422f',
        caption: qFinale.title,
        subCaption: qFinale.text,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Izin Ekspedisi Penutup',
        variant: 'expedition-pass',
        x: sx + 556,
        y: 1024,
        width: 454,
        height: 188,
        rotation: -0.6,
        zIndex: 52,
        opacity: 1,
        title: pickCap(),
        subtitle: 'Complete 20-Slide Field Archive',
        dateText: 'EDITION 26',
        bgColor: '#efe5cf',
        textColor: '#213328',
        accentColor: '#9e422f',
        items: EXPEDITION_METRICS[0],
      } as WidgetElement);
      continue;
    }

    // 5 DISTINCT ASYMMETRIC LAYERED FIELD-ATLAS SPREAD PATTERNS (Slides 2..19)
    const pattern = (s - 1) % 5;
    if (pattern === 0) {
      // PATTERN 0: Specimen Sheet + Layered Vellum Backing + Field Taxonomy Label + Mini Topo Patch
      const q0 = pickQuote();
      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Alas Vellum S${s + 1}`,
        variant: 'herbarium-vellum-scrap',
        x: sx + 40,
        y: 56,
        width: 260,
        height: 225,
        rotation: -4,
        zIndex: 25,
        opacity: 0.72,
        color: inkColor,
        secondaryColor: vellumTint,
        ornamentTier: 'rich',
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Specimen Sheet ${s + 1}`,
        variant: 'specimen-mount',
        x: sx + 74,
        y: 84,
        width: 932,
        height: 820,
        rotation: -0.6,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickLand(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickLand(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickLand(), slotTag('SPEC')),
        ],
        frameColor: boardBg,
        accentColor: boardAccent,
        caption: pickCap(),
        subCaption: `SHEET ${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Label Spesimen ${s + 1}`,
        variant: 'specimen-label',
        x: sx + 74,
        y: 954,
        width: 665,
        height: 295,
        rotation: 0.8,
        zIndex: 48,
        opacity: 1,
        title: q0.title,
        subtitle: q0.text,
        dateText: q0.author || `NO. ${String(s + 1).padStart(2, '0')}`,
        bgColor: '#f6f1e4',
        textColor: '#243228',
        accentColor: '#2f4538',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Patch Topografi ${s + 1}`,
        variant: 'herbarium-topo-badge',
        x: sx + 784,
        y: 978,
        width: 210,
        height: 210,
        rotation: 6,
        zIndex: 62,
        opacity: 0.94,
        color: '#213328',
        secondaryColor: '#efe5cf',
        ornamentTier: 'rich',
      } as StickerElement);
    } else if (pattern === 1) {
      // PATTERN 1: Handmade Deckle-Edge Folio + Pressed Frame + Wax Seal Dispatch + Kraft Swatch Underlay
      const q1 = pickQuote();
      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Alas Kraft S${s + 1}`,
        variant: 'herbarium-kraft-swatch',
        x: sx + 38,
        y: 62,
        width: 235,
        height: 205,
        rotation: -6,
        zIndex: 25,
        opacity: 0.88,
        color: '#213328',
        secondaryColor: '#f2ead8',
        ornamentTier: 'rich',
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Deckle Folio Kiri ${s + 1}`,
        variant: 'deckle-folio',
        x: sx + 66,
        y: 88,
        width: 465,
        height: 615,
        rotation: -1.5,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('DECKLE')),
          makeSlot(nextId('slot'), pickLand(), slotTag('DECKLE')),
        ],
        frameColor: '#f4ede0',
        accentColor: '#24352a',
        caption: pickCap(),
        subCaption: `FIG. ${s + 1}A`,
        tornSeed: 400 + s * 17,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Pressed Frame Kanan ${s + 1}`,
        variant: 'pressed-frame',
        x: sx + 566,
        y: 108,
        width: 450,
        height: 590,
        rotation: 1.6,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FIELD'))],
        frameColor: boardBg,
        accentColor: boardAccent,
        caption: pickCap(),
        subCaption: `FIG. ${s + 1}B`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Wax Seal Card ${s + 1}`,
        variant: 'wax-seal-card',
        x: sx + 74,
        y: 758,
        width: 932,
        height: 455,
        rotation: -0.6,
        zIndex: 38,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SEAL'))],
        frameColor: '#f4eee0',
        accentColor: '#9e422f',
        caption: q1.title,
        subCaption: q1.text,
        showShadow: true,
      } as PhotoFrameElement);
    } else if (pattern === 2) {
      // PATTERN 2: Editorial Pull-Quote + Archival 35mm Botanical Film Roll (4 Photos) + Unique Wax Seal Card Below!
      const qTop = pickQuote();
      const qBottom = pickQuote(); // Strictly distinct quote from qTop — ZERO same-slide duplicate!
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Pull-Quote Herbarium ${s + 1}`,
        variant: 'editorial-pullquote',
        content: qTop.text,
        x: sx + 74,
        y: 66,
        width: 725,
        height: 152,
        rotation: 0,
        zIndex: 58,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 25,
        fontWeight: 500,
        color: inkColor,
        strokeColor: isDark ? '#c9d6ba' : '#9e422f',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Stempel Ekspedisi ${s + 1}`,
        variant: 'herbarium-expedition-stamp',
        x: sx + 835,
        y: 56,
        width: 178,
        height: 178,
        rotation: 8,
        zIndex: 62,
        opacity: 0.92,
        color: isDark ? '#e6b29a' : '#9e422f',
        secondaryColor: isDark ? '#213328' : '#f5eee0',
        ornamentTier: 'rich',
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Botanical 35mm Roll ${s + 1}`,
        variant: 'botanical-film',
        gridLayout: 'horizontal-4',
        x: sx + 70,
        y: 260,
        width: 940,
        height: 410,
        rotation: 0.6,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('FILM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FILM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FILM')),
          makeSlot(nextId('slot'), pickSq(), slotTag('FILM')),
        ],
        frameColor: isDark ? '#efe5cf' : '#223127',
        accentColor: isDark ? '#213328' : '#d9c6a3',
        caption: pickCap(),
        subCaption: `ROLL ${String(s + 1).padStart(2, '0')} · 35MM`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Wax Seal Bawah ${s + 1}`,
        variant: 'wax-seal-card',
        x: sx + 74,
        y: 740,
        width: 932,
        height: 465,
        rotation: -0.7,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('SEAL'))],
        frameColor: '#f5eee0',
        accentColor: '#9e422f',
        caption: qBottom.title,
        subCaption: qBottom.text,
        showShadow: true,
      } as PhotoFrameElement);
    } else if (pattern === 3) {
      // PATTERN 3: Tall Deckle-Edge Bento Collage (3 Photos) + Pressed Frame + Specimen Label + Expedition Pass!
      const q3 = pickQuote();
      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Alas Vellum Kanan S${s + 1}`,
        variant: 'herbarium-vellum-scrap',
        x: sx + 775,
        y: 56,
        width: 245,
        height: 215,
        rotation: 5,
        zIndex: 25,
        opacity: 0.74,
        color: inkColor,
        secondaryColor: vellumTint,
        ornamentTier: 'rich',
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Deckle Collage ${s + 1}`,
        variant: 'deckle-folio',
        x: sx + 66,
        y: 86,
        width: 515,
        height: 855,
        rotation: -1.1,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('DECKLE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('DECKLE')),
          makeSlot(nextId('slot'), pickPort(), slotTag('DECKLE')),
        ],
        frameColor: '#f4ede0',
        accentColor: '#24352a',
        caption: pickCap(),
        subCaption: `FOLIO ${String(s + 1).padStart(2, '0')}`,
        tornSeed: 600 + s * 23,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Pressed Kanan Atas ${s + 1}`,
        variant: 'pressed-frame',
        x: sx + 610,
        y: 96,
        width: 406,
        height: 525,
        rotation: 1.4,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('FIELD'))],
        frameColor: boardBg,
        accentColor: boardAccent,
        caption: pickCap(),
        subCaption: `STUDY ${s + 1}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Label Kanan Bawah ${s + 1}`,
        variant: 'specimen-label',
        x: sx + 610,
        y: 662,
        width: 406,
        height: 292,
        rotation: -0.9,
        zIndex: 48,
        opacity: 1,
        title: q3.title,
        subtitle: q3.text,
        dateText: q3.author || `LOG ${s + 1}`,
        bgColor: '#f6f1e4',
        textColor: '#243228',
        accentColor: '#2f4538',
      } as WidgetElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Izin Ekspedisi ${s + 1}`,
        variant: 'expedition-pass',
        x: sx + 74,
        y: 1004,
        width: 650,
        height: 215,
        rotation: 0.7,
        zIndex: 52,
        opacity: 1,
        title: pickCap(),
        subtitle: 'Logged along highland contour route',
        dateText: `PASS #${String(s + 1).padStart(2, '0')}`,
        bgColor: '#f5eedc',
        textColor: '#213328',
        accentColor: '#9e422f',
        items: EXPEDITION_METRICS[s % EXPEDITION_METRICS.length],
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Tag Gantung ${s + 1}`,
        variant: 'herbarium-trail-tag',
        x: sx + 785,
        y: 1006,
        width: 175,
        height: 192,
        rotation: 8,
        zIndex: 62,
        opacity: 0.94,
        color: '#213328',
        secondaryColor: '#f3ead7',
        ornamentTier: 'rich',
      } as StickerElement);
    } else {
      // PATTERN 4: Expedition Dossier Top + Dual Vertical Frames + Wide 3-Plate Specimen Mount Below!
      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Dossier Ekspedisi ${s + 1}`,
        variant: 'expedition-pass',
        x: sx + 70,
        y: 74,
        width: 515,
        height: 210,
        rotation: -0.8,
        zIndex: 50,
        opacity: 1,
        title: pickCap(),
        subtitle: 'Naturalist Field Dispatch & Route Index',
        dateText: `SEC. ${String(s + 1).padStart(2, '0')}`,
        bgColor: '#f5eedc',
        textColor: '#213328',
        accentColor: '#9e422f',
        items: EXPEDITION_METRICS[s % EXPEDITION_METRICS.length],
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Deckle Tengah Kiri ${s + 1}`,
        variant: 'deckle-folio',
        x: sx + 70,
        y: 318,
        width: 515,
        height: 510,
        rotation: 1.0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('DECKLE')),
          makeSlot(nextId('slot'), pickLand(), slotTag('DECKLE')),
        ],
        frameColor: '#f4ede0',
        accentColor: '#24352a',
        caption: pickCap(),
        subCaption: `PLATE ${s + 1}A`,
        tornSeed: 750 + s * 19,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Pressed Kanan Tinggi ${s + 1}`,
        variant: 'pressed-frame',
        x: sx + 616,
        y: 80,
        width: 398,
        height: 748,
        rotation: -1.1,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('FIELD')),
          makeSlot(nextId('slot'), pickPort(), slotTag('FIELD')),
        ],
        frameColor: boardBg,
        accentColor: boardAccent,
        caption: pickCap(),
        subCaption: `PLATE ${s + 1}B`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Specimen Lebar Bawah ${s + 1}`,
        variant: 'specimen-mount',
        x: sx + 70,
        y: 868,
        width: 944,
        height: 398,
        rotation: 0.4,
        zIndex: 36,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
          makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')),
        ],
        frameColor: isDark ? '#efe5cf' : '#213328',
        accentColor: isDark ? '#213328' : '#d4dec7',
        caption: pickCap(),
        subCaption: `TRIO ${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);
    }
  }
}

// ============================================================================
// 7. TOKYO RISOGRAPH PRESS (NEW) — Indie Art-Book & 2-Tone Risograph Zine
// Exclusive frames: riso-duotone-frame, obi-strip-card, contact-loupe
// Exclusive widgets: riso-stamp, vertical-obi
// Exclusive stickers: riso-crop-marks, riso-halftone-orb
// ============================================================================
function buildRisographWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickCap, pickQuote, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;
    // Matches Prussian Risograph Indigo chapters (Ch 0: s=0,1 and Ch 4 right half: s=9) for high-contrast art-book pop!
    const isIndigoSlide = s % 10 === 0 || s % 10 === 1 || s % 10 === 9;
    const inkPrimary = isIndigoSlide ? '#f6f0e4' : '#1d3f7a';
    const risoRed = '#b52a19';
    const q = pickQuote();

    if (s === 0) {
      // COVER: Tokyo Indie Press on Deep Prussian Indigo Stock (Ivory Serif + Crimson Obi + Ivory Riso Frames)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Risograph Cover',
        variant: 'standard',
        content: pack.headlines[0] || 'TOKYO PRESS',
        x: sx + 62,
        y: 48,
        width: 820,
        height: 132,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 96,
        fontWeight: 700,
        color: '#f6f0e4',
        align: 'left',
      } as TextElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Obi Vertikal Cover',
        variant: 'vertical-obi',
        x: sx + 944,
        y: 52,
        width: 86,
        height: 585,
        rotation: 0,
        zIndex: 56,
        opacity: 1,
        title: `TOKYO RISO · ISSUE ${slideCount}`,
        subtitle: '',
        dateText: '26',
        bgColor: risoRed,
        textColor: '#f6f0e4',
        accentColor: '#1d3f7a',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Riso Duotone Cover',
        variant: 'riso-duotone-frame',
        x: sx + 66,
        y: 215,
        width: 830,
        height: 550,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('RISO')),
        ],
        frameColor: '#f6f0e4',
        accentColor: risoRed,
        caption: 'RISOGRAPH EDITION · 01',
        subCaption: '2-TONE INK',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Stempel Riso Cover',
        variant: 'riso-stamp',
        x: sx + 66,
        y: 830,
        width: 380,
        height: 290,
        rotation: -1.8,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: 'NO. 01',
        bgColor: '#f6f0e4',
        textColor: risoRed,
        accentColor: '#1d3f7a',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Obi Card Seam 1→2',
        variant: 'obi-strip-card',
        x: hasNext ? sx + 520 : sx + 485,
        y: 810,
        width: 600,
        height: 455,
        rotation: 1.2,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickLand(), slotTag('OBI'))],
        frameColor: '#f6f0e4',
        accentColor: '#1d3f7a',
        caption: pickCap(),
        showShadow: true,
      } as PhotoFrameElement);
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Contact Loupe + Riso Stamp + Halftone Orb
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Riso',
        variant: 'standard',
        content: 'PRESS COMPLETE',
        x: sx + 74,
        y: 54,
        width: 932,
        height: 118,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 86,
        fontWeight: 700,
        color: inkPrimary,
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Contact Sheet Finale',
        variant: 'contact-loupe',
        x: sx + 68,
        y: 205,
        width: 944,
        height: 620,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
        ],
        frameColor: '#1d355e',
        accentColor: '#e8a838',
        caption: 'FINALE CONTACT SHEET',
        subCaption: 'EDITION 2026',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Stempel Riso Penutup',
        variant: 'riso-stamp',
        x: sx + 140,
        y: 892,
        width: 590,
        height: 315,
        rotation: -1.0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `ISSUE ${slideCount}/${slideCount}`,
        bgColor: '#f6f0e4',
        textColor: risoRed,
        accentColor: '#1d3f7a',
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Halftone Orb Penutup',
        variant: 'riso-halftone-orb',
        x: sx + 785,
        y: 940,
        width: 205,
        height: 205,
        rotation: 0,
        zIndex: 60,
        opacity: 0.92,
        color: risoRed,
        secondaryColor: '#1d3f7a',
      } as StickerElement);
      continue;
    }

    const pattern = (s - 1) % 3;
    if (pattern === 0) {
      // Contact Loupe 4-Slot + Obi Strip Card + Vertical Margin Text
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Margin Vertikal ${s + 1}`,
        variant: 'vertical-margin',
        content: `ISSUE ${String(s + 1).padStart(2, '0')} · TOKYO RISOGRAPH PRESS`,
        x: sx + 22,
        y: 86,
        width: 58,
        height: 680,
        rotation: 0,
        zIndex: 60,
        opacity: 0.92,
        fontFamily: theme.monoFont,
        fontSize: 18,
        fontWeight: 700,
        color: isIndigoSlide ? '#f0bc4d' : '#1d3f7a',
        align: 'center',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Contact Loupe ${s + 1}`,
        variant: 'contact-loupe',
        x: sx + 96,
        y: 84,
        width: 910,
        height: 645,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('PRESS')),
        ],
        frameColor: '#1d355e',
        accentColor: '#e8a838',
        caption: `PRESS SHEET · ${pickCap()}`,
        subCaption: `PG.${String(s + 1).padStart(2, '0')}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Obi Card Bawah ${s + 1}`,
        variant: 'obi-strip-card',
        x: sx + 96,
        y: 785,
        width: 535,
        height: 475,
        rotation: -1.0,
        zIndex: 36,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickSq(), slotTag('OBI'))],
        frameColor: '#f6f0e4',
        accentColor: risoRed,
        caption: pickCap(),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Stempel Riso ${s + 1}`,
        variant: 'riso-stamp',
        x: sx + 668,
        y: 825,
        width: 338,
        height: 365,
        rotation: 1.5,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `NO. ${String(s + 1).padStart(2, '0')}`,
        bgColor: '#f6f0e4',
        textColor: risoRed,
        accentColor: '#1d3f7a',
      } as WidgetElement);
    } else if (pattern === 1) {
      // Twin Riso Duotone Frames + Vertical Obi Banner + Crop Marks
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Riso Kiri Atas ${s + 1}`,
        variant: 'riso-duotone-frame',
        x: sx + 68,
        y: 82,
        width: 825,
        height: 555,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickLand(), slotTag('RISO')),
        ],
        frameColor: '#f6f0e4',
        accentColor: '#1d3f7a',
        caption: pickCap(),
        subCaption: 'OVERPRINT',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Obi Samping ${s + 1}`,
        variant: 'vertical-obi',
        x: sx + 936,
        y: 88,
        width: 84,
        height: 550,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: `${pickCap()} · VOL.20`,
        subtitle: '',
        dateText: String(s + 1).padStart(2, '0'),
        bgColor: risoRed,
        textColor: '#f6f0e4',
        accentColor: '#1d3f7a',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Riso Bawah ${s + 1}`,
        variant: 'riso-duotone-frame',
        x: sx + 68,
        y: 702,
        width: 930,
        height: 555,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
        ],
        frameColor: '#f6f0e4',
        accentColor: risoRed,
        caption: `INK STUDY · ${String(s + 1).padStart(2, '0')}`,
        subCaption: '4-UP',
        showShadow: true,
      } as PhotoFrameElement);
    } else {
      // Obi Dual-Stack + Riso Duotone + Crop Marks
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Obi Stack ${s + 1}`,
        variant: 'obi-strip-card',
        x: sx + 74,
        y: 84,
        width: 475,
        height: 920,
        rotation: -0.8,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('OBI')),
          makeSlot(nextId('slot'), pickLand(), slotTag('OBI')),
        ],
        frameColor: '#f6f0e4',
        accentColor: risoRed,
        caption: pickCap(),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Riso Kanan Atas ${s + 1}`,
        variant: 'riso-duotone-frame',
        x: sx + 590,
        y: 92,
        width: 420,
        height: 520,
        rotation: 1.2,
        zIndex: 34,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('RISO'))],
        frameColor: '#f6f0e4',
        accentColor: '#1d3f7a',
        caption: `PRINT ${String(s + 1).padStart(2, '0')}`,
        subCaption: 'INDIGO',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Riso Kanan Bawah ${s + 1}`,
        variant: 'riso-duotone-frame',
        x: hasNext ? sx + 605 : sx + 590,
        y: 668,
        width: 445,
        height: 550,
        rotation: -1.2,
        zIndex: 40,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
          makeSlot(nextId('slot'), pickSq(), slotTag('RISO')),
        ],
        frameColor: '#f6f0e4',
        accentColor: '#e8a838',
        caption: 'OFFSET PAIR',
        subCaption: '2026',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Crop Marks ${s + 1}`,
        variant: 'riso-crop-marks',
        x: sx + 96,
        y: 1080,
        width: 155,
        height: 155,
        rotation: 0,
        zIndex: 62,
        opacity: 0.9,
        color: isIndigoSlide ? '#f6f0e4' : '#1d3f7a',
        secondaryColor: risoRed,
        ornamentTier: 'rich',
      } as StickerElement);
    }
  }
}

// ============================================================================
// 8. SWISS ARCHITECTURAL GRID (NEW) — International Typographic / Blueprint World
// Exclusive frames: blueprint-frame, swiss-module, index-folio
// Exclusive widgets: drafting-scale, spec-table
// Exclusive stickers: swiss-crosshair, swiss-axis-arrow
// ============================================================================
function buildSwissWorld(ctx: WorldBuilderContext) {
  const { slideCount, theme, pack, nextId, slotTag, makeSlot, pickLand, pickPort, pickSq, pickCap, pickQuote, push } = ctx;

  for (let s = 0; s < slideCount; s++) {
    const sx = s * SLIDE_WIDTH;
    const hasNext = s < slideCount - 1;
    // Matches Graphite Architectural Blueprint chapters (Ch 1: s=2,3 and Ch 4 left half: s=8)
    const isDarkSlate = s % 10 === 2 || s % 10 === 3 || s % 10 === 8;
    const inkColor = isDarkSlate ? '#efede7' : '#18191c';
    const cardBg = isDarkSlate ? '#242933' : '#f2f0ea';
    const redAccent = isDarkSlate ? '#ff5b4d' : '#b82218';
    const cobaltAccent = isDarkSlate ? '#6ea3f2' : '#1b498c';
    const ochreAccent = isDarkSlate ? '#e6a83c' : '#c98216';
    const q = pickQuote();

    if (s === 0) {
      // COVER: Constructivist International Style (Big Shoulders Display + Drafting Scale + Index Folio + Spec Table)
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Swiss Cover',
        variant: 'standard',
        content: pack.headlines[0] || 'INDEX FOLIO',
        x: sx + 64,
        y: 44,
        width: 740,
        height: 145,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 132,
        fontWeight: 900,
        color: '#18191c',
        align: 'left',
        letterSpacing: 2,
      } as TextElement);

      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Numeral Swiss Cover',
        variant: 'editorial-numeral',
        content: String(slideCount).padStart(2, '0'),
        x: sx + 830,
        y: 44,
        width: 190,
        height: 155,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 144,
        fontWeight: 900,
        color: '#b82218',
        strokeColor: '#b82218',
        align: 'right',
      } as TextElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Drafting Scale Cover',
        variant: 'drafting-scale',
        x: sx + 64,
        y: 205,
        width: 952,
        height: 68,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: 'SCALE 1:100 · SWISS GRID',
        subtitle: 'ASYMMETRIC 5:7 SYSTEM',
        dateText: 'REV. 2026',
        bgColor: '#f0eee8',
        textColor: '#18191c',
        accentColor: '#d12c20',
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Index Folio Cover',
        variant: 'index-folio',
        x: sx + 74,
        y: 332,
        width: 550,
        height: 620,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('SWISS')),
          makeSlot(nextId('slot'), pickLand(), slotTag('SWISS')),
        ],
        frameColor: '#f2f0ea',
        accentColor: '#d12c20',
        caption: '01',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Spec Table Cover',
        variant: 'spec-table',
        x: sx + 658,
        y: 332,
        width: 358,
        height: 350,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: 'ARCHIVE SPEC',
        subtitle: q.title,
        dateText: 'ED. 2026',
        bgColor: '#f2f0ea',
        textColor: '#18191c',
        accentColor: '#1b498c',
        items: [
          { label: 'SLIDES', value: `${slideCount} SEAMLESS` },
          { label: 'GRID', value: '5:7 MODULAR' },
          { label: 'SYSTEM', value: 'SWISS INTL' },
          { label: 'SERIES', value: 'VOL. 20' },
        ],
      } as WidgetElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Blueprint Seam 1→2',
        variant: 'blueprint-frame',
        x: hasNext ? sx + 658 : sx + 658,
        y: 725,
        width: hasNext ? 470 : 358,
        height: 525,
        rotation: 0,
        zIndex: 42,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('DRAFT'))],
        frameColor: '#f0eee8',
        accentColor: '#1b498c',
        caption: 'FIG. 01B',
        subCaption: 'CROSS-PLANE',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Axis Arrow Cover',
        variant: 'swiss-axis-arrow',
        x: sx + 74,
        y: 1065,
        width: 245,
        height: 110,
        rotation: 0,
        zIndex: 60,
        opacity: 0.92,
        color: '#18191c',
        secondaryColor: '#d12c20',
      } as StickerElement);
      continue;
    }

    if (s === slideCount - 1) {
      // FINALE: Swiss Spec Matrix + Swiss Module 4-Up + Drafting Scale
      push({
        id: nextId('txt'),
        kind: 'text',
        name: 'Judul Penutup Swiss',
        variant: 'standard',
        content: 'ARCHIVE VERIFIED',
        x: sx + 68,
        y: 52,
        width: 944,
        height: 128,
        rotation: 0,
        zIndex: 62,
        opacity: 1,
        fontFamily: theme.headlineFont,
        fontSize: 118,
        fontWeight: 900,
        color: inkColor,
        align: 'left',
      } as TextElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: 'Swiss Module Finale',
        variant: 'swiss-module',
        x: sx + 68,
        y: 215,
        width: 944,
        height: 615,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
          makeSlot(nextId('slot'), pickLand(), slotTag('FINAL')),
        ],
        frameColor: cardBg,
        accentColor: redAccent,
        caption: 'FINAL MODULAR PLATE',
        subCaption: `SLIDE ${slideCount}/${slideCount}`,
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Spec Table Finale',
        variant: 'spec-table',
        x: sx + 68,
        y: 882,
        width: 560,
        height: 285,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: 'COMPLETE',
        bgColor: cardBg,
        textColor: inkColor,
        accentColor: cobaltAccent,
        items: [
          { label: 'TOTAL SLIDES', value: `${slideCount} PLATES` },
          { label: 'RATIO', value: '1080 × 1350' },
          { label: 'EDITION', value: '2026 / 01' },
        ],
      } as WidgetElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: 'Crosshair Finale',
        variant: 'swiss-crosshair',
        x: sx + 740,
        y: 925,
        width: 190,
        height: 190,
        rotation: 0,
        zIndex: 60,
        opacity: 0.92,
        color: redAccent,
        secondaryColor: inkColor,
      } as StickerElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: 'Drafting Scale Finale',
        variant: 'drafting-scale',
        x: sx + 68,
        y: 1218,
        width: 944,
        height: 68,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: 'END OF SEQUENCE',
        subtitle: 'SWISS ARCHITECTURAL GRID',
        dateText: '2026',
        bgColor: cardBg,
        textColor: inkColor,
        accentColor: redAccent,
      } as WidgetElement);
      continue;
    }

    const pattern = (s - 1) % 3;
    if (pattern === 0) {
      // 5:7 Asymmetric Swiss Module + Blueprint Frame + Drafting Scale
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Swiss Module ${s + 1}`,
        variant: 'swiss-module',
        x: sx + 68,
        y: 78,
        width: 944,
        height: 650,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
        ],
        frameColor: cardBg,
        accentColor: s % 2 === 0 ? redAccent : cobaltAccent,
        caption: `MODULE ${String(s + 1).padStart(2, '0')} · ${pickCap()}`,
        subCaption: '5:7 GRID',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Blueprint Bawah ${s + 1}`,
        variant: 'blueprint-frame',
        x: sx + 68,
        y: 775,
        width: 575,
        height: 410,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('DRAFT')),
          makeSlot(nextId('slot'), pickSq(), slotTag('DRAFT')),
        ],
        frameColor: cardBg,
        accentColor: cobaltAccent,
        caption: `FIG. ${String(s + 1).padStart(2, '0')}A`,
        subCaption: 'ELEVATION',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Spec Table ${s + 1}`,
        variant: 'spec-table',
        x: sx + 678,
        y: 775,
        width: 334,
        height: 410,
        rotation: 0,
        zIndex: 48,
        opacity: 1,
        title: q.title,
        subtitle: q.text,
        dateText: `NO. ${String(s + 1).padStart(2, '0')}`,
        bgColor: cardBg,
        textColor: inkColor,
        accentColor: redAccent,
        items: [
          { label: 'PLATE', value: `${String(s + 1).padStart(2, '0')}/${slideCount}` },
          { label: 'SCALE', value: '1 : 100' },
          { label: 'TONE', value: isDarkSlate ? 'SLATE' : 'PAPER' },
        ],
      } as WidgetElement);

      push({
        id: nextId('wdg'),
        kind: 'widget',
        name: `Scale Ruler ${s + 1}`,
        variant: 'drafting-scale',
        x: sx + 68,
        y: 1222,
        width: 944,
        height: 66,
        rotation: 0,
        zIndex: 52,
        opacity: 1,
        title: `SECTION ${String(s + 1).padStart(2, '0')}`,
        subtitle: pickCap(),
        dateText: 'MM',
        bgColor: cardBg,
        textColor: inkColor,
        accentColor: redAccent,
      } as WidgetElement);
    } else if (pattern === 1) {
      // Index Folio Oversized Numeral Left + Stacked Blueprints Right
      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Index Folio ${s + 1}`,
        variant: 'index-folio',
        x: sx + 82,
        y: 112,
        width: 520,
        height: 1120,
        rotation: 0,
        zIndex: 34,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickSq(), slotTag('INDEX')),
          makeSlot(nextId('slot'), pickSq(), slotTag('INDEX')),
          makeSlot(nextId('slot'), pickSq(), slotTag('INDEX')),
          makeSlot(nextId('slot'), pickSq(), slotTag('INDEX')),
        ],
        frameColor: cardBg,
        accentColor: redAccent,
        caption: String(s + 1).padStart(2, '0'),
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Blueprint Kanan Atas ${s + 1}`,
        variant: 'blueprint-frame',
        x: sx + 638,
        y: 112,
        width: 380,
        height: 520,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [makeSlot(nextId('slot'), pickPort(), slotTag('DRAFT'))],
        frameColor: cardBg,
        accentColor: cobaltAccent,
        caption: `DETAIL ${s + 1}`,
        subCaption: 'PLAN A',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Swiss Module Kanan Bawah ${s + 1}`,
        variant: 'swiss-module',
        x: sx + 638,
        y: 678,
        width: 380,
        height: 554,
        rotation: 0,
        zIndex: 36,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickPort(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickPort(), slotTag('GRID')),
        ],
        frameColor: cardBg,
        accentColor: ochreAccent,
        caption: pickCap(),
        subCaption: '2-COL',
        showShadow: true,
      } as PhotoFrameElement);
    } else {
      // Swiss Editorial Pull-Quote + Crosshair + Twin Index Folios
      push({
        id: nextId('txt'),
        kind: 'text',
        name: `Quote Swiss ${s + 1}`,
        variant: 'editorial-pullquote',
        content: q.text,
        x: sx + 68,
        y: 68,
        width: 725,
        height: 150,
        rotation: 0,
        zIndex: 58,
        opacity: 1,
        fontFamily: theme.bodyFont,
        fontSize: 24,
        fontWeight: 600,
        color: inkColor,
        strokeColor: redAccent,
        align: 'left',
      } as TextElement);

      push({
        id: nextId('stk'),
        kind: 'sticker',
        name: `Crosshair ${s + 1}`,
        variant: 'swiss-crosshair',
        x: sx + 845,
        y: 64,
        width: 155,
        height: 155,
        rotation: 0,
        zIndex: 62,
        opacity: 0.92,
        color: redAccent,
        secondaryColor: inkColor,
      } as StickerElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Swiss Module Tengah ${s + 1}`,
        variant: 'swiss-module',
        x: sx + 68,
        y: 268,
        width: 944,
        height: 465,
        rotation: 0,
        zIndex: 32,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
          makeSlot(nextId('slot'), pickLand(), slotTag('GRID')),
        ],
        frameColor: cardBg,
        accentColor: cobaltAccent,
        caption: `STUDY ${String(s + 1).padStart(2, '0')} · ${pickCap()}`,
        subCaption: 'MODULAR',
        showShadow: true,
      } as PhotoFrameElement);

      push({
        id: nextId('frame'),
        kind: 'photoFrame',
        name: `Index Folio Bawah ${s + 1}`,
        variant: 'index-folio',
        x: sx + 82,
        y: 795,
        width: 930,
        height: 455,
        rotation: 0,
        zIndex: 36,
        opacity: 1,
        slots: [
          makeSlot(nextId('slot'), pickLand(), slotTag('INDEX')),
          makeSlot(nextId('slot'), pickLand(), slotTag('INDEX')),
        ],
        frameColor: cardBg,
        accentColor: redAccent,
        caption: String(s + 1).padStart(2, '0'),
        showShadow: true,
      } as PhotoFrameElement);
    }
  }
}

export function buildSovereignThemeElements(ctx: WorldBuilderContext): void {
  switch (ctx.themeId) {
    case 'snapcore':
      buildSnapcoreWorld(ctx);
      break;
    case 'street':
      buildStreetWorld(ctx);
      break;
    case 'archive':
      buildArchiveWorld(ctx);
      break;
    case 'zine':
      buildZineWorld(ctx);
      break;
    case 'monolith':
      buildMonolithWorld(ctx);
      break;
    case 'herbarium':
      buildHerbariumWorld(ctx);
      break;
    case 'risograph':
      buildRisographWorld(ctx);
      break;
    case 'swiss':
      buildSwissWorld(ctx);
      break;
  }
}

/**
 * Theme-exclusive Maximalist Internal Expansion & Extra Frame Specs!
 * Guarantees that EVEN when packing 141–190 photos, ZERO foreign frame variants ever enter a theme!
 */
export function upgradeThemeFramesInternally(
  themeId: ThemeId,
  elements: SceneElement[],
  targetFgSlots: number,
  currentFg: number,
  helpers: {
    nextId: (prefix: string) => string;
    makeSlot: (id: string, mediaId: string | null, label?: string) => PhotoSlot;
    slotTag: (tag: string) => string;
    pickSq: () => string | null;
    pickLand: () => string | null;
  }
): number {
  let fg = currentFg;
  const { nextId, makeSlot, slotTag, pickSq, pickLand } = helpers;

  for (const el of elements) {
    if (fg >= targetFgSlots) break;
    if (el.kind !== 'photoFrame') continue;

    if (themeId === 'snapcore') {
      if (el.variant === 'macos-window' && el.slots.length === 5) {
        el.gridLayout = '3x2';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('MAX')));
        fg += 1;
      } else if (el.variant === 'phone-mockup' && el.slots.length === 4) {
        el.gridLayout = '2x3';
        el.slots.push(
          makeSlot(nextId('slot'), pickSq(), slotTag('MAX')),
          makeSlot(nextId('slot'), pickSq(), slotTag('MAX'))
        );
        fg += 2;
      }
    } else if (themeId === 'street') {
      if (el.variant === 'mini-grid' && el.gridLayout === '2x2' && el.slots.length === 4) {
        el.gridLayout = '2x3';
        el.slots.push(
          makeSlot(nextId('slot'), pickLand(), slotTag('MAX')),
          makeSlot(nextId('slot'), pickLand(), slotTag('MAX'))
        );
        fg += 2;
      } else if (el.variant === 'mini-grid' && el.gridLayout === '1x3' && el.slots.length === 3) {
        el.gridLayout = '1x4';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('MAX')));
        fg += 1;
      }
    } else if (themeId === 'archive') {
      if (el.variant === 'spiral-notebook' && el.slots.length === 4) {
        el.slots.push(
          makeSlot(nextId('slot'), pickSq(), slotTag('BOOK')),
          makeSlot(nextId('slot'), pickLand(), slotTag('BOOK'))
        );
        fg += 2;
      } else if (el.variant === 'filmstrip' && el.slots.length === 3) {
        el.gridLayout = 'horizontal-4';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('35MM')));
        fg += 1;
      } else if (el.variant === 'filmstrip' && el.slots.length === 4) {
        el.gridLayout = 'horizontal-5';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('35MM')));
        fg += 1;
      }
    } else if (themeId === 'zine') {
      if (el.variant === 'torn-photo' && el.slots.length < 6) {
        const add = Math.min(6 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('ZINE')));
        fg += add;
      }
    } else if (themeId === 'monolith') {
      if (el.variant === 'folio-plate' && el.slots.length < 6) {
        const add = Math.min(6 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickLand(), slotTag('FOLIO')));
        fg += add;
      } else if (el.variant === 'museum-mat' && el.slots.length < 3) {
        const add = Math.min(3 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('PLATE')));
        fg += add;
      }
    } else if (themeId === 'herbarium') {
      if ((el.variant === 'specimen-mount' || el.variant === 'deckle-folio') && el.slots.length < 6) {
        const add = Math.min(6 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('SPEC')));
        fg += add;
      } else if (el.variant === 'botanical-film' && el.slots.length < 5) {
        el.gridLayout = 'horizontal-5';
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('FILM')));
        fg += 1;
      } else if (el.variant === 'pressed-frame' && el.slots.length < 2) {
        el.slots.push(makeSlot(nextId('slot'), pickLand(), slotTag('FIELD')));
        fg += 1;
      }
    } else if (themeId === 'risograph') {
      if ((el.variant === 'riso-duotone-frame' || el.variant === 'contact-loupe') && el.slots.length < 6) {
        const add = Math.min(6 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('RISO')));
        fg += add;
      } else if (el.variant === 'obi-strip-card' && el.slots.length < 2) {
        el.slots.push(makeSlot(nextId('slot'), pickLand(), slotTag('OBI')));
        fg += 1;
      }
    } else if (themeId === 'swiss') {
      if (el.variant === 'swiss-module' && el.slots.length < 6) {
        const add = Math.min(6 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickLand(), slotTag('GRID')));
        fg += add;
      } else if (el.variant === 'index-folio' && el.slots.length < 4) {
        const add = Math.min(4 - el.slots.length, targetFgSlots - fg);
        for (let k = 0; k < add; k++) el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('INDEX')));
        fg += add;
      } else if (el.variant === 'blueprint-frame' && el.slots.length < 2) {
        el.slots.push(makeSlot(nextId('slot'), pickSq(), slotTag('DRAFT')));
        fg += 1;
      }
    }
  }

  return fg;
}

export interface ExtraFrameBlueprint {
  multiVariant: PhotoFrameVariant;
  multiSlots: number;
  multiW: number;
  multiH: number;
  multiGridLayout?: PhotoFrameElement['gridLayout'];
  singleVariant: PhotoFrameVariant;
  singleW: number;
  singleH: number;
  frameColor: string;
  accentColor: string;
}

/** Returns 100% theme-exclusive frame blueprints when overflowing beyond internal container expansion */
export function getThemeExclusiveExtraSpec(themeId: ThemeId): ExtraFrameBlueprint {
  const theme = THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore;
  switch (themeId) {
    case 'snapcore':
      return {
        multiVariant: 'macos-window',
        multiSlots: 6,
        multiW: 420,
        multiH: 310,
        multiGridLayout: '3x2',
        singleVariant: 'plain-rounded',
        singleW: 270,
        singleH: 310,
        frameColor: '#f8fafc',
        accentColor: '#007aff',
      };
    case 'street':
      return {
        multiVariant: 'mini-grid',
        multiSlots: 4,
        multiW: 320,
        multiH: 320,
        multiGridLayout: '2x2',
        singleVariant: 'digicam',
        singleW: 340,
        singleH: 230,
        frameColor: '#f4f2ec',
        accentColor: '#ef4444',
      };
    case 'archive':
      return {
        multiVariant: 'filmstrip',
        multiSlots: 4,
        multiW: 440,
        multiH: 215,
        multiGridLayout: 'horizontal-4',
        singleVariant: 'postage-stamp',
        singleW: 250,
        singleH: 290,
        frameColor: '#141518',
        accentColor: '#d97706',
      };
    case 'zine':
      return {
        multiVariant: 'torn-photo',
        multiSlots: 4,
        multiW: 284,
        multiH: 266,
        singleVariant: 'polaroid',
        singleW: 228,
        singleH: 268,
        frameColor: '#f4efe6',
        accentColor: '#dc2626',
      };
    case 'monolith':
      return {
        multiVariant: 'folio-plate',
        multiSlots: 4,
        multiW: 360,
        multiH: 330,
        singleVariant: 'museum-mat',
        singleW: 275,
        singleH: 320,
        frameColor: '#24201c',
        accentColor: '#cca967',
      };
    case 'herbarium':
      return {
        multiVariant: 'specimen-mount',
        multiSlots: 4,
        multiW: 350,
        multiH: 330,
        singleVariant: 'pressed-frame',
        singleW: 265,
        singleH: 310,
        frameColor: '#efe5cf',
        accentColor: '#24352a',
      };
    case 'risograph':
      return {
        multiVariant: 'riso-duotone-frame',
        multiSlots: 4,
        multiW: 345,
        multiH: 325,
        singleVariant: 'obi-strip-card',
        singleW: 290,
        singleH: 275,
        frameColor: '#f6f0e4',
        accentColor: '#d94832',
      };
    case 'swiss':
      return {
        multiVariant: 'swiss-module',
        multiSlots: 4,
        multiW: 355,
        multiH: 325,
        singleVariant: 'blueprint-frame',
        singleW: 285,
        singleH: 285,
        frameColor: '#f0eee8',
        accentColor: theme.accentColors[0],
      };
  }
}

export function getDefaultQuoteMood(themeId: ThemeId): QuoteMoodId {
  return (THEME_DEFINITIONS[themeId] ?? THEME_DEFINITIONS.snapcore).defaultQuoteMood;
}
export function getMoodPack(mood?: QuoteMoodId, themeId?: ThemeId): QuoteMoodPack {
  const id = mood ?? (themeId ? getDefaultQuoteMood(themeId) : 'hangout');
  return QUOTE_MOOD_PACKS[id] ?? QUOTE_MOOD_PACKS.hangout;
}
