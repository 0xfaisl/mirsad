/**
 * ScoreGauge — large focal radial arc. The visual centrepiece of the dossier.
 * Arc sweeps from 0 on mount. 160px SVG, score large in tabular mono,
 * confidence band beneath. Accent intensity tracks score band.
 */
import { useEffect, useRef } from 'react';
import type { ConfidenceBand } from '../types/screen';

interface ScoreGaugeProps {
  score: number;
  band: ConfidenceBand;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function bandColor(score: number): string {
  if (score >= 0.85) return 'var(--accent-bright)';
  if (score >= 0.60) return 'var(--accent)';
  return 'var(--accent-dim)';
}

function bandLabel(band: ConfidenceBand): string {
  if (band === 'strong')   return 'STRONG';
  if (band === 'possible') return 'POSSIBLE';
  return 'WEAK';
}

function polarToCartesian(
  cx: number, cy: number, r: number, angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(
  cx: number, cy: number, r: number,
  startDeg: number, endDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end   = polarToCartesian(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(3)},${start.y.toFixed(3)} A ${r},${r} 0 ${large},1 ${end.x.toFixed(3)},${end.y.toFixed(3)}`;
}

export function ScoreGauge({ score, band }: ScoreGaugeProps) {
  const size      = 160;
  const cx        = size / 2;
  const cy        = size / 2;
  const radius    = 60;
  const stroke    = 6;
  const startDeg  = 150;
  const totalDeg  = 240;

  const filledDeg = totalDeg * clamp(score, 0, 1);
  const color     = bandColor(score);

  const trackPath  = arcPath(cx, cy, radius, startDeg, startDeg + totalDeg);
  const filledPath = arcPath(cx, cy, radius, startDeg, startDeg + Math.max(filledDeg, 1));

  // Compute circumference of the filled arc for dasharray animation
  const arcLen = (filledDeg / 360) * 2 * Math.PI * radius;
  const fullTrackLen = (totalDeg / 360) * 2 * Math.PI * radius;

  const arcRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = arcRef.current;
    if (!el || score <= 0) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Sweep animation via stroke-dasharray
    el.style.strokeDasharray = `${arcLen} ${fullTrackLen + 10}`;
    el.style.strokeDashoffset = `${arcLen}`;
    el.style.transition = 'none';

    // Force a repaint before animating
    void el.getBoundingClientRect();

    el.style.transition = `stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.strokeDashoffset = '0';

    return () => {
      el.style.transition = 'none';
      el.style.strokeDasharray = '';
      el.style.strokeDashoffset = '';
    };
  }, [score, arcLen, fullTrackLen]);

  return (
    <div className="flex flex-col items-center" style={{ gap: '10px' }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-label={`Match confidence ${Math.round(score * 100)} percent`}
        role="img"
      >
        {/* Track — full arc ghost */}
        <path
          d={trackPath}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
          strokeLinecap="round"
        />

        {/* Filled arc — sweeps on mount */}
        {score > 0 && (
          <path
            ref={arcRef}
            d={filledPath}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
        )}

        {/* Score — large tabular mono, the focal number */}
        <text
          x={cx}
          y={cy - 8}
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily="'JetBrains Mono', monospace"
          fontSize="34"
          fontWeight="600"
          fill={color}
          style={{ fontFeatureSettings: '"tnum" 1', letterSpacing: '-0.02em' }}
        >
          {(score * 100).toFixed(0)}
        </text>

        {/* Percent label */}
        <text
          x={cx + 24}
          y={cy + 10}
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily="'JetBrains Mono', monospace"
          fontSize="11"
          fontWeight="400"
          fill="var(--fg-3)"
        >
          %
        </text>

        {/* SCORE label */}
        <text
          x={cx}
          y={cy + 26}
          textAnchor="middle"
          fontFamily="Inter, -apple-system, sans-serif"
          fontSize="9"
          fill="var(--fg-3)"
          letterSpacing="2"
        >
          SCORE
        </text>
      </svg>

      {/* Band badge */}
      <div
        className="font-mono"
        style={{
          color: color,
          border: `1px solid ${color}`,
          fontSize: '0.5625rem',
          letterSpacing: '0.14em',
          padding: '3px 8px',
          borderRadius: '2px',
          textTransform: 'uppercase',
        }}
      >
        {bandLabel(band)}
      </div>
    </div>
  );
}
