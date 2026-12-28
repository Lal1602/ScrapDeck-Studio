import { normalizeExifOrientationIfNeeded } from './orientation';

const SUPPORTED_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'jfif',
  'png',
  'webp',
  'avif',
  'gif',
  'bmp',
  'svg',
  'ico',
  'heic',
  'heif',
  'hif',
  'tif',
  'tiff',
]);

const HEIC_EXTENSIONS = new Set(['heic', 'heif', 'hif']);
const TIFF_EXTENSIONS = new Set(['tif', 'tiff']);

export const UNIVERSAL_IMAGE_ACCEPT =
  'image/*,.heic,.heif,.hif,.tif,.tiff,.avif,.webp,.bmp,.gif,.svg,.jfif,.jpg,.jpeg,.png';

const MAX_IMPORT_DIM = 2800;

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  const ext = getFileExtension(file.name);
  return SUPPORTED_EXTENSIONS.has(ext);
}

/** Fast ISO-BMFF magic byte sniffer for HEIC/HEIF even when OS reports empty MIME type */
async function hasHeicMagicBytes(blob: Blob): Promise<boolean> {
  try {
    const slice = blob.slice(0, 32);
    const buf = await slice.arrayBuffer();
    if (buf.byteLength < 12) return false;
    const bytes = new Uint8Array(buf);
    const box = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (box !== 'ftyp') return false;
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    return (
      brand === 'heic' ||
      brand === 'heix' ||
      brand === 'hevc' ||
      brand === 'hevx' ||
      brand === 'heim' ||
      brand === 'heis' ||
      brand === 'mif1' ||
      brand === 'msf1'
    );
  } catch {
    return false;
  }
}

async function hasTiffMagicBytes(blob: Blob): Promise<boolean> {
  try {
    const buf = await blob.slice(0, 4).arrayBuffer();
    if (buf.byteLength < 4) return false;
    const b = new Uint8Array(buf);
    return (
      (b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) ||
      (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a)
    );
  } catch {
    return false;
  }
}

function clampDimensions(w: number, h: number, maxDim = MAX_IMPORT_DIM): { w: number; h: number } {
  if (w <= maxDim && h <= maxDim) return { w, h };
  const scale = maxDim / Math.max(w, h);
  return {
    w: Math.max(1, Math.round(w * scale)),
    h: Math.max(1, Math.round(h * scale)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengonversi gambar ke blob'))),
      mime,
      quality
    );
  });
}

async function resizeBlobIfOversized(blob: Blob, preserveAlpha: boolean): Promise<Blob> {
  if (typeof document === 'undefined') return blob;
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Decode gambar gagal'));
      i.src = url;
    });
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    if (nw <= MAX_IMPORT_DIM && nh <= MAX_IMPORT_DIM) return blob;
    const { w, h } = clampDimensions(nw, nh, MAX_IMPORT_DIM);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return await canvasToBlob(canvas, preserveAlpha ? 'image/png' : 'image/jpeg', 0.95);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeHeicToJpeg(file: File): Promise<Blob> {
  const mod = await import('heic-to');
  try {
    // Fast path: decode directly to ImageBitmap -> scale to <=2400px -> JPEG 92%
    const bitmap = await mod.heicTo({ blob: file, type: 'bitmap' });
    try {
      const { w, h } = clampDimensions(bitmap.width, bitmap.height, MAX_IMPORT_DIM);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D tidak tersedia');
      ctx.drawImage(bitmap, 0, 0, w, h);
      return await canvasToBlob(canvas, 'image/jpeg', 0.92);
    } finally {
      bitmap.close?.();
    }
  } catch {
    // Secondary fallback: ask heic-to for direct JPEG blob then resize if oversized
    const jpegBlob = await mod.heicTo({ blob: file, type: 'image/jpeg', quality: 0.92 });
    return await resizeBlobIfOversized(jpegBlob, false);
  }
}

async function decodeTiffToJpeg(file: File): Promise<Blob> {
  const utifMod = (await import('utif2')) as unknown as {
    default?: {
      decode: (buf: ArrayBuffer) => Array<{ width: number; height: number }>;
      decodeImage: (buf: ArrayBuffer, ifd: { width: number; height: number }) => void;
      toRGBA8: (ifd: { width: number; height: number }) => Uint8Array;
    };
    decode?: (buf: ArrayBuffer) => Array<{ width: number; height: number }>;
    decodeImage?: (buf: ArrayBuffer, ifd: { width: number; height: number }) => void;
    toRGBA8?: (ifd: { width: number; height: number }) => Uint8Array;
  };
  const UTIF = utifMod.default ?? utifMod;
  const buf = await file.arrayBuffer();
  const ifds = UTIF.decode!(buf);
  if (!ifds || ifds.length === 0) throw new Error('File TIFF kosong');
  const first = ifds[0];
  UTIF.decodeImage!(buf, first);
  const rgba = UTIF.toRGBA8!(first);
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = first.width;
  srcCanvas.height = first.height;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) throw new Error('Canvas 2D tidak tersedia');
  const imgData = new ImageData(new Uint8ClampedArray(rgba), first.width, first.height);
  sctx.putImageData(imgData, 0, 0);

  const { w, h } = clampDimensions(first.width, first.height, MAX_IMPORT_DIM);
  if (w === first.width && h === first.height) {
    return await canvasToBlob(srcCanvas, 'image/jpeg', 0.92);
  }
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  if (!octx) return await canvasToBlob(srcCanvas, 'image/jpeg', 0.92);
  octx.drawImage(srcCanvas, 0, 0, w, h);
  return await canvasToBlob(out, 'image/jpeg', 0.92);
}

export interface DecodedImportResult {
  blob: Blob;
  wasExifFixed: boolean;
  wasConvertedFormat: boolean;
  sourceFormat: string;
}

/**
 * Decodes ANY image file (HEIC, HEIF, TIFF, AVIF, WebP, PNG, JPG, BMP, GIF, SVG, ICO)
 * into a browser-ready, EXIF-upright, RAM-friendly Blob (<=2400px, JPEG 92% for opaque photos).
 */
export async function decodeUniversalImageFile(file: File): Promise<DecodedImportResult> {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  // 1. HEIC / HEIF (iPhone / macOS / Samsung)
  const looksHeic =
    HEIC_EXTENSIONS.has(ext) ||
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    mime === 'image/heic-sequence' ||
    (await hasHeicMagicBytes(file));
  if (looksHeic) {
    const jpegBlob = await decodeHeicToJpeg(file);
    return {
      blob: jpegBlob,
      wasExifFixed: false,
      wasConvertedFormat: true,
      sourceFormat: 'HEIC',
    };
  }

  // 2. TIFF / TIF
  const looksTiff =
    TIFF_EXTENSIONS.has(ext) ||
    mime === 'image/tiff' ||
    mime === 'image/x-tiff' ||
    (await hasTiffMagicBytes(file));
  if (looksTiff) {
    const jpegBlob = await decodeTiffToJpeg(file);
    return {
      blob: jpegBlob,
      wasExifFixed: false,
      wasConvertedFormat: true,
      sourceFormat: 'TIFF',
    };
  }

  // 3. Standard browser-decodable formats (JPG, PNG, WebP, AVIF, GIF, BMP, SVG, ICO)
  const preserveAlpha = ext === 'png' || ext === 'webp' || ext === 'svg' || ext === 'gif' || mime.includes('png') || mime.includes('svg');
  const { blob: uprightBlob, wasExifFixed } = await normalizeExifOrientationIfNeeded(file);
  const finalBlob = ext === 'svg' ? uprightBlob : await resizeBlobIfOversized(uprightBlob, preserveAlpha);
  return {
    blob: finalBlob,
    wasExifFixed,
    wasConvertedFormat: false,
    sourceFormat: (ext || mime.replace('image/', '') || 'IMG').toUpperCase(),
  };
}

/**
 * Extracts all image files from a drag-and-drop DataTransfer, including recursively walking dropped folders!
 *
 * CRITICAL: Per HTML5 Drag-and-Drop spec, Chromium/Edge clears `DataTransfer.items` the instant
 * the synchronous `drop` event handler yields (`await`). We MUST capture all `dt.files` and
 * `webkitGetAsEntry()` handles synchronously BEFORE any `await`!
 */
export async function extractFilesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  // 1. Synchronous capture BEFORE any `await`
  const fallbackFiles = Array.from(dt.files || []);
  const items = dt.items;
  if (!items || items.length === 0) {
    return fallbackFiles;
  }

  const capturedEntries: FileSystemEntry[] = [];
  const capturedDirectFiles: File[] = [];
  let hasDirectory = false;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind !== 'file') continue;
    const webkitEntry = (
      it as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }
    ).webkitGetAsEntry?.();
    if (webkitEntry) {
      if (webkitEntry.isDirectory) hasDirectory = true;
      capturedEntries.push(webkitEntry);
    } else {
      const f = it.getAsFile();
      if (f) capturedDirectFiles.push(f);
    }
  }

  // Fast path: user selected multiple files (e.g. Ctrl+A -> drag 126 files) without folders
  if (!hasDirectory) {
    if (fallbackFiles.length >= capturedEntries.length + capturedDirectFiles.length) {
      return fallbackFiles;
    }
    if (capturedDirectFiles.length > 0 && capturedEntries.length === 0) {
      return capturedDirectFiles;
    }
  }

  // 2. Async directory/file traversal on already-captured handles
  const results: File[] = [...capturedDirectFiles];
  const walkEntry = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File | null>((resolve) => {
        (entry as FileSystemFileEntry).file(
          (f) => resolve(f),
          () => resolve(null)
        );
      });
      if (file) results.push(file);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const readAll = async (): Promise<FileSystemEntry[]> => {
        const all: FileSystemEntry[] = [];
        while (true) {
          const batch = await new Promise<FileSystemEntry[]>((resolve) => {
            reader.readEntries(
              (entries) => resolve(entries),
              () => resolve([])
            );
          });
          if (batch.length === 0) break;
          all.push(...batch);
        }
        return all;
      };
      const children = await readAll();
      for (const child of children) {
        await walkEntry(child);
      }
    }
  };

  for (const entry of capturedEntries) {
    await walkEntry(entry);
  }

  return results.length > 0 ? results : fallbackFiles;
}
