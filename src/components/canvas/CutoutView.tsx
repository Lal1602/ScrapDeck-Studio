import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Crop, Scissors } from 'lucide-react';
import { CutoutElement, FilmFilter, MediaAsset } from '../../types/scene';
import { resolveCssFilter } from '../../utils/filters';
import { generateCutoutShapePath } from '../../utils/geometry';
import { SlotRef } from './PhotoSlotView';

interface CutoutViewProps {
  element: CutoutElement;
  mediaMap: Record<string, MediaAsset>;
  globalFilter: FilmFilter;
  isSelected?: boolean;
  isCropActive?: boolean;
  swapSource?: SlotRef | null;
  swapHoverTarget?: SlotRef | null;
  onAssignMedia: (elementId: string, slotIndex: number, mediaId: string) => void;
  onBeginSwapGesture?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
  onBeginCropMode?: (elementId: string, slotIndex: number) => void;
  onBeginCropPan?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
}

export const CutoutView: React.FC<CutoutViewProps> = ({
  element,
  mediaMap,
  globalFilter,
  isSelected,
  isCropActive,
  swapSource,
  swapHoverTarget,
  onAssignMedia,
  onBeginSwapGesture,
  onBeginCropMode,
  onBeginCropPan,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const asset = element.mediaId ? mediaMap[element.mediaId] : undefined;
  const cssFilter = resolveCssFilter(element.filter, globalFilter);
  const panX = element.panX ?? 0;
  const panY = element.panY ?? 0;
  const zoom = Math.max(1, element.zoom ?? 1);

  const isThisSwapSource =
    Boolean(swapSource) && swapSource!.elementId === element.id && swapSource!.slotIndex === -2;
  const isThisSwapHover =
    Boolean(swapHoverTarget) &&
    swapHoverTarget!.elementId === element.id &&
    swapHoverTarget!.slotIndex === -2 &&
    !isThisSwapSource;
  const isSwapPickable = Boolean(swapSource) && !isThisSwapSource;

  // Build crisp sticker outline around transparent PNG (lightweight 4-direction + shadow for smooth laptop GPU perf)
  const pngStickerFilter = useMemo(() => {
    const parts: string[] = [];
    if (element.outlineStyle !== 'none' && element.outlineWidth > 0) {
      const w = Math.max(2, Math.round(element.outlineWidth * 0.72));
      const c = element.outlineColor;
      const dirs = [
        [w, 0],
        [-w, 0],
        [0, w],
        [0, -w],
      ];
      dirs.forEach(([dx, dy]) => {
        parts.push(`drop-shadow(${dx}px ${dy}px 0px ${c})`);
      });
    }
    if (element.shadow) {
      parts.push('drop-shadow(0px 10px 14px rgba(15, 14, 12, 0.32))');
    }
    if (cssFilter !== 'none') {
      parts.push(cssFilter);
    }
    return parts.join(' ');
  }, [element.outlineStyle, element.outlineWidth, element.outlineColor, element.shadow, cssFilter]);

  const shapePath = useMemo(() => {
    if (element.shapeMask === 'free') return '';
    return generateCutoutShapePath(element.shapeMask, element.width, element.height, element.seed);
  }, [element.shapeMask, element.width, element.height, element.seed]);

  const handleDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('application/x-scrapdeck-media')) {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(true);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    const mediaId = e.dataTransfer.getData('application/x-scrapdeck-media');
    if (!mediaId) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    onAssignMedia(element.id, -2, mediaId);
  };

  if (!asset) {
    return (
      <div
        data-element-id={element.id}
        data-slot-index={-2}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`w-full h-full rounded-full border-4 border-dashed flex flex-col items-center justify-center text-center p-6 transition ${
          dragOver || isThisSwapHover
            ? 'border-emerald-400 bg-emerald-400/20 text-emerald-100'
            : isSwapPickable
              ? 'border-amber-300 bg-amber-400/15 text-amber-100 cursor-pointer'
              : 'border-white/75 bg-black/35 text-white/90'
        }`}
      >
        <Scissors className="w-10 h-10 mb-2" />
        <span className="text-xl font-bold">Drop Foto / Cutout AI</span>
      </div>
    );
  }

  // Free transparent PNG mode
  if (element.shapeMask === 'free') {
    return (
      <div
        data-element-id={element.id}
        data-slot-index={-2}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`w-full h-full flex items-center justify-center relative ${
          dragOver || isThisSwapHover ? 'ring-4 ring-emerald-400 rounded-2xl' : ''
        }`}
      >
        <img
          src={asset.url}
          alt={element.name}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
          style={{ filter: pngStickerFilter || undefined }}
        />
      </div>
    );
  }

  // Shape cutout mask mode (scissor-poly / organic / heart / star / circle / cloud / torn)
  // Uses exact drawSlotCover math for 1:1 pan/zoom parity with exportCanvas.ts!
  const clipId = `cutout-mask-${element.id}`;
  const dashArray = element.outlineStyle === 'dashed' ? '14 10' : undefined;
  const iw = asset.width || 1000;
  const ih = asset.height || 1000;
  const scaleCover = Math.max(element.width / iw, element.height / ih) * zoom;
  const drawW = iw * scaleCover;
  const drawH = ih * scaleCover;
  const posX = 0.5 - panX * 0.5;
  const posY = 0.5 - panY * 0.5;
  const imgX = -(drawW - element.width) * posX;
  const imgY = -(drawH - element.height) * posY;

  return (
    <div
      data-element-id={element.id}
      data-slot-index={-2}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onPointerDown={(e) => {
        if (isCropActive && e.button === 0) {
          e.stopPropagation();
          e.preventDefault();
          onBeginCropPan?.(e, element.id, -2);
        }
      }}
      onDoubleClick={(e) => {
        if (!swapSource) {
          e.stopPropagation();
          e.preventDefault();
          onBeginCropMode?.(element.id, -2);
        }
      }}
      className={`w-full h-full relative select-none ${
        isCropActive
          ? 'cursor-grab active:cursor-grabbing ring-4 ring-emerald-400 rounded-lg'
          : isThisSwapHover
            ? 'ring-4 ring-emerald-400 rounded-lg'
            : isThisSwapSource
              ? 'ring-4 ring-amber-400 rounded-lg'
              : isSwapPickable
                ? 'cursor-pointer'
                : ''
      }`}
      style={{
        filter: element.shadow ? 'drop-shadow(0px 14px 20px rgba(15, 14, 12, 0.34))' : undefined,
      }}
    >
      <svg
        viewBox={`0 0 ${element.width} ${element.height}`}
        className="w-full h-full overflow-visible block pointer-events-none"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={shapePath} />
          </clipPath>
        </defs>

        {element.outlineStyle !== 'none' && element.outlineWidth > 0 && (
          <path
            d={shapePath}
            fill={element.outlineColor}
            stroke={element.outlineColor}
            strokeWidth={element.outlineWidth * 2}
            strokeLinejoin={element.shapeMask === 'scissor-poly' ? 'miter' : 'round'}
            strokeDasharray={dashArray}
          />
        )}

        <image
          href={asset.url}
          x={imgX}
          y={imgY}
          width={drawW}
          height={drawH}
          preserveAspectRatio="none"
          clipPath={`url(#${clipId})`}
          style={{ filter: cssFilter !== 'none' ? cssFilter : undefined }}
        />

        {element.outlineStyle === 'dashed' && (
          <path
            d={shapePath}
            fill="none"
            stroke="rgba(30,25,20,0.4)"
            strokeWidth="3"
            strokeDasharray="10 8"
          />
        )}
      </svg>

      {/* Active Crop Mode Rule-of-Thirds Overlay */}
      {isCropActive && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-500/95 text-zinc-950 text-[15px] font-extrabold shadow-xl whitespace-nowrap">
            Seret untuk geser crop
          </div>
        </div>
      )}

      {/* Quick Crop + Swap Pills on Selected Cutout */}
      {isSelected && !swapSource && !isCropActive && (
        <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onBeginCropMode?.(element.id, -2);
            }}
            title="Atur posisi & zoom crop isi foto (atau double-klik)"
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
              onBeginSwapGesture?.(e, element.id, -2);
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

      {(isThisSwapHover || isThisSwapSource) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span
            className={`px-3.5 py-1.5 rounded-full text-[18px] font-extrabold shadow-xl ${
              isThisSwapHover ? 'bg-emerald-400 text-zinc-950' : 'bg-amber-400 text-zinc-950'
            }`}
          >
            {isThisSwapHover ? 'Lepas untuk Tukar ⇄' : 'Sumber Tukar ⇄'}
          </span>
        </div>
      )}
    </div>
  );
};
