import { AspectRatio, SLIDE_HEIGHT_MAP, SLIDE_WIDTH, TornEdgeSide } from '../types/scene';

/** Deterministic PRNG (Mulberry32) so torn edges & ransom letters match 100% on DOM and Canvas export */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getSlideHeight(ratio: AspectRatio): number {
  return SLIDE_HEIGHT_MAP[ratio];
}

export function getTotalWidth(slideCount: number): number {
  return slideCount * SLIDE_WIDTH;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Generates deterministic organic torn-paper polygon vertices in pixel coordinates
 * for an element of size (width, height).
 */
export function generateTornPolygon(
  width: number,
  height: number,
  side: TornEdgeSide,
  seed: number,
  roughness = 22
): Point[] {
  if (side === 'none') {
    return [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ];
  }

  const rand = mulberry32(seed);
  const stepY = Math.max(18, Math.min(34, height / 36));
  const stepX = Math.max(18, Math.min(34, width / 32));
  const pts: Point[] = [];

  const jitter = (amp: number) => (rand() - 0.5) * 2 * amp;

  if (side === 'right' || side === 'left' || side === 'both') {
    const tornLeft = side === 'left' || side === 'both';
    const tornRight = side === 'right' || side === 'both';

    // Top edge
    pts.push({ x: tornLeft ? roughness : 0, y: 0 });
    pts.push({ x: tornRight ? width - roughness : width, y: 0 });

    // Right edge
    if (tornRight) {
      let drift = 0;
      for (let y = stepY; y < height; y += stepY) {
        drift = drift * 0.55 + jitter(roughness * 0.65);
        const x = Math.max(width - roughness * 2.1, Math.min(width, width - roughness + drift + jitter(roughness * 0.35)));
        pts.push({ x, y });
      }
    }
    pts.push({ x: tornRight ? width - roughness : width, y: height });

    // Bottom edge
    pts.push({ x: tornLeft ? roughness : 0, y: height });

    // Left edge (bottom to top)
    if (tornLeft) {
      let drift = 0;
      for (let y = height - stepY; y > 0; y -= stepY) {
        drift = drift * 0.55 + jitter(roughness * 0.65);
        const x = Math.max(0, Math.min(roughness * 2.1, roughness + drift + jitter(roughness * 0.35)));
        pts.push({ x, y });
      }
    }
    return pts;
  }

  if (side === 'diagonal-right' || side === 'diagonal-left') {
    const steps = 42;
    // Keep the diagonal rip cleanly anchored within ±120px of the seam (inside the 165px overlap zone!)
    const edgeSpan = Math.min(235, Math.max(120, width * 0.19));
    const marginOuter = Math.min(44, width * 0.05);
    if (side === 'diagonal-right') {
      const topX = width - marginOuter;
      const botX = Math.max(width * 0.55, width - marginOuter - edgeSpan);
      pts.push({ x: 0, y: 0 });
      pts.push({ x: topX, y: 0 });
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const baseX = topX + (botX - topX) * t;
        const y = t * height;
        pts.push({ x: baseX + jitter(roughness * 0.85), y });
      }
      pts.push({ x: botX, y: height });
      pts.push({ x: 0, y: height });
    } else {
      const topX = marginOuter;
      const botX = Math.min(width * 0.45, marginOuter + edgeSpan);
      pts.push({ x: topX, y: 0 });
      pts.push({ x: width, y: 0 });
      pts.push({ x: width, y: height });
      pts.push({ x: botX, y: height });
      for (let i = steps - 1; i >= 1; i--) {
        const t = i / steps;
        const baseX = topX + (botX - topX) * t;
        const y = t * height;
        pts.push({ x: baseX + jitter(roughness * 0.85), y });
      }
    }
    return pts;
  }

  if (side === 'top' || side === 'bottom') {
    if (side === 'top') {
      for (let x = 0; x <= width; x += stepX) {
        pts.push({ x, y: Math.max(0, roughness + jitter(roughness * 0.7)) });
      }
      pts.push({ x: width, y: height });
      pts.push({ x: 0, y: height });
    } else {
      pts.push({ x: 0, y: 0 });
      pts.push({ x: width, y: 0 });
      for (let x = width; x >= 0; x -= stepX) {
        pts.push({ x, y: Math.min(height, height - roughness + jitter(roughness * 0.7)) });
      }
    }
    return pts;
  }

  return pts;
}

/** Generates a 4-sided organic torn paper outline around a photo card */
export function generateAllSidesTornPolygon(
  width: number,
  height: number,
  seed: number,
  inset = 10,
  amp = 7
): Point[] {
  const rand = mulberry32(seed);
  const j = () => (rand() - 0.5) * 2 * amp;
  const pts: Point[] = [];
  const step = 18;

  for (let x = inset; x <= width - inset; x += step) {
    pts.push({ x, y: inset + j() });
  }
  for (let y = inset; y <= height - inset; y += step) {
    pts.push({ x: width - inset + j(), y });
  }
  for (let x = width - inset; x >= inset; x -= step) {
    pts.push({ x, y: height - inset + j() });
  }
  for (let y = height - inset; y >= inset; y -= step) {
    pts.push({ x: inset + j(), y });
  }
  return pts;
}

/** Converts points into a closed SVG path string */
export function pointsToSvgPath(points: Point[]): string {
  if (points.length === 0) return '';
  return (
    `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} ` +
    points
      .slice(1)
      .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ') +
    ' Z'
  );
}

/** Converts points into a CSS polygon() percentage clip-path for DOM rendering */
export function pointsToCssPolygon(points: Point[], width: number, height: number): string {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  return `polygon(${points
    .map((p) => `${((p.x / w) * 100).toFixed(2)}% ${((p.y / h) * 100).toFixed(2)}%`)
    .join(', ')})`;
}

/** Generates a postage stamp perforated outer SVG path */
export function generatePostageStampPath(width: number, height: number, toothRadius = 7, spacing = 22): string {
  const pts: string[] = [];
  const r = toothRadius;
  const cols = Math.max(4, Math.floor((width - r * 2) / spacing));
  const rows = Math.max(4, Math.floor((height - r * 2) / spacing));
  const stepX = (width - r * 2) / cols;
  const stepY = (height - r * 2) / rows;

  pts.push(`M ${r} ${r}`);
  // Top edge notches
  for (let i = 0; i < cols; i++) {
    const cx = r + (i + 0.5) * stepX;
    const x1 = cx - r * 0.72;
    const x2 = cx + r * 0.72;
    pts.push(`L ${x1.toFixed(1)} ${r}`);
    pts.push(`A ${(r * 0.72).toFixed(1)} ${(r * 0.72).toFixed(1)} 0 0 0 ${x2.toFixed(1)} ${r}`);
  }
  pts.push(`L ${(width - r).toFixed(1)} ${r}`);

  // Right edge notches
  for (let i = 0; i < rows; i++) {
    const cy = r + (i + 0.5) * stepY;
    const y1 = cy - r * 0.72;
    const y2 = cy + r * 0.72;
    pts.push(`L ${(width - r).toFixed(1)} ${y1.toFixed(1)}`);
    pts.push(`A ${(r * 0.72).toFixed(1)} ${(r * 0.72).toFixed(1)} 0 0 0 ${(width - r).toFixed(1)} ${y2.toFixed(1)}`);
  }
  pts.push(`L ${(width - r).toFixed(1)} ${(height - r).toFixed(1)}`);

  // Bottom edge notches
  for (let i = cols - 1; i >= 0; i--) {
    const cx = r + (i + 0.5) * stepX;
    const x1 = cx + r * 0.72;
    const x2 = cx - r * 0.72;
    pts.push(`L ${x1.toFixed(1)} ${(height - r).toFixed(1)}`);
    pts.push(`A ${(r * 0.72).toFixed(1)} ${(r * 0.72).toFixed(1)} 0 0 0 ${x2.toFixed(1)} ${(height - r).toFixed(1)}`);
  }
  pts.push(`L ${r} ${(height - r).toFixed(1)}`);

  // Left edge notches
  for (let i = rows - 1; i >= 0; i--) {
    const cy = r + (i + 0.5) * stepY;
    const y1 = cy + r * 0.72;
    const y2 = cy - r * 0.72;
    pts.push(`L ${r} ${y1.toFixed(1)}`);
    pts.push(`A ${(r * 0.72).toFixed(1)} ${(r * 0.72).toFixed(1)} 0 0 0 ${r} ${y2.toFixed(1)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

/** Generates a deterministic cutout shape SVG path in [0..w, 0..h] */
export function generateCutoutShapePath(
  shape: 'organic' | 'scissor-poly' | 'circle' | 'heart' | 'star' | 'cloud' | 'torn',
  w: number,
  h: number,
  seed: number
): string {
  const cx = w / 2;
  const cy = h / 2;
  const rx = w * 0.46;
  const ry = h * 0.46;

  if (shape === 'scissor-poly') {
    // Sharp angular editorial scissor-cut polygon (Ref 4 Jeon Wonwoo style!)
    const rand = mulberry32(seed);
    const vertices = [
      { x: w * (0.06 + rand() * 0.08), y: h * (0.12 + rand() * 0.08) },
      { x: w * (0.44 + rand() * 0.14), y: h * (0.03 + rand() * 0.05) },
      { x: w * (0.88 + rand() * 0.08), y: h * (0.1 + rand() * 0.1) },
      { x: w * (0.94 + rand() * 0.04), y: h * (0.48 + rand() * 0.14) },
      { x: w * (0.86 + rand() * 0.08), y: h * (0.91 + rand() * 0.05) },
      { x: w * (0.46 + rand() * 0.14), y: h * (0.95 + rand() * 0.03) },
      { x: w * (0.07 + rand() * 0.08), y: h * (0.88 + rand() * 0.07) },
      { x: w * (0.03 + rand() * 0.05), y: h * (0.46 + rand() * 0.14) },
    ];
    return pointsToSvgPath(vertices);
  }

  if (shape === 'circle') {
    const r = Math.min(rx, ry);
    return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
  }

  if (shape === 'heart') {
    return [
      `M ${cx} ${(h * 0.88).toFixed(1)}`,
      `C ${(w * 0.08).toFixed(1)} ${(h * 0.62).toFixed(1)}, ${(w * 0.04).toFixed(1)} ${(h * 0.22).toFixed(1)}, ${(w * 0.28).toFixed(1)} ${(h * 0.14).toFixed(1)}`,
      `C ${(w * 0.41).toFixed(1)} ${(h * 0.1).toFixed(1)}, ${cx.toFixed(1)} ${(h * 0.22).toFixed(1)}, ${cx.toFixed(1)} ${(h * 0.3).toFixed(1)}`,
      `C ${cx.toFixed(1)} ${(h * 0.22).toFixed(1)}, ${(w * 0.59).toFixed(1)} ${(h * 0.1).toFixed(1)}, ${(w * 0.72).toFixed(1)} ${(h * 0.14).toFixed(1)}`,
      `C ${(w * 0.96).toFixed(1)} ${(h * 0.22).toFixed(1)}, ${(w * 0.92).toFixed(1)} ${(h * 0.62).toFixed(1)}, ${cx.toFixed(1)} ${(h * 0.88).toFixed(1)}`,
      'Z',
    ].join(' ');
  }

  if (shape === 'star') {
    const spikes = 5;
    const outerR = Math.min(rx, ry);
    const innerR = outerR * 0.48;
    const pts: Point[] = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    return pointsToSvgPath(pts);
  }

  if (shape === 'cloud') {
    const lobes = 10;
    const pts: Point[] = [];
    for (let i = 0; i < lobes * 4; i++) {
      const t = (i / (lobes * 4)) * Math.PI * 2;
      const wave = 0.86 + 0.14 * Math.abs(Math.sin(t * (lobes / 2)));
      pts.push({ x: cx + Math.cos(t) * rx * wave, y: cy + Math.sin(t) * ry * wave });
    }
    return pointsToSvgPath(pts);
  }

  if (shape === 'torn') {
    return pointsToSvgPath(generateAllSidesTornPolygon(w, h, seed, 14, 10));
  }

  // Organic sticker blob
  const rand = mulberry32(seed);
  const n = 14;
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const factor = 0.82 + rand() * 0.22;
    pts.push({
      x: cx + Math.cos(angle) * rx * factor,
      y: cy + Math.sin(angle) * ry * factor,
    });
  }
  // Smooth closed quadratic curve through midpoints
  let d = '';
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    if (i === 0) {
      const prev = pts[n - 1];
      const startX = (prev.x + curr.x) / 2;
      const startY = (prev.y + curr.y) / 2;
      d += `M ${startX.toFixed(1)} ${startY.toFixed(1)} `;
    }
    d += `Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)} `;
  }
  return d + 'Z';
}

/** Checks if a rotated bounding box overlaps horizontal slide interval [slideLeft, slideRight] */
export function elementIntersectsSlide(
  x: number,
  y: number,
  width: number,
  height: number,
  rotationDeg: number,
  slideIndex: number
): boolean {
  const slideLeft = slideIndex * SLIDE_WIDTH;
  const slideRight = slideLeft + SLIDE_WIDTH;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const halfW = (width * cos + height * sin) / 2 + 48; // +48px margin for drop shadows / outlines / binder clips
  void cy;
  return cx + halfW >= slideLeft && cx - halfW <= slideRight;
}

/** Computes axis-aligned horizontal coverage to highlight elements that cross slide seams */
export function crossesSlideSeam(x: number, width: number, slideCount: number): boolean {
  for (let i = 1; i < slideCount; i++) {
    const seamX = i * SLIDE_WIDTH;
    if (x < seamX - 10 && x + width > seamX + 10) {
      return true;
    }
  }
  return false;
}
