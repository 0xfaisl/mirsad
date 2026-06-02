/**
 * AmbientGlobe — wireframe globe that owns the resting state, recedes on data.
 *
 * resting (hasResults=false):
 *   - Large, centered, opacity ~0.38 on the grid strokes (clearly visible)
 *   - Slow drift + faint accent-tinted scan sweep on a meridian
 *   - prefers-reduced-motion → static, no sweep, still visible
 *
 * populated (hasResults=true):
 *   - Recedes to ambient (opacity ~0.06), scale nudges back
 *   - Transition: 600ms ease-out
 *
 * Architecture:
 *   Two SVG groups — grid (transitions opacity) and accent (meridian + reticle).
 *   Group opacity is controlled by CSS class transitions, not SVG attributes,
 *   so CSS variables work correctly.
 *
 * Always pointer-events-none, z-0, behind all pane content.
 */

interface AmbientGlobeProps {
  hasResults: boolean;
}

export function AmbientGlobe({ hasResults }: AmbientGlobeProps) {
  const cx = 50;
  const cy = 50;
  const r  = 44;

  // Latitude lines every 20°, -80 to +80
  const latLines: string[] = [];
  for (let lat = -80; lat <= 80; lat += 20) {
    const radLat = (lat * Math.PI) / 180;
    const ry = r * Math.cos(radLat);
    const y  = cy - r * Math.sin(radLat);
    if (ry > 0.5) {
      latLines.push(
        `M ${cx - ry},${y} A ${ry},${(ry * 0.28).toFixed(3)} 0 0,1 ${cx + ry},${y} A ${ry},${(ry * 0.28).toFixed(3)} 0 0,1 ${cx - ry},${y} Z`
      );
    }
  }

  // Longitude lines every 20°
  const lonLines: string[] = [];
  for (let lon = 0; lon < 180; lon += 20) {
    const radLon = (lon * Math.PI) / 180;
    const rx     = r * Math.sin(radLon);
    lonLines.push(
      `M ${cx},${cy - r} A ${rx.toFixed(3)},${r} 0 0,1 ${cx},${cy + r} A ${rx.toFixed(3)},${r} 0 0,1 ${cx},${cy - r} Z`
    );
  }

  // Accent meridian (offset ~30°)
  const accentRx = r * Math.sin((30 * Math.PI) / 180);
  const accentMeridian = `M ${cx},${cy - r} A ${accentRx.toFixed(3)},${r} 0 0,1 ${cx},${cy + r} A ${accentRx.toFixed(3)},${r} 0 0,1 ${cx},${cy - r} Z`;

  // When hasResults: grid opacity 0.06, accent dim; when idle: grid opacity 0.38, accent bright
  const gridOpacity    = hasResults ? 0.06 : 0.38;
  const accentOpacity  = hasResults ? 0.04 : 0.5;
  const wrapperScale   = hasResults ? 'scale(0.93)' : 'scale(1)';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        className="animate-globe-drift"
        style={{
          width: 'min(72vw, 72vh)',
          height: 'min(72vw, 72vh)',
          overflow: 'visible',
          transform: wrapperScale,
          transition: 'transform 600ms ease-out',
        }}
      >
        {/* ── Grid group — controlled opacity ──────────────────────────── */}
        <g
          style={{
            opacity: gridOpacity,
            transition: 'opacity 600ms ease-out',
            color: 'var(--fg)',
          }}
        >
          {/* Outer circle */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.35"
          />

          {/* Latitude lines */}
          {latLines.map((d, i) => (
            <path
              key={`lat-${i}`}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.18"
            />
          ))}

          {/* Longitude lines */}
          {lonLines.map((d, i) => (
            <path
              key={`lon-${i}`}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.18"
            />
          ))}

          {/* Equator — slightly thicker */}
          <ellipse
            cx={cx} cy={cy}
            rx={r} ry={r * 0.28}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.4"
          />
        </g>

        {/* ── Accent group — clay-orange meridian + reticle ──────────── */}
        <g
          style={{
            opacity: accentOpacity,
            transition: 'opacity 600ms ease-out',
            color: 'var(--accent)',
          }}
        >
          {/* Accent meridian — breathes via scan-pulse */}
          <path
            d={accentMeridian}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            className="animate-scan-pulse"
          />

          {/* Center reticle */}
          <circle
            cx={cx} cy={cy} r={1.2}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.32"
          />
          <line
            x1={cx - 3.5} y1={cy} x2={cx + 3.5} y2={cy}
            stroke="currentColor"
            strokeWidth="0.28"
          />
          <line
            x1={cx} y1={cy - 3.5} x2={cx} y2={cy + 3.5}
            stroke="currentColor"
            strokeWidth="0.28"
          />
        </g>
      </svg>
    </div>
  );
}
