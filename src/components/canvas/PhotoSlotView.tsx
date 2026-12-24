import React, { useState } from 'react';
import { ArrowLeftRight, Camera, Crop } from 'lucide-react';
import { FilmFilter, MediaAsset, PhotoSlot } from '../../types/scene';
import { resolveCssFilter } from '../../utils/filters';
import { isDarkHex } from '../../utils/adaptiveGrid';

export interface SlotRef {
  elementId: string;
  slotIndex: number;
}

interface PhotoSlotViewProps {
  elementId: string;
  slotIndex: number;
  slot: PhotoSlot;
  mediaMap: Record<string, MediaAsset>;
  globalFilter: FilmFilter;
  /** Harmonized warm paper/mat tone inherited from parent frame so anti-crop mount NEVER shows ugly black bars */
  paperBgColor?: string;
  isSelectedSlot?: boolean;
  isCropActive?: boolean;
  swapSource?: SlotRef | null;
  swapHoverTarget?: SlotRef | null;
  className?: string;
  style?: React.CSSProperties;
  onSelectSlot?: (elementId: string, slotIndex: number) => void;
  onAssignMedia: (elementId: string, slotIndex: number, mediaId: string) => void;
  onSwapSlots: (fromElId: string, fromSlotIdx: number, toElId: string, toSlotIdx: number) => void;
  onBeginSwapGesture?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
  onBeginCropMode?: (elementId: string, slotIndex: number) => void;
  onBeginCropPan?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
}

export const PhotoSlotView: React.FC<PhotoSlotViewProps> = ({
  elementId,
  slotIndex,
  slot,
  mediaMap,
  globalFilter,
  paperBgColor,
  isSelectedSlot,
  isCropActive,
  swapSource,
  swapHoverTarget,
  className = '',
  style,
  onSelectSlot,
  onAssignMedia,
  onSwapSlots,
  onBeginSwapGesture,
  onBeginCropMode,
  onBeginCropPan,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const asset = slot.mediaId ? mediaMap[slot.mediaId] : undefined;
  const cssFilter = resolveCssFilter(slot.filter, globalFilter);
  const isContain = slot.fitMode === 'contain';
  const isEditorialMat = slot.fitMode === 'editorial-mat';
  const resolvedPaperBg = paperBgColor || '#f4efe6';
  const isDarkPaper = isDarkHex(resolvedPaperBg);

  const isThisSwapSource =
    Boolean(swapSource) && swapSource!.elementId === elementId && swapSource!.slotIndex === slotIndex;
  const isThisSwapHover =
    Boolean(swapHoverTarget) &&
    swapHoverTarget!.elementId === elementId &&
    swapHoverTarget!.slotIndex === slotIndex &&
    !isThisSwapSource;
  const isSwapPickable = Boolean(swapSource) && !isThisSwapSource && slotIndex >= 0;

  const handleDragOver = (e: React.DragEvent) => {
    if (
      e.dataTransfer.types.includes('application/x-scrapdeck-media') ||
      e.dataTransfer.types.includes('application/x-scrapdeck-slot')
    ) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      if (!dragOver) setDragOver(true);
    }
  };

  const handleDragLeave = () => {
    if (dragOver) setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    const mediaId = e.dataTransfer.getData('application/x-scrapdeck-media');
    const slotData = e.dataTransfer.getData('application/x-scrapdeck-slot');
    if (!mediaId && !slotData) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    if (mediaId) {
      onAssignMedia(elementId, slotIndex, mediaId);
      onSelectSlot?.(elementId, slotIndex);
    } else if (slotData) {
      try {
        const parsed = JSON.parse(slotData) as { elementId: string; slotIndex: number };
        onSwapSlots(parsed.elementId, parsed.slotIndex, elementId, slotIndex);
      } catch {
        // Ignore malformed drag payload
      }
    }
  };

  // Full 0%..100% edge-to-edge crop travel matching exportCanvas.ts 1:1
  const posX = 50 - slot.panX * 50;
  const posY = 50 - slot.panY * 50;

  return (
    <div
      data-element-id={elementId}
      data-slot-index={slotIndex}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden select-none ${className} ${
        isCropActive
          ? 'ring-4 ring-emerald-400 ring-inset cursor-grab active:cursor-grabbing'
          : dragOver || isThisSwapHover
            ? 'ring-4 ring-emerald-400 ring-inset'
            : isThisSwapSource
              ? 'ring-4 ring-amber-400 ring-inset'
              : isSwapPickable
                ? 'ring-2 ring-amber-300/70 ring-inset cursor-pointer'
                : isSelectedSlot
                  ? 'ring-2 ring-sky-400 ring-inset'
                  : ''
      }`}
      style={{
        backgroundColor: isContain || isEditorialMat ? resolvedPaperBg : undefined,
        ...style,
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPointerDown={(e) => {
        if (isCropActive && asset && e.button === 0) {
          e.stopPropagation();
          e.preventDefault();
          onBeginCropPan?.(e, elementId, slotIndex);
        }
      }}
      onDoubleClick={(e) => {
        if (asset && !swapSource) {
          e.stopPropagation();
          e.preventDefault();
          onBeginCropMode?.(elementId, slotIndex);
        }
      }}
      onClick={() => {
        if (onSelectSlot) {
          onSelectSlot(elementId, slotIndex);
        }
      }}
    >
      {asset ? (
        isEditorialMat ? (
          /* Pinterest Archival Paper Mount: warm tactile paper senada tema + physical photo print border + frosted mini-tape (0% black bars!) */
          <div
            className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center p-[7%] pointer-events-none"
            style={{
              backgroundColor: resolvedPaperBg,
              backgroundImage: isDarkPaper
                ? 'radial-gradient(rgba(255,250,240,0.06) 1px, transparent 1px)'
                : 'radial-gradient(rgba(96,84,68,0.09) 1px, transparent 1px)',
              backgroundSize: '14px 14px',
            }}
          >
            {/* Subtle recessed archival hairline border */}
            <div
              className="pointer-events-none absolute inset-[4%] border"
              style={{
                borderColor: isDarkPaper ? 'rgba(244,238,226,0.16)' : 'rgba(122,108,88,0.22)',
              }}
            />
            {/* Physical mounted photo print with tight warm-white print border & contact shadow */}
            <div className="relative z-10 w-full h-full min-w-0 min-h-0 flex items-center justify-center">
              <img
                src={asset.url}
                alt={slot.label ?? asset.name}
                draggable={false}
                className="max-w-full max-h-full w-auto h-auto object-contain block"
                style={{
                  border: `3px solid ${isDarkPaper ? '#f2ede4' : '#fffdf9'}`,
                  boxShadow: isDarkPaper
                    ? '0 8px 20px rgba(0,0,0,0.42), 0 1px 4px rgba(0,0,0,0.25)'
                    : '0 8px 20px rgba(42,35,26,0.18), 0 2px 6px rgba(42,35,26,0.12)',
                  filter: cssFilter !== 'none' ? cssFilter : undefined,
                }}
              />
            </div>
            {/* Delicate frosted archival mini-tape accent at top center of mount */}
            <span
              className="pointer-events-none absolute top-[3%] left-1/2 -translate-x-1/2 w-[30%] max-w-[54px] min-w-[24px] h-[11px] -rotate-2 z-20"
              style={{
                backgroundColor: isDarkPaper ? 'rgba(244,238,226,0.42)' : 'rgba(218,206,186,0.68)',
                boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
              }}
            />
          </div>
        ) : (
          <img
            src={asset.url}
            alt={slot.label ?? asset.name}
            draggable={false}
            className={`absolute inset-0 w-full h-full pointer-events-none block ${isContain ? 'object-contain' : 'object-cover'}`}
            style={{
              objectPosition: isContain ? 'center' : `${posX}% ${posY}%`,
              transform: slot.zoom !== 1 ? `scale(${slot.zoom})` : undefined,
              transformOrigin: isContain ? 'center' : `${posX}% ${posY}%`,
              filter: cssFilter !== 'none' ? cssFilter : undefined,
            }}
          />
        )
      ) : (
        /* Clean Editorial Dark-Film Blueprint Slot */
        <div
          className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-[#23262d] text-zinc-400 p-3 text-center"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        >
          <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-zinc-500/60" />
          <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-zinc-500/60" />
          <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-zinc-500/60" />
          <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-zinc-500/60" />

          <Camera className="w-7 h-7 mb-1.5 text-zinc-500 stroke-[1.5]" />
          <span
            className="text-[16px] font-bold uppercase tracking-[0.14em] text-zinc-300 leading-tight"
            style={{ fontFamily: '"Space Mono", monospace' }}
          >
            {slot.label || 'DROP PHOTO'}
          </span>
        </div>
      )}

      {/* Active Crop Mode Rule-of-Thirds Overlay */}
      {isCropActive && asset && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-500/95 text-zinc-950 text-[15px] font-extrabold shadow-xl whitespace-nowrap">
            Seret untuk geser crop
          </div>
        </div>
      )}

      {/* Quick Action Pills on active filled slot: Crop + Dual Swap */}
      {isSelectedSlot && asset && slotIndex >= 0 && !swapSource && !isCropActive && (
        <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onBeginCropMode?.(elementId, slotIndex);
            }}
            title="Atur posisi & zoom crop isi foto di dalam bingkai (atau double-klik foto)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-950/92 hover:bg-emerald-400 text-emerald-300 hover:text-zinc-950 border-2 border-emerald-400/80 text-[17px] font-extrabold shadow-xl cursor-pointer transition"
          >
            <Crop className="w-4 h-4" />
            <span>Crop</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onBeginSwapGesture?.(e, elementId, slotIndex);
            }}
            onClick={(e) => e.stopPropagation()}
            title="Klik lalu klik foto lain (atau tahan & tarik) untuk tukar posisi foto!"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-950/92 hover:bg-amber-400 text-amber-300 hover:text-zinc-950 border-2 border-amber-400/80 text-[17px] font-extrabold shadow-xl cursor-grab active:cursor-grabbing transition"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Swap</span>
          </button>
        </div>
      )}

      {isThisSwapSource && (
        <div className="absolute inset-0 bg-amber-400/20 flex items-center justify-center pointer-events-none">
          <span className="px-3 py-1 rounded-full bg-amber-400 text-zinc-950 text-[18px] font-extrabold shadow-lg">
            Sumber Tukar ⇄
          </span>
        </div>
      )}

      {(dragOver || isThisSwapHover) && (
        <div className="absolute inset-0 bg-emerald-400/30 flex items-center justify-center pointer-events-none">
          <span className="px-3.5 py-1.5 rounded-full bg-zinc-950/92 text-emerald-300 border border-emerald-400 text-[18px] font-extrabold shadow-xl">
            {isThisSwapHover ? 'Lepas untuk Tukar ⇄' : 'Lepas untuk isi / tukar'}
          </span>
        </div>
      )}
    </div>
  );
};
