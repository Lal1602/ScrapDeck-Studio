import React, { useMemo } from 'react';
import { BackgroundElement, FilmFilter, MediaAsset } from '../../types/scene';
import { getBrushFadeMaskDataUrl, getTopoAtlasTileDataUrl } from '../../utils/filters';
import { isDarkHex } from '../../utils/adaptiveGrid';
import { generateTornPolygon, pointsToCssPolygon, pointsToSvgPath } from '../../utils/geometry';
import { PhotoSlotView } from './PhotoSlotView';

interface BackgroundViewProps {
  element: BackgroundElement;
  mediaMap: Record<string, MediaAsset>;
  globalFilter: FilmFilter;
  isSelected: boolean;
  onSelect: (id: string, slotIndex?: number) => void;
  onAssignMedia: (elementId: string, slotIndex: number, mediaId: string) => void;
  onSwapSlots: (fromElId: string, fromSlotIdx: number, toElId: string, toSlotIdx: number) => void;
}

export const BackgroundView: React.FC<BackgroundViewProps> = ({
  element,
  mediaMap,
  globalFilter,
  isSelected,
  onSelect,
  onAssignMedia,
  onSwapSlots,
}) => {
  const {
    width,
    height,
    tornEdge,
    tornSeed,
    blendMode,
    featherWidth = 300,
    fillType,
    color,
    colorEnd,
    gradientAngle,
    paperTexture,
    slot,
  } = element;

  // Determine effective seam mode (supports both new blendMode and legacy tornEdge)
  const effectiveBlend =
    blendMode ?? (tornEdge === 'diagonal-right' || tornEdge === 'diagonal-left' ? 'diagonal-torn' : tornEdge !== 'none' ? 'torn-edge' : 'none');

  const isTornMode =
    (effectiveBlend === 'diagonal-torn' || effectiveBlend === 'torn-edge') && tornEdge !== 'none';
  const isFeatherMode = effectiveBlend === 'soft-feather' || effectiveBlend === 'brush-fade';

  const { outerClip, innerClip, outerSvgPath } = useMemo(() => {
    if (!isTornMode) {
      return { outerClip: undefined, innerClip: undefined, outerSvgPath: '' };
    }
    const outerPts = generateTornPolygon(width, height, tornEdge, tornSeed, 24);
    const innerPts = generateTornPolygon(width, height, tornEdge, tornSeed + 7, 16).map((p) => {
      if (tornEdge === 'right' || tornEdge === 'diagonal-right') {
        return { x: Math.max(0, p.x - 10), y: p.y };
      }
      if (tornEdge === 'left' || tornEdge === 'diagonal-left') {
        return { x: Math.min(width, p.x + 10), y: p.y };
      }
      return p;
    });
    return {
      outerClip: pointsToCssPolygon(outerPts, width, height),
      innerClip: pointsToCssPolygon(innerPts, width, height),
      outerSvgPath: pointsToSvgPath(outerPts),
    };
  }, [width, height, tornEdge, tornSeed, isTornMode]);

  const featherMaskStyle = useMemo((): React.CSSProperties | undefined => {
    if (!isFeatherMode) return undefined;
    const fw = Math.max(120, Math.min(width * 0.45, featherWidth));
    const ratio = fw / Math.max(1, width);

    if (effectiveBlend === 'brush-fade') {
      const maskUrl = getBrushFadeMaskDataUrl(tornSeed, ratio);
      if (maskUrl) {
        return {
          WebkitMaskImage: `url(${maskUrl})`,
          maskImage: `url(${maskUrl})`,
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
        };
      }
    }

    // Silky multi-stop S-curve alpha feather (zero Mach-band seam lines)
    const solidEnd = Math.max(0, 100 - ratio * 100);
    const p20 = solidEnd + ratio * 20;
    const p45 = solidEnd + ratio * 45;
    const p70 = solidEnd + ratio * 70;
    const p88 = solidEnd + ratio * 88;
    const grad = `linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${solidEnd.toFixed(2)}%, rgba(0,0,0,0.88) ${p20.toFixed(2)}%, rgba(0,0,0,0.56) ${p45.toFixed(2)}%, rgba(0,0,0,0.22) ${p70.toFixed(2)}%, rgba(0,0,0,0.05) ${p88.toFixed(2)}%, rgba(0,0,0,0) 100%)`;
    return {
      WebkitMaskImage: grad,
      maskImage: grad,
    };
  }, [isFeatherMode, effectiveBlend, width, featherWidth, tornSeed]);

  const bgCss: React.CSSProperties =
    fillType === 'gradient'
      ? { background: `linear-gradient(${gradientAngle ?? 135}deg, ${color}, ${colorEnd ?? '#ffffff'})` }
      : { backgroundColor: color };

  const textureStyle = useMemo((): React.CSSProperties | undefined => {
    if (paperTexture === 'grid') {
      return {
        backgroundImage:
          'linear-gradient(to right, rgba(60,55,48,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(60,55,48,0.08) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      };
    }
    if (paperTexture === 'dot') {
      return {
        backgroundImage: 'radial-gradient(rgba(60,55,48,0.16) 2px, transparent 2px)',
        backgroundSize: '28px 28px',
      };
    }
    if (paperTexture === 'linen') {
      return {
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(110,92,72,0.04) 0px, rgba(110,92,72,0.04) 2px, transparent 2px, transparent 7px), repeating-linear-gradient(90deg, rgba(110,92,72,0.035) 0px, rgba(110,92,72,0.035) 2px, transparent 2px, transparent 7px)',
      };
    }
    if (paperTexture === 'kraft') {
      return {
        backgroundImage:
          'radial-gradient(rgba(120, 82, 46, 0.08) 1.5px, transparent 1.5px), linear-gradient(125deg, rgba(212,182,140,0.22), rgba(182,146,102,0.14))',
        backgroundSize: '18px 18px, 100% 100%',
      };
    }
    if (paperTexture === 'topo-atlas') {
      const dark = isDarkHex(color);
      const tileUrl = getTopoAtlasTileDataUrl(dark);
      return {
        backgroundImage: `url("${tileUrl}"), radial-gradient(${dark ? 'rgba(216,227,203,0.08)' : 'rgba(38,54,40,0.10)'} 1.2px, transparent 1.2px)`,
        backgroundSize: '720px 720px, 24px 24px',
        backgroundRepeat: 'repeat, repeat',
      };
    }
    return undefined;
  }, [paperTexture, color]);

  return (
    <div
      className="w-full h-full relative"
      style={{
        ...(featherMaskStyle ?? {}),
        filter:
          isTornMode && element.tornShadow
            ? 'drop-shadow(0px 6px 14px rgba(18, 14, 10, 0.24))'
            : undefined,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(element.id, -1);
      }}
    >
      {/* White fibrous torn-paper underlayer */}
      {isTornMode && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: element.tornPaperColor ?? '#fbf7ef',
            clipPath: outerClip,
          }}
        />
      )}

      {/* Main clipped content */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          ...bgCss,
          clipPath: isTornMode ? innerClip : undefined,
        }}
      >
        {fillType === 'photo' && slot ? (
          <>
            <PhotoSlotView
              elementId={element.id}
              slotIndex={-1}
              slot={slot}
              mediaMap={mediaMap}
              globalFilter={globalFilter}
              isSelectedSlot={isSelected}
              className="w-full h-full"
              onSelectSlot={onSelect}
              onAssignMedia={onAssignMedia}
              onSwapSlots={onSwapSlots}
            />
            {paperTexture === 'topo-atlas' && (
              <>
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(155deg, ${color}a8 0%, ${color}78 52%, ${colorEnd ?? color}9e 100%)`,
                  }}
                />
                {textureStyle && (
                  <div className="absolute inset-0 pointer-events-none opacity-80" style={textureStyle} />
                )}
              </>
            )}
          </>
        ) : (
          textureStyle && <div className="absolute inset-0 pointer-events-none" style={textureStyle} />
        )}
      </div>

      {/* Subtle fibrous highlight line along torn edge */}
      {isTornMode && outerSvgPath && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
        >
          <path d={outerSvgPath} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={2} />
        </svg>
      )}
    </div>
  );
};
