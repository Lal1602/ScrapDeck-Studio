import React, { useMemo } from 'react';
import { FilmFilter, MediaAsset, PhotoFrameElement } from '../../types/scene';
import {
  generateAllSidesTornPolygon,
  generatePostageStampPath,
  pointsToCssPolygon,
  pointsToSvgPath,
} from '../../utils/geometry';
import { PhotoSlotView, SlotRef } from './PhotoSlotView';

interface PhotoFrameViewProps {
  element: PhotoFrameElement;
  mediaMap: Record<string, MediaAsset>;
  globalFilter: FilmFilter;
  selectedSlotIndex: number;
  isSelected: boolean;
  swapSource?: SlotRef | null;
  swapHoverTarget?: SlotRef | null;
  cropTarget?: SlotRef | null;
  onSelectSlot: (elementId: string, slotIndex: number) => void;
  onAssignMedia: (elementId: string, slotIndex: number, mediaId: string) => void;
  onSwapSlots: (fromElId: string, fromSlotIdx: number, toElId: string, toSlotIdx: number) => void;
  onBeginSwapGesture?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
  onBeginCropMode?: (elementId: string, slotIndex: number) => void;
  onBeginCropPan?: (e: React.PointerEvent, elementId: string, slotIndex: number) => void;
}

/** Realistic frosted translucent matte Scotch / masking tape (zero neon candy stripes) */
const FrostedTape: React.FC<{ color?: string; className?: string; rotate?: number }> = ({
  color = 'rgba(244, 242, 236, 0.56)',
  className = '',
  rotate = -3,
}) => (
  <div
    className={`pointer-events-none absolute z-20 ${className}`}
    style={{
      backgroundColor: color,
      backgroundImage:
        'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.06) 100%)',
      transform: `rotate(${rotate}deg)`,
      boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
      borderTop: '1px solid rgba(255,255,255,0.35)',
      clipPath: 'polygon(3% 0%, 97% 0%, 100% 18%, 96% 42%, 100% 68%, 96% 100%, 4% 100%, 0% 72%, 4% 40%, 0% 16%)',
    }}
  />
);

export const PhotoFrameView: React.FC<PhotoFrameViewProps> = ({
  element,
  mediaMap,
  globalFilter,
  selectedSlotIndex,
  isSelected,
  swapSource,
  swapHoverTarget,
  cropTarget,
  onSelectSlot,
  onAssignMedia,
  onSwapSlots,
  onBeginSwapGesture,
  onBeginCropMode,
  onBeginCropPan,
}) => {
  const {
    id,
    variant,
    width,
    height,
    slots,
    frameColor,
    accentColor,
    caption,
    subCaption,
    captionFont = '"Space Mono", monospace',
    gridLayout,
    tapeStyle = 'none',
    tapeColor,
    tornSeed = 777,
    showShadow = true,
  } = element;

  const shadowCss = showShadow ? '0 22px 44px rgba(8, 10, 14, 0.38), 0 6px 14px rgba(8, 10, 14, 0.22)' : undefined;

  // All hooks run unconditionally at the top (React Rules of Hooks)
  const tornData = useMemo(() => {
    if (variant !== 'torn-photo') return null;
    const outerPts = generateAllSidesTornPolygon(width, height, tornSeed, 3, 7);
    const innerPts = generateAllSidesTornPolygon(width, height, tornSeed + 19, 16, 5);
    return {
      outerClip: pointsToCssPolygon(outerPts, width, height),
      innerClip: pointsToCssPolygon(innerPts, width, height),
      outerPath: pointsToSvgPath(outerPts),
    };
  }, [variant, width, height, tornSeed]);

  const stampPath = useMemo(() => {
    if (variant !== 'postage-stamp') return '';
    return generatePostageStampPath(width, height, 7, 22);
  }, [variant, width, height]);

  const renderSlot = (idx: number, className = 'w-full h-full', style?: React.CSSProperties) => {
    const slot = slots[idx];
    if (!slot) return null;
    return (
      <PhotoSlotView
        key={slot.id}
        elementId={id}
        slotIndex={idx}
        slot={slot}
        mediaMap={mediaMap}
        globalFilter={globalFilter}
        isSelectedSlot={isSelected && selectedSlotIndex === idx}
        isCropActive={Boolean(cropTarget && cropTarget.elementId === id && cropTarget.slotIndex === idx)}
        swapSource={swapSource}
        swapHoverTarget={swapHoverTarget}
        className={className}
        style={style}
        onSelectSlot={onSelectSlot}
        onAssignMedia={onAssignMedia}
        onSwapSlots={onSwapSlots}
        onBeginSwapGesture={onBeginSwapGesture}
        onBeginCropMode={onBeginCropMode}
        onBeginCropPan={onBeginCropPan}
      />
    );
  };

  const renderTape = () => {
    if (tapeStyle === 'top-center') {
      return <FrostedTape color={tapeColor} className="-top-5 left-1/2 -translate-x-1/2 w-[34%] h-[34px]" rotate={-2.5} />;
    }
    if (tapeStyle === 'top-corners') {
      return (
        <>
          <FrostedTape color={tapeColor} className="-top-3.5 -left-6 w-[104px] h-[30px]" rotate={-30} />
          <FrostedTape color={tapeColor} className="-top-3.5 -right-6 w-[104px] h-[30px]" rotate={28} />
        </>
      );
    }
    if (tapeStyle === 'side-left') {
      return <FrostedTape color={tapeColor} className="top-1/2 -left-9 -translate-y-1/2 w-[100px] h-[32px]" rotate={85} />;
    }
    return null;
  };

  // 1. POLAROID (Sleek archival border & clean typography)
  if (variant === 'polaroid') {
    const padX = Math.round(width * 0.048);
    const padTop = Math.round(width * 0.048);
    const padBottom = Math.round(height * 0.155);
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');
    return (
      <div
        className="w-full h-full relative rounded-[3px] flex flex-col border border-black/10"
        style={{
          backgroundColor: frameColor,
          padding: `${padTop}px ${padX}px ${padBottom}px ${padX}px`,
          boxShadow: shadowCss,
        }}
      >
        {renderTape()}
        <div className="w-full flex-1 min-h-0 min-w-0 bg-zinc-900 overflow-hidden">{renderSlot(0)}</div>
        {caption && (
          <div
            className="absolute bottom-0 left-0 right-0 flex items-center justify-center px-4 text-center truncate tracking-wide"
            style={{
              height: `${padBottom}px`,
              fontFamily: captionFont,
              fontSize: `${Math.max(18, Math.round(width * 0.068))}px`,
              fontWeight: 600,
              color: isDark ? '#f4f4f5' : '#1f2024',
            }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 2. TORN PAPER PHOTO (Crisp tactile rip border)
  if (variant === 'torn-photo' && tornData) {
    return (
      <div
        className="w-full h-full relative"
        style={{
          filter: showShadow ? 'drop-shadow(0 16px 26px rgba(8, 10, 14, 0.34))' : undefined,
        }}
      >
        {renderTape()}
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: frameColor,
            clipPath: tornData.outerClip,
          }}
        />
        <div className="absolute inset-0" style={{ clipPath: tornData.innerClip }}>
          {renderSlot(0)}
        </div>
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${width} ${height}`}>
          <path d={tornData.outerPath} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  // 3. PHOTOBOOTH STRIP (Authentic Photoism matte-black or warm-ivory 2/3/4-cut — Ref 2!)
  if (variant === 'photobooth') {
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');
    const pad = Math.round(width * 0.062);
    const footerH = Math.round(height * 0.075);
    return (
      <div
        className="w-full h-full relative flex flex-col rounded-[4px]"
        style={{
          backgroundColor: frameColor,
          padding: `${pad}px ${pad}px ${footerH}px ${pad}px`,
          gap: `${Math.round(pad * 0.65)}px`,
          boxShadow: shadowCss,
        }}
      >
        {renderTape()}
        {slots.map((_, idx) => (
          <div key={idx} className="w-full flex-1 min-h-0 min-w-0 overflow-hidden bg-zinc-900 rounded-[2px]">
            {renderSlot(idx)}
          </div>
        ))}
        <div
          className="absolute bottom-0 left-0 right-0 flex items-center justify-center tracking-[0.24em] uppercase font-bold"
          style={{
            height: `${footerH}px`,
            color: accentColor || (isDark ? '#e4e4e7' : '#27272a'),
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(14, Math.round(width * 0.056))}px`,
          }}
        >
          {caption || 'photoism'}
        </div>
      </div>
    );
  }

  // 4. 35MM FILMSTRIP (Authentic Kodak/CineStill matte film strip)
  if (variant === 'filmstrip') {
    const isHorizontal = width >= height;
    const sprocketsCount = isHorizontal ? Math.max(12, Math.floor(width / 46)) : Math.max(10, Math.floor(height / 46));
    return (
      <div
        className="w-full h-full relative flex flex-col justify-between rounded-[3px]"
        style={{
          backgroundColor: frameColor,
          padding: isHorizontal ? '38px 22px' : '22px 38px',
          boxShadow: shadowCss,
        }}
      >
        <div
          className={`pointer-events-none absolute flex justify-around items-center ${
            isHorizontal ? 'top-2 left-4 right-4 flex-row' : 'left-2 top-4 bottom-4 flex-col'
          }`}
        >
          {Array.from({ length: sprocketsCount }, (_, i) => (
            <div
              key={i}
              className="rounded-[2px] bg-zinc-200/80"
              style={{ width: isHorizontal ? 19 : 13, height: isHorizontal ? 13 : 19 }}
            />
          ))}
        </div>

        <div
          className={`pointer-events-none absolute flex justify-around items-center ${
            isHorizontal ? 'bottom-2 left-4 right-4 flex-row' : 'right-2 top-4 bottom-4 flex-col'
          }`}
        >
          {Array.from({ length: sprocketsCount }, (_, i) => (
            <div
              key={i}
              className="rounded-[2px] bg-zinc-200/80"
              style={{ width: isHorizontal ? 19 : 13, height: isHorizontal ? 13 : 19 }}
            />
          ))}
        </div>

        <div
          className="pointer-events-none absolute top-[2px] left-6 right-6 flex justify-between text-[12px] font-bold tracking-widest opacity-80"
          style={{ color: accentColor, fontFamily: '"Space Mono", monospace' }}
        >
          <span>{caption || 'KODAK 400'}</span>
          <span>35MM</span>
          {slots.map((_, i) => (
            <span key={i}>{`${i + 12}A`}</span>
          ))}
        </div>

        <div className={`w-full h-full min-h-0 min-w-0 flex gap-3.5 overflow-hidden ${isHorizontal ? 'flex-row' : 'flex-col'}`}>
          {slots.map((_, idx) => (
            <div key={idx} className="flex-1 min-w-0 min-h-0 h-full overflow-hidden rounded-[2px] bg-zinc-900">
              {renderSlot(idx)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. POSTAGE STAMP (Ref 3 & Ref 5 sleek monochrome archival stamp)
  if (variant === 'postage-stamp') {
    const clipId = `stamp-clip-${id}`;
    const insetX = Math.round(width * 0.082);
    const insetTop = Math.round(height * 0.075);
    const insetBottom = Math.round(height * 0.145);
    return (
      <div
        className="w-full h-full relative"
        style={{
          filter: showShadow ? 'drop-shadow(0 14px 24px rgba(8, 10, 14, 0.32))' : undefined,
        }}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <clipPath id={clipId}>
              <path d={stampPath} />
            </clipPath>
          </defs>
          <path d={stampPath} fill={frameColor} stroke="rgba(24,24,27,0.16)" strokeWidth="2" />
        </svg>

        <div
          className="absolute overflow-hidden border border-stone-300/80"
          style={{
            left: insetX,
            right: insetX,
            top: insetTop,
            bottom: insetBottom,
          }}
        >
          {renderSlot(0)}
        </div>

        <div
          className="absolute bottom-[4.5%] left-[9%] right-[9%] flex items-center justify-between font-bold tracking-widest uppercase pointer-events-none"
          style={{
            color: accentColor,
            fontFamily: '"Space Mono", monospace',
            fontSize: `${Math.max(13, Math.round(width * 0.048))}px`,
          }}
        >
          <span>{caption || 'AIR MAIL'}</span>
          <span>26</span>
        </div>

        <svg
          className="pointer-events-none absolute -top-1 -right-1 w-[96px] h-[96px] opacity-30"
          viewBox="0 0 100 100"
        >
          <circle cx="50" cy="50" r="32" fill="none" stroke="#27272a" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="50" cy="50" r="22" fill="none" stroke="#27272a" strokeWidth="1.4" />
        </svg>
      </div>
    );
  }

  // 6. MINI-GRID (Sleek editorial thin-framed multi-photo stack)
  if (variant === 'mini-grid') {
    const isVerticalStrip = gridLayout === '1x4' || gridLayout === '1x3';
    const cols = isVerticalStrip ? 1 : 2;
    const rows = gridLayout === '1x4' ? 4 : gridLayout === '1x3' ? 3 : gridLayout === '2x3' ? 3 : 2;
    const pad = 12;
    const headerH = caption ? 34 : 0;
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');

    return (
      <div
        className="w-full h-full relative rounded-[5px] flex flex-col border border-black/10"
        style={{
          backgroundColor: frameColor,
          padding: `${pad}px`,
          boxShadow: shadowCss,
        }}
      >
        {renderTape()}
        {caption && (
          <div
            className="flex items-center justify-between pb-2 px-1 uppercase font-bold tracking-[0.18em] shrink-0"
            style={{
              height: `${headerH}px`,
              fontFamily: '"Space Mono", monospace',
              fontSize: '15px',
              color: isDark ? '#e4e4e7' : '#27272a',
            }}
          >
            <span className="truncate">{caption}</span>
            <span style={{ color: accentColor }}>•</span>
          </div>
        )}
        <div
          className="flex-1 min-h-0 min-w-0 grid gap-2.5 overflow-hidden"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {slots.map((_, idx) => (
            <div key={idx} className="w-full h-full min-h-0 min-w-0 overflow-hidden rounded-[2px] bg-zinc-900">
              {renderSlot(idx)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 7. SLEEK BRUSHED SILVER / GUNMETAL DIGICAM LCD (Ref 2 JFK authentic pocket cam!)
  if (variant === 'digicam') {
    return (
      <div
        className="w-full h-full relative rounded-[28px] p-5 flex items-stretch gap-4 border border-white/55"
        style={{
          background: `linear-gradient(145deg, #e5e7eb 0%, ${frameColor} 48%, #71717a 100%)`,
          boxShadow: shadowCss,
        }}
      >
        <div className="pointer-events-none absolute -top-3 left-11 w-20 h-3.5 rounded-t-md bg-gradient-to-b from-zinc-200 to-zinc-400 border border-zinc-500/40" />

        {/* LCD Screen */}
        <div className="flex-1 min-w-0 min-h-0 relative rounded-[12px] bg-zinc-950 p-2 shadow-inner flex flex-col">
          <div className="relative flex-1 min-w-0 min-h-0 rounded-[8px] overflow-hidden">
            {renderSlot(0)}
            <div
              className="pointer-events-none absolute inset-0 p-3 flex flex-col justify-between text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
              style={{ fontFamily: '"Space Mono", monospace' }}
            >
              <div className="flex items-center justify-between text-[14px] font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: accentColor }} />
                  {caption || 'REC'}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-black/50 text-[13px]">ISO 400</span>
              </div>
              <div className="flex items-center justify-between text-[14px] text-amber-400 font-bold">
                <span>[ + ]</span>
                <span>&apos;26 12 16</span>
              </div>
            </div>
          </div>
        </div>

        {/* Metallic Camera Controls */}
        <div className="w-[23%] flex flex-col items-center justify-between py-2.5 px-1 select-none pointer-events-none">
          <div className="w-full flex items-center justify-between px-1.5">
            <span className="text-[11px] font-extrabold tracking-widest text-zinc-700">W · T</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
          </div>
          <div className="w-[94px] h-[94px] rounded-full bg-gradient-to-br from-zinc-100 to-zinc-400 border border-zinc-500/50 shadow-inner flex items-center justify-center relative">
            <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-b from-zinc-200 to-zinc-300 border border-zinc-400 flex items-center justify-center text-[11px] font-bold text-zinc-700">
              OK
            </div>
            <span className="absolute top-1.5 text-[9px] font-bold text-zinc-600">▲</span>
            <span className="absolute bottom-1.5 text-[9px] font-bold text-zinc-600">▼</span>
            <span className="absolute left-2 text-[9px] font-bold text-zinc-600">◀</span>
            <span className="absolute right-2 text-[9px] font-bold text-zinc-600">▶</span>
          </div>
          <div className="flex gap-2.5">
            <div className="w-8 h-8 rounded-full bg-zinc-300 border border-zinc-500/40 flex items-center justify-center text-[9px] font-bold text-zinc-700">
              MENU
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-300 border border-zinc-500/40 flex items-center justify-center text-[9px] font-bold text-zinc-700">
              DISP
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 8. AUTHENTIC APPLE AIRDROP MODAL (Ref 3 & Ref 5 — crisp proportions, zero text clipping!)
  if (variant === 'airdrop') {
    return (
      <div
        className="w-full h-full rounded-[22px] overflow-hidden flex flex-col border border-white/80"
        style={{
          backgroundColor: frameColor,
          boxShadow: shadowCss,
        }}
      >
        <div className="px-5 pt-4 pb-3 text-center shrink-0">
          <div className="text-[24px] font-bold text-zinc-900 leading-tight">{caption || 'AirDrop'}</div>
          <div className="text-[16px] text-zinc-600 mt-0.5 leading-snug truncate">
            {subCaption || '"iPhone" would like to share a photo.'}
          </div>
        </div>
        <div className="flex-1 min-h-0 min-w-0 mx-3.5 mb-3.5 rounded-[10px] overflow-hidden bg-zinc-900">{renderSlot(0)}</div>
        <div className="grid grid-cols-2 border-t border-zinc-300/90 h-[62px] shrink-0 text-[22px] font-medium">
          <div className="flex items-center justify-center border-r border-zinc-300/90 text-zinc-500">Decline</div>
          <div className="flex items-center justify-center font-semibold" style={{ color: accentColor }}>
            Accept
          </div>
        </div>
      </div>
    );
  }

  // 9. AUTHENTIC MACOS FINDER / PHOTOS GALLERY WINDOW (Ref 5 — crisp contrast, zero washout!)
  if (variant === 'macos-window') {
    return (
      <div
        className="w-full h-full rounded-[16px] overflow-hidden flex flex-col border border-zinc-300/90"
        style={{
          backgroundColor: frameColor,
          boxShadow: shadowCss,
        }}
      >
        <div className="h-[48px] px-4 bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] border-b border-zinc-300/80 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-[#ff5f57] inline-block border border-black/10" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#febc2e] inline-block border border-black/10" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#28c840] inline-block border border-black/10" />
          </div>
          <div
            className="flex-1 mx-2 px-3 py-1 rounded-md bg-white/95 border border-zinc-300/70 text-zinc-700 text-[15px] font-semibold truncate"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {caption || 'Photos / Archive 2026'}
          </div>
        </div>

        {slots.length >= 6 ? (
          <div className="flex-1 min-h-0 min-w-0 p-2.5 grid grid-cols-3 grid-rows-2 gap-2.5 bg-white overflow-hidden">
            {slots.slice(0, 6).map((_, idx) => (
              <div key={idx} className="min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">
                {renderSlot(idx)}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 min-h-0 min-w-0 p-2.5 grid grid-cols-6 grid-rows-2 gap-2.5 bg-white overflow-hidden">
            <div className="col-span-3 row-span-1 min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">{renderSlot(0)}</div>
            <div className="col-span-3 row-span-1 min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">{renderSlot(1)}</div>
            <div className="col-span-2 row-span-1 min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">{renderSlot(2)}</div>
            <div className="col-span-2 row-span-1 min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">{renderSlot(3)}</div>
            <div className="col-span-2 row-span-1 min-h-0 min-w-0 rounded-[6px] overflow-hidden bg-zinc-900">{renderSlot(4)}</div>
          </div>
        )}
      </div>
    );
  }

  // 10. OPEN SPIRAL SKETCHBOOK SPREAD (Archival neutral ivory / charcoal)
  if (variant === 'spiral-notebook') {
    const rings = 14;
    const isDark = frameColor.toLowerCase().startsWith('#1') || frameColor.toLowerCase().startsWith('#2');
    return (
      <div
        className="w-full h-full relative rounded-[12px] flex overflow-visible"
        style={{
          backgroundColor: frameColor,
          boxShadow: shadowCss,
          border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(60, 52, 44, 0.22)',
        }}
      >
        <div
          className="flex-1 relative p-6 pr-10 overflow-hidden rounded-l-[10px]"
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(rgba(255,255,255,0.14) 1.5px, transparent 1.5px)'
              : 'radial-gradient(rgba(60,55,48,0.2) 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
        >
          <div
            className={`text-[15px] uppercase tracking-[0.22em] font-bold mb-3 ${isDark ? 'text-zinc-400' : 'text-stone-500'}`}
            style={{ fontFamily: '"Space Mono", monospace' }}
          >
            {subCaption || 'VOL. 04 • ARCHIVE'}
          </div>
          {slots.length >= 6 ? (
            <div className="flex flex-col gap-3 h-[84%] min-h-0">
              <div className="h-[48%] min-h-0 bg-white p-2 shadow-lg -rotate-1 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={-3} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(0)}</div>
              </div>
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-3">
                <div className="min-h-0 min-w-0 bg-white p-1.5 shadow-lg rotate-1 relative flex">
                  <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(1)}</div>
                </div>
                <div className="min-h-0 min-w-0 bg-white p-1.5 shadow-lg -rotate-1 relative flex">
                  <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(2)}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 h-[84%] min-h-0 justify-center">
              <div className="h-[46%] min-h-0 bg-white p-2 shadow-lg -rotate-1.5 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={-4} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(0)}</div>
              </div>
              <div className="h-[46%] min-h-0 bg-white p-2 shadow-lg rotate-1.5 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={5} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(1)}</div>
              </div>
            </div>
          )}
        </div>

        <div className="w-[24px] relative shrink-0 bg-gradient-to-r from-black/25 via-black/10 to-black/25 flex flex-col justify-around py-5 items-center z-20 pointer-events-none">
          {Array.from({ length: rings }, (_, i) => (
            <div key={i} className="relative flex items-center justify-center w-full">
              <div className="w-3 h-3 rounded-full bg-zinc-600/75 absolute -left-3" />
              <div className="w-3 h-3 rounded-full bg-zinc-600/75 absolute -right-3" />
              <div className="w-[52px] h-[8px] rounded-full bg-gradient-to-b from-zinc-200 via-zinc-500 to-zinc-800 shadow-sm" />
            </div>
          ))}
        </div>

        <div
          className="flex-1 relative p-6 pl-10 overflow-hidden rounded-r-[10px] flex flex-col justify-between"
          style={{
            backgroundImage: isDark
              ? 'repeating-linear-gradient(to bottom, transparent, transparent 34px, rgba(255,255,255,0.08) 34px, rgba(255,255,255,0.08) 35px)'
              : 'repeating-linear-gradient(to bottom, transparent, transparent 34px, rgba(80,95,120,0.16) 34px, rgba(80,95,120,0.16) 35px)',
          }}
        >
          {slots.length >= 6 ? (
            <div className="flex flex-col gap-3 h-[80%] min-h-0">
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-3">
                <div className="min-h-0 min-w-0 bg-white p-1.5 shadow-lg rotate-1 relative flex">
                  <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(3)}</div>
                </div>
                <div className="min-h-0 min-w-0 bg-white p-1.5 shadow-lg -rotate-1 relative flex">
                  <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(4)}</div>
                </div>
              </div>
              <div className="h-[48%] min-h-0 bg-white p-2 shadow-lg rotate-1 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={4} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(5)}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 h-[80%] min-h-0 justify-center">
              <div className="h-[46%] min-h-0 bg-white p-2 shadow-lg rotate-1.5 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={-5} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(2)}</div>
              </div>
              <div className="h-[46%] min-h-0 bg-white p-2 shadow-lg -rotate-1.5 relative flex">
                <FrostedTape className="-top-3 left-1/2 -translate-x-1/2 w-20 h-5" rotate={3} />
                <div className="w-full h-full min-h-0 overflow-hidden">{renderSlot(3)}</div>
              </div>
            </div>
          )}
          <div
            className="text-center px-3 pt-2 leading-tight truncate font-bold tracking-wide"
            style={{
              fontFamily: captionFont,
              fontSize: '26px',
              color: isDark ? '#e4e4e7' : '#27272a',
            }}
          >
            {caption || 'STILL FRAMES • 2026'}
          </div>
        </div>
      </div>
    );
  }

  // 11. EDITORIAL ARCHIVE POSTCARD
  if (variant === 'postcard') {
    return (
      <div
        className="w-full h-full rounded-[4px] p-4 flex gap-4 border border-stone-400/50"
        style={{
          backgroundColor: frameColor,
          boxShadow: shadowCss,
        }}
      >
        <div className="w-[56%] h-full rounded-[2px] overflow-hidden bg-zinc-900">{renderSlot(0)}</div>
        <div className="flex-1 min-w-0 flex flex-col justify-between border-l border-dashed border-stone-400/70 pl-4 py-1">
          <div className="flex items-start justify-between gap-2">
            <div
              className="text-[16px] font-bold tracking-[0.2em] uppercase truncate"
              style={{ color: accentColor, fontFamily: '"Space Mono", monospace' }}
            >
              {caption || 'POSTCARD'}
            </div>
            <div className="w-12 h-16 border border-dashed border-stone-400 flex items-center justify-center text-[10px] font-bold text-stone-400 shrink-0">
              STAMP
            </div>
          </div>
          <div
            className="text-[22px] leading-snug text-stone-800 my-auto font-medium"
            style={{ fontFamily: captionFont }}
          >
            {subCaption || 'recap singkat dari perjalanan minggu ini.'}
          </div>
          <div className="space-y-2.5 opacity-40">
            <div className="h-[1.5px] bg-stone-500 w-full" />
            <div className="h-[1.5px] bg-stone-500 w-[82%]" />
          </div>
        </div>
      </div>
    );
  }

  // 12. SMARTPHONE MOCKUP (4-Photo Camera Roll Grid)
  if (variant === 'phone-mockup') {
    return (
      <div
        className="w-full h-full rounded-[48px] p-3.5 flex flex-col border-[5px] border-zinc-700 relative"
        style={{
          backgroundColor: frameColor,
          boxShadow: shadowCss,
        }}
      >
        <div className="mx-auto w-[114px] h-[26px] rounded-full bg-black mb-2.5 mt-1 shrink-0" />
        <div className="flex-1 min-h-0 min-w-0 rounded-[32px] bg-zinc-950 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between text-white shrink-0">
            <span className="text-[17px] font-bold">{caption || 'Camera Roll'}</span>
            <span className="text-[14px] font-semibold" style={{ color: accentColor }}>
              Select
            </span>
          </div>
          <div
            className={`flex-1 min-h-0 min-w-0 p-2 grid grid-cols-2 gap-2 overflow-hidden ${
              slots.length >= 6 ? 'grid-rows-3' : 'grid-rows-2'
            }`}
          >
            {slots.map((_, idx) => (
              <div key={idx} className="w-full h-full min-h-0 min-w-0 rounded-[8px] overflow-hidden bg-zinc-900">
                {renderSlot(idx)}
              </div>
            ))}
          </div>
          <div className="h-7 flex items-center justify-center shrink-0">
            <div className="w-[110px] h-1 rounded-full bg-zinc-500/80" />
          </div>
        </div>
      </div>
    );
  }

  // 13. AIRPLANE WINDOW
  if (variant === 'airplane-window') {
    return (
      <div
        className="w-full h-full rounded-[170px] p-5 flex items-center justify-center border-2 border-zinc-300"
        style={{
          background: `linear-gradient(155deg, #f8fafc 0%, ${frameColor} 58%, #94a3b8 100%)`,
          boxShadow: shadowCss,
        }}
      >
        <div className="w-full h-full rounded-[145px] p-3 bg-gradient-to-b from-zinc-300 to-zinc-100 shadow-inner">
          <div className="w-full h-full rounded-[132px] overflow-hidden relative shadow-[inset_0_12px_24px_rgba(0,0,0,0.42)]">
            {renderSlot(0)}
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-[12%] bg-gradient-to-b from-white/95 to-zinc-200/95 border-b border-zinc-300 flex items-end justify-center pb-1.5">
              <div className="w-14 h-1.5 rounded-full bg-zinc-400/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 14. RETRO 90s BEIGE CRT COMPUTER MONITOR (Ref 5 Yoon Jaehyuk iconic prop!)
  if (variant === 'crt-monitor') {
    return (
      <div className="w-full h-full flex flex-col items-center select-none" style={{ filter: showShadow ? 'drop-shadow(0 22px 34px rgba(8,10,14,0.44))' : undefined }}>
        {/* Main CRT Monitor Shell */}
        <div
          className="w-full flex-1 min-h-0 rounded-[18px] p-5 pb-7 flex flex-col border-2 border-stone-400/70 relative"
          style={{
            background: `linear-gradient(155deg, #ebe6d8 0%, ${frameColor || '#d6cfc0'} 62%, #b5ad9c 100%)`,
          }}
        >
          {/* Recessed CRT Glass Screen Bezel */}
          <div className="flex-1 min-h-0 rounded-[12px] bg-[#2a2926] p-3 shadow-[inset_0_6px_16px_rgba(0,0,0,0.75)] flex flex-col">
            <div className="flex-1 min-h-0 rounded-[10px] overflow-hidden relative bg-zinc-950">
              {renderSlot(0)}
              {/* Subtle CRT scanline sheen */}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 1px, transparent 1px, transparent 4px)',
                }}
              />
            </div>
          </div>

          {/* Monitor bottom control strip (brand badge + power LED) */}
          <div className="pt-3 px-2 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span
                className="text-[13px] font-bold tracking-[0.2em] uppercase text-stone-600"
                style={{ fontFamily: '"Space Mono", monospace' }}
              >
                {caption || 'RETRO CRT-98'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-7 h-2.5 rounded-sm bg-stone-400/80 border border-stone-500/40" />
              <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            </div>
          </div>
        </div>

        {/* Swivel Neck */}
        <div className="w-[34%] h-[16px] bg-gradient-to-b from-stone-500 to-stone-400 border-x border-stone-600/40 shrink-0" />
        {/* Base Desktop CPU / Keyboard Shelf */}
        <div className="w-[88%] h-[36px] rounded-[6px] bg-gradient-to-b from-[#e4dfd1] to-[#beb6a4] border border-stone-500/50 px-5 flex items-center justify-between shrink-0">
          <div className="w-[42%] h-2.5 rounded-sm bg-stone-700/75" />
          <div className="flex gap-1.5">
            <span className="w-4 h-3 rounded-[2px] bg-stone-500/70" />
            <span className="w-4 h-3 rounded-[2px] bg-stone-500/70" />
          </div>
        </div>
      </div>
    );
  }

  // 15. CLEAN EDITORIAL BORDERED PHOTO CARD (Ref 5 Snapcore crisp thin white border!)
  return (
    <div
      className="w-full h-full rounded-[6px] overflow-hidden border-[6px]"
      style={{
        borderColor: frameColor,
        boxShadow: shadowCss,
      }}
    >
      {renderSlot(0)}
    </div>
  );
};
