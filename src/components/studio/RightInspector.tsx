import React from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  Maximize2,
  Plus,
  Quote,
  RotateCcw,
  RotateCw,
  Scissors,
  Shuffle,
  Sliders,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  BackgroundBlendMode,
  BrushStyle,
  CutoutOutlineStyle,
  CutoutShapeMask,
  FilmFilter,
  OrnamentLevel,
  PhotoFrameElement,
  PhotoSlot,
  WidgetElement,
} from '../../types/scene';
import { FILM_FILTERS } from '../../utils/filters';
import { runAiBackgroundRemoval } from '../../utils/aiCutout';
import { SCENIC_BG_PRESET_LIST } from '../../templates/blueprintEngine';
import { ALL_CURATED_QUOTES, QUOTE_MOOD_LIST } from '../../data/quotes';

const FONT_OPTIONS = [
  { label: 'Cormorant Garamond (Luxury Serif)', value: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Fraunces (Editorial Soft Serif)', value: '"Fraunces", Georgia, serif' },
  { label: 'Instrument Serif (Gallery Serif)', value: '"Instrument Serif", Georgia, serif' },
  { label: 'Bodoni Moda (High-Fashion Serif)', value: '"Bodoni Moda", Georgia, serif' },
  { label: 'Playfair Display (Classic Serif)', value: '"Playfair Display", Georgia, serif' },
  { label: 'Newsreader (Book Editorial)', value: '"Newsreader", Georgia, serif' },
  { label: 'Syne (Avant-Garde Display)', value: '"Syne", sans-serif' },
  { label: 'Bricolage Grotesque (Modern Kinetic)', value: '"Bricolage Grotesque", sans-serif' },
  { label: 'Big Shoulders Display (Tall Poster)', value: '"Big Shoulders Display", sans-serif' },
  { label: 'Archivo Black (Heavy Brutalist)', value: '"Archivo Black", sans-serif' },
  { label: 'DM Sans (Swiss Clean)', value: '"DM Sans", sans-serif' },
  { label: 'Plus Jakarta Sans (Neo-Grotesque)', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'JetBrains Mono (Architectural Mono)', value: '"JetBrains Mono", monospace' },
  { label: 'IBM Plex Mono (Field Journal)', value: '"IBM Plex Mono", monospace' },
  { label: 'Space Mono (Analog Stamp)', value: '"Space Mono", monospace' },
  { label: 'Courier Prime (Typewriter Archive)', value: '"Courier Prime", monospace' },
  { label: 'Shantell Sans (Playful Marker)', value: '"Shantell Sans", sans-serif' },
];

export const RightInspector: React.FC = () => {
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const selectedId = useStudioStore((s) => s.selectedId);
  const selectedSlotIndex = useStudioStore((s) => s.selectedSlotIndex);
  const aiCutoutStatus = useStudioStore((s) => s.aiCutoutStatus);

  const updateElement = useStudioStore((s) => s.updateElement);
  const updatePhotoSlot = useStudioStore((s) => s.updatePhotoSlot);
  const selectElement = useStudioStore((s) => s.selectElement);
  const swapSource = useStudioStore((s) => s.swapSource);
  const setSwapSource = useStudioStore((s) => s.setSwapSource);
  const cropTarget = useStudioStore((s) => s.cropTarget);
  const setCropTarget = useStudioStore((s) => s.setCropTarget);
  const autoFitFramesToPhotos = useStudioStore((s) => s.autoFitFramesToPhotos);
  const reorderLayer = useStudioStore((s) => s.reorderLayer);
  const duplicateElement = useStudioStore((s) => s.duplicateElement);
  const deleteElement = useStudioStore((s) => s.deleteElement);
  const setGlobalFilter = useStudioStore((s) => s.setGlobalFilter);
  const setAllBackgroundBlendMode = useStudioStore((s) => s.setAllBackgroundBlendMode);
  const keepScenicBackgrounds = useStudioStore((s) => s.keepScenicBackgrounds);
  const activeScenicPreset = useStudioStore((s) => s.activeScenicPreset);
  const applyScenicBackgroundPreset = useStudioStore((s) => s.applyScenicBackgroundPreset);
  const setPaperGrainOpacity = useStudioStore((s) => s.setPaperGrainOpacity);
  const setCrumpledPaperOpacity = useStudioStore((s) => s.setCrumpledPaperOpacity);
  const setOrnamentLevel = useStudioStore((s) => s.setOrnamentLevel);
  const applyQuoteMoodPack = useStudioStore((s) => s.applyQuoteMoodPack);
  const setProjectName = useStudioStore((s) => s.setProjectName);
  const registerCutoutMedia = useStudioStore((s) => s.registerCutoutMedia);
  const rotateMediaAsset = useStudioStore((s) => s.rotateMediaAsset);
  const setAiCutoutStatus = useStudioStore((s) => s.setAiCutoutStatus);
  const addCutoutElement = useStudioStore((s) => s.addCutoutElement);
  const notify = useStudioStore((s) => s.notify);

  const element = project.elements.find((e) => e.id === selectedId);

  const triggerAiCutoutFromMedia = async (mediaId: string | null, replaceElementId?: string) => {
    if (!mediaId || aiCutoutStatus?.busy) return;
    const asset = mediaMap[mediaId];
    if (!asset) return;
    try {
      setAiCutoutStatus({ busy: true, progress: 5, label: 'Memuat AI Cutout lokal...' });
      const { asset: cutoutAsset, blob } = await runAiBackgroundRemoval(asset, (pct, label) => {
        setAiCutoutStatus({ busy: true, progress: pct, label });
      });
      await registerCutoutMedia(cutoutAsset, blob);
      if (replaceElementId) {
        updateElement(replaceElementId, { mediaId: cutoutAsset.id, shapeMask: 'free' }, true);
      } else {
        addCutoutElement(cutoutAsset.id);
      }
      notify('AI Hapus Background berhasil!', 'success');
    } catch (err) {
      notify(`AI Cutout gagal: ${err instanceof Error ? err.message : 'Coba mode Crop Bentuk di bawah.'}`, 'error');
    } finally {
      setAiCutoutStatus(null);
    }
  };

  // No element selected -> Global Studio Aesthetics Inspector
  if (!element) {
    return (
      <aside className="w-[276px] bg-[#16181e] border-l border-zinc-800/90 p-3.5 overflow-y-auto shrink-0 z-20 space-y-5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-zinc-100 uppercase tracking-wider">
          <Sliders className="w-4 h-4 text-amber-300" />
          Pengaturan Proyek
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-zinc-400">Nama Proyek</label>
          <input
            type="text"
            value={project.name}
            onChange={(e) => setProjectName(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700/80 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5">
            <Quote className="w-3.5 h-3.5 text-amber-300" />
            Paket Quotes Siap Pakai (20 Slide)
          </label>
          <div className="grid grid-cols-1 gap-1">
            {QUOTE_MOOD_LIST.map((pack) => {
              const isActive = (project.quoteMood ?? 'hangout') === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => applyQuoteMoodPack(pack.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-left transition ${
                    isActive
                      ? 'bg-amber-400/15 border-amber-400/60 text-amber-200'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
                  }`}
                >
                  <div className="text-[11px] font-bold">{pack.name}</div>
                  <div className="text-[9.5px] text-zinc-400 truncate">{pack.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-semibold text-zinc-400">Filter Analog Global</label>
          <div className="grid grid-cols-2 gap-1.5">
            {FILM_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGlobalFilter(f.id)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition text-left ${
                  project.globalFilter === f.id
                    ? 'bg-amber-400/15 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-zinc-400">Template Background Pemandangan</label>
            {keepScenicBackgrounds && (
              <span className="text-[9.5px] font-bold text-sky-300 bg-sky-400/15 px-1.5 py-0.5 rounded">
                Terkunci
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {SCENIC_BG_PRESET_LIST.map((preset) => {
              const isActive = keepScenicBackgrounds && activeScenicPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyScenicBackgroundPreset(preset.id)}
                  className={`p-2 rounded-lg border text-left transition flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-sky-400/15 border-sky-400/60 text-sky-100'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">{preset.name}</div>
                    <div className="text-[9.5px] text-zinc-400 truncate">{preset.desc}</div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {preset.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 rounded-full border border-white/30"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-zinc-400">Sambungan Background (Semua Slide)</label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['hybrid', 'Hybrid Flow'],
                ['soft-feather', 'Soft Feather'],
                ['brush-fade', 'Brush Organik'],
                ['diagonal-torn', 'Sobek Diagonal'],
              ] as Array<['hybrid' | BackgroundBlendMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setAllBackgroundBlendMode(m)}
                className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-sky-400/50 text-zinc-200 transition text-left"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-zinc-400">Mode Ornamen & Aksen (4 Level)</label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['none', 'Zero (0)', 'Murni foto & teks'],
                ['minimal', 'Minimalist', '1–2 hero besar'],
                ['rich', 'Estetik Kaya', 'Kuratorial halus'],
                ['maximalist', 'Maximalist', 'Berlapis + seam'],
              ] as Array<[OrnamentLevel, string, string]>
            ).map(([lv, label, desc]) => (
              <button
                key={lv}
                type="button"
                onClick={() => setOrnamentLevel(lv)}
                className={`py-1.5 px-2 rounded-lg text-left border transition ${
                  (project.ornamentLevel ?? 'rich') === lv
                    ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="text-[11px] font-bold leading-tight">{label}</div>
                <div className="text-[9.5px] opacity-70 leading-tight mt-0.5">{desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px]">
            <span className="font-semibold text-zinc-400">Tekstur Film Grain</span>
            <span className="font-mono text-amber-300">{Math.round(project.paperGrainOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.35}
            step={0.01}
            value={project.paperGrainOpacity}
            onChange={(e) => setPaperGrainOpacity(Number(e.target.value))}
            className="w-full accent-amber-400"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px]">
            <span className="font-semibold text-zinc-400">Efek Kertas Kusut (Zine)</span>
            <span className="font-mono text-sky-300">{Math.round((project.crumpledPaperOpacity ?? 0) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.35}
            step={0.01}
            value={project.crumpledPaperOpacity ?? 0}
            onChange={(e) => setCrumpledPaperOpacity(Number(e.target.value))}
            className="w-full accent-sky-400"
          />
        </div>

        <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-3 text-[11px] text-zinc-400 space-y-2 leading-relaxed">
          <div className="font-bold text-zinc-200">Tips Cepat Studio</div>
          <ul className="space-y-1 list-disc pl-4">
            <li>Klik elemen mana pun di kanvas untuk edit teks, warna, crop foto, atau putar sudutnya.</li>
            <li>Tarik foto dari satu frame ke frame lain di kanvas untuk langsung tukar posisi (swap).</li>
            <li>Scroll mouse atas/bawah di kanvas otomatis menggeser strip 20 slide ke kanan/kiri.</li>
            <li>Tahan <code className="text-amber-300">Ctrl + Scroll</code> untuk zoom in/out halus.</li>
          </ul>
        </div>
      </aside>
    );
  }

  // Helper to render active PhotoSlot controls
  const renderPhotoSlotControls = (slot: PhotoSlot, slotIdx: number) => (
    <div className="space-y-2.5 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-sky-300">
          Crop & Filter {slot.label ? `(${slot.label})` : `Slot ${slotIdx + 1}`}
        </span>
        {slot.mediaId && (
          <button
            type="button"
            onClick={() => updatePhotoSlot(element.id, slotIdx, { panX: 0, panY: 0, zoom: 1 }, true)}
            className="text-[10px] text-zinc-400 hover:text-zinc-200 underline"
          >
            Reset
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="text-[10px] text-zinc-400">Mode Muat Foto (Anti-Crop)</div>
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => updatePhotoSlot(element.id, slotIdx, { fitMode: 'cover' }, true)}
            className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition ${
              (slot.fitMode ?? 'cover') === 'cover'
                ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Isi Penuh
          </button>
          <button
            type="button"
            onClick={() => updatePhotoSlot(element.id, slotIdx, { fitMode: 'editorial-mat', panX: 0, panY: 0, zoom: 1 }, true)}
            title="Pinterest Paper Mount: Foto utuh tanpa crop ditempel di atas kertas hangat senada bingkai + selotip halus (0% bar hitam)"
            className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition ${
              slot.fitMode === 'editorial-mat'
                ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Paper Mount
          </button>
          <button
            type="button"
            onClick={() => updatePhotoSlot(element.id, slotIdx, { fitMode: 'contain', panX: 0, panY: 0, zoom: 1 }, true)}
            className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition ${
              slot.fitMode === 'contain'
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Fit Utuh
          </button>
        </div>
      </div>

      {element.kind === 'photoFrame' && (
        <div className="grid grid-cols-1 gap-1.5">
          {slot.mediaId && (
            <button
              type="button"
              onClick={() => {
                const isSame = cropTarget?.elementId === element.id && cropTarget?.slotIndex === slotIdx;
                if (!isSame && slot.fitMode && slot.fitMode !== 'cover') {
                  updatePhotoSlot(element.id, slotIdx, { fitMode: 'cover' }, true);
                }
                setCropTarget(isSame ? null : { elementId: element.id, slotIndex: slotIdx });
              }}
              className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition ${
                cropTarget?.elementId === element.id && cropTarget?.slotIndex === slotIdx
                  ? 'bg-emerald-400 text-zinc-950'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-200'
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              {cropTarget?.elementId === element.id && cropTarget?.slotIndex === slotIdx
                ? 'Selesai Atur Crop'
                : 'Geser Arah Crop di Kanvas'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const isSame = swapSource?.elementId === element.id && swapSource?.slotIndex === slotIdx;
              setSwapSource(isSame ? null : { elementId: element.id, slotIndex: slotIdx });
            }}
            className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition ${
              swapSource?.elementId === element.id && swapSource?.slotIndex === slotIdx
                ? 'bg-amber-400 text-zinc-950'
                : 'bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {swapSource?.elementId === element.id && swapSource?.slotIndex === slotIdx
              ? 'Batal Tukar Foto'
              : 'Tukar Foto Ini dengan Slot Lain'}
          </button>
          {element.slots.length === 1 && slot.mediaId && (
            <button
              type="button"
              onClick={() => autoFitFramesToPhotos(element.id)}
              className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Sesuaikan Ukuran Bingkai ke Rasio Foto
            </button>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>Zoom Foto</span>
          <span className="font-mono text-zinc-200">{slot.zoom.toFixed(2)}×</span>
        </div>
        <input
          type="range"
          min={1}
          max={2.6}
          step={0.05}
          value={slot.zoom}
          onChange={(e) => updatePhotoSlot(element.id, slotIdx, { zoom: Number(e.target.value) })}
          className="w-full accent-sky-400"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] text-zinc-400 mb-0.5">Geser X</div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={slot.panX}
            onChange={(e) => updatePhotoSlot(element.id, slotIdx, { panX: Number(e.target.value) })}
            className="w-full accent-sky-400"
          />
        </div>
        <div>
          <div className="text-[10px] text-zinc-400 mb-0.5">Geser Y</div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={slot.panY}
            onChange={(e) => updatePhotoSlot(element.id, slotIdx, { panY: Number(e.target.value) })}
            className="w-full accent-sky-400"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] text-zinc-400">Filter Khusus Foto Ini</label>
        <select
          value={slot.filter}
          onChange={(e) => updatePhotoSlot(element.id, slotIdx, { filter: e.target.value as FilmFilter }, true)}
          className="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-zinc-200"
        >
          <option value="none">Ikuti Filter Global</option>
          {FILM_FILTERS.filter((f) => f.id !== 'none').map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {slot.mediaId && mediaMap[slot.mediaId] && !mediaMap[slot.mediaId].isDemo && (
        <div className="space-y-1">
          <div className="text-[10px] text-zinc-400">Luruskan Isi Foto (Permanen)</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void rotateMediaAsset(slot.mediaId!, 270)}
              className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-[11px] font-bold flex items-center justify-center gap-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              Putar -90°
            </button>
            <button
              type="button"
              onClick={() => void rotateMediaAsset(slot.mediaId!, 90)}
              className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-[11px] font-bold flex items-center justify-center gap-1 transition"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-300" />
              Putar +90°
            </button>
          </div>
        </div>
      )}

      {slot.mediaId && (
        <button
          type="button"
          disabled={Boolean(aiCutoutStatus?.busy)}
          onClick={() => triggerAiCutoutFromMedia(slot.mediaId)}
          className="w-full py-1.5 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-40"
        >
          <Scissors className="w-3.5 h-3.5" />
          Jadikan Stiker Cutout AI
        </button>
      )}
    </div>
  );

  return (
    <aside className="w-[276px] bg-[#16181e] border-l border-zinc-800/90 p-3.5 overflow-y-auto shrink-0 z-20 space-y-4">
      {/* Header & Quick Layer Actions */}
      <div className="space-y-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={element.name}
            onChange={(e) => updateElement(element.id, { name: e.target.value })}
            className="bg-transparent text-xs font-extrabold text-zinc-100 focus:outline-none focus:bg-zinc-900 px-1.5 py-0.5 rounded flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={() => updateElement(element.id, { locked: !element.locked }, true)}
            title={element.locked ? 'Buka kunci elemen' : 'Kunci elemen'}
            className={`p-1 rounded ${element.locked ? 'text-amber-300 bg-amber-400/15' : 'text-zinc-400 hover:bg-zinc-800'}`}
          >
            {element.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
        </div>

        {element.kind !== 'background' && (
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5 bg-zinc-900 rounded-lg p-0.5 border border-zinc-800">
              <button
                type="button"
                onClick={() => reorderLayer(element.id, 'front')}
                title="Paling Depan"
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => reorderLayer(element.id, 'forward')}
                title="Maju 1 Layer"
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => reorderLayer(element.id, 'backward')}
                title="Mundur 1 Layer"
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => reorderLayer(element.id, 'back')}
                title="Paling Belakang"
                className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronsDown className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateElement(element.id)}
                title="Duplikat (Ctrl+D)"
                className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteElement(element.id)}
                title="Hapus (Del)"
                className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BACKGROUND CONTROLS */}
      {element.kind === 'background' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {(['photo', 'solid'] as const).map((ft) => (
              <button
                key={ft}
                type="button"
                onClick={() => updateElement(element.id, { fillType: ft }, true)}
                className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                  element.fillType === ft
                    ? 'bg-amber-400/15 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                {ft === 'photo' ? 'Foto Backdrop' : 'Kertas Warna'}
              </button>
            ))}
          </div>

          {element.fillType === 'solid' && (
            <>
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-zinc-400">Warna Kertas</label>
                <input
                  type="color"
                  value={element.color}
                  onChange={(e) => updateElement(element.id, { color: e.target.value })}
                  className="w-8 h-6 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Tekstur Kertas</label>
                <select
                  value={element.paperTexture}
                  onChange={(e) =>
                    updateElement(element.id, { paperTexture: e.target.value as typeof element.paperTexture }, true)
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
                >
                  <option value="none">Polos</option>
                  <option value="grid">Grid Kotak</option>
                  <option value="dot">Dot Journal</option>
                  <option value="kraft">Kraft Hangat</option>
                  <option value="linen">Linen Scrapbook</option>
                </select>
              </div>
            </>
          )}

          <div className="space-y-2">
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Mode Sambungan Seamless</label>
              <select
                value={
                  element.blendMode ??
                  (element.tornEdge === 'diagonal-right' || element.tornEdge === 'diagonal-left'
                    ? 'diagonal-torn'
                    : element.tornEdge !== 'none'
                      ? 'torn-edge'
                      : 'none')
                }
                onChange={(e) => {
                  const nextBlend = e.target.value as BackgroundBlendMode;
                  const nextTorn =
                    nextBlend === 'diagonal-torn'
                      ? 'diagonal-right'
                      : nextBlend === 'torn-edge'
                        ? 'right'
                        : 'none';
                  updateElement(
                    element.id,
                    {
                      blendMode: nextBlend,
                      tornEdge: nextTorn,
                      featherWidth: element.featherWidth ?? 330,
                    },
                    true
                  );
                }}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
              >
                <option value="soft-feather">Soft Feather (Melebur Halus)</option>
                <option value="brush-fade">Brush Fade (Organik Bergelombang)</option>
                <option value="diagonal-torn">Sobek Kertas Diagonal</option>
                <option value="torn-edge">Sobek Kertas Vertikal</option>
                <option value="none">Polos Tanpa Transisi</option>
              </select>
            </div>

            {(element.blendMode === 'soft-feather' || element.blendMode === 'brush-fade') && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Lebar Peleburan (Feather)</span>
                  <span className="font-mono text-sky-300">{element.featherWidth ?? 330}px</span>
                </div>
                <input
                  type="range"
                  min={140}
                  max={460}
                  step={10}
                  value={element.featherWidth ?? 330}
                  onChange={(e) => updateElement(element.id, { featherWidth: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>
            )}
          </div>

          {element.fillType === 'photo' && element.slot && renderPhotoSlotControls(element.slot, -1)}
        </div>
      )}

      {/* PHOTO FRAME CONTROLS */}
      {element.kind === 'photoFrame' && (
        <div className="space-y-3">
          {element.slots.length > 1 && (
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-zinc-400 uppercase">Pilih Slot di Frame Ini</label>
              <div className="flex flex-wrap gap-1">
                {element.slots.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectElement(element.id, idx)}
                    className={`px-2 py-1 rounded text-[11px] font-bold transition ${
                      selectedSlotIndex === idx
                        ? 'bg-sky-500 text-white'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    #{idx + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          {element.slots[selectedSlotIndex] &&
            renderPhotoSlotControls(element.slots[selectedSlotIndex], selectedSlotIndex)}

          {/* Caption / Title fields */}
          <div className="space-y-2">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Caption / Judul Frame</label>
              <input
                type="text"
                value={element.caption}
                onChange={(e) => updateElement(element.id, { caption: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
              />
            </div>

            {element.subCaption !== undefined && (
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">Sub-Caption / Catatan</label>
                <textarea
                  rows={2}
                  value={element.subCaption}
                  onChange={(e) => updateElement(element.id, { subCaption: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100 resize-none"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
                <span>Frame</span>
                <input
                  type="color"
                  value={element.frameColor.startsWith('#') ? element.frameColor : '#ffffff'}
                  onChange={(e) => updateElement(element.id, { frameColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
                <span>Aksen</span>
                <input
                  type="color"
                  value={element.accentColor.startsWith('#') ? element.accentColor : '#f59e0b'}
                  onChange={(e) => updateElement(element.id, { accentColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer bg-transparent"
                />
              </label>
            </div>

            {(element.variant === 'polaroid' || element.variant === 'mini-grid' || element.variant === 'torn-photo') && (
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">Gaya Washi Tape</label>
                <select
                  value={element.tapeStyle ?? 'none'}
                  onChange={(e) =>
                    updateElement(
                      element.id,
                      { tapeStyle: e.target.value as PhotoFrameElement['tapeStyle'] },
                      true
                    )
                  }
                  className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
                >
                  <option value="none">Tanpa Tape</option>
                  <option value="top-center">Atas Tengah</option>
                  <option value="top-corners">Sudut Kiri & Kanan</option>
                  <option value="side-left">Samping Kiri</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CUTOUT STICKER CONTROLS */}
      {element.kind === 'cutout' && (
        <div className="space-y-3">
          {element.mediaId && element.shapeMask !== 'free' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const isSame = cropTarget?.elementId === element.id && cropTarget?.slotIndex === -2;
                  setCropTarget(isSame ? null : { elementId: element.id, slotIndex: -2 });
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
                  cropTarget?.elementId === element.id && cropTarget?.slotIndex === -2
                    ? 'bg-emerald-400 text-zinc-950'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-200'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                Atur Crop
              </button>
              <button
                type="button"
                onClick={() => {
                  const isSame = swapSource?.elementId === element.id && swapSource?.slotIndex === -2;
                  setSwapSource(isSame ? null : { elementId: element.id, slotIndex: -2 });
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition ${
                  swapSource?.elementId === element.id && swapSource?.slotIndex === -2
                    ? 'bg-amber-400 text-zinc-950'
                    : 'bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Tukar Foto
              </button>
            </div>
          )}
          {element.mediaId && (
            <button
              type="button"
              disabled={Boolean(aiCutoutStatus?.busy)}
              onClick={() => triggerAiCutoutFromMedia(element.mediaId, element.id)}
              className="w-full py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-40"
            >
              <Scissors className="w-3.5 h-3.5" />
              AI Hapus Background Otomatis
            </button>
          )}

          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Bentuk Mask / Crop Stiker</label>
            <select
              value={element.shapeMask}
              onChange={(e) =>
                updateElement(element.id, { shapeMask: e.target.value as CutoutShapeMask }, true)
              }
              className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
            >
              <option value="free">PNG Transparan Bebas (AI Cutout)</option>
              <option value="scissor-poly">Guntingan Tajam Editorial (Polygon)</option>
              <option value="organic">Stiker Blob Organik</option>
              <option value="torn">Sobekan Kertas</option>
              <option value="circle">Lingkaran</option>
              <option value="heart">Hati ♥</option>
              <option value="star">Bintang ★</option>
              <option value="cloud">Awan ☁</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Gaya Outline Stiker</label>
            <select
              value={element.outlineStyle}
              onChange={(e) =>
                updateElement(element.id, { outlineStyle: e.target.value as CutoutOutlineStyle }, true)
              }
              className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
            >
              <option value="wobbly-white">Outline Stiker Putih Hand-Drawn</option>
              <option value="solid-white">Outline Putih Solid</option>
              <option value="dashed">Jahitan Putus-Putus</option>
              <option value="none">Tanpa Outline</option>
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Tebal Outline</span>
              <span className="font-mono text-zinc-200">{element.outlineWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={element.outlineWidth}
              onChange={(e) => updateElement(element.id, { outlineWidth: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
            <span>Warna Outline</span>
            <input
              type="color"
              value={element.outlineColor}
              onChange={(e) => updateElement(element.id, { outlineColor: e.target.value })}
              className="w-6 h-5 cursor-pointer bg-transparent"
            />
          </label>
        </div>
      )}

      {/* TEXT CONTROLS */}
      {element.kind === 'text' && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-zinc-400">Isi Teks</label>
              <button
                type="button"
                onClick={() => {
                  const pick = ALL_CURATED_QUOTES[Math.floor(Math.random() * ALL_CURATED_QUOTES.length)];
                  updateElement(element.id, { content: pick.text }, true);
                }}
                className="text-[10px] text-amber-300 hover:underline font-bold flex items-center gap-0.5"
              >
                <Shuffle className="w-2.5 h-2.5" /> Acak Quote
              </button>
            </div>
            <textarea
              rows={2}
              value={element.content}
              onChange={(e) => updateElement(element.id, { content: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100 resize-none"
            />
          </div>

          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Bank Quotes Siap Pakai</label>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) updateElement(element.id, { content: e.target.value }, true);
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200"
            >
              <option value="">— Pilih kutipan editorial siap pakai —</option>
              {ALL_CURATED_QUOTES.map((q, idx) => (
                <option key={idx} value={q.text}>
                  [{q.moodName}] {q.text}
                </option>
              ))}
            </select>
          </div>

          {element.variant !== 'ransom-note' && (
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Font</label>
              <select
                value={element.fontFamily}
                onChange={(e) => updateElement(element.id, { fontFamily: e.target.value }, true)}
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {element.variant === 'ransom-note' && (
            <button
              type="button"
              onClick={() => updateElement(element.id, { seed: Math.floor(Math.random() * 99999) }, true)}
              className="w-full py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-bold"
            >
              🎲 Acak Ulang Potongan Huruf Majalah
            </button>
          )}

          {element.variant === 'curved-arch' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Kelengkungan Arch</span>
                <span className="font-mono text-zinc-200">{element.curveStrength ?? 78}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={element.curveStrength ?? 78}
                onChange={(e) => updateElement(element.id, { curveStrength: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>
          )}

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Ukuran Huruf</span>
              <span className="font-mono text-zinc-200">{element.fontSize}px</span>
            </div>
            <input
              type="range"
              min={18}
              max={140}
              value={element.fontSize}
              onChange={(e) => updateElement(element.id, { fontSize: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Teks</span>
              <input
                type="color"
                value={element.color.startsWith('#') ? element.color : '#ffffff'}
                onChange={(e) => updateElement(element.id, { color: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Latar</span>
              <input
                type="color"
                value={element.bgColor?.startsWith('#') ? element.bgColor : '#fde68a'}
                onChange={(e) => updateElement(element.id, { bgColor: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
          </div>
        </div>
      )}

      {/* WIDGET CONTROLS (Receipt items, Spotify, iMessage, Ticket, Sticky Note, Editorial Cards) */}
      {element.kind === 'widget' && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-zinc-400">Judul / Pesan Utama</label>
              <button
                type="button"
                onClick={() => {
                  const pick = ALL_CURATED_QUOTES[Math.floor(Math.random() * ALL_CURATED_QUOTES.length)];
                  updateElement(element.id, { title: pick.title, subtitle: pick.text }, true);
                }}
                className="text-[10px] text-amber-300 hover:underline font-bold flex items-center gap-0.5"
              >
                <Shuffle className="w-2.5 h-2.5" /> Acak Quote
              </button>
            </div>
            <input
              type="text"
              value={element.title}
              onChange={(e) => updateElement(element.id, { title: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Subjudul / Isi</label>
            <textarea
              rows={2}
              value={element.subtitle}
              onChange={(e) => updateElement(element.id, { subtitle: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100 resize-none"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Isi dari Bank Quotes</label>
            <select
              value=""
              onChange={(e) => {
                const idx = Number(e.target.value);
                const pick = ALL_CURATED_QUOTES[idx];
                if (pick) updateElement(element.id, { title: pick.title, subtitle: pick.text }, true);
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200"
            >
              <option value="">— Pilih kutipan untuk kartu ini —</option>
              {ALL_CURATED_QUOTES.map((q, idx) => (
                <option key={idx} value={String(idx)}>
                  [{q.moodName}] {q.title} — {q.text}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Tanggal / Meta</label>
            <input
              type="text"
              value={element.dateText}
              onChange={(e) => updateElement(element.id, { dateText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
            />
          </div>

          {element.variant === 'micro-callout' && (
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Arah Panah Penunjuk</label>
              <select
                value={element.arrowDir ?? 'down-left'}
                onChange={(e) =>
                  updateElement(element.id, { arrowDir: e.target.value as WidgetElement['arrowDir'] }, true)
                }
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
              >
                <option value="down-left">Bawah Kiri ↙</option>
                <option value="down-right">Bawah Kanan ↘</option>
                <option value="up-left">Atas Kiri ↖</option>
                <option value="up-right">Atas Kanan ↗</option>
              </select>
            </div>
          )}

          {element.variant === 'receipt' && (
            <div className="space-y-2 pt-1 border-t border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase">Daftar Item Struk</span>
                <button
                  type="button"
                  onClick={() =>
                    updateElement(
                      element.id,
                      {
                        items: [...(element.items ?? []), { label: '06. NEW MOMENT', value: '10/10' }],
                      },
                      true
                    )
                  }
                  className="text-[10px] text-amber-300 hover:underline flex items-center gap-0.5 font-bold"
                >
                  <Plus className="w-3 h-3" /> Item
                </button>
              </div>
              {(element.items ?? []).map((item, idx) => (
                <div key={idx} className="flex gap-1">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...(element.items ?? [])];
                      next[idx] = { ...next[idx], label: e.target.value };
                      updateElement(element.id, { items: next });
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-200"
                  />
                  <input
                    type="text"
                    value={item.value}
                    onChange={(e) => {
                      const next = [...(element.items ?? [])];
                      next[idx] = { ...next[idx], value: e.target.value };
                      updateElement(element.id, { items: next });
                    }}
                    className="w-16 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-amber-300 font-mono"
                  />
                </div>
              ))}
              <label className="flex items-center gap-2 text-xs text-zinc-300 pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(element.showBinderClip)}
                  onChange={(e) => updateElement(element.id, { showBinderClip: e.target.checked }, true)}
                  className="accent-amber-400"
                />
                Tampilkan 3D Black Binder Clip
              </label>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Latar</span>
              <input
                type="color"
                value={element.bgColor.startsWith('#') ? element.bgColor : '#fffdf7'}
                onChange={(e) => updateElement(element.id, { bgColor: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Aksen</span>
              <input
                type="color"
                value={element.accentColor.startsWith('#') ? element.accentColor : '#3b82f6'}
                onChange={(e) => updateElement(element.id, { accentColor: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
          </div>
        </div>
      )}

      {/* FREEHAND DRAWING STROKE CONTROLS */}
      {element.kind === 'drawing' && (
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-1">Tekstur Goresan Kuas</label>
            <select
              value={element.brushStyle}
              onChange={(e) => updateElement(element.id, { brushStyle: e.target.value as BrushStyle }, true)}
              className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
            >
              <option value="chalk">Kapur / Crayon Bertekstur</option>
              <option value="marker">Spidol Halus</option>
              <option value="gel-pen">Pena Gel Tipis</option>
              <option value="dashed">Jahitan Putus-Putus</option>
            </select>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Ketebalan Goresan</span>
              <span className="font-mono text-zinc-200">{element.strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={3}
              max={28}
              value={element.strokeWidth}
              onChange={(e) => updateElement(element.id, { strokeWidth: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </div>
          <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
            <span>Warna Coretan</span>
            <input
              type="color"
              value={element.color}
              onChange={(e) => updateElement(element.id, { color: e.target.value })}
              className="w-6 h-5 cursor-pointer bg-transparent"
            />
          </label>
        </div>
      )}

      {/* STICKER CONTROLS */}
      {element.kind === 'sticker' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Utama</span>
              <input
                type="color"
                value={element.color.startsWith('#') ? element.color : '#f472b6'}
                onChange={(e) => updateElement(element.id, { color: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
              <span>Sekunder</span>
              <input
                type="color"
                value={element.secondaryColor?.startsWith('#') ? element.secondaryColor : '#fde047'}
                onChange={(e) => updateElement(element.id, { secondaryColor: e.target.value })}
                className="w-6 h-5 cursor-pointer bg-transparent"
              />
            </label>
          </div>

          {element.variant === 'washi-tape' && (
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Motif Washi Tape</label>
              <select
                value={element.pattern ?? 'stripe'}
                onChange={(e) =>
                  updateElement(element.id, { pattern: e.target.value as typeof element.pattern }, true)
                }
                className="w-full px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-100"
              >
                <option value="stripe">Garis Miring</option>
                <option value="checker">Kotak-Kotak</option>
                <option value="polka">Polkadot</option>
                <option value="solid">Polos Transparan</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* COMMON TRANSFORM, FLIP & OPACITY CONTROLS */}
      {element.kind !== 'background' && (
        <div className="space-y-2.5 pt-3 border-t border-zinc-800">
          <div className="text-[10px] font-bold text-zinc-400 uppercase">Ukuran, Putar & Flip</div>

          {/* Flip Horizontal / Vertical + Quick 90° Rotate */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateElement(element.id, { flipX: !element.flipX }, true)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1.5 transition ${
                element.flipX
                  ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              Flip Horiz
            </button>
            <button
              type="button"
              onClick={() => updateElement(element.id, { flipY: !element.flipY }, true)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1.5 transition ${
                element.flipY
                  ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300'
              }`}
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              Flip Vert
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() =>
                updateElement(element.id, { rotation: Math.round((element.rotation - 90) * 10) / 10 }, true)
              }
              className="py-1 px-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> -90°
            </button>
            <button
              type="button"
              onClick={() => updateElement(element.id, { rotation: 0 }, true)}
              className="py-1 px-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300"
            >
              0° Lurus
            </button>
            <button
              type="button"
              onClick={() =>
                updateElement(element.id, { rotation: Math.round((element.rotation + 90) * 10) / 10 }, true)
              }
              className="py-1 px-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 flex items-center justify-center gap-1"
            >
              <RotateCw className="w-3 h-3" /> +90°
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Rotasi Bebas</span>
              <span className="font-mono text-zinc-200">{element.rotation.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={0.5}
              value={Math.max(-180, Math.min(180, element.rotation))}
              onChange={(e) => updateElement(element.id, { rotation: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-zinc-400">
              <span>Opasitas</span>
              <span className="font-mono text-zinc-200">{Math.round(element.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={element.opacity}
              onChange={(e) => updateElement(element.id, { opacity: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Direct Editable Width & Height + Position readout */}
          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-zinc-400">
            <label className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
              <span>W</span>
              <input
                type="number"
                min={36}
                max={2400}
                value={Math.round(element.width)}
                onChange={(e) => {
                  const val = Math.max(36, Number(e.target.value) || 36);
                  updateElement(element.id, { width: val });
                }}
                className="w-14 bg-transparent text-right text-zinc-100 focus:outline-none"
              />
            </label>
            <label className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
              <span>H</span>
              <input
                type="number"
                min={36}
                max={2000}
                value={Math.round(element.height)}
                onChange={(e) => {
                  const val = Math.max(36, Number(e.target.value) || 36);
                  updateElement(element.id, { height: val });
                }}
                className="w-14 bg-transparent text-right text-zinc-100 focus:outline-none"
              />
            </label>
            <div className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">X: {Math.round(element.x)}</div>
            <div className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800">Y: {Math.round(element.y)}</div>
          </div>
        </div>
      )}
    </aside>
  );
};
