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
    css: 'contrast(1.01) saturate(0.94) sepia(0.11) brightness(1.03)',
    description: 'Hangat analog lembut tetap jernih & tajam (bebas kabut kusam)',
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

const topoAtlasCache = new Map<string, string>();

/**
 * Generates a tileable 720×720 seamless topographic field-atlas SVG data URL
 * (elevation contour rings, organic watercolor washes, cartographic survey crosshairs & coordinate marks).
 * Shared 1:1 between DOM BackgroundView and Canvas 2D Export/Preview IG!
 */
export function getTopoAtlasTileDataUrl(isDark: boolean): string {
  const key = isDark ? 'dark' : 'light';
  const hit = topoAtlasCache.get(key);
  if (hit) return hit;

  const line = isDark ? '#d8e3cb' : '#203326';
  const accent = isDark ? '#e6b29a' : '#8d4834';
  const washA = isDark ? '#324d3c' : '#7f9670';
  const washB = isDark ? '#142019' : '#c6ab85';
  const opMain = isDark ? '0.16' : '0.14';
  const opFine = isDark ? '0.10' : '0.09';
  const opGrid = isDark ? '0.09' : '0.08';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720">
    <defs>
      <radialGradient id="w1" cx="28%" cy="24%" r="48%">
        <stop offset="0%" stop-color="${washA}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${washA}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="w2" cx="78%" cy="74%" r="50%">
        <stop offset="0%" stop-color="${washB}" stop-opacity="0.24"/>
        <stop offset="100%" stop-color="${washB}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="w3" cx="74%" cy="18%" r="36%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.11"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Soft organic watercolor / tea-stained atmospheric washes -->
    <rect width="720" height="720" fill="url(#w1)"/>
    <rect width="720" height="720" fill="url(#w2)"/>
    <rect width="720" height="720" fill="url(#w3)"/>

    <!-- Fine cartographic meridian grid + survey crosshairs -->
    <g fill="none" stroke="${line}" stroke-opacity="${opGrid}" stroke-width="1">
      <line x1="180" y1="0" x2="180" y2="720" stroke-dasharray="4 10"/>
      <line x1="540" y1="0" x2="540" y2="720" stroke-dasharray="4 10"/>
      <line x1="0" y1="180" x2="720" y2="180" stroke-dasharray="4 10"/>
      <line x1="0" y1="540" x2="720" y2="540" stroke-dasharray="4 10"/>
    </g>
    <g fill="none" stroke="${line}" stroke-opacity="${opMain}" stroke-width="1.2">
      <path d="M 173 180 H 187 M 180 173 V 187"/>
      <path d="M 533 180 H 547 M 540 173 V 187"/>
      <path d="M 173 540 H 187 M 180 533 V 547"/>
      <path d="M 533 540 H 547 M 540 533 V 547"/>
      <circle cx="360" cy="360" r="3" fill="${accent}" fill-opacity="0.34" stroke="none"/>
    </g>

    <!-- Primary Topographic Ridge Contour Cluster A (top-left peak) -->
    <g fill="none" stroke="${line}" stroke-linecap="round">
      <path d="M 48 188 C 62 96, 164 42, 262 66 C 348 88, 392 178, 344 252 C 296 326, 174 342, 102 292 C 58 262, 38 228, 48 188 Z" stroke-opacity="${opFine}" stroke-width="1.2"/>
      <path d="M 94 188 C 106 122, 178 82, 248 100 C 312 116, 340 182, 304 234 C 268 286, 180 296, 130 262 C 98 240, 86 216, 94 188 Z" stroke-opacity="${opMain}" stroke-width="1.4"/>
      <path d="M 142 188 C 150 144, 196 120, 238 134 C 276 146, 290 188, 266 218 C 242 248, 188 254, 158 232 C 142 220, 138 204, 142 188 Z" stroke-opacity="${opMain}" stroke-width="1.2"/>
      <path d="M 184 186 C 190 166, 212 158, 230 166 C 246 174, 248 194, 234 206 C 220 218, 196 216, 186 204 C 182 198, 182 192, 184 186 Z" stroke-opacity="${opMain}" stroke-width="1.3"/>
      <polygon points="214,178 220,189 208,189" fill="${accent}" fill-opacity="0.32" stroke="none"/>

      <!-- Secondary Topographic Ridge Cluster B (bottom-right saddle) -->
      <path d="M 392 522 C 406 426, 512 374, 616 404 C 696 428, 720 512, 676 588 C 632 664, 510 688, 434 636 C 394 608, 382 564, 392 522 Z" stroke-opacity="${opFine}" stroke-width="1.2"/>
      <path d="M 442 526 C 454 458, 526 420, 598 442 C 654 460, 674 522, 640 574 C 606 626, 520 640, 468 604 C 440 584, 434 554, 442 526 Z" stroke-opacity="${opMain}" stroke-width="1.4"/>
      <path d="M 494 530 C 502 488, 546 464, 586 480 C 620 494, 630 532, 608 560 C 586 588, 536 594, 508 572 C 494 560, 490 544, 494 530 Z" stroke-opacity="${opMain}" stroke-width="1.2"/>
      <path d="M 538 532 C 544 514, 566 508, 582 518 C 594 526, 594 544, 580 552 C 566 560, 544 556, 538 544 Z" stroke-opacity="${opMain}" stroke-width="1.2"/>

      <!-- Seamless edge-bridging elevation waves (match left=right & top=bottom cleanly!) -->
      <path d="M 0 360 C 120 320, 240 412, 360 364 C 480 316, 600 400, 720 360" stroke-opacity="${opFine}" stroke-width="1.2"/>
      <path d="M 0 392 C 132 356, 250 444, 368 394 C 486 344, 598 430, 720 392" stroke-opacity="${opFine}" stroke-width="1" stroke-dasharray="8 8"/>
      <path d="M 0 64 C 140 12, 280 92, 420 44 C 540 2, 640 94, 720 64" stroke-opacity="${opFine}" stroke-width="1.1"/>
      <path d="M 360 0 C 318 140, 412 260, 362 390 C 312 520, 404 610, 360 720" stroke-opacity="${opFine}" stroke-width="1"/>
    </g>

    <!-- Subtle Cartographic Elevation Micro-Labels -->
    <g fill="${line}" fill-opacity="${isDark ? '0.24' : '0.22'}" font-family="monospace" font-size="9.5" letter-spacing="2">
      <text x="192" y="172">1235M</text>
      <text x="548" y="506">07°S · 112°E</text>
      <text x="26" y="348">ELEV. CONTOUR</text>
    </g>
  </svg>`;

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  topoAtlasCache.set(key, url);
  return url;
}
