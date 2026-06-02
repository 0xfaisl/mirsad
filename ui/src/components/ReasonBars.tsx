/**
 * ReasonBars — SHAP-style signal contributions. The explainability surface.
 *
 * Each signal: labeled, bar width proportional to |value|,
 * positive = accent orange, negative = cool steel blue going left.
 * Bars resolve staggered on mount (250ms ease-out-expo).
 * Reduced-motion: bars appear instantly.
 *
 * shadcn/ui Tooltip on each signal label — explains the feature in plain language.
 * (Fixes the unlabeled-signals critique.)
 */
import { useEffect, useRef, useState } from 'react';
import type { Signal } from '../types/screen';
import { Tooltip, TooltipTrigger, TooltipContent } from './ui/tooltip';

interface ReasonBarsProps {
  signals: Signal[];
  reason: string;
  band: string;
}

const STAGGER_MS  = 45;
const DURATION_MS = 280;

/** Plain-language explanations for each signal label. */
const SIGNAL_EXPLANATIONS: Record<string, string> = {
  'core-token overlap': 'Shared core name tokens after stripping particles like Al, Bin, Abu.',
  'edit distance':      'How few character edits turn one name into the other (Levenshtein).',
  'token-set':          'Overlap of the unique word sets, ignoring order and duplicates.',
  'token-sorted':       'Similarity after alphabetically sorting the words.',
  'first-name':         'Whether the first given-name token matches.',
  'phonetic':           'Whether the names sound alike (phonetic encoding). Latin only.',
  'length':             'How similar the two names are in overall length.',
  'Jaro-Winkler':       'Character-level similarity, weighted toward a matching prefix.',
  // legacy / internal signal keys kept for compatibility
  'core-token':        'Shared core name tokens after stripping particles like Al, Bin, Abu.',
  'edit-dist':         'How few character edits turn one name into the other (Levenshtein).',
  'token-freq':        'Token frequency — how rare the matched tokens are in the full entity index.',
  'embedding':         'Semantic embedding — multilingual sentence-transformer similarity in the shared latent space.',
  'alias-match':       'Alias match — whether any registered alias matched rather than the primary name.',
  'script-bridge':     'Script bridge — confidence that the Arabic↔Latin transliteration was unambiguous.',
  'name-order':        'Name order — whether reversing given/family order produced a better match.',
  'particle-strip':    'Particle strip — Al/Bin/Abu/Um particle removal improved matching.',
  'dob-match':         'Date-of-birth overlap — partial or full date-of-birth agreement.',
  'nationality-match': 'Nationality match — entity nationality matches context nationality signal.',
};

const FALLBACK_EXPLANATION = 'Contribution of this signal to the match score.';

function getExplanation(label: string): string {
  // Try exact match first, then case-insensitive exact, then prefix match
  if (SIGNAL_EXPLANATIONS[label]) return SIGNAL_EXPLANATIONS[label];
  const lower = label.toLowerCase();
  const key = Object.keys(SIGNAL_EXPLANATIONS).find(k => k.toLowerCase() === lower)
    ?? Object.keys(SIGNAL_EXPLANATIONS).find(k => lower.startsWith(k.toLowerCase()));
  return key ? SIGNAL_EXPLANATIONS[key] : FALLBACK_EXPLANATION;
}

export function ReasonBars({ signals, reason }: ReasonBarsProps) {
  const [resolved, setResolved] = useState<boolean[]>([]);
  const timerIds = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setResolved(new Array(signals.length).fill(true));
      return;
    }

    setResolved(new Array(signals.length).fill(false));
    timerIds.current.forEach(clearTimeout);
    timerIds.current = [];

    signals.forEach((_, i) => {
      const id = setTimeout(() => {
        setResolved(prev => {
          const next = [...prev];
          next[i] = true;
          return next;
        });
      }, i * STAGGER_MS + 80);
      timerIds.current.push(id);
    });

    return () => timerIds.current.forEach(clearTimeout);
  }, [signals]);

  if (!signals.length) return null;

  const maxAbs = Math.max(...signals.map(s => Math.abs(s.value)), 0.01);

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div
        className="mb-4 pb-3"
        style={{ borderBottom: '1px solid var(--line)' }}
      >
        <div
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.625rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginBottom: '4px',
          }}
        >
          Signal analysis
        </div>
        <p style={{ color: 'var(--fg-2)', fontSize: '0.8125rem', lineHeight: 1.5 }}>
          Why this matched, signal by signal — hover any label for details
        </p>
      </div>

      {/* Signal bars */}
      <div className="flex flex-col" style={{ gap: '14px' }}>
        {signals.map((sig, i) => {
          const pct     = (Math.abs(sig.value) / maxAbs) * 100;
          const isPos   = sig.value >= 0;
          const isReady = resolved[i] ?? false;

          const barColor    = isPos ? 'var(--accent)' : 'var(--neg)';
          const valueColor  = isPos ? 'var(--accent)' : 'var(--neg)';
          const explanation = getExplanation(sig.label);

          return (
            <div key={sig.label}>
              {/* Label + value row */}
              <div className="flex items-center justify-between mb-2">
                {/* Tooltip on every label — explanation is always defined */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className="font-mono"
                      style={{
                        color: 'var(--fg-2)',
                        fontSize: '0.9rem',
                        letterSpacing: '0.01em',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: '60%',
                        cursor: 'help',
                        textDecorationLine: 'underline',
                        textDecorationStyle: 'dotted',
                        textDecorationColor: 'var(--line-bright)',
                        textUnderlineOffset: '3px',
                      }}
                    >
                      {sig.label}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {explanation}
                  </TooltipContent>
                </Tooltip>
                <span
                  className="font-mono tabular-nums"
                  style={{
                    color: valueColor,
                    fontSize: '0.9rem',
                    fontWeight: 500,
                  }}
                >
                  {isPos ? '+' : ''}{sig.value.toFixed(2)}
                </span>
              </div>

              {/* Bar track */}
              <div
                style={{
                  position: 'relative',
                  height: '10px',
                  background: 'var(--bg-2)',
                  borderRadius: '2px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    insetBlock: 0,
                    left: 0,
                    width: isReady ? `${pct}%` : '0%',
                    background: barColor,
                    borderRadius: '2px',
                    transition: isReady
                      ? `width ${DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                      : 'none',
                    opacity: isPos ? 0.9 : 0.75,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div
        className="flex items-center gap-4 mt-5 pt-4"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <div className="flex items-center gap-1.5">
          <div
            style={{
              width: 12,
              height: 4,
              background: 'var(--accent)',
              borderRadius: '2px',
              opacity: 0.9,
            }}
          />
          <span
            style={{
              color: 'var(--fg-3)',
              fontSize: '0.625rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Supports match
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            style={{
              width: 12,
              height: 4,
              background: 'var(--neg)',
              borderRadius: '2px',
              opacity: 0.75,
            }}
          />
          <span
            style={{
              color: 'var(--fg-3)',
              fontSize: '0.625rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Against match
          </span>
        </div>
      </div>

      {/* Reason narrative */}
      <div
        className="mt-4 pt-4"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <div
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.625rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginBottom: '6px',
          }}
        >
          Narrative
        </div>
        <p
          style={{
            color: 'var(--fg-2)',
            fontSize: '0.875rem',
            lineHeight: 1.6,
          }}
        >
          {reason}
        </p>
      </div>
    </div>
  );
}
