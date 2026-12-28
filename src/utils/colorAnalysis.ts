import { MediaAsset, PhotoFrameElement, SceneElement } from '../types/scene';
import { getFrameInnerBounds, resolveAdaptiveBentoLayout } from './adaptiveGrid';

export interface AnalyzedColor {
  hue: number;
  sat: number;
  light: number;
  hex: string;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/** Computes 64-bit Difference Hash (dHash, 16 hex chars) from a CanvasImageSource on a 9×8 grayscale grid */
function computeVisualDHash(img: CanvasImageSource): string | undefined {
  try {
    const c = document.createElement('canvas');
    c.width = 9;
    c.height = 8;
    const ctx = c.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, 9, 8);
    const data = ctx.getImageData(0, 0, 9, 8).data;
    const luma = new Float32Array(72);
    for (let i = 0; i < 72; i++) {
      const p = i * 4;
      luma[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }
    let hex = '';
    for (let row = 0; row < 8; row++) {
      let byteVal = 0;
      for (let col = 0; col < 8; col++) {
        const left = luma[row * 9 + col];
        const right = luma[row * 9 + col + 1];
        byteVal = (byteVal << 1) | (left > right ? 1 : 0);
      }
      hex += byteVal.toString(16).padStart(2, '0');
    }
    return hex;
  } catch {
    return undefined;
  }
}

/** Fast Laplacian focus-variance sharpness estimator on the 32×32 RGBA buffer */
function computeSharpnessScore(data: Uint8ClampedArray, size: number): number {
  const gray = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const lap =
        4 * gray[idx] - gray[idx - 1] - gray[idx + 1] - gray[idx - size] - gray[idx + size];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }
  if (count === 0) return 0;
  const mean = sum / count;
  return Number(Math.max(0, sumSq / count - mean * mean).toFixed(1));
}

const POPCOUNT_4 = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/** Hamming distance (0..64) between two 16-char 64-bit hex perceptual dHashes */
export function hammingDistanceHex64(a?: string, b?: string): number {
  if (!a || !b || a.length !== 16 || b.length !== 16) return 64;
  let dist = 0;
  for (let i = 0; i < 16; i++) {
    const x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    if (!Number.isNaN(x)) dist += POPCOUNT_4[x & 0xf];
  }
  return dist;
}

/** True when two photos are visually near-identical / burst shots of the same pose */
export function arePhotosVisuallySimilar(
  a: Pick<MediaAsset, 'visualHash' | 'aspectRatio'>,
  b: Pick<MediaAsset, 'visualHash' | 'aspectRatio'>,
  maxHamming = 12
): boolean {
  if (!a.visualHash || !b.visualHash) return false;
  const rA = Math.max(0.25, a.aspectRatio || 1);
  const rB = Math.max(0.25, b.aspectRatio || 1);
  if (Math.abs(Math.log(rA / rB)) > 0.28) return false;
  return hammingDistanceHex64(a.visualHash, b.visualHash) <= maxHamming;
}

export interface SimilarPhotoGroup {
  groupId: string;
  bestId: string;
  redundantIds: string[];
  assets: MediaAsset[];
  minDistance: number;
}

/**
 * Groups near-identical / burst photos using connected components over 64-bit perceptual dHash.
 * Automatically ranks the sharpest, highest-resolution shot as `bestId` (recommended to keep).
 */
export function findSimilarPhotoGroups(photos: MediaAsset[], maxHamming = 12): SimilarPhotoGroup[] {
  const valid = photos.filter((p) => !p.isDemo && !p.isCutout && Boolean(p.visualHash));
  const n = valid.length;
  if (n < 2) return [];

  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const minPairDist = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (arePhotosVisuallySimilar(valid[i], valid[j], maxHamming)) {
        const d = hammingDistanceHex64(valid[i].visualHash, valid[j].visualHash);
        union(i, j);
        const r = find(i);
        minPairDist.set(r, Math.min(minPairDist.get(r) ?? 64, d));
      }
    }
  }

  const buckets = new Map<number, MediaAsset[]>();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    const list = buckets.get(r) ?? [];
    list.push(valid[i]);
    buckets.set(r, list);
  }

  const groups: SimilarPhotoGroup[] = [];
  let gSeq = 1;
  for (const [rootIdx, members] of buckets) {
    if (members.length < 2) continue;
    const qualityScore = (m: MediaAsset) =>
      (m.sharpnessScore ?? 0) * 1.2 + Math.min(20, (m.width * m.height) / 1_000_000) * 18;
    const ranked = [...members].sort((a, b) => qualityScore(b) - qualityScore(a) || comparePhotoNamesNatural(a.name, b.name));
    groups.push({
      groupId: `sim-grp-${gSeq++}`,
      bestId: ranked[0].id,
      redundantIds: ranked.slice(1).map((m) => m.id),
      assets: ranked,
      minDistance: minPairDist.get(rootIdx) ?? maxHamming,
    });
  }

  groups.sort((a, b) => b.assets.length - a.assets.length || a.minDistance - b.minDistance);
  return groups;
}

/** Extracts dominant chromatic color, perceptual dHash, sharpness & dimensions from an image URL */
export async function analyzeImageFromUrl(
  url: string
): Promise<{ width: number; height: number; color: AnalyzedColor; visualHash?: string; sharpnessScore?: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const width = img.naturalWidth || 1000;
      const height = img.naturalHeight || 1000;
      const sampleSize = 32;
      const canvas = document.createElement('canvas');
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d');
      const visualHash = computeVisualDHash(img);
      if (!ctx) {
        resolve({
          width,
          height,
          color: { hue: 30, sat: 40, light: 55, hex: '#b89470' },
          visualHash,
          sharpnessScore: 0,
        });
        return;
      }
      ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
      const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
      const sharpnessScore = computeSharpnessScore(data, sampleSize);

      // Weighted average favoring more saturated non-transparent pixels for stronger color harmony grouping
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let wSum = 0;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 100) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const chroma = max - min;
        const weight = 1 + (chroma / 255) * 2.5;
        rSum += r * weight;
        gSum += g * weight;
        bSum += b * weight;
        wSum += weight;
      }

      if (wSum === 0) {
        resolve({
          width,
          height,
          color: { hue: 0, sat: 0, light: 60, hex: '#999999' },
          visualHash,
          sharpnessScore,
        });
        return;
      }

      const rAvg = rSum / wSum;
      const gAvg = gSum / wSum;
      const bAvg = bSum / wSum;
      const hsl = rgbToHsl(rAvg, gAvg, bAvg);
      resolve({
        width,
        height,
        color: {
          hue: hsl.h,
          sat: hsl.s,
          light: hsl.l,
          hex: rgbToHex(rAvg, gAvg, bAvg),
        },
        visualHash,
        sharpnessScore,
      });
    };
    img.onerror = () => reject(new Error('Gagal membaca gambar'));
    img.src = url;
  });
}

export type AutoFillMode = 'name-order' | 'chronological' | 'color-harmony' | 'ratio-fit' | 'shuffle';

/** Natural numeric filename comparison matching Windows Explorer / macOS Finder (e.g. Render(2) before Render(10)) */
export function comparePhotoNamesNatural(aName: string, bName: string): number {
  return aName.localeCompare(bName, undefined, { numeric: true, sensitivity: 'base' });
}

/** Effective capture timestamp for chronological ordering (EXIF Date Taken preferred, fallback to file lastModified) */
export function getPhotoEffectiveTime(asset: Pick<MediaAsset, 'takenAt' | 'lastModified'>): number {
  return asset.takenAt ?? asset.lastModified ?? 0;
}

export function sortPhotosByOrder(
  photos: MediaAsset[],
  order: 'name-order' | 'chronological' | 'newest'
): MediaAsset[] {
  const copy = [...photos];
  if (order === 'name-order') {
    copy.sort((a, b) => comparePhotoNamesNatural(a.name, b.name));
  } else if (order === 'chronological') {
    copy.sort((a, b) => {
      const ta = getPhotoEffectiveTime(a);
      const tb = getPhotoEffectiveTime(b);
      if (ta !== tb) return ta - tb;
      return comparePhotoNamesNatural(a.name, b.name);
    });
  } else {
    copy.sort((a, b) => {
      const ta = getPhotoEffectiveTime(b);
      const tb = getPhotoEffectiveTime(a);
      if (ta !== tb) return ta - tb;
      return comparePhotoNamesNatural(a.name, b.name);
    });
  }
  return copy;
}

interface SlotTarget {
  elementId: string;
  slotIndex: number; // -1 for background, -2 for cutout
  x: number;
  y: number;
  targetRatio: number;
  isBackground: boolean;
}

/**
 * Accurately computes the inner aspect ratio (width / height) of any slot inside all 27 PhotoFrame variants,
 * automatically reflecting the Pinterest Adaptive Grid Re-Flow when `mediaMap` is provided!
 */
export function estimateSlotAspectRatio(
  el: PhotoFrameElement,
  idx: number,
  mediaMap?: Record<string, MediaAsset>
): number {
  const slotCount = Math.max(1, el.slots.length);
  let targetRatio = el.width / Math.max(1, el.height);

  if (el.variant === 'photobooth') {
    targetRatio = (el.width * 0.88) / Math.max(1, (el.height * 0.84) / slotCount);
  } else if (el.variant === 'filmstrip') {
    targetRatio =
      el.width >= el.height
        ? ((el.width - 36) / slotCount) / Math.max(1, el.height * 0.72)
        : (el.width * 0.72) / Math.max(1, (el.height - 36) / slotCount);
  } else if (el.variant === 'polaroid') {
    targetRatio = Math.max(40, el.width - 36) / Math.max(40, el.height - 108);
  } else if (el.variant === 'postage-stamp') {
    targetRatio = (el.width * 0.836) / Math.max(1, el.height * 0.78);
  } else if (el.variant === 'postcard' || el.variant === 'wax-seal-card') {
    // Auto-Flip Split Card: horizontal wide card splits photo left (58%); vertical card flips to top bookplate photo (62%)!
    targetRatio =
      el.width >= el.height * 1.05
        ? (el.width * 0.56) / Math.max(40, el.height * 0.88)
        : (el.width * 0.88) / Math.max(40, el.height * 0.6);
  } else if (el.variant === 'digicam') {
    targetRatio = 1.33;
  } else if (el.variant === 'crt-monitor') {
    targetRatio = 1.28;
  } else if (el.variant === 'airdrop') {
    targetRatio = (el.width * 0.92) / Math.max(1, el.height * 0.68);
  } else if (el.variant === 'arch-niche' || el.variant === 'airplane-window') {
    targetRatio = (el.width * 0.86) / Math.max(40, el.height * 0.82);
  } else if (el.variant === 'macos-window') {
    const innerW = Math.max(80, el.width - 32);
    const innerH = Math.max(80, el.height - 76);
    if (slotCount >= 6) {
      targetRatio = (innerW / 3) / Math.max(1, innerH / 2);
    } else {
      targetRatio =
        idx < 2
          ? (innerW / 2) / Math.max(1, innerH * 0.52)
          : (innerW / 3) / Math.max(1, innerH * 0.44);
    }
  } else if (el.variant === 'phone-mockup') {
    const rows = slotCount >= 6 ? 3 : 2;
    targetRatio = (el.width * 0.44) / Math.max(1, (el.height * 0.76) / rows);
  } else if (el.variant === 'spiral-notebook') {
    const pageW = Math.max(80, (el.width - 52) / 2 - 58);
    const pageH = Math.max(80, el.height * 0.76);
    if (slotCount >= 6) {
      targetRatio =
        idx === 0 || idx === 5
          ? pageW / Math.max(1, pageH * 0.48)
          : (pageW / 2) / Math.max(1, pageH * 0.48);
    } else {
      targetRatio = pageW / Math.max(1, pageH * 0.46);
    }
  } else {
    // All adaptive Asymmetric Bento multi-slot & single-slot frames
    const cells = resolveAdaptiveBentoLayout(el, mediaMap);
    const cell = cells.find((c) => c.slotIndex === idx) ?? cells[0];
    const { innerW, innerH } = getFrameInnerBounds(el);
    if (cell) {
      const cellW = Math.max(28, cell.w * innerW - 8);
      const cellH = Math.max(28, cell.h * innerH - 8);
      targetRatio = cellW / cellH;
    }
  }

  return Math.max(0.25, Math.min(3.5, targetRatio));
}

/**
 * Collects all photo-fillable slots across the scene sorted cleanly left-to-right (slide 1 -> 20)
 */
export function collectFillableSlots(
  elements: SceneElement[],
  includeBackgrounds: boolean,
  onlyEmpty: boolean
): SlotTarget[] {
  const targets: SlotTarget[] = [];

  for (const el of elements) {
    if (el.kind === 'background' && includeBackgrounds && el.fillType === 'photo' && el.slot) {
      if (!onlyEmpty || !el.slot.mediaId) {
        targets.push({
          elementId: el.id,
          slotIndex: -1,
          x: el.x,
          y: el.y,
          targetRatio: el.width / Math.max(1, el.height),
          isBackground: true,
        });
      }
    } else if (el.kind === 'photoFrame') {
      el.slots.forEach((slot, idx) => {
        if (onlyEmpty && slot.mediaId) return;
        targets.push({
          elementId: el.id,
          slotIndex: idx,
          x: el.x + idx * 12,
          y: el.y,
          targetRatio: estimateSlotAspectRatio(el, idx),
          isBackground: false,
        });
      });
    } else if (el.kind === 'cutout' && el.shapeMask !== 'free') {
      // Template polygon/shape cutouts auto-fill cleanly with regular photos (no transparent PNG required!)
      if (!onlyEmpty || !el.mediaId) {
        targets.push({
          elementId: el.id,
          slotIndex: -2,
          x: el.x,
          y: el.y,
          targetRatio: el.width / Math.max(1, el.height),
          isBackground: false,
        });
      }
    }
  }

  // Sort strictly slide-by-slide (Slide 1 -> Slide N), then clean top-to-bottom / left-to-right reading order inside each slide!
  targets.sort((a, b) => {
    const slideA = Math.floor(Math.max(0, a.x) / 1080);
    const slideB = Math.floor(Math.max(0, b.x) / 1080);
    if (slideA !== slideB) return slideA - slideB;
    const bandA = Math.floor(a.y / 180);
    const bandB = Math.floor(b.y / 180);
    if (bandA !== bandB) return bandA - bandB;
    if (a.x !== b.x) return a.x - b.x;
    return a.y - b.y;
  });
  return targets;
}

/**
 * Smart Bulk Auto-Fill:
 * - 'name-order'    : STRICT 1:1 natural filename sequence (FullSizeRender(1) -> (2) -> ... -> IMG_9169), zero scrambling!
 * - 'chronological' : STRICT 1:1 capture-time sequence (EXIF Date Taken -> file lastModified), zero scrambling!
 * - 'color-harmony' : Continuous HSL tonal wave with local aspect-ratio fitting
 * - 'ratio-fit'     : Orientation-pure frame clustering & portrait/landscape aspect-ratio matching
 */
export function computeSmartAssignments(
  elements: SceneElement[],
  photos: MediaAsset[],
  mode: AutoFillMode,
  options: {
    includeBackgrounds: boolean;
    onlyEmpty: boolean;
    allowRepeat?: boolean;
    avoidSimilarNeighbors?: boolean;
    excludeSlideIndices?: Set<number>;
    excludeMediaIds?: Set<string>;
  }
): Map<string, string> {
  const excludeMedia = options.excludeMediaIds;
  const usable = photos.filter((p) => !p.isCutout && (!excludeMedia || !excludeMedia.has(p.id)));
  const assignments = new Map<string, string>();
  if (usable.length === 0) return assignments;

  const rawTargets = collectFillableSlots(elements, options.includeBackgrounds, options.onlyEmpty);
  const excludeSlides = options.excludeSlideIndices;
  const targets = excludeSlides && excludeSlides.size > 0
    ? rawTargets.filter((t) => {
        if (t.isBackground) return true;
        const sIdx = Math.floor(Math.max(0, t.x) / 1080);
        return !excludeSlides.has(sIdx);
      })
    : rawTargets;
  if (targets.length === 0) return assignments;

  // Step 1: Order photos according to requested mode
  const ordered = [...usable];
  if (mode === 'name-order') {
    ordered.sort((a, b) => comparePhotoNamesNatural(a.name, b.name));
  } else if (mode === 'chronological' || mode === 'ratio-fit') {
    ordered.sort((a, b) => {
      const ta = getPhotoEffectiveTime(a);
      const tb = getPhotoEffectiveTime(b);
      if (ta !== tb) return ta - tb;
      return comparePhotoNamesNatural(a.name, b.name);
    });
  } else if (mode === 'color-harmony') {
    // Smooth cinematic color journey: neutral/bright -> cool sky/teal -> green/nature -> warm sunset/amber -> cozy twilight
    const hueScore = (p: MediaAsset) => {
      if (p.dominantSat < 14) return 380 + p.dominantLight; // neutrals grouped cleanly
      // Rotate hue circle so blues (~200) -> greens (~120) -> warm golds/pinks (~30/340) flow smoothly
      const shifted = (p.dominantHue + 180) % 360;
      return shifted + (100 - p.dominantLight) * 0.15;
    };
    ordered.sort((a, b) => hueScore(a) - hueScore(b));
  } else {
    // Fisher-Yates shuffle
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
    }
  }

  // Step 2: Harmonize backdrop slots first via smooth tonal (luminance + hue) chaining
  // so adjacent slide backgrounds never clash violently (dark <-> blinding bright) at seams!
  const bgTargets = targets.filter((t) => t.isBackground);
  const fgTargets = targets.filter((t) => !t.isBackground);

  const tonalDistance = (a: MediaAsset, b: MediaAsset) => {
    const dLight = Math.abs(a.dominantLight - b.dominantLight) * 1.85;
    const rawHue = Math.abs(a.dominantHue - b.dominantHue);
    const circHue = Math.min(rawHue, 360 - rawHue);
    const satWeight = Math.min(a.dominantSat, b.dominantSat) / 100;
    const dHue = (circHue / 180) * 42 * satWeight;
    const dSat = Math.abs(a.dominantSat - b.dominantSat) * 0.35;
    return dLight + dHue + dSat;
  };

  if (bgTargets.length > 0) {
    // Prefer wider/landscape photos for panoramic backdrops, falling back gracefully to all photos
    const landscapeFirst = [...usable].sort((a, b) => b.aspectRatio - a.aspectRatio);
    const bgCandidateCount = Math.min(usable.length, Math.max(bgTargets.length, Math.ceil(usable.length * 0.6)));
    const bgPool = landscapeFirst.slice(0, bgCandidateCount);

    // Greedy perceptual tonal chain starting from the brightest open-sky photo
    const remaining = [...bgPool].sort((a, b) => b.dominantLight - a.dominantLight);
    const chainedBg: MediaAsset[] = [];
    if (remaining.length > 0) {
      chainedBg.push(remaining.shift()!);
      while (remaining.length > 0) {
        const last = chainedBg[chainedBg.length - 1];
        let bestI = 0;
        let bestD = Number.POSITIVE_INFINITY;
        for (let i = 0; i < remaining.length; i++) {
          const d = tonalDistance(last, remaining[i]);
          if (d < bestD) {
            bestD = d;
            bestI = i;
          }
        }
        chainedBg.push(remaining.splice(bestI, 1)[0]);
      }
    }

    // Ping-pong if fewer photos than backdrop segments so loop-around NEVER jumps dark -> bright!
    const smoothSeq: MediaAsset[] =
      chainedBg.length > 2
        ? [...chainedBg, ...chainedBg.slice(1, -1).reverse()]
        : chainedBg;

    bgTargets.forEach((target, idx) => {
      const picked = smoothSeq[idx % Math.max(1, smoothSeq.length)];
      if (picked) {
        assignments.set(`${target.elementId}::${target.slotIndex}`, picked.id);
      }
    });
  }

  // Step 3: Strict 1:1 Sequential Placement for 'name-order' & 'chronological'
  if (fgTargets.length === 0) return assignments;

  const allowRepeat = options.allowRepeat ?? true;
  const avoidSimilar = options.avoidSimilarNeighbors ?? false;

  if (mode === 'name-order' || mode === 'chronological') {
    if (!avoidSimilar) {
      for (let i = 0; i < fgTargets.length; i++) {
        if (!allowRepeat && i >= ordered.length) break;
        const photo = ordered[i % ordered.length];
        assignments.set(`${fgTargets[i].elementId}::${fgTargets[i].slotIndex}`, photo.id);
      }
      return assignments;
    }

    // Sequential with Anti-Cluster: keep timeline/folder order, but defer near-identical burst siblings
    // so two lookalike poses never sit inside the same frame or adjacent slot!
    const remaining: MediaAsset[] = [];
    if (allowRepeat) {
      while (remaining.length < fgTargets.length) remaining.push(...ordered);
    } else {
      remaining.push(...ordered);
    }
    const framePlaced = new Map<string, MediaAsset[]>();
    const slidePlaced = new Map<number, MediaAsset[]>();
    for (let i = 0; i < fgTargets.length; i++) {
      if (remaining.length === 0) break;
      const t = fgTargets[i];
      const sIdx = Math.floor(Math.max(0, t.x) / 1080);
      const inFrame = framePlaced.get(t.elementId) ?? [];
      const inSlide = slidePlaced.get(sIdx) ?? [];

      let pickIdx = 0;
      const scanLimit = Math.min(remaining.length, 24);
      let bestPen = Infinity;
      for (let k = 0; k < scanLimit; k++) {
        const cand = remaining[k];
        const sameFrameSim = inFrame.some((p) => arePhotosVisuallySimilar(cand, p, 14));
        const sameSlideSim = inSlide.some((p) => arePhotosVisuallySimilar(cand, p, 12));
        const pen = (sameFrameSim ? 100 : 0) + (sameSlideSim ? 25 : 0) + k * 0.2;
        if (pen < bestPen) {
          bestPen = pen;
          pickIdx = k;
          if (!sameFrameSim && !sameSlideSim) break;
        }
      }
      const chosen = remaining.splice(pickIdx, 1)[0];
      assignments.set(`${t.elementId}::${t.slotIndex}`, chosen.id);
      inFrame.push(chosen);
      inSlide.push(chosen);
      framePlaced.set(t.elementId, inFrame);
      slidePlaced.set(sIdx, inSlide);
    }
    return assignments;
  }

  // Orientation-Pure Frame Clustering + Windowed Aspect-Ratio Matching + Visual Anti-Cluster Spreading
  const pool: MediaAsset[] = [];
  if (allowRepeat) {
    while (pool.length < fgTargets.length) {
      pool.push(...ordered);
    }
  } else {
    pool.push(...ordered);
  }
  const available = allowRepeat ? pool.slice(0, Math.max(fgTargets.length, ordered.length)) : pool;
  const usedIndices = new Set<number>();

  // Helper to classify photo orientation cleanly
  const classifyOrient = (ratio: number): 'portrait' | 'square' | 'landscape' => {
    if (ratio < 0.9) return 'portrait';
    if (ratio > 1.12) return 'landscape';
    return 'square';
  };

  // Group foreground slots by parent element so multi-slot frames get cohesive, orientation-pure photo cohorts!
  const frameGroups: Array<{ elementId: string; slots: SlotTarget[] }> = [];
  const groupMap = new Map<string, { elementId: string; slots: SlotTarget[] }>();
  for (const t of fgTargets) {
    let g = groupMap.get(t.elementId);
    if (!g) {
      g = { elementId: t.elementId, slots: [] };
      groupMap.set(t.elementId, g);
      frameGroups.push(g);
    }
    g.slots.push(t);
  }

  // Build quick element lookup so we know which multi-slot frames can adapt cleanly to portrait vs landscape cohorts
  const elementById = new Map<string, SceneElement>();
  for (const el of elements) elementById.set(el.id, el);

  const windowSize =
    mode === 'shuffle' || mode === 'ratio-fit'
      ? available.length
      : Math.min(28, Math.max(12, Math.floor(ordered.length / 3)));
  const ratioWeight = mode === 'ratio-fit' ? 3.2 : 2.1;
  const orientPenaltyWeight = mode === 'ratio-fit' ? 1.15 : 0.7;
  const orderWeight = mode === 'ratio-fit' ? 0.002 : mode === 'shuffle' ? 0.01 : 0.04;

  const countRemainingByOrient = () => {
    let portrait = 0;
    let landscape = 0;
    let square = 0;
    for (let i = 0; i < available.length; i++) {
      if (usedIndices.has(i)) continue;
      const o = classifyOrient(available[i].aspectRatio || 1);
      if (o === 'portrait') portrait++;
      else if (o === 'landscape') landscape++;
      else square++;
    }
    return { portrait, landscape, square };
  };

  let cursor = 0;
  const slidePlacedAssets = new Map<number, MediaAsset[]>();

  for (const group of frameGroups) {
    const isMultiSlot = group.slots.length >= 2;
    const parentEl = elementById.get(group.elementId);
    const groupSlideIdx = Math.floor(Math.max(0, group.slots[0]?.x ?? 0) / 1080);
    const framePlacedAssets: MediaAsset[] = [];
    const slideSiblings = slidePlacedAssets.get(groupSlideIdx) ?? [];
    slidePlacedAssets.set(groupSlideIdx, slideSiblings);
    const isAdaptiveMulti =
      isMultiSlot &&
      parentEl?.kind === 'photoFrame' &&
      parentEl.variant !== 'photobooth' &&
      parentEl.variant !== 'filmstrip' &&
      parentEl.variant !== 'spiral-notebook' &&
      parentEl.variant !== 'macos-window' &&
      parentEl.variant !== 'phone-mockup';

    // Choose a pure cohort orientation for adaptive multi-slot frames whenever enough same-orientation photos remain!
    let preferredCohort: 'portrait' | 'landscape' | null = null;
    if (isMultiSlot && mode === 'ratio-fit') {
      const rem = countRemainingByOrient();
      const avgTargetRatio =
        group.slots.reduce((sum, s) => sum + s.targetRatio, 0) / Math.max(1, group.slots.length);
      const frameLikesLand = avgTargetRatio > 1.05;
      const needed = group.slots.length;

      if (isAdaptiveMulti) {
        // Adaptive multi-slot frames can flip seamlessly to match whichever pure cohort can fill ALL slots cleanly!
        if (frameLikesLand && rem.landscape >= needed) {
          preferredCohort = 'landscape';
        } else if (!frameLikesLand && rem.portrait >= needed) {
          preferredCohort = 'portrait';
        } else if (rem.portrait >= needed && rem.portrait >= rem.landscape) {
          preferredCohort = 'portrait';
        } else if (rem.landscape >= needed) {
          preferredCohort = 'landscape';
        }
      } else {
        // Non-adaptive multi-slot frames prefer their natural orientation if available
        if (frameLikesLand && rem.landscape >= needed) preferredCohort = 'landscape';
        else if (!frameLikesLand && rem.portrait >= needed) preferredCohort = 'portrait';
      }
    }

    for (const target of group.slots) {
      while (cursor < available.length && usedIndices.has(cursor)) {
        cursor++;
      }
      let bestIdx = -1;
      let bestCost = Number.POSITIVE_INFINITY;
      let checked = 0;

      const desiredRatio =
        preferredCohort === 'portrait'
          ? 0.68
          : preferredCohort === 'landscape'
            ? 1.45
            : target.targetRatio;
      const targetIsLand = desiredRatio > 1.12;
      const targetIsPort = desiredRatio < 0.9;

      for (let i = cursor; i < available.length && checked < windowSize; i++) {
        if (usedIndices.has(i)) continue;
        checked++;
        const photo = available[i];
        const photoRatio = Math.max(0.25, photo.aspectRatio || 1);
        const photoOrient = classifyOrient(photoRatio);

        const ratioPenalty = Math.abs(Math.log(photoRatio / Math.max(0.25, desiredRatio)));
        const orientMismatch =
          (targetIsLand && photoOrient === 'portrait') || (targetIsPort && photoOrient === 'landscape') ? 1 : 0;
        // Strong cohort cohesion bonus so a 6-slot frame stays 100% same-orientation (no lone square/landscape spoiler!)
        const cohortMismatch =
          preferredCohort !== null && photoOrient !== preferredCohort ? (photoOrient === 'square' ? 0.65 : 1.8) : 0;

        // Visual Anti-Cluster penalty: keep burst/lookalike poses far apart (never side-by-side in the same frame!)
        let similarPenalty = 0;
        if (avoidSimilar && photo.visualHash) {
          if (framePlacedAssets.some((placed) => arePhotosVisuallySimilar(photo, placed, 14))) {
            similarPenalty += 9.5;
          } else if (slideSiblings.some((placed) => arePhotosVisuallySimilar(photo, placed, 13))) {
            similarPenalty += 4.5;
          }
        }

        const orderPenalty = (checked - 1) * orderWeight;
        const cost =
          ratioPenalty * ratioWeight +
          orientMismatch * orientPenaltyWeight +
          cohortMismatch * 2.2 +
          similarPenalty +
          orderPenalty;
        if (cost < bestCost) {
          bestCost = cost;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) {
        if (!allowRepeat) break;
        bestIdx = cursor % available.length;
      }
      usedIndices.add(bestIdx);
      const pickedPhoto = available[bestIdx];
      framePlacedAssets.push(pickedPhoto);
      slideSiblings.push(pickedPhoto);
      assignments.set(`${target.elementId}::${target.slotIndex}`, pickedPhoto.id);
    }
  }

  return assignments;
}
