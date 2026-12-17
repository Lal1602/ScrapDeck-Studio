import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Frame,
  ImagePlus,
  Loader2,
  Maximize2,
  Palette,
  RotateCcw,
  RotateCw,
  ScanEye,
  Scissors,
  Shuffle,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { LeftTab, useStudioStore } from '../../store/useStudioStore';
import { THEME_LIST } from '../../templates/themes';
import { PhotoFrameVariant, StickerVariant, TextVariant, WidgetVariant } from '../../types/scene';
import { runAiBackgroundRemoval } from '../../utils/aiCutout';

const FRAME_ITEMS: Array<{ variant: PhotoFrameVariant; label: string; badge: string }> = [
  { variant: 'polaroid', label: 'Polaroid + Tape', badge: '1 foto' },
  { variant: 'torn-photo', label: 'Foto Kertas Sobek', badge: '1 foto' },
  { variant: 'mini-grid', label: 'Mini-Grid 2×2', badge: '4 foto' },
  { variant: 'photobooth', label: 'Photobooth 4-Cut', badge: '4 foto' },
  { variant: 'filmstrip', label: '35mm Filmstrip', badge: '4 foto' },
  { variant: 'macos-window', label: 'macOS Galeri', badge: '5 foto' },
  { variant: 'spiral-notebook', label: 'Buku Spiral Lintas', badge: '4 foto' },
  { variant: 'phone-mockup', label: 'HP Camera Roll', badge: '4 foto' },
  { variant: 'digicam', label: 'Digicam LCD', badge: '1 foto' },
  { variant: 'airdrop', label: 'AirDrop Popup', badge: '1 foto' },
  { variant: 'postage-stamp', label: 'Prangko Foto', badge: '1 foto' },
  { variant: 'postcard', label: 'Postcard Vintage', badge: '1 foto' },
  { variant: 'airplane-window', label: 'Jendela Pesawat', badge: '1 foto' },
  { variant: 'crt-monitor', label: 'Retro CRT Monitor', badge: '1 foto' },
  { variant: 'plain-rounded', label: 'Kartu Border', badge: '1 foto' },
];

const WIDGET_ITEMS: Array<{ variant: WidgetVariant; label: string; desc: string }> = [
  { variant: 'book-quote', label: 'Sobekan Kutipan Buku', desc: 'Kertas robek vintage + quote' },
  { variant: 'starburst-badge', label: 'Badge Kertas Starburst', desc: 'Potongan bintang bergerigi' },
  { variant: 'micro-callout', label: 'Micro-Caption + Panah', desc: 'Label kecil + panah tunjuk' },
  { variant: 'macos-dock', label: 'macOS Floating Dock', desc: 'Dock kaca ala Snapcore' },
  { variant: 'camera-hud', label: 'Camera Viewfinder HUD', desc: 'Bar 0.5× 1× 2× + shutter' },
  { variant: 'ios-pill', label: 'iOS Focus / Status Pill', desc: 'DND / Photo Saved / Lokasi' },
  { variant: 'spotify', label: 'Spotify Now Playing', desc: 'Kartu lagu dark glass' },
  { variant: 'imessage', label: 'Chat iMessage', desc: 'Balon chat Apple' },
  { variant: 'receipt', label: 'Struk + Binder Clip', desc: 'Daftar momen & barcode' },
  { variant: 'ticket-stub', label: 'Boarding Pass Archive', desc: 'Tiket memori editorial' },
  { variant: 'sticky-note', label: 'Archive Memo', desc: 'Catatan tempel netral' },
];

const TEXT_ITEMS: Array<{ variant: TextVariant; label: string; sample: string }> = [
  { variant: 'curved-arch', label: 'Teks Lengkung Arch', sample: 'UNTIL WE MEET...' },
  { variant: 'hollow-chalk', label: 'Huruf Kapur Hollow', sample: 'GET BUSY LIVING' },
  { variant: 'outlined-bubble', label: 'Street Display Bold', sample: 'ONE DAY FUN' },
  { variant: 'ransom-note', label: 'Ransom-Note Editorial', sample: 'PHOTO DUMP' },
  { variant: 'standard', label: 'Headline Editorial', sample: 'CORE MEMO' },
  { variant: 'highlighter', label: 'Street Dark Strip', sample: 'OUTSIDE · 16:40' },
  { variant: 'tape-label', label: 'Dymo Tape Label', sample: 'ARCHIVE #2026' },
];

const INDIE_ART_ITEMS: Array<{ variant: StickerVariant; label: string }> = [
  { variant: 'art-oneline-face', label: 'Wajah 1-Garis Abstrak' },
  { variant: 'art-pointing-hand', label: 'Tangan Tunjuk Zine' },
  { variant: 'art-peace-hand', label: 'Tangan Peace Sketsa' },
  { variant: 'art-walking-figure', label: 'Figur Jalan 1-Garis' },
  { variant: 'art-abstract-eye', label: 'Mata Editorial Indie' },
  { variant: 'art-star-walker', label: 'Bintang Jalan Santai' },
  { variant: 'art-crescent-grin', label: 'Bulan Sabit Nyengir' },
  { variant: 'mascot-oneline-cat', label: 'Kucing 1-Garis Santai' },
  { variant: 'mascot-long-dog', label: 'Long-Dog Lintas Slide' },
  { variant: 'mascot-camera-ghost', label: 'Hantu Kamera Vintage' },
  { variant: 'mascot-perched-bird', label: 'Burung Bertengger' },
  { variant: 'mascot-headphone-cloud', label: 'Awan Headphone' },
];

const DOODLE_MARK_ITEMS: Array<{ variant: StickerVariant; label: string }> = [
  { variant: 'wavy-contour', label: 'Garis Kontur Siluet' },
  { variant: 'chalk-rays', label: 'Berkas Sinar Kapur' },
  { variant: 'chalk-spiral', label: 'Coretan Spiral @' },
  { variant: 'chalk-question', label: 'Spidol ?! & !!' },
  { variant: 'organic-blob-outline', label: 'Outline Blob Kapur' },
  { variant: 'mini-crown', label: 'Mahkota Tinta Tipis' },
  { variant: 'dotted-star-trail', label: 'Jejak Bintang Lengkung' },
  { variant: 'wind-puffs', label: 'Garis Angin & Energi' },
  { variant: 'arrow-curve', label: 'Panah Ink Tipis' },
  { variant: 'star-doodle', label: 'Bintang Kapur' },
  { variant: 'sparkle', label: 'Sparkle 4-Point' },
  { variant: 'swirl', label: 'Coretan Swirl' },
  { variant: 'exclamation', label: 'Aksen Burst ///' },
];

const PROP_ACCESSORY_ITEMS: Array<{ variant: StickerVariant; label: string }> = [
  { variant: 'brass-clip', label: 'Klip Kuningan Brass' },
  { variant: 'washi-tape', label: 'Selotip Frosted' },
  { variant: 'focus-bracket', label: 'Focus Reticle [+]' },
  { variant: 'date-stamp', label: "Film Date '26 12 16" },
  { variant: 'barcode-tag', label: 'Barcode Archive' },
  { variant: 'thought-bubble', label: 'Thought Bubble' },
  { variant: 'paper-clip', label: 'Paper Clip Silver' },
  { variant: 'binder-clip', label: 'Binder Clip Hitam' },
  { variant: 'checker-strip', label: 'Pita Kotak Editorial' },
  { variant: 'grid-patch', label: 'Grid Patch' },
];

export const LeftSidebar: React.FC = () => {
  const activeLeftTab = useStudioStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useStudioStore((s) => s.setActiveLeftTab);
  const project = useStudioStore((s) => s.project);
  const mediaMap = useStudioStore((s) => s.mediaMap);
  const aiCutoutStatus = useStudioStore((s) => s.aiCutoutStatus);
  const orientationSuggestions = useStudioStore((s) => s.orientationSuggestions);
  const isScanningOrientation = useStudioStore((s) => s.isScanningOrientation);
  const keepScenicBackgrounds = useStudioStore((s) => s.keepScenicBackgrounds);

  const uploadUserFiles = useStudioStore((s) => s.uploadUserFiles);
  const removeUserMedia = useStudioStore((s) => s.removeUserMedia);
  const rotateMediaAsset = useStudioStore((s) => s.rotateMediaAsset);
  const setShowOrientationModal = useStudioStore((s) => s.setShowOrientationModal);
  const setKeepScenicBackgrounds = useStudioStore((s) => s.setKeepScenicBackgrounds);
  const fitSlotsToUserPhotos = useStudioStore((s) => s.fitSlotsToUserPhotos);
  const autoFitFramesToPhotos = useStudioStore((s) => s.autoFitFramesToPhotos);
  const setAllSlotsFitMode = useStudioStore((s) => s.setAllSlotsFitMode);
  const smartAutoFill = useStudioStore((s) => s.smartAutoFill);
  const clearAllPhotoSlots = useStudioStore((s) => s.clearAllPhotoSlots);
  const restoreDemoPhotos = useStudioStore((s) => s.restoreDemoPhotos);
  const switchTheme = useStudioStore((s) => s.switchTheme);
  const addPhotoFrame = useStudioStore((s) => s.addPhotoFrame);
  const addWidget = useStudioStore((s) => s.addWidget);
  const addText = useStudioStore((s) => s.addText);
  const addSticker = useStudioStore((s) => s.addSticker);
  const addCutoutElement = useStudioStore((s) => s.addCutoutElement);
  const registerCutoutMedia = useStudioStore((s) => s.registerCutoutMedia);
  const setAiCutoutStatus = useStudioStore((s) => s.setAiCutoutStatus);
  const notify = useStudioStore((s) => s.notify);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [binFilter, setBinFilter] = useState<'user' | 'unused' | 'cutout' | 'demo'>('user');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Track which mediaIds are currently placed on canvas
  const usedMediaIds = useMemo(() => {
    const set = new Set<string>();
    for (const el of project.elements) {
      if (el.kind === 'background' && el.slot?.mediaId) set.add(el.slot.mediaId);
      if (el.kind === 'photoFrame') {
        el.slots.forEach((s) => {
          if (s.mediaId) set.add(s.mediaId);
        });
      }
      if (el.kind === 'cutout' && el.mediaId) set.add(el.mediaId);
    }
    return set;
  }, [project.elements]);

  const allAssets = useMemo(() => Object.values(mediaMap), [mediaMap]);
  const userPhotoCount = useMemo(() => allAssets.filter((a) => !a.isDemo && !a.isCutout).length, [allAssets]);
  const flaggedOrientationCount = useMemo(
    () =>
      Object.entries(orientationSuggestions).filter(
        ([id, sug]) => sug.rotation !== 0 && Boolean(mediaMap[id]) && !mediaMap[id].isDemo
      ).length,
    [orientationSuggestions, mediaMap]
  );

  const filteredAssets = useMemo(() => {
    if (binFilter === 'user') return allAssets.filter((a) => !a.isDemo && !a.isCutout);
    if (binFilter === 'unused') return allAssets.filter((a) => !a.isDemo && !a.isCutout && !usedMediaIds.has(a.id));
    if (binFilter === 'cutout') return allAssets.filter((a) => a.isCutout);
    return allAssets.filter((a) => a.isDemo && !a.isCutout);
  }, [allAssets, binFilter, usedMediaIds]);

  const handleFilesSelected = async (files: FileList | File[]) => {
    const count = await uploadUserFiles(files);
    if (count > 0) {
      setBinFilter('user');
    }
  };

  const handleMakeAiCutout = async (mediaId: string) => {
    const asset = mediaMap[mediaId];
    if (!asset || aiCutoutStatus?.busy) return;
    try {
      setAiCutoutStatus({ busy: true, progress: 5, label: 'Memuat model AI lokal...' });
      const { asset: cutoutAsset, blob } = await runAiBackgroundRemoval(asset, (pct, label) => {
        setAiCutoutStatus({ busy: true, progress: pct, label });
      });
      await registerCutoutMedia(cutoutAsset, blob);
      addCutoutElement(cutoutAsset.id);
      setBinFilter('cutout');
      notify('Stiker Cutout AI selesai & ditambahkan ke kanvas!', 'success');
    } catch (err) {
      notify(
        `AI Cutout gagal (${err instanceof Error ? err.message : 'cek koneksi pertama untuk unduh model WASM'}). Kamu tetap bisa pakai Crop Bentuk Bebas di Inspector!`,
        'error'
      );
    } finally {
      setAiCutoutStatus(null);
    }
  };

  const tabs: Array<{ id: LeftTab; label: string; icon: React.ReactNode }> = [
    { id: 'photos', label: 'Foto', icon: <ImagePlus className="w-4 h-4" /> },
    { id: 'themes', label: 'Tema', icon: <Palette className="w-4 h-4" /> },
    { id: 'frames', label: 'Frame', icon: <Frame className="w-4 h-4" /> },
    { id: 'widgets', label: 'Teks', icon: <Type className="w-4 h-4" /> },
    { id: 'stickers', label: 'Stiker', icon: <Sticker className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-[310px] bg-[#16181e] border-r border-zinc-800/90 flex h-full shrink-0 z-20 select-none">
      {/* Slim Vertical Tab Rail */}
      <nav className="w-[62px] bg-[#121318] border-r border-zinc-800/80 flex flex-col items-center py-3 gap-1.5 shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveLeftTab(tab.id)}
            className={`w-12 py-2.5 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
              activeLeftTab === tab.id
                ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Drawer Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* TAB 1: BULK PHOTO BIN + SMART AUTO-FILL */}
        {activeLeftTab === 'photos' && (
          <div className="flex-1 flex flex-col min-h-0 p-3 gap-3">
            {/* Bulk Drop Zone */}
            <div
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('Files')) {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }
              }}
              onDragLeave={() => setIsDraggingFiles(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFiles(false);
                if (e.dataTransfer.files?.length) {
                  handleFilesSelected(e.dataTransfer.files);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-3.5 text-center cursor-pointer transition ${
                isDraggingFiles
                  ? 'border-amber-400 bg-amber-400/15'
                  : 'border-zinc-700 hover:border-amber-400/70 bg-zinc-900/70'
              }`}
            >
              <Upload className="w-5 h-5 mx-auto text-amber-300 mb-1" />
              <div className="text-xs font-bold text-zinc-100">Drop 80–100+ Foto Sekaligus</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Klik atau tarik folder/foto (JPG, PNG, WebP)
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {/* Smart Auto-Fill Action Box */}
            <div className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-200 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-amber-300" />
                  Smart Auto-Fill ({userPhotoCount} foto)
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {userPhotoCount > 0 && (
                  <button
                    type="button"
                    onClick={() => fitSlotsToUserPhotos('ratio-fit')}
                    className="w-full py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-zinc-950 text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm"
                    title="Otomatis tata ulang anti-tumpuk + pas-kan jumlah slot & rasio frame ke seluruh fotomu"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Muat & Auto-Fit {userPhotoCount} Fotoku
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => smartAutoFill('ratio-fit')}
                  className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 ${
                    userPhotoCount > 0
                      ? 'bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-400/40'
                      : 'bg-amber-400 hover:bg-amber-300 text-zinc-950'
                  }`}
                  title="Cocokkan foto portrait ke slot portrait & landscape ke slot landscape agar tidak terpotong"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Otomatis Fit: Cocokkan Rasio
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => smartAutoFill('chronological')}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-semibold transition flex items-center justify-center gap-1"
                    title="Urut kronologis sesuai waktu/nama foto"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    Kronologis
                  </button>
                  <button
                    type="button"
                    onClick={() => smartAutoFill('color-harmony')}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-semibold transition flex items-center justify-center gap-1"
                    title="Mengurutkan foto otomatis berdasarkan transisi warna sinematik!"
                  >
                    <Palette className="w-3 h-3 text-rose-400" />
                    Harmoni Warna
                  </button>
                </div>

                {/* Global Auto-Fit Frame Dimensions & Fit Utuh (No Crop) Controls */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => autoFitFramesToPhotos()}
                    className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    title="Sesuaikan otomatis dimensi Polaroid/Torn/Prangko ke rasio asli fotonya tanpa menumpuk"
                  >
                    <Maximize2 className="w-3 h-3 shrink-0" />
                    Pas-kan Bingkai
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const frames = project.elements.filter((e) => e.kind === 'photoFrame');
                      const containCount = frames.reduce(
                        (acc, f) => acc + f.slots.filter((sl) => sl.fitMode === 'contain').length,
                        0
                      );
                      const totalCount = frames.reduce((acc, f) => acc + f.slots.length, 0);
                      setAllSlotsFitMode(containCount > totalCount / 2 ? 'cover' : 'contain');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    title="Toggle semua slot antara Fit Utuh (tanpa crop sama sekali) vs Isi Penuh (Cover)"
                  >
                    <Shuffle className="w-3 h-3 text-sky-400 shrink-0" />
                    Fit Utuh / Cover
                  </button>
                </div>

                {/* Lock Scenic Demo Backgrounds Toggle */}
                <label
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-zinc-950/75 border border-zinc-800 text-[10.5px] text-zinc-200 cursor-pointer select-none"
                  title="Jika dicentang, background pemandangan demo tetap terpasang & fotomu hanya mengisi frame foto depan"
                >
                  <input
                    type="checkbox"
                    checked={keepScenicBackgrounds}
                    onChange={(e) => setKeepScenicBackgrounds(e.target.checked)}
                    className="accent-sky-400 shrink-0"
                  />
                  <span className="leading-tight">Pertahankan Background Pemandangan</span>
                </label>
              </div>
              {/* Auto-Orientation Review & Fix Button */}
              <button
                type="button"
                disabled={userPhotoCount === 0}
                onClick={() => setShowOrientationModal(true)}
                className={`w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-bold flex items-center justify-between gap-1.5 transition disabled:opacity-40 ${
                  flaggedOrientationCount > 0
                    ? 'bg-amber-400/20 hover:bg-amber-400/30 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-800/80 hover:bg-zinc-800 border-zinc-700/80 text-sky-300'
                }`}
                title="Deteksi & luruskan foto-foto yang terputar ±90° / 180° (EXIF + Lokal + Gemini AI)"
              >
                <span className="flex items-center gap-1.5 truncate">
                  {isScanningOrientation ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <ScanEye className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {isScanningOrientation
                      ? 'Mendeteksi orientasi...'
                      : flaggedOrientationCount > 0
                        ? `Review ${flaggedOrientationCount} Foto Miring`
                        : 'Auto-Luruskan Foto (±90°)'}
                  </span>
                </span>
                {flaggedOrientationCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9.5px] font-extrabold shrink-0">
                    {flaggedOrientationCount}
                  </span>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 border-t border-zinc-800/80 gap-1.5">
                <button
                  type="button"
                  onClick={clearAllPhotoSlots}
                  title="Tampilkan slot editorial blueprint bernomor (tanpa foto dummy)"
                  className="flex-1 py-1 rounded bg-zinc-800/70 hover:bg-zinc-700 text-[10px] font-semibold text-zinc-300 flex items-center justify-center gap-1"
                >
                  <Eraser className="w-3 h-3" /> Mode Blueprint
                </button>
                <button
                  type="button"
                  onClick={restoreDemoPhotos}
                  title="Tampilkan foto fotografi nyata bawaan"
                  className="flex-1 py-1 rounded bg-zinc-800/70 hover:bg-zinc-700 text-[10px] font-semibold text-zinc-300"
                >
                  Foto Demo Asli
                </button>
              </div>
            </div>

            {/* AI Cutout Progress Banner */}
            {aiCutoutStatus?.busy && (
              <div className="rounded-lg bg-sky-500/15 border border-sky-400/40 p-2.5 text-[11px] text-sky-200 space-y-1.5">
                <div className="flex justify-between font-semibold">
                  <span>✂️ {aiCutoutStatus.label}</span>
                  <span>{Math.round(aiCutoutStatus.progress)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-200"
                    style={{ width: `${aiCutoutStatus.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Bin Sub-Filter Pills */}
            <div className="grid grid-cols-4 gap-1 text-[10px] font-semibold">
              {(
                [
                  ['user', 'Fotoku'],
                  ['unused', 'Belum'],
                  ['cutout', 'Cutout'],
                  ['demo', 'Demo'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBinFilter(key)}
                  className={`py-1 rounded-md transition ${
                    binFilter === key
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Scrollable Photo Thumbnail Grid */}
            <div className="flex-1 overflow-y-auto pr-0.5">
              {filteredAssets.length === 0 ? (
                <div className="text-center py-8 px-3 text-xs text-zinc-500 space-y-2">
                  <p>
                    {binFilter === 'user'
                      ? 'Belum ada foto milikmu. Drop puluhan foto ke kotak di atas untuk mulai!'
                      : binFilter === 'unused'
                        ? 'Semua fotomu sudah terpakai di kanvas!'
                        : 'Belum ada stiker cutout. Klik ikon gunting ✂️ pada foto mana pun untuk bikin stiker pop-out!'}
                  </p>
                  {binFilter === 'user' && (
                    <button
                      type="button"
                      onClick={() => setBinFilter('demo')}
                      className="text-amber-300 underline font-semibold"
                    >
                      Lihat foto demo bawaan
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pb-4">
                  {filteredAssets.map((asset) => {
                    const isUsed = usedMediaIds.has(asset.id);
                    return (
                      <div
                        key={asset.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/x-scrapdeck-media', asset.id);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className="group relative aspect-square rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 hover:border-amber-400/70 cursor-grab active:cursor-grabbing"
                      >
                        <img
                          src={asset.url}
                          alt={asset.name}
                          className={`w-full h-full ${asset.isCutout ? 'object-contain p-2 bg-zinc-800/60' : 'object-cover'}`}
                        />

                        {/* Used badge */}
                        {isUsed && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-500/90 text-zinc-950 text-[9px] font-extrabold flex items-center gap-0.5 shadow">
                            <Check className="w-2.5 h-2.5" /> Dipakai
                          </span>
                        )}

                        {/* Flagged sideways orientation indicator */}
                        {!asset.isDemo && !asset.isCutout && orientationSuggestions[asset.id]?.rotation ? (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-zinc-950 text-[9px] font-extrabold shadow">
                            {orientationSuggestions[asset.id].rotation === 270
                              ? '-90°'
                              : `+${orientationSuggestions[asset.id].rotation}°`}
                          </span>
                        ) : null}

                        {/* Dominant color dot */}
                        {!asset.isCutout && (
                          <span
                            className="absolute bottom-1.5 left-1.5 w-3 h-3 rounded-full border border-white/80 shadow"
                            style={{ backgroundColor: asset.dominantHex }}
                            title={`Warna dominan: ${asset.dominantHex}`}
                          />
                        )}

                        {/* Hover action overlay */}
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex flex-col justify-between p-1.5">
                          <div className="flex justify-end gap-1 flex-wrap">
                            {!asset.isDemo && !asset.isCutout && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void rotateMediaAsset(asset.id, 270);
                                  }}
                                  title="Putar foto ini -90° (Kiri)"
                                  className="p-1.5 rounded bg-zinc-900/90 hover:bg-amber-400 text-zinc-100 hover:text-zinc-950 shadow"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void rotateMediaAsset(asset.id, 90);
                                  }}
                                  title="Putar foto ini +90° (Kanan)"
                                  className="p-1.5 rounded bg-zinc-900/90 hover:bg-amber-400 text-zinc-100 hover:text-zinc-950 shadow"
                                >
                                  <RotateCw className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {asset.isCutout ? (
                              <button
                                type="button"
                                onClick={() => addCutoutElement(asset.id)}
                                title="Tambahkan stiker ini ke slide aktif"
                                className="px-1.5 py-1 rounded bg-amber-400 text-zinc-950 text-[10px] font-bold hover:bg-amber-300"
                              >
                                + Slide
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={Boolean(aiCutoutStatus?.busy)}
                                onClick={() => handleMakeAiCutout(asset.id)}
                                title="AI Cutout 1-Klik: Hapus background jadi stiker putih pop-out!"
                                className="p-1.5 rounded bg-sky-500 hover:bg-sky-400 text-white shadow disabled:opacity-40"
                              >
                                <Scissors className="w-3 h-3" />
                              </button>
                            )}
                            {!asset.isDemo && (
                              <button
                                type="button"
                                onClick={() => removeUserMedia(asset.id)}
                                title="Hapus foto dari Photo Bin"
                                className="p-1.5 rounded bg-rose-500/90 hover:bg-rose-400 text-white"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <div className="text-[9px] text-zinc-100 truncate font-medium bg-black/60 px-1.5 py-0.5 rounded">
                            {asset.isCutout ? 'Tarik / klik +Slide' : 'Tarik ke slot kanvas'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 4 CURATED 20-SLIDE THEMES */}
        {activeLeftTab === 'themes' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div className="text-xs font-bold text-zinc-200">4 Tema 20-Slide Terkurasi</div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Setiap tema punya koreografi 20 slide unik dan transisi lintas-batas di 19 sambungan. Foto milikmu otomatis ikut berpindah!
            </p>
            {THEME_LIST.map((theme) => {
              const active = project.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => switchTheme(theme.id)}
                  className={`w-full text-left p-3 rounded-xl border transition space-y-2 ${
                    active
                      ? 'bg-amber-400/10 border-amber-400/70'
                      : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-zinc-100">{theme.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        active ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {active ? 'Aktif' : theme.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug">{theme.tagline}</p>
                  <div className="flex items-center gap-1.5 pt-1">
                    {theme.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-white/25 shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 3: ADD SCRAPBOOK PHOTO FRAMES */}
        {activeLeftTab === 'frames' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div className="text-xs font-bold text-zinc-200">Tambah Wadah Foto</div>
            <p className="text-[11px] text-zinc-400">
              Klik untuk menambah langsung ke Slide {useStudioStore.getState().activeSlideIndex + 1} (bisa dicampur lintas tema).
            </p>
            <div className="grid grid-cols-2 gap-2">
              {FRAME_ITEMS.map((item) => (
                <button
                  key={item.variant}
                  type="button"
                  onClick={() => addPhotoFrame(item.variant)}
                  className="p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 text-left transition flex flex-col justify-between gap-2"
                >
                  <span className="text-[11px] font-bold text-zinc-100 leading-tight">{item.label}</span>
                  <span className="inline-block self-start px-1.5 py-0.5 rounded bg-zinc-800 text-amber-300 text-[9px] font-mono font-bold">
                    {item.badge}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addCutoutElement(null)}
              className="w-full py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <Scissors className="w-4 h-4" />
              + Slot Stiker Cutout Pop-Out
            </button>
          </div>
        )}

        {/* TAB 4: WIDGETS & TYPOGRAPHY */}
        {activeLeftTab === 'widgets' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-zinc-200">Tipografi Scrapbook</div>
              <div className="space-y-1.5">
                {TEXT_ITEMS.map((t) => (
                  <button
                    key={t.variant}
                    type="button"
                    onClick={() => addText(t.variant)}
                    className="w-full p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 text-left transition flex items-center justify-between gap-2"
                  >
                    <span className="text-[11px] font-bold text-zinc-100">{t.label}</span>
                    <span className="text-[10px] text-amber-300/90 font-mono truncate max-w-[95px]">
                      {t.sample}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-zinc-200">Widget Cerdas & Lucu</div>
              <div className="space-y-1.5">
                {WIDGET_ITEMS.map((w) => (
                  <button
                    key={w.variant}
                    type="button"
                    onClick={() => addWidget(w.variant)}
                    className="w-full p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 text-left transition"
                  >
                    <div className="text-[11px] font-bold text-zinc-100">{w.label}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{w.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: INDIE LINE-ART, CHALK DOODLES & EDITORIAL PROPS */}
        {activeLeftTab === 'stickers' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-sky-300">12 Ilustrasi Line-Art & Karakter Indie</div>
              <p className="text-[10.5px] text-zinc-400">
                Goresan tinta & kapur tangan orisinal — bebas blob generik.
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {INDIE_ART_ITEMS.map((s) => (
                  <button
                    key={s.variant}
                    type="button"
                    onClick={() => addSticker(s.variant)}
                    className="py-2 px-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-sky-500/25 hover:border-sky-400/60 text-[11px] font-semibold text-zinc-100 text-left transition truncate"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-amber-300">Coretan Kapur, Kontur & Tanda Tinta</div>
              <div className="grid grid-cols-2 gap-1.5">
                {DOODLE_MARK_ITEMS.map((s) => (
                  <button
                    key={s.variant}
                    type="button"
                    onClick={() => addSticker(s.variant)}
                    className="py-2 px-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 text-[11px] font-semibold text-zinc-200 text-left transition truncate"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pb-3">
              <div className="text-xs font-bold text-zinc-300">Klip, Tape & Stempel Editorial</div>
              <div className="grid grid-cols-2 gap-1.5">
                {PROP_ACCESSORY_ITEMS.map((s) => (
                  <button
                    key={s.variant}
                    type="button"
                    onClick={() => addSticker(s.variant)}
                    className="py-2 px-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/50 text-[11px] font-semibold text-zinc-200 text-left transition truncate"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
