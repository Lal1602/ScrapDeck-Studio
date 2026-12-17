import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanEye,
  Sparkles,
  X,
} from 'lucide-react';
import { getMediaBlob, useStudioStore } from '../../store/useStudioStore';
import {
  detectOrientationsWithGemini,
  discoverGeminiVisionModels,
  GeminiScanProgress,
  normalizeQuarterRotation,
  OrientationSuggestion,
  QuarterRotation,
} from '../../utils/orientation';

const GEMINI_KEY_STORAGE = 'scrapdeck-gemini-api-key';

function formatRotBadge(rot: QuarterRotation): string {
  if (rot === 90) return '+90° (Kanan)';
  if (rot === 270) return '-90° (Kiri)';
  if (rot === 180) return '180° (Terbalik)';
  return 'Tegak 0°';
}

export const OrientationModal: React.FC = () => {
  const open = useStudioStore((s) => s.showOrientationModal);
  const setOpen = useStudioStore((s) => s.setShowOrientationModal);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const orientationSuggestions = useStudioStore((s) => s.orientationSuggestions);
  const isScanningLocal = useStudioStore((s) => s.isScanningOrientation);
  const runLocalOrientationScan = useStudioStore((s) => s.runLocalOrientationScan);
  const setOrientationSuggestions = useStudioStore((s) => s.setOrientationSuggestions);
  const applyBatchOrientationFixes = useStudioStore((s) => s.applyBatchOrientationFixes);
  const notify = useStudioStore((s) => s.notify);

  const [pendingMap, setPendingMap] = useState<Record<string, QuarterRotation>>({});
  const [filterMode, setFilterMode] = useState<'all' | 'flagged'>('all');
  const [showGeminiBar, setShowGeminiBar] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState<string>('auto');
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatusOk, setKeyStatusOk] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState<GeminiScanProgress | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const userPhotos = useMemo(
    () =>
      Object.values(mediaMap)
        .filter((m) => !m.isDemo && !m.isCutout)
        .sort((a, b) => a.lastModified - b.lastModified),
    [mediaMap]
  );

  // Load saved key & sync initial pending rotations from detected suggestions when modal opens
  useEffect(() => {
    if (!open) return;
    try {
      const saved = window.localStorage.getItem(GEMINI_KEY_STORAGE);
      if (saved) setApiKey(saved);
    } catch {
      // ignore storage restrictions
    }
    const nextPending: Record<string, QuarterRotation> = {};
    for (const photo of userPhotos) {
      nextPending[photo.id] = orientationSuggestions[photo.id]?.rotation ?? 0;
    }
    setPendingMap(nextPending);
    setAiError(null);
  }, [open, userPhotos, orientationSuggestions]);

  if (!open) return null;

  const flaggedCount = userPhotos.filter((p) => (pendingMap[p.id] ?? 0) !== 0).length;
  const displayedPhotos =
    filterMode === 'flagged' ? userPhotos.filter((p) => (pendingMap[p.id] ?? 0) !== 0) : userPhotos;

  const setPhotoRot = (id: string, rot: QuarterRotation) => {
    setPendingMap((prev) => ({ ...prev, [id]: rot }));
  };

  const nudgePhotoRot = (id: string, delta: number) => {
    setPendingMap((prev) => ({
      ...prev,
      [id]: normalizeQuarterRotation((prev[id] ?? 0) + delta),
    }));
  };

  const handleLocalRescan = async () => {
    setAiError(null);
    const flagged = await runLocalOrientationScan(userPhotos.map((p) => p.id));
    notify(
      flagged > 0
        ? `Scan lokal (EXIF + Wajah): ${flagged} foto terdeteksi miring`
        : 'Scan lokal (EXIF + Wajah): tidak ada wajah miring terdeteksi — gunakan Scan AI Gemini untuk deteksi ±90° menyeluruh',
      'info'
    );
  };

  const handleTestApiKey = async () => {
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      setAiError('Tempel Gemini API Key dari Google AI Studio terlebih dahulu.');
      return;
    }
    try {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, cleanKey);
    } catch {
      // ignore
    }
    setAiError(null);
    setKeyStatusOk(null);
    setTestingKey(true);
    try {
      const { models, recommended } = await discoverGeminiVisionModels(cleanKey);
      setDiscoveredModels(models);
      if (geminiModel === 'auto' || !models.includes(geminiModel)) {
        setGeminiModel(recommended);
      }
      setKeyStatusOk(`Terhubung! Model Flash aktif terdeteksi: ${recommended} (${models.length} model tersedia)`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal menghubungi Google Gemini API.');
    } finally {
      setTestingKey(false);
    }
  };

  const handleGeminiScan = async () => {
    if (aiBusy || userPhotos.length === 0) return;
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      setAiError('Tempel Gemini API Key dulu (bisa didapat gratis di aistudio.google.com).');
      return;
    }
    try {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, cleanKey);
    } catch {
      // ignore
    }

    setAiError(null);
    setKeyStatusOk(null);
    setAiBusy(true);
    setAiProgress({
      done: 0,
      total: userPhotos.length,
      statusText: 'Menghubungkan ke Google Gemini...',
      activeModel: geminiModel,
    });
    try {
      const items = userPhotos
        .map((p) => {
          const blob = getMediaBlob(p.id);
          return blob ? { mediaId: p.id, blob, name: p.name } : null;
        })
        .filter((x): x is { mediaId: string; blob: Blob; name: string } => Boolean(x));

      const { results, usedModel } = await detectOrientationsWithGemini(items, cleanKey, geminiModel, (prog) => {
        setAiProgress(prog);
      });

      setOrientationSuggestions(results, false);
      setPendingMap((prev) => {
        const merged = { ...prev };
        for (const [id, sug] of Object.entries(results)) {
          merged[id] = sug.rotation;
        }
        return merged;
      });
      const aiFlagged = Object.values(results).filter((r) => r.rotation !== 0).length;
      setKeyStatusOk(`Scan selesai pakai ${usedModel}: ${aiFlagged} dari ${items.length} foto perlu diputar.`);
      notify(`Gemini AI (${usedModel}) selesai scan ${items.length} foto (${aiFlagged} perlu diputar)!`, 'success');
      if (aiFlagged > 0) setFilterMode('flagged');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Scan AI Gemini gagal.');
    } finally {
      setAiBusy(false);
      setAiProgress(null);
    }
  };

  const handleApplyAll = async () => {
    if (applying) return;
    const fixes = userPhotos.map((p) => ({
      mediaId: p.id,
      rotation: pendingMap[p.id] ?? 0,
    }));
    const totalToRotate = fixes.filter((f) => f.rotation !== 0).length;
    if (totalToRotate === 0) {
      setOrientationSuggestions({}, true);
      setOpen(false);
      return;
    }

    setApplying(true);
    try {
      await applyBatchOrientationFixes(fixes);
      setOpen(false);
    } finally {
      setApplying(false);
    }
  };

  const applyDeltaToVisible = (delta: QuarterRotation | 'reset') => {
    setPendingMap((prev) => {
      const next = { ...prev };
      for (const p of displayedPhotos) {
        next[p.id] = delta === 'reset' ? 0 : normalizeQuarterRotation((next[p.id] ?? 0) + delta);
      }
      return next;
    });
  };

  const sourceBadge = (sug?: OrientationSuggestion) => {
    if (!sug) return null;
    if (sug.source === 'gemini-ai') {
      return <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30 text-[9px] font-bold">Gemini AI</span>;
    }
    if (sug.source === 'local-cv' && sug.rotation !== 0) {
      return <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[9px] font-bold">Visual Lokal</span>;
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#16181e] border border-zinc-800 rounded-2xl w-full max-w-[960px] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <ScanEye className="w-4 h-4 text-sky-400" />
              Auto-Luruskan Orientasi Foto (±90° / 180°)
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              EXIF sudah otomatis diluruskan saat upload. Review & luruskan foto yang pikselnya terputar ±90° sebelum atau sesudah Smart Auto-Fill.
            </p>
          </div>
          <button
            type="button"
            disabled={applying || aiBusy}
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Detection Engine Toolbar */}
        <div className="px-5 py-3 bg-zinc-900/75 border-b border-zinc-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isScanningLocal || aiBusy || userPhotos.length === 0}
                onClick={handleLocalRescan}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-bold transition disabled:opacity-40"
              >
                {isScanningLocal ? <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" /> : <RefreshCw className="w-3.5 h-3.5 text-sky-400" />}
                Scan Lokal (Offline)
              </button>

              <button
                type="button"
                onClick={() => setShowGeminiBar((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition ${
                  showGeminiBar
                    ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                    : 'bg-violet-500/15 hover:bg-violet-500/25 border-violet-500/40 text-violet-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Scan AI Gemini (~99% Akurat)
              </button>
            </div>

            {/* View Filter & Bulk Quick Nudge */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-1 rounded-md font-bold transition ${
                    filterMode === 'all' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Semua ({userPhotos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('flagged')}
                  className={`px-2.5 py-1 rounded-md font-bold transition ${
                    filterMode === 'flagged' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Perlu Diputar ({flaggedCount})
                </button>
              </div>

              <button
                type="button"
                onClick={() => applyDeltaToVisible(270)}
                title="Putar semua foto yang tampil -90° (kiri)"
                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold border border-zinc-700"
              >
                Semua ↺ -90°
              </button>
              <button
                type="button"
                onClick={() => applyDeltaToVisible(90)}
                title="Putar semua foto yang tampil +90° (kanan)"
                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold border border-zinc-700"
              >
                Semua ↻ +90°
              </button>
              <button
                type="button"
                onClick={() => applyDeltaToVisible('reset')}
                className="px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              >
                Reset 0°
              </button>
            </div>
          </div>

          {/* Optional Gemini Vision API Panel (Anti-CORS via Vite Proxy + Auto Model Discovery) */}
          {showGeminiBar && (
            <div className="rounded-xl bg-zinc-950/90 border border-violet-500/35 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 flex-1 min-w-[210px] bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setKeyStatusOk(null);
                    }}
                    placeholder="Tempel Gemini API Key dari aistudio.google.com..."
                    className="bg-transparent text-xs text-zinc-100 flex-1 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={testingKey || aiBusy}
                  onClick={handleTestApiKey}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-bold transition disabled:opacity-40"
                >
                  {testingKey ? 'Mengecek...' : 'Test Key'}
                </button>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 max-w-[215px]"
                >
                  <option value="auto">Auto-Pilih Model Aktif (Rekomendasi)</option>
                  {discoveredModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                  {discoveredModels.length === 0 && (
                    <>
                      <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                      <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
                      <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                    </>
                  )}
                </select>
                <button
                  type="button"
                  disabled={aiBusy || userPhotos.length === 0}
                  onClick={handleGeminiScan}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold transition disabled:opacity-40"
                >
                  {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {aiBusy && aiProgress
                    ? `Scanning ${aiProgress.done}/${aiProgress.total}...`
                    : `Scan ${userPhotos.length} Foto dengan AI`}
                </button>
              </div>
              {aiBusy && aiProgress && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-violet-300 font-semibold">
                    <span>{aiProgress.statusText}</span>
                    <span className="font-mono">
                      {Math.round((aiProgress.done / Math.max(1, aiProgress.total)) * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-violet-400 transition-all duration-200"
                      style={{ width: `${Math.round((aiProgress.done / Math.max(1, aiProgress.total)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              {!aiBusy && (
                <p className="text-[10.5px] text-zinc-400">
                  Via proxy lokal anti-CORS (8 foto/batch + jeda aman Free Tier AI Studio). Klik <strong>Test Key</strong> untuk memastikan model aktif pada API key-mu.
                </p>
              )}
              {keyStatusOk && <div className="text-[11px] text-emerald-300 font-semibold">✓ {keyStatusOk}</div>}
              {aiError && <div className="text-[11px] text-rose-400 font-semibold">{aiError}</div>}
            </div>
          )}
        </div>

        {/* Photo Orientation Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {userPhotos.length === 0 ? (
            <div className="py-16 text-center text-xs text-zinc-500">
              Belum ada foto unggahanmu di Photo Bin. Unggah dulu foto-foto dari komputermu untuk memeriksa orientasinya.
            </div>
          ) : displayedPhotos.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-sm font-bold text-emerald-300">Semua fotomu sudah tampak tegak!</div>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="text-xs text-amber-300 underline font-semibold"
              >
                Tampilkan semua {userPhotos.length} foto untuk cek manual
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {displayedPhotos.map((photo) => {
                const rot = pendingMap[photo.id] ?? 0;
                const sug = orientationSuggestions[photo.id];
                const willChange = rot !== 0;

                return (
                  <div
                    key={photo.id}
                    className={`rounded-xl border overflow-hidden flex flex-col bg-zinc-900/90 transition ${
                      willChange ? 'border-amber-400/75 ring-1 ring-amber-400/30' : 'border-zinc-800'
                    }`}
                  >
                    {/* Live Rotated Preview Box (click thumbnail to quick-rotate +90°) */}
                    <button
                      type="button"
                      onClick={() => nudgePhotoRot(photo.id, 90)}
                      title="Klik foto untuk putar +90° cepat"
                      className="relative aspect-square bg-zinc-950 flex items-center justify-center overflow-hidden p-2 group cursor-pointer"
                    >
                      <img
                        src={photo.url}
                        alt={photo.name}
                        className="max-w-full max-h-full object-contain transition-transform duration-200"
                        style={{
                          transform: rot !== 0 ? `rotate(${rot}deg)` : undefined,
                        }}
                      />

                      <span
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow ${
                          willChange
                            ? 'bg-amber-400 text-zinc-950'
                            : 'bg-zinc-900/85 text-zinc-300 border border-zinc-700'
                        }`}
                      >
                        {formatRotBadge(rot)}
                      </span>

                      <div className="absolute top-2 right-2">{sourceBadge(sug)}</div>
                    </button>

                    {/* Filename + Per-photo 1-click rotation buttons */}
                    <div className="p-2 space-y-1.5 border-t border-zinc-800/80">
                      <div className="flex items-center justify-between gap-1 text-[10px] text-zinc-400">
                        <span className="truncate font-medium text-zinc-200" title={photo.name}>
                          {photo.name}
                        </span>
                        <span className="font-mono shrink-0">
                          {rot === 90 || rot === 270
                            ? `${photo.height}×${photo.width}`
                            : `${photo.width}×${photo.height}`}
                        </span>
                      </div>

                      {sug?.reason && sug.rotation !== 0 && (
                        <div className="text-[9.5px] text-amber-300/90 truncate" title={sug.reason}>
                          {sug.reason}
                        </div>
                      )}

                      <div className="grid grid-cols-4 gap-1">
                        <button
                          type="button"
                          onClick={() => nudgePhotoRot(photo.id, 270)}
                          title="Putar Kiri -90°"
                          className="py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-bold flex items-center justify-center gap-0.5"
                        >
                          <RotateCcw className="w-3 h-3" /> -90
                        </button>
                        <button
                          type="button"
                          onClick={() => nudgePhotoRot(photo.id, 90)}
                          title="Putar Kanan +90°"
                          className="py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-bold flex items-center justify-center gap-0.5"
                        >
                          <RotateCw className="w-3 h-3" /> +90
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoRot(photo.id, rot === 180 ? 0 : 180)}
                          className={`py-1 rounded text-[10px] font-bold ${
                            rot === 180
                              ? 'bg-sky-500 text-white'
                              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                          }`}
                        >
                          180°
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoRot(photo.id, 0)}
                          disabled={rot === 0}
                          className="py-1 rounded bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 text-[10px] font-bold disabled:opacity-30"
                        >
                          0°
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-950/90 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-zinc-400">
            {flaggedCount > 0 ? (
              <span>
                <strong className="text-amber-300">{flaggedCount} foto</strong> siap diluruskan permanen (rasio portrait/landscape untuk Smart Auto-Fill & Export HD otomatis diperbarui).
              </span>
            ) : (
              <span>Tidak ada foto yang berubah — klik foto mana pun untuk putar manual, atau jalankan Scan AI.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={applying}
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-semibold"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={applying || aiBusy}
              onClick={handleApplyAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-zinc-950 text-xs font-extrabold shadow-lg shadow-amber-500/20 disabled:opacity-40 transition"
            >
              {applying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-4 h-4" />}
              {applying
                ? 'Meluruskan piksel HD...'
                : flaggedCount > 0
                  ? `Terapkan & Luruskan (${flaggedCount} Foto)`
                  : 'Selesai'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
