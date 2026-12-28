import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  Check,
  CheckSquare,
  Clock,
  Eraser,
  Expand,
  Frame,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  Palette,
  Quote,
  RotateCcw,
  RotateCw,
  ScanEye,
  Scissors,
  Shuffle,
  Sparkles,
  Square,
  Sticker,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { LeftTab, useStudioStore } from '../../store/useStudioStore';
import { THEME_LIST } from '../../templates/themes';
import { QUOTE_MOOD_LIST } from '../../data/quotes';
import { PhotoFrameVariant, StickerVariant, TextVariant, WidgetVariant } from '../../types/scene';
import { runAiBackgroundRemoval } from '../../utils/aiCutout';
import { extractFilesFromDataTransfer, UNIVERSAL_IMAGE_ACCEPT } from '../../utils/imageImport';
import { findSimilarPhotoGroups, sortPhotosByOrder } from '../../utils/colorAnalysis';

const FRAME_ITEMS: Array<{ variant: PhotoFrameVariant; label: string; badge: string }> = [
  { variant: 'museum-mat', label: 'Museum Mat Galeri', badge: '1 foto' },
  { variant: 'arch-niche', label: 'Arch Niche Klasik', badge: '1 foto' },
  { variant: 'folio-plate', label: 'Folio Plate Monolith', badge: '2 foto' },
  { variant: 'specimen-mount', label: 'Herbarium Specimen', badge: '1 foto' },
  { variant: 'pressed-frame', label: 'Pressed Linen Frame', badge: '1–2 foto' },
  { variant: 'wax-seal-card', label: 'Wax Seal Ledger', badge: '1 foto' },
  { variant: 'deckle-folio', label: 'Deckle Cotton Folio', badge: '1–6 foto' },
  { variant: 'botanical-film', label: 'Botanical 35mm Roll', badge: '3–5 foto' },
  { variant: 'riso-duotone-frame', label: 'Risograph Ink Print', badge: '1 foto' },
  { variant: 'obi-strip-card', label: 'Tokyo Obi Strip', badge: '1 foto' },
  { variant: 'contact-loupe', label: '35mm Contact Sheet', badge: '4 foto' },
  { variant: 'blueprint-frame', label: 'Swiss Blueprint', badge: '1 foto' },
  { variant: 'swiss-module', label: 'Swiss Modular Grid', badge: '2–4 foto' },
  { variant: 'index-folio', label: 'Swiss Index Folio', badge: '1 foto' },
  { variant: 'polaroid', label: 'Polaroid + Tape', badge: '1 foto' },
  { variant: 'torn-photo', label: 'Foto Kertas Sobek', badge: '1–6 foto' },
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
  { variant: 'gallery-placard', label: 'Plakat Galeri Museum', desc: 'Label kurasi kuningan & serif' },
  { variant: 'specimen-label', label: 'Kartu Herbarium', desc: 'Tag klasifikasi botani & tanggal' },
  { variant: 'field-compass', label: 'Kompas Lapangan', desc: 'Dial koordinat & arah mata angin' },
  { variant: 'expedition-pass', label: 'Izin Ekspedisi', desc: 'Tiket elevasi, rute & lubang kuningan' },
  { variant: 'riso-stamp', label: 'Stempel Risograph', desc: 'Cap tinta Jepang merah/indigo' },
  { variant: 'vertical-obi', label: 'Pita Obi Vertikal', desc: 'Strip majalah Tokyo vertikal' },
  { variant: 'drafting-scale', label: 'Skala Arsitek Swiss', desc: 'Penggaris teknis mm/ratio' },
  { variant: 'spec-table', label: 'Tabel Spesifikasi Grid', desc: 'Metadata indeks Swiss brutalist' },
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
  { variant: 'editorial-pullquote', label: 'Pull-Quote Editorial', sample: '“moments we kept.”' },
  { variant: 'editorial-numeral', label: 'Angka Editorial Besar', sample: '01 · XXIV' },
  { variant: 'vertical-margin', label: 'Teks Margin Vertikal', sample: 'ARCHIVE · EDITION' },
  { variant: 'curved-arch', label: 'Teks Lengkung Arch', sample: 'UNTIL WE MEET...' },
  { variant: 'hollow-chalk', label: 'Huruf Kapur Hollow', sample: 'GET BUSY LIVING' },
  { variant: 'outlined-bubble', label: 'Street Display Bold', sample: 'ONE DAY FUN' },
  { variant: 'ransom-note', label: 'Ransom-Note Editorial', sample: 'PHOTO DUMP' },
  { variant: 'standard', label: 'Headline Editorial', sample: 'CORE MEMO' },
  { variant: 'highlighter', label: 'Street Dark Strip', sample: 'OUTSIDE · 16:40' },
  { variant: 'tape-label', label: 'Dymo Tape Label', sample: 'ARCHIVE #2026' },
];

const HIGHCRAFT_ENGRAVING_ITEMS: Array<{ variant: StickerVariant; label: string }> = [
  { variant: 'brass-rule', label: 'Garis Kuningan Galeri' },
  { variant: 'museum-seal', label: 'Segel Atelier Monolith' },
  { variant: 'monolith-arch-line', label: 'Lengkung Arsitektur Emas' },
  { variant: 'monolith-corner-frame', label: 'Siku Bingkai Galeri' },
  { variant: 'monolith-plinth-tag', label: 'Plakat Monogram MMXXVI' },
  { variant: 'botanical-fern', label: 'Ukiran Pakis Herbarium' },
  { variant: 'botanical-leaf', label: 'Sketsa Daun Botani' },
  { variant: 'botanical-pressed-flower', label: 'Bunga Tekan Tinta Halus' },
  { variant: 'botanical-moth', label: 'Ngengat Naturalis Vintage' },
  { variant: 'botanical-wax-seal', label: 'Segel Lilin Terracotta' },
  { variant: 'herbarium-vellum-scrap', label: 'Sobekan Kertas Vellum' },
  { variant: 'herbarium-expedition-stamp', label: 'Cap Stempel Ekspedisi' },
  { variant: 'herbarium-topo-badge', label: 'Patch Peta Topografi' },
  { variant: 'herbarium-dried-sprig', label: 'Ranting Cat Air Botani' },
  { variant: 'herbarium-kraft-swatch', label: 'Swatch Kraft + Pin Brass' },
  { variant: 'herbarium-trail-tag', label: 'Tag Gantung Spesimen' },
  { variant: 'herbarium-ink-arrow', label: 'Panah Catatan Tinta' },
  { variant: 'herbarium-pinned-note', label: 'Memo Koordinat Terpin' },
  { variant: 'compass-rose', label: 'Mawar Kompas Klasik' },
  { variant: 'scale-ruler', label: 'Penggaris Presisi' },
  { variant: 'riso-crop-marks', label: 'Crop Marks Risograph' },
  { variant: 'riso-halftone-orb', label: 'Orb Halftone Riso' },
  { variant: 'riso-registration-bar', label: 'Bar Registrasi Cetak' },
  { variant: 'riso-wave-ribbon', label: 'Pita Gelombang Riso' },
  { variant: 'riso-burst-seal', label: 'Cap Edisi Press Jepang' },
  { variant: 'swiss-crosshair', label: 'Crosshair Grid Swiss' },
  { variant: 'swiss-axis-arrow', label: 'Panah Sumbu Arsitek' },
  { variant: 'swiss-dimension-line', label: 'Garis Dimensi 1080mm' },
  { variant: 'swiss-grid-matrix', label: 'Matriks Titik 4×4 Swiss' },
  { variant: 'swiss-angle-arc', label: 'Busur Sudut 45° Teknis' },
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
  const avoidSimilarNeighbors = useStudioStore((s) => s.avoidSimilarNeighbors);
  const uploadProgress = useStudioStore((s) => s.uploadProgress);
  const selectedMediaIds = useStudioStore((s) => s.selectedMediaIds);
  const setSelectedMediaIds = useStudioStore((s) => s.setSelectedMediaIds);
  const clearSelectedMediaIds = useStudioStore((s) => s.clearSelectedMediaIds);
  const showContactSheet = useStudioStore((s) => s.showContactSheet);
  const setShowContactSheet = useStudioStore((s) => s.setShowContactSheet);
  const openContactSheetSimilar = useStudioStore((s) => s.openContactSheetSimilar);

  // Pro studio keyboard shortcut: press 'G' (Grid View, like Lightroom) to toggle fullscreen Light Table
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowContactSheet(!useStudioStore.getState().showContactSheet);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setShowContactSheet]);

  const uploadUserFiles = useStudioStore((s) => s.uploadUserFiles);
  const removeUserMedia = useStudioStore((s) => s.removeUserMedia);
  const removeUserMediaBatch = useStudioStore((s) => s.removeUserMediaBatch);
  const applyQuoteMoodPack = useStudioStore((s) => s.applyQuoteMoodPack);
  const rotateMediaAsset = useStudioStore((s) => s.rotateMediaAsset);
  const setShowOrientationModal = useStudioStore((s) => s.setShowOrientationModal);
  const setKeepScenicBackgrounds = useStudioStore((s) => s.setKeepScenicBackgrounds);
  const setAvoidSimilarNeighbors = useStudioStore((s) => s.setAvoidSimilarNeighbors);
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
  const [binSort, setBinSort] = useState<'name-order' | 'chronological' | 'newest'>('name-order');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [binAnchorId, setBinAnchorId] = useState<string | null>(null);
  const [confirmBinDelete, setConfirmBinDelete] = useState(false);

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
  const userPhotoAssets = useMemo(() => allAssets.filter((a) => !a.isDemo && !a.isCutout), [allAssets]);
  const userPhotoCount = userPhotoAssets.length;
  const similarGroups = useMemo(() => findSimilarPhotoGroups(userPhotoAssets), [userPhotoAssets]);
  const redundantBurstCount = useMemo(
    () => similarGroups.reduce((sum, g) => sum + g.redundantIds.length, 0),
    [similarGroups]
  );
  const flaggedOrientationCount = useMemo(
    () =>
      Object.entries(orientationSuggestions).filter(
        ([id, sug]) => sug.rotation !== 0 && Boolean(mediaMap[id]) && !mediaMap[id].isDemo
      ).length,
    [orientationSuggestions, mediaMap]
  );

  const filteredAssets = useMemo(() => {
    let base: typeof allAssets;
    if (binFilter === 'user') base = allAssets.filter((a) => !a.isDemo && !a.isCutout);
    else if (binFilter === 'unused') base = allAssets.filter((a) => !a.isDemo && !a.isCutout && !usedMediaIds.has(a.id));
    else if (binFilter === 'cutout') base = allAssets.filter((a) => a.isCutout);
    else base = allAssets.filter((a) => a.isDemo && !a.isCutout);
    return sortPhotosByOrder(base, binSort);
  }, [allAssets, binFilter, binSort, usedMediaIds]);

  const selectedMediaSet = useMemo(() => new Set(selectedMediaIds), [selectedMediaIds]);
  const selectableBinAssets = useMemo(() => filteredAssets.filter((a) => !a.isDemo), [filteredAssets]);
  const selectedDeletableIds = useMemo(
    () => selectedMediaIds.filter((id) => mediaMap[id] && !mediaMap[id].isDemo),
    [selectedMediaIds, mediaMap]
  );

  const handleBinCardClick = (e: React.MouseEvent, assetId: string, isDemo: boolean) => {
    if (isDemo) return;
    setConfirmBinDelete(false);
    const isMeta = e.ctrlKey || e.metaKey;
    const isShift = e.shiftKey;

    if (isShift && binAnchorId) {
      const startIdx = filteredAssets.findIndex((a) => a.id === binAnchorId);
      const endIdx = filteredAssets.findIndex((a) => a.id === assetId);
      if (startIdx >= 0 && endIdx >= 0) {
        const lo = Math.min(startIdx, endIdx);
        const hi = Math.max(startIdx, endIdx);
        const rangeIds = filteredAssets
          .slice(lo, hi + 1)
          .filter((a) => !a.isDemo)
          .map((a) => a.id);
        if (isMeta) {
          setSelectedMediaIds(Array.from(new Set([...selectedMediaIds, ...rangeIds])));
        } else {
          setSelectedMediaIds(rangeIds);
        }
        return;
      }
    }

    if (isMeta) {
      if (selectedMediaSet.has(assetId)) {
        setSelectedMediaIds(selectedMediaIds.filter((id) => id !== assetId));
      } else {
        setSelectedMediaIds([...selectedMediaIds, assetId]);
      }
      setBinAnchorId(assetId);
      return;
    }

    if (selectedMediaIds.length === 1 && selectedMediaIds[0] === assetId) {
      clearSelectedMediaIds();
      setBinAnchorId(null);
    } else {
      setSelectedMediaIds([assetId]);
      setBinAnchorId(assetId);
    }
  };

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
              onDrop={async (e) => {
                e.preventDefault();
                setIsDraggingFiles(false);
                const extracted = await extractFilesFromDataTransfer(e.dataTransfer);
                if (extracted.length > 0) {
                  await handleFilesSelected(extracted);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-3 text-center cursor-pointer transition ${
                isDraggingFiles
                  ? 'border-amber-400 bg-amber-400/15'
                  : 'border-zinc-700 hover:border-amber-400/70 bg-zinc-900/70'
              }`}
            >
              <Upload className="w-4 h-4 mx-auto text-amber-300 mb-1" />
              <div className="text-xs font-bold text-zinc-100">Drop 80–150+ Foto / Folder</div>
              <div className="text-[10.5px] text-zinc-400 mt-0.5">
                Semua format: JPG, PNG, HEIC iPhone, WebP, TIFF, AVIF, SVG
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={UNIVERSAL_IMAGE_ACCEPT}
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {/* Universal Upload & HEIC Conversion Progress */}
            {uploadProgress?.active && (
              <div className="rounded-lg bg-amber-400/15 border border-amber-400/40 p-2 text-[10.5px] text-amber-200 space-y-1">
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span className="truncate flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                    {uploadProgress.label}
                  </span>
                  <span className="font-mono shrink-0">
                    {uploadProgress.current}/{uploadProgress.total}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{
                      width: `${Math.round((uploadProgress.current / Math.max(1, uploadProgress.total)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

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
                    {project.customSlotTarget !== undefined
                      ? `Muat & Auto-Fit (${project.customSlotTarget} Slot Manual)`
                      : `Muat & Auto-Fit ${userPhotoCount} Fotoku`}
                  </button>
                )}
                {project.customSlotTarget !== undefined && (
                  <div className="px-2 py-1 rounded-md bg-sky-500/10 border border-sky-400/30 text-[10px] text-sky-200/90 flex items-center justify-between gap-1.5">
                    <span className="truncate">Target terkunci: {project.customSlotTarget} slot</span>
                    <button
                      type="button"
                      onClick={() => useStudioStore.getState().setCustomSlotTarget(null)}
                      className="text-sky-300 hover:text-white font-bold underline shrink-0"
                    >
                      Auto
                    </button>
                  </div>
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
                    onClick={() => smartAutoFill('name-order')}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 hover:border-sky-400/50 text-zinc-100 text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    title="Masukkan foto berurutan 1→N persis sesuai nama file di folder (FullSizeRender 1, 2, ... IMG_9169) tanpa diacak"
                  >
                    <ArrowDownAZ className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    Urut Nama A→Z
                  </button>
                  <button
                    type="button"
                    onClick={() => smartAutoFill('chronological')}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/70 hover:border-amber-400/50 text-zinc-100 text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    title="Masukkan foto berurutan 1→N sesuai waktu asli pengambilan foto (EXIF Date Taken / waktu file) tanpa diacak"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    Urut Waktu Foto
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => smartAutoFill('color-harmony')}
                  className="w-full py-1.5 px-2 rounded-lg bg-zinc-800/85 hover:bg-zinc-700 text-zinc-200 text-[10.5px] font-semibold transition flex items-center justify-center gap-1.5"
                  title="Mengurutkan foto otomatis berdasarkan transisi warna sinematik!"
                >
                  <Palette className="w-3 h-3 text-rose-400" />
                  Harmoni Warna Sinematik
                </button>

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
                      const matCount = frames.reduce(
                        (acc, f) =>
                          acc + f.slots.filter((sl) => sl.fitMode === 'editorial-mat' || sl.fitMode === 'contain').length,
                        0
                      );
                      const totalCount = frames.reduce((acc, f) => acc + f.slots.length, 0);
                      setAllSlotsFitMode(matCount > totalCount / 2 ? 'cover' : 'editorial-mat');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    title="Toggle semua slot antara Pinterest Paper Mount (cetakan kertas utuh, 0% bar hitam) vs Isi Penuh (Cover)"
                  >
                    <Shuffle className="w-3 h-3 text-sky-400 shrink-0" />
                    Paper Mount / Cover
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

                {/* Anti-Cluster Burst / Lookalike Photo Spacing Toggle */}
                <label
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-zinc-950/75 border border-zinc-800 text-[10.5px] text-zinc-200 cursor-pointer select-none"
                  title="Otomatis pisahkan foto burst atau angle mirip agar tidak duduk bersebelahan di frame atau slide yang sama"
                >
                  <input
                    type="checkbox"
                    checked={avoidSimilarNeighbors}
                    onChange={(e) => setAvoidSimilarNeighbors(e.target.checked)}
                    className="accent-amber-400 shrink-0"
                  />
                  <span className="leading-tight">Jauhkan Foto Mirip / Burst (Anti-Kluster)</span>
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

            {/* Pro Studio Media Library Header Card (Live Thumbnail Stack + Prominent Expand Trigger) */}
            <div className="rounded-xl bg-zinc-900/95 border border-zinc-700/80 p-2 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                {userPhotoCount > 0 ? (
                  <div className="flex items-center -space-x-2 shrink-0">
                    {allAssets
                      .filter((a) => !a.isDemo && !a.isCutout)
                      .slice(0, 3)
                      .map((thumb) => (
                        <img
                          key={thumb.id}
                          src={thumb.url}
                          alt=""
                          className="w-6 h-6 rounded-md object-cover ring-2 ring-[#16181e] bg-zinc-800"
                        />
                      ))}
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 shrink-0">
                    <ImagePlus className="w-3.5 h-3.5" />
                  </div>
                )}
                <div className="min-w-0 leading-tight">
                  <div className="text-[11px] font-extrabold text-zinc-100 truncate">Galeri Foto</div>
                  <div className="text-[9.5px] font-mono text-zinc-400">
                    {userPhotoCount} foto · tekan G
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowContactSheet(!showContactSheet)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 text-[10.5px] font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-500/15 transition shrink-0 cursor-pointer"
              >
                <Expand className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Perluas</span>
              </button>
            </div>

            {/* Detected Burst / Similar Photos Quick Review Pill */}
            {similarGroups.length > 0 && (
              <button
                type="button"
                onClick={() => openContactSheetSimilar()}
                className="w-full py-1.5 px-2.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 text-[10.5px] font-bold flex items-center justify-between gap-2 transition cursor-pointer"
                title="Buka tampilan Saring Foto Mirip di Light Table untuk bandingkan foto burst & hapus duplikat dalam 1 klik"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Layers className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Saring {similarGroups.length} Grup Foto Mirip</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9.5px] font-extrabold shrink-0">
                  {redundantBurstCount} dobel
                </span>
              </button>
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
                  onClick={() => {
                    setBinFilter(key);
                    setBinAnchorId(null);
                    setConfirmBinDelete(false);
                  }}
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

            {/* Bin Sort Selector (Matches Windows Folder / EXIF Date Taken Order) */}
            <div className="flex items-center justify-between gap-1.5 px-1 text-[10px]">
              <span className="text-zinc-500 font-semibold shrink-0">Urutan Galeri:</span>
              <select
                aria-label="Urutan Galeri Foto"
                value={binSort}
                onChange={(e) => setBinSort(e.target.value as 'name-order' | 'chronological' | 'newest')}
                className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200 focus:outline-none focus:border-amber-400"
              >
                <option value="name-order">Nama File A→Z (Persis Folder)</option>
                <option value="chronological">Waktu Foto (Terlama→Terbaru)</option>
                <option value="newest">Waktu Foto (Terbaru→Terlama)</option>
              </select>
            </div>

            {/* Compact Multi-Select & Bulk Delete Bar directly inside Sidebar Photo Bin */}
            {selectableBinAssets.length > 0 && (
              <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-zinc-900/90 border border-zinc-800 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmBinDelete(false);
                    if (selectedDeletableIds.length === selectableBinAssets.length) {
                      clearSelectedMediaIds();
                    } else {
                      setSelectedMediaIds(selectableBinAssets.map((a) => a.id));
                    }
                  }}
                  className="flex items-center gap-1 font-bold text-zinc-200 hover:text-amber-300 transition"
                  title="Pilih / batal pilih semua foto di daftar ini (Ctrl+Klik / Shift+Klik juga aktif!)"
                >
                  {selectedDeletableIds.length === selectableBinAssets.length ? (
                    <CheckSquare className="w-3 h-3 text-amber-300" />
                  ) : (
                    <Square className="w-3 h-3 text-zinc-400" />
                  )}
                  {selectedDeletableIds.length > 0
                    ? `${selectedDeletableIds.length} dipilih`
                    : 'Pilih Semua'}
                </button>

                {selectedDeletableIds.length > 0 ? (
                  <div className="flex items-center gap-1">
                    {confirmBinDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeUserMediaBatch(selectedDeletableIds);
                            setConfirmBinDelete(false);
                            setBinAnchorId(null);
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-500 text-white font-extrabold"
                        >
                          Yakin?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBinDelete(false)}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => clearSelectedMediaIds()}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 hover:text-white"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBinDelete(true)}
                          className="px-1.5 py-0.5 rounded bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white font-bold flex items-center gap-0.5"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          Hapus ({selectedDeletableIds.length})
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <span className="text-[9px] text-zinc-500">Ctrl / Shift+Klik</span>
                )}
              </div>
            )}

            {/* Scrollable Photo Thumbnail Grid + Floating Bottom Expand Pill */}
            <div className="flex-1 relative min-h-0 flex flex-col">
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
                  <div className="grid grid-cols-2 gap-2 pb-12">
                  {filteredAssets.map((asset) => {
                    const isUsed = usedMediaIds.has(asset.id);
                    const isSelected = selectedMediaSet.has(asset.id);
                    return (
                      <div
                        key={asset.id}
                        draggable
                        onClick={(e) => handleBinCardClick(e, asset.id, Boolean(asset.isDemo))}
                        onDoubleClick={() => setShowContactSheet(true)}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/x-scrapdeck-media', asset.id);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className={`group relative aspect-square rounded-lg overflow-hidden bg-zinc-900 border cursor-grab active:cursor-grabbing transition ${
                          isSelected
                            ? 'border-amber-400 ring-2 ring-amber-400/75'
                            : 'border-zinc-800 hover:border-amber-400/70'
                        }`}
                      >
                        <img
                          src={asset.url}
                          alt={asset.name}
                          className={`w-full h-full ${asset.isCutout ? 'object-contain p-2 bg-zinc-800/60' : 'object-cover'}`}
                        />

                        {/* Selection checkmark indicator */}
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded bg-amber-400 text-zinc-950 flex items-center justify-center shadow z-10">
                            <Check className="w-3 h-3" />
                          </span>
                        )}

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
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeUserMedia(asset.id);
                                }}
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

              {/* Canva / Lightroom-style Floating Bottom Expand Bar over the Thumbnail Grid */}
              {filteredAssets.length > 0 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-5 pb-1 bg-gradient-to-t from-[#16181e] via-[#16181e]/92 to-transparent flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowContactSheet(true)}
                    className="pointer-events-auto w-full py-1.5 px-3 rounded-lg bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400/70 text-zinc-100 hover:text-amber-200 text-[10.5px] font-bold flex items-center justify-center gap-1.5 shadow-lg backdrop-blur-sm transition cursor-pointer"
                  >
                    <Expand className="w-3 h-3 text-amber-300" />
                    <span>Lihat Semua ({filteredAssets.length}) Layar Penuh</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 8 CURATED SOVEREIGN 20-SLIDE THEMES */}
        {activeLeftTab === 'themes' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div className="text-xs font-bold text-zinc-200">8 Tema Sovereign (100% Berbeda)</div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Setiap tema punya bahasa visual, frame, widget, font, dan koreografi 20-slide yang 100% eksklusif — tanpa 1 pun elemen kembar antar-tema.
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

        {/* TAB 4: WIDGETS, QUOTES & TYPOGRAPHY */}
        {activeLeftTab === 'widgets' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {/* 5 Bilingual Quote Mood Packs */}
            <div className="space-y-1.5 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Quote className="w-3.5 h-3.5" />
                Ganti Paket Quotes (20 Slide)
              </div>
              <p className="text-[10px] text-zinc-400 leading-snug">
                Perbarui otomatis seluruh kutipan, caption, & kartu editorial di 20 slide sesuai suasana postingan.
              </p>
              <div className="grid grid-cols-1 gap-1 pt-1">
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
                          : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-600 text-zinc-200'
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

        {/* TAB 5: HIGHCRAFT ENGRAVINGS, INDIE LINE-ART, CHALK DOODLES & EDITORIAL PROPS */}
        {activeLeftTab === 'stickers' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-amber-300">22 Ornamen Editorial, Botani & Arsitektur</div>
              <p className="text-[10.5px] text-zinc-400">
                Ornamen presisi tinggi untuk tema Monolith, Herbarium, Risograph, dan Swiss Grid.
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {HIGHCRAFT_ENGRAVING_ITEMS.map((s) => (
                  <button
                    key={s.variant}
                    type="button"
                    onClick={() => addSticker(s.variant)}
                    className="py-2 px-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-amber-400/25 hover:border-amber-400/60 text-[11px] font-semibold text-zinc-100 text-left transition truncate"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>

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
