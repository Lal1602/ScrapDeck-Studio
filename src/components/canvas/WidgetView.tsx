import React from 'react';
import { WidgetElement } from '../../types/scene';
import { mulberry32 } from '../../utils/geometry';

interface WidgetViewProps {
  element: WidgetElement;
}

export const WidgetView: React.FC<WidgetViewProps> = ({ element }) => {
  const {
    variant,
    width,
    height,
    title,
    subtitle,
    dateText,
    bgColor,
    textColor,
    accentColor,
    items = [],
    showBinderClip,
    seed = 505,
  } = element;

  // 1. THERMAL RECEIPT + MATTE BLACK BINDER CLIP (Ref 3 — fixed spacing, zero barcode overlap!)
  if (variant === 'receipt') {
    const rand = mulberry32(seed);
    const bars = Array.from({ length: 34 }, () => (rand() > 0.45 ? 4 : 2));
    return (
      <div className="w-full h-full relative pt-6">
        {showBinderClip && (
          <svg
            viewBox="0 0 120 92"
            className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 w-[98px] h-[76px] z-20 drop-shadow-[0_6px_12px_rgba(0,0,0,0.34)]"
          >
            <path
              d="M44 48 C30 12, 50 4, 60 18 C70 4, 90 12, 76 48"
              fill="none"
              stroke="#d4d4d8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path d="M22 46 L98 46 L106 84 L14 84 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="20" y="72" width="80" height="4.5" rx="2" fill="#52525b" />
          </svg>
        )}

        <div
          className="w-full h-full flex flex-col justify-between px-6 pt-8 pb-7 relative shadow-[0_18px_38px_rgba(0,0,0,0.28)] overflow-hidden"
          style={{
            backgroundColor: bgColor,
            color: textColor,
            fontFamily: '"Space Mono", monospace',
            clipPath:
              'polygon(0% 0%, 100% 0%, 100% 97%, 96% 100%, 92% 97%, 88% 100%, 84% 97%, 80% 100%, 76% 97%, 72% 100%, 68% 97%, 64% 100%, 60% 97%, 56% 100%, 52% 97%, 48% 100%, 44% 97%, 40% 100%, 36% 97%, 32% 100%, 28% 97%, 24% 100%, 20% 97%, 16% 100%, 12% 97%, 8% 100%, 4% 97%, 0% 100%)',
          }}
        >
          {/* Header */}
          <div className="text-center border-b border-dashed border-stone-400/80 pb-3 shrink-0">
            <div className="text-[24px] font-bold tracking-wider uppercase leading-tight truncate">{title || 'RECEIPT'}</div>
            <div className="text-[13px] opacity-70 mt-1 tracking-[0.18em] uppercase truncate">{subtitle}</div>
            <div className="text-[12px] opacity-55 mt-0.5">{dateText}</div>
          </div>

          {/* Itemized list — strictly bounded so it never touches footer */}
          <div className="flex-1 min-h-0 overflow-hidden py-3 flex flex-col justify-center gap-2.5">
            {items.slice(0, 6).map((item, idx) => (
              <div key={idx} className="flex items-baseline justify-between gap-2 text-[16px] leading-snug">
                <span className="truncate font-semibold">{item.label}</span>
                <span className="font-bold shrink-0" style={{ color: accentColor }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          {/* Footer + Barcode — dedicated shrink-0 block */}
          <div className="border-t border-dashed border-stone-400/80 pt-3 text-center shrink-0">
            <div className="flex items-center justify-between text-[15px] font-bold mb-2.5">
              <span>TOTAL LOG</span>
              <span>SAVED</span>
            </div>
            <div className="flex items-stretch justify-center gap-[2.5px] h-[34px] px-3">
              {bars.map((bw, i) => (
                <div key={i} style={{ width: bw, backgroundColor: textColor }} className="opacity-85" />
              ))}
            </div>
            <div className="text-[10px] tracking-[0.32em] opacity-55 mt-1.5">NO SKIP • 2026</div>
          </div>
        </div>
      </div>
    );
  }

  // 2. IMESSAGE BUBBLE (Authentic Apple blue / dark gray)
  if (variant === 'imessage') {
    return (
      <div className="w-full h-full flex items-center">
        <div
          className="w-full px-5 py-3.5 rounded-[24px] rounded-br-[6px] shadow-[0_12px_28px_rgba(0,0,0,0.28)] flex items-center justify-between gap-3"
          style={{
            backgroundColor: bgColor,
            color: textColor,
            fontFamily: '"Plus Jakarta Sans", sans-serif',
          }}
        >
          <span className="text-[22px] font-semibold leading-snug truncate">{title}</span>
          {dateText && <span className="text-[13px] opacity-70 shrink-0 font-medium">{dateText}</span>}
        </div>
      </div>
    );
  }

  // 3. SPOTIFY NOW PLAYING CARD (Sleek dark glass)
  if (variant === 'spotify') {
    return (
      <div
        className="w-full h-full rounded-[20px] px-5 py-3.5 flex items-center gap-4 border border-white/15 shadow-[0_16px_34px_rgba(0,0,0,0.38)]"
        style={{
          backgroundColor: bgColor,
          color: textColor,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
        }}
      >
        <div
          className="w-[84px] h-[84px] rounded-[12px] shrink-0 flex items-center justify-center shadow-inner border border-white/10"
          style={{ background: `linear-gradient(135deg, ${accentColor}, #111318)` }}
        >
          <div className="w-9 h-9 rounded-full bg-black/55 border border-white/50 flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-white" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] uppercase tracking-[0.14em] font-bold" style={{ color: accentColor }}>
            <span>♫</span>
            <span className="truncate">{subtitle || 'NOW PLAYING'}</span>
          </div>
          <div className="text-[22px] font-bold truncate mt-0.5 leading-tight">{title}</div>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full w-[62%] rounded-full" style={{ backgroundColor: accentColor }} />
            </div>
            <span className="text-[13px] opacity-70 font-mono shrink-0">{dateText}</span>
          </div>
        </div>
      </div>
    );
  }

  // 4. IOS NOTIFICATION / STATUS PILL (Ref 2 & Ref 5)
  if (variant === 'ios-pill') {
    return (
      <div
        className="w-full h-full rounded-[20px] px-5 py-3 flex items-center justify-between gap-4 border border-white/25 shadow-[0_14px_30px_rgba(0,0,0,0.28)]"
        style={{
          backgroundColor: bgColor,
          color: textColor,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
        }}
      >
        <div className="min-w-0">
          <div className="text-[20px] font-bold truncate leading-tight">{title}</div>
          {subtitle && <div className="text-[15px] opacity-70 truncate mt-0.5">{subtitle}</div>}
        </div>
        {dateText && <span className="text-[14px] opacity-60 font-medium shrink-0">{dateText}</span>}
      </div>
    );
  }

  // 5. MINIMAL ARCHIVE MEMO / STICKY NOTE (matte archival off-white/slate, zero tacky neon)
  if (variant === 'sticky-note') {
    return (
      <div
        className="w-full h-full p-6 flex flex-col justify-between relative shadow-[0_16px_34px_rgba(0,0,0,0.26)] border border-black/10"
        style={{
          backgroundColor: bgColor,
          color: textColor,
        }}
      >
        {/* Frosted Scotch tape strip */}
        <div
          className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 w-[108px] h-[28px] -rotate-2"
          style={{
            backgroundColor: 'rgba(244, 242, 236, 0.58)',
            border: '1px solid rgba(255,255,255,0.45)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
          }}
        />
        <div className="text-[22px] font-extrabold uppercase tracking-wider leading-tight" style={{ fontFamily: '"Space Mono", monospace' }}>
          {title}
        </div>
        <div className="text-[26px] leading-snug my-auto font-medium" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
          {subtitle}
        </div>
        <div className="text-[14px] opacity-65 text-right font-mono">{dateText}</div>
      </div>
    );
  }

  // 6. MACOS FLOATING GLASS DOCK (Iconic Ref 5 Snapcore detail!)
  if (variant === 'macos-dock') {
    const apps = [
      { bg: '#2563eb', glyph: '☺', label: 'Finder' },
      { bg: '#18181b', glyph: '◎', label: 'Camera' },
      { bg: '#e4e4e7', glyph: '▣', label: 'Photos', darkText: true },
      { bg: '#22c55e', glyph: '●', label: 'Msg' },
      { bg: '#f59e0b', glyph: '▤', label: 'Notes' },
      { bg: '#ef4444', glyph: '♫', label: 'Music' },
    ];
    return (
      <div
        className="w-full h-full rounded-[24px] px-4 flex items-center justify-around gap-2.5 border border-white/45 shadow-[0_14px_34px_rgba(0,0,0,0.34)]"
        style={{
          backgroundColor: bgColor || 'rgba(245, 247, 250, 0.72)',
        }}
      >
        {apps.map((app, i) => (
          <div
            key={i}
            className="w-[54px] h-[54px] rounded-[14px] flex items-center justify-center text-[24px] font-bold shadow-md border border-white/25"
            style={{
              backgroundColor: app.bg,
              color: app.darkText ? '#18181b' : '#ffffff',
            }}
          >
            {app.glyph}
          </div>
        ))}
      </div>
    );
  }

  // 7. CAMERA VIEWFINDER HUD OVERLAY (Iconic Ref 5 Snapcore camera control pill!)
  if (variant === 'camera-hud') {
    return (
      <div
        className="w-full h-full rounded-[22px] px-5 py-3 flex items-center justify-between gap-4 border border-white/25 shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
        style={{
          backgroundColor: bgColor || 'rgba(15, 16, 20, 0.78)',
          color: textColor || '#ffffff',
          fontFamily: '"Space Mono", monospace',
        }}
      >
        <div className="flex items-center gap-2 text-[15px] font-bold">
          <span className="px-2 py-0.5 rounded-full bg-white/15 text-zinc-300">0.5×</span>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950">1×</span>
          <span className="px-2 py-0.5 rounded-full bg-white/15 text-zinc-300">2×</span>
        </div>
        <div className="text-[14px] tracking-widest uppercase font-bold opacity-85 truncate">
          {title || 'PHOTO'}
        </div>
        <div className="w-[46px] h-[46px] rounded-full border-[3px] border-white flex items-center justify-center shrink-0">
          <div className="w-[34px] h-[34px] rounded-full bg-white" />
        </div>
      </div>
    );
  }

  // 8. TORN VINTAGE BOOK-PAGE / QUOTE SCRAP (Refs 2 & 4!)
  if (variant === 'book-quote') {
    return (
      <div
        className="w-full h-full relative p-6 flex flex-col justify-between shadow-[0_18px_34px_rgba(0,0,0,0.28)]"
        style={{
          backgroundColor: bgColor || '#f2ece0',
          color: textColor || '#1f1d1a',
          clipPath:
            'polygon(1% 2%, 98% 0%, 100% 97%, 96% 100%, 88% 98%, 74% 100%, 58% 97%, 42% 100%, 24% 98%, 10% 100%, 0% 96%)',
          backgroundImage:
            'radial-gradient(rgba(120, 102, 82, 0.08) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        <div
          className="text-[21px] leading-[1.45] italic font-medium"
          style={{ fontFamily: '"Courier Prime", "Playfair Display", serif' }}
        >
          &ldquo;{subtitle || 'Someday, we will find what we are looking for. Or maybe something much greater than that.'}&rdquo;
        </div>
        <div className="pt-3 flex items-center justify-between border-t border-stone-400/40">
          <span
            className="text-[14px] font-bold tracking-wider uppercase opacity-75"
            style={{ fontFamily: '"Space Mono", monospace' }}
          >
            — {title || 'FIELD QUOTE'}
          </span>
          <span className="text-[12px] opacity-60 font-mono">{dateText || 'p. 20'}</span>
        </div>
      </div>
    );
  }

  // 9. HAND-CUT JAGGED PAPER STARBURST BADGE (Ref 1 "beloved summer!" style!)
  if (variant === 'starburst-badge') {
    return (
      <div
        className="w-full h-full relative flex items-center justify-center p-8 text-center"
        style={{ filter: 'drop-shadow(0 12px 22px rgba(0,0,0,0.3))' }}
      >
        <svg viewBox="0 0 320 200" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          <polygon
            points="16,42 54,62 66,12 114,44 166,8 198,46 254,18 258,66 308,82 268,122 292,168 232,160 202,194 156,162 104,192 84,152 24,166 52,118 8,88 46,72"
            fill={bgColor || '#fde047'}
            stroke="rgba(24,24,27,0.12)"
            strokeWidth="2"
          />
        </svg>
        <div className="relative z-10 px-4">
          <div
            className="text-[36px] font-extrabold leading-[1.06] tracking-tight"
            style={{
              color: textColor || '#dc2626',
              fontFamily: '"Shantell Sans", cursive',
            }}
          >
            {title || 'CORE MEMO!'}
          </div>
          {subtitle && (
            <div
              className="text-[15px] font-bold uppercase tracking-widest mt-1 opacity-80"
              style={{ color: textColor || '#18181b', fontFamily: '"Space Mono", monospace' }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 10. MICRO-ANNOTATION CALLOUT + CURVED INK POINTER ARROW (Refs 1, 2, 3, 4!)
  if (variant === 'micro-callout') {
    const dir = element.arrowDir || 'down-left';
    const arrowSvg =
      dir === 'down-left'
        ? 'M 95 14 C 58 18, 34 42, 22 76 M 14 58 L 22 78 L 38 66'
        : dir === 'down-right'
          ? 'M 25 14 C 62 18, 86 42, 98 76 M 82 66 L 98 78 L 106 58'
          : dir === 'up-right'
            ? 'M 25 76 C 62 72, 86 48, 98 14 M 82 24 L 98 12 L 106 32'
            : 'M 95 76 C 58 72, 34 48, 22 14 M 14 32 L 22 12 L 38 24';
    const arrowTop = dir.startsWith('up');
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 select-none pointer-events-none">
        {arrowTop && (
          <svg viewBox="0 0 120 90" className="w-[82px] h-[58px] overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
            <path d={arrowSvg} fill="none" stroke={accentColor || '#ffffff'} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        <div
          className="px-3.5 py-1.5 rounded-[4px] shadow-md text-center"
          style={{
            backgroundColor: bgColor === 'transparent' ? 'transparent' : bgColor,
            color: textColor || '#ffffff',
            fontFamily: '"Shantell Sans", cursive',
            fontSize: '26px',
            fontWeight: 700,
            lineHeight: 1.1,
            textShadow: bgColor === 'transparent' ? '0 3px 10px rgba(0,0,0,0.75)' : undefined,
          }}
        >
          {title || 'walk walk'}
        </div>
        {!arrowTop && (
          <svg viewBox="0 0 120 90" className="w-[82px] h-[58px] overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
            <path d={arrowSvg} fill="none" stroke={accentColor || '#ffffff'} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    );
  }

  // 11. VINTAGE TICKET STUB / BOARDING PASS (Fixed clean vertical layout — zero text collision!)
  return (
    <div
      className="w-full h-full relative rounded-[12px] flex overflow-hidden shadow-[0_16px_34px_rgba(0,0,0,0.28)] border border-stone-900/15"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        fontFamily: '"Space Mono", monospace',
      }}
    >
      <div className="pointer-events-none absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/25" />
      <div className="pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/25" />

      <div className="flex-1 min-w-0 px-7 py-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <span
            className="px-2.5 py-1 rounded text-[12px] font-bold uppercase tracking-widest text-white shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            PASS
          </span>
          <span className="text-[13px] font-bold opacity-65 truncate">{dateText}</span>
        </div>
        <div className="text-[23px] font-bold tracking-wider uppercase leading-snug truncate">{title}</div>
        <div className="text-[15px] opacity-80 font-semibold truncate">{subtitle}</div>
      </div>

      <div className="w-[92px] border-l-2 border-dashed border-stone-500/40 flex flex-col items-center justify-center p-2 bg-black/[0.04] shrink-0">
        <div className="text-[13px] font-bold tracking-widest -rotate-90 whitespace-nowrap opacity-75">
          NO. {String(Math.round(width + height)).slice(-4)}
        </div>
      </div>
    </div>
  );
};
