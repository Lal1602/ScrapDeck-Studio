import JSZip from 'jszip';
import {
  BackgroundElement,
  CarouselProject,
  CutoutElement,
  DrawingElement,
  FilmFilter,
  MediaAsset,
  PhotoFrameElement,
  PhotoSlot,
  SceneElement,
  SLIDE_WIDTH,
  StickerElement,
  TextElement,
  WidgetElement,
} from '../types/scene';
import {
  getBrushFadeMaskDataUrl,
  getCrumpledPaperDataUrl,
  getFilmGrainDataUrl,
  getTopoAtlasTileDataUrl,
  resolveCssFilter,
} from '../utils/filters';
import {
  elementIntersectsSlide,
  generateAllSidesTornPolygon,
  generateCutoutShapePath,
  generatePostageStampPath,
  generateTornPolygon,
  getSlideHeight,
  mulberry32,
  Point,
} from '../utils/geometry';
import { isDarkHex, resolveAdaptiveBentoLayout, resolveFramePaperBg } from '../utils/adaptiveGrid';
import { isElementVisibleAtOrnamentLevel } from '../templates/ornamentEngine';

const RANSOM_PALETTE = [
  { bg: '#141518', fg: '#f8f6f1' },
  { bg: '#f4f0e8', fg: '#141518' },
  { bg: '#1d4ed8', fg: '#ffffff' },
  { bg: '#dc2626', fg: '#ffffff' },
  { bg: '#27272a', fg: '#facc15' },
  { bg: '#d6d0c4', fg: '#18181b' },
  { bg: '#0f172a', fg: '#e2e8f0' },
  { bg: '#e5e7eb', fg: '#111827' },
];

const RANSOM_FONTS = [
  '"Playfair Display", serif',
  '"Plus Jakarta Sans", sans-serif',
  '"Space Mono", monospace',
  '"Instrument Serif", serif',
  '"Courier Prime", monospace',
];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${url}`));
    img.src = url;
  });
}

async function preloadSceneImages(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>
): Promise<Map<string, HTMLImageElement>> {
  const ids = new Set<string>();
  for (const el of project.elements) {
    if (el.kind === 'background' && el.slot?.mediaId) ids.add(el.slot.mediaId);
    if (el.kind === 'photoFrame') {
      el.slots.forEach((s) => {
        if (s.mediaId) ids.add(s.mediaId);
      });
    }
    if (el.kind === 'cutout' && el.mediaId) ids.add(el.mediaId);
  }

  const cache = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(ids).map(async (id) => {
      const asset = mediaMap[id];
      if (!asset) return;
      try {
        const img = await loadImage(asset.url);
        cache.set(id, img);
      } catch {
        // Skip unreadable image gracefully
      }
    })
  );

  // Also preload grain & crumpled paper tiles
  const grainUrl = getFilmGrainDataUrl();
  if (grainUrl) {
    try {
      const grainImg = await loadImage(grainUrl);
      cache.set('__grain__', grainImg);
    } catch {
      // ignore
    }
  }
  const crumpledUrl = getCrumpledPaperDataUrl();
  if (crumpledUrl) {
    try {
      const crumpledImg = await loadImage(crumpledUrl);
      cache.set('__crumpled__', crumpledImg);
    } catch {
      // ignore
    }
  }

  // Preload seamless topographic field-atlas tiles (light + dark) if any background uses topo-atlas
  if (project.elements.some((el) => el.kind === 'background' && el.paperTexture === 'topo-atlas')) {
    await Promise.all([
      loadImage(getTopoAtlasTileDataUrl(false))
        .then((img) => cache.set('__topo_light__', img))
        .catch(() => {}),
      loadImage(getTopoAtlasTileDataUrl(true))
        .then((img) => cache.set('__topo_dark__', img))
        .catch(() => {}),
    ]);
  }

  // Preload organic brush-fade alpha masks for any seamless brush-fade backgrounds
  await Promise.all(
    project.elements.map(async (el) => {
      if (el.kind === 'background' && el.blendMode === 'brush-fade') {
        const fw = Math.max(120, Math.min(el.width * 0.45, el.featherWidth ?? 330));
        const ratio = fw / Math.max(1, el.width);
        const maskUrl = getBrushFadeMaskDataUrl(el.tornSeed, ratio);
        if (maskUrl) {
          try {
            const maskImg = await loadImage(maskUrl);
            cache.set(`__brushmask__${el.id}`, maskImg);
          } catch {
            // ignore
          }
        }
      }
    })
  );

  return cache;
}

function tracePolygon(ctx: CanvasRenderingContext2D, pts: Point[]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

/**
 * Progressive high-quality downsampler for Canvas 2D:
 * Single-pass drawImage() in Chromium drops pixels when shrinking >2.1x (making 4-up grids blurry).
 * Halving stepwise with imageSmoothingQuality='high' produces Lightroom-grade crisp faces & edges.
 */
function drawImageCrisp(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  drawW: number,
  drawH: number
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const m = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  const scaleFactor = m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1;
  const targetPxW = Math.max(1, Math.round(drawW * scaleFactor));
  const targetPxH = Math.max(1, Math.round(drawH * scaleFactor));

  // Only run multi-step halving when shrinking >2.15x in actual output pixels
  if (typeof document === 'undefined' || (iw <= targetPxW * 2.15 && ih <= targetPxH * 2.15)) {
    ctx.drawImage(img, dx, dy, drawW, drawH);
    return;
  }

  let curSource: CanvasImageSource = img;
  let curW = iw;
  let curH = ih;
  let stepCanvas: HTMLCanvasElement | null = null;

  while (curW > targetPxW * 2.15 || curH > targetPxH * 2.15) {
    const nextW = Math.max(targetPxW, Math.round(curW * 0.5));
    const nextH = Math.max(targetPxH, Math.round(curH * 0.5));
    const tmp = document.createElement('canvas');
    tmp.width = nextW;
    tmp.height = nextH;
    const tctx = tmp.getContext('2d');
    if (!tctx) break;
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(curSource, 0, 0, curW, curH, 0, 0, nextW, nextH);
    curSource = tmp;
    stepCanvas = tmp;
    curW = nextW;
    curH = nextH;
    if (curW === targetPxW && curH === targetPxH) break;
  }

  ctx.drawImage(stepCanvas ?? img, 0, 0, curW, curH, dx, dy, drawW, drawH);
}

/** Draws an image with CSS object-fit: cover + panX/panY/zoom + optional film filter inside a rectangle */
function drawSlotCover(
  ctx: CanvasRenderingContext2D,
  slot: PhotoSlot | undefined,
  imgCache: Map<string, HTMLImageElement>,
  x: number,
  y: number,
  w: number,
  h: number,
  globalFilter: FilmFilter,
  radius = 0,
  paperBgColor = '#f4efe6'
) {
  ctx.save();
  if (radius > 0) {
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }

  const img = slot?.mediaId ? imgCache.get(slot.mediaId) : undefined;
  if (!img || !slot) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#e7e5e4');
    g.addColorStop(1, '#d6d3d1');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#78716c';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slot?.label || 'Photo', x + w / 2, y + h / 2);
    ctx.restore();
    return;
  }

  const cssFilter = resolveCssFilter(slot.filter, globalFilter);
  if (cssFilter !== 'none') {
    ctx.filter = cssFilter;
  }

  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;

  if (slot.fitMode === 'editorial-mat') {
    // Pinterest Archival Paper Mount: warm tactile paper matching parent frame + crisp print border + warm contact shadow + frosted mini-tape (0% black bars!)
    const isDarkPaper = isDarkHex(paperBgColor);
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = paperBgColor;
    ctx.fillRect(x, y, w, h);

    // Subtle paper grain dots
    ctx.fillStyle = isDarkPaper ? 'rgba(255,250,240,0.06)' : 'rgba(96,84,68,0.09)';
    for (let gx = x + 7; gx < x + w; gx += 14) {
      for (let gy = y + 7; gy < y + h; gy += 14) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Recessed archival hairline frame
    const hairX = Math.max(4, Math.round(w * 0.04));
    const hairY = Math.max(4, Math.round(h * 0.04));
    ctx.strokeStyle = isDarkPaper ? 'rgba(244,238,226,0.16)' : 'rgba(122,108,88,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + hairX, y + hairY, Math.max(2, w - hairX * 2), Math.max(2, h - hairY * 2));

    const padX = Math.max(8, Math.round(w * 0.07));
    const padY = Math.max(8, Math.round(h * 0.07));
    const innerW = Math.max(12, w - padX * 2);
    const innerH = Math.max(12, h - padY * 2);
    const scaleContain = Math.min(innerW / iw, innerH / ih);
    const drawW = iw * scaleContain;
    const drawH = ih * scaleContain;
    const dx = x + (w - drawW) * 0.5;
    const dy = y + (h - drawH) * 0.5;

    // Warm contact drop shadow + tight warm-white physical print border
    ctx.shadowColor = isDarkPaper ? 'rgba(0, 0, 0, 0.42)' : 'rgba(42, 35, 26, 0.22)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = isDarkPaper ? '#f2ede4' : '#fffdf9';
    ctx.fillRect(dx - 3, dy - 3, drawW + 6, drawH + 6);
    ctx.restore();

    ctx.save();
    if (cssFilter !== 'none') ctx.filter = cssFilter;
    drawImageCrisp(ctx, img, dx, dy, drawW, drawH);
    ctx.restore();

    // Delicate frosted archival mini-tape at top center
    const tapeW = Math.max(24, Math.min(54, Math.round(w * 0.3)));
    drawMiniTape(
      ctx,
      x + w * 0.5,
      y + Math.max(8, h * 0.05),
      tapeW,
      11,
      -2,
      isDarkPaper ? 'rgba(244,238,226,0.42)' : 'rgba(218,206,186,0.68)'
    );

    ctx.restore();
    return;
  }

  if (slot.fitMode === 'contain') {
    // Harmonized paper backing matching parent frame (never pitch-black on light frames!)
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = paperBgColor;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    const scaleContain = Math.min(w / iw, h / ih);
    const drawW = iw * scaleContain;
    const drawH = ih * scaleContain;
    const dx = x + (w - drawW) * 0.5;
    const dy = y + (h - drawH) * 0.5;
    drawImageCrisp(ctx, img, dx, dy, drawW, drawH);
    ctx.restore();
    return;
  }

  const scaleCover = Math.max(w / iw, h / ih) * Math.max(1, slot.zoom);
  const drawW = iw * scaleCover;
  const drawH = ih * scaleCover;

  const extraX = drawW - w;
  const extraY = drawH - h;
  // Full 0..1 edge-to-edge pan travel matching PhotoSlotView & CutoutView 1:1
  const posX = 0.5 - slot.panX * 0.5;
  const posY = 0.5 - slot.panY * 0.5;
  const dx = x - extraX * posX;
  const dy = y - extraY * posY;

  drawImageCrisp(ctx, img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawMiniTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rotDeg: number,
  color = 'rgba(244, 242, 236, 0.56)'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.shadowColor = 'rgba(0,0,0,0.16)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 6, -h / 2 + 4);
  ctx.lineTo(w / 2 - 6, -h / 2 + 4);
  ctx.stroke();
  ctx.restore();
}

function drawBackgroundContentRaw(
  ctx: CanvasRenderingContext2D,
  el: BackgroundElement,
  imgCache: Map<string, HTMLImageElement>,
  globalFilter: FilmFilter
) {
  const { width: w, height: h, fillType, color, colorEnd, gradientAngle = 135, paperTexture, slot } = el;
  if (fillType === 'photo' && slot) {
    drawSlotCover(ctx, slot, imgCache, 0, 0, w, h, globalFilter);
    if (paperTexture === 'topo-atlas') {
      // Atmospheric forest/parchment mist tint + translucent elevation contour lines matching DOM 1:1
      ctx.save();
      const tint = ctx.createLinearGradient(0, 0, w * 0.4, h);
      tint.addColorStop(0, `${color}a8`);
      tint.addColorStop(0.52, `${color}78`);
      tint.addColorStop(1, `${colorEnd ?? color}9e`);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);

      const topoImg = imgCache.get(isDarkHex(color) ? '__topo_dark__' : '__topo_light__');
      if (topoImg) {
        const pat = ctx.createPattern(topoImg, 'repeat');
        if (pat) {
          ctx.globalAlpha = 0.8;
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
        }
      }
      ctx.restore();
    }
  } else {
    if (fillType === 'gradient' && colorEnd) {
      const rad = ((gradientAngle - 90) * Math.PI) / 180;
      const dx = Math.cos(rad) * w * 0.5;
      const dy = Math.sin(rad) * h * 0.5;
      const g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
      g.addColorStop(0, color);
      g.addColorStop(1, colorEnd);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
    }

    if (paperTexture === 'grid') {
      ctx.strokeStyle = 'rgba(60, 55, 48, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
    } else if (paperTexture === 'dot') {
      ctx.fillStyle = 'rgba(60, 55, 48, 0.16)';
      for (let gx = 14; gx < w; gx += 28) {
        for (let gy = 14; gy < h; gy += 28) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (paperTexture === 'linen') {
      ctx.fillStyle = 'rgba(110, 92, 72, 0.045)';
      for (let gy = 0; gy < h; gy += 7) ctx.fillRect(0, gy, w, 2);
      for (let gx = 0; gx < w; gx += 7) ctx.fillRect(gx, 0, 2, h);
    } else if (paperTexture === 'kraft') {
      const kg = ctx.createLinearGradient(0, 0, w, h);
      kg.addColorStop(0, 'rgba(212,182,140,0.22)');
      kg.addColorStop(1, 'rgba(182,146,102,0.14)');
      ctx.fillStyle = kg;
      ctx.fillRect(0, 0, w, h);
    } else if (paperTexture === 'topo-atlas') {
      const dark = isDarkHex(color);
      const topoImg = imgCache.get(dark ? '__topo_dark__' : '__topo_light__');
      if (topoImg) {
        const pat = ctx.createPattern(topoImg, 'repeat');
        if (pat) {
          ctx.save();
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }
      ctx.fillStyle = dark ? 'rgba(216,227,203,0.08)' : 'rgba(38,54,40,0.10)';
      for (let gx = 12; gx < w; gx += 24) {
        for (let gy = 12; gy < h; gy += 24) {
          ctx.fillRect(gx, gy, 1.3, 1.3);
        }
      }
    }
  }
}

function drawBackgroundElement(
  ctx: CanvasRenderingContext2D,
  el: BackgroundElement,
  imgCache: Map<string, HTMLImageElement>,
  globalFilter: FilmFilter
) {
  const { width: w, height: h, tornEdge, tornSeed, blendMode, featherWidth = 300 } = el;
  const effectiveBlend =
    blendMode ?? (tornEdge === 'diagonal-right' || tornEdge === 'diagonal-left' ? 'diagonal-torn' : tornEdge !== 'none' ? 'torn-edge' : 'none');

  // Seamless Soft-Feather or Organic Brush-Fade cross-dissolve via offscreen destination-in mask
  if (effectiveBlend === 'soft-feather' || effectiveBlend === 'brush-fade') {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(w));
    off.height = Math.max(1, Math.round(h));
    const offCtx = off.getContext('2d');
    if (offCtx) {
      drawBackgroundContentRaw(offCtx, el, imgCache, globalFilter);
      offCtx.globalCompositeOperation = 'destination-in';

      const brushImg = effectiveBlend === 'brush-fade' ? imgCache.get(`__brushmask__${el.id}`) : undefined;
      if (brushImg) {
        offCtx.drawImage(brushImg, 0, 0, off.width, off.height);
      } else {
        // Silky multi-stop S-curve alpha feather matching DOM BackgroundView 1:1
        const fw = Math.max(120, Math.min(off.width * 0.45, featherWidth));
        const solidW = Math.max(0, off.width - fw);
        const maskGrad = offCtx.createLinearGradient(0, 0, off.width, 0);
        const s0 = solidW / off.width;
        const r = fw / off.width;
        maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
        maskGrad.addColorStop(Math.min(1, s0), 'rgba(0,0,0,1)');
        maskGrad.addColorStop(Math.min(1, s0 + r * 0.2), 'rgba(0,0,0,0.88)');
        maskGrad.addColorStop(Math.min(1, s0 + r * 0.45), 'rgba(0,0,0,0.56)');
        maskGrad.addColorStop(Math.min(1, s0 + r * 0.7), 'rgba(0,0,0,0.22)');
        maskGrad.addColorStop(Math.min(1, s0 + r * 0.88), 'rgba(0,0,0,0.05)');
        maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
        offCtx.fillStyle = maskGrad;
        offCtx.fillRect(0, 0, off.width, off.height);
      }

      ctx.drawImage(off, 0, 0, w, h);
      return;
    }
  }

  const isTornMode =
    (effectiveBlend === 'diagonal-torn' || effectiveBlend === 'torn-edge') && tornEdge !== 'none';
  const outerPts = isTornMode ? generateTornPolygon(w, h, tornEdge, tornSeed, 24) : null;
  const innerPts = isTornMode
    ? generateTornPolygon(w, h, tornEdge, tornSeed + 7, 16).map((p) => {
        if (tornEdge === 'right' || tornEdge === 'diagonal-right') return { x: Math.max(0, p.x - 10), y: p.y };
        if (tornEdge === 'left' || tornEdge === 'diagonal-left') return { x: Math.min(w, p.x + 10), y: p.y };
        return p;
      })
    : null;

  if (outerPts) {
    ctx.save();
    if (el.tornShadow) {
      ctx.shadowColor = 'rgba(18, 14, 10, 0.28)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
    }
    tracePolygon(ctx, outerPts);
    ctx.fillStyle = el.tornPaperColor ?? '#fbf7ef';
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (innerPts) {
    tracePolygon(ctx, innerPts);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
  }

  drawBackgroundContentRaw(ctx, el, imgCache, globalFilter);
  ctx.restore();
}

function drawPhotoFrameElement(
  ctx: CanvasRenderingContext2D,
  el: PhotoFrameElement,
  imgCache: Map<string, HTMLImageElement>,
  globalFilter: FilmFilter,
  mediaMap: Record<string, MediaAsset>
) {
  const {
    variant,
    width: w,
    height: h,
    slots,
    frameColor,
    accentColor,
    caption,
    subCaption,
    captionFont = '"Caveat", cursive',
    tapeStyle = 'none',
    tapeColor,
    tornSeed = 777,
    showShadow = true,
  } = el;

  const paperBg = resolveFramePaperBg(el);
  const bentoCells = resolveAdaptiveBentoLayout(el, mediaMap);

  const drawAdaptiveGrid = (gx: number, gy: number, gw: number, gh: number, gap = 10, radius = 0) => {
    const half = gap / 2;
    for (const cell of bentoCells) {
      const padL = cell.x > 0.001 ? half : 0;
      const padR = cell.x + cell.w < 0.999 ? half : 0;
      const padT = cell.y > 0.001 ? half : 0;
      const padB = cell.y + cell.h < 0.999 ? half : 0;
      const cx = gx + cell.x * gw + padL;
      const cy = gy + cell.y * gh + padT;
      const cw = Math.max(8, cell.w * gw - padL - padR);
      const ch = Math.max(8, cell.h * gh - padT - padB);
      drawSlotCover(ctx, slots[cell.slotIndex], imgCache, cx, cy, cw, ch, globalFilter, radius, paperBg);
    }
  };

  const applyShadow = () => {
    if (!showShadow) return;
    ctx.shadowColor = 'rgba(15, 14, 12, 0.28)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
  };

  const drawTapeOverlay = () => {
    if (tapeStyle === 'top-center') {
      drawMiniTape(ctx, w / 2, 0, w * 0.38, 42, -3, tapeColor);
    } else if (tapeStyle === 'top-corners') {
      drawMiniTape(ctx, 26, 4, 115, 34, -32, tapeColor);
      drawMiniTape(ctx, w - 26, 4, 115, 34, 30, tapeColor);
    } else if (tapeStyle === 'side-left') {
      drawMiniTape(ctx, 4, h / 2, 110, 36, 84, tapeColor);
    }
  };

  if (variant === 'polaroid') {
    const padX = Math.round(w * 0.055);
    const padTop = Math.round(w * 0.055);
    const padBottom = Math.round(h * 0.175);
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 4);
    ctx.fill();
    ctx.restore();

    drawSlotCover(ctx, slots[0], imgCache, padX, padTop, w - padX * 2, h - padTop - padBottom, globalFilter);

    if (caption) {
      ctx.save();
      ctx.fillStyle = frameColor === '#18181b' ? '#f4f4f5' : '#2c2623';
      const fs = Math.max(24, Math.round(w * 0.088));
      ctx.font = `600 ${fs}px ${captionFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption, w / 2, h - padBottom / 2, w - 40);
      ctx.restore();
    }
    drawTapeOverlay();
    return;
  }

  if (variant === 'torn-photo') {
    const outerPts = generateAllSidesTornPolygon(w, h, tornSeed, 4, 8);
    const innerPts = generateAllSidesTornPolygon(w, h, tornSeed + 19, 20, 6);
    ctx.save();
    applyShadow();
    tracePolygon(ctx, outerPts);
    ctx.fillStyle = frameColor;
    ctx.fill();
    ctx.restore();

    ctx.save();
    tracePolygon(ctx, innerPts);
    ctx.clip();
    if (slots.length <= 1) {
      drawSlotCover(ctx, slots[0], imgCache, 0, 0, w, h, globalFilter, 0, paperBg);
    } else {
      ctx.fillStyle = paperBg;
      ctx.fillRect(0, 0, w, h);
      drawAdaptiveGrid(14, 14, w - 28, h - 28, 8, 2);
    }
    ctx.restore();
    drawTapeOverlay();
    return;
  }

  // ==================== V7 HIGHCRAFT SOVEREIGN FRAMES ====================

  if (variant === 'museum-mat') {
    const isDark = isDarkHex(frameColor || '#f5f1e8');
    const padX = Math.max(24, Math.round(w * 0.085));
    const padTop = Math.max(24, Math.round(h * 0.08));
    const padBottom = Math.max(46, Math.round(h * 0.135));
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f5f1e8';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Fine outer gallery frame rule & recessed bevel
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(204, 169, 103, 0.38)' : 'rgba(138, 124, 102, 0.36)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.strokeStyle = isDark ? 'rgba(204, 169, 103, 0.48)' : 'rgba(181, 152, 92, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padX - 6, padTop - 6, w - (padX - 6) * 2, h - padTop - padBottom + 12);
    ctx.restore();

    drawAdaptiveGrid(padX, padTop, w - padX * 2, h - padTop - padBottom, 14, 0);

    ctx.save();
    ctx.fillStyle = isDark ? '#f0e7d6' : '#2c2925';
    ctx.font = `italic 500 ${Math.max(18, Math.round(w * 0.052))}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption || 'Plate I — Quiet Light', padX, h - padBottom * 0.52, w * 0.65);
    ctx.fillStyle = accentColor || (isDark ? '#cca967' : '#9a7d48');
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || 'ARCH. ED').toUpperCase(), w - padX, h - padBottom * 0.52);
    ctx.restore();
    return;
  }

  if (variant === 'arch-niche') {
    const isDark = isDarkHex(frameColor || '#ece5d8');
    const archR = w / 2;
    ctx.save();
    applyShadow();
    ctx.beginPath();
    ctx.arc(archR, archR, archR, Math.PI, 0, false);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = frameColor || '#ece5d8';
    ctx.fill();
    ctx.strokeStyle = accentColor || (isDark ? '#cca967' : '#a78b53');
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const inset = Math.round(w * 0.075);
    const botH = Math.round(h * 0.13);
    const innerR = (w - inset * 2) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, inset + innerR, innerR, Math.PI, 0, false);
    ctx.lineTo(w - inset, h - botH);
    ctx.lineTo(inset, h - botH);
    ctx.closePath();
    ctx.clip();
    drawSlotCover(ctx, slots[0], imgCache, inset, inset, w - inset * 2, h - inset - botH, globalFilter, 0, paperBg);
    ctx.restore();

    if (caption) {
      ctx.save();
      ctx.fillStyle = isDark ? '#f0e7d6' : '#2f2b27';
      ctx.font = `500 ${Math.max(17, Math.round(w * 0.052))}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption, w / 2, h - botH / 2, w - 32);
      ctx.restore();
    }
    return;
  }

  if (variant === 'folio-plate') {
    const isDark = isDarkHex(frameColor || '#f7f3eb');
    const pad = 24;
    const headerH = 44;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f7f3eb';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(204, 169, 103, 0.36)' : 'rgba(138, 124, 102, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = isDark ? '#f0e7d6' : '#2c2924';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'EXHIBITION FOLIO').toUpperCase(), pad, pad + 10, w * 0.62);
    ctx.fillStyle = accentColor || (isDark ? '#cca967' : '#8c6f3e');
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || `PLATES 01–0${slots.length}`).toUpperCase(), w - pad, pad + 10);
    ctx.strokeStyle = accentColor || (isDark ? 'rgba(204, 169, 103, 0.50)' : 'rgba(167, 139, 83, 0.52)');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 28);
    ctx.lineTo(w - pad, pad + 28);
    ctx.stroke();
    ctx.restore();

    drawAdaptiveGrid(pad, pad + headerH, w - pad * 2, h - pad * 2 - headerH, 16, 0);
    return;
  }

  if (variant === 'specimen-mount') {
    const isDark = isDarkHex(frameColor || '#f5f0e3');
    const pad = 20;
    const botH = 38;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f5f0e3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(212, 222, 199, 0.34)' : 'rgba(72, 92, 74, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.strokeRect(pad - 4, pad - 4, w - (pad - 4) * 2, h - pad - botH + 8);
    ctx.restore();

    drawAdaptiveGrid(pad + 2, pad + 2, w - (pad + 2) * 2, h - pad - botH - 4, 14, 0);

    const linenTape = tapeColor || (isDark ? 'rgba(212, 222, 199, 0.52)' : 'rgba(222, 211, 190, 0.78)');
    drawMiniTape(ctx, 74, 0, 84, 22, -14, linenTape);
    drawMiniTape(ctx, w - 74, h, 84, 22, -12, linenTape);

    ctx.save();
    ctx.fillStyle = accentColor || (isDark ? '#d4dec7' : '#2f4538');
    ctx.font = '700 12px "Courier Prime", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'SPECIMEN NO. 01').toUpperCase(), pad, h - botH * 0.45, w * 0.6);
    ctx.textAlign = 'right';
    ctx.globalAlpha = 0.82;
    ctx.fillText((subCaption || 'FIELD ARCHIVE').toUpperCase(), w - pad, h - botH * 0.45);
    ctx.restore();
    return;
  }

  if (variant === 'pressed-frame') {
    const isDark = isDarkHex(frameColor || '#f7f2e7');
    const pad = 24;
    const topH = 30;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f7f2e7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(212, 222, 199, 0.34)' : 'rgba(79, 98, 78, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = accentColor || (isDark ? '#d4dec7' : '#2f4538');
    ctx.font = '600 11px "Courier Prime", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'PRESSED FOLIO').toUpperCase(), pad, pad + 8, w * 0.58);
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || 'N 07° · E 112°').toUpperCase(), w - pad, pad + 8);
    ctx.strokeStyle = isDark ? 'rgba(212, 222, 199, 0.28)' : 'rgba(79, 98, 78, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad + topH, w - pad * 2, h - pad * 2 - topH);
    ctx.restore();

    drawAdaptiveGrid(pad + 8, pad + topH + 8, w - (pad + 8) * 2, h - (pad + 8) * 2 - topH, 10, 0);
    return;
  }

  if (variant === 'wax-seal-card') {
    const pad = 20;
    const isVerticalBookplate = w < h * 1.05;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f4eee0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(100, 92, 80, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    if (isVerticalBookplate) {
      const photoH = Math.round((h - pad * 2 - 14) * 0.63);
      drawSlotCover(ctx, slots[0], imgCache, pad, pad, w - pad * 2, photoH, globalFilter, 0, paperBg);

      const divY = pad + photoH + 14;
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 113, 108, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, divY);
      ctx.lineTo(w - pad, divY);
      ctx.stroke();

      ctx.fillStyle = accentColor || '#2f4538';
      ctx.font = '700 12px "Courier Prime", monospace';
      ctx.fillText((caption || 'FIELD NOTE').toUpperCase(), pad, divY + 20, w - pad * 2 - 64);
      ctx.fillStyle = '#292524';
      ctx.font = 'italic 500 18px "Fraunces", Georgia, serif';
      wrapText(ctx, subCaption || 'Collected in quiet afternoon light.', pad, divY + 48, w - pad * 2 - 70, 25);

      const sx = w - pad - 26;
      const sy = h - pad - 26;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = accentColor || '#8b5e3c';
      ctx.beginPath();
      ctx.arc(sx, sy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#f5f0e3';
      ctx.font = '700 10px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2026', sx, sy);
      ctx.restore();
      return;
    }

    const photoW = Math.round((w - pad * 2 - 16) * 0.58);
    drawSlotCover(ctx, slots[0], imgCache, pad, pad, photoW, h - pad * 2, globalFilter, 0, paperBg);

    const divX = pad + photoW + 16;
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 113, 108, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(divX, pad);
    ctx.lineTo(divX, h - pad);
    ctx.stroke();

    ctx.fillStyle = accentColor || '#2f4538';
    ctx.font = '700 13px "Courier Prime", monospace';
    ctx.fillText((caption || 'FIELD NOTE').toUpperCase(), divX + 12, pad + 18, w - divX - pad - 14);
    ctx.fillStyle = '#292524';
    ctx.font = 'italic 500 20px "Fraunces", Georgia, serif';
    wrapText(ctx, subCaption || 'Collected in quiet afternoon light.', divX + 12, h * 0.38, w - divX - pad - 14, 28);

    const sx = w - pad - 28;
    const sy = h - pad - 28;
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = accentColor || '#8b5e3c';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#f5f0e3';
    ctx.font = '700 10px "Courier Prime", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2026', sx, sy);
    ctx.restore();
    return;
  }

  if (variant === 'deckle-folio') {
    const isDark = isDarkHex(frameColor || '#f4ede0');
    const outerPts = generateAllSidesTornPolygon(w, h, tornSeed, 3, 7);
    const pad = 24;
    const botH = 38;
    ctx.save();
    applyShadow();
    tracePolygon(ctx, outerPts);
    ctx.fillStyle = frameColor || '#f4ede0';
    ctx.fill();
    ctx.restore();

    ctx.save();
    tracePolygon(ctx, outerPts);
    ctx.clip();
    ctx.strokeStyle = isDark ? 'rgba(212,222,199,0.28)' : 'rgba(92,82,66,0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad - 4, pad - 4, w - (pad - 4) * 2, h - pad - botH + 8);
    drawAdaptiveGrid(pad + 2, pad + 2, w - (pad + 2) * 2, h - pad - botH - 4, 12, 0);

    ctx.fillStyle = accentColor || (isDark ? '#d4dec7' : '#24352a');
    ctx.font = '700 11.5px "Courier Prime", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'DECKLE FOLIO').toUpperCase(), pad, h - botH * 0.48, w * 0.58);
    ctx.textAlign = 'right';
    ctx.globalAlpha = 0.78;
    ctx.fillText((subCaption || 'COTTON 320G').toUpperCase(), w - pad, h - botH * 0.48);
    ctx.restore();

    const linenTape = tapeColor || (isDark ? 'rgba(212, 222, 199, 0.50)' : 'rgba(224, 212, 188, 0.80)');
    drawMiniTape(ctx, 74, 2, 78, 22, -18, linenTape);
    drawMiniTape(ctx, w - 74, 2, 78, 22, 16, linenTape);
    return;
  }

  if (variant === 'botanical-film') {
    const isHorizontal = w >= h;
    const isDark = isDarkHex(frameColor || '#223127');
    const ink = accentColor || (isDark ? '#d9c6a3' : '#24352a');
    const sprocketColor = isDark ? 'rgba(239, 232, 216, 0.72)' : 'rgba(34, 49, 39, 0.34)';
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#223127';
    drawRoundedRect(ctx, 0, 0, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(217, 198, 163, 0.32)' : 'rgba(36, 53, 42, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    const sprocketCount = isHorizontal ? Math.max(10, Math.floor(w / 46)) : Math.max(8, Math.floor(h / 46));
    ctx.fillStyle = sprocketColor;
    for (let i = 0; i < sprocketCount; i++) {
      const t = (i + 0.5) / sprocketCount;
      if (isHorizontal) {
        const sx = 16 + t * (w - 32) - 9;
        drawRoundedRect(ctx, sx, 7, 18, 11, 2);
        ctx.fill();
        drawRoundedRect(ctx, sx, h - 18, 18, 11, 2);
        ctx.fill();
      } else {
        const sy = 16 + t * (h - 32) - 9;
        drawRoundedRect(ctx, 7, sy, 11, 18, 2);
        ctx.fill();
        drawRoundedRect(ctx, w - 18, sy, 11, 18, 2);
        ctx.fill();
      }
    }

    if (isHorizontal) {
      ctx.save();
      ctx.fillStyle = ink;
      ctx.font = '700 11px "Courier Prime", monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText((caption || 'FIELD ROLL 35MM').toUpperCase(), 20, 27, w * 0.6);
      ctx.textAlign = 'right';
      ctx.globalAlpha = 0.8;
      ctx.fillText((subCaption || 'ISO 400 · NATURA').toUpperCase(), w - 20, 27);
      ctx.restore();

      const padX = 20;
      const topY = 46;
      const innerW = w - padX * 2;
      const innerH = h - topY - 40;
      const gap = 12;
      const cw = (innerW - gap * Math.max(0, slots.length - 1)) / Math.max(1, slots.length);
      slots.forEach((slot, idx) => {
        const cx = padX + idx * (cw + gap);
        drawSlotCover(ctx, slot, imgCache, cx, topY, cw, innerH, globalFilter, 2, paperBg);
        ctx.save();
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.78;
        ctx.font = '600 10px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${String(idx + 1).padStart(2, '0')}A`, cx + cw / 2, topY + innerH + 12);
        ctx.restore();
      });
    } else {
      const padX = 28;
      const topY = 30;
      const innerW = w - padX * 2;
      const innerH = h - topY - 16;
      const gap = 10;
      const ch = (innerH - gap * Math.max(0, slots.length - 1)) / Math.max(1, slots.length);
      ctx.save();
      ctx.fillStyle = ink;
      ctx.font = '700 10px "Courier Prime", monospace';
      ctx.fillText((caption || 'FIELD ROLL').toUpperCase(), padX, 18, innerW - 32);
      ctx.textAlign = 'right';
      ctx.fillText('400', w - padX, 18);
      ctx.restore();
      slots.forEach((slot, idx) => {
        drawSlotCover(ctx, slot, imgCache, padX, topY + idx * (ch + gap), innerW, ch, globalFilter, 2, paperBg);
      });
    }
    return;
  }

  if (variant === 'riso-duotone-frame') {
    const off = 10;
    const pad = 16;
    const botH = 38;
    ctx.save();
    ctx.fillStyle = accentColor || '#1e3a6d';
    ctx.globalAlpha = 0.78;
    ctx.fillRect(off, off, w - off, h - off);
    ctx.globalAlpha = 1;
    ctx.fillStyle = frameColor || '#f6f0e4';
    ctx.fillRect(0, 0, w - off, h - off);
    ctx.strokeStyle = '#1e3a6d';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1.5, 1.5, w - off - 3, h - off - 3);
    ctx.restore();

    drawAdaptiveGrid(pad, pad, w - off - pad * 2, h - off - pad - botH, 10, 0);

    ctx.save();
    ctx.fillStyle = '#1e3a6d';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'RISO PRESS').toUpperCase(), pad, h - off - botH * 0.45, w - off - pad * 2 - 70);
    ctx.fillStyle = accentColor || '#d94832';
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || 'INK 01/02').toUpperCase(), w - off - pad, h - off - botH * 0.45);
    ctx.restore();
    return;
  }

  if (variant === 'obi-strip-card') {
    const obiW = 62;
    const pad = 12;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f6f0e4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e3a6d';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = accentColor || '#d94832';
    ctx.fillRect(0, 0, obiW, h);
    ctx.fillStyle = '#f6f0e4';
    ctx.translate(obiW / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '800 16px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'TOKYO PRESS').toUpperCase(), 0, 0, h - 42);
    ctx.restore();

    drawAdaptiveGrid(obiW + pad, pad, w - obiW - pad * 2, h - pad * 2, 10, 0);
    return;
  }

  if (variant === 'contact-loupe') {
    const pad = 16;
    const headerH = 34;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#1d355e';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#f6f0e4';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'CONTACT SHEET · PRESS').toUpperCase(), pad, pad + 8);
    ctx.fillStyle = accentColor || '#e8a838';
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || `01—0${slots.length}`).toUpperCase(), w - pad, pad + 8);
    ctx.restore();

    drawAdaptiveGrid(pad, pad + headerH, w - pad * 2, h - pad * 2 - headerH, 10, 0);
    return;
  }

  if (variant === 'blueprint-frame') {
    const isDark = isDarkHex(frameColor || '#f0eee8');
    const pad = 16;
    const topH = 32;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f0eee8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(240,238,232,0.35)' : 'rgba(24,25,28,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = accentColor || (isDark ? '#ff5b4d' : '#d12c20');
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+ ${(caption || 'FIG. 01').toUpperCase()}`, pad, pad + 8);
    ctx.fillStyle = isDark ? '#efede7' : '#18191c';
    ctx.textAlign = 'right';
    ctx.globalAlpha = 0.8;
    ctx.fillText((subCaption || `${Math.round(w)}×${Math.round(h)}MM`).toUpperCase(), w - pad, pad + 8);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = isDark ? 'rgba(240,238,232,0.25)' : 'rgba(24,25,28,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + topH - 6);
    ctx.lineTo(w - pad, pad + topH - 6);
    ctx.stroke();
    ctx.restore();

    drawAdaptiveGrid(pad, pad + topH, w - pad * 2, h - pad * 2 - topH, 10, 0);
    return;
  }

  if (variant === 'swiss-module') {
    const isDark = isDarkHex(frameColor || '#f0eee8');
    const pad = 14;
    const headerH = 36;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f0eee8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentColor || (isDark ? '#ff5b4d' : '#d12c20');
    ctx.fillRect(0, 0, w, 6);
    ctx.strokeStyle = isDark ? 'rgba(240,238,232,0.28)' : 'rgba(24,25,28,0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = isDark ? '#efede7' : '#18191c';
    ctx.font = '800 18px "Big Shoulders Display", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'MODULAR PLATE').toUpperCase(), pad, 6 + headerH / 2, w - 110);
    ctx.fillStyle = accentColor || (isDark ? '#ff5b4d' : '#d12c20');
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText((subCaption || 'GRID 5:7').toUpperCase(), w - pad, 6 + headerH / 2);
    ctx.restore();

    drawAdaptiveGrid(pad, 6 + headerH, w - pad * 2, h - 6 - headerH - pad, 8, 0);
    return;
  }

  if (variant === 'index-folio') {
    const isDark = isDarkHex(frameColor || '#f2f0ea');
    const pad = 12;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor || '#f2f0ea';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(240,238,232,0.34)' : 'rgba(24,25,28,0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.restore();

    drawAdaptiveGrid(pad, pad, w - pad * 2, h - pad * 2, 8, 0);

    // Oversized Swiss tabular numeral crossing top-left corner
    ctx.save();
    ctx.fillStyle = accentColor || '#d12c20';
    ctx.fillRect(-16, -34, 72, 58);
    ctx.fillStyle = '#f5f3ee';
    ctx.font = '900 48px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption || '01', 20, -4);
    ctx.restore();
    return;
  }

  if (variant === 'photobooth') {
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');
    const pad = Math.round(w * 0.07);
    const footerH = Math.round(h * 0.085);
    const gap = Math.round(pad * 0.72);
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 6);
    ctx.fill();
    ctx.restore();

    const availH = h - pad - footerH - gap * Math.max(0, slots.length - 1);
    const cellH = availH / Math.max(1, slots.length);
    slots.forEach((slot, idx) => {
      const sy = pad + idx * (cellH + gap);
      drawSlotCover(ctx, slot, imgCache, pad, sy, w - pad * 2, cellH, globalFilter, 2);
    });

    ctx.save();
    ctx.fillStyle = accentColor || (isDark ? '#ffffff' : '#27272a');
    ctx.font = `700 ${Math.max(16, Math.round(w * 0.062))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'PHOTOISM').toUpperCase(), w / 2, h - footerH / 2, w - 24);
    ctx.restore();
    drawTapeOverlay();
    return;
  }

  if (variant === 'filmstrip') {
    const isHorizontal = w >= h;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 4);
    ctx.fill();
    ctx.restore();

    const sprocketsCount = isHorizontal ? Math.max(12, Math.floor(w / 46)) : Math.max(10, Math.floor(h / 46));
    ctx.fillStyle = 'rgba(231, 229, 228, 0.88)';
    for (let i = 0; i < sprocketsCount; i++) {
      const t = (i + 0.5) / sprocketsCount;
      if (isHorizontal) {
        const sx = 16 + t * (w - 32) - 10;
        drawRoundedRect(ctx, sx, 10, 20, 14, 3);
        ctx.fill();
        drawRoundedRect(ctx, sx, h - 24, 20, 14, 3);
        ctx.fill();
      } else {
        const sy = 16 + t * (h - 32) - 10;
        drawRoundedRect(ctx, 10, sy, 14, 20, 3);
        ctx.fill();
        drawRoundedRect(ctx, w - 24, sy, 14, 20, 3);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.fillStyle = accentColor || '#f59e0b';
    ctx.font = '700 13px "Space Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(caption || 'KODAK 400', 26, 26);
    ctx.restore();

    const gap = 16;
    const padX = isHorizontal ? 24 : 40;
    const padY = isHorizontal ? 40 : 24;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    slots.forEach((slot, idx) => {
      if (isHorizontal) {
        const cw = (innerW - gap * (slots.length - 1)) / slots.length;
        drawSlotCover(ctx, slot, imgCache, padX + idx * (cw + gap), padY, cw, innerH, globalFilter, 2);
      } else {
        const ch = (innerH - gap * (slots.length - 1)) / slots.length;
        drawSlotCover(ctx, slot, imgCache, padX, padY + idx * (ch + gap), innerW, ch, globalFilter, 2);
      }
    });
    return;
  }

  if (variant === 'postage-stamp') {
    const stampPath = new Path2D(generatePostageStampPath(w, h, 8, 24));
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    ctx.fill(stampPath);
    ctx.restore();

    const insetX = Math.round(w * 0.095);
    const insetTop = Math.round(h * 0.085);
    const insetBottom = Math.round(h * 0.16);
    drawSlotCover(ctx, slots[0], imgCache, insetX, insetTop, w - insetX * 2, h - insetTop - insetBottom, globalFilter);

    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = `700 ${Math.max(15, Math.round(w * 0.056))}px "Space Mono", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText((caption || 'AIR MAIL').toUpperCase(), insetX, h - insetBottom * 0.55);
    ctx.textAlign = 'right';
    ctx.fillText('26', w - insetX, h - insetBottom * 0.55);

    // Postmark rings top-right
    ctx.strokeStyle = 'rgba(63, 63, 70, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.arc(w - 46, 46, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(w - 46, 46, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (variant === 'mini-grid') {
    const pad = 16;
    const headerH = caption ? 42 : 0;
    const gap = 12;

    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 6);
    ctx.fill();
    ctx.restore();

    if (caption) {
      ctx.save();
      ctx.fillStyle = '#3f3b37';
      ctx.font = '700 18px "Space Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(caption.toUpperCase(), pad + 4, pad + headerH / 2 - 4, w - pad * 2 - 24);
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'right';
      ctx.fillText('✦', w - pad - 4, pad + headerH / 2 - 4);
      ctx.restore();
    }

    drawAdaptiveGrid(pad, pad + headerH, w - pad * 2, h - pad * 2 - headerH, gap, 3);
    drawTapeOverlay();
    return;
  }

  if (variant === 'digicam') {
    ctx.save();
    applyShadow();
    const bodyGrad = ctx.createLinearGradient(0, 0, w, h);
    bodyGrad.addColorStop(0, '#f3f5f8');
    bodyGrad.addColorStop(0.52, frameColor);
    bodyGrad.addColorStop(1, '#9aa3b2');
    ctx.fillStyle = bodyGrad;
    drawRoundedRect(ctx, 0, 0, w, h, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // LCD bezel & photo
    const lcdX = 24;
    const lcdY = 24;
    const lcdW = w * 0.7;
    const lcdH = h - 48;
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, lcdX, lcdY, lcdW, lcdH, 16);
    ctx.fill();

    drawSlotCover(ctx, slots[0], imgCache, lcdX + 10, lcdY + 10, lcdW - 20, lcdH - 20, globalFilter, 10);

    // Camera HUD text
    ctx.save();
    ctx.font = '700 17px "Space Mono", monospace';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = accentColor || '#ef4444';
    ctx.beginPath();
    ctx.arc(lcdX + 30, lcdY + 34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption || 'REC', lcdX + 44, lcdY + 34);
    ctx.textAlign = 'right';
    ctx.fillText('ISO 400', lcdX + lcdW - 24, lcdY + 34);
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'left';
    ctx.fillText('[ + ] AF', lcdX + 24, lcdY + lcdH - 28);
    ctx.textAlign = 'right';
    ctx.fillText('12 / 16 / 26', lcdX + lcdW - 24, lcdY + lcdH - 28);
    ctx.restore();

    // Right metallic D-pad dial
    const panelCx = lcdX + lcdW + (w - lcdX - lcdW) / 2;
    const dialGrad = ctx.createLinearGradient(panelCx - 50, h / 2 - 50, panelCx + 50, h / 2 + 50);
    dialGrad.addColorStop(0, '#f1f5f9');
    dialGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = dialGrad;
    ctx.beginPath();
    ctx.arc(panelCx, h / 2, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(panelCx, h / 2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OK', panelCx, h / 2);

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(panelCx + 34, 44, 7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (variant === 'airdrop') {
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 28);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#18181b';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(caption || 'AirDrop', w / 2, 46);
    ctx.fillStyle = '#52525b';
    ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subCaption || 'Bestie ingin berbagi foto lucu ini', w / 2, 78, w - 44);
    ctx.restore();

    const footerH = 76;
    drawSlotCover(ctx, slots[0], imgCache, 16, 100, w - 32, h - 100 - footerH - 16, globalFilter, 14);

    ctx.strokeStyle = 'rgba(212, 212, 216, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h - footerH);
    ctx.lineTo(w, h - footerH);
    ctx.moveTo(w / 2, h - footerH);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.save();
    ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#71717a';
    ctx.fillText('Decline', w * 0.25, h - footerH / 2);
    ctx.fillStyle = accentColor || '#007aff';
    ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Accept', w * 0.75, h - footerH / 2);
    ctx.restore();
    return;
  }

  if (variant === 'macos-window') {
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 20);
    ctx.fill();
    ctx.restore();

    const barH = 58;
    ctx.save();
    drawRoundedRect(ctx, 0, 0, w, h, 20);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, 0, barH);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, barH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, barH, w, h - barH);

    // Traffic lights
    const dots = ['#ff5f57', '#febc2e', '#28c840'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(28 + i * 26, barH / 2, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Path pill
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 114, 12, w - 134, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption || '📁 core-memories-2026', 130, barH / 2, w - 160);

    // 5-photo bento OR 6-photo 3×2 grid OR adaptive Bento for 1..4 slots (ZERO black holes!)
    const pad = 14;
    const gap = 12;
    const gy0 = barH + pad;
    const innerW = w - pad * 2;
    const innerH = h - barH - pad * 2;
    const rowH = (innerH - gap) / 2;

    if (slots.length >= 6) {
      const colW = (innerW - gap * 2) / 3;
      slots.slice(0, 6).forEach((slot, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        drawSlotCover(ctx, slot, imgCache, pad + col * (colW + gap), gy0 + row * (rowH + gap), colW, rowH, globalFilter, 10);
      });
    } else if (slots.length === 5) {
      const topW = (innerW - gap) / 2;
      const botW = (innerW - gap * 2) / 3;

      drawSlotCover(ctx, slots[0], imgCache, pad, gy0, topW, rowH, globalFilter, 10);
      drawSlotCover(ctx, slots[1], imgCache, pad + topW + gap, gy0, topW, rowH, globalFilter, 10);
      drawSlotCover(ctx, slots[2], imgCache, pad, gy0 + rowH + gap, botW, rowH, globalFilter, 10);
      drawSlotCover(ctx, slots[3], imgCache, pad + botW + gap, gy0 + rowH + gap, botW, rowH, globalFilter, 10);
      drawSlotCover(ctx, slots[4], imgCache, pad + (botW + gap) * 2, gy0 + rowH + gap, botW, rowH, globalFilter, 10);
    } else {
      drawAdaptiveGrid(pad, gy0, innerW, innerH, gap, 10);
    }
    ctx.restore();
    return;
  }

  if (variant === 'spiral-notebook') {
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(110, 92, 72, 0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const mid = w / 2;
    // Left dot pattern
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(120, 106, 92, 0.24)';
    for (let dx = 24; dx < mid - 20; dx += 26) {
      for (let dy = 24; dy < h - 20; dy += 26) {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Right lined rules
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(130, 150, 185, 0.24)';
    ctx.lineWidth = 2;
    for (let ly = 48; ly < h - 24; ly += 36) {
      ctx.beginPath();
      ctx.moveTo(mid + 24, ly);
      ctx.lineTo(w - 22, ly);
      ctx.stroke();
    }

    // Center shadow
    const spineG = ctx.createLinearGradient(mid - 16, 0, mid + 16, 0);
    spineG.addColorStop(0, 'rgba(0,0,0,0)');
    spineG.addColorStop(0.5, isDark ? 'rgba(0,0,0,0.45)' : 'rgba(120,113,108,0.34)');
    spineG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineG;
    ctx.fillRect(mid - 16, 0, 32, h);

    // Taped snapshot helper
    const drawBookPhoto = (slot: PhotoSlot | undefined, x: number, y: number, pw: number, ph: number, rot: number, showTape = true) => {
      ctx.save();
      ctx.translate(x + pw / 2, y + ph / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.shadowColor = 'transparent';
      drawSlotCover(ctx, slot, imgCache, -pw / 2 + 8, -ph / 2 + 8, pw - 16, ph - 16, globalFilter);
      if (showTape) {
        drawMiniTape(ctx, 0, -ph / 2, 76, 20, -3, 'rgba(244, 242, 236, 0.56)');
      }
      ctx.restore();
    };

    ctx.fillStyle = isDark ? '#a1a1aa' : '#57534e';
    ctx.font = '700 18px "Space Mono", monospace';
    ctx.fillText((subCaption || 'PAGE 01 • ARCHIVE').toUpperCase(), 32, 44);

    const leftX = 32;
    const leftW = mid - 72;
    const rightX = mid + 40;
    const rightW = w - mid - 72;
    const leftCount = Math.ceil(slots.length / 2);
    const rightCount = slots.length - leftCount;

    const drawNotebookPage = (startIdx: number, count: number, px: number, pw: number, topY: number, availH: number, isRight: boolean) => {
      if (count <= 0) return;
      if (count === 1) {
        drawBookPhoto(slots[startIdx], px, topY, pw, availH * 0.9, isRight ? 1.1 : -1.1, true);
      } else if (count === 2) {
        const rowGap = 18;
        const rowH = (availH - rowGap) / 2;
        drawBookPhoto(slots[startIdx], px, topY, pw, rowH, isRight ? 1.4 : -1.4, true);
        drawBookPhoto(slots[startIdx + 1], px, topY + rowH + rowGap, pw, rowH, isRight ? -1.4 : 1.4, true);
      } else {
        const pairGap = 14;
        const topH = (availH - pairGap) * 0.48;
        const botH = (availH - pairGap) * 0.48;
        const pairW = (pw - pairGap) / 2;
        if (isRight) {
          drawBookPhoto(slots[startIdx], px, topY, pairW, topH, 1.2, false);
          drawBookPhoto(slots[startIdx + 1], px + pairW + pairGap, topY, pairW, topH, -1.2, false);
          drawBookPhoto(slots[startIdx + 2], px, topY + topH + pairGap, pw, botH, 1.0, true);
        } else {
          drawBookPhoto(slots[startIdx], px, topY, pw, topH, -1.2, true);
          drawBookPhoto(slots[startIdx + 1], px, topY + topH + pairGap, pairW, botH, 1.2, false);
          drawBookPhoto(slots[startIdx + 2], px + pairW + pairGap, topY + topH + pairGap, pairW, botH, -1.2, false);
        }
      }
    };
    drawNotebookPage(0, leftCount, leftX, leftW, 68, h - 110, false);
    drawNotebookPage(leftCount, rightCount, rightX, rightW, 46, h - 122, true);

    // Editorial caption bottom-right
    ctx.save();
    ctx.fillStyle = isDark ? '#e4e4e7' : '#27272a';
    ctx.font = `700 26px ${captionFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(caption || 'STILL FRAMES • 2026', mid + (w - mid) / 2, h - 38, mid - 60);
    ctx.restore();

    // Spiral rings on top
    const rings = 14;
    for (let i = 0; i < rings; i++) {
      const ry = 36 + (i / (rings - 1)) * (h - 72);
      ctx.fillStyle = 'rgba(87, 83, 78, 0.65)';
      ctx.beginPath();
      ctx.arc(mid - 26, ry, 7, 0, Math.PI * 2);
      ctx.arc(mid + 26, ry, 7, 0, Math.PI * 2);
      ctx.fill();

      const rg = ctx.createLinearGradient(mid, ry - 5, mid, ry + 5);
      rg.addColorStop(0, '#e4e4e7');
      rg.addColorStop(0.5, '#71717a');
      rg.addColorStop(1, '#27272a');
      ctx.fillStyle = rg;
      drawRoundedRect(ctx, mid - 28, ry - 5, 56, 10, 5);
      ctx.fill();
    }
    return;
  }

  if (variant === 'postcard') {
    const isVerticalBookplate = w < h * 1.05;
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 6);
    ctx.fill();
    ctx.restore();

    if (isVerticalBookplate) {
      const photoH = Math.round((h - 54) * 0.64);
      drawSlotCover(ctx, slots[0], imgCache, 20, 20, w - 40, photoH, globalFilter, 3, paperBg);
      const divY = 20 + photoH + 14;
      ctx.save();
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(20, divY);
      ctx.lineTo(w - 20, divY);
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.font = '700 16px "Space Mono", monospace';
      ctx.fillText((caption || 'POSTCARD').toUpperCase(), 20, divY + 24, w - 108);
      ctx.strokeStyle = 'rgba(168, 162, 158, 0.8)';
      ctx.strokeRect(w - 76, divY + 12, 54, 62);
      ctx.setLineDash([]);
      ctx.fillStyle = '#44403c';
      ctx.font = `600 20px ${captionFont}`;
      wrapText(ctx, subCaption || 'recap singkat dari perjalanan minggu ini.', 20, divY + 56, w - 112, 26);
      ctx.restore();
      return;
    }

    const photoW = w * 0.56;
    drawSlotCover(ctx, slots[0], imgCache, 20, 20, photoW, h - 40, globalFilter, 3, paperBg);

    const divX = photoW + 38;
    ctx.save();
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(divX, 24);
    ctx.lineTo(divX, h - 24);
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.font = '700 20px "Space Mono", monospace';
    ctx.fillText((caption || 'POSTCARD').toUpperCase(), divX + 20, 48);

    ctx.strokeStyle = 'rgba(168, 162, 158, 0.8)';
    ctx.strokeRect(w - 86, 24, 62, 76);
    ctx.setLineDash([]);

    ctx.fillStyle = '#44403c';
    ctx.font = `600 28px ${captionFont}`;
    wrapText(ctx, subCaption || 'recap singkat dari perjalanan minggu ini.', divX + 20, 145, w - divX - 42, 36);

    ctx.fillStyle = 'rgba(168,162,158,0.5)';
    ctx.fillRect(divX + 20, h - 54, w - divX - 42, 2);
    ctx.fillRect(divX + 20, h - 34, (w - divX - 42) * 0.82, 2);
    ctx.restore();
    return;
  }

  if (variant === 'phone-mockup') {
    ctx.save();
    applyShadow();
    ctx.fillStyle = frameColor;
    drawRoundedRect(ctx, 0, 0, w, h, 54);
    ctx.fill();
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Dynamic island
    ctx.fillStyle = '#000000';
    drawRoundedRect(ctx, w / 2 - 60, 18, 120, 28, 14);
    ctx.fill();

    // Inner dark iOS Camera Roll screen
    const sx = 18;
    const sy = 56;
    const sw = w - 36;
    const sh = h - 76;
    ctx.save();
    drawRoundedRect(ctx, sx, sy, sw, sh, 34);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(caption || 'Camera Roll', sx + 18, sy + 34);
    ctx.fillStyle = accentColor;
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Select', sx + sw - 18, sy + 34);

    const gy = sy + 52;
    const gh = sh - 84;
    const gap = 10;
    drawAdaptiveGrid(sx + 10, gy, sw - 20, gh, gap, 10);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    drawRoundedRect(ctx, sx + sw / 2 - 60, sy + sh - 18, 120, 6, 3);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (variant === 'airplane-window') {
    ctx.save();
    applyShadow();
    const wg = ctx.createLinearGradient(0, 0, w, h);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.58, frameColor);
    wg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = wg;
    drawRoundedRect(ctx, 0, 0, w, h, w * 0.45);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    drawSlotCover(ctx, slots[0], imgCache, 34, 34, w - 68, h - 68, globalFilter, (w - 68) * 0.44);

    // Top shade lip
    ctx.save();
    drawRoundedRect(ctx, 34, 34, w - 68, h - 68, (w - 68) * 0.44);
    ctx.clip();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
    ctx.fillRect(34, 34, w - 68, (h - 68) * 0.14);
    ctx.fillStyle = '#94a3b8';
    drawRoundedRect(ctx, w / 2 - 32, 34 + (h - 68) * 0.14 - 14, 64, 8, 4);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (variant === 'crt-monitor') {
    const neckH = 16;
    const baseH = 36;
    const bodyH = h - neckH - baseH;
    ctx.save();
    applyShadow();
    const cg = ctx.createLinearGradient(0, 0, w, bodyH);
    cg.addColorStop(0, '#ebe6d8');
    cg.addColorStop(0.62, frameColor || '#d6cfc0');
    cg.addColorStop(1, '#b5ad9c');
    ctx.fillStyle = cg;
    drawRoundedRect(ctx, 0, 0, w, bodyH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168,162,158,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Recessed screen bezel & photo
    ctx.fillStyle = '#2a2926';
    drawRoundedRect(ctx, 20, 20, w - 40, bodyH - 68, 12);
    ctx.fill();
    drawSlotCover(ctx, slots[0], imgCache, 32, 32, w - 64, bodyH - 92, globalFilter, 10);

    // Bottom label + LED
    ctx.save();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(32, bodyH - 22, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#57534e';
    ctx.font = '700 13px "Space Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText((caption || 'RETRO CRT-98').toUpperCase(), 46, bodyH - 22);
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(w - 30, bodyH - 22, 6, 0, Math.PI * 2);
    ctx.fill();

    // Neck & Desktop base
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(w * 0.33, bodyH, w * 0.34, neckH);
    ctx.fillStyle = '#d6cfc0';
    drawRoundedRect(ctx, w * 0.06, bodyH + neckH, w * 0.88, baseH, 6);
    ctx.fill();
    ctx.fillStyle = '#44403c';
    ctx.fillRect(w * 0.12, bodyH + neckH + 13, w * 0.36, 9);
    ctx.restore();
    return;
  }

  // plain-rounded
  ctx.save();
  applyShadow();
  ctx.fillStyle = frameColor;
  drawRoundedRect(ctx, 0, 0, w, h, 24);
  ctx.fill();
  ctx.restore();
  drawSlotCover(ctx, slots[0], imgCache, 8, 8, w - 16, h - 16, globalFilter, 18);
}

function drawCutoutElement(
  ctx: CanvasRenderingContext2D,
  el: CutoutElement,
  imgCache: Map<string, HTMLImageElement>,
  globalFilter: FilmFilter
) {
  const img = el.mediaId ? imgCache.get(el.mediaId) : undefined;
  if (!img) return;
  const { width: w, height: h, outlineStyle, outlineColor, outlineWidth, shapeMask, shadow, seed } = el;
  const cssFilter = resolveCssFilter(el.filter, globalFilter);

  if (shapeMask === 'free') {
    // Object-contain geometry
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.min(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;

    if (outlineStyle !== 'none' && outlineWidth > 0) {
      // Build crisp solid-color silhouette buffer for vinyl sticker rim!
      const sil = document.createElement('canvas');
      sil.width = Math.ceil(dw);
      sil.height = Math.ceil(dh);
      const sctx = sil.getContext('2d');
      if (sctx) {
        sctx.drawImage(img, 0, 0, dw, dh);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = outlineColor;
        sctx.fillRect(0, 0, dw, dh);

        ctx.save();
        if (shadow) {
          ctx.shadowColor = 'rgba(15, 14, 12, 0.28)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 10;
        }
        const steps = 16;
        const r = outlineWidth;
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          ctx.drawImage(sil, dx + Math.cos(ang) * r, dy + Math.sin(ang) * r);
        }
        ctx.restore();
      }
    }

    ctx.save();
    if (shadow && (outlineStyle === 'none' || outlineWidth === 0)) {
      ctx.shadowColor = 'rgba(15, 14, 12, 0.34)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 10;
    }
    if (cssFilter !== 'none') ctx.filter = cssFilter;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return;
  }

  // Shape cutout mask mode
  const path = new Path2D(generateCutoutShapePath(shapeMask, w, h, seed));
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(15, 14, 12, 0.34)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 12;
  }
  if (outlineStyle !== 'none' && outlineWidth > 0) {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth * 2;
    ctx.lineJoin = 'round';
    ctx.fillStyle = outlineColor;
    ctx.fill(path);
    ctx.stroke(path);
  }
  ctx.restore();

  ctx.save();
  ctx.clip(path);
  drawSlotCover(
    ctx,
    {
      id: 'c',
      mediaId: el.mediaId,
      panX: el.panX ?? 0,
      panY: el.panY ?? 0,
      zoom: el.zoom ?? 1,
      filter: el.filter,
    },
    imgCache,
    0,
    0,
    w,
    h,
    globalFilter
  );
  ctx.restore();
}

function drawWidgetElement(ctx: CanvasRenderingContext2D, el: WidgetElement) {
  const { variant, width: w, height: h, title, subtitle, dateText, bgColor, textColor, accentColor, items = [], showBinderClip, seed = 505 } = el;

  if (variant === 'receipt') {
    const topOff = 24;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;

    ctx.beginPath();
    ctx.moveTo(0, topOff);
    ctx.lineTo(w, topOff);
    ctx.lineTo(w, h - 14);
    const teeth = 24;
    for (let i = teeth; i >= 0; i--) {
      const tx = (i / teeth) * w;
      const ty = i % 2 === 0 ? h - 14 : h;
      ctx.lineTo(tx, ty);
    }
    ctx.closePath();
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.restore();

    if (showBinderClip) {
      ctx.save();
      ctx.translate(w / 2, 14);
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-14, 16);
      ctx.bezierCurveTo(-24, -14, -8, -22, 0, -8);
      ctx.bezierCurveTo(8, -22, 24, -14, 14, 16);
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(-34, 12);
      ctx.lineTo(34, 12);
      ctx.lineTo(42, 46);
      ctx.lineTo(-42, 46);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-34, 35, 68, 4);
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Space Mono", monospace';
    ctx.fillText((title || 'RECEIPT').toUpperCase(), w / 2, topOff + 60, w - 48);
    ctx.globalAlpha = 0.7;
    ctx.font = '600 13px "Space Mono", monospace';
    ctx.fillText(subtitle.toUpperCase(), w / 2, topOff + 84, w - 48);
    ctx.font = '400 12px "Space Mono", monospace';
    ctx.fillText(dateText, w / 2, topOff + 104, w - 48);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(120, 113, 108, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(24, topOff + 120);
    ctx.lineTo(w - 24, topOff + 120);
    ctx.stroke();

    const footY = h - 122;
    let iy = topOff + 154;
    for (const item of items.slice(0, 6)) {
      if (iy > footY - 18) break;
      ctx.textAlign = 'left';
      ctx.fillStyle = textColor;
      ctx.font = '600 16px "Space Mono", monospace';
      ctx.fillText(item.label, 24, iy, w - 120);
      ctx.textAlign = 'right';
      ctx.fillStyle = accentColor;
      ctx.font = '700 16px "Space Mono", monospace';
      ctx.fillText(item.value, w - 24, iy);
      iy += 34;
    }

    ctx.beginPath();
    ctx.moveTo(24, footY);
    ctx.lineTo(w - 24, footY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = textColor;
    ctx.font = '700 15px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL LOG', 24, footY + 26);
    ctx.textAlign = 'right';
    ctx.fillText('SAVED', w - 24, footY + 26);

    const rand = mulberry32(seed);
    let bx = w * 0.16;
    const maxBx = w * 0.84;
    ctx.fillStyle = textColor;
    while (bx < maxBx) {
      const bw = rand() > 0.45 ? 4 : 2;
      ctx.fillRect(bx, footY + 42, bw, 34);
      bx += bw + 3;
    }
    ctx.restore();
    return;
  }

  if (variant === 'imessage') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = bgColor;
    drawRoundedRect(ctx, 0, 8, w, h - 16, 26);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = textColor;
    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 24, h / 2, w - 85);
    ctx.globalAlpha = 0.75;
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateText, w - 20, h / 2);
    ctx.restore();
    return;
  }

  if (variant === 'spotify') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = bgColor;
    drawRoundedRect(ctx, 0, 0, w, h, 24);
    ctx.fill();
    ctx.restore();

    // Mini vinyl box
    const vg = ctx.createLinearGradient(18, 24, 114, 120);
    vg.addColorStop(0, accentColor);
    vg.addColorStop(1, '#1e293b');
    ctx.fillStyle = vg;
    drawRoundedRect(ctx, 20, (h - 96) / 2, 96, 96, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(68, h / 2, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`♫ ${subtitle.toUpperCase()}`, 132, 46, w - 154);
    ctx.fillStyle = textColor;
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 132, 78, w - 154);

    // Progress bar
    const barW = w - 240;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    drawRoundedRect(ctx, 132, h - 38, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = accentColor;
    drawRoundedRect(ctx, 132, h - 38, barW * 0.64, 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '500 14px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateText, w - 20, h - 29);
    ctx.restore();
    return;
  }

  if (variant === 'ios-pill') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = bgColor;
    drawRoundedRect(ctx, 0, 0, w, h, 24);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = textColor;
    ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 22, 34, w - 90);
    ctx.globalAlpha = 0.72;
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 22, 60, w - 90);
    ctx.textAlign = 'right';
    ctx.fillText(dateText || 'now', w - 22, 45);
    ctx.restore();
    return;
  }

  if (variant === 'sticky-note') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.26)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.restore();

    drawMiniTape(ctx, w / 2, 0, 108, 28, -2, 'rgba(244, 242, 236, 0.58)');
    ctx.save();
    ctx.fillStyle = textColor;
    ctx.font = '800 22px "Space Mono", monospace';
    ctx.fillText((title || '').toUpperCase(), 24, 48, w - 48);
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    wrapText(ctx, subtitle, 24, h * 0.44, w - 48, 34);
    ctx.font = '400 14px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.globalAlpha = 0.65;
    ctx.fillText(dateText, w - 24, h - 24);
    ctx.restore();
    return;
  }

  if (variant === 'macos-dock') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = bgColor || 'rgba(245, 247, 250, 0.78)';
    drawRoundedRect(ctx, 0, 0, w, h, 24);
    ctx.fill();
    ctx.restore();

    const apps = [
      { bg: '#2563eb', glyph: '☺', fg: '#ffffff' },
      { bg: '#18181b', glyph: '◎', fg: '#ffffff' },
      { bg: '#e4e4e7', glyph: '▣', fg: '#18181b' },
      { bg: '#22c55e', glyph: '●', fg: '#ffffff' },
      { bg: '#f59e0b', glyph: '▤', fg: '#ffffff' },
      { bg: '#ef4444', glyph: '♫', fg: '#ffffff' },
    ];
    const step = (w - 32) / apps.length;
    apps.forEach((app, i) => {
      const cx = 16 + step * (i + 0.5);
      ctx.fillStyle = app.bg;
      drawRoundedRect(ctx, cx - 27, h / 2 - 27, 54, 54, 14);
      ctx.fill();
      ctx.fillStyle = app.fg;
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(app.glyph, cx, h / 2);
    });
    return;
  }

  if (variant === 'camera-hud') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = bgColor || 'rgba(15, 16, 20, 0.84)';
    drawRoundedRect(ctx, 0, 0, w, h, 22);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = '700 15px "Space Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    drawRoundedRect(ctx, 20, h / 2 - 15, 50, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    drawRoundedRect(ctx, 78, h / 2 - 15, 44, 30, 15);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    drawRoundedRect(ctx, 130, h / 2 - 15, 44, 30, 15);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4d4d8';
    ctx.fillText('0.5×', 45, h / 2);
    ctx.fillStyle = '#141518';
    ctx.fillText('1×', 100, h / 2);
    ctx.fillStyle = '#d4d4d8';
    ctx.fillText('2×', 152, h / 2);

    ctx.fillStyle = textColor || '#ffffff';
    ctx.fillText((title || 'PHOTO').toUpperCase(), w * 0.62, h / 2, w * 0.34);

    // Shutter ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w - 42, h / 2, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w - 42, h / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (variant === 'book-quote') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = bgColor || '#f2ece0';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = textColor || '#1f1d1a';
    ctx.font = 'italic 500 20px "Courier Prime", Georgia, serif';
    wrapText(ctx, `"${subtitle}"`, 24, 46, w - 48, 30);
    ctx.strokeStyle = 'rgba(120,113,108,0.4)';
    ctx.beginPath();
    ctx.moveTo(24, h - 46);
    ctx.lineTo(w - 24, h - 46);
    ctx.stroke();
    ctx.font = '700 14px "Space Mono", monospace';
    ctx.fillText(`— ${(title || 'FIELD QUOTE').toUpperCase()}`, 24, h - 22);
    ctx.textAlign = 'right';
    ctx.globalAlpha = 0.65;
    ctx.fillText(dateText || 'p. 20', w - 24, h - 22);
    ctx.restore();
    return;
  }

  if (variant === 'starburst-badge') {
    const pts = [
      [16,42],[54,62],[66,12],[114,44],[166,8],[198,46],[254,18],[258,66],[308,82],[268,122],
      [292,168],[232,160],[202,194],[156,162],[104,192],[84,152],[24,166],[52,118],[8,88],[46,72],
    ].map(([px, py]) => ({ x: (px / 320) * w, y: (py / 200) * h }));
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    tracePolygon(ctx, pts);
    ctx.fillStyle = bgColor || '#fde047';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = textColor || '#dc2626';
    ctx.font = '800 34px "Shantell Sans", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || 'CORE MEMO!', w / 2, h / 2 - (subtitle ? 10 : 0), w * 0.72);
    if (subtitle) {
      ctx.font = '700 14px "Space Mono", monospace';
      ctx.globalAlpha = 0.8;
      ctx.fillText(subtitle.toUpperCase(), w / 2, h / 2 + 24);
    }
    ctx.restore();
    return;
  }

  if (variant === 'micro-callout') {
    const dir = el.arrowDir || 'down-left';
    const arrowTop = dir.startsWith('up');
    const textY = arrowTop ? h * 0.72 : h * 0.28;
    ctx.save();
    if (bgColor && bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      drawRoundedRect(ctx, 16, textY - 22, w - 32, 44, 4);
      ctx.fill();
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }
    ctx.fillStyle = textColor || '#ffffff';
    ctx.font = '700 26px "Shantell Sans", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || 'walk walk', w / 2, textY, w - 24);

    // Draw crisp curved pointer arrow
    ctx.strokeStyle = accentColor || '#ffffff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ax = w / 2 - 40;
    const ay = arrowTop ? 8 : h * 0.45;
    ctx.translate(ax, ay);
    ctx.scale(0.68, 0.64);
    const arrowPath =
      dir === 'down-left'
        ? 'M 95 14 C 58 18, 34 42, 22 76 M 14 58 L 22 78 L 38 66'
        : dir === 'down-right'
          ? 'M 25 14 C 62 18, 86 42, 98 76 M 82 66 L 98 78 L 106 58'
          : dir === 'up-right'
            ? 'M 25 76 C 62 72, 86 48, 98 14 M 82 24 L 98 12 L 106 32'
            : 'M 95 76 C 58 72, 34 48, 22 14 M 14 32 L 22 12 L 38 24';
    ctx.stroke(new Path2D(arrowPath));
    ctx.restore();
    return;
  }

  // ==================== V7 HIGHCRAFT SOVEREIGN WIDGETS (1:1 DOM PARITY) ====================

  if (variant === 'gallery-placard') {
    const isDark = isDarkHex(bgColor || '#f5f0e7');
    const ink = textColor || (isDark ? '#f0e7d6' : '#221f1b');
    const brass = accentColor || (isDark ? '#cca967' : '#a68754');
    ctx.save();
    ctx.shadowColor = 'rgba(24,22,18,0.22)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = bgColor || '#f5f0e7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? 'rgba(204, 169, 103, 0.42)' : 'rgba(166, 135, 84, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    ctx.restore();

    ctx.save();
    const pad = 24;
    ctx.fillStyle = brass;
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((title || 'EXHIBITION PLATE').toUpperCase(), pad, pad, w - pad * 2 - 72);
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText((dateText || 'NO. 2026').toUpperCase(), w - pad, pad);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = isDark ? 'rgba(204, 169, 103, 0.30)' : 'rgba(168, 162, 158, 0.40)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 24);
    ctx.lineTo(w - pad, pad + 24);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'italic 600 22px "Cormorant Garamond", "Newsreader", Georgia, serif';
    wrapText(
      ctx,
      `“${subtitle || 'Restraint gives every frame the silence it needs to speak.'}”`,
      pad,
      Math.max(pad + 40, h * 0.36),
      w - pad * 2,
      30
    );

    ctx.globalAlpha = 0.7;
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillText('ARCHIVAL PRINT · 300GSM', pad, h - pad);
    ctx.textAlign = 'right';
    ctx.fillText('ED. 01/01', w - pad, h - pad);
    ctx.restore();
    return;
  }

  if (variant === 'specimen-label') {
    const isDark = isDarkHex(bgColor || '#f6f1e4');
    const ink = textColor || (isDark ? '#f2ecdd' : '#243228');
    const ruleColor = isDark ? 'rgba(212, 222, 199, 0.28)' : 'rgba(87, 83, 78, 0.32)';
    const headerAccent = accentColor || (isDark ? '#c9d6ba' : '#2f4538');
    ctx.save();
    ctx.shadowColor = 'rgba(32,38,30,0.18)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = bgColor || '#f6f1e4';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = ruleColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.strokeRect(6, 6, w - 12, h - 12);

    const pad = 20;
    ctx.fillStyle = headerAccent;
    ctx.font = '700 12px "Courier Prime", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`HERBARIUM · ${(title || 'SPECIMEN').toUpperCase()}`, pad, pad, w - pad * 2 - 108);

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.font = '400 11px "Courier Prime", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateText || 'N 07° · E 112°', w - pad, pad);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = ruleColor;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 20);
    ctx.lineTo(w - pad, pad + 20);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'italic 400 20px "Fraunces", "Newsreader", Georgia, serif';
    wrapText(
      ctx,
      subtitle || 'Collected under calm afternoon light, pressed & archived in sequence.',
      pad,
      Math.max(pad + 34, h * 0.38),
      w - pad * 2,
      28
    );

    ctx.strokeStyle = ruleColor;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pad, h - pad - 18);
    ctx.lineTo(w - pad, h - pad - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.7;
    ctx.font = '400 11px "Courier Prime", monospace';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillText('FIELD FOLIO', pad, h - pad);
    ctx.textAlign = 'right';
    ctx.fillText('SPEC. 2026', w - pad, h - pad);
    ctx.restore();
    return;
  }

  if (variant === 'field-compass') {
    const dialBg = bgColor || '#f4eee0';
    const ringCol = accentColor || '#2f4538';
    const labelCol = textColor || '#243228';
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;

    // Circular dial matching DOM WidgetView `rounded-full border-2` 1:1
    ctx.save();
    ctx.shadowColor = 'rgba(24,30,24,0.18)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = dialBg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Inner SVG-equivalent compass dial mapped cleanly inside padded box (16px padding, viewBox 160x160)
    const pad = 16;
    const innerSize = Math.max(24, Math.min(w - pad * 2, h - pad * 2));
    const s = innerSize / 160;
    const ox = cx - innerSize / 2;
    const oy = cy - innerSize / 2;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(s, s);

    // Outer dashed ring (r=68)
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(80, 80, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner fine ring (r=56, 50% opacity)
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(80, 80, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // North needle (filled)
    ctx.fillStyle = ringCol;
    ctx.beginPath();
    ctx.moveTo(80, 18);
    ctx.lineTo(89, 80);
    ctx.lineTo(80, 72);
    ctx.lineTo(71, 80);
    ctx.closePath();
    ctx.fill();

    // South needle (stroked)
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(80, 142);
    ctx.lineTo(89, 80);
    ctx.lineTo(80, 88);
    ctx.lineTo(71, 80);
    ctx.closePath();
    ctx.stroke();

    // Brass center pin
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.arc(80, 80, 4, 0, Math.PI * 2);
    ctx.fill();

    // Cardinal points N / S / E / W
    ctx.fillStyle = labelCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 13px "Courier Prime", monospace';
    ctx.fillText('N', 80, 13);
    ctx.globalAlpha = 0.7;
    ctx.font = '400 11px "Courier Prime", monospace';
    ctx.fillText('S', 80, 156);
    ctx.fillText('E', 150, 84);
    ctx.fillText('W', 10, 84);
    ctx.restore();

    // Compact bottom title badge matching `bottom-2 px-2 py-0.5 text-[10px]`
    const badgeLabel = (title || 'FIELD 2026').toUpperCase();
    ctx.save();
    ctx.font = '700 10px "Courier Prime", monospace';
    const textW = Math.min(w * 0.78, ctx.measureText(badgeLabel).width);
    const pillW = textW + 16;
    const pillH = 16;
    const pillY = h - 8 - pillH;
    ctx.fillStyle = dialBg;
    ctx.fillRect(cx - pillW / 2, pillY, pillW, pillH);
    ctx.fillStyle = labelCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, cx, pillY + pillH / 2, pillW - 8);
    ctx.restore();
    return;
  }

  if (variant === 'expedition-pass') {
    const isDark = isDarkHex(bgColor || '#f5eedc');
    const ink = textColor || (isDark ? '#f2ecdd' : '#213328');
    const stamp = accentColor || (isDark ? '#e6b29a' : '#9e422f');
    const rule = isDark ? 'rgba(212,222,199,0.28)' : 'rgba(47,69,56,0.28)';
    const stubW = 74;
    const mainW = w - stubW;

    ctx.save();
    ctx.shadowColor = 'rgba(20,28,22,0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = bgColor || '#f5eedc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(33,51,40,0.05)';
    ctx.fillRect(mainW, 0, stubW, h);
    ctx.strokeStyle = rule;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(mainW, 4);
    ctx.lineTo(mainW, h - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    const padX = 20;
    ctx.fillStyle = isDark ? '#18241d' : '#d6cbb5';
    ctx.strokeStyle = '#b38b4d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(padX + 8, 26, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = stamp;
    ctx.font = '700 11px "Courier Prime", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXPEDITION PERMIT', padX + 24, 26, mainW - padX * 2 - 90);
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = 'right';
    ctx.fillText((dateText || 'NO. 2026').toUpperCase(), mainW - padX, 26);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, 44);
    ctx.lineTo(mainW - padX, 44);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.font = '700 22px "Fraunces", Georgia, serif';
    ctx.fillText((title || 'HIGHLAND FIELD LOG').toUpperCase(), padX, h * 0.45, mainW - padX * 2);
    if (subtitle) {
      ctx.globalAlpha = 0.8;
      ctx.font = '400 12.5px "Courier Prime", monospace';
      ctx.fillText(subtitle, padX, h * 0.61, mainW - padX * 2);
      ctx.globalAlpha = 1;
    }

    const footY = h - 42;
    ctx.strokeStyle = rule;
    ctx.beginPath();
    ctx.moveTo(padX, footY - 8);
    ctx.lineTo(mainW - padX, footY - 8);
    ctx.stroke();

    const passItems =
      items.length > 0
        ? items
        : [
            { label: 'ELEVATION', value: '1235 MDPL' },
            { label: 'WEATHER', value: 'MISTY 17°C' },
            { label: 'SECTOR', value: 'N 07° · E 112°' },
          ];
    const colW = (mainW - padX * 2) / 3;
    passItems.slice(0, 3).forEach((it, i) => {
      const x = padX + i * colW;
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.6;
      ctx.font = '400 9px "Courier Prime", monospace';
      ctx.fillText(it.label.toUpperCase(), x, footY + 4, colW - 8);
      ctx.globalAlpha = 1;
      ctx.font = '700 10.5px "Courier Prime", monospace';
      ctx.fillText(it.value, x, footY + 18, colW - 8);
    });

    ctx.strokeStyle = stamp;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mainW + 14, 22, stubW - 28, 18);
    ctx.fillStyle = stamp;
    ctx.font = '700 9px "Courier Prime", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PASS', mainW + stubW / 2, 31);

    ctx.save();
    ctx.translate(mainW + stubW / 2, h * 0.62);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.font = '700 11px "Courier Prime", monospace';
    ctx.fillText('FIELD · 26', 0, 0);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (variant === 'riso-stamp') {
    ctx.save();
    // Misregistered ghost ink plate matching DOM WidgetView
    ctx.fillStyle = accentColor || '#1e3a6d';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(6, 6, w - 6, h - 6);
    ctx.globalAlpha = 1;
    // Solid archival riso paper stock so stamp pops cleanly on dark Prussian Indigo slides
    ctx.fillStyle = bgColor || '#f6f0e4';
    ctx.fillRect(0, 0, w - 6, h - 6);
    ctx.strokeStyle = textColor || '#d94832';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1.5, 1.5, w - 9, h - 9);
    ctx.fillStyle = textColor || '#d94832';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('RISO · PRESS', 16, 16);
    ctx.textAlign = 'right';
    ctx.fillText((dateText || 'NO. 20').toUpperCase(), w - 22, 16);
    ctx.textAlign = 'left';
    ctx.font = '800 26px "Bricolage Grotesque", sans-serif';
    ctx.fillText((title || 'LIMITED PRINT').toUpperCase(), 16, h * 0.36, w - 40);
    if (subtitle) {
      ctx.fillStyle = accentColor || '#1e3a6d';
      ctx.font = '600 14px "Bricolage Grotesque", sans-serif';
      wrapText(ctx, subtitle, 16, h * 0.62, w - 40, 20);
    }
    ctx.restore();
    return;
  }

  if (variant === 'vertical-obi') {
    const obiBg = bgColor || '#d94832';
    const obiFg = textColor || '#f6f0e4';
    const obiBorder = accentColor || '#1e3a6d';
    ctx.save();
    ctx.shadowColor = 'rgba(24,28,44,0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = obiBg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = obiBorder;
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);

    // Top horizontal date tag
    ctx.fillStyle = obiFg;
    ctx.globalAlpha = 0.85;
    ctx.font = '700 12px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText((dateText || '26').toUpperCase(), w / 2, 20, w - 12);

    // Vertical main title (writingMode: vertical-rl rotated 90deg clockwise)
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.font = '800 22px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((title || 'TOKYO PRESS · EDITION').toUpperCase(), 0, 0, h - 96);
    ctx.restore();

    // Bottom open circle
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = obiFg;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h - 28, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (variant === 'drafting-scale') {
    const isDark = isDarkHex(bgColor || '#f0eee8');
    const ink = textColor || (isDark ? '#efede7' : '#18191c');
    ctx.save();
    ctx.fillStyle = bgColor || '#f0eee8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    ctx.restore();

    ctx.save();
    const padX = 16;
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = accentColor || '#d12c20';
    ctx.fillText((title || 'SCALE 1:100').toUpperCase(), padX, 10, w * 0.38);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.fillText((subtitle || 'SWISS GRID · MM').toUpperCase(), w / 2, 10, w * 0.38);
    ctx.textAlign = 'right';
    ctx.fillText((dateText || 'FIG. 20').toUpperCase(), w - padX, 10, w * 0.28);

    // Bottom 24 ruler ticks matching DOM WidgetView
    const ticks = 24;
    const baseY = h - 8;
    const ruleY = baseY - 24;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, ruleY);
    ctx.lineTo(w - padX, ruleY);
    ctx.stroke();

    ctx.fillStyle = ink;
    for (let i = 0; i < ticks; i++) {
      const tx = padX + (i / (ticks - 1)) * (w - padX * 2);
      const th = i % 5 === 0 ? 20 : i % 2 === 0 ? 12 : 7;
      ctx.fillRect(tx - 0.75, baseY - th, 1.5, th);
    }
    ctx.restore();
    return;
  }

  if (variant === 'spec-table') {
    const isDark = isDarkHex(bgColor || '#f2f0ea');
    const ink = textColor || (isDark ? '#efede7' : '#18191c');
    const rule = isDark ? 'rgba(240, 238, 232, 0.22)' : 'rgba(24, 25, 28, 0.20)';
    const acc = accentColor || (isDark ? '#ff5b4d' : '#d12c20');
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = bgColor || '#f2f0ea';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.fillStyle = acc;
    ctx.fillRect(0, 0, w, 4);
    ctx.restore();

    ctx.save();
    const pad = 16;
    ctx.fillStyle = ink;
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((title || 'INDEX SPEC').toUpperCase(), pad, pad + 2, w - pad * 2 - 70);
    ctx.fillStyle = acc;
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText((dateText || 'REV. 20').toUpperCase(), w - pad, pad + 3);

    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 24);
    ctx.lineTo(w - pad, pad + 24);
    ctx.stroke();

    const rows =
      items.length > 0
        ? items
        : [
            { label: 'SERIES', value: 'ARCHIVE 2026' },
            { label: 'FORMAT', value: '1080 × 1350' },
            { label: 'SYSTEM', value: '5:7 ASYMMETRIC' },
            { label: 'STATUS', value: 'VERIFIED' },
          ];
    let ry = pad + 36;
    rows.slice(0, 5).forEach((row, idx) => {
      if (ry > h - 22) return;
      if (idx > 0) {
        ctx.strokeStyle = rule;
        ctx.beginPath();
        ctx.moveTo(pad, ry - 6);
        ctx.lineTo(w - pad, ry - 6);
        ctx.stroke();
      }
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.75;
      ctx.font = '400 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(row.label.toUpperCase(), pad, ry, w * 0.45);
      ctx.globalAlpha = 1;
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(row.value, w - pad, ry, w * 0.5);
      ry += 28;
    });
    if (subtitle) {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = ink;
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(subtitle, pad, h - pad, w - pad * 2);
    }
    ctx.restore();
    return;
  }

  // ticket-stub (fixed clean 3-row spacing)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = bgColor;
  drawRoundedRect(ctx, 0, 0, w, h, 12);
  ctx.fill();
  ctx.restore();

  const stubX = w - 92;
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(stubX, 12);
  ctx.lineTo(stubX, h - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, 26, 22, 68, 28, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px "Space Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('PASS', 42, 36);

  ctx.fillStyle = textColor;
  ctx.globalAlpha = 0.68;
  ctx.textAlign = 'right';
  ctx.font = '700 13px "Space Mono", monospace';
  ctx.fillText(dateText, stubX - 20, 36);
  ctx.globalAlpha = 1;

  ctx.textAlign = 'left';
  ctx.font = '700 23px "Space Mono", monospace';
  ctx.fillText(title.toUpperCase(), 26, h * 0.54, stubX - 46);
  ctx.font = '600 15px "Space Mono", monospace';
  ctx.globalAlpha = 0.8;
  ctx.fillText(subtitle, 26, h * 0.8, stubX - 46);

  ctx.globalAlpha = 0.75;
  ctx.translate(stubX + 46, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.font = '700 13px "Space Mono", monospace';
  ctx.fillText(`NO. ${String(Math.round(w + h)).slice(-4)}`, 0, 0);
  ctx.restore();
}

function drawTextElement(ctx: CanvasRenderingContext2D, el: TextElement) {
  const { variant, content, width: w, height: h, fontFamily, fontSize, fontWeight, color, bgColor, strokeColor, align, letterSpacing = 0, lineHeight = 1.08, seed = 707 } = el;
  const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };

  if (variant === 'ransom-note') {
    const rand = mulberry32(seed);
    const chars = Array.from(content);
    const tiles = chars.map((char, idx) => {
      if (char === ' ') {
        return { char, isSpace: true, bg: 'transparent', fg: color, rot: 0, font: fontFamily, dy: 0, tw: Math.max(20, fontSize * 0.36) };
      }
      const pal = RANSOM_PALETTE[Math.floor(rand() * RANSOM_PALETTE.length)];
      const font = RANSOM_FONTS[Math.floor(rand() * RANSOM_FONTS.length)];
      const rot = (rand() - 0.5) * 16;
      const dy = (rand() - 0.5) * 12;
      const displayChar = idx % 3 === 0 ? char.toUpperCase() : char;
      ctx.font = `700 ${fontSize}px ${font}`;
      const m = ctx.measureText(displayChar);
      return {
        char: displayChar,
        isSpace: false,
        bg: pal.bg,
        fg: pal.fg,
        rot,
        font,
        dy,
        tw: Math.max(fontSize * 0.72, m.width + 26),
      };
    });

    const totalTileW = tiles.reduce((sum, t) => sum + t.tw + 6, 0);
    let cx = align === 'left' ? 4 : align === 'right' ? Math.max(4, w - totalTileW) : Math.max(4, (w - totalTileW) / 2);
    const cy = h / 2;
    const th = fontSize * 1.18;

    for (const tile of tiles) {
      if (tile.isSpace) {
        cx += tile.tw;
        continue;
      }
      ctx.save();
      ctx.translate(cx + tile.tw / 2, cy + tile.dy);
      ctx.rotate((tile.rot * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = tile.bg;
      ctx.fillRect(-tile.tw / 2, -th / 2, tile.tw, th);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = tile.fg;
      ctx.font = `700 ${fontSize}px ${tile.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.char, 0, 2);
      ctx.restore();
      cx += tile.tw + 6;
    }
    return;
  }

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  if (typeof ctxWithSpacing.letterSpacing === 'string' && letterSpacing !== 0) {
    ctxWithSpacing.letterSpacing = `${letterSpacing}px`;
  }
  ctx.textBaseline = 'middle';
  const anchorX = align === 'left' ? 0 : align === 'right' ? w : w / 2;
  ctx.textAlign = align;

  if (variant === 'tape-label') {
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = bgColor || '#18181b';
    drawRoundedRect(ctx, 4, h / 2 - fontSize * 0.95, w - 8, fontSize * 1.9, 4);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color;
    ctx.fillText(content.toUpperCase(), anchorX, h / 2, w - 30);
    ctx.restore();
    return;
  }

  if (variant === 'highlighter') {
    ctx.fillStyle = bgColor || '#fde68a';
    ctx.beginPath();
    ctx.moveTo(w * 0.015, h * 0.14);
    ctx.lineTo(w * 0.985, h * 0.08);
    ctx.lineTo(w, h * 0.9);
    ctx.lineTo(0, h * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(content, anchorX, h / 2, w - 32);
    ctx.restore();
    return;
  }

  if (variant === 'curved-arch') {
    const arch = el.curveStrength ?? 78;
    const p0x = 24;
    const p2x = w - 24;
    const p1x = w / 2;
    const startY = arch >= 0 ? h * 0.82 : h * 0.22;
    const ctrlY = arch >= 0 ? h * 0.82 - Math.abs(arch) * 1.45 : h * 0.22 + Math.abs(arch) * 1.45;
    const chars = Array.from(content);
    ctx.save();
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    const total = Math.max(1, chars.length - 1);
    chars.forEach((ch, idx) => {
      const t = 0.08 + (idx / total) * 0.84;
      const omt = 1 - t;
      const x = omt * omt * p0x + 2 * omt * t * p1x + t * t * p2x;
      const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * startY;
      const dx = 2 * omt * (p1x - p0x) + 2 * t * (p2x - p1x);
      const dy = 2 * omt * (ctrlY - startY) + 2 * t * (startY - ctrlY);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  if (variant === 'hollow-chalk') {
    ctx.save();
    ctx.font = `800 ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = color || '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.strokeText(content.toUpperCase(), anchorX, h / 2, w - 16);
    ctx.restore();
    return;
  }

  if (variant === 'vertical-margin') {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(content.toUpperCase(), 0, 0, h - 16);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (variant === 'editorial-numeral') {
    ctx.save();
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(content, anchorX, h * 0.48, w - 12);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, h - 8);
    ctx.lineTo(w - 8, h - 8);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (variant === 'editorial-pullquote') {
    ctx.save();
    if (bgColor && bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = strokeColor || '#a68754';
    ctx.fillRect(0, 0, 3, h);
    ctx.font = `italic ${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    wrapText(ctx, `“${content}”`, 20, 14, w - 38, fontSize * (lineHeight || 1.38));
    ctx.restore();
    ctx.restore();
    return;
  }

  const lines = content.split('\n');
  const lineH = fontSize * lineHeight;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2;

  if (variant === 'outlined-bubble') {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = strokeColor || '#1e3a8a';
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    lines.forEach((line, i) => {
      ctx.strokeText(line, anchorX, startY + i * lineH, w - 16);
    });
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color;
    lines.forEach((line, i) => {
      ctx.fillText(line, anchorX, startY + i * lineH, w - 16);
    });
    ctx.restore();
    return;
  }

  // Standard (1:1 parity with TextView.tsx)
  ctx.shadowColor = strokeColor || 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = color;
  lines.forEach((line, i) => {
    ctx.fillText(line, anchorX, startY + i * lineH);
  });
  ctx.restore();
}

function buildStickerSvgString(el: StickerElement): string {
  const { variant, width: w, height: h, color, secondaryColor = '#141518' } = el;
  // Rasterize SVGs at 2x Retina pixel dimensions so Ultra HD 2x (2160x2700) exports stay vector-razor-sharp!
  const rw = Math.max(2, Math.round(w * 2));
  const rh = Math.max(2, Math.round(h * 2));
  const wrap = (inner: string, vb = '0 0 140 140', stretch = false) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${rw}" height="${rh}" viewBox="${vb}"${stretch ? ' preserveAspectRatio="none"' : ''}>${inner}</svg>`;

  switch (variant) {
    case 'critter-peek':
      return wrap(
        `<path d="M 28 74 C 14 48, 28 16, 56 18 C 78 20, 88 40, 84 62 L 118 86 C 128 94, 122 110, 108 106 L 78 86 L 96 116 C 102 128, 86 136, 76 124 L 54 90 C 38 92, 32 82, 28 74 Z" fill="${color || '#ffffff'}"/><ellipse cx="44" cy="48" rx="6.5" ry="9" fill="${secondaryColor}" transform="rotate(-12 44 48)"/><ellipse cx="66" cy="54" rx="6.5" ry="9" fill="${secondaryColor}" transform="rotate(-12 66 54)"/><circle cx="42" cy="44" r="2.2" fill="#ffffff"/><circle cx="64" cy="50" r="2.2" fill="#ffffff"/>`
      );
    case 'critter-float':
      return wrap(
        `<path d="M 40 58 C 22 54, 14 68, 26 78 C 34 84, 42 80, 46 80 L 44 108 C 44 118, 58 118, 58 106 L 60 92 L 78 92 L 80 108 C 80 118, 94 118, 94 106 L 92 80 C 102 82, 118 84, 122 72 C 126 60, 112 52, 98 58 C 96 36, 84 24, 68 24 C 52 24, 42 36, 40 58 Z" fill="${color || '#93e5f8'}"/><ellipse cx="58" cy="58" rx="7" ry="12" fill="#ffffff" stroke="${secondaryColor}" stroke-width="2.5"/><ellipse cx="78" cy="58" rx="7" ry="12" fill="#ffffff" stroke="${secondaryColor}" stroke-width="2.5"/><ellipse cx="60" cy="60" rx="3.8" ry="6.5" fill="${secondaryColor}"/><ellipse cx="80" cy="60" rx="3.8" ry="6.5" fill="${secondaryColor}"/>`
      );
    case 'critter-cloud':
      return wrap(
        `<circle cx="36" cy="38" r="16" fill="${color || '#fde047'}"/><circle cx="104" cy="38" r="16" fill="${color || '#fde047'}"/><ellipse cx="70" cy="74" rx="46" ry="40" fill="${color || '#fde047'}"/><circle cx="54" cy="68" r="5.5" fill="${secondaryColor}"/><circle cx="86" cy="68" r="5.5" fill="${secondaryColor}"/><path d="M 56 84 Q 70 96 84 84" fill="none" stroke="${secondaryColor}" stroke-width="4.5" stroke-linecap="round"/>`
      );
    case 'wavy-contour':
      return wrap(
        `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round"><path d="M 10 112 C 32 108, 42 74, 68 76 C 92 78, 96 116, 124 114 C 154 112, 162 24, 198 22 C 234 20, 238 96, 272 98 C 304 100, 314 54, 344 56 C 374 58, 384 108, 412 102" stroke-width="10"/><path d="M 164 38 C 176 14, 214 10, 232 34 M 316 44 C 334 32, 358 34, 372 48" stroke-width="4.5" stroke-opacity="0.85"/></g>`,
        '0 0 420 150',
        true
      );
    case 'chalk-rays': {
      const rays = [
        [200,185,12,112,13],[200,185,36,46,15],[200,185,96,14,14],[200,185,162,6,16],
        [200,185,236,8,15],[200,185,302,18,14],[200,185,360,52,15],[200,185,392,118,12],
      ].map(([x1,y1,x2,y2,sw]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-opacity="0.88"/>`).join('');
      return wrap(rays, '0 0 400 200', true);
    }
    case 'dotted-star-trail': {
      const stars = [[24,92],[66,66],[116,46],[170,34],[226,32],[280,42],[330,62],[374,88]]
        .map(([x,y]) => `<g transform="translate(${x},${y})"><path d="M 0 -9 L 2.6 -2.6 L 9 0 L 2.6 2.6 L 0 9 L -2.6 2.6 L -9 0 L -2.6 -2.6 Z" fill="${color}"/></g>`).join('');
      return wrap(`<path d="M 18 96 Q 200 10 382 92" fill="none" stroke="${color}" stroke-width="1.8" stroke-dasharray="4 10" stroke-opacity="0.55"/>${stars}`, '0 0 400 120', true);
    }
    case 'chalk-spiral':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round"><path d="M 68 68 C 68 56, 84 56, 84 70 C 84 88, 52 92, 48 72 C 44 46, 84 32, 104 54 C 122 76, 104 114, 68 114 C 34 114, 18 82, 26 48"/><circle cx="114" cy="28" r="5.5" fill="${color}" stroke="none"/><circle cx="26" cy="112" r="4" fill="${color}" stroke="none"/></g>`);
    case 'chalk-question':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 28 42 C 26 22, 62 18, 64 38 C 66 52, 46 56, 46 72"/><circle cx="46" cy="92" r="4.5" fill="${color}" stroke="none"/><path d="M 94 24 L 86 76"/><circle cx="84" cy="96" r="4.5" fill="${color}" stroke="none"/><path d="M 114 38 L 108 78" stroke-width="5.5"/><circle cx="106" cy="95" r="3.5" fill="${color}" stroke="none"/></g>`);
    case 'organic-blob-outline':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M 44 26 C 64 12, 92 22, 98 40 C 122 44, 128 74, 108 88 C 114 112, 84 126, 66 112 C 42 124, 16 106, 26 82 C 12 66, 20 34, 44 26 Z"/></g>`);
    case 'brass-clip':
      return wrap(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7e3a1"/><stop offset="50%" stop-color="#d4af37"/><stop offset="100%" stop-color="#8c6d1f"/></linearGradient></defs><path d="M 48 54 L 54 18 C 56 10, 84 10, 86 18 L 92 54 Z" fill="url(#bg)" stroke="#6e5415" stroke-width="2.5"/><circle cx="70" cy="27" r="7" fill="rgba(0,0,0,0.28)"/><rect x="12" y="54" width="116" height="46" rx="5" fill="url(#bg)" stroke="#6e5415" stroke-width="2.5"/><line x1="16" y1="68" x2="124" y2="68" stroke="#fff7d6" stroke-opacity="0.65" stroke-width="3"/>`);
    case 'mini-crown':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 24 98 L 16 42 L 48 66 L 70 28 L 92 66 L 124 42 L 114 98 Z"/><path d="M 28 108 L 110 108" stroke-width="3.5"/></g>`);
    case 'wind-puffs':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"><path d="M 18 46 Q 58 46 72 34 C 82 26, 72 14, 62 22"/><path d="M 24 68 Q 76 68 96 58 C 110 50, 102 36, 90 44"/><path d="M 38 90 Q 74 90 88 98 C 98 104, 92 116, 80 110"/></g>`);
    case 'sparkle':
      return wrap(`<path d="M 64 12 Q 64 64 116 64 Q 64 64 64 116 Q 64 64 12 64 Q 64 64 64 12 Z" fill="${color}" fill-opacity="0.9" stroke="${color}" stroke-width="2.5"/>`);
    case 'star-doodle':
      return wrap(`<path d="M 70 16 L 82 52 L 120 55 L 90 78 L 100 116 L 70 94 L 40 116 L 50 78 L 20 55 L 58 52 Z" fill="none" stroke="${color}" stroke-width="5.2" stroke-linejoin="round"/>`);
    case 'arrow-curve':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="M 14 102 C 34 38, 84 32, 122 62"/><path d="M 102 44 L 124 63 L 100 76"/></g>`);
    case 'swirl':
      return wrap(`<path d="M 14 92 C 28 52, 60 44, 58 68 C 56 86, 36 82, 42 64 C 48 42, 96 36, 126 68" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/>`);
    case 'thought-bubble':
      return wrap(`<path d="M 40 86 C 24 86 14 74 16 60 C 18 48 27 42 38 42 C 42 26 58 18 74 21 C 86 16 104 22 108 38 C 122 40 130 52 126 66 C 124 78 112 86 98 86 Z" fill="rgba(255,255,255,0.95)" stroke="rgba(24,24,27,0.16)" stroke-width="2.5"/><circle cx="40" cy="102" r="8" fill="rgba(255,255,255,0.92)"/><circle cx="26" cy="118" r="5" fill="rgba(255,255,255,0.9)"/>`);
    case 'focus-bracket':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="square"><path d="M 22 44 V 22 H 44"/><path d="M 96 22 H 118 V 44"/><path d="M 118 96 V 118 H 96"/><path d="M 44 118 H 22 V 96"/><path d="M 60 70 H 80 M 70 60 V 80" stroke-width="2.6"/></g>`);
    case 'paper-clip':
      return wrap(`<path d="M 52 28 V 100 C 52 116 88 116 88 100 V 34 C 88 16 42 16 42 34 V 92 C 42 104 74 104 74 92 V 44" fill="none" stroke="${color || '#d4d4d8'}" stroke-width="5.2" stroke-linecap="round"/>`);
    case 'binder-clip':
      return wrap(`<path d="M 52 58 C 40 16, 60 10, 70 26 C 80 10, 100 16, 88 58" fill="none" stroke="#d4d4d8" stroke-width="4.8" stroke-linecap="round"/><path d="M 28 60 L 112 60 L 122 108 L 18 108 Z" fill="#18181b" stroke="#3f3f46" stroke-width="2.5"/>`);
    case 'exclamation':
      return wrap(`<g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"><path d="M 30 86 L 54 28"/><path d="M 62 94 L 88 40"/><path d="M 96 102 L 122 64"/></g>`);
    case 'mascot-long-dog': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="M 38 62 C 30 46, 52 34, 72 44 L 84 54 L 308 50 C 322 50, 328 58, 326 70 C 324 80, 314 82, 296 82 L 88 84 C 72 86, 56 80, 38 62 Z" fill="${st}" fill-opacity="0.14" stroke="none"/><path d="M 22 60 C 16 54, 24 44, 42 44 C 54 34, 72 36, 78 52"/><path d="M 52 46 C 46 60, 52 74, 62 72 C 70 70, 72 56, 66 48"/><path d="M 22 60 C 28 70, 44 72, 54 68"/><circle cx="21" cy="56" r="3.2" fill="${st}" stroke="none"/><path d="M 38 52 L 45 51" stroke-width="3"/><path d="M 76 52 Q 82 68 78 82" stroke="${acc}" stroke-width="6"/><path d="M 78 53 C 145 48, 232 54, 314 50 C 326 50, 330 66, 318 78"/><path d="M 80 82 C 155 86, 235 80, 304 82"/><path d="M 94 82 L 90 106 L 82 106 M 112 83 L 116 105 L 108 106"/><path d="M 284 82 L 280 105 L 272 105 M 302 81 L 310 104 L 302 105"/><path d="M 324 58 C 340 48, 350 32, 344 20"/><path d="M 356 26 L 364 18 M 360 38 L 370 36" stroke-width="2.6" stroke-opacity="0.82"/></g>`,
        '0 0 380 120'
      );
    }
    case 'mascot-oneline-cat': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#93e5f8';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="M 22 44 C 14 20, 42 16, 46 42 C 50 66, 56 96, 82 94 C 102 92, 114 48, 152 50 C 176 52, 186 68, 192 52 L 198 30 L 210 44 L 222 30 L 224 54 C 230 68, 224 90, 204 96 C 186 101, 166 96, 146 96 L 88 96"/><path d="M 188 96 C 190 106, 202 108, 204 98" stroke-width="3.6"/><path d="M 196 66 Q 201 70 206 66 M 212 66 Q 217 70 221 66" stroke-width="2.8"/><path d="M 206 74 L 210 77 L 214 74" stroke-width="2.6"/><path d="M 186 73 L 170 70 M 186 79 L 172 82 M 226 73 L 238 70 M 226 79 L 236 82" stroke-width="2.2" stroke-opacity="0.85"/><path d="M 150 28 L 162 28 L 150 38 L 162 38" stroke="${acc}" stroke-width="2.8"/></g>`,
        '0 0 240 130'
      );
    }
    case 'art-pointing-hand': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M 16 36 L 44 36 L 44 92 L 16 92"/><circle cx="30" cy="76" r="3.2" fill="${st}" stroke="none"/><path d="M 44 42 C 66 38, 92 38, 120 40 L 176 40 C 188 40, 188 56, 176 56 L 122 57"/><path d="M 122 57 C 138 57, 138 71, 120 71 L 106 71"/><path d="M 120 71 C 132 71, 132 84, 114 84 L 100 84"/><path d="M 114 84 C 122 84, 122 95, 106 95 C 86 95, 62 92, 44 88"/><path d="M 74 42 C 82 26, 102 24, 108 38"/><path d="M 152 43 L 152 52 M 70 62 L 88 60" stroke-width="2.4" stroke-opacity="0.72"/><path d="M 194 34 L 206 24 M 198 48 L 214 48 M 194 62 L 206 70" stroke="${acc}" stroke-width="3.2"/></g>`,
        '0 0 220 120'
      );
    }
    case 'art-oneline-face': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="96" cy="92" r="14" fill="${acc}" fill-opacity="0.28" stroke="none"/><path d="M 52 24 C 86 16, 118 34, 116 64 C 114 78, 92 78, 80 72 C 70 67, 68 54, 78 52 C 88 50, 92 64, 78 78 L 62 96 L 82 98 C 72 106, 74 114, 86 112 C 74 122, 82 136, 102 134 C 122 132, 134 110, 128 84"/><path d="M 48 58 Q 58 50 68 56" stroke-width="3"/><circle cx="58" cy="64" r="3" fill="${st}" stroke="none"/><path d="M 126 106 C 136 112, 134 126, 124 128" stroke-width="2.4" stroke-opacity="0.8"/></g>`,
        '0 0 160 160'
      );
    }
    case 'art-peace-hand': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 62 78 L 46 28 C 44 18, 58 14, 62 24 L 76 68"/><path d="M 80 68 L 96 24 C 100 14, 114 18, 110 28 L 96 78"/><path d="M 96 78 C 110 76, 116 90, 104 98 C 112 106, 104 120, 90 122 L 56 122 C 42 120, 36 102, 42 86 C 46 74, 58 72, 66 80"/><path d="M 64 82 C 76 76, 94 82, 92 94 C 90 102, 74 102, 66 96"/><path d="M 52 122 L 50 144 M 92 122 L 96 144"/><path d="M 28 36 L 36 42 M 122 36 L 132 30 M 76 14 L 76 6" stroke="${acc}" stroke-width="3"/></g>`,
        '0 0 160 160'
      );
    }
    case 'art-walking-figure': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="80" cy="30" r="13"/><path d="M 86 28 L 90 28" stroke-width="2.8"/><path d="M 68 44 C 50 42, 36 52, 24 46" stroke="${acc}" stroke-width="3.2"/><path d="M 78 44 C 76 66, 74 84, 72 96"/><path d="M 78 52 C 94 62, 108 66, 118 60"/><path d="M 76 54 C 60 66, 52 78, 44 82"/><path d="M 72 52 L 54 78 L 40 76 L 44 98 L 62 98 L 60 78" stroke-width="2.8"/><path d="M 72 96 L 94 122 L 106 144 L 118 142"/><path d="M 72 96 L 56 122 L 42 142 L 54 146"/><path d="M 34 150 Q 80 154 124 149" stroke-opacity="0.45" stroke-width="2.2" stroke-dasharray="6 6"/></g>`,
        '0 0 160 160'
      );
    }
    case 'art-abstract-eye': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 18 82 C 44 46, 116 46, 142 82 C 116 116, 44 116, 18 82 Z"/><path d="M 26 80 C 50 52, 110 54, 134 80" stroke-width="2.2" stroke-opacity="0.65"/><circle cx="84" cy="80" r="22" stroke-width="3.4"/><circle cx="88" cy="78" r="9" fill="${st}" stroke="none"/><circle cx="84" cy="74" r="3" fill="${acc}" stroke="none"/><path d="M 42 56 L 32 36 M 64 48 L 60 26 M 84 46 L 86 24 M 106 50 L 116 30 M 124 60 L 138 46" stroke-width="3.2"/><path d="M 80 124 L 83 132 L 91 135 L 83 138 L 80 146 L 77 138 L 69 135 L 77 132 Z" fill="${acc}" stroke="none"/></g>`,
        '0 0 160 160'
      );
    }
    case 'art-star-walker': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 80 18 L 94 52 L 132 54 L 102 76 L 112 112 L 80 90 L 48 112 L 58 76 L 28 54 L 66 52 Z" fill="${acc}" fill-opacity="0.16"/><circle cx="72" cy="64" r="3.2" fill="${st}" stroke="none"/><circle cx="90" cy="64" r="3.2" fill="${st}" stroke="none"/><path d="M 76 74 Q 82 78 88 73" stroke-width="2.6"/><path d="M 68 98 L 62 134 L 48 136"/><path d="M 94 98 L 106 132 L 120 130"/><path d="M 22 72 L 32 72 M 18 82 L 28 80" stroke-width="2.4" stroke-opacity="0.72"/></g>`,
        '0 0 160 160'
      );
    }
    case 'art-crescent-grin': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 104 22 C 56 26, 28 66, 38 106 C 48 140, 92 150, 122 128 C 92 132, 68 112, 66 84 C 64 56, 80 34, 104 22 Z" fill="${acc}" fill-opacity="0.14"/><path d="M 54 74 L 68 72 M 58 78 A 4 4 0 0 0 65 77" stroke-width="3"/><path d="M 56 102 Q 66 108 76 100" stroke-width="3"/><path d="M 118 46 L 121 54 L 129 57 L 121 60 L 118 68 L 115 60 L 107 57 L 115 54 Z" fill="${acc}" stroke="none"/><circle cx="132" cy="86" r="3.2" fill="${st}" stroke="none"/></g>`,
        '0 0 160 160'
      );
    }
    case 'mascot-camera-ghost': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M 46 132 C 42 84, 46 32, 82 28 C 118 24, 122 78, 118 130 C 110 120, 100 134, 90 124 C 80 136, 70 122, 60 134 C 54 128, 50 132, 46 132 Z" fill="${st}" fill-opacity="0.14"/><circle cx="94" cy="58" r="3.5" fill="${st}" stroke="none"/><rect x="38" y="54" width="48" height="32" rx="5" fill="rgba(18,20,26,0.68)" stroke="${st}" stroke-width="3.2"/><path d="M 48 54 L 52 46 L 66 46 L 70 54" stroke-width="2.8"/><circle cx="62" cy="70" r="9.5" stroke-width="3"/><circle cx="62" cy="70" r="3.5" fill="${acc}" stroke="none"/><path d="M 24 52 L 32 58 M 16 70 L 28 70 M 24 88 L 32 82 M 28 38 L 36 48" stroke="${acc}" stroke-width="3"/></g>`,
        '0 0 160 160'
      );
    }
    case 'mascot-perched-bird': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 46 96 C 34 74, 44 42, 74 40 C 98 38, 112 54, 110 74 C 122 80, 134 84, 140 94 C 124 98, 108 98, 96 106 C 78 114, 56 112, 46 96 Z" fill="${st}" fill-opacity="0.12"/><path d="M 68 74 C 84 68, 102 74, 108 88 C 94 94, 78 92, 68 84" stroke-width="3"/><path d="M 44 62 L 28 66 L 44 72" fill="${acc}" fill-opacity="0.45"/><circle cx="58" cy="58" r="3.5" fill="${st}" stroke="none"/><path d="M 68 110 L 66 134 M 58 134 L 74 134 M 84 108 L 86 134 M 78 134 L 94 134" stroke-width="3.2"/><path d="M 24 44 Q 30 34 38 40 M 18 34 Q 26 22 36 28" stroke="${acc}" stroke-width="2.6"/></g>`,
        '0 0 160 160'
      );
    }
    case 'mascot-headphone-cloud': {
      const st = color || '#ffffff';
      const acc = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
      return wrap(
        `<g fill="none" stroke="${st}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M 34 76 C 34 32, 126 32, 126 76" stroke-width="4.6"/><path d="M 44 104 C 30 104, 24 90, 32 80 C 36 68, 48 64, 58 66 C 64 52, 92 50, 100 66 C 114 64, 128 74, 126 88 C 126 100, 114 104, 102 104 Z" fill="${st}" fill-opacity="0.14"/><rect x="20" y="72" width="16" height="28" rx="6" fill="${acc}" fill-opacity="0.82" stroke="${st}" stroke-width="3"/><rect x="124" y="72" width="16" height="28" rx="6" fill="${acc}" fill-opacity="0.82" stroke="${st}" stroke-width="3"/><path d="M 62 84 Q 68 88 74 84 M 86 84 Q 92 88 98 84" stroke-width="3"/><path d="M 28 100 C 24 120, 48 122, 42 136 C 38 146, 56 150, 68 142" stroke-width="2.8"/></g>`,
        '0 0 160 160'
      );
    }
    case 'brass-rule':
      return wrap(
        `<g fill="none" stroke="${color || '#a68754'}" stroke-width="2.2"><line x1="6" y1="70" x2="134" y2="70"/><polygon points="70,62 78,70 70,78 62,70" fill="${color || '#a68754'}"/><circle cx="14" cy="70" r="3" fill="${color || '#a68754'}"/><circle cx="126" cy="70" r="3" fill="${color || '#a68754'}"/></g>`
      );
    case 'museum-seal':
      return wrap(
        `<g fill="none" stroke="${color || '#a68754'}"><circle cx="70" cy="70" r="56" stroke-width="1.6"/><circle cx="70" cy="70" r="46" stroke-width="1" stroke-dasharray="3 3"/><line x1="36" y1="70" x2="104" y2="70" stroke-width="1.2"/><text x="70" y="61" text-anchor="middle" font-size="13" font-weight="600" letter-spacing="3" fill="${color || '#a68754'}" font-family="monospace" stroke="none">ATELIER</text><text x="70" y="88" text-anchor="middle" font-size="12" letter-spacing="2.5" fill="${color || '#a68754'}" font-family="monospace" stroke="none">ED. 2026</text></g>`
      );
    case 'botanical-fern':
      return wrap(
        `<g fill="none" stroke="${color || '#2f4538'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M 24 126 C 46 92, 74 56, 114 18"/><path d="M 42 104 C 28 94, 24 82, 34 78 M 42 104 C 58 106, 70 98, 72 90"/><path d="M 58 84 C 42 74, 38 60, 48 56 M 58 84 C 76 84, 88 76, 90 68"/><path d="M 74 64 C 60 54, 56 42, 66 38 M 74 64 C 92 64, 102 56, 104 48"/><path d="M 92 44 C 80 36, 78 26, 86 24 M 92 44 C 106 44, 114 38, 116 32"/></g>`
      );
    case 'botanical-leaf':
      return wrap(
        `<g fill="none" stroke="${color || '#2f4538'}" stroke-width="2.2" stroke-linecap="round"><path d="M 24 118 C 30 62, 68 26, 118 22 C 114 74, 78 112, 24 118 Z" fill="${secondaryColor || '#5b7261'}" fill-opacity="0.14"/><path d="M 18 124 L 114 26"/><path d="M 48 94 L 46 68 M 66 76 L 64 50 M 84 58 L 82 38" stroke-width="1.5"/><path d="M 48 94 L 74 92 M 66 76 L 92 74 M 84 58 L 104 56" stroke-width="1.5"/></g>`
      );
    case 'compass-rose':
      return wrap(
        `<g fill="none" stroke="${color || '#2f4538'}" stroke-width="1.8"><circle cx="70" cy="70" r="46" stroke-dasharray="3 4"/><polygon points="70,12 79,61 128,70 79,79 70,128 61,79 12,70 61,61" fill="${color || '#2f4538'}" fill-opacity="0.12"/><polygon points="70,18 76,70 64,70" fill="${color || '#2f4538'}"/><circle cx="70" cy="70" r="4" fill="${secondaryColor || '#8b5e3c'}" stroke="none"/></g>`
      );
    case 'scale-ruler': {
      const ticks = Array.from({ length: 13 }, (_, i) => {
        const x = 10 + i * 10;
        const th = i % 4 === 0 ? 22 : i % 2 === 0 ? 14 : 8;
        return `<line x1="${x}" y1="${74 - th}" x2="${x}" y2="74"/>`;
      }).join('');
      return wrap(`<g fill="none" stroke="${color || '#2f4538'}" stroke-width="1.8"><line x1="8" y1="74" x2="132" y2="74"/>${ticks}</g>`);
    }
    case 'riso-crop-marks':
      return wrap(
        `<g fill="none" stroke-width="2.4" stroke-linecap="square"><path d="M 14 40 V 14 H 40 M 100 14 H 126 V 40 M 126 100 V 126 H 100 M 40 126 H 14 V 100" stroke="${color || '#1e3a6d'}"/><path d="M 56 70 H 84 M 70 56 V 84" stroke="${secondaryColor || '#d94832'}"/><circle cx="70" cy="70" r="10" stroke="${secondaryColor || '#d94832'}" stroke-width="1.8"/></g>`
      );
    case 'riso-halftone-orb':
      return wrap(
        `<g><circle cx="64" cy="64" r="46" fill="${color || '#d94832'}" fill-opacity="0.82"/><circle cx="78" cy="76" r="44" fill="none" stroke="${secondaryColor || '#1e3a6d'}" stroke-width="3.5" stroke-dasharray="6 5"/><circle cx="78" cy="76" r="24" fill="${secondaryColor || '#1e3a6d'}" fill-opacity="0.22"/></g>`
      );
    case 'swiss-crosshair':
      return wrap(
        `<g fill="none" stroke="${color || '#d12c20'}" stroke-width="2.5"><line x1="70" y1="10" x2="70" y2="130"/><line x1="10" y1="70" x2="130" y2="70"/><circle cx="70" cy="70" r="26" stroke="${secondaryColor || '#18191c'}" stroke-width="2"/><rect x="64" y="64" width="12" height="12" fill="${color || '#d12c20'}" stroke="none"/></g>`
      );
    case 'swiss-axis-arrow':
      return wrap(
        `<g fill="none" stroke="${color || '#18191c'}" stroke-width="3" stroke-linecap="square"><line x1="12" y1="70" x2="122" y2="70"/><polyline points="98,48 124,70 98,92" stroke="${secondaryColor || '#d12c20'}" stroke-width="3.5"/><line x1="12" y1="54" x2="12" y2="86"/></g>`
      );
    case 'monolith-arch-line':
      return wrap(
        `<g fill="none" stroke="${color || '#cca967'}" stroke-linecap="round"><path d="M 24 128 V 68 A 46 46 0 0 1 116 68 V 128" stroke-width="2"/><path d="M 34 128 V 69 A 36 36 0 0 1 106 69 V 128" stroke-width="1.1" stroke-dasharray="3 4" opacity="0.82"/><line x1="14" y1="128" x2="126" y2="128" stroke-width="1.6"/><polygon points="70,12 73,20 81,23 73,26 70,34 67,26 59,23 67,20" fill="${color || '#cca967'}" stroke="none"/></g>`
      );
    case 'monolith-corner-frame':
      return wrap(
        `<g fill="none" stroke="${color || '#cca967'}" stroke-linecap="square"><path d="M 16 118 V 16 H 118" stroke-width="2.5"/><path d="M 28 96 V 28 H 96" stroke-width="1.1" opacity="0.72"/><polygon points="16,10 22,16 16,22 10,16" fill="${color || '#cca967'}" stroke="none"/><circle cx="118" cy="16" r="3" fill="${color || '#cca967'}" stroke="none"/><circle cx="16" cy="118" r="3" fill="${color || '#cca967'}" stroke="none"/></g>`
      );
    case 'monolith-plinth-tag':
      return wrap(
        `<g fill="none" stroke="${color || '#cca967'}"><rect x="10" y="34" width="120" height="72" stroke-width="1.8"/><rect x="16" y="40" width="108" height="60" stroke-width="0.9" opacity="0.7"/><line x1="28" y1="70" x2="112" y2="70" stroke-width="0.9" opacity="0.6"/><text x="70" y="61" text-anchor="middle" font-size="11" font-weight="600" letter-spacing="3.2" fill="${color || '#cca967'}" font-family="monospace" stroke="none">ATELIER</text><text x="70" y="88" text-anchor="middle" font-size="12" font-weight="500" letter-spacing="2.8" fill="${secondaryColor || '#f0e7d6'}" font-family="Georgia, serif" stroke="none">MMXXVI</text></g>`
      );
    case 'botanical-pressed-flower':
      return wrap(
        `<g fill="none" stroke="${color || '#213328'}" stroke-linecap="round" stroke-linejoin="round"><path d="M 68 132 C 66 102, 70 78, 72 52" stroke-width="2.2"/><path d="M 68 104 C 46 98, 36 86, 44 78 C 54 84, 62 94, 68 104 Z" fill="${color || '#213328'}" fill-opacity="0.12" stroke-width="1.7"/><path d="M 70 92 C 92 86, 102 74, 94 66 C 84 72, 76 82, 70 92 Z" fill="${color || '#213328'}" fill-opacity="0.12" stroke-width="1.7"/><g transform="translate(72,42)" stroke-width="1.8"><ellipse cx="0" cy="-16" rx="7" ry="13" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14"/><ellipse cx="15" cy="-5" rx="7" ry="13" transform="rotate(72 15 -5)" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14"/><ellipse cx="10" cy="13" rx="7" ry="13" transform="rotate(144 10 13)" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14"/><ellipse cx="-10" cy="13" rx="7" ry="13" transform="rotate(-144 -10 13)" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14"/><ellipse cx="-15" cy="-5" rx="7" ry="13" transform="rotate(-72 -15 -5)" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14"/><circle cx="0" cy="0" r="5" fill="${secondaryColor || '#9e422f'}" stroke="none"/></g></g>`
      );
    case 'botanical-moth':
      return wrap(
        `<g fill="none" stroke="${color || '#213328'}" stroke-linecap="round" stroke-linejoin="round"><path d="M 70 36 L 70 108" stroke-width="3.2"/><path d="M 66 42 C 58 26, 48 22, 42 24 M 74 42 C 82 26, 92 22, 98 24" stroke-width="1.6"/><path d="M 68 54 C 42 30, 14 40, 18 68 C 22 86, 46 84, 68 74" fill="${color || '#213328'}" fill-opacity="0.12" stroke-width="2.1"/><path d="M 72 54 C 98 30, 126 40, 122 68 C 118 86, 94 84, 72 74" fill="${color || '#213328'}" fill-opacity="0.12" stroke-width="2.1"/><path d="M 68 78 C 46 82, 30 98, 42 114 C 52 122, 64 108, 68 96" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14" stroke-width="1.9"/><path d="M 72 78 C 94 82, 110 98, 98 114 C 88 122, 76 108, 72 96" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.14" stroke-width="1.9"/><circle cx="38" cy="62" r="5.5" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.65" stroke-width="1.2"/><circle cx="102" cy="62" r="5.5" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.65" stroke-width="1.2"/></g>`
      );
    case 'botanical-wax-seal':
      return wrap(
        `<g><path d="M 70 14 C 82 12, 96 18, 106 28 C 118 38, 126 52, 124 68 C 128 84, 120 100, 108 110 C 96 122, 82 128, 66 125 C 50 128, 34 120, 24 106 C 14 94, 12 78, 16 62 C 14 46, 24 30, 38 22 C 50 14, 60 15, 70 14 Z" fill="${color || '#9e422f'}" fill-opacity="0.92"/><circle cx="70" cy="70" r="39" fill="none" stroke="${secondaryColor || '#f2ecdd'}" stroke-width="1.6" stroke-opacity="0.72"/><circle cx="70" cy="70" r="32" fill="none" stroke="${secondaryColor || '#f2ecdd'}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.58"/><path d="M 70 90 V 48 M 70 76 C 58 72, 54 64, 60 60 M 70 74 C 82 70, 86 62, 80 58 M 70 62 C 62 58, 60 52, 66 49 M 70 62 C 78 58, 80 52, 74 49" fill="none" stroke="${secondaryColor || '#f2ecdd'}" stroke-width="2.1" stroke-linecap="round"/></g>`
      );
    case 'riso-registration-bar':
      return wrap(
        `<g><rect x="8" y="48" width="20" height="44" fill="${color || '#1d3f7a'}" fill-opacity="0.92"/><rect x="32" y="48" width="20" height="44" fill="${color || '#1d3f7a'}" fill-opacity="0.55"/><rect x="56" y="48" width="20" height="44" fill="${secondaryColor || '#b52a19'}" fill-opacity="0.9"/><rect x="80" y="48" width="20" height="44" fill="#e8a838" fill-opacity="0.92"/><g fill="none" stroke="${color || '#1d3f7a'}" stroke-width="2"><circle cx="118" cy="70" r="12"/><line x1="102" y1="70" x2="134" y2="70"/><line x1="118" y1="54" x2="118" y2="86"/></g></g>`
      );
    case 'riso-wave-ribbon':
      return wrap(
        `<g fill="none" stroke-linecap="round"><path d="M 8 76 Q 36 42, 68 72 T 132 68" stroke="${secondaryColor || '#b52a19'}" stroke-width="6.5" opacity="0.82"/><path d="M 10 66 Q 38 32, 70 62 T 134 58" stroke="${color || '#1d3f7a'}" stroke-width="5.5" opacity="0.9"/><path d="M 10 86 Q 38 52, 70 82 T 134 78" stroke="#e8a838" stroke-width="2.4" stroke-dasharray="3 7"/></g>`
      );
    case 'riso-burst-seal':
      return wrap(
        `<g><polygon points="70,12 80,32 102,20 98,44 124,44 108,64 128,78 104,86 114,110 88,104 84,128 66,112 48,128 46,104 20,108 32,86 10,74 30,62 16,40 42,44 40,20 60,32" fill="${secondaryColor || '#1d3f7a'}" fill-opacity="0.28" transform="translate(5,5)"/><polygon points="70,12 80,32 102,20 98,44 124,44 108,64 128,78 104,86 114,110 88,104 84,128 66,112 48,128 46,104 20,108 32,86 10,74 30,62 16,40 42,44 40,20 60,32" fill="${color || '#b52a19'}"/><text x="70" y="67" text-anchor="middle" font-size="14" font-weight="800" letter-spacing="1.8" fill="#f6f0e4" font-family="monospace">PRESS</text><text x="70" y="84" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="2" fill="#f6f0e4" font-family="monospace">ED.26</text></g>`
      );
    case 'swiss-dimension-line':
      return wrap(
        `<g fill="none" stroke="${color || '#18191c'}" stroke-width="2"><line x1="10" y1="54" x2="10" y2="86" stroke-width="2.4"/><line x1="130" y1="54" x2="130" y2="86" stroke-width="2.4"/><line x1="10" y1="70" x2="130" y2="70" stroke-width="1.8"/><polyline points="22,62 12,70 22,78" stroke="${secondaryColor || '#b82218'}" stroke-width="2.4"/><polyline points="118,62 128,70 118,78" stroke="${secondaryColor || '#b82218'}" stroke-width="2.4"/><text x="70" y="56" text-anchor="middle" font-size="12" font-weight="700" letter-spacing="2" fill="${color || '#18191c'}" font-family="monospace" stroke="none">1080 MM</text></g>`
      );
    case 'swiss-grid-matrix': {
      const cells = Array.from({ length: 16 }, (_, idx) => {
        const cx = 25 + (idx % 4) * 30;
        const cy = 25 + Math.floor(idx / 4) * 30;
        return idx === 5 || idx === 10
          ? `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="${secondaryColor || '#b82218'}"/>`
          : `<circle cx="${cx}" cy="${cy}" r="3.6" fill="${color || '#18191c'}" opacity="0.82"/>`;
      }).join('');
      return wrap(`<g>${cells}</g>`);
    }
    case 'swiss-angle-arc':
      return wrap(
        `<g fill="none" stroke="${color || '#18191c'}" stroke-width="2.2" stroke-linecap="square"><path d="M 24 116 L 24 24"/><path d="M 24 116 L 116 116"/><path d="M 24 44 A 72 72 0 0 1 96 116" stroke="${secondaryColor || '#b82218'}" stroke-width="2.4"/><path d="M 24 68 A 48 48 0 0 1 72 116" stroke-width="1.2" stroke-dasharray="4 4"/><line x1="24" y1="116" x2="86" y2="54" stroke-width="1.6"/><text x="86" y="46" font-size="13" font-weight="700" fill="${secondaryColor || '#b82218'}" font-family="monospace" stroke="none">45°</text></g>`
      );
    case 'herbarium-vellum-scrap':
      return wrap(
        `<g><path d="M 10 18 L 128 14 L 132 42 L 126 68 L 134 98 L 124 126 L 14 128 L 8 92 L 14 54 Z" fill="${secondaryColor || '#f4ede0'}" fill-opacity="0.52" stroke="${color || '#213328'}" stroke-opacity="0.34" stroke-width="1.2"/><rect x="20" y="28" width="96" height="86" fill="none" stroke="${color || '#213328'}" stroke-opacity="0.28" stroke-width="0.9" stroke-dasharray="4 3"/><line x1="20" y1="56" x2="116" y2="56" stroke="${color || '#213328'}" stroke-opacity="0.16" stroke-width="0.8"/><line x1="20" y1="84" x2="116" y2="84" stroke="${color || '#213328'}" stroke-opacity="0.16" stroke-width="0.8"/><rect x="44" y="6" width="52" height="16" rx="1" fill="#e5d9c3" fill-opacity="0.78" transform="rotate(-3 70 14)"/></g>`
      );
    case 'herbarium-expedition-stamp':
      return wrap(
        `<g fill="none" stroke="${color || '#9e422f'}"><circle cx="70" cy="70" r="56" stroke-width="2.4" stroke-opacity="0.86"/><circle cx="70" cy="70" r="47" stroke-width="1.2" stroke-dasharray="3 3" stroke-opacity="0.72"/><rect x="16" y="54" width="108" height="32" fill="${secondaryColor || '#f5eee0'}" fill-opacity="0.88" stroke="${color || '#9e422f'}" stroke-width="1.6"/><text x="70" y="68" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing="2.2" fill="${color || '#9e422f'}" font-family="monospace" stroke="none">FIELD LOG</text><text x="70" y="81" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="2" fill="${color || '#9e422f'}" font-family="monospace" stroke="none">ELEV · 2026</text><text x="70" y="38" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="2.6" fill="${color || '#9e422f'}" font-family="monospace" stroke="none">ARCHIVE</text><text x="70" y="109" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="2.4" fill="${color || '#9e422f'}" font-family="monospace" stroke="none">VERIFIED</text></g>`
      );
    case 'herbarium-topo-badge':
      return wrap(
        `<g><path d="M 14 16 L 126 12 L 130 124 L 12 128 Z" fill="${secondaryColor || '#efe5cf'}" fill-opacity="0.92" stroke="${color || '#213328'}" stroke-width="1.6"/><g fill="none" stroke="${color || '#213328'}" stroke-linecap="round"><path d="M 24 72 C 30 34, 72 22, 104 38 C 122 48, 122 86, 100 106 C 74 124, 28 112, 24 72 Z" stroke-width="1.2" opacity="0.55"/><path d="M 38 72 C 42 46, 72 38, 94 50 C 108 58, 108 82, 92 94 C 72 108, 40 98, 38 72 Z" stroke-width="1.4" opacity="0.78"/><path d="M 52 72 C 56 58, 72 52, 84 60 C 92 66, 92 78, 82 84 C 70 92, 54 84, 52 72 Z" stroke-width="1.5"/><path d="M 22 114 Q 48 94, 70 72" stroke="#9e422f" stroke-width="2.2" stroke-dasharray="4 4"/></g><polygon points="70,63 77,76 63,76" fill="#9e422f"/><text x="22" y="29" font-size="8.5" font-weight="700" letter-spacing="1.6" fill="${color || '#213328'}" font-family="monospace">TOPO · 1235M</text></g>`
      );
    case 'herbarium-dried-sprig':
      return wrap(
        `<g><ellipse cx="72" cy="70" rx="44" ry="52" transform="rotate(-18 72 70)" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.16"/><ellipse cx="64" cy="84" rx="28" ry="34" transform="rotate(24 64 84)" fill="${color || '#213328'}" fill-opacity="0.13"/><g fill="none" stroke="${color || '#213328'}" stroke-linecap="round" stroke-linejoin="round"><path d="M 30 128 C 48 96, 68 62, 108 18" stroke-width="2.6"/><path d="M 50 98 C 30 88, 22 72, 34 62 C 46 70, 52 84, 50 98 Z" fill="${color || '#213328'}" fill-opacity="0.22" stroke-width="1.8"/><path d="M 64 78 C 86 78, 102 68, 100 54 C 84 56, 72 66, 64 78 Z" fill="${color || '#213328'}" fill-opacity="0.22" stroke-width="1.8"/><path d="M 76 58 C 58 46, 54 30, 66 22 C 76 32, 80 46, 76 58 Z" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.28" stroke-width="1.8"/><path d="M 90 40 C 106 38, 118 28, 114 18 C 102 22, 94 30, 90 40 Z" fill="${secondaryColor || '#9e422f'}" fill-opacity="0.28" stroke-width="1.7"/><circle cx="46" cy="54" r="4.2" fill="#9e422f" stroke="none"/><circle cx="96" cy="84" r="3.8" fill="#9e422f" stroke="none"/><circle cx="88" cy="92" r="2.8" fill="#9e422f" stroke="none"/></g></g>`
      );
    case 'herbarium-kraft-swatch':
      return wrap(
        `<g><path d="M 10 26 L 122 20 L 128 112 L 16 118 L 12 76 Z" fill="#cfb691" fill-opacity="0.92" stroke="#8a6c46" stroke-width="1.3"/><path d="M 24 38 L 118 42 L 114 98 L 20 94 Z" fill="${secondaryColor || '#f2ead8'}" fill-opacity="0.88" stroke="${color || '#213328'}" stroke-opacity="0.32" stroke-width="1"/><line x1="30" y1="58" x2="104" y2="60" stroke="${color || '#213328'}" stroke-opacity="0.24" stroke-width="1.2"/><line x1="30" y1="74" x2="94" y2="76" stroke="${color || '#213328'}" stroke-opacity="0.24" stroke-width="1.2"/><circle cx="70" cy="34" r="7.5" fill="#c79e54" stroke="#755622" stroke-width="1.6"/><circle cx="68" cy="32" r="2.2" fill="#f7e7ba"/></g>`
      );
    case 'herbarium-trail-tag':
      return wrap(
        `<g><path d="M 38 14 C 54 4, 82 6, 86 24" fill="none" stroke="#9e8462" stroke-width="2.2" stroke-linecap="round"/><path d="M 46 22 L 94 22 L 114 44 L 114 128 L 26 128 L 26 44 Z" fill="${secondaryColor || '#f3ead7'}" stroke="${color || '#213328'}" stroke-width="1.8"/><circle cx="70" cy="38" r="7" fill="#c59c52" stroke="#6f521f" stroke-width="1.6"/><circle cx="70" cy="38" r="3" fill="${color || '#213328'}" fill-opacity="0.35"/><line x1="38" y1="58" x2="102" y2="58" stroke="${color || '#213328'}" stroke-opacity="0.36" stroke-width="1.1"/><text x="70" y="78" text-anchor="middle" font-size="10.5" font-weight="700" letter-spacing="2" fill="${color || '#213328'}" font-family="monospace">SPECIMEN</text><text x="70" y="96" text-anchor="middle" font-size="13" font-weight="800" letter-spacing="1.6" fill="#9e422f" font-family="monospace">NO. 026</text><line x1="38" y1="108" x2="102" y2="108" stroke="${color || '#213328'}" stroke-opacity="0.36" stroke-width="1.1" stroke-dasharray="3 3"/></g>`
      );
    case 'herbarium-ink-arrow':
      return wrap(
        `<g fill="none" stroke="${color || '#213328'}" stroke-linecap="round" stroke-linejoin="round"><path d="M 16 108 C 26 52, 68 32, 118 46" stroke-width="3.6"/><path d="M 98 30 L 122 47 L 98 62" stroke-width="3.6"/><path d="M 38 30 L 41 38 L 49 41 L 41 44 L 38 52 L 35 44 L 27 41 L 35 38 Z" fill="${secondaryColor || '#9e422f'}" stroke="none"/><circle cx="56" cy="24" r="2.6" fill="${secondaryColor || '#9e422f'}" stroke="none"/></g>`
      );
    case 'herbarium-pinned-note':
      return wrap(
        `<g><path d="M 10 38 L 130 34 L 128 106 L 12 108 Z" fill="${secondaryColor || '#f6efe0'}" stroke="${color || '#213328'}" stroke-opacity="0.45" stroke-width="1.4"/><line x1="20" y1="58" x2="118" y2="58" stroke="${color || '#213328'}" stroke-opacity="0.22" stroke-width="1"/><text x="20" y="52" font-size="9" font-weight="700" letter-spacing="1.8" fill="#9e422f" font-family="monospace">TRAIL LOG</text><text x="20" y="76" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${color || '#213328'}" font-family="monospace">07°S · 112°E</text><text x="20" y="94" font-size="9" letter-spacing="1.4" fill="${color || '#213328'}" fill-opacity="0.72" font-family="monospace">SAVED IN FIELD</text><circle cx="70" cy="34" r="8" fill="#9e422f" stroke="#5d2318" stroke-width="1.4"/><circle cx="67.5" cy="31.5" r="2.4" fill="#f5d5c8" fill-opacity="0.75"/></g>`
      );
    default:
      return wrap(`<circle cx="70" cy="70" r="36" fill="${color}"/>`);
  }
}

function drawFreehandDrawing(ctx: CanvasRenderingContext2D, el: DrawingElement) {
  const { points, brushStyle, color, strokeWidth, width, height, origWidth, origHeight } = el;
  if (points.length < 2) return;
  const sx = width / Math.max(1, origWidth ?? width);
  const sy = height / Math.max(1, origHeight ?? height);
  const traceSmooth = () => {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i].x + points[i + 1].x) / 2;
      const my = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  ctx.save();
  if (sx !== 1 || sy !== 1) {
    ctx.scale(sx, sy);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (brushStyle === 'dashed') {
    ctx.setLineDash([strokeWidth * 2.1, strokeWidth * 1.6]);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = strokeWidth + 2;
  ctx.translate(0, 2);
  traceSmooth();
  ctx.stroke();
  ctx.translate(0, -2);

  ctx.strokeStyle = color;
  ctx.lineWidth = brushStyle === 'gel-pen' ? Math.max(2, strokeWidth * 0.55) : strokeWidth;
  traceSmooth();
  ctx.stroke();

  if (brushStyle === 'chalk') {
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([2, Math.max(5, strokeWidth * 0.8)]);
    ctx.lineWidth = Math.max(2, strokeWidth * 0.48);
    ctx.translate(2, -1.5);
    traceSmooth();
    ctx.stroke();
  }
  ctx.restore();
}

async function drawStickerElement(ctx: CanvasRenderingContext2D, el: StickerElement) {
  const { variant, width: w, height: h, color, secondaryColor = '#f5f2eb', seed = 101 } = el;
  if (variant === 'washi-tape') {
    drawMiniTape(ctx, w / 2, h / 2, w, h, 0, color);
    return;
  }
  if (variant === 'date-stamp') {
    ctx.save();
    ctx.font = `700 ${Math.max(22, Math.round(h * 0.56))}px "Space Mono", monospace`;
    ctx.fillStyle = color || '#ff7b29';
    ctx.shadowColor = 'rgba(255, 115, 29, 0.72)';
    ctx.shadowBlur = 10;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("'26 12 16", w / 2, h / 2);
    ctx.restore();
    return;
  }
  if (variant === 'barcode-tag') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#f8f6f1';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#3f3f46';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText('ARCHIVE', 10, 16);
    ctx.textAlign = 'right';
    ctx.fillText('#2026', w - 10, 16);
    const rand = mulberry32(seed);
    let bx = 12;
    ctx.fillStyle = color || '#18181b';
    while (bx < w - 12) {
      const bw = rand() > 0.45 ? 4 : 2;
      ctx.fillRect(bx, 24, bw, h - 34);
      bx += bw + 2.5;
    }
    ctx.restore();
    return;
  }
  if (variant === 'grid-patch') {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (variant === 'checker-strip') {
    const cell = Math.max(16, Math.round(w / 2));
    const rows = Math.ceil(h / cell);
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? color : secondaryColor;
      ctx.fillRect(0, r * cell, w / 2, cell);
      ctx.fillStyle = r % 2 === 0 ? secondaryColor : color;
      ctx.fillRect(w / 2, r * cell, w / 2, cell);
    }
    return;
  }

  const svgStr = buildStickerSvgString(el);
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
  try {
    const img = await loadImage(dataUrl);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.26)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  } catch {
    // fallback silently
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

/**
 * Renders one slide (0..slideCount-1) at full 1080 × slideHeight (or scaled for preview)
 * with mathematically zero seam mismatch across adjacent slides!
 */
export async function renderSlideToCanvas(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>,
  slideIndex: number,
  options?: { scale?: number; preloadedImages?: Map<string, HTMLImageElement> }
): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const scale = options?.scale ?? 1;
  const slideH = getSlideHeight(project.aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(SLIDE_WIDTH * scale);
  canvas.height = Math.round(slideH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const imgCache = options?.preloadedImages ?? (await preloadSceneImages(project, mediaMap));
  const activeOrnamentLevel = project.ornamentLevel ?? 'rich';
  const sorted = project.elements
    .filter((el) => isElementVisibleAtOrnamentLevel(el, activeOrnamentLevel))
    .sort((a, b) => a.zIndex - b.zIndex);

  const backdropElements = sorted.filter((el) => el.kind === 'background');
  const foregroundElements = sorted.filter((el) => el.kind !== 'background');

  const drawBatch = async (batch: SceneElement[]) => {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-slideIndex * SLIDE_WIDTH, 0);
    for (const el of batch) {
      if (!elementIntersectsSlide(el.x, el.y, el.width, el.height, el.rotation, slideIndex)) {
        continue;
      }
      ctx.save();
      ctx.globalAlpha = el.opacity;
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      ctx.translate(cx, cy);
      if (el.rotation !== 0) {
        ctx.rotate((el.rotation * Math.PI) / 180);
      }
      if (el.flipX || el.flipY) {
        ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
      }
      ctx.translate(-el.width / 2, -el.height / 2);

      await drawElement(ctx, el, imgCache, project.globalFilter, mediaMap);
      ctx.restore();
    }
    ctx.restore();
  };

  // 1. Base color + seamless background chapters
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = project.canvasBgColor;
  ctx.fillRect(0, 0, SLIDE_WIDTH, slideH);
  ctx.restore();
  await drawBatch(backdropElements);

  // 2. Apply paper grain & crumpled texture ONTO THE PAPER BACKDROP ONLY (so foreground photos stay 100% crisp & noise-free!)
  const grainImg = imgCache.get('__grain__');
  if (project.paperGrainOpacity > 0 && grainImg) {
    ctx.save();
    ctx.globalAlpha = project.paperGrainOpacity;
    ctx.globalCompositeOperation = 'overlay';
    const pat = ctx.createPattern(grainImg, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }

  const crumpledImg = imgCache.get('__crumpled__');
  if ((project.crumpledPaperOpacity ?? 0) > 0 && crumpledImg) {
    ctx.save();
    ctx.globalAlpha = project.crumpledPaperOpacity;
    ctx.globalCompositeOperation = 'soft-light';
    const pat = ctx.createPattern(crumpledImg, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }

  // 3. Render foreground photos, frames, typography, widgets & ephemera razor-sharp on top of textured paper!
  await drawBatch(foregroundElements);

  return canvas;
}

async function drawElement(
  ctx: CanvasRenderingContext2D,
  el: SceneElement,
  imgCache: Map<string, HTMLImageElement>,
  globalFilter: FilmFilter,
  mediaMap: Record<string, MediaAsset>
) {
  switch (el.kind) {
    case 'background':
      drawBackgroundElement(ctx, el, imgCache, globalFilter);
      break;
    case 'photoFrame':
      drawPhotoFrameElement(ctx, el, imgCache, globalFilter, mediaMap);
      break;
    case 'cutout':
      drawCutoutElement(ctx, el, imgCache, globalFilter);
      break;
    case 'widget':
      drawWidgetElement(ctx, el);
      break;
    case 'text':
      drawTextElement(ctx, el);
      break;
    case 'sticker':
      await drawStickerElement(ctx, el);
      break;
    case 'drawing':
      drawFreehandDrawing(ctx, el);
      break;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Gagal mengonversi slide ke gambar'));
      },
      mime,
      quality
    );
  });
}

export async function exportSlidesAsZip(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>,
  format: 'png' | 'jpeg',
  onProgress?: (currentSlide: number, totalSlides: number) => void,
  exportScale = 2
): Promise<Blob> {
  const zip = new JSZip();
  const imgCache = await preloadSceneImages(project, mediaMap);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  const safeScale = exportScale >= 1.5 ? 2 : 1;
  const folder = zip.folder(project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'scrapbook-carousel');

  for (let i = 0; i < project.slideCount; i++) {
    onProgress?.(i + 1, project.slideCount);
    const canvas = await renderSlideToCanvas(project, mediaMap, i, {
      scale: safeScale,
      preloadedImages: imgCache,
    });
    const blob = await canvasToBlob(canvas, mime, 0.96);
    const filename = `slide-${String(i + 1).padStart(2, '0')}.${ext}`;
    (folder ?? zip).file(filename, blob);
    // Yield briefly so UI progress bar stays responsive across 20 HD slides
    await new Promise((r) => window.setTimeout(r, 12));
  }

  return zip.generateAsync({ type: 'blob' });
}

/** Exports 1 unified panorama strip safely scaled inside 5800px max width (never exceeds browser GPU limits!) */
export async function exportPanoramaStrip(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>,
  onProgress?: (currentSlide: number, totalSlides: number) => void
): Promise<Blob> {
  const imgCache = await preloadSceneImages(project, mediaMap);
  const maxTotalW = 5800;
  const rawTotalW = project.slideCount * SLIDE_WIDTH;
  const scale = Math.min(0.65, maxTotalW / rawTotalW);
  const slideW = Math.round(SLIDE_WIDTH * scale);
  const slideH = Math.round(getSlideHeight(project.aspectRatio) * scale);

  const pano = document.createElement('canvas');
  pano.width = slideW * project.slideCount;
  pano.height = slideH;
  const pctx = pano.getContext('2d');
  if (!pctx) throw new Error('Panorama canvas tidak tersedia');

  for (let i = 0; i < project.slideCount; i++) {
    onProgress?.(i + 1, project.slideCount);
    const slideCanvas = await renderSlideToCanvas(project, mediaMap, i, {
      scale,
      preloadedImages: imgCache,
    });
    pctx.drawImage(slideCanvas, i * slideW, 0, slideW, slideH);
    await new Promise((r) => window.setTimeout(r, 8));
  }

  return canvasToBlob(pano, 'image/png', 0.94);
}
