import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Expand,
  Layers,
  LayoutGrid,
  Loader2,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { MediaAsset } from '../../types/scene';
import { extractFilesFromDataTransfer, UNIVERSAL_IMAGE_ACCEPT } from '../../utils/imageImport';
import { runAiBackgroundRemoval } from '../../utils/aiCutout';
import {
  comparePhotoNamesNatural,
  findSimilarPhotoGroups,
  getPhotoEffectiveTime,
} from '../../utils/colorAnalysis';

type SheetFilter = 'user' | 'unused' | 'used' | 'cutout' | 'demo';
type SheetSort = 'name' | 'oldest' | 'newest' | 'orientation' | 'color';

function formatAspectLabel(w: number, h: number): string {
  if (!w || !h) return '1:1';
  const r = w / h;
  if (Math.abs(r - 1) < 0.08) return '1:1';
  if (r > 1.65) return '16:9';
  if (r > 1.38) return '3:2';
  if (r > 1.15) return '4:3';
  if (r < 0.62) return '9:16';
  if (r < 0.72) return '2:3';
  if (r < 0.86) return '3:4';
  return `${r.toFixed(2)}:1`;
}

export const ContactSheetModal: React.FC = () => {
  const show = useStudioStore((s) => s.showContactSheet);
  const setShow = useStudioStore((s) => s.setShowContactSheet);
  const contactSheetMode = useStudioStore((s) => s.contactSheetMode);
  const setContactSheetMode = useStudioStore((s) => s.setContactSheetMode);
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const selectedMediaIds = useStudioStore((s) => s.selectedMediaIds);
  const setSelectedMediaIds = useStudioStore((s) => s.setSelectedMediaIds);
  const clearSelectedMediaIds = useStudioStore((s) => s.clearSelectedMediaIds);
  const uploadUserFiles = useStudioStore((s) => s.uploadUserFiles);
  const uploadProgress = useStudioStore((s) => s.uploadProgress);
  const removeUserMediaBatch = useStudioStore((s) => s.removeUserMediaBatch);
  const rotateMediaAsset = useStudioStore((s) => s.rotateMediaAsset);
  const orientationSuggestions = useStudioStore((s) => s.orientationSuggestions);
  const aiCutoutStatus = useStudioStore((s) => s.aiCutoutStatus);
  const setAiCutoutStatus = useStudioStore((s) => s.setAiCutoutStatus);
  const registerCutoutMedia = useStudioStore((s) => s.registerCutoutMedia);
  const addCutoutElement = useStudioStore((s) => s.addCutoutElement);
  const notify = useStudioStore((s) => s.notify);

  const [filter, setFilter] = useState<SheetFilter>('user');
  const [sortBy, setSortBy] = useState<SheetSort>('name');
  const [columns, setColumns] = useState<number>(5);
  const [anchorId, setAnchorId] = useState<string | null>(null);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [confirmDeleteArmed, setConfirmDeleteArmed] = useState(false);
  const [confirmDeleteSimilarArmed, setConfirmDeleteSimilarArmed] = useState(false);
  const [keptOverrides, setKeptOverrides] = useState<Record<string, string>>({});
  const [isRotatingBatch, setIsRotatingBatch] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const usedMediaIds = useMemo(() => {
    const set = new Set<string>();
    for (const el of project.elements) {
      if (el.kind === 'background' && el.slot?.mediaId) set.add(el.slot.mediaId);
      if (el.kind === 'photoFrame') {
        el.slots.forEach((sl) => {
          if (sl.mediaId) set.add(sl.mediaId);
        });
      }
      if (el.kind === 'cutout' && el.mediaId) set.add(el.mediaId);
    }
    return set;
  }, [project.elements]);

  const allAssets = useMemo(() => Object.values(mediaMap), [mediaMap]);
  const userPhotoAssets = useMemo(() => allAssets.filter((a) => !a.isDemo && !a.isCutout), [allAssets]);
  const similarGroups = useMemo(() => findSimilarPhotoGroups(userPhotoAssets), [userPhotoAssets]);
  const resolvedSimilarGroups = useMemo(() => {
    return similarGroups.map((group) => {
      const overrideId = keptOverrides[group.groupId];
      const keptId =
        overrideId && group.assets.some((a) => a.id === overrideId) ? overrideId : group.bestId;
      const redundantIds = group.assets.filter((a) => a.id !== keptId).map((a) => a.id);
      return { ...group, keptId, redundantIds };
    });
  }, [similarGroups, keptOverrides]);
  const allSimilarRedundantIds = useMemo(
    () => resolvedSimilarGroups.flatMap((g) => g.redundantIds),
    [resolvedSimilarGroups]
  );
  const counts = useMemo(() => {
    let user = 0;
    let unused = 0;
    let used = 0;
    let cutout = 0;
    let demo = 0;
    for (const a of allAssets) {
      if (a.isCutout) {
        cutout++;
      } else if (a.isDemo) {
        demo++;
      } else {
        user++;
        if (usedMediaIds.has(a.id)) used++;
        else unused++;
      }
    }
    return { user, unused, used, cutout, demo };
  }, [allAssets, usedMediaIds]);

  const visibleAssets = useMemo<MediaAsset[]>(() => {
    let list = allAssets.filter((a) => {
      if (filter === 'user') return !a.isDemo && !a.isCutout;
      if (filter === 'unused') return !a.isDemo && !a.isCutout && !usedMediaIds.has(a.id);
      if (filter === 'used') return !a.isDemo && !a.isCutout && usedMediaIds.has(a.id);
      if (filter === 'cutout') return a.isCutout;
      return a.isDemo && !a.isCutout;
    });

    list = [...list];
    if (sortBy === 'name') {
      list.sort((a, b) => comparePhotoNamesNatural(a.name, b.name));
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => getPhotoEffectiveTime(a) - getPhotoEffectiveTime(b) || comparePhotoNamesNatural(a.name, b.name));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => getPhotoEffectiveTime(b) - getPhotoEffectiveTime(a) || comparePhotoNamesNatural(a.name, b.name));
    } else if (sortBy === 'orientation') {
      list.sort((a, b) => a.width / Math.max(1, a.height) - b.width / Math.max(1, b.height));
    } else if (sortBy === 'color') {
      list.sort((a, b) => a.dominantHue - b.dominantHue);
    }
    return list;
  }, [allAssets, filter, sortBy, usedMediaIds]);

  const selectedSet = useMemo(() => new Set(selectedMediaIds), [selectedMediaIds]);
  const selectableVisible = useMemo(() => visibleAssets.filter((a) => !a.isDemo), [visibleAssets]);
  const selectedDeletableIds = useMemo(
    () => selectedMediaIds.filter((id) => mediaMap[id] && !mediaMap[id].isDemo),
    [selectedMediaIds, mediaMap]
  );
  const lightboxPool = useMemo(
    () =>
      contactSheetMode === 'similar'
        ? resolvedSimilarGroups.flatMap((g) => g.assets)
        : visibleAssets,
    [contactSheetMode, resolvedSimilarGroups, visibleAssets]
  );

  // Reset confirmation arm whenever selection or view mode changes
  useEffect(() => {
    setConfirmDeleteArmed(false);
    setConfirmDeleteSimilarArmed(false);
  }, [selectedMediaIds, filter, contactSheetMode, show, similarGroups.length]);

  // Keyboard shortcuts inside Contact Sheet (Ctrl+A, Esc, Delete, Lightbox arrows)
  useEffect(() => {
    if (!show) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (lightboxId) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setLightboxId(null);
          return;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const idx = lightboxPool.findIndex((a) => a.id === lightboxId);
          if (idx >= 0 && lightboxPool.length > 1) {
            const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + lightboxPool.length) % lightboxPool.length;
            setLightboxId(lightboxPool[nextIdx].id);
          }
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedMediaIds(selectableVisible.map((a) => a.id));
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedMediaIds.length > 0) {
          clearSelectedMediaIds();
        } else {
          setShow(false);
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDeletableIds.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        if (confirmDeleteArmed) {
          void handleConfirmBulkDelete();
        } else {
          setConfirmDeleteArmed(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    show,
    lightboxId,
    lightboxPool,
    selectableVisible,
    selectedMediaIds,
    selectedDeletableIds,
    confirmDeleteArmed,
    setSelectedMediaIds,
    clearSelectedMediaIds,
    setShow,
  ]);

  if (!show) return null;

  const handleCardClick = (e: React.MouseEvent, asset: MediaAsset) => {
    if (asset.isDemo) {
      setLightboxId(asset.id);
      return;
    }

    const isMeta = e.ctrlKey || e.metaKey;
    const isShift = e.shiftKey;

    if (isShift && anchorId) {
      const startIdx = visibleAssets.findIndex((a) => a.id === anchorId);
      const endIdx = visibleAssets.findIndex((a) => a.id === asset.id);
      if (startIdx >= 0 && endIdx >= 0) {
        const lo = Math.min(startIdx, endIdx);
        const hi = Math.max(startIdx, endIdx);
        const rangeIds = visibleAssets
          .slice(lo, hi + 1)
          .filter((a) => !a.isDemo)
          .map((a) => a.id);
        if (isMeta) {
          const merged = Array.from(new Set([...selectedMediaIds, ...rangeIds]));
          setSelectedMediaIds(merged);
        } else {
          setSelectedMediaIds(rangeIds);
        }
        return;
      }
    }

    if (isMeta) {
      if (selectedSet.has(asset.id)) {
        setSelectedMediaIds(selectedMediaIds.filter((id) => id !== asset.id));
      } else {
        setSelectedMediaIds([...selectedMediaIds, asset.id]);
      }
      setAnchorId(asset.id);
      return;
    }

    // Normal click: toggle single select (or focus)
    if (selectedMediaIds.length === 1 && selectedMediaIds[0] === asset.id) {
      clearSelectedMediaIds();
      setAnchorId(null);
    } else {
      setSelectedMediaIds([asset.id]);
      setAnchorId(asset.id);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedDeletableIds.length === 0) return;
    if (lightboxId && selectedDeletableIds.includes(lightboxId)) {
      setLightboxId(null);
    }
    await removeUserMediaBatch(selectedDeletableIds);
    setConfirmDeleteArmed(false);
    setAnchorId(null);
  };

  const handleBatchRotate = async (delta: 90 | 270) => {
    const targets = selectedDeletableIds.filter((id) => mediaMap[id] && !mediaMap[id].isCutout);
    if (targets.length === 0 || isRotatingBatch) return;
    setIsRotatingBatch(true);
    try {
      for (const id of targets) {
        await rotateMediaAsset(id, delta);
      }
      notify(`${targets.length} foto diputar ${delta === 90 ? '+90°' : '-90°'}!`, 'success');
    } finally {
      setIsRotatingBatch(false);
    }
  };

  const handleMakeAiCutout = async (asset: MediaAsset) => {
    if (aiCutoutStatus?.busy) return;
    try {
      setAiCutoutStatus({ busy: true, progress: 5, label: 'Memuat model AI lokal...' });
      const { asset: cutoutAsset, blob } = await runAiBackgroundRemoval(asset, (pct, label) => {
        setAiCutoutStatus({ busy: true, progress: pct, label });
      });
      await registerCutoutMedia(cutoutAsset, blob);
      addCutoutElement(cutoutAsset.id);
      notify('Stiker Cutout AI selesai & ditambahkan ke kanvas!', 'success');
    } catch (err) {
      notify(`AI Cutout gagal: ${err instanceof Error ? err.message : 'Coba lagi'}`, 'error');
    } finally {
      setAiCutoutStatus(null);
    }
  };

  const lightboxAsset = lightboxId ? mediaMap[lightboxId] : null;
  const lightboxIndex = lightboxAsset ? lightboxPool.findIndex((a) => a.id === lightboxAsset.id) : -1;

  const handleDeleteAllSimilarRedundant = async () => {
    if (allSimilarRedundantIds.length === 0) return;
    if (lightboxId && allSimilarRedundantIds.includes(lightboxId)) {
      setLightboxId(null);
    }
    const deletedCount = allSimilarRedundantIds.length;
    await removeUserMediaBatch(allSimilarRedundantIds);
    setConfirmDeleteSimilarArmed(false);
    notify(
      `${deletedCount} foto burst/mirip dibersihkan! Tersisa foto tertajam di tiap grup.`,
      'success'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d0e12]/95 backdrop-blur-md flex flex-col text-zinc-100 select-none"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingFiles(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFiles(false);
      }}
      onDrop={async (e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        const files = await extractFilesFromDataTransfer(e.dataTransfer);
        if (files.length > 0) {
          const added = await uploadUserFiles(files);
          if (added > 0) setFilter('user');
        }
      }}
    >
      {/* Top Light Table Header */}
      <div className="px-6 py-3.5 bg-[#14161c] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold tracking-tight text-white">Contact Sheet Light Table</h2>
              <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-amber-300 text-[10px] font-mono font-bold">
                {counts.user} fotoku · {counts.used} dipakai
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Preview luas resolusi tinggi · Ctrl+Klik multi-pilih · Shift+Klik rentang · Ctrl+A pilih semua
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Universal Upload Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 transition shadow"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Foto (HEIC, JPG, PNG, TIFF...)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={UNIVERSAL_IMAGE_ACCEPT}
            multiple
            onChange={async (e) => {
              if (e.target.files?.length) {
                const added = await uploadUserFiles(e.target.files);
                if (added > 0) setFilter('user');
              }
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* Grid Thumbnail Size Slider */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px]">
            <span className="text-zinc-400 font-semibold">Ukuran</span>
            <input
              type="range"
              min={3}
              max={8}
              step={1}
              value={11 - columns}
              onChange={(e) => setColumns(11 - Number(e.target.value))}
              className="w-20 accent-amber-400 cursor-pointer"
              title="Ubah ukuran preview thumbnail"
            />
            <span className="font-mono text-amber-300 w-9 text-right">{columns} kol</span>
          </div>

          <button
            type="button"
            onClick={() => setShow(false)}
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition"
            title="Tutup Light Table (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter + Sort + Desktop Multi-Select Action Bar */}
      <div className="px-6 py-2.5 bg-[#111318] border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Left: Mode Switch + Filter Pills & Sort */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-zinc-900 rounded-lg p-0.5 border border-zinc-800 text-[11px] font-bold">
            {(
              [
                ['user', `Fotoku (${counts.user})`],
                ['unused', `Belum Dipakai (${counts.unused})`],
                ['used', `Dipakai (${counts.used})`],
                ['cutout', `Cutout (${counts.cutout})`],
                ['demo', `Demo (${counts.demo})`],
              ] as Array<[SheetFilter, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setContactSheetMode('grid');
                  setFilter(k);
                  setAnchorId(null);
                }}
                className={`px-2.5 py-1 rounded-md transition ${
                  contactSheetMode === 'grid' && filter === k
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setContactSheetMode(contactSheetMode === 'similar' ? 'grid' : 'similar')
            }
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${
              contactSheetMode === 'similar'
                ? 'bg-amber-400 text-zinc-950 border-amber-300 shadow'
                : similarGroups.length > 0
                  ? 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/50 text-amber-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-400'
            }`}
            title="Kelompokkan otomatis foto burst atau angle mirip secara lokal agar mudah dipilih yang terbaik"
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Saring Mirip ({similarGroups.length})</span>
          </button>

          {contactSheetMode === 'grid' && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SheetSort)}
              aria-label="Urutkan Foto"
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-200 focus:outline-none focus:border-amber-400"
            >
              <option value="name">Urut: Nama File A–Z (Persis Folder)</option>
              <option value="oldest">Urut: Waktu Foto (Terlama→Terbaru)</option>
              <option value="newest">Urut: Waktu Foto (Terbaru→Terlama)</option>
              <option value="orientation">Urut: Portrait → Landscape</option>
              <option value="color">Urut: Harmoni Warna</option>
            </select>
          )}
        </div>

        {/* Right: Multi-Select & Bulk Operations (or 1-Click Similar Burst Clean) */}
        <div className="flex items-center gap-2 flex-wrap">
          {contactSheetMode === 'similar' ? (
            allSimilarRedundantIds.length > 0 && (
              confirmDeleteSimilarArmed ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleDeleteAllSimilarRedundant()}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Yakin Hapus {allSimilarRedundantIds.length} Foto Dobel?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSimilarArmed(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-[11px] font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSimilarArmed(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-200 text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Semua Sisa Mirip ({allSimilarRedundantIds.length})
                </button>
              )
            )
          ) : (
            <>
              {selectableVisible.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedDeletableIds.length === selectableVisible.length) {
                        clearSelectedMediaIds();
                      } else {
                        setSelectedMediaIds(selectableVisible.map((a) => a.id));
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center gap-1.5 transition"
                  >
                    {selectedDeletableIds.length === selectableVisible.length ? (
                      <CheckSquare className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                    {selectedDeletableIds.length === selectableVisible.length
                      ? 'Batal Pilih Semua'
                      : `Pilih Semua (${selectableVisible.length})`}
                  </button>

                  {filter === 'user' && counts.unused > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMediaIds(
                          visibleAssets.filter((a) => !a.isDemo && !usedMediaIds.has(a.id)).map((a) => a.id)
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-300 transition"
                    >
                      Pilih Belum Dipakai ({counts.unused})
                    </button>
                  )}
                </>
              )}

              {selectedDeletableIds.length > 0 && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-800">
                  <span className="px-2 py-1 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-extrabold font-mono">
                    {selectedDeletableIds.length} dipilih
                  </span>

                  <button
                    type="button"
                    disabled={isRotatingBatch}
                    onClick={() => void handleBatchRotate(270)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 disabled:opacity-40"
                    title="Putar semua foto terpilih -90° (Kiri)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isRotatingBatch}
                    onClick={() => void handleBatchRotate(90)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 disabled:opacity-40"
                    title="Putar semua foto terpilih +90° (Kanan)"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>

                  {confirmDeleteArmed ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleConfirmBulkDelete()}
                        className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Yakin Hapus {selectedDeletableIds.length} Foto?
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteArmed(false)}
                        className="px-2 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-[11px] font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteArmed(true)}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-200 text-[11px] font-extrabold flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Terpilih ({selectedDeletableIds.length})
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Live Universal Upload Progress Banner */}
      {uploadProgress?.active && (
        <div className="px-6 py-2 bg-amber-400/10 border-b border-amber-400/30 flex items-center gap-3 text-xs text-amber-200 shrink-0">
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-amber-300" />
          <span className="font-semibold truncate flex-1">{uploadProgress.label}</span>
          <span className="font-mono font-bold shrink-0">
            {uploadProgress.current}/{uploadProgress.total}
          </span>
          <div className="w-40 h-1.5 rounded-full bg-zinc-800 overflow-hidden shrink-0">
            <div
              className="h-full bg-amber-400 transition-all duration-150"
              style={{
                width: `${Math.round((uploadProgress.current / Math.max(1, uploadProgress.total)) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Main Scrollable Light Table Grid */}
      <div className="flex-1 overflow-y-auto p-6 relative">
        {isDraggingFiles && (
          <div className="fixed inset-6 z-40 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-400/10 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none">
            <Upload className="w-10 h-10 text-amber-300 mb-2" />
            <div className="text-lg font-extrabold text-amber-200">Lepaskan Folder / Foto di Sini</div>
            <div className="text-xs text-zinc-300 mt-1">Mendukung JPG, PNG, HEIC/HEIF iPhone, WebP, AVIF, TIFF, BMP, GIF, SVG</div>
          </div>
        )}

        {contactSheetMode === 'similar' ? (
          resolvedSimilarGroups.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 py-16">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="text-base font-bold text-zinc-100">
                Tidak ada foto dobel atau burst mirip terdeteksi
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Seluruh galeri fotomu sudah variatif secara visual. Aktifkan opsi Anti-Kluster di sidebar kiri agar foto dengan suasana dekat tetap tersebar rapi lintas slide.
              </p>
              <button
                type="button"
                onClick={() => setContactSheetMode('grid')}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-zinc-100 transition cursor-pointer"
              >
                Kembali ke Semua Foto
              </button>
            </div>
          ) : (
            <div className="space-y-5 max-w-7xl mx-auto">
              <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100">
                <div className="space-y-0.5">
                  <div className="font-extrabold text-amber-200">
                    Terdeteksi {resolvedSimilarGroups.length} grup foto mirip ({allSimilarRedundantIds.length} foto dobel/burst)
                  </div>
                  <div className="text-[11px] text-amber-100/80">
                    Foto paling tajam & beresolusi tertinggi otomatis ditandai <strong className="text-emerald-300">Terbaik (Disimpan)</strong>. Klik foto lain dalam grup untuk mengganti pilihan, lalu hapus sisanya dalam 1 klik.
                  </div>
                </div>
              </div>

              {resolvedSimilarGroups.map((group, gIdx) => (
                <div
                  key={group.groupId}
                  className="rounded-2xl bg-[#15171e] border border-zinc-800/90 overflow-hidden shadow-lg"
                >
                  <div className="px-4 py-2.5 bg-[#191c24] border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10.5px] font-mono font-extrabold">
                        GRUP #{gIdx + 1}
                      </span>
                      <span className="text-xs font-bold text-zinc-200">
                        {group.assets.length} foto mirip · 1 disimpan, {group.redundantIds.length} dobel
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeUserMediaBatch(group.redundantIds)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus {group.redundantIds.length} Sisa di Grup Ini
                    </button>
                  </div>

                  <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {group.assets.map((asset) => {
                      const isKept = asset.id === group.keptId;
                      const isAutoBest = asset.id === group.bestId;
                      const isUsed = usedMediaIds.has(asset.id);
                      return (
                        <div
                          key={asset.id}
                          onClick={() =>
                            setKeptOverrides((prev) => ({
                              ...prev,
                              [group.groupId]: asset.id,
                            }))
                          }
                          onDoubleClick={() => setLightboxId(asset.id)}
                          className={`group relative rounded-xl overflow-hidden bg-[#101218] border transition cursor-pointer flex flex-col ${
                            isKept
                              ? 'border-emerald-400 ring-2 ring-emerald-400/55 shadow-lg shadow-emerald-500/10'
                              : 'border-rose-500/35 hover:border-amber-400/70 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div className="relative aspect-[4/3] bg-[#0b0d11] overflow-hidden flex items-center justify-center">
                            <img
                              src={asset.url}
                              alt={asset.name}
                              loading="lazy"
                              className="w-full h-full object-contain"
                            />

                            <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap">
                              {isKept ? (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-400 text-zinc-950 text-[10px] font-extrabold inline-flex items-center gap-1 shadow">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  {isAutoBest ? 'Terbaik (Disimpan)' : 'Dipilih (Disimpan)'}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md bg-rose-500/90 text-white text-[10px] font-bold shadow">
                                  Sisa Burst
                                </span>
                              )}
                              {isUsed && (
                                <span className="px-1.5 py-0.5 rounded bg-zinc-950/80 border border-emerald-400/50 text-emerald-300 text-[9px] font-bold">
                                  Di Kanvas
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightboxId(asset.id);
                              }}
                              title="Perbesar Lightbox"
                              className="absolute top-2 right-2 p-1.5 rounded-md bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 opacity-0 group-hover:opacity-100 transition"
                            >
                              <Expand className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="px-2.5 py-2 bg-[#161820] border-t border-zinc-800/80 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-zinc-200 truncate" title={asset.name}>
                                {asset.name}
                              </div>
                              <div className="text-[9.5px] font-mono text-zinc-400 flex items-center gap-1.5 mt-0.5">
                                <span>{asset.width}×{asset.height}</span>
                                {asset.sharpnessScore !== undefined && (
                                  <>
                                    <span>·</span>
                                    <span>tajam {Math.round(asset.sharpnessScore)}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {!isKept && (
                              <span className="text-[10px] font-bold text-amber-300 shrink-0">
                                Pilih ini
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : visibleAssets.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 py-16">
            <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500">
              <LayoutGrid className="w-7 h-7" />
            </div>
            <div className="text-base font-bold text-zinc-200">
              {filter === 'user'
                ? 'Belum ada foto milikmu di Contact Sheet'
                : filter === 'unused'
                  ? 'Semua fotomu sudah terpasang di kanvas!'
                  : filter === 'used'
                    ? 'Belum ada foto yang terpasang di kanvas'
                    : filter === 'cutout'
                      ? 'Belum ada stiker Cutout AI'
                      : 'Tidak ada foto demo'}
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Tarik satu folder penuh (termasuk file .HEIC iPhone) langsung ke jendela ini atau klik tombol Upload di atas.
            </p>
          </div>
        ) : (
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {visibleAssets.map((asset) => {
              const isSelected = selectedSet.has(asset.id);
              const isUsed = usedMediaIds.has(asset.id);
              const rotSug = orientationSuggestions[asset.id]?.rotation ?? 0;
              return (
                <div
                  key={asset.id}
                  onClick={(e) => handleCardClick(e, asset)}
                  onDoubleClick={() => setLightboxId(asset.id)}
                  className={`group relative rounded-xl overflow-hidden bg-[#171920] border transition cursor-pointer flex flex-col ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/10'
                      : 'border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  {/* Image Preview Box */}
                  <div className="relative aspect-[4/3] bg-[#0e1015] overflow-hidden flex items-center justify-center">
                    <img
                      src={asset.url}
                      alt={asset.name}
                      loading="lazy"
                      className={`w-full h-full ${
                        asset.isCutout ? 'object-contain p-3' : 'object-contain'
                      }`}
                    />

                    {/* Top-Left Selection Checkbox & Used Badge */}
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      {!asset.isDemo && (
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border text-[10px] font-black transition ${
                            isSelected
                              ? 'bg-amber-400 border-amber-300 text-zinc-950'
                              : 'bg-black/55 border-white/35 text-transparent group-hover:text-white/70'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {isUsed && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/90 text-zinc-950 text-[9px] font-extrabold shadow">
                          Dipakai
                        </span>
                      )}
                    </div>

                    {/* Top-Right Quick Actions on Hover */}
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxId(asset.id);
                        }}
                        title="Perbesar Lightbox"
                        className="p-1.5 rounded-md bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 transition"
                      >
                        <Expand className="w-3.5 h-3.5" />
                      </button>
                      {!asset.isDemo && !asset.isCutout && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void rotateMediaAsset(asset.id, 90);
                          }}
                          title="Putar +90°"
                          className="p-1.5 rounded-md bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 transition"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {!asset.isDemo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void removeUserMediaBatch([asset.id]);
                          }}
                          title="Hapus Foto Ini"
                          className="p-1.5 rounded-md bg-black/75 hover:bg-rose-500 text-white transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Orientation Flag Badge */}
                    {!asset.isDemo && !asset.isCutout && rotSug !== 0 && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-amber-400 text-zinc-950 text-[9px] font-extrabold shadow">
                        {rotSug === 270 ? '-90°' : `+${rotSug}°`}
                      </span>
                    )}
                  </div>

                  {/* Contact Sheet Filmstrip Metadata Footer */}
                  <div className="px-2.5 py-2 bg-[#161820] border-t border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-zinc-200 truncate" title={asset.name}>
                        {asset.name}
                      </div>
                      <div className="text-[9.5px] font-mono text-zinc-400 flex items-center gap-1.5 mt-0.5">
                        <span>{formatAspectLabel(asset.width, asset.height)}</span>
                        <span>·</span>
                        <span>
                          {asset.width}×{asset.height}
                        </span>
                      </div>
                    </div>
                    {!asset.isCutout && (
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: asset.dominantHex }}
                        title={asset.dominantHex}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* High-Res Lightbox Sub-Overlay */}
      {lightboxAsset && (
        <div
          className="fixed inset-0 z-60 bg-black/92 backdrop-blur-md flex flex-col"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="px-6 py-3 flex items-center justify-between border-b border-zinc-800/80 bg-[#121318]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs font-mono text-amber-300 font-bold">
                {lightboxIndex + 1} / {lightboxPool.length}
              </span>
              <span className="text-sm font-bold text-white truncate">{lightboxAsset.name}</span>
              <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-300 shrink-0">
                {lightboxAsset.width}×{lightboxAsset.height} ({formatAspectLabel(lightboxAsset.width, lightboxAsset.height)})
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!lightboxAsset.isDemo && !lightboxAsset.isCutout && (
                <>
                  <button
                    type="button"
                    onClick={() => void rotateMediaAsset(lightboxAsset.id, 270)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-100 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-300" /> -90°
                  </button>
                  <button
                    type="button"
                    onClick={() => void rotateMediaAsset(lightboxAsset.id, 90)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-100 flex items-center gap-1"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-amber-300" /> +90°
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(aiCutoutStatus?.busy)}
                    onClick={() => void handleMakeAiCutout(lightboxAsset)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-xs font-bold text-sky-200 flex items-center gap-1 disabled:opacity-40"
                  >
                    <Scissors className="w-3.5 h-3.5" /> AI Cutout
                  </button>
                </>
              )}
              {!lightboxAsset.isDemo && (
                <button
                  type="button"
                  onClick={async () => {
                    const nextAsset = lightboxPool[lightboxIndex + 1] ?? lightboxPool[lightboxIndex - 1] ?? null;
                    await removeUserMediaBatch([lightboxAsset.id]);
                    setLightboxId(nextAsset ? nextAsset.id : null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxId(null)}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center relative p-8 min-h-0" onClick={() => setLightboxId(null)}>
            {lightboxPool.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const prev = (lightboxIndex - 1 + lightboxPool.length) % lightboxPool.length;
                  setLightboxId(lightboxPool[prev].id);
                }}
                className="absolute left-6 p-3 rounded-full bg-zinc-900/90 hover:bg-amber-400 text-white hover:text-zinc-950 border border-zinc-700 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={lightboxAsset.url}
              alt={lightboxAsset.name}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-white/10"
            />

            {lightboxPool.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const next = (lightboxIndex + 1) % lightboxPool.length;
                  setLightboxId(lightboxPool[next].id);
                }}
                className="absolute right-6 p-3 rounded-full bg-zinc-900/90 hover:bg-amber-400 text-white hover:text-zinc-950 border border-zinc-700 transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
