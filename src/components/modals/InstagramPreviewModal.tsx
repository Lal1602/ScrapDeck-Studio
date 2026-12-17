import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Grid3x3, Heart, Loader2, MessageCircle, Send, Smartphone, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { renderSlideToCanvas } from '../../engine/exportCanvas';
import { getSlideHeight } from '../../utils/geometry';

export const InstagramPreviewModal: React.FC = () => {
  const open = useStudioStore((s) => s.showPreviewModal);
  const setOpen = useStudioStore((s) => s.setShowPreviewModal);
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);

  const [mode, setMode] = useState<'swipe' | 'grid'>('swipe');
  const [slides, setSlides] = useState<string[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setSlides([]);
    setCurrentIdx(0);
    setIsLoading(true);
    setLoadingProgress(0);

    (async () => {
      const urls: string[] = [];
      for (let i = 0; i < project.slideCount; i++) {
        if (cancelled) return;
        const canvas = await renderSlideToCanvas(project, mediaMap, i, { scale: 0.45 });
        urls.push(canvas.toDataURL('image/jpeg', 0.88));
        setLoadingProgress(Math.round(((i + 1) / project.slideCount) * 100));
        setSlides([...urls]);
        await new Promise((r) => window.setTimeout(r, 8));
      }
      if (!cancelled) setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [open, project, mediaMap]);

  useEffect(() => {
    if (!open || mode !== 'swipe') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') goTo(Math.min(project.slideCount - 1, currentIdx + 1));
      if (e.key === 'ArrowLeft') goTo(Math.max(0, currentIdx - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, currentIdx, project.slideCount]);

  if (!open) return null;

  const goTo = (idx: number) => {
    setCurrentIdx(idx);
    if (trackRef.current) {
      trackRef.current.scrollTo({
        left: idx * trackRef.current.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleTrackScroll = () => {
    if (!trackRef.current) return;
    const w = trackRef.current.clientWidth;
    if (w <= 0) return;
    const idx = Math.round(trackRef.current.scrollLeft / w);
    if (idx !== currentIdx) setCurrentIdx(idx);
  };

  const aspect = `1080 / ${getSlideHeight(project.aspectRatio)}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#16181e] border border-zinc-800 rounded-2xl w-full max-w-[540px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setMode('swipe')}
              className={`px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                mode === 'swipe' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Simulasi Swipe IG
            </button>
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={`px-3 py-1 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                mode === 'grid' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Grid3x3 className="w-3.5 h-3.5" />
              Grid Profil 3:4
            </button>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Loading Progress Strip */}
        {isLoading && (
          <div className="px-4 py-2 bg-zinc-900/90 border-b border-zinc-800 flex items-center gap-2 text-xs text-amber-300">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Merender preview presisi slide {slides.length}/{project.slideCount} ({loadingProgress}%)...</span>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center">
          {mode === 'swipe' ? (
            <div className="w-full max-w-[390px] bg-black rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
              {/* Mock IG Post Header */}
              <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-zinc-900">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 p-[2px]">
                    <div className="w-full h-full rounded-full bg-zinc-900" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-xs font-bold text-white">scrapdeck.studio</div>
                    <div className="text-[10px] text-zinc-400">Seamless {project.slideCount}-Slide Dump ✨</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-[11px] font-mono font-bold text-zinc-200">
                  {currentIdx + 1}/{project.slideCount}
                </span>
              </div>

              {/* Seamless Swipe Viewport (Zero Gap between slides!) */}
              <div className="relative w-full bg-zinc-950" style={{ aspectRatio: aspect }}>
                <div
                  ref={trackRef}
                  onScroll={handleTrackScroll}
                  className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {Array.from({ length: project.slideCount }, (_, idx) => (
                    <div key={idx} className="w-full h-full shrink-0 snap-center flex items-center justify-center">
                      {slides[idx] ? (
                        <img
                          src={slides[idx]}
                          alt={`Slide ${idx + 1}`}
                          draggable={false}
                          className="w-full h-full object-cover block"
                        />
                      ) : (
                        <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
                      )}
                    </div>
                  ))}
                </div>

                {/* Left / Right Nav arrows */}
                {currentIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => goTo(currentIdx - 1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                {currentIdx < project.slideCount - 1 && (
                  <button
                    type="button"
                    onClick={() => goTo(currentIdx + 1)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Mock IG Footer Actions & Dots */}
              <div className="px-3.5 py-3 space-y-2">
                <div className="flex items-center justify-between text-zinc-200">
                  <div className="flex items-center gap-3.5">
                    <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                    <MessageCircle className="w-5 h-5" />
                    <Send className="w-5 h-5" />
                  </div>
                  <Bookmark className="w-5 h-5" />
                </div>

                {/* Pagination dots */}
                <div className="flex items-center justify-center gap-1 flex-wrap pt-0.5">
                  {Array.from({ length: project.slideCount }, (_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goTo(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === currentIdx ? 'w-4 bg-sky-400' : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-zinc-400 text-center">
                  Geser horizontal atau pakai panah <code className="text-zinc-200">← →</code> untuk mengecek kelancaran sambungan antar-slide!
                </p>
              </div>
            </div>
          ) : (
            /* IG 3:4 Profile Grid Cover Checker */
            <div className="w-full max-w-[390px] bg-black rounded-2xl border border-zinc-800 p-4 space-y-3">
              <div className="text-center space-y-1">
                <div className="text-xs font-bold text-white">Simulasi Grid Profil Instagram (Rasio 3:4)</div>
                <p className="text-[11px] text-zinc-400">
                  Cek apakah cover Slide 01 tetap proporsional & tidak terpotong aneh di grid profil IG terbaru.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <div className="aspect-[3/4] bg-zinc-900 overflow-hidden relative ring-2 ring-amber-400">
                  {slides[0] ? (
                    <img src={slides[0]} alt="Cover Slide 1" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
                    </div>
                  )}
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-amber-300">
                    COVER
                  </span>
                </div>
                {Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className="aspect-[3/4] bg-zinc-900/90 border border-zinc-800/60 flex items-center justify-center text-[10px] text-zinc-600 font-mono"
                  >
                    Post #{i + 2}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
