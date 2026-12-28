import React from 'react';
import { StickerElement } from '../../types/scene';
import { mulberry32 } from '../../utils/geometry';

interface StickerViewProps {
  element: StickerElement;
}

/**
 * Hand-crafted Chalk/Marker Abstract Characters, Silhouette Contours,
 * Brass Clips, and Editorial Ink Accents (directly inspired by Refs 1–9).
 */
export const StickerView: React.FC<StickerViewProps> = ({ element }) => {
  const { id, variant, width, height, color, secondaryColor = '#141518', pattern = 'solid', seed = 101 } = element;
  const chalkFilterId = `chalk-stk-${id}`;

  if (variant === 'washi-tape') {
    const rand = mulberry32(seed);
    const leftPts = Array.from({ length: 11 }, (_, i) => {
      const y = (i / 10) * height;
      const x = 2 + rand() * 11;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const rightPts = Array.from({ length: 11 }, (_, i) => {
      const y = ((10 - i) / 10) * height;
      const x = width - 2 - rand() * 11;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const pts = [...leftPts, ...rightPts].join(' ');
    const patId = `tape-pat-${id}`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)]">
        <defs>
          {pattern === 'stripe' && (
            <pattern id={patId} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="18" height="18" fill={color} />
              <rect width="4" height="18" fill="rgba(255,255,255,0.22)" />
            </pattern>
          )}
          {pattern === 'checker' && (
            <pattern id={patId} width="20" height="20" patternUnits="userSpaceOnUse">
              <rect width="20" height="20" fill={color} />
              <rect width="10" height="10" fill="rgba(255,255,255,0.24)" />
              <rect x="10" y="10" width="10" height="10" fill="rgba(255,255,255,0.24)" />
            </pattern>
          )}
          {pattern === 'polka' && (
            <pattern id={patId} width="18" height="18" patternUnits="userSpaceOnUse">
              <rect width="18" height="18" fill={color} />
              <circle cx="9" cy="9" r="2.2" fill="rgba(255,255,255,0.34)" />
            </pattern>
          )}
        </defs>
        <polygon
          points={pts}
          fill={pattern === 'solid' || pattern === 'kraft' ? color : `url(#${patId})`}
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="1"
        />
        <line x1="14" y1={height * 0.28} x2={width - 14} y2={height * 0.28} stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
      </svg>
    );
  }

  if (variant === 'checker-strip') {
    const cell = Math.max(16, Math.round(width / 2));
    const rows = Math.ceil(height / cell);
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full block">
        {Array.from({ length: rows }, (_, r) => (
          <React.Fragment key={r}>
            <rect x={0} y={r * cell} width={width / 2} height={cell} fill={r % 2 === 0 ? color : secondaryColor} />
            <rect x={width / 2} y={r * cell} width={width / 2} height={cell} fill={r % 2 === 0 ? secondaryColor : color} />
          </React.Fragment>
        ))}
      </svg>
    );
  }

  if (variant === 'date-stamp') {
    return (
      <div
        className="w-full h-full flex items-center justify-center select-none font-bold tracking-[0.22em]"
        style={{
          fontFamily: '"Space Mono", monospace',
          fontSize: `${Math.max(22, Math.round(height * 0.56))}px`,
          color: color || '#ff7b29',
          textShadow: '0 0 10px rgba(255, 115, 29, 0.72), 0 0 2px rgba(255, 220, 180, 0.9)',
        }}
      >
        &apos;26 12 16
      </div>
    );
  }

  if (variant === 'barcode-tag') {
    const rand = mulberry32(seed);
    const bars = Array.from({ length: 28 }, () => (rand() > 0.45 ? 4 : 2));
    return (
      <div className="w-full h-full bg-[#f8f6f1] border border-zinc-900/15 px-3 py-2 flex flex-col justify-between shadow-md">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-widest text-zinc-700" style={{ fontFamily: '"Space Mono", monospace' }}>
          <span>ARCHIVE</span>
          <span>#2026</span>
        </div>
        <div className="flex-1 flex items-stretch justify-center gap-[2.5px] py-1">
          {bars.map((bw, i) => (
            <div key={i} style={{ width: bw, backgroundColor: color || '#18181b' }} />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'grid-patch') {
    return (
      <div
        className="w-full h-full border border-white/25"
        style={{
          backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />
    );
  }

  // WIDE VIEWBOX VARIANTS (Wavy Silhouette Contour, Radial Chalk Rays, Dotted Star Trail)
  // Empty air passes pointer clicks through to photos underneath; clicking on/near painted strokes selects cleanly!
  if (variant === 'wavy-contour') {
    return (
      <svg viewBox="0 0 420 150" preserveAspectRatio="none" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_3px_8px_rgba(0,0,0,0.34)]">
        <defs>
          <filter id={chalkFilterId} x="-10%" y="-20%" width="120%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.8" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        {/* Invisible thick stroke hit-target along the wavy contour line */}
        <path
          d="M 10 112 C 32 108, 42 74, 68 76 C 92 78, 96 116, 124 114 C 154 112, 162 24, 198 22 C 234 20, 238 96, 272 98 C 304 100, 314 54, 344 56 C 374 58, 384 108, 412 102"
          fill="none"
          stroke="transparent"
          strokeWidth="30"
          strokeLinecap="round"
          style={{ pointerEvents: 'stroke' }}
        />
        <g filter={`url(#${chalkFilterId})`} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'visibleStroke' }}>
          {/* Iconic undulating silhouette contour tracing heads & raised hands (Ref 8 & 9!) */}
          <path
            d="M 10 112 C 32 108, 42 74, 68 76 C 92 78, 96 116, 124 114 C 154 112, 162 24, 198 22 C 234 20, 238 96, 272 98 C 304 100, 314 54, 344 56 C 374 58, 384 108, 412 102"
            strokeWidth="10"
          />
          {/* Subtle secondary accent arc echoing the contour */}
          <path
            d="M 164 38 C 176 14, 214 10, 232 34 M 316 44 C 334 32, 358 34, 372 48"
            strokeWidth="4.5"
            strokeOpacity="0.85"
          />
        </g>
      </svg>
    );
  }

  if (variant === 'chalk-rays') {
    // Dramatic radial chalk sunbeams bursting upward behind subjects (Ref 8!)
    const rays = [
      { x1: 200, y1: 185, x2: 12, y2: 112, w: 13 },
      { x1: 200, y1: 185, x2: 36, y2: 46, w: 15 },
      { x1: 200, y1: 185, x2: 96, y2: 14, w: 14 },
      { x1: 200, y1: 185, x2: 162, y2: 6, w: 16 },
      { x1: 200, y1: 185, x2: 236, y2: 8, w: 15 },
      { x1: 200, y1: 185, x2: 302, y2: 18, w: 14 },
      { x1: 200, y1: 185, x2: 360, y2: 52, w: 15 },
      { x1: 200, y1: 185, x2: 392, y2: 118, w: 12 },
    ];
    return (
      <svg viewBox="0 0 400 200" preserveAspectRatio="none" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible">
        <defs>
          <filter id={chalkFilterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="4.5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter={`url(#${chalkFilterId})`} stroke={color} strokeLinecap="round" style={{ pointerEvents: 'visibleStroke' }}>
          {rays.map((r, i) => (
            <React.Fragment key={i}>
              <line x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} strokeWidth={r.w} strokeOpacity="0.88" />
              <line x1={r.x1 + 4} y1={r.y1 - 2} x2={r.x2 + 6} y2={r.y2 + 4} strokeWidth="2.5" strokeOpacity="0.45" />
            </React.Fragment>
          ))}
        </g>
      </svg>
    );
  }

  if (variant === 'dotted-star-trail') {
    // Graceful curving trail of tiny hand-drawn ink stars (Ref 7!)
    const stars = [
      { x: 24, y: 92, s: 1 },
      { x: 66, y: 66, s: 0.9 },
      { x: 116, y: 46, s: 1.1 },
      { x: 170, y: 34, s: 0.95 },
      { x: 226, y: 32, s: 1.1 },
      { x: 280, y: 42, s: 0.9 },
      { x: 330, y: 62, s: 1.05 },
      { x: 374, y: 88, s: 0.9 },
    ];
    return (
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]">
        <path
          d="M 18 96 Q 200 10 382 92"
          fill="none"
          stroke="transparent"
          strokeWidth="28"
          style={{ pointerEvents: 'stroke' }}
        />
        <path
          d="M 18 96 Q 200 10 382 92"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeDasharray="4 10"
          strokeOpacity="0.55"
        />
        {stars.map((st, i) => (
          <g key={i} transform={`translate(${st.x}, ${st.y}) scale(${st.s}) rotate(${(i - 3) * 14})`} style={{ pointerEvents: 'visiblePainted' }}>
            <path d="M 0 -9 L 2.6 -2.6 L 9 0 L 2.6 2.6 L 0 9 L -2.6 2.6 L -9 0 L -2.6 -2.6 Z" fill={color} />
          </g>
        ))}
      </svg>
    );
  }

  // ============================================================================
  // WIDE INDIE ZINE ILLUSTRATIONS (Seam-straddling Long Dog, One-Line Cat, Hand)
  // ============================================================================
  if (variant === 'mascot-long-dog') {
    // Comically elongated hand-inked dachshund straddling slide seams!
    return (
      <svg viewBox="0 0 380 120" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_3px_7px_rgba(0,0,0,0.52)]">
        <g fill="none" stroke={color || '#ffffff'} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'visiblePainted' }}>
          {/* Subtle airy chalk fill tint inside silhouette */}
          <path
            d="M 38 62 C 30 46, 52 34, 72 44 L 84 54 L 308 50 C 322 50, 328 58, 326 70 C 324 80, 314 82, 296 82 L 88 84 C 72 86, 56 80, 38 62 Z"
            fill={color || '#ffffff'}
            fillOpacity="0.14"
            stroke="none"
          />
          {/* Head, floppy ear & snout */}
          <path d="M 22 60 C 16 54, 24 44, 42 44 C 54 34, 72 36, 78 52" />
          <path d="M 52 46 C 46 60, 52 74, 62 72 C 70 70, 72 56, 66 48" />
          <path d="M 22 60 C 28 70, 44 72, 54 68" />
          {/* Tiny nose + cool sleepy eye */}
          <circle cx="21" cy="56" r="3.2" fill={color || '#ffffff'} stroke="none" />
          <path d="M 38 52 L 45 51" strokeWidth="3" />
          {/* Selective sketchy chalk collar accent */}
          <path d="M 76 52 Q 82 68 78 82" stroke={secondaryColor || '#fde047'} strokeWidth="6" />
          {/* Comically long wavy hand-inked body spanning the seam */}
          <path d="M 78 53 C 145 48, 232 54, 314 50 C 326 50, 330 66, 318 78" />
          <path d="M 80 82 C 155 86, 235 80, 304 82" />
          {/* Front & rear stubby trotting legs */}
          <path d="M 94 82 L 90 106 L 82 106 M 112 83 L 116 105 L 108 106" />
          <path d="M 284 82 L 280 105 L 272 105 M 302 81 L 310 104 L 302 105" />
          {/* Wagging tail + motion ticks */}
          <path d="M 324 58 C 340 48, 350 32, 344 20" />
          <path d="M 356 26 L 364 18 M 360 38 L 370 36" strokeWidth="2.6" strokeOpacity="0.82" />
        </g>
      </svg>
    );
  }

  if (variant === 'mascot-oneline-cat') {
    // Fluid continuous one-line sketchbook cat lounging along a photo frame edge
    return (
      <svg viewBox="0 0 240 130" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_3px_7px_rgba(0,0,0,0.52)]">
        <g fill="none" stroke={color || '#ffffff'} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'visiblePainted' }}>
          {/* Continuous single-stroke contour: tail -> arched back -> ears -> face -> front paws */}
          <path d="M 22 44 C 14 20, 42 16, 46 42 C 50 66, 56 96, 82 94 C 102 92, 114 48, 152 50 C 176 52, 186 68, 192 52 L 198 30 L 210 44 L 222 30 L 224 54 C 230 68, 224 90, 204 96 C 186 101, 166 96, 146 96 L 88 96" />
          {/* Minimal tucked paws & sleepy expression */}
          <path d="M 188 96 C 190 106, 202 108, 204 98" strokeWidth="3.6" />
          <path d="M 196 66 Q 201 70 206 66 M 212 66 Q 217 70 221 66" strokeWidth="2.8" />
          <path d="M 206 74 L 210 77 L 214 74" strokeWidth="2.6" />
          {/* Delicate whiskers */}
          <path d="M 186 73 L 170 70 M 186 79 L 172 82 M 226 73 L 238 70 M 226 79 L 236 82" strokeWidth="2.2" strokeOpacity="0.85" />
          {/* Tiny chalk zzz accent */}
          <path d="M 150 28 L 162 28 L 150 38 L 162 38" stroke={secondaryColor || '#93e5f8'} strokeWidth="2.8" />
        </g>
      </svg>
    );
  }

  if (variant === 'art-pointing-hand') {
    // Editorial hand-inked vintage magazine pointing hand with cuff & fingertip sparks
    return (
      <svg viewBox="0 0 220 120" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_3px_7px_rgba(0,0,0,0.52)]">
        <g fill="none" stroke={color || '#ffffff'} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'visiblePainted' }}>
          {/* Sleeve cuff */}
          <path d="M 16 36 L 44 36 L 44 92 L 16 92" />
          <circle cx="30" cy="76" r="3.2" fill={color || '#ffffff'} stroke="none" />
          {/* Hand contour + extended pointing index finger */}
          <path d="M 44 42 C 66 38, 92 38, 120 40 L 176 40 C 188 40, 188 56, 176 56 L 122 57" />
          {/* Curled middle, ring, pinky fingers */}
          <path d="M 122 57 C 138 57, 138 71, 120 71 L 106 71" />
          <path d="M 120 71 C 132 71, 132 84, 114 84 L 100 84" />
          <path d="M 114 84 C 122 84, 122 95, 106 95 C 86 95, 62 92, 44 88" />
          {/* Thumb tucked up */}
          <path d="M 74 42 C 82 26, 102 24, 108 38" />
          {/* Fine ink knuckle hatch lines */}
          <path d="M 152 43 L 152 52 M 70 62 L 88 60" strokeWidth="2.4" strokeOpacity="0.72" />
          {/* Subtle chalk spark ticks at fingertip */}
          <path d="M 194 34 L 206 24 M 198 48 L 214 48 M 194 62 L 206 70" stroke={secondaryColor || '#fde047'} strokeWidth="3.2" />
        </g>
      </svg>
    );
  }

  // ============================================================================
  // 9 SQUARE EDITORIAL LINE-ART & INDIE QUIRKY ZINE ILLUSTRATIONS (viewBox 160x160)
  // ============================================================================
  if (
    variant === 'art-oneline-face' ||
    variant === 'art-peace-hand' ||
    variant === 'art-walking-figure' ||
    variant === 'art-abstract-eye' ||
    variant === 'art-star-walker' ||
    variant === 'art-crescent-grin' ||
    variant === 'mascot-camera-ghost' ||
    variant === 'mascot-perched-bird' ||
    variant === 'mascot-headphone-cloud'
  ) {
    const strokeMain = color || '#ffffff';
    const accent = secondaryColor && secondaryColor !== '#141518' ? secondaryColor : '#fde047';
    return (
      <svg viewBox="0 0 160 160" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_3px_8px_rgba(0,0,0,0.52)]">
        {/* Soft center hit-target inside character silhouette so fine-line art is effortless to click while corners stay click-through */}
        <circle cx="80" cy="80" r="46" fill="transparent" style={{ pointerEvents: 'all' }} />
        {/* 1. Picasso / Korean zine continuous single-line abstract face */}
        {variant === 'art-oneline-face' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Soft organic chalk cheek dot accent */}
            <circle cx="96" cy="92" r="14" fill={accent} fillOpacity="0.28" stroke="none" />
            {/* Continuous abstract side-profile face */}
            <path d="M 52 24 C 86 16, 118 34, 116 64 C 114 78, 92 78, 80 72 C 70 67, 68 54, 78 52 C 88 50, 92 64, 78 78 L 62 96 L 82 98 C 72 106, 74 114, 86 112 C 74 122, 82 136, 102 134 C 122 132, 134 110, 128 84" />
            {/* Minimal second eye & brow */}
            <path d="M 48 58 Q 58 50 68 56" strokeWidth="3" />
            <circle cx="58" cy="64" r="3" fill={strokeMain} stroke="none" />
            {/* Loose sketchbook earring/halo line */}
            <path d="M 126 106 C 136 112, 134 126, 124 128" strokeWidth="2.4" strokeOpacity="0.8" />
          </g>
        )}

        {/* 2. Loose hand-inked V / peace sign hand */}
        {variant === 'art-peace-hand' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* V fingers */}
            <path d="M 62 78 L 46 28 C 44 18, 58 14, 62 24 L 76 68" />
            <path d="M 80 68 L 96 24 C 100 14, 114 18, 110 28 L 96 78" />
            {/* Folded knuckles & thumb */}
            <path d="M 96 78 C 110 76, 116 90, 104 98 C 112 106, 104 120, 90 122 L 56 122 C 42 120, 36 102, 42 86 C 46 74, 58 72, 66 80" />
            <path d="M 64 82 C 76 76, 94 82, 92 94 C 90 102, 74 102, 66 96" />
            {/* Cuff lines */}
            <path d="M 52 122 L 50 144 M 92 122 L 96 144" />
            {/* Spark ticks */}
            <path d="M 28 36 L 36 42 M 122 36 L 132 30 M 76 14 L 76 6" stroke={accent} strokeWidth="3" />
          </g>
        )}

        {/* 3. Poetic continuous-line walking figure with shoulder tote */}
        {variant === 'art-walking-figure' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
            {/* Head */}
            <circle cx="80" cy="30" r="13" />
            <path d="M 86 28 L 90 28" strokeWidth="2.8" />
            {/* Trailing scarf / breeze line */}
            <path d="M 68 44 C 50 42, 36 52, 24 46" stroke={accent} strokeWidth="3.2" />
            {/* Torso + swinging arms */}
            <path d="M 78 44 C 76 66, 74 84, 72 96" />
            <path d="M 78 52 C 94 62, 108 66, 118 60" />
            <path d="M 76 54 C 60 66, 52 78, 44 82" />
            {/* Tiny shoulder tote bag */}
            <path d="M 72 52 L 54 78 L 40 76 L 44 98 L 62 98 L 60 78" strokeWidth="2.8" />
            {/* Mid-stride long legs + sketchy shoes */}
            <path d="M 72 96 L 94 122 L 106 144 L 118 142" />
            <path d="M 72 96 L 56 122 L 42 142 L 54 146" />
            {/* Ground shadow tick */}
            <path d="M 34 150 Q 80 154 124 149" strokeOpacity="0.45" strokeWidth="2.2" strokeDasharray="6 6" />
          </g>
        )}

        {/* 4. Surreal indie editorial eye with uneven ink lashes */}
        {variant === 'art-abstract-eye' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Outer double-sketched almond eye */}
            <path d="M 18 82 C 44 46, 116 46, 142 82 C 116 116, 44 116, 18 82 Z" />
            <path d="M 26 80 C 50 52, 110 54, 134 80" strokeWidth="2.2" strokeOpacity="0.65" />
            {/* Off-center expressive iris & pupil */}
            <circle cx="84" cy="80" r="22" strokeWidth="3.4" />
            <circle cx="88" cy="78" r="9" fill={strokeMain} stroke="none" />
            <circle cx="84" cy="74" r="3" fill={accent} stroke="none" />
            {/* Uneven editorial upper lashes */}
            <path d="M 42 56 L 32 36 M 64 48 L 60 26 M 84 46 L 86 24 M 106 50 L 116 30 M 124 60 L 138 46" strokeWidth="3.2" />
            {/* Floating lower teardrop / star accent */}
            <path d="M 80 124 L 83 132 L 91 135 L 83 138 L 80 146 L 77 138 L 69 135 L 77 132 Z" fill={accent} stroke="none" />
          </g>
        )}

        {/* 5. Quirky hollow hand-inked strolling star with gangly stick legs */}
        {variant === 'art-star-walker' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Subtle airy hollow star wash */}
            <path
              d="M 80 18 L 94 52 L 132 54 L 102 76 L 112 112 L 80 90 L 48 112 L 58 76 L 28 54 L 66 52 Z"
              fill={accent}
              fillOpacity="0.16"
            />
            {/* Tiny unbothered side-eye dots */}
            <circle cx="72" cy="64" r="3.2" fill={strokeMain} stroke="none" />
            <circle cx="90" cy="64" r="3.2" fill={strokeMain} stroke="none" />
            <path d="M 76 74 Q 82 78 88 73" strokeWidth="2.6" />
            {/* Lanky strolling legs & tiny sneakers */}
            <path d="M 68 98 L 62 134 L 48 136" />
            <path d="M 94 98 L 106 132 L 120 130" />
            {/* Tiny motion lines */}
            <path d="M 22 72 L 32 72 M 18 82 L 28 80" strokeWidth="2.4" strokeOpacity="0.72" />
          </g>
        )}

        {/* 6. Asymmetric sketchy crescent moon face with wry smirk */}
        {variant === 'art-crescent-grin' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M 104 22 C 56 26, 28 66, 38 106 C 48 140, 92 150, 122 128 C 92 132, 68 112, 66 84 C 64 56, 80 34, 104 22 Z"
              fill={accent}
              fillOpacity="0.14"
            />
            {/* Cool half-lidded eye & subtle nose/smirk along inner curve */}
            <path d="M 54 74 L 68 72 M 58 78 A 4 4 0 0 0 65 77" strokeWidth="3" />
            <path d="M 56 102 Q 66 108 76 100" strokeWidth="3" />
            {/* Two delicate hand-drawn stars */}
            <path d="M 118 46 L 121 54 L 129 57 L 121 60 L 118 68 L 115 60 L 107 57 L 115 54 Z" fill={accent} stroke="none" />
            <circle cx="132" cy="86" r="3.2" fill={strokeMain} stroke="none" />
          </g>
        )}

        {/* 7. Airy sketchy fabric ghost taking a photo with a vintage camera */}
        {variant === 'mascot-camera-ghost' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
            {/* Sheer translucent sheet body (NOT a heavy flat blob) */}
            <path
              d="M 46 132 C 42 84, 46 32, 82 28 C 118 24, 122 78, 118 130 C 110 120, 100 134, 90 124 C 80 136, 70 122, 60 134 C 54 128, 50 132, 46 132 Z"
              fill={strokeMain}
              fillOpacity="0.14"
            />
            {/* One peeking eye above the camera */}
            <circle cx="94" cy="58" r="3.5" fill={strokeMain} stroke="none" />
            {/* Tiny rectangular retro camera held up */}
            <rect x="38" y="54" width="48" height="32" rx="5" fill="rgba(18,20,26,0.68)" stroke={strokeMain} strokeWidth="3.2" />
            <path d="M 48 54 L 52 46 L 66 46 L 70 54" strokeWidth="2.8" />
            <circle cx="62" cy="70" r="9.5" strokeWidth="3" />
            <circle cx="62" cy="70" r="3.5" fill={accent} stroke="none" />
            {/* Crisp flash burst popping out left */}
            <path d="M 24 52 L 32 58 M 16 70 L 28 70 M 24 88 L 32 82 M 28 38 L 36 48" stroke={accent} strokeWidth="3" />
          </g>
        )}

        {/* 8. Scruffy ink-sketched city sparrow perched on frame top */}
        {variant === 'mascot-perched-bird' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Round ruffled bird body */}
            <path
              d="M 46 96 C 34 74, 44 42, 74 40 C 98 38, 112 54, 110 74 C 122 80, 134 84, 140 94 C 124 98, 108 98, 96 106 C 78 114, 56 112, 46 96 Z"
              fill={strokeMain}
              fillOpacity="0.12"
            />
            {/* Wing sketch arc */}
            <path d="M 68 74 C 84 68, 102 74, 108 88 C 94 94, 78 92, 68 84" strokeWidth="3" />
            {/* Tiny sharp beak + alert dot eye */}
            <path d="M 44 62 L 28 66 L 44 72" fill={accent} fillOpacity="0.45" />
            <circle cx="58" cy="58" r="3.5" fill={strokeMain} stroke="none" />
            {/* Thin stick feet perched cleanly on frame edge */}
            <path d="M 68 110 L 66 134 M 58 134 L 74 134 M 84 108 L 86 134 M 78 134 L 94 134" strokeWidth="3.2" />
            {/* Tiny musical chirp arc */}
            <path d="M 24 44 Q 30 34 38 40 M 18 34 Q 26 22 36 28" stroke={accent} strokeWidth="2.6" />
          </g>
        )}

        {/* 9. Hollow sketched cloud wearing minimalist studio headphones */}
        {variant === 'mascot-headphone-cloud' && (
          <g fill="none" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Headphone headband arch */}
            <path d="M 34 76 C 34 32, 126 32, 126 76" strokeWidth="4.6" />
            {/* Airy cloud outline */}
            <path
              d="M 44 104 C 30 104, 24 90, 32 80 C 36 68, 48 64, 58 66 C 64 52, 92 50, 100 66 C 114 64, 128 74, 126 88 C 126 100, 114 104, 102 104 Z"
              fill={strokeMain}
              fillOpacity="0.14"
            />
            {/* Chunky earcups with subtle accent fill */}
            <rect x="20" y="72" width="16" height="28" rx="6" fill={accent} fillOpacity="0.82" stroke={strokeMain} strokeWidth="3" />
            <rect x="124" y="72" width="16" height="28" rx="6" fill={accent} fillOpacity="0.82" stroke={strokeMain} strokeWidth="3" />
            {/* Chill vibe closed eyes */}
            <path d="M 62 84 Q 68 88 74 84 M 86 84 Q 92 88 98 84" strokeWidth="3" />
            {/* Loose curly headphone cord */}
            <path d="M 28 100 C 24 120, 48 122, 42 136 C 38 146, 56 150, 68 142" strokeWidth="2.8" />
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 140 140" style={{ pointerEvents: 'none' }} className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)]">
      {/* Compact central hit circle for sparse doodles so they are easy to click on center while empty borders pass clicks through */}
      <circle cx="70" cy="70" r="42" fill="transparent" style={{ pointerEvents: 'all' }} />
      <defs>
        <filter id={chalkFilterId} x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* 1. ABSTRACT CRITTER PEEKING FROM CORNER WITH BUNNY EARS (Ref 9 top-left!) */}
      {variant === 'critter-peek' && (
        <g filter={`url(#${chalkFilterId})`}>
          {/* Rounded quirky blob head + two expressive bunny ears */}
          <path
            d="M 28 74 C 14 48, 28 16, 56 18 C 78 20, 88 40, 84 62 L 118 86 C 128 94, 122 110, 108 106 L 78 86 L 96 116 C 102 128, 86 136, 76 124 L 54 90 C 38 92, 32 82, 28 74 Z"
            fill={color || '#ffffff'}
          />
          {/* Bold quirky black oval eyes */}
          <ellipse cx="44" cy="48" rx="6.5" ry="9" fill={secondaryColor} transform="rotate(-12 44 48)" />
          <ellipse cx="66" cy="54" rx="6.5" ry="9" fill={secondaryColor} transform="rotate(-12 66 54)" />
          <circle cx="42" cy="44" r="2.2" fill="#ffffff" />
          <circle cx="64" cy="50" r="2.2" fill="#ffffff" />
        </g>
      )}

      {/* 2. FLOATING ABSTRACT CHALK CRITTER WITH WIDE EYES & WAVING ARMS (Ref 9 top-center!) */}
      {variant === 'critter-float' && (
        <g filter={`url(#${chalkFilterId})`}>
          {/* Cute funky cloud-critter silhouette with waving noodle arms + stubby feet */}
          <path
            d="M 40 58 C 22 54, 14 68, 26 78 C 34 84, 42 80, 46 80 L 44 108 C 44 118, 58 118, 58 106 L 60 92 L 78 92 L 80 108 C 80 118, 94 118, 94 106 L 92 80 C 102 82, 118 84, 122 72 C 126 60, 112 52, 98 58 C 96 36, 84 24, 68 24 C 52 24, 42 36, 40 58 Z"
            fill={color || '#93e5f8'}
          />
          {/* Tall expressive cartoon eyes */}
          <ellipse cx="58" cy="58" rx="7" ry="12" fill="#ffffff" stroke={secondaryColor} strokeWidth="2.5" />
          <ellipse cx="78" cy="58" rx="7" ry="12" fill="#ffffff" stroke={secondaryColor} strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="3.8" ry="6.5" fill={secondaryColor} />
          <ellipse cx="80" cy="60" rx="3.8" ry="6.5" fill={secondaryColor} />
        </g>
      )}

      {/* 3. QUIRKY SKETCHY FACE-BLOB BADGE (Ref 2 "da! bear-face" style!) */}
      {variant === 'critter-cloud' && (
        <g filter={`url(#${chalkFilterId})`}>
          <circle cx="36" cy="38" r="16" fill={color || '#fde047'} />
          <circle cx="104" cy="38" r="16" fill={color || '#fde047'} />
          <ellipse cx="70" cy="74" rx="46" ry="40" fill={color || '#fde047'} />
          <circle cx="54" cy="68" r="5.5" fill={secondaryColor} />
          <circle cx="86" cy="68" r="5.5" fill={secondaryColor} />
          <path d="M 56 84 Q 70 96 84 84" fill="none" stroke={secondaryColor} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}

      {/* 4. HAND-DRAWN CHALK SPIRALS & BOUNCY COILS (Ref 9!) */}
      {variant === 'chalk-spiral' && (
        <g filter={`url(#${chalkFilterId})`} fill="none" stroke={color} strokeWidth="5.5" strokeLinecap="round">
          <path d="M 68 68 C 68 56, 84 56, 84 70 C 84 88, 52 92, 48 72 C 44 46, 84 32, 104 54 C 122 76, 104 114, 68 114 C 34 114, 18 82, 26 48" />
          <circle cx="114" cy="28" r="5.5" fill={color} stroke="none" />
          <circle cx="26" cy="112" r="4" fill={color} stroke="none" />
        </g>
      )}

      {/* 5. EXPRESSIVE HAND-DRAWN ?! & !! MARKER CLUSTER (Refs 2, 3, 9!) */}
      {variant === 'chalk-question' && (
        <g filter={`url(#${chalkFilterId})`} fill="none" stroke={color} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Hand-drawn ? */}
          <path d="M 28 42 C 26 22, 62 18, 64 38 C 66 52, 46 56, 46 72" />
          <circle cx="46" cy="92" r="4.5" fill={color} stroke="none" />
          {/* Hand-drawn ! */}
          <path d="M 94 24 L 86 76" />
          <circle cx="84" cy="96" r="4.5" fill={color} stroke="none" />
          {/* Tiny second ! */}
          <path d="M 114 38 L 108 78" strokeWidth="5.5" />
          <circle cx="106" cy="95" r="3.5" fill={color} stroke="none" />
        </g>
      )}

      {/* 6. LOOSE ORGANIC CHALK BLOB OUTLINE LOOP (Refs 1 & 2 white squiggle outlines!) */}
      {variant === 'organic-blob-outline' && (
        <g filter={`url(#${chalkFilterId})`} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 44 26 C 64 12, 92 22, 98 40 C 122 44, 128 74, 108 88 C 114 112, 84 126, 66 112 C 42 124, 16 106, 26 82 C 12 66, 20 34, 44 26 Z" />
          <path d="M 18 22 L 26 16 M 120 116 L 128 122" strokeWidth="4" />
        </g>
      )}

      {/* 7. REALISTIC METALLIC BRASS / GOLD BULLDOG CLIP (Ref 4 Jeon Wonwoo!) */}
      {variant === 'brass-clip' && (
        <g>
          <defs>
            <linearGradient id={`brass-g-${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f7e3a1" />
              <stop offset="48%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#8c6d1f" />
            </linearGradient>
          </defs>
          {/* Rounded handle tab with eyelet hole */}
          <path
            d="M 48 54 L 54 18 C 56 10, 84 10, 86 18 L 92 54 Z"
            fill={`url(#brass-g-${id})`}
            stroke="#6e5415"
            strokeWidth="2.5"
          />
          <circle cx="70" cy="27" r="7" fill="rgba(0,0,0,0.28)" stroke="#6e5415" strokeWidth="1.5" />
          {/* Wide metallic clamping jaw */}
          <rect x="12" y="54" width="116" height="46" rx="5" fill={`url(#brass-g-${id})`} stroke="#6e5415" strokeWidth="2.5" />
          <line x1="16" y1="68" x2="124" y2="68" stroke="#fff7d6" strokeOpacity="0.65" strokeWidth="3" />
          <line x1="16" y1="86" x2="124" y2="86" stroke="#5c430d" strokeOpacity="0.55" strokeWidth="3.5" />
        </g>
      )}

      {/* 8. SKETCHY HAND-DRAWN WHITE INK MINI CROWN (Refs 3 & 5!) */}
      {variant === 'mini-crown' && (
        <g fill="none" stroke={color} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 24 98 L 16 42 L 48 66 L 70 28 L 92 66 L 124 42 L 114 98 Z" />
          <path d="M 28 108 L 110 108" strokeWidth="3.5" />
          <circle cx="16" cy="36" r="3.5" fill={color} />
          <circle cx="70" cy="21" r="4" fill={color} />
          <circle cx="124" cy="36" r="3.5" fill={color} />
        </g>
      )}

      {/* 9. SKETCHY WIND PUFFS & ENERGY LINES (Refs 1 & 5!) */}
      {variant === 'wind-puffs' && (
        <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round">
          <path d="M 18 46 Q 58 46 72 34 C 82 26, 72 14, 62 22" />
          <path d="M 24 68 Q 76 68 96 58 C 110 50, 102 36, 90 44" />
          <path d="M 38 90 Q 74 90 88 98 C 98 104, 92 116, 80 110" />
          <path d="M 108 82 L 124 72 M 112 96 L 128 94" strokeWidth="3.5" />
        </g>
      )}

      {/* EXISTING REFINED EDITORIAL ACCENTS */}
      {variant === 'sparkle' && (
        <g fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 64 12 Q 64 64 116 64 Q 64 64 64 116 Q 64 64 12 64 Q 64 64 64 12 Z" fill={color} fillOpacity="0.9" />
          <path d="M 110 20 L 110 38 M 101 29 L 119 29" strokeWidth="2.8" />
        </g>
      )}

      {variant === 'star-doodle' && (
        <g filter={`url(#${chalkFilterId})`} fill="none" stroke={color} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 70 16 L 82 52 L 120 55 L 90 78 L 100 116 L 70 94 L 40 116 L 50 78 L 20 55 L 58 52 Z" />
          <path d="M 73 26 L 83 54 L 110 56 L 88 74 L 95 104 L 70 88 L 46 104 L 53 74 L 30 56 L 59 53 Z" strokeOpacity="0.45" strokeWidth="2.2" />
        </g>
      )}

      {variant === 'arrow-curve' && (
        <g fill="none" stroke={color} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 14 102 C 34 38, 84 32, 122 62" />
          <path d="M 102 44 L 124 63 L 100 76" />
        </g>
      )}

      {variant === 'swirl' && (
        <path
          d="M 14 92 C 28 52, 60 44, 58 68 C 56 86, 36 82, 42 64 C 48 42, 96 36, 126 68"
          fill="none"
          stroke={color}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}

      {variant === 'thought-bubble' && (
        <g>
          <path
            d="M 40 86 C 24 86 14 74 16 60 C 18 48 27 42 38 42 C 42 26 58 18 74 21 C 86 16 104 22 108 38 C 122 40 130 52 126 66 C 124 78 112 86 98 86 Z"
            fill="rgba(255,255,255,0.95)"
            stroke="rgba(24,24,27,0.16)"
            strokeWidth="2.5"
          />
          <circle cx="40" cy="102" r="8" fill="rgba(255,255,255,0.92)" stroke="rgba(24,24,27,0.14)" strokeWidth="2" />
          <circle cx="26" cy="118" r="5" fill="rgba(255,255,255,0.9)" stroke="rgba(24,24,27,0.14)" strokeWidth="1.5" />
        </g>
      )}

      {variant === 'focus-bracket' && (
        <g fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="square">
          <path d="M 22 44 V 22 H 44" />
          <path d="M 96 22 H 118 V 44" />
          <path d="M 118 96 V 118 H 96" />
          <path d="M 44 118 H 22 V 96" />
          <path d="M 60 70 H 80 M 70 60 V 80" strokeWidth="2.6" />
        </g>
      )}

      {variant === 'paper-clip' && (
        <path
          d="M 52 28 V 100 C 52 116 88 116 88 100 V 34 C 88 16 42 16 42 34 V 92 C 42 104 74 104 74 92 V 44"
          fill="none"
          stroke={color || '#d4d4d8'}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
      )}

      {variant === 'binder-clip' && (
        <g>
          <path d="M 52 58 C 40 16, 60 10, 70 26 C 80 10, 100 16, 88 58" fill="none" stroke="#d4d4d8" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 28 60 L 112 60 L 122 108 L 18 108 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="26" y1="96" x2="114" y2="96" stroke="#52525b" strokeWidth="3" />
        </g>
      )}

      {variant === 'exclamation' && (
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round">
          <path d="M 30 86 L 54 28" />
          <path d="M 62 94 L 88 40" />
          <path d="M 96 102 L 122 64" />
        </g>
      )}

      {/* V7 HIGHCRAFT BESPOKE ENGRAVINGS & ARCHITECTURAL INSTRUMENTS */}
      {variant === 'brass-rule' && (
        <g fill="none" stroke={color || '#a68754'} strokeWidth="2.2">
          <line x1="6" y1="70" x2="134" y2="70" />
          <polygon points="70,62 78,70 70,78 62,70" fill={color || '#a68754'} />
          <circle cx="14" cy="70" r="3" fill={color || '#a68754'} />
          <circle cx="126" cy="70" r="3" fill={color || '#a68754'} />
        </g>
      )}

      {variant === 'museum-seal' && (
        <g fill="none" stroke={color || '#a68754'}>
          <circle cx="70" cy="70" r="56" strokeWidth="1.6" />
          <circle cx="70" cy="70" r="46" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="36" y1="70" x2="104" y2="70" strokeWidth="1.2" />
          <text x="70" y="61" textAnchor="middle" fontSize="13" fontWeight="600" letterSpacing="3" fill={color || '#a68754'} fontFamily="IBM Plex Mono, monospace">
            ATELIER
          </text>
          <text x="70" y="88" textAnchor="middle" fontSize="12" letterSpacing="2.5" fill={color || '#a68754'} fontFamily="IBM Plex Mono, monospace">
            ED. 2026
          </text>
        </g>
      )}

      {variant === 'botanical-fern' && (
        <g fill="none" stroke={color || '#2f4538'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 24 126 C 46 92, 74 56, 114 18" />
          <path d="M 42 104 C 28 94, 24 82, 34 78 M 42 104 C 58 106, 70 98, 72 90" />
          <path d="M 58 84 C 42 74, 38 60, 48 56 M 58 84 C 76 84, 88 76, 90 68" />
          <path d="M 74 64 C 60 54, 56 42, 66 38 M 74 64 C 92 64, 102 56, 104 48" />
          <path d="M 92 44 C 80 36, 78 26, 86 24 M 92 44 C 106 44, 114 38, 116 32" />
        </g>
      )}

      {variant === 'botanical-leaf' && (
        <g fill="none" stroke={color || '#2f4538'} strokeWidth="2.2" strokeLinecap="round">
          <path d="M 24 118 C 30 62, 68 26, 118 22 C 114 74, 78 112, 24 118 Z" fill={secondaryColor || '#5b7261'} fillOpacity="0.14" />
          <path d="M 18 124 L 114 26" />
          <path d="M 48 94 L 46 68 M 66 76 L 64 50 M 84 58 L 82 38" strokeWidth="1.5" />
          <path d="M 48 94 L 74 92 M 66 76 L 92 74 M 84 58 L 104 56" strokeWidth="1.5" />
        </g>
      )}

      {variant === 'compass-rose' && (
        <g fill="none" stroke={color || '#2f4538'} strokeWidth="1.8">
          <circle cx="70" cy="70" r="46" strokeDasharray="3 4" />
          <polygon points="70,12 79,61 128,70 79,79 70,128 61,79 12,70 61,61" fill={color || '#2f4538'} fillOpacity="0.12" />
          <polygon points="70,18 76,70 64,70" fill={color || '#2f4538'} />
          <circle cx="70" cy="70" r="4" fill={secondaryColor || '#8b5e3c'} />
        </g>
      )}

      {variant === 'scale-ruler' && (
        <g fill="none" stroke={color || '#2f4538'} strokeWidth="1.8">
          <line x1="8" y1="74" x2="132" y2="74" />
          {Array.from({ length: 13 }, (_, i) => {
            const x = 10 + i * 10;
            const h = i % 4 === 0 ? 22 : i % 2 === 0 ? 14 : 8;
            return <line key={i} x1={x} y1={74 - h} x2={x} y2={74} />;
          })}
        </g>
      )}

      {variant === 'riso-crop-marks' && (
        <g fill="none" strokeWidth="2.4" strokeLinecap="square">
          <path d="M 14 40 V 14 H 40 M 100 14 H 126 V 40 M 126 100 V 126 H 100 M 40 126 H 14 V 100" stroke={color || '#1e3a6d'} />
          <path d="M 56 70 H 84 M 70 56 V 84" stroke={secondaryColor || '#d94832'} />
          <circle cx="70" cy="70" r="10" stroke={secondaryColor || '#d94832'} strokeWidth="1.8" />
        </g>
      )}

      {variant === 'riso-halftone-orb' && (
        <g>
          <circle cx="64" cy="64" r="46" fill={color || '#d94832'} fillOpacity="0.82" />
          <circle cx="78" cy="76" r="44" fill="none" stroke={secondaryColor || '#1e3a6d'} strokeWidth="3.5" strokeDasharray="6 5" />
          <circle cx="78" cy="76" r="24" fill={secondaryColor || '#1e3a6d'} fillOpacity="0.22" />
        </g>
      )}

      {variant === 'swiss-crosshair' && (
        <g fill="none" stroke={color || '#d12c20'} strokeWidth="2.5">
          <line x1="70" y1="10" x2="70" y2="130" />
          <line x1="10" y1="70" x2="130" y2="70" />
          <circle cx="70" cy="70" r="26" stroke={secondaryColor || '#18191c'} strokeWidth="2" />
          <rect x="64" y="64" width="12" height="12" fill={color || '#d12c20'} stroke="none" />
        </g>
      )}

      {variant === 'swiss-axis-arrow' && (
        <g fill="none" stroke={color || '#18191c'} strokeWidth="3" strokeLinecap="square">
          <line x1="12" y1="70" x2="122" y2="70" />
          <polyline points="98,48 124,70 98,92" stroke={secondaryColor || '#d12c20'} strokeWidth="3.5" />
          <line x1="12" y1="54" x2="12" y2="86" />
        </g>
      )}

      {/* V8 12 SOVEREIGN EDITORIAL COLLECTOR ORNAMENTS */}
      {variant === 'monolith-arch-line' && (
        <g fill="none" stroke={color || '#cca967'} strokeLinecap="round">
          <path d="M 24 128 V 68 A 46 46 0 0 1 116 68 V 128" strokeWidth="1.9" />
          <path d="M 34 128 V 69 A 36 36 0 0 1 106 69 V 128" strokeWidth="1.1" strokeDasharray="3 4" opacity="0.82" />
          <line x1="14" y1="128" x2="126" y2="128" strokeWidth="1.6" />
          <polygon points="70,12 73,20 81,23 73,26 70,34 67,26 59,23 67,20" fill={color || '#cca967'} stroke="none" />
        </g>
      )}

      {variant === 'monolith-corner-frame' && (
        <g fill="none" stroke={color || '#cca967'} strokeLinecap="square">
          <path d="M 16 118 V 16 H 118" strokeWidth="2.4" />
          <path d="M 28 96 V 28 H 96" strokeWidth="1.1" opacity="0.72" />
          <polygon points="16,10 22,16 16,22 10,16" fill={color || '#cca967'} stroke="none" />
          <circle cx="118" cy="16" r="2.8" fill={color || '#cca967'} stroke="none" />
          <circle cx="16" cy="118" r="2.8" fill={color || '#cca967'} stroke="none" />
        </g>
      )}

      {variant === 'monolith-plinth-tag' && (
        <g fill="none" stroke={color || '#cca967'}>
          <rect x="10" y="34" width="120" height="72" strokeWidth="1.8" />
          <rect x="16" y="40" width="108" height="60" strokeWidth="0.9" opacity="0.7" />
          <line x1="28" y1="70" x2="112" y2="70" strokeWidth="0.9" opacity="0.6" />
          <text x="70" y="61" textAnchor="middle" fontSize="11" fontWeight="600" letterSpacing="3.2" fill={color || '#cca967'} fontFamily="IBM Plex Mono, monospace" stroke="none">
            ATELIER
          </text>
          <text x="70" y="88" textAnchor="middle" fontSize="12" fontWeight="500" letterSpacing="2.8" fill={secondaryColor || '#f0e7d6'} fontFamily="Cormorant Garamond, Georgia, serif" stroke="none">
            MMXXVI
          </text>
        </g>
      )}

      {variant === 'botanical-pressed-flower' && (
        <g fill="none" stroke={color || '#213328'} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 68 132 C 66 102, 70 78, 72 52" strokeWidth="2.2" />
          <path d="M 68 104 C 46 98, 36 86, 44 78 C 54 84, 62 94, 68 104 Z" fill={color || '#213328'} fillOpacity="0.12" strokeWidth="1.7" />
          <path d="M 70 92 C 92 86, 102 74, 94 66 C 84 72, 76 82, 70 92 Z" fill={color || '#213328'} fillOpacity="0.12" strokeWidth="1.7" />
          <g transform="translate(72, 42)" strokeWidth="1.8">
            <ellipse cx="0" cy="-16" rx="7" ry="13" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" />
            <ellipse cx="15" cy="-5" rx="7" ry="13" transform="rotate(72 15 -5)" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" />
            <ellipse cx="10" cy="13" rx="7" ry="13" transform="rotate(144 10 13)" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" />
            <ellipse cx="-10" cy="13" rx="7" ry="13" transform="rotate(-144 -10 13)" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" />
            <ellipse cx="-15" cy="-5" rx="7" ry="13" transform="rotate(-72 -15 -5)" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" />
            <circle cx="0" cy="0" r="5" fill={secondaryColor || '#9e422f'} stroke="none" />
          </g>
        </g>
      )}

      {variant === 'botanical-moth' && (
        <g fill="none" stroke={color || '#213328'} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 70 36 L 70 108" strokeWidth="3.2" />
          <path d="M 66 42 C 58 26, 48 22, 42 24 M 74 42 C 82 26, 92 22, 98 24" strokeWidth="1.6" />
          <path d="M 68 54 C 42 30, 14 40, 18 68 C 22 86, 46 84, 68 74" fill={color || '#213328'} fillOpacity="0.12" strokeWidth="2.1" />
          <path d="M 72 54 C 98 30, 126 40, 122 68 C 118 86, 94 84, 72 74" fill={color || '#213328'} fillOpacity="0.12" strokeWidth="2.1" />
          <path d="M 68 78 C 46 82, 30 98, 42 114 C 52 122, 64 108, 68 96" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" strokeWidth="1.9" />
          <path d="M 72 78 C 94 82, 110 98, 98 114 C 88 122, 76 108, 72 96" fill={secondaryColor || '#9e422f'} fillOpacity="0.14" strokeWidth="1.9" />
          <circle cx="38" cy="62" r="5.5" fill={secondaryColor || '#9e422f'} fillOpacity="0.65" strokeWidth="1.2" />
          <circle cx="102" cy="62" r="5.5" fill={secondaryColor || '#9e422f'} fillOpacity="0.65" strokeWidth="1.2" />
        </g>
      )}

      {variant === 'botanical-wax-seal' && (
        <g>
          <path
            d="M 70 14 C 82 12, 96 18, 106 28 C 118 38, 126 52, 124 68 C 128 84, 120 100, 108 110 C 96 122, 82 128, 66 125 C 50 128, 34 120, 24 106 C 14 94, 12 78, 16 62 C 14 46, 24 30, 38 22 C 50 14, 60 15, 70 14 Z"
            fill={color || '#9e422f'}
            fillOpacity="0.92"
          />
          <circle cx="70" cy="70" r="39" fill="none" stroke={secondaryColor || '#f2ecdd'} strokeWidth="1.6" strokeOpacity="0.72" />
          <circle cx="70" cy="70" r="32" fill="none" stroke={secondaryColor || '#f2ecdd'} strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.58" />
          <path d="M 70 90 C 70 74, 70 60, 70 48 M 70 76 C 58 72, 54 64, 60 60 M 70 74 C 82 70, 86 62, 80 58 M 70 62 C 62 58, 60 52, 66 49 M 70 62 C 78 58, 80 52, 74 49" fill="none" stroke={secondaryColor || '#f2ecdd'} strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}

      {variant === 'riso-registration-bar' && (
        <g>
          <rect x="8" y="48" width="20" height="44" fill={color || '#1d3f7a'} fillOpacity="0.92" />
          <rect x="32" y="48" width="20" height="44" fill={color || '#1d3f7a'} fillOpacity="0.55" />
          <rect x="56" y="48" width="20" height="44" fill={secondaryColor || '#b52a19'} fillOpacity="0.9" />
          <rect x="80" y="48" width="20" height="44" fill="#e8a838" fillOpacity="0.92" />
          <g fill="none" stroke={color || '#1d3f7a'} strokeWidth="2">
            <circle cx="118" cy="70" r="12" />
            <line x1="102" y1="70" x2="134" y2="70" />
            <line x1="118" y1="54" x2="118" y2="86" />
          </g>
        </g>
      )}

      {variant === 'riso-wave-ribbon' && (
        <g fill="none" strokeLinecap="round">
          <path d="M 8 76 Q 36 42, 68 72 T 132 68" stroke={secondaryColor || '#b52a19'} strokeWidth="6.5" opacity="0.82" />
          <path d="M 10 66 Q 38 32, 70 62 T 134 58" stroke={color || '#1d3f7a'} strokeWidth="5.5" opacity="0.9" />
          <path d="M 10 86 Q 38 52, 70 82 T 134 78" stroke="#e8a838" strokeWidth="2.4" strokeDasharray="3 7" />
        </g>
      )}

      {variant === 'riso-burst-seal' && (
        <g>
          <polygon
            points="70,12 80,32 102,20 98,44 124,44 108,64 128,78 104,86 114,110 88,104 84,128 66,112 48,128 46,104 20,108 32,86 10,74 30,62 16,40 42,44 40,20 60,32"
            fill={secondaryColor || '#1d3f7a'}
            fillOpacity="0.28"
            transform="translate(5, 5)"
          />
          <polygon
            points="70,12 80,32 102,20 98,44 124,44 108,64 128,78 104,86 114,110 88,104 84,128 66,112 48,128 46,104 20,108 32,86 10,74 30,62 16,40 42,44 40,20 60,32"
            fill={color || '#b52a19'}
          />
          <text x="70" y="67" textAnchor="middle" fontSize="14" fontWeight="800" letterSpacing="1.8" fill="#f6f0e4" fontFamily="JetBrains Mono, monospace">
            PRESS
          </text>
          <text x="70" y="84" textAnchor="middle" fontSize="11" fontWeight="700" letterSpacing="2" fill="#f6f0e4" fontFamily="JetBrains Mono, monospace">
            ED.26
          </text>
        </g>
      )}

      {variant === 'swiss-dimension-line' && (
        <g fill="none" stroke={color || '#18191c'} strokeWidth="2">
          <line x1="10" y1="54" x2="10" y2="86" strokeWidth="2.4" />
          <line x1="130" y1="54" x2="130" y2="86" strokeWidth="2.4" />
          <line x1="10" y1="70" x2="130" y2="70" strokeWidth="1.8" />
          <polyline points="22,62 12,70 22,78" stroke={secondaryColor || '#b82218'} strokeWidth="2.4" />
          <polyline points="118,62 128,70 118,78" stroke={secondaryColor || '#b82218'} strokeWidth="2.4" />
          <text x="70" y="56" textAnchor="middle" fontSize="12" fontWeight="700" letterSpacing="2" fill={color || '#18191c'} fontFamily="IBM Plex Mono, monospace" stroke="none">
            1080 MM
          </text>
        </g>
      )}

      {variant === 'swiss-grid-matrix' && (
        <g>
          {Array.from({ length: 16 }, (_, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const cx = 25 + c * 30;
            const cy = 25 + r * 30;
            const isHot = idx === 5 || idx === 10;
            return isHot ? (
              <rect key={idx} x={cx - 6} y={cy - 6} width="12" height="12" fill={secondaryColor || '#b82218'} />
            ) : (
              <circle key={idx} cx={cx} cy={cy} r="3.6" fill={color || '#18191c'} opacity="0.82" />
            );
          })}
        </g>
      )}

      {variant === 'swiss-angle-arc' && (
        <g fill="none" stroke={color || '#18191c'} strokeWidth="2.2" strokeLinecap="square">
          <path d="M 24 116 L 24 24" />
          <path d="M 24 116 L 116 116" />
          <path d="M 24 44 A 72 72 0 0 1 96 116" stroke={secondaryColor || '#b82218'} strokeWidth="2.4" />
          <path d="M 24 68 A 48 48 0 0 1 72 116" strokeWidth="1.2" strokeDasharray="4 4" />
          <line x1="24" y1="116" x2="86" y2="54" strokeWidth="1.6" />
          <text x="86" y="46" fontSize="13" fontWeight="700" fill={secondaryColor || '#b82218'} fontFamily="IBM Plex Mono, monospace" stroke="none">
            45°
          </text>
        </g>
      )}

      {/* V9 HERBARIUM FIELD ATLAS & TACTILE SCRAPBOOK EPHEMERA (Layered Paper, Stamps, Topo, Watercolor) */}
      {variant === 'herbarium-vellum-scrap' && (
        <g>
          {/* Translucent torn tracing-vellum sheet with soft cotton edges */}
          <path
            d="M 10 18 L 128 14 L 132 42 L 126 68 L 134 98 L 124 126 L 14 128 L 8 92 L 14 54 Z"
            fill={secondaryColor || '#f4ede0'}
            fillOpacity="0.52"
            stroke={color || '#213328'}
            strokeOpacity="0.34"
            strokeWidth="1.2"
          />
          <rect x="20" y="28" width="96" height="86" fill="none" stroke={color || '#213328'} strokeOpacity="0.28" strokeWidth="0.9" strokeDasharray="4 3" />
          {/* Subtle grid hairlines inside vellum */}
          <line x1="20" y1="56" x2="116" y2="56" stroke={color || '#213328'} strokeOpacity="0.16" strokeWidth="0.8" />
          <line x1="20" y1="84" x2="116" y2="84" stroke={color || '#213328'} strokeOpacity="0.16" strokeWidth="0.8" />
          {/* Frosted linen tape anchoring top edge */}
          <rect x="44" y="6" width="52" height="16" rx="1" fill="#e5d9c3" fillOpacity="0.78" transform="rotate(-3 70 14)" />
        </g>
      )}

      {variant === 'herbarium-expedition-stamp' && (
        <g fill="none" stroke={color || '#9e422f'}>
          {/* Vintage double-ring expedition cancellation postmark */}
          <circle cx="70" cy="70" r="56" strokeWidth="2.4" strokeOpacity="0.86" />
          <circle cx="70" cy="70" r="47" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.72" />
          <rect x="16" y="54" width="108" height="32" fill={secondaryColor || '#f5eee0'} fillOpacity="0.88" stroke={color || '#9e422f'} strokeWidth="1.6" />
          <text x="70" y="68" textAnchor="middle" fontSize="11.5" fontWeight="800" letterSpacing="2.2" fill={color || '#9e422f'} fontFamily="Courier Prime, monospace" stroke="none">
            FIELD LOG
          </text>
          <text x="70" y="81" textAnchor="middle" fontSize="9.5" fontWeight="700" letterSpacing="2" fill={color || '#9e422f'} fontFamily="Courier Prime, monospace" stroke="none">
            ELEV · 2026
          </text>
          <text x="70" y="38" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="2.6" fill={color || '#9e422f'} fontFamily="Courier Prime, monospace" stroke="none">
            ARCHIVE
          </text>
          <text x="70" y="109" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="2.4" fill={color || '#9e422f'} fontFamily="Courier Prime, monospace" stroke="none">
            VERIFIED
          </text>
        </g>
      )}

      {variant === 'herbarium-topo-badge' && (
        <g>
          {/* Torn cartographic topo map square with layered contour rings & peak */}
          <path
            d="M 14 16 L 126 12 L 130 124 L 12 128 Z"
            fill={secondaryColor || '#efe5cf'}
            fillOpacity="0.92"
            stroke={color || '#213328'}
            strokeWidth="1.6"
          />
          <g fill="none" stroke={color || '#213328'} strokeLinecap="round">
            <path d="M 24 72 C 30 34, 72 22, 104 38 C 122 48, 122 86, 100 106 C 74 124, 28 112, 24 72 Z" strokeWidth="1.2" opacity="0.55" />
            <path d="M 38 72 C 42 46, 72 38, 94 50 C 108 58, 108 82, 92 94 C 72 108, 40 98, 38 72 Z" strokeWidth="1.4" opacity="0.78" />
            <path d="M 52 72 C 56 58, 72 52, 84 60 C 92 66, 92 78, 82 84 C 70 92, 54 84, 52 72 Z" strokeWidth="1.5" />
            {/* Dashed summit trail */}
            <path d="M 22 114 Q 48 94, 70 72" stroke="#9e422f" strokeWidth="2.2" strokeDasharray="4 4" />
          </g>
          <polygon points="70,63 77,76 63,76" fill="#9e422f" />
          <text x="22" y="29" fontSize="8.5" fontWeight="700" letterSpacing="1.6" fill={color || '#213328'} fontFamily="Courier Prime, monospace">
            TOPO · 1235M
          </text>
        </g>
      )}

      {variant === 'herbarium-dried-sprig' && (
        <g>
          {/* Painterly watercolor botanical wash behind crisp engraved sprig & seed pods */}
          <ellipse cx="72" cy="70" rx="44" ry="52" transform="rotate(-18 72 70)" fill={secondaryColor || '#9e422f'} fillOpacity="0.16" />
          <ellipse cx="64" cy="84" rx="28" ry="34" transform="rotate(24 64 84)" fill={color || '#213328'} fillOpacity="0.13" />
          <g fill="none" stroke={color || '#213328'} strokeLinecap="round" strokeLinejoin="round">
            <path d="M 30 128 C 48 96, 68 62, 108 18" strokeWidth="2.6" />
            <path d="M 50 98 C 30 88, 22 72, 34 62 C 46 70, 52 84, 50 98 Z" fill={color || '#213328'} fillOpacity="0.22" strokeWidth="1.8" />
            <path d="M 64 78 C 86 78, 102 68, 100 54 C 84 56, 72 66, 64 78 Z" fill={color || '#213328'} fillOpacity="0.22" strokeWidth="1.8" />
            <path d="M 76 58 C 58 46, 54 30, 66 22 C 76 32, 80 46, 76 58 Z" fill={secondaryColor || '#9e422f'} fillOpacity="0.28" strokeWidth="1.8" />
            <path d="M 90 40 C 106 38, 118 28, 114 18 C 102 22, 94 30, 90 40 Z" fill={secondaryColor || '#9e422f'} fillOpacity="0.28" strokeWidth="1.7" />
            {/* Tiny terracotta botanical berries */}
            <circle cx="46" cy="54" r="4.2" fill="#9e422f" stroke="none" />
            <circle cx="96" cy="84" r="3.8" fill="#9e422f" stroke="none" />
            <circle cx="88" cy="92" r="2.8" fill="#9e422f" stroke="none" />
          </g>
        </g>
      )}

      {variant === 'herbarium-kraft-swatch' && (
        <g>
          {/* Layered torn raw kraft card + woven linen fabric strip + brass brad pin */}
          <path
            d="M 10 26 L 122 20 L 128 112 L 16 118 L 12 76 Z"
            fill="#cfb691"
            fillOpacity="0.92"
            stroke="#8a6c46"
            strokeWidth="1.3"
          />
          <path
            d="M 24 38 L 118 42 L 114 98 L 20 94 Z"
            fill={secondaryColor || '#f2ead8'}
            fillOpacity="0.88"
            stroke={color || '#213328'}
            strokeOpacity="0.32"
            strokeWidth="1"
          />
          <line x1="30" y1="58" x2="104" y2="60" stroke={color || '#213328'} strokeOpacity="0.24" strokeWidth="1.2" />
          <line x1="30" y1="74" x2="94" y2="76" stroke={color || '#213328'} strokeOpacity="0.24" strokeWidth="1.2" />
          {/* Metallic brass split-pin brad */}
          <circle cx="70" cy="34" r="7.5" fill="#c79e54" stroke="#755622" strokeWidth="1.6" />
          <circle cx="68" cy="32" r="2.2" fill="#f7e7ba" />
        </g>
      )}

      {variant === 'herbarium-trail-tag' && (
        <g>
          {/* Vintage shipping/specimen luggage tag with twine & brass eyelet */}
          <path d="M 38 14 C 54 4, 82 6, 86 24" fill="none" stroke="#9e8462" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M 46 22 L 94 22 L 114 44 L 114 128 L 26 128 L 26 44 Z"
            fill={secondaryColor || '#f3ead7'}
            stroke={color || '#213328'}
            strokeWidth="1.8"
          />
          <circle cx="70" cy="38" r="7" fill="#c59c52" stroke="#6f521f" strokeWidth="1.6" />
          <circle cx="70" cy="38" r="3" fill={color || '#213328'} fillOpacity="0.35" />
          <line x1="38" y1="58" x2="102" y2="58" stroke={color || '#213328'} strokeOpacity="0.36" strokeWidth="1.1" />
          <text x="70" y="78" textAnchor="middle" fontSize="10.5" fontWeight="700" letterSpacing="2" fill={color || '#213328'} fontFamily="Courier Prime, monospace">
            SPECIMEN
          </text>
          <text x="70" y="96" textAnchor="middle" fontSize="13" fontWeight="800" letterSpacing="1.6" fill="#9e422f" fontFamily="Courier Prime, monospace">
            NO. 026
          </text>
          <line x1="38" y1="108" x2="102" y2="108" stroke={color || '#213328'} strokeOpacity="0.36" strokeWidth="1.1" strokeDasharray="3 3" />
        </g>
      )}

      {variant === 'herbarium-ink-arrow' && (
        <g fill="none" stroke={color || '#213328'} strokeLinecap="round" strokeLinejoin="round">
          {/* Expressive indie scrapbook curved ink pointer + tiny sparkle star */}
          <path d="M 16 108 C 26 52, 68 32, 118 46" strokeWidth="3.6" />
          <path d="M 98 30 L 122 47 L 98 62" strokeWidth="3.6" />
          <path d="M 38 30 L 41 38 L 49 41 L 41 44 L 38 52 L 35 44 L 27 41 L 35 38 Z" fill={secondaryColor || '#9e422f'} stroke="none" />
          <circle cx="56" cy="24" r="2.6" fill={secondaryColor || '#9e422f'} stroke="none" />
        </g>
      )}

      {variant === 'herbarium-pinned-note' && (
        <g>
          {/* Compact field coordinate memo strip pinned with terracotta wax pin */}
          <path
            d="M 10 38 L 130 34 L 128 106 L 12 108 Z"
            fill={secondaryColor || '#f6efe0'}
            stroke={color || '#213328'}
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <line x1="20" y1="58" x2="118" y2="58" stroke={color || '#213328'} strokeOpacity="0.22" strokeWidth="1" />
          <text x="20" y="52" fontSize="9" fontWeight="700" letterSpacing="1.8" fill="#9e422f" fontFamily="Courier Prime, monospace">
            TRAIL LOG
          </text>
          <text x="20" y="76" fontSize="11.5" fontWeight="700" letterSpacing="1.2" fill={color || '#213328'} fontFamily="Courier Prime, monospace">
            07°S · 112°E
          </text>
          <text x="20" y="94" fontSize="9" letterSpacing="1.4" fill={color || '#213328'} fillOpacity="0.72" fontFamily="Courier Prime, monospace">
            SAVED IN FIELD
          </text>
          {/* Terracotta push-pin top center */}
          <circle cx="70" cy="34" r="8" fill="#9e422f" stroke="#5d2318" strokeWidth="1.4" />
          <circle cx="67.5" cy="31.5" r="2.4" fill="#f5d5c8" fillOpacity="0.75" />
        </g>
      )}
    </svg>
  );
};
