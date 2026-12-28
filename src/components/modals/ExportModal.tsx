import React, { useState } from 'react';
import { CheckCircle2, Download, FileArchive, Image as ImageIcon, Loader2, Sparkles, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { exportPanoramaStrip, exportSlidesAsZip, renderSlideToCanvas } from '../../engine/exportCanvas';
import { getSlideHeight } from '../../utils/geometry';

export const ExportModal: React.FC = () => {
  const open = useStudioStore((s) => s.showExportModal);
  const setOpen = useStudioStore((s) => s.setShowExportModal);
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const activeSlideIndex = useStudioStore((s) => s.activeSlideIndex);
  const setGlobalFilter = useStudioStore((s) => s.setGlobalFilter);
  const setPaperGrainOpacity = useStudioStore((s) => s.setPaperGrainOpacity);
  const notify = useStudioStore((s) => s.notify);

  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [exportScale, setExportScale] = useState<1 | 2>(2);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  if (!open) return null;

  const slideH = getSlideHeight(project.aspectRatio);
  const outW = 1080 * exportScale;
  const outH = slideH * exportScale;
  const hasHazyPreset = project.globalFilter === 'vintage' || project.globalFilter === 'dreamy' || project.paperGrainOpacity > 0.1;
  const safeBaseName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'scrapbook-carousel';

  const handleCrispPhotosFix = () => {
    if (project.globalFilter === 'vintage' || project.globalFilter === 'dreamy') {
      setGlobalFilter('fuji');
    }
    if (project.paperGrainOpacity > 0.08) {
      setPaperGrainOpacity(0.06);
    }
    notify('Filter & grain dijernihkan (Fuji Superia + Grain 6%) — foto jauh lebih tajam & cerah!', 'success');
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportZip = async () => {
    if (busy) return;
    setBusy(true);
    setDoneMessage(null);
    setProgressPct(2);
    setProgressText('Mempersiapkan font & foto HD...');
    try {
      const zipBlob = await exportSlidesAsZip(
        project,
        mediaMap,
        format,
        (cur, total) => {
          setProgressPct(Math.round((cur / total) * 95));
          setProgressText(`Merender Slide ${cur} / ${total} (${outW} × ${outH} px)...`);
        },
        exportScale
      );
      setProgressPct(100);
      setProgressText('Membungkus ZIP...');
      triggerDownload(zipBlob, `${safeBaseName}-${project.slideCount}slides-${exportScale === 2 ? 'uhd' : 'hd'}.zip`);
      setDoneMessage(
        `Berhasil! ${project.slideCount} slide ${exportScale === 2 ? 'Ultra HD 2×' : 'HD 1×'} (${outW}×${outH} ${format.toUpperCase()}) terpotong presisi tanpa celah.`
      );
      notify(`ZIP ${project.slideCount} slide berhasil diunduh!`, 'success');
    } catch (err) {
      notify(`Export gagal: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportPanorama = async () => {
    if (busy) return;
    setBusy(true);
    setDoneMessage(null);
    setProgressPct(5);
    setProgressText('Menyusun strip panorama penuh...');
    try {
      const panoBlob = await exportPanoramaStrip(project, mediaMap, (cur, total) => {
        setProgressPct(Math.round((cur / total) * 96));
        setProgressText(`Menjahit Slide ${cur} / ${total} ke Panorama...`);
      });
      setProgressPct(100);
      triggerDownload(panoBlob, `${safeBaseName}-panorama.png`);
      setDoneMessage('Gambar panorama penuh berhasil diunduh!');
      notify('Panorama preview berhasil diunduh!', 'success');
    } catch (err) {
      notify(`Export panorama gagal: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCurrentSlide = async () => {
    if (busy) return;
    setBusy(true);
    setDoneMessage(null);
    setProgressPct(30);
    setProgressText(`Merender Slide ${activeSlideIndex + 1}...`);
    try {
      const canvas = await renderSlideToCanvas(project, mediaMap, activeSlideIndex, { scale: exportScale });
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), mime, 0.96)
      );
      setProgressPct(100);
      triggerDownload(
        blob,
        `${safeBaseName}-slide-${String(activeSlideIndex + 1).padStart(2, '0')}.${format === 'png' ? 'png' : 'jpg'}`
      );
      setDoneMessage(`Slide ${activeSlideIndex + 1} (${outW}×${outH} px) berhasil diunduh!`);
    } catch (err) {
      notify(`Export slide gagal: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#16181e] border border-zinc-800 rounded-2xl w-full max-w-[460px] overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white">Export Carousel Instagram HD</h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              {project.slideCount} slide × {outW} × {outH} px ({project.aspectRatio}) • Nol celah sambungan
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Smart Photo Clarity Alert if legacy hazy filter or heavy grain is active */}
          {hasHazyPreset && (
            <div className="rounded-xl bg-amber-400/12 border border-amber-400/45 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-amber-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Filter &ldquo;{project.globalFilter === 'vintage' ? 'Vintage Fade' : project.globalFilter}&rdquo; / Grain {Math.round(project.paperGrainOpacity * 100)}% aktif</span>
                </div>
                <p className="text-[10px] text-amber-100/80 mt-0.5 leading-snug">
                  Klik untuk ganti ke Fuji Superia + Grain 6% supaya warna & ketajaman foto sejernih Snapcore.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleCrispPhotosFix}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[10.5px] font-extrabold shrink-0 transition cursor-pointer"
              >
                Jernihkan
              </button>
            </div>
          )}

          {/* Resolution selector (Ultra HD 2x vs Standard 1x) */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-zinc-400 uppercase">Ketajaman & Resolusi Output</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setExportScale(2)}
                className={`p-3 rounded-xl border text-left transition ${
                  exportScale === 2
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="text-xs font-extrabold">Ultra HD 2× (Rekomendasi)</div>
                <div className="text-[10px] opacity-80 mt-0.5">2160 × {slideH * 2} px · 4× lebih tajam</div>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setExportScale(1)}
                className={`p-3 rounded-xl border text-left transition ${
                  exportScale === 1
                    ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="text-xs font-extrabold">Standar IG 1×</div>
                <div className="text-[10px] opacity-80 mt-0.5">1080 × {slideH} px · File lebih ringan</div>
              </button>
            </div>
          </div>

          {/* Format selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-zinc-400 uppercase">Format Gambar</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setFormat('png')}
                className={`p-3 rounded-xl border text-left transition ${
                  format === 'png'
                    ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="text-xs font-extrabold">PNG Lossless</div>
                <div className="text-[10px] opacity-75 mt-0.5">Paling tajam untuk teks & stiker</div>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setFormat('jpeg')}
                className={`p-3 rounded-xl border text-left transition ${
                  format === 'jpeg'
                    ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="text-xs font-extrabold">JPG High (94%)</div>
                <div className="text-[10px] opacity-75 mt-0.5">Ukuran lebih ringan & cepat upload</div>
              </button>
            </div>
          </div>

          {/* Progress Box */}
          {busy && (
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {progressText}
                </span>
                <span className="font-mono">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {doneMessage && !busy && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{doneMessage}</span>
            </div>
          )}

          {/* Export Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleExportZip}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50 transition"
            >
              <FileArchive className="w-4 h-4" />
              Download ZIP ({project.slideCount} Slide Siap Upload IG)
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportPanorama}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
              >
                <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                Panorama Utuh
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleExportCurrentSlide}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                Slide {activeSlideIndex + 1} Saja
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
