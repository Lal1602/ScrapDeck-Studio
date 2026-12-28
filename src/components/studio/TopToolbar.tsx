import React, { useRef } from 'react';
import {
  Check,
  Download,
  Eye,
  FolderOpen,
  Grid,
  Lock,
  PenTool,
  Redo2,
  Save,
  Undo2,
  Unlock,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { AspectRatio, DensityMode, OrnamentLevel, ThemeId } from '../../types/scene';
import { THEME_LIST } from '../../templates/themes';

export const TopToolbar: React.FC = () => {
  const project = useStudioStore((s) => s.project);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);
  const isLayoutLocked = useStudioStore((s) => s.isLayoutLocked);
  const showSeamGuides = useStudioStore((s) => s.showSeamGuides);
  const isBrushMode = useStudioStore((s) => s.isBrushMode);
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt);

  const switchTheme = useStudioStore((s) => s.switchTheme);
  const setSlideCount = useStudioStore((s) => s.setSlideCount);
  const setAspectRatio = useStudioStore((s) => s.setAspectRatio);
  const setDensity = useStudioStore((s) => s.setDensity);
  const setOrnamentLevel = useStudioStore((s) => s.setOrnamentLevel);
  const setBrushMode = useStudioStore((s) => s.setBrushMode);
  const setLayoutLocked = useStudioStore((s) => s.setLayoutLocked);
  const setShowSeamGuides = useStudioStore((s) => s.setShowSeamGuides);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const setShowPreviewModal = useStudioStore((s) => s.setShowPreviewModal);
  const setShowExportModal = useStudioStore((s) => s.setShowExportModal);
  const exportProjectJson = useStudioStore((s) => s.exportProjectJson);
  const importProjectJson = useStudioStore((s) => s.importProjectJson);
  const notify = useStudioStore((s) => s.notify);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProjectFile = async () => {
    try {
      notify('Menyiapkan file proyek .scrapdeck.json...', 'info');
      const json = await exportProjectJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.scrapdeck.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('File proyek berhasil diunduh!', 'success');
    } catch (err) {
      notify(`Gagal menyimpan proyek: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      await importProjectJson(text);
    } catch (err) {
      notify(`Gagal memuat file: ${err instanceof Error ? err.message : 'Format tidak valid'}`, 'error');
    }
  };

  return (
    <header className="h-14 bg-[#16181e] border-b border-zinc-800/90 px-3.5 flex items-center justify-between gap-2 shrink-0 z-30">
      {/* Brand + Theme Quick Switch */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg shrink-0 shadow-md ring-1 ring-amber-300/20 overflow-hidden">
            <img src="/favicon.svg" alt="ScrapDeck Studio" className="w-full h-full block" />
          </div>
          <div className="leading-tight hidden xl:block">
            <div className="text-sm font-extrabold tracking-tight text-[#f5efe2]">ScrapDeck</div>
            <div className="text-[10px] text-[#cca967]/90 font-semibold tracking-wide">Seamless Atelier</div>
          </div>
        </div>

        <div className="h-6 w-px bg-zinc-800 mx-0.5" />

        {/* Theme selector */}
        <select
          aria-label="Pilih Tema"
          value={project.themeId}
          onChange={(e) => switchTheme(e.target.value as ThemeId)}
          className="bg-zinc-900 border border-zinc-700/80 text-zinc-100 text-xs font-semibold rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-400 max-w-[188px] shrink-0"
        >
          {THEME_LIST.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        {/* Slide count 4..20 */}
        <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-700/80 rounded-lg px-2 py-1 text-xs">
          <span className="text-zinc-400 font-medium">Slide</span>
          <select
            aria-label="Jumlah Slide"
            value={project.slideCount}
            onChange={(e) => setSlideCount(Number(e.target.value))}
            className="bg-transparent text-amber-300 font-bold focus:outline-none cursor-pointer"
          >
            {Array.from({ length: 17 }, (_, i) => i + 4).map((n) => (
              <option key={n} value={n} className="bg-zinc-900 text-zinc-100">
                {n}
              </option>
            ))}
          </select>
        </div>

        {/* Aspect Ratio */}
        <div className="flex items-center bg-zinc-900 border border-zinc-700/80 rounded-lg p-0.5 text-[11px] font-semibold">
          {(['4:5', '3:4', '1:1'] as AspectRatio[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setAspectRatio(r)}
              className={`px-2 py-1 rounded-md transition ${
                project.aspectRatio === r ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Density Mode */}
        <select
          aria-label="Mode Kepadatan Foto"
          value={project.density}
          onChange={(e) => setDensity(e.target.value as DensityMode)}
          className="bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-xs font-medium rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-400 hidden xl:block max-w-[155px] shrink-0"
          title="Kepadatan slot foto"
        >
          <option value="light">Kepadatan: Ringan</option>
          <option value="balanced">Kepadatan: Seimbang (115–125)</option>
          <option value="maximalist">Kepadatan: Maksimalis (155+ Foto)</option>
        </select>

        {/* 4-Level Ornament Mode Selector */}
        <select
          aria-label="Level Ornamen Coretan"
          value={project.ornamentLevel ?? 'rich'}
          onChange={(e) => setOrnamentLevel(e.target.value as OrnamentLevel)}
          className="bg-zinc-900 border border-zinc-700/80 text-sky-300 text-xs font-semibold rounded-lg px-2 py-1.5 focus:outline-none focus:border-sky-400 hidden lg:block max-w-[162px] shrink-0"
          title="Pilih 4 mode ornamen: Zero (0 stiker), Minimalist (1–2 hero), Estetik Kaya (kuratorial), atau Maximalist (berlapis + seam)"
        >
          <option value="none">Ornamen: Zero (0)</option>
          <option value="minimal">Ornamen: Minimalist</option>
          <option value="rich">Ornamen: Estetik Kaya</option>
          <option value="maximalist">Ornamen: Maximalist</option>
        </select>

        {/* Freehand Chalk / Marker Brush Toggle */}
        <button
          type="button"
          onClick={() => setBrushMode(!isBrushMode)}
          title="Kuas Gambar Bebas: Coret & tandai orang langsung di atas foto (Shortcut: B)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${
            isBrushMode
              ? 'bg-sky-400 text-zinc-950 border-sky-300 shadow-md shadow-sky-500/25'
              : 'bg-zinc-900 border-zinc-700/80 text-sky-300 hover:bg-zinc-800'
          }`}
        >
          <PenTool className="w-3.5 h-3.5 shrink-0" />
          <span>{isBrushMode ? 'Coret Aktif' : 'Kuas Coret'}</span>
        </button>
      </div>

      {/* Right Action Cluster */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Undo / Redo */}
        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
          <button
            type="button"
            disabled={pastCount === 0}
            onClick={undo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300 disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={futureCount === 0}
            onClick={redo}
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-300 disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Lock Layout Toggle */}
        <button
          type="button"
          onClick={() => setLayoutLocked(!isLayoutLocked)}
          title="Kunci posisi layout agar aman saat isi banyak foto"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            isLayoutLocked
              ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
              : 'bg-zinc-900 border-zinc-700/80 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          {isLayoutLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          <span className="hidden md:inline">{isLayoutLocked ? 'Terkunci' : 'Bebas Edit'}</span>
        </button>

        {/* Toggle Seam Guides */}
        <button
          type="button"
          onClick={() => setShowSeamGuides(!showSeamGuides)}
          title="Tampilkan / sembunyikan garis potong batas slide"
          className={`p-1.5 rounded-lg border transition ${
            showSeamGuides
              ? 'bg-zinc-800 border-zinc-600 text-amber-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Grid className="w-4 h-4" />
        </button>

        {/* Instant Auto-Save Status Indicator */}
        {lastSavedAt !== null && (
          <span
            title="Semua editan tersimpan otomatis secara instan di browser (aman saat refresh)"
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold shrink-0 select-none"
          >
            <Check className="w-3 h-3 stroke-[2.5] shrink-0" />
            <span>Tersimpan</span>
          </span>
        )}

        {/* Save / Load JSON Draft */}
        <button
          type="button"
          onClick={handleSaveProjectFile}
          title="Simpan file proyek (.scrapdeck.json)"
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800"
        >
          <Save className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Buka file proyek (.scrapdeck.json)"
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800"
        >
          <FolderOpen className="w-4 h-4" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.scrapdeck.json"
          onChange={handleImportFile}
          className="hidden"
        />

        {/* IG Swipe + Grid Preview */}
        <button
          type="button"
          onClick={() => setShowPreviewModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-semibold transition"
        >
          <Eye className="w-3.5 h-3.5 text-sky-400" />
          <span>Preview IG</span>
        </button>

        {/* Export ZIP CTA */}
        <button
          type="button"
          onClick={() => setShowExportModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-zinc-950 text-xs font-extrabold shadow-lg shadow-amber-500/20 transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export {project.slideCount} Slide</span>
        </button>
      </div>
    </header>
  );
};
