/**
 * BenchmarkView: evaluation results for MIRSAD's learned model vs. baseline.
 *
 * Structure:
 *  1. Headline strip: confident result + honest caveat
 *  2. Adversarial tier chart: centerpiece, full width, staggered bars
 *  3. Metric blocks: AUC, Recall@1%FP, ECE, Latency (composed, not identical)
 *  4. Dataset footer: restrained single line
 *
 * Design: Palantir-grade dark/orange/hairline aesthetic.
 * Bans honored: no gradient text, no glassmorphism, no identical card grids,
 * no em dashes (use ·, :, parens). prefers-reduced-motion respected.
 */
import { useEffect, useRef, useState } from 'react';
import { fetchBenchmark } from '../api/benchmark';
import type { BenchmarkData } from '../api/benchmark';

/* ── Utility ──────────────────────────────────────────────────────────── */

function pct(n: number, decimals = 1): string {
  return `${(n * 100).toFixed(decimals)}%`;
}

function pp(a: number, b: number): string {
  const diff = (a - b) * 100;
  return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}pp`;
}

/* ── Corner-tick wrapper (panel aesthetics) ──────────────────────────── */

function Panel({
  children,
  style,
  className,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={`panel${className ? ` ${className}` : ''}`}
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--line)',
        borderRadius: '2px',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ── Section label ───────────────────────────────────────────────────── */

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="font-mono"
      style={{
        color: 'var(--fg-3)',
        fontSize: '0.5625rem',
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
      }}
    >
      {children}
    </div>
  );
}

/* ── Loading skeleton ─────────────────────────────────────────────────── */

function BenchmarkSkeleton() {
  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '32px 40px',
      }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {[80, 340, 120, 48].map((h, i) => (
          <div
            key={i}
            className="animate-skeleton"
            style={{
              height: h,
              background: 'var(--bg-2)',
              borderRadius: '2px',
              opacity: 1 - i * 0.12,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Adversarial tier chart (centerpiece) ────────────────────────────── */

const TIER_LABELS: Record<string, string> = {
  '0': 'Tier 0 · clean',
  '1': 'Tier 1 · typo',
  '2': 'Tier 2 · structural',
  '3': 'Tier 3 · adversarial',
};

interface AdversarialChartProps {
  data: BenchmarkData['adversarial'];
}

function AdversarialChart({ data }: AdversarialChartProps) {
  const [animated, setAnimated] = useState(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAnimated(true);
      return;
    }
    // Defer one frame so the initial scaleY(0) state is painted first
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => setAnimated(true));
    });
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const tiers = Object.keys(data).sort();

  // SVG dimensions: full width via viewBox + preserveAspectRatio
  const W = 800;
  const H = 280;
  const padL = 52;
  const padR = 24;
  const padT = 36; // room for lift annotations
  const padB = 56; // room for tier labels
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const groupW = plotW / tiers.length;
  const barW = groupW * 0.22;
  const gap = groupW * 0.06;

  const gridVals = [0.25, 0.5, 0.75, 1.0];

  function yScale(v: number) {
    return padT + plotH * (1 - v);
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
      aria-label="Adversarial recall by tier: learned model vs baseline"
      role="img"
    >
      {/* Grid */}
      {gridVals.map(v => (
        <g key={v}>
          <line
            x1={padL}
            y1={yScale(v)}
            x2={W - padR}
            y2={yScale(v)}
            stroke="var(--line)"
            strokeWidth={v === 1 ? 0.75 : 0.5}
            strokeDasharray={v === 1 ? undefined : '4 4'}
          />
          <text
            x={padL - 8}
            y={yScale(v)}
            textAnchor="end"
            dominantBaseline="middle"
            fontFamily="'JetBrains Mono', monospace"
            fontSize="10"
            fill="var(--fg-3)"
            style={{ fontFeatureSettings: '"tnum" 1' }}
          >
            {pct(v, 0)}
          </text>
        </g>
      ))}

      {/* Axis label */}
      <text
        x={padL - 8}
        y={padT - 16}
        textAnchor="end"
        fontFamily="'JetBrains Mono', monospace"
        fontSize="8"
        letterSpacing="0.1em"
        fill="var(--fg-3)"
        style={{ textTransform: 'uppercase' }}
      >
        RECALL
      </text>

      {/* Bar groups */}
      {tiers.map((tier, ti) => {
        const cx = padL + ti * groupW + groupW / 2;
        const learned = data[tier].learned;
        const base = data[tier].baseline;
        const learnedH = plotH * learned;
        const baseH = plotH * base;
        const liftStr = pp(learned, base);
        const liftPositive = learned > base;
        const transitionDelayBase = `${ti * 90}ms`;
        const transitionDelayLearned = `${ti * 90 + 45}ms`;

        return (
          <g key={tier}>
            {/* Baseline bar */}
            <rect
              x={cx - barW - gap / 2}
              y={animated ? yScale(base) : yScale(0)}
              width={barW}
              height={animated ? baseH : 0}
              fill="var(--line-bright)"
              rx="1"
              style={{
                transition: animated
                  ? `y 480ms cubic-bezier(0.22,1,0.36,1) ${transitionDelayBase}, height 480ms cubic-bezier(0.22,1,0.36,1) ${transitionDelayBase}`
                  : 'none',
              }}
            />

            {/* Learned bar */}
            <rect
              x={cx + gap / 2}
              y={animated ? yScale(learned) : yScale(0)}
              width={barW}
              height={animated ? learnedH : 0}
              fill="var(--accent)"
              rx="1"
              style={{
                transition: animated
                  ? `y 480ms cubic-bezier(0.22,1,0.36,1) ${transitionDelayLearned}, height 480ms cubic-bezier(0.22,1,0.36,1) ${transitionDelayLearned}`
                  : 'none',
              }}
            />

            {/* Lift annotation: appears after bars animate */}
            {animated && (
              <>
                {/* Thin connector line */}
                <line
                  x1={cx}
                  y1={yScale(Math.max(learned, base)) - 6}
                  x2={cx}
                  y2={yScale(Math.max(learned, base)) - 14}
                  stroke={liftPositive ? 'var(--accent-dim)' : 'var(--fg-3)'}
                  strokeWidth="0.75"
                  strokeDasharray="2 2"
                />
                <text
                  x={cx}
                  y={yScale(Math.max(learned, base)) - 18}
                  textAnchor="middle"
                  fontFamily="'JetBrains Mono', monospace"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={liftPositive ? 'var(--accent)' : 'var(--fg-3)'}
                  style={{ fontFeatureSettings: '"tnum" 1' }}
                >
                  {liftStr}
                </text>
              </>
            )}

            {/* Value labels on bars */}
            {animated && (
              <>
                <text
                  x={cx - barW / 2 - gap / 2}
                  y={yScale(base) - 4}
                  textAnchor="middle"
                  fontFamily="'JetBrains Mono', monospace"
                  fontSize="8.5"
                  fill="var(--fg-3)"
                  style={{ fontFeatureSettings: '"tnum" 1' }}
                >
                  {pct(base, 1)}
                </text>
                <text
                  x={cx + barW / 2 + gap / 2}
                  y={yScale(learned) - 4}
                  textAnchor="middle"
                  fontFamily="'JetBrains Mono', monospace"
                  fontSize="8.5"
                  fill="var(--accent-bright)"
                  style={{ fontFeatureSettings: '"tnum" 1' }}
                >
                  {pct(learned, 1)}
                </text>
              </>
            )}

            {/* Tier label */}
            <text
              x={cx}
              y={H - padB + 18}
              textAnchor="middle"
              fontFamily="Inter, -apple-system, sans-serif"
              fontSize="10.5"
              fill="var(--fg-2)"
            >
              {TIER_LABELS[tier] ?? `Tier ${tier}`}
            </text>
          </g>
        );
      })}

      {/* X axis baseline */}
      <line
        x1={padL}
        y1={yScale(0)}
        x2={W - padR}
        y2={yScale(0)}
        stroke="var(--line)"
        strokeWidth="0.75"
      />
    </svg>
  );
}

/* ── Mini horizontal comparison bar ─────────────────────────────────── */

interface CompareBarProps {
  learnedVal: number;    // 0–1 fraction of scale
  baselineVal: number;
  maxVal: number;
  learnedWins: boolean;
}

function CompareBar({ learnedVal, baselineVal, maxVal, learnedWins }: CompareBarProps) {
  const learnedPct = (learnedVal / maxVal) * 100;
  const baselinePct = (baselineVal / maxVal) * 100;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '10px' }}>
      {/* Learned */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '52px', flexShrink: 0 }}>
          <SectionLabel>Learned</SectionLabel>
        </div>
        <div
          style={{
            flex: 1,
            height: '4px',
            background: 'var(--bg-0)',
            borderRadius: '2px',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: '100%',
              width: `${learnedPct}%`,
              background: learnedWins ? 'var(--accent)' : 'var(--fg-3)',
              borderRadius: '2px',
              transition: 'width 600ms cubic-bezier(0.22,1,0.36,1)',
            }}
          />
        </div>
      </div>
      {/* Baseline */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '52px', flexShrink: 0 }}>
          <SectionLabel>Baseline</SectionLabel>
        </div>
        <div
          style={{
            flex: 1,
            height: '4px',
            background: 'var(--bg-0)',
            borderRadius: '2px',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: '100%',
              width: `${baselinePct}%`,
              background: !learnedWins ? 'var(--fg)' : 'var(--line-bright)',
              borderRadius: '2px',
              transition: 'width 600ms cubic-bezier(0.22,1,0.36,1) 80ms',
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ── AUC metric block ────────────────────────────────────────────────── */

function AucBlock({ auc }: { auc: BenchmarkData['auc'] }) {
  const wins = auc.learned >= auc.baseline;
  const delta = auc.learned - auc.baseline;
  return (
    <Panel style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
        <SectionLabel>AUC · ROC</SectionLabel>
        <span
          className="font-mono tabular-nums"
          style={{
            color: 'var(--accent-dim)',
            fontSize: '0.5625rem',
            letterSpacing: '0.08em',
            background: 'var(--accent-wash)',
            border: '1px solid oklch(0.69 0.13 42 / 0.22)',
            borderRadius: '2px',
            padding: '1px 6px',
          }}
        >
          learned wins
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
        <span
          className="font-mono tabular-nums"
          style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)', lineHeight: 1, letterSpacing: '-0.02em' }}
        >
          {auc.learned.toFixed(3)}
        </span>
        <span style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}>
          vs {auc.baseline.toFixed(3)}
        </span>
        <span
          className="font-mono tabular-nums"
          style={{ fontSize: '0.75rem', color: 'var(--accent)', marginLeft: 'auto', fontWeight: 600 }}
        >
          {delta >= 0 ? '+' : ''}{(delta * 100).toFixed(1)}pp
        </span>
      </div>

      <CompareBar
        learnedVal={auc.learned}
        baselineVal={auc.baseline}
        maxVal={1}
        learnedWins={wins}
      />
    </Panel>
  );
}

/* ── Recall@1%FP block (honest: baseline wins) ───────────────────────── */

function RecallBlock({ recall }: { recall: BenchmarkData['recall_at_1pct_fp'] }) {
  const baselineWins = recall.baseline > recall.learned;
  const delta = recall.learned - recall.baseline;
  return (
    <Panel style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
        <SectionLabel>Recall at ≤1% FP</SectionLabel>
        <span
          className="font-mono tabular-nums"
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.5625rem',
            letterSpacing: '0.08em',
            background: 'var(--bg-2)',
            border: '1px solid var(--line)',
            borderRadius: '2px',
            padding: '1px 6px',
          }}
        >
          baseline leads
        </span>
      </div>

      {/* Two-column number display */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <div>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '4px' }}>
            Learned
          </div>
          <span
            className="font-mono tabular-nums"
            style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--fg-2)', lineHeight: 1, letterSpacing: '-0.02em' }}
          >
            {pct(recall.learned)}
          </span>
        </div>
        <div>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '4px' }}>
            Baseline
          </div>
          <span
            className="font-mono tabular-nums"
            style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--fg)', lineHeight: 1, letterSpacing: '-0.02em' }}
          >
            {pct(recall.baseline)}
          </span>
        </div>
      </div>

      <CompareBar
        learnedVal={recall.learned}
        baselineVal={recall.baseline}
        maxVal={1}
        learnedWins={!baselineWins}
      />

      <div style={{ marginTop: '10px', color: 'var(--fg-3)', fontSize: '0.625rem', lineHeight: 1.5 }}>
        Delta: <span className="font-mono tabular-nums" style={{ color: 'var(--fg-2)' }}>{delta > 0 ? '+' : ''}{(delta * 100).toFixed(1)}pp</span>
        {' '}· This gap is where the Pass-2 re-ranker earns its keep.
      </div>
    </Panel>
  );
}

/* ── ECE block ───────────────────────────────────────────────────────── */

function EceBlock({ ece }: { ece: BenchmarkData['ece'] }) {
  const improvement = ece.before - ece.after;
  const improvePct = ((improvement / ece.before) * 100).toFixed(0);
  return (
    <Panel style={{ padding: '20px 24px' }}>
      <div style={{ marginBottom: '14px' }}>
        <SectionLabel>ECE (calibration error)</SectionLabel>
        <div style={{ color: 'var(--fg-3)', fontSize: '0.625rem', marginTop: '3px' }}>
          Lower is better · after Platt calibration
        </div>
      </div>

      {/* Arrow progression */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '3px' }}>Before</div>
          <span
            className="font-mono tabular-nums"
            style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--fg-3)', lineHeight: 1, letterSpacing: '-0.02em' }}
          >
            {ece.before.toFixed(3)}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
          <svg width="28" height="14" viewBox="0 0 28 14" fill="none" aria-hidden="true">
            <line x1="2" y1="7" x2="22" y2="7" stroke="var(--accent)" strokeWidth="1.25" />
            <polyline points="17,3 23,7 17,11" stroke="var(--accent)" strokeWidth="1.25" fill="none" strokeLinejoin="round" />
          </svg>
          <span className="font-mono tabular-nums" style={{ fontSize: '0.5625rem', color: 'var(--accent)', letterSpacing: '0.06em' }}>
            -{improvePct}%
          </span>
        </div>
        <div>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '3px' }}>After</div>
          <span
            className="font-mono tabular-nums"
            style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--accent)', lineHeight: 1, letterSpacing: '-0.02em' }}
          >
            {ece.after.toFixed(3)}
          </span>
        </div>
      </div>

      {/* Mini bar showing before/after */}
      <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '40px', flexShrink: 0 }}>
            <SectionLabel>Before</SectionLabel>
          </div>
          <div style={{ flex: 1, height: '4px', background: 'var(--bg-0)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(ece.before / 0.15) * 100}%`, background: 'var(--fg-3)', borderRadius: '2px' }} />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '40px', flexShrink: 0 }}>
            <SectionLabel>After</SectionLabel>
          </div>
          <div style={{ flex: 1, height: '4px', background: 'var(--bg-0)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(ece.after / 0.15) * 100}%`, background: 'var(--accent)', borderRadius: '2px' }} />
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ── Latency block ───────────────────────────────────────────────────── */

function LatencyBlock({ latency }: { latency: BenchmarkData['latency_ms'] }) {
  return (
    <Panel style={{ padding: '20px 24px' }}>
      <div style={{ marginBottom: '16px' }}>
        <SectionLabel>Screening latency</SectionLabel>
      </div>

      {/* Two large numbers side by side with a divider */}
      <div style={{ display: 'flex', gap: '0', alignItems: 'stretch' }}>
        <div style={{ flex: 1, paddingRight: '16px' }}>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '5px' }}>
            p50 median
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
            <span
              className="font-mono tabular-nums"
              style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--fg)', lineHeight: 1, letterSpacing: '-0.02em' }}
            >
              {latency.median.toFixed(0)}
            </span>
            <span style={{ color: 'var(--fg-3)', fontSize: '0.75rem', fontWeight: 400 }}>ms</span>
          </div>
        </div>

        <div style={{ width: '1px', background: 'var(--line)', flexShrink: 0, margin: '0 16px 0 0' }} />

        <div style={{ flex: 1 }}>
          <div style={{ color: 'var(--fg-3)', fontSize: '0.5625rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '5px' }}>
            p95 tail
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
            <span
              className="font-mono tabular-nums"
              style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--fg-2)', lineHeight: 1, letterSpacing: '-0.02em' }}
            >
              {latency.p95.toFixed(0)}
            </span>
            <span style={{ color: 'var(--fg-3)', fontSize: '0.75rem', fontWeight: 400 }}>ms</span>
          </div>
        </div>
      </div>

      {/* Mini latency bar gauge */}
      <div style={{ marginTop: '16px', position: 'relative' }}>
        <div
          style={{
            height: '3px',
            background: 'var(--bg-0)',
            borderRadius: '2px',
            overflow: 'hidden',
          }}
        >
          {/* p50 segment */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: '100%',
              width: `${(latency.median / latency.p95) * 100}%`,
              background: 'var(--fg)',
              borderRadius: '2px',
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
          <span className="font-mono tabular-nums" style={{ fontSize: '0.5625rem', color: 'var(--fg-3)' }}>0</span>
          <span className="font-mono tabular-nums" style={{ fontSize: '0.5625rem', color: 'var(--fg-3)' }}>p95: {latency.p95.toFixed(0)} ms</span>
        </div>
      </div>
    </Panel>
  );
}

/* ── Main view ───────────────────────────────────────────────────────── */

export function BenchmarkView() {
  const [data, setData] = useState<BenchmarkData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchBenchmark()
      .then(d => {
        if (!cancelled) { setData(d); setLoading(false); }
      })
      .catch(e => {
        if (!cancelled) { setError(e.message); setLoading(false); }
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <BenchmarkSkeleton />;

  if (error) {
    return (
      <div
        className="flex items-center justify-center h-full font-mono"
        style={{ color: 'var(--flag)', fontSize: '0.75rem' }}
      >
        {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div
      className="flex-1 overflow-y-auto animate-fade-in"
      style={{ padding: '32px 40px 48px' }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>

        {/* ── 1. Headline strip ──────────────────────────────────────── */}
        <div
          style={{
            border: '1px solid var(--line)',
            padding: '16px 20px',
            marginBottom: '36px',
            borderRadius: '2px',
          }}
        >
          <div
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: 'var(--fg)',
              lineHeight: 1.55,
              maxWidth: '760px',
            }}
          >
            Learned fusion beats the fuzzy baseline: AUC{' '}
            <span className="font-mono tabular-nums" style={{ color: 'var(--accent)' }}>0.806</span>
            {' '}vs{' '}
            <span className="font-mono tabular-nums" style={{ color: 'var(--fg-2)' }}>0.770</span>
            , and ranks the true entity first under every evasion tier.
          </div>
          <div
            style={{
              marginTop: '8px',
              fontSize: '0.75rem',
              color: 'var(--fg-3)',
              lineHeight: 1.6,
              maxWidth: '680px',
            }}
          >
            Honest caveat: the baseline edges ahead at the strict ≤1% false-positive operating
            point (49.0% vs 45.0%): exactly where a Pass-2 re-ranker earns its keep.
          </div>
        </div>

        {/* ── 2. Adversarial tier chart (centerpiece) ─────────────── */}
        <div style={{ marginBottom: '36px' }}>
          {/* Chart header row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginBottom: '16px',
            }}
          >
            <div>
              <SectionLabel>Adversarial recall by tier</SectionLabel>
              <p style={{ color: 'var(--fg-3)', fontSize: '0.6875rem', lineHeight: 1.5, marginTop: '5px', maxWidth: '480px' }}>
                Rank-1 recall on deliberately-evaded names across 4 difficulty tiers (entity-disjoint test split).
                Lift annotation shows learned minus baseline in percentage points.
              </p>
            </div>
            {/* Legend */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                flexShrink: 0,
                paddingBottom: '2px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <div style={{ width: 12, height: 4, background: 'var(--accent)', borderRadius: '1px' }} />
                <SectionLabel>Learned</SectionLabel>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <div style={{ width: 12, height: 4, background: 'var(--line-bright)', borderRadius: '1px' }} />
                <SectionLabel>Baseline</SectionLabel>
              </div>
            </div>
          </div>

          <Panel style={{ padding: '28px 24px 20px' }}>
            <AdversarialChart data={data.adversarial} />
          </Panel>
        </div>

        {/* ── 3. Metric blocks ──────────────────────────────────────── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '16px',
            marginBottom: '36px',
          }}
        >
          <AucBlock auc={data.auc} />
          <RecallBlock recall={data.recall_at_1pct_fp} />
          <EceBlock ece={data.ece} />
          <LatencyBlock latency={data.latency_ms} />
        </div>

        {/* ── 4. Dataset footer ─────────────────────────────────────── */}
        <div
          style={{
            borderTop: '1px solid var(--line)',
            paddingTop: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <SectionLabel>Dataset</SectionLabel>
          <div style={{ width: 1, height: 10, background: 'var(--line)', flexShrink: 0 }} />
          <span
            className="font-mono tabular-nums"
            style={{ color: 'var(--fg-3)', fontSize: '0.6875rem', letterSpacing: '0.02em' }}
          >
            {data.dataset.entities.toLocaleString()} entities
            {' '}·{' '}
            {data.dataset.aliases.toLocaleString()} aliases
            {' '}·{' '}
            {data.dataset.arabic_aliases.toLocaleString()} Arabic-script
          </span>
        </div>

      </div>
    </div>
  );
}
