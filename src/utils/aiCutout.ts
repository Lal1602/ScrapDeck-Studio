import { MediaAsset } from '../types/scene';
import { analyzeImageFromUrl } from './colorAnalysis';

/**
 * Lazy-loads @imgly/background-removal ONLY when the user triggers AI Cutout,
 * keeping initial studio load super lightweight and 100% free (no API key).
 */
export async function runAiBackgroundRemoval(
  sourceAsset: MediaAsset,
  onProgress?: (percent: number, stageLabel: string) => void
): Promise<{ asset: MediaAsset; blob: Blob }> {
  onProgress?.(8, 'Menginisialisasi engine AI lokal...');

  const mod = await import('@imgly/background-removal');
  const removeBackground = mod.removeBackground ?? mod.default;

  onProgress?.(16, 'Menyiapkan gambar...');
  const response = await fetch(sourceAsset.url);
  const inputBlob = await response.blob();

  const resultBlob = await removeBackground(inputBlob, {
    output: {
      format: 'image/png',
      quality: 0.92,
    },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress) return;
      const ratio = total > 0 ? Math.min(1, current / total) : 0.5;
      if (key.includes('fetch')) {
        onProgress(18 + ratio * 52, 'Mengunduh model AI (sekali saja, di-cache)...');
      } else {
        onProgress(70 + ratio * 25, 'Memotong subjek dari background...');
      }
    },
  });

  onProgress?.(97, 'Menyelesaikan stiker transparan...');
  const url = URL.createObjectURL(resultBlob);
  const { width, height, color } = await analyzeImageFromUrl(url);

  const asset: MediaAsset = {
    id: `cutout-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: `${sourceAsset.name.replace(/\.[^.]+$/, '')}-cutout.png`,
    url,
    width,
    height,
    aspectRatio: width / Math.max(1, height),
    lastModified: Date.now(),
    dominantHue: color.hue,
    dominantSat: color.sat,
    dominantLight: color.light,
    dominantHex: color.hex,
    isDemo: false,
    isCutout: true,
    sourceMediaId: sourceAsset.id,
  };

  onProgress?.(100, 'Selesai!');
  return { asset, blob: resultBlob };
}
