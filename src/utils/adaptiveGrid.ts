import { MediaAsset, PhotoFrameElement } from '../types/scene';

export interface AdaptiveGridDims {
  cols: number;
  rows: number;
}

/** Normalized (0..1) rectangle inside a frame's inner photo container for a specific slotIndex. */
export interface BentoCell {
  slotIndex: number;
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

/** Parses a hex color and determines whether it is visually dark (luminance < 0.34). */
export function isDarkHex(color?: string): boolean {
  if (!color) return false;
  const clean = color.trim().toLowerCase();
  if (!clean.startsWith('#')) return false;
  let hex = clean.slice(1);
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length < 6) return false;
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.34;
}

/**
 * Returns the harmonious warm paper surface backing color for a PhotoFrame's slots.
 * Never returns harsh black `#000`/`#141518` for light editorial/scrapbook frames!
 */
export function resolveFramePaperBg(el: Pick<PhotoFrameElement, 'variant' | 'frameColor'>): string {
  if (
    el.variant === 'filmstrip' ||
    el.variant === 'contact-loupe' ||
    el.variant === 'phone-mockup' ||
    el.variant === 'crt-monitor' ||
    el.variant === 'digicam'
  ) {
    return '#232429';
  }
  if (isDarkHex(el.frameColor)) {
    return '#2a2723';
  }
  return el.frameColor && el.frameColor.startsWith('#') ? el.frameColor : '#f4efe6';
}

/** Computes inner content area (width, height) for a PhotoFrameElement. */
export function getFrameInnerBounds(el: PhotoFrameElement): { innerW: number; innerH: number } {
  const w = Math.max(80, el.width);
  const h = Math.max(80, el.height);

  switch (el.variant) {
    case 'museum-mat': {
      const padX = Math.max(24, Math.round(w * 0.085));
      const padTop = Math.max(24, Math.round(h * 0.08));
      const padBottom = Math.max(46, Math.round(h * 0.135));
      return { innerW: Math.max(60, w - padX * 2), innerH: Math.max(60, h - padTop - padBottom) };
    }
    case 'folio-plate':
      return { innerW: Math.max(60, w - 48), innerH: Math.max(60, h - 98) };
    case 'specimen-mount':
      return { innerW: Math.max(60, w - 52), innerH: Math.max(60, h - 84) };
    case 'deckle-folio':
      return { innerW: Math.max(60, w - 56), innerH: Math.max(60, h - 86) };
    case 'botanical-film':
      return { innerW: Math.max(60, w - (w >= h ? 48 : 80)), innerH: Math.max(60, h - (w >= h ? 88 : 48)) };
    case 'pressed-frame':
      return { innerW: Math.max(60, w - 64), innerH: Math.max(60, h - 96) };
    case 'riso-duotone-frame':
      return { innerW: Math.max(60, w - 44), innerH: Math.max(60, h - 78) };
    case 'obi-strip-card':
      return { innerW: Math.max(60, w - 88), innerH: Math.max(60, h - 28) };
    case 'contact-loupe':
      return { innerW: Math.max(60, w - 36), innerH: Math.max(60, h - 68) };
    case 'blueprint-frame':
      return { innerW: Math.max(60, w - 36), innerH: Math.max(60, h - 68) };
    case 'swiss-module':
      return { innerW: Math.max(60, w - 32), innerH: Math.max(60, h - 72) };
    case 'index-folio':
      return { innerW: Math.max(60, w - 28), innerH: Math.max(60, h - 28) };
    case 'torn-photo':
      return { innerW: Math.max(60, w - 32), innerH: Math.max(60, h - 32) };
    case 'mini-grid':
      return { innerW: Math.max(60, w - 28), innerH: Math.max(60, h - 28 - (el.caption ? 34 : 0)) };
    case 'macos-window':
      return { innerW: Math.max(60, w - 32), innerH: Math.max(60, h - 76) };
    case 'phone-mockup':
      return { innerW: Math.max(60, w - 46), innerH: Math.max(60, h - 140) };
    case 'photobooth':
      return { innerW: Math.max(60, w * 0.86), innerH: Math.max(60, h * 0.84) };
    case 'filmstrip':
      return { innerW: Math.max(60, w - (w >= h ? 48 : 80)), innerH: Math.max(60, h - (w >= h ? 80 : 48)) };
    default:
      return { innerW: Math.max(60, w - 32), innerH: Math.max(60, h - 48) };
  }
}

/**
 * Resolves the optimal uniform (cols, rows) grid for a multi-slot frame.
 */
export function resolveAdaptiveGrid(
  el: PhotoFrameElement,
  mediaMap?: Record<string, MediaAsset>
): AdaptiveGridDims {
  const count = Math.max(1, el.slots.length);
  if (count === 1) return { cols: 1, rows: 1 };

  const { innerW, innerH } = getFrameInnerBounds(el);

  const photoRatios: number[] = [];
  if (mediaMap) {
    for (const sl of el.slots) {
      if (!sl.mediaId) continue;
      const asset = mediaMap[sl.mediaId];
      if (asset && asset.width > 0 && asset.height > 0) {
        photoRatios.push(Math.max(0.35, Math.min(2.6, asset.aspectRatio || asset.width / asset.height)));
      }
    }
  }

  if (el.variant === 'photobooth') {
    return el.width > el.height * 1.1 ? { cols: count, rows: 1 } : { cols: 1, rows: count };
  }
  if (el.variant === 'filmstrip') {
    return el.width >= el.height ? { cols: count, rows: 1 } : { cols: 1, rows: count };
  }

  let candidates: AdaptiveGridDims[];
  if (count === 2) {
    candidates = [
      { cols: 2, rows: 1 },
      { cols: 1, rows: 2 },
    ];
  } else if (count === 3) {
    candidates = [
      { cols: 3, rows: 1 },
      { cols: 1, rows: 3 },
    ];
  } else if (count === 4) {
    candidates = [
      { cols: 2, rows: 2 },
      { cols: 4, rows: 1 },
      { cols: 1, rows: 4 },
    ];
  } else if (count === 5) {
    candidates = [
      { cols: 3, rows: 2 },
      { cols: 5, rows: 1 },
    ];
  } else {
    candidates = [
      { cols: 3, rows: 2 },
      { cols: 2, rows: 3 },
      { cols: 6, rows: 1 },
    ];
  }

  if (photoRatios.length === 0) {
    if (el.gridLayout === '1x4') return { cols: 1, rows: 4 };
    if (el.gridLayout === '1x3') return { cols: 1, rows: 3 };
    if (el.gridLayout === '2x3') return { cols: 2, rows: 3 };
    if (el.gridLayout === '3x2') return { cols: 3, rows: 2 };
    if (el.gridLayout === '2x2') return { cols: 2, rows: 2 };
    if (count === 2) return innerW >= innerH * 0.92 ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
    if (count === 3) return innerW >= innerH ? { cols: 3, rows: 1 } : { cols: 1, rows: 3 };
    if (count === 4) return { cols: 2, rows: 2 };
    return innerW >= innerH ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 };
  }

  const gap = 10;
  let best = candidates[0];
  let bestScore = Infinity;

  for (const cand of candidates) {
    const cellW = Math.max(24, (innerW - gap * (cand.cols - 1)) / cand.cols);
    const cellH = Math.max(24, (innerH - gap * (cand.rows - 1)) / cand.rows);
    const cellRatio = cellW / cellH;

    let distortion = 0;
    for (const pr of photoRatios) {
      distortion += Math.abs(Math.log(cellRatio / pr));
    }
    distortion /= photoRatios.length;

    let aestheticPenalty = 0;
    if (cellRatio < 0.34) aestheticPenalty += (0.34 - cellRatio) * 3.2;
    if (cellRatio > 2.8) aestheticPenalty += (cellRatio - 2.8) * 0.45;
    if (cellW < 78 || cellH < 78) aestheticPenalty += 0.55;

    const totalScore = distortion + aestheticPenalty;
    if (totalScore < bestScore) {
      bestScore = totalScore;
      best = cand;
    }
  }

  return best;
}

interface RawRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Builds clean uniform grid rects (0..1) for `count` items. */
function makeUniformRects(cols: number, rows: number, count: number): RawRect[] {
  const out: RawRect[] = [];
  const cw = 1 / cols;
  const ch = 1 / rows;
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    if (row >= rows) break;
    out.push({ x: col * cw, y: row * ch, w: cw, h: ch });
  }
  return out;
}

/**
 * Generates curated, zero-dead-space Pinterest Asymmetric Bento templates (normalized 0..1)
 * for any 2..6 slot multi-photo frame!
 * Every single template tiles the exact [0..1]×[0..1] rectangle 100% cleanly with zero overlap and zero void.
 */
function buildBentoCandidates(count: number): RawRect[][] {
  if (count === 2) {
    return [
      makeUniformRects(2, 1, 2), // 2 equal vertical cols
      makeUniformRects(1, 2, 2), // 2 equal horizontal rows
      // Asymmetric 62/38 horizontal split (1 wide + 1 tall!)
      [
        { x: 0, y: 0, w: 0.62, h: 1 },
        { x: 0.62, y: 0, w: 0.38, h: 1 },
      ],
      // Asymmetric 60/40 vertical split
      [
        { x: 0, y: 0, w: 1, h: 0.58 },
        { x: 0, y: 0.58, w: 1, h: 0.42 },
      ],
    ];
  }

  if (count === 3) {
    return [
      makeUniformRects(3, 1, 3),
      makeUniformRects(1, 3, 3),
      // Hero Top Wide (44%) + 2 Tall Side-by-Side Bottom (56%) — iconic Pinterest 3-photo bento!
      [
        { x: 0, y: 0, w: 1, h: 0.44 },
        { x: 0, y: 0.44, w: 0.5, h: 0.56 },
        { x: 0.5, y: 0.44, w: 0.5, h: 0.56 },
      ],
      // Hero Left Tall (52%) + 2 Stacked Wide Right (48%)
      [
        { x: 0, y: 0, w: 0.52, h: 1 },
        { x: 0.52, y: 0, w: 0.48, h: 0.5 },
        { x: 0.52, y: 0.5, w: 0.48, h: 0.5 },
      ],
    ];
  }

  if (count === 4) {
    return [
      makeUniformRects(2, 2, 4),
      makeUniformRects(4, 1, 4),
      makeUniformRects(1, 4, 4),
      // 1 Wide Top Hero (42%) + 3 Tall Portrait Columns Below (58%) — Pinterest 1-wide + 3-tall!
      [
        { x: 0, y: 0, w: 1, h: 0.42 },
        { x: 0, y: 0.42, w: 1 / 3, h: 0.58 },
        { x: 1 / 3, y: 0.42, w: 1 / 3, h: 0.58 },
        { x: 2 / 3, y: 0.42, w: 1 / 3, h: 0.58 },
      ],
      // 1 Tall Left Hero (46%) + 3 Stacked Wide Right (54%)
      [
        { x: 0, y: 0, w: 0.46, h: 1 },
        { x: 0.46, y: 0, w: 0.54, h: 1 / 3 },
        { x: 0.46, y: 1 / 3, w: 0.54, h: 1 / 3 },
        { x: 0.46, y: 2 / 3, w: 0.54, h: 1 / 3 },
      ],
      // Unequal 2×2 Editorial Split: Top row taller (60% for 2 portraits), Bottom row wider (40% for 2 landscapes!)
      [
        { x: 0, y: 0, w: 0.5, h: 0.6 },
        { x: 0.5, y: 0, w: 0.5, h: 0.6 },
        { x: 0, y: 0.6, w: 0.5, h: 0.4 },
        { x: 0.5, y: 0.6, w: 0.5, h: 0.4 },
      ],
    ];
  }

  if (count === 5) {
    return [
      // Classic 2 Top (48%) + 3 Bottom (52%)
      [
        { x: 0, y: 0, w: 0.5, h: 0.48 },
        { x: 0.5, y: 0, w: 0.5, h: 0.48 },
        { x: 0, y: 0.48, w: 1 / 3, h: 0.52 },
        { x: 1 / 3, y: 0.48, w: 1 / 3, h: 0.52 },
        { x: 2 / 3, y: 0.48, w: 1 / 3, h: 0.52 },
      ],
      // 1 Wide Top Hero (38%) + 4 Tall Columns Below (62%)
      [
        { x: 0, y: 0, w: 1, h: 0.38 },
        { x: 0, y: 0.38, w: 0.25, h: 0.62 },
        { x: 0.25, y: 0.38, w: 0.25, h: 0.62 },
        { x: 0.5, y: 0.38, w: 0.25, h: 0.62 },
        { x: 0.75, y: 0.38, w: 0.25, h: 0.62 },
      ],
      // 2 Tall Left (55% width) + 3 Stacked Right (45% width)
      [
        { x: 0, y: 0, w: 0.28, h: 1 },
        { x: 0.28, y: 0, w: 0.28, h: 1 },
        { x: 0.56, y: 0, w: 0.44, h: 1 / 3 },
        { x: 0.56, y: 1 / 3, w: 0.44, h: 1 / 3 },
        { x: 0.56, y: 2 / 3, w: 0.44, h: 1 / 3 },
      ],
    ];
  }

  // 6 slots (the most common maximalist editorial plate!)
  return [
    makeUniformRects(3, 2, 6),
    makeUniformRects(2, 3, 6),
    // 5-Portrait + 1-Landscape / 4-Portrait + 2-Landscape Pinterest Asymmetric Bento A:
    // Top row: 4 tall vertical portraits (56% height) | Bottom row: 2 wider landscape/square plates (44% height)
    [
      { x: 0, y: 0, w: 0.25, h: 0.56 },
      { x: 0.25, y: 0, w: 0.25, h: 0.56 },
      { x: 0.5, y: 0, w: 0.25, h: 0.56 },
      { x: 0.75, y: 0, w: 0.25, h: 0.56 },
      { x: 0, y: 0.56, w: 0.5, h: 0.44 },
      { x: 0.5, y: 0.56, w: 0.5, h: 0.44 },
    ],
    // Asymmetric Bento B: Left tall 3×2 portraits (62%)? No — 3-row mixed:
    // Top row: 3 tall portraits (52% height) | Middle/Bottom: 2 portraits + 1 wide 2-col hero on bottom!
    // Exact 6-slot magazine spread:
    // Row 1 (50%): 3 cols [0..1/3, 1/3..2/3, 2/3..1]
    // Row 2 (50%): Left 2 cols merged wide (0..0.55) split? Wait: 3 + 3 with unequal widths [0.28, 0.28, 0.44] on bottom!
    [
      { x: 0, y: 0, w: 1 / 3, h: 0.54 },
      { x: 1 / 3, y: 0, w: 1 / 3, h: 0.54 },
      { x: 2 / 3, y: 0, w: 1 / 3, h: 0.54 },
      { x: 0, y: 0.54, w: 0.27, h: 0.46 },
      { x: 0.27, y: 0.54, w: 0.27, h: 0.46 },
      { x: 0.54, y: 0.54, w: 0.46, h: 0.46 },
    ],
    // Asymmetric Bento C: 1 Wide Top Hero (34%) + 3 Portraits Mid (33%) + 2 Wide Bottom (33%)
    [
      { x: 0, y: 0, w: 1, h: 0.34 },
      { x: 0, y: 0.34, w: 1 / 3, h: 0.36 },
      { x: 1 / 3, y: 0.34, w: 1 / 3, h: 0.36 },
      { x: 2 / 3, y: 0.34, w: 1 / 3, h: 0.36 },
      { x: 0, y: 0.7, w: 0.5, h: 0.3 },
      { x: 0.5, y: 0.7, w: 0.5, h: 0.3 },
    ],
  ];
}

/**
 * Pinterest Asymmetric Bento Layout Solver (100% shared across DOM, Auto-Fill & HD 1080×1350 Exporter).
 * Evaluates both clean uniform grids and curated Asymmetric Bento templates against the ACTUAL
 * aspect ratios of every photo inside `el.slots`, assigning the widest photos to the widest cells
 * and the tallest photos to the tallest cells — 100% Full-Bleed, 0% lone shrunken boxes, 0% empty voids!
 */
export function resolveAdaptiveBentoLayout(
  el: PhotoFrameElement,
  mediaMap?: Record<string, MediaAsset>
): BentoCell[] {
  const count = Math.max(1, el.slots.length);
  if (count === 1) {
    return [{ slotIndex: 0, x: 0, y: 0, w: 1, h: 1 }];
  }

  // Fixed-strip physical frames stay strictly linear
  if (el.variant === 'photobooth' || el.variant === 'filmstrip' || count > 6) {
    const { cols, rows } = resolveAdaptiveGrid(el, mediaMap);
    return makeUniformRects(cols, rows, Math.min(count, cols * rows)).map((r, i) => ({
      slotIndex: i,
      ...r,
    }));
  }

  const { innerW, innerH } = getFrameInnerBounds(el);

  // Extract natural aspect ratio per slot (null if empty)
  const slotEntries = el.slots.map((sl, slotIndex) => {
    const asset = sl.mediaId && mediaMap ? mediaMap[sl.mediaId] : undefined;
    const ratio =
      asset && asset.width > 0 && asset.height > 0
        ? Math.max(0.35, Math.min(2.6, asset.aspectRatio || asset.width / asset.height))
        : null;
    return { slotIndex, ratio };
  });

  const filled = slotEntries.filter((e): e is { slotIndex: number; ratio: number } => e.ratio !== null);

  // If no photos assigned yet (blueprint mode), use clean uniform grid
  if (filled.length === 0) {
    const { cols, rows } = resolveAdaptiveGrid(el, mediaMap);
    return makeUniformRects(cols, rows, Math.min(count, cols * rows)).map((r, i) => ({
      slotIndex: i,
      ...r,
    }));
  }

  // Check whether all photos in this frame share roughly the same orientation (homogeneous)
  const minR = Math.min(...filled.map((f) => f.ratio));
  const maxR = Math.max(...filled.map((f) => f.ratio));
  const isMixedOrientations = maxR / Math.max(0.2, minR) >= 1.38;

  const candidates = buildBentoCandidates(count);
  // Sort slots by descending aspect ratio (widest first) so we optimally pair wide photos <-> wide cells!
  const sortedSlots = [...slotEntries].sort((a, b) => (b.ratio ?? 1) - (a.ratio ?? 1));

  let bestCells: BentoCell[] = [];
  let bestScore = Infinity;

  candidates.forEach((rects, candIdx) => {
    if (rects.length < count) return;
    // Slight elegance preference (0.045) for clean uniform grids when photos are homogeneous,
    // while mixed-orientation frames freely unlock Pinterest Asymmetric Bento!
    const isAsymmetric = candIdx >= (count === 4 ? 3 : count === 5 ? 0 : 2);
    const complexityPenalty = isAsymmetric && !isMixedOrientations ? 0.14 : 0;

    // Pair widest cells with widest photos, preserving natural order when cell ratios tie
    const indexedRects = rects.map((r, rectIdx) => ({
      rectIdx,
      rect: r,
      cellRatio: (r.w * innerW) / Math.max(1, r.h * innerH),
      pxW: r.w * innerW,
      pxH: r.h * innerH,
    }));

    const paired: Array<{ slotIndex: number; rect: RawRect; cellRatio: number; pxW: number; pxH: number; photoRatio: number | null }> = [];
    if (!isAsymmetric) {
      // Uniform grid: keep exact sequential slot order 0..count-1!
      for (let i = 0; i < count; i++) {
        const ir = indexedRects[i];
        paired.push({
          slotIndex: i,
          rect: ir.rect,
          cellRatio: ir.cellRatio,
          pxW: ir.pxW,
          pxH: ir.pxH,
          photoRatio: slotEntries[i].ratio,
        });
      }
    } else {
      // Asymmetric Bento: rank cells widest -> tallest and pair with widest -> tallest photos!
      const sortedRects = [...indexedRects].sort((a, b) => b.cellRatio - a.cellRatio || a.rectIdx - b.rectIdx);
      for (let i = 0; i < count; i++) {
        const ir = sortedRects[i];
        const se = sortedSlots[i];
        paired.push({
          slotIndex: se.slotIndex,
          rect: ir.rect,
          cellRatio: ir.cellRatio,
          pxW: ir.pxW,
          pxH: ir.pxH,
          photoRatio: se.ratio,
        });
      }
    }

    let distortion = 0;
    let worstDistortion = 0;
    let aestheticPenalty = complexityPenalty;
    for (const p of paired) {
      if (p.photoRatio !== null) {
        const d = Math.abs(Math.log(p.cellRatio / p.photoRatio));
        distortion += d;
        if (d > worstDistortion) worstDistortion = d;
      }
      if (p.cellRatio < 0.34) aestheticPenalty += (0.34 - p.cellRatio) * 3.0;
      if (p.cellRatio > 2.9) aestheticPenalty += (p.cellRatio - 2.9) * 0.45;
      if (p.pxW < 72 || p.pxH < 72) aestheticPenalty += 0.65;
    }

    // Weight BOTH mean distortion AND worst-case outlier distortion so 1 lone misfit photo
    // immediately triggers a sleek Asymmetric Bento instead of getting mangled!
    const score = distortion / Math.max(1, filled.length) + worstDistortion * 0.42 + aestheticPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestCells = paired
        .map((p) => ({
          slotIndex: p.slotIndex,
          x: p.rect.x,
          y: p.rect.y,
          w: p.rect.w,
          h: p.rect.h,
        }))
        .sort((a, b) => a.slotIndex - b.slotIndex);
    }
  });

  return bestCells;
}
