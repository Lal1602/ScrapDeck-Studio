import { FilmFilter } from '../types/scene';

export interface FilterSpec {
  id: FilmFilter;
  label: string;
  css: string;
  description: string;
}

export const FILM_FILTERS: FilterSpec[] = [
  {
    id: 'none',
    label: 'Original',
    css: 'none',
    description: 'Warna asli foto tanpa grading tambahan',
  },
  {
    id: 'kodak',
    label: 'Kodak Gold',
    css: 'contrast(1.06) saturate(1.16) sepia(0.14) brightness(1.02)',
    description: 'Hangat keemasan ala film analog 35mm',
  },
  {
    id: 'fuji',
    label: 'Fuji Superia',
    css: 'contrast(1.08) saturate(1.08) hue-rotate(-6deg) brightness(1.03)',
    description: 'Sejuk kehijauan bersih ala kamera Jepang',
  },
  {
    id: 'disposable',
    label: 'Disposable Cam',
    css: 'contrast(1.15) saturate(1.22) sepia(0.08) brightness(0.98)',
    description: 'Kontras tajam & sedikit pop flash kamera saku',
  },
  {
    id: 'vintage',
    label: 'Vintage Fade',
    css: 'contrast(0.92) saturate(0.84) sepia(0.24) brightness(1.05)',
    description: 'Matte lembut bernuansa nostalgia scrapbook',
  },
  {
    id: 'dreamy',
    label: 'Soft Dream',
    css: 'contrast(0.95) saturate(1.12) brightness(1.08) hue-rotate(4deg)',
    description: 'Cerah lembut pastel estetik',
  },
  {
    id: 'bw',
    label: 'Mono Film',
    css: 'grayscale(1) contrast(1.18) brightness(1.02)',
    description: 'Hitam-putih editorial dengan kontras film',
  },
];

export function resolveCssFilter(slotFilter: FilmFilter, globalFilter: FilmFilter): string {
  const effective = slotFilter !== 'none' ? slotFilter : globalFilter;
  const spec = FILM_FILTERS.find((f) => f.id === effective);
  return spec?.css ?? 'none';
}

let cachedGrainDataUrl: string | null = null;

/** Generates a lightweight tileable film-grain PNG data URL once (works cleanly in DOM and Canvas export) */
export function getFilmGrainDataUrl(): string {
  if (cachedGrainDataUrl) return cachedGrainDataUrl;
  if (typeof document === 'undefined') return '';
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 133791;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) & 0xff;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 36;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainDataUrl = canvas.toDataURL('image/png');
  return cachedGrainDataUrl;
}

let cachedCrumpledDataUrl: string | null = null;

/** Generates a subtle tactile folded/crumpled paper crease tile (Ref 7 zine texture) */
export function getCrumpledPaperDataUrl(): string {
  if (cachedCrumpledDataUrl) return cachedCrumpledDataUrl;
  if (typeof document === 'undefined') return '';
  const size = 420;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let s = 918273;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Soft faceted paper folds
  for (let i = 0; i < 36; i++) {
    const x1 = next() * size;
    const y1 = next() * size;
    const x2 = x1 + (next() - 0.5) * 260;
    const y2 = y1 + (next() - 0.5) * 260;
    const x3 = x1 + (next() - 0.5) * 260;
    const y3 = y1 + (next() - 0.5) * 260;
    const shade = Math.round(108 + next() * 44);
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.34)`;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp highlight & shadow crease veins
  for (let i = 0; i < 22; i++) {
    const sx = next() * size;
    const sy = next() * size;
    const ex = sx + (next() - 0.5) * 320;
    const ey = sy + (next() - 0.5) * 320;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(24,24,24,0.34)';
    ctx.lineWidth = 1.2 + next() * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo((sx + ex) / 2 + (next() - 0.5) * 24, (sy + ey) / 2 + (next() - 0.5) * 24);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  cachedCrumpledDataUrl = canvas.toDataURL('image/png');
  return cachedCrumpledDataUrl;
}

const brushMaskCache = new Map<string, string>();

/**
 * Generates a deterministic organic wavy brush/cloud alpha-mask PNG for seamless
 * cross-dissolve backdrop transitions (left = opaque white, right edge = soft wavy transparent).
 * Shared identically between DOM CSS mask-image and Canvas 2D destination-in export.
 */
export function getBrushFadeMaskDataUrl(seed: number, featherRatio: number): string {
  if (typeof document === 'undefined') return '';
  const safeRatio = Math.max(0.06, Math.min(0.48, Number(featherRatio.toFixed(2))));
  const key = `${seed % 97}-${safeRatio}`;
  const hit = brushMaskCache.get(key);
  if (hit) return hit;

  const w = 180;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(w, h);
  const data = img.data;

  // Deterministic wavy edge harmonics so each seam looks hand-feathered, never mechanical
  const p1 = ((seed * 17) % 628) / 100;
  const p2 = ((seed * 31) % 628) / 100;
  const p3 = ((seed * 53) % 628) / 100;
  const solidEnd = 1 - safeRatio;

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    // Organic gentle diagonal + multi-harmonic wave wobble inside the feather band
    const wave =
      Math.sin(ny * Math.PI * 2.5 + p1) * 0.14 +
      Math.sin(ny * Math.PI * 6.0 + p2) * 0.08 +
      Math.cos(ny * Math.PI * 11.0 + p3) * 0.04;
    const localCenter = solidEnd + safeRatio * (0.5 + wave);
    const halfSpread = safeRatio * 0.44;

    for (let x = 0; x < w; x++) {
      const nx = x / (w - 1);
      let alpha: number;
      if (nx <= localCenter - halfSpread) {
        alpha = 1;
      } else if (nx >= localCenter + halfSpread) {
        alpha = 0;
      } else {
        const t = (nx - (localCenter - halfSpread)) / (2 * halfSpread);
        // Smoothstep S-curve (3t^2 - 2t^3) eliminates Mach-band crease lines completely
        const smooth = t * t * (3 - 2 * t);
        alpha = 1 - smooth;
      }
      const idx = (y * w + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  brushMaskCache.set(key, url);
  return url;
}
