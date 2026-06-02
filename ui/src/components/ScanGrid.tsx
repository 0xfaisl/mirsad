/**
 * ScanGrid — field of small rounded cells with a diagonal scan-wave sweep.
 * Replaces AmbientGlobe as the resting-state backdrop.
 *
 * Architecture:
 * - A grid of small divs, each assigned an "intensity" based on its position
 *   so the orange hue is randomly distributed at low opacity (heatmap feel).
 * - A CSS keyframe animation sweeps a diagonal wave of brightness across
 *   the grid. Each cell gets an animation-delay proportional to its
 *   (col + row) index so the wave reads as a true diagonal sweep.
 * - prefers-reduced-motion: static grid, no animation, still visible at rest.
 *
 * resting (hasResults=false): calm ambient center glow — grid is backdrop, not hero.
 * populated (hasResults=true): lower opacity — grid recedes further.
 * Transition: 600ms ease-out on the wrapper opacity.
 *
 * Radial mask concentrates the glow in the center and fades edges to near-black.
 * Always pointer-events-none, z-0, behind all pane content.
 */

import { useMemo } from 'react';

interface ScanGridProps {
  hasResults: boolean;
}

// Seeded LCG pseudo-random so the pattern is deterministic (no re-render flicker)
function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

const COLS = 38;
const ROWS = 22;
// Delay per diagonal step (col+row). Total sweep duration ~3s at 50ms/step.
const WAVE_DELAY_PER_STEP = 52; // ms

export function ScanGrid({ hasResults }: ScanGridProps) {
  // Build cell data once — intensity (0.0–1.0) for heatmap tinting
  const cells = useMemo(() => {
    const rand = lcg(0xdeadbeef);
    return Array.from({ length: ROWS * COLS }, (_, idx) => {
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      // Random intensity, heavily skewed low — most cells barely visible,
      // only a sparse few catch the orange glow.
      const raw = rand();
      // 55% of cells at zero, rest scaled to max ~0.18 accent alpha — more cells visible
      const intensity = raw < 0.55 ? 0 : raw < 0.80 ? (raw - 0.55) * 0.6 : (raw - 0.80) * 1.4 + 0.15;
      // Diagonal wave delay — cells further along the diagonal sweep later
      const diagStep = col + row;
      return { col, row, intensity, diagStep };
    });
  }, []);

  // Wrapper opacity: clearly visible at rest, receded on results
  const wrapperOpacity = hasResults ? 0.18 : 0.90;

  return (
    <div
      className="scan-grid-root pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      style={{
        opacity: wrapperOpacity,
        transitionProperty: 'opacity',
        transitionDuration: '600ms',
        transitionTimingFunction: 'ease-out',
        // Radial mask: grid pools in center, fades to black at edges/corners
        WebkitMaskImage: 'radial-gradient(ellipse 62% 58% at 50% 50%, black 20%, transparent 78%)',
        maskImage: 'radial-gradient(ellipse 62% 58% at 50% 50%, black 20%, transparent 78%)',
      }}
    >
      {/* Grid container — no vignette overlay needed; mask handles edge fade */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          gap: '3px',
          padding: '20px 24px',
        }}
      >
        {cells.map(({ col, row, intensity, diagStep }) => {
          // Increased intensity caps: base structure visible as clear texture,
          // accent orange clearly readable at rest — wave crest stands out further.
          const baseAlpha = 0.08 + intensity * 0.06;  // 0.08–0.14
          const accentAlpha = intensity * 0.22;        // 0–0.22

          const delayMs = diagStep * WAVE_DELAY_PER_STEP;

          return (
            <div
              key={`${col}-${row}`}
              style={{
                borderRadius: '3px',
                // Mix base warm surface with orange accent at intensity
                background: intensity > 0.02
                  ? `oklch(0.69 0.13 42 / ${accentAlpha.toFixed(3)})`
                  : `oklch(0.225 0.008 50 / ${baseAlpha.toFixed(3)})`,
                // Use longhand animation properties to avoid shorthand/delay conflict
                animationName: 'scan-cell-wave',
                animationDuration: '2.8s',
                animationTimingFunction: 'ease-in-out',
                animationIterationCount: 'infinite',
                animationDelay: `${delayMs}ms`,
              }}
            />
          );
        })}
      </div>

      {/* Scanning readout — only at rest, fades with results */}
      {!hasResults && (
        <div
          className="scan-grid-label font-mono"
          style={{
            position: 'absolute',
            bottom: '28px',
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'var(--accent-dim)',
            fontSize: '0.5rem',
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            opacity: 0.55,
            zIndex: 2,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            animationName: 'scanning-breath',
            animationDuration: '3s',
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
          }}
        >
          scanning 8,192 entities
        </div>
      )}
    </div>
  );
}
