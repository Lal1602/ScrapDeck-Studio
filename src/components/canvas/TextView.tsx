import React, { useMemo } from 'react';
import { TextElement } from '../../types/scene';
import { mulberry32 } from '../../utils/geometry';

interface TextViewProps {
  element: TextElement;
}

// Refined editorial zine palette (unisex, high-contrast — zero neon candy slop)
const RANSOM_PALETTE = [
  { bg: '#141518', fg: '#f8f6f1' },
  { bg: '#f4f0e8', fg: '#141518' },
  { bg: '#1d4ed8', fg: '#ffffff' },
  { bg: '#dc2626', fg: '#ffffff' },
  { bg: '#27272a', fg: '#facc15' },
  { bg: '#d6d0c4', fg: '#18181b' },
  { bg: '#0f172a', fg: '#e2e8f0' },
  { bg: '#e5e7eb', fg: '#111827' },
];

const RANSOM_FONTS = [
  '"Playfair Display", serif',
  '"Plus Jakarta Sans", sans-serif',
  '"Space Mono", monospace',
  '"Instrument Serif", serif',
  '"Courier Prime", monospace',
];

export const TextView: React.FC<TextViewProps> = ({ element }) => {
  const {
    variant,
    content,
    fontFamily,
    fontSize,
    fontWeight,
    color,
    bgColor,
    strokeColor,
    align,
    letterSpacing = 0,
    lineHeight = 1.08,
    seed = 707,
  } = element;

  const ransomTiles = useMemo(() => {
    if (variant !== 'ransom-note') return [];
    const rand = mulberry32(seed);
    return Array.from(content).map((char, i) => {
      if (char === ' ') return { char, isSpace: true, bg: 'transparent', fg: color, rot: 0, font: fontFamily, dy: 0 };
      const pal = RANSOM_PALETTE[Math.floor(rand() * RANSOM_PALETTE.length)];
      const font = RANSOM_FONTS[Math.floor(rand() * RANSOM_FONTS.length)];
      const rot = (rand() - 0.5) * 11;
      const dy = (rand() - 0.5) * 8;
      return {
        char: i % 2 === 0 ? char.toUpperCase() : char,
        isSpace: false,
        bg: pal.bg,
        fg: pal.fg,
        rot,
        font,
        dy,
      };
    });
  }, [variant, content, seed, color, fontFamily]);

  const justify = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';

  // 1. RANSOM-NOTE CUTOUT MAGAZINE LETTERS (clean single-line fit so punctuation never orphans)
  if (variant === 'ransom-note') {
    return (
      <div className={`w-full h-full flex flex-nowrap items-center ${justify} gap-1 select-none overflow-visible`}>
        {ransomTiles.map((tile, idx) =>
          tile.isSpace ? (
            <span key={idx} className="shrink-0" style={{ width: Math.max(14, fontSize * 0.28) }} />
          ) : (
            <span
              key={idx}
              className="inline-flex shrink-0 items-center justify-center px-2.5 py-1 shadow-[0_6px_16px_rgba(0,0,0,0.34)] border border-black/20"
              style={{
                backgroundColor: tile.bg,
                color: tile.fg,
                fontFamily: tile.font,
                fontSize: `${fontSize}px`,
                fontWeight: 700,
                lineHeight: 1,
                transform: `translateY(${tile.dy.toFixed(1)}px) rotate(${tile.rot.toFixed(1)}deg)`,
              }}
            >
              {tile.char}
            </span>
          )
        )}
      </div>
    );
  }

  // 2. DYMO EMBOSSED TAPE LABEL
  if (variant === 'tape-label') {
    return (
      <div className={`w-full h-full flex items-center ${justify} select-none`}>
        <div
          className="px-4 py-2 rounded-[3px] uppercase tracking-[0.2em] shadow-[0_8px_18px_rgba(0,0,0,0.34)] border border-white/15 whitespace-nowrap"
          style={{
            backgroundColor: bgColor || '#141518',
            color,
            fontFamily,
            fontSize: `${fontSize}px`,
            fontWeight,
          }}
        >
          {content}
        </div>
      </div>
    );
  }

  // 3. EDITORIAL MASKING TAPE / TAG STRIP
  if (variant === 'highlighter') {
    return (
      <div className={`w-full h-full flex items-center ${justify} select-none`}>
        <div
          className="px-5 py-2 shadow-md whitespace-nowrap"
          style={{
            backgroundColor: bgColor || 'rgba(20, 22, 26, 0.86)',
            color,
            fontFamily,
            fontSize: `${fontSize}px`,
            fontWeight,
            lineHeight,
            clipPath: 'polygon(1% 3%, 99% 0%, 100% 96%, 0% 100%)',
          }}
        >
          {content}
        </div>
      </div>
    );
  }

  // 4. BOLD STREET DISPLAY TITLE (Ref 2 JFK crisp white punchy title!)
  if (variant === 'outlined-bubble') {
    return (
      <div
        className={`w-full h-full flex items-center ${justify} select-none whitespace-pre-wrap tracking-tight`}
        style={{
          fontFamily,
          fontSize: `${fontSize}px`,
          fontWeight,
          color,
          lineHeight,
          letterSpacing: `${letterSpacing}px`,
          textAlign: align,
          WebkitTextStroke: `5px ${strokeColor || '#111318'}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.38))',
        }}
      >
        {content}
      </div>
    );
  }

  // 5. CURVED ARCHED HANDWRITTEN TEXT (Ref 8 "UNTIL WE MEET AGAIN..." hugging over silhouettes!)
  if (variant === 'curved-arch') {
    const pathId = `curve-text-${element.id}`;
    const w = Math.max(200, element.width);
    const h = Math.max(100, element.height);
    const arch = element.curveStrength ?? 78;
    const startY = arch >= 0 ? h * 0.82 : h * 0.22;
    const ctrlY = arch >= 0 ? h * 0.82 - Math.abs(arch) * 1.45 : h * 0.22 + Math.abs(arch) * 1.45;
    const d = `M 24 ${startY.toFixed(1)} Q ${(w / 2).toFixed(1)} ${ctrlY.toFixed(1)} ${(w - 24).toFixed(1)} ${startY.toFixed(1)}`;
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
        <defs>
          <path id={pathId} d={d} />
        </defs>
        <text
          fill={color}
          fontFamily={fontFamily}
          fontSize={fontSize}
          fontWeight={fontWeight}
          letterSpacing={letterSpacing + 1.5}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {content}
          </textPath>
        </text>
      </svg>
    );
  }

  // 6. HOLLOW CHALK OUTLINE BLOCK LETTERS (Ref 7 "GET BUSY LIVING"!)
  if (variant === 'hollow-chalk') {
    return (
      <div
        className={`w-full h-full flex items-center ${justify} select-none whitespace-pre-wrap uppercase tracking-wider`}
        style={{
          fontFamily,
          fontSize: `${fontSize}px`,
          fontWeight: 800,
          color: 'transparent',
          lineHeight,
          textAlign: align,
          WebkitTextStroke: `3px ${color || '#ffffff'}`,
          filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))',
        }}
      >
        {content}
      </div>
    );
  }

  // 7. V7 VERTICAL MARGIN TYPOGRAPHY (Tokyo Risograph & Swiss Editorial margin index!)
  if (variant === 'vertical-margin') {
    return (
      <div
        className="w-full h-full flex items-center justify-center select-none overflow-visible"
        style={{
          writingMode: 'vertical-rl',
          textOrientation: 'mixed',
          fontFamily,
          fontSize: `${fontSize}px`,
          fontWeight,
          color,
          letterSpacing: `${Math.max(3, letterSpacing)}px`,
          lineHeight: 1.05,
        }}
      >
        {content}
      </div>
    );
  }

  // 8. V7 GIANT EDITORIAL NUMERAL (Monolith Gallery & Swiss Architectural deliberate overlap!)
  if (variant === 'editorial-numeral') {
    return (
      <div
        className={`w-full h-full flex flex-col justify-center ${
          align === 'right' ? 'items-end' : align === 'center' ? 'items-center' : 'items-start'
        } select-none`}
      >
        <div
          style={{
            fontFamily,
            fontSize: `${fontSize}px`,
            fontWeight,
            color,
            lineHeight: 0.88,
            letterSpacing: `${letterSpacing - 2}px`,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {content}
        </div>
        <div
          className="mt-2 h-[2px] w-[72%]"
          style={{ backgroundColor: strokeColor || color, opacity: 0.55 }}
        />
      </div>
    );
  }

  // 9. V7 EDITORIAL PULL-QUOTE WITH HAIRLINE VERTICAL RULE (Quiet Luxury / Herbarium / Riso!)
  if (variant === 'editorial-pullquote') {
    return (
      <div
        className="w-full h-full flex items-center select-none pl-5 border-l-[3px]"
        style={{
          borderColor: strokeColor || '#a68754',
          backgroundColor: bgColor || 'transparent',
          paddingRight: bgColor ? '18px' : undefined,
          paddingTop: bgColor ? '14px' : undefined,
          paddingBottom: bgColor ? '14px' : undefined,
        }}
      >
        <div
          className="italic whitespace-pre-wrap"
          style={{
            fontFamily,
            fontSize: `${fontSize}px`,
            fontWeight,
            color,
            lineHeight: lineHeight || 1.38,
            textAlign: align,
          }}
        >
          &ldquo;{content}&rdquo;
        </div>
      </div>
    );
  }

  // 10. STANDARD EDITORIAL / STREET TYPOGRAPHY
  return (
    <div
      className={`w-full h-full flex items-center ${justify} select-none whitespace-pre-wrap`}
      style={{
        fontFamily,
        fontSize: `${fontSize}px`,
        fontWeight,
        color,
        lineHeight,
        letterSpacing: `${letterSpacing}px`,
        textAlign: align,
        textShadow: strokeColor ? `0 4px 18px ${strokeColor}, 0 2px 4px ${strokeColor}` : '0 4px 16px rgba(0,0,0,0.45)',
      }}
    >
      {content}
    </div>
  );
};
