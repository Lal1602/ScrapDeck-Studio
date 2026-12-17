import React, { useMemo } from 'react';
import { DrawingElement } from '../../types/scene';

interface DrawingViewProps {
  element: DrawingElement;
}

/** Converts raw pointer samples into a smooth quadratic SVG path */
export function buildSmoothStrokePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${(points[0].x + 0.5).toFixed(1)} ${(points[0].y + 0.5).toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export const DrawingView: React.FC<DrawingViewProps> = ({ element }) => {
  const { id, width, height, origWidth, origHeight, brushStyle, color, strokeWidth, points } = element;
  const pathD = useMemo(() => buildSmoothStrokePath(points), [points]);
  const vbW = Math.max(1, origWidth ?? width);
  const vbH = Math.max(1, origHeight ?? height);
  const filterId = `chalk-brush-${id}`;
  const isChalk = brushStyle === 'chalk';
  const isDashed = brushStyle === 'dashed';
  const isGel = brushStyle === 'gel-pen';

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      preserveAspectRatio="none"
      className="w-full h-full overflow-visible select-none"
      style={{ pointerEvents: 'none' }}
    >
      {isChalk && (
        <defs>
          <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={Math.max(3, strokeWidth * 0.35)} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      )}

      {/* Generous invisible hit-target right along the stroke so empty air passes clicks underneath */}
      <path
        d={pathD}
        fill="none"
        stroke="transparent"
        strokeWidth={Math.max(34, strokeWidth + 24)}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pointerEvents: 'stroke' }}
      />

      {/* Subtle shadow lift so white/cyan lines pop cleanly over bright photography */}
      <path
        d={pathD}
        fill="none"
        stroke="rgba(0,0,0,0.22)"
        strokeWidth={strokeWidth + 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0, 2)"
        strokeDasharray={isDashed ? `${strokeWidth * 2.1} ${strokeWidth * 1.6}` : undefined}
        style={{ pointerEvents: 'none' }}
      />

      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={isGel ? Math.max(2, strokeWidth * 0.55) : strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={isDashed ? `${strokeWidth * 2.1} ${strokeWidth * 1.6}` : undefined}
        filter={isChalk ? `url(#${filterId})` : undefined}
        style={{ pointerEvents: 'visibleStroke' }}
      />

      {/* Extra fine chalk dust pass for authentic crayon look (Ref 9) */}
      {isChalk && (
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeOpacity="0.45"
          strokeWidth={Math.max(2, strokeWidth * 0.45)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`2 ${Math.max(6, strokeWidth * 0.9)}`}
          transform="translate(2, -1)"
          style={{ pointerEvents: 'none' }}
        />
      )}
    </svg>
  );
};
