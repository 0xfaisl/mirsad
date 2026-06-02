/**
 * CandidateList — ranked result rows.
 * Each row: rank, score mini-bar, matched name, source chip.
 * Selected row uses accent-wash bg + corner tick. No side-stripe.
 * Keyboard: up/down arrows cycle selection.
 */
import { useEffect, useRef } from 'react';
import type { ScreenMatch, DecisionState } from '../types/screen';

interface CandidateListProps {
  matches: ScreenMatch[];
  selectedId: string | null;
  decisions: Record<string, DecisionState>;
  onSelect: (id: string) => void;
}

function scoreColor(score: number): string {
  if (score >= 0.85) return 'var(--accent-bright)';
  if (score >= 0.60) return 'var(--accent)';
  return 'var(--accent-dim)';
}

function ScoreMiniBar({ score }: { score: number }) {
  const pct   = Math.round(score * 100);
  const color = scoreColor(score);
  return (
    <div
      className="relative rounded-sm overflow-hidden"
      style={{ width: 32, height: 4, background: 'var(--bg-2)' }}
      title={`${pct}`}
    >
      <div
        style={{
          position: 'absolute',
          insetBlock: 0,
          left: 0,
          width: `${pct}%`,
          background: color,
          borderRadius: '2px',
        }}
      />
    </div>
  );
}

function SourceChip({ source }: { source: string }) {
  const isOFAC = source === 'OFAC';
  return (
    <span
      className="font-mono tabular-nums"
      style={{
        fontSize: '0.625rem',
        letterSpacing: '0.06em',
        padding: '1px 5px',
        border: `1px solid ${isOFAC ? 'oklch(0.56 0.17 25 / 0.6)' : 'var(--line-bright)'}`,
        color: isOFAC ? 'var(--flag)' : 'var(--fg-3)',
        borderRadius: '2px',
      }}
    >
      {source}
    </span>
  );
}

export function CandidateList({
  matches,
  selectedId,
  decisions,
  onSelect,
}: CandidateListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation: up/down
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (!matches.length) return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();

      const idx    = matches.findIndex(m => m.entity_id === selectedId);
      let   nextIdx = idx;
      if (e.key === 'ArrowDown') nextIdx = Math.min(idx + 1, matches.length - 1);
      if (e.key === 'ArrowUp')   nextIdx = Math.max(idx - 1, 0);
      if (nextIdx !== idx) onSelect(matches[nextIdx].entity_id);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [matches, selectedId, onSelect]);

  if (!matches.length) return null;

  return (
    <div
      ref={listRef}
      className="flex flex-col overflow-y-auto h-full"
      role="listbox"
      aria-label="Candidate matches"
    >
      {matches.map((match, i) => {
        const isSelected = match.entity_id === selectedId;
        const decision   = decisions[match.entity_id];
        const isDismissed = decision === 'dismissed';
        const isAccepted  = decision === 'accepted';

        return (
          <button
            key={match.entity_id}
            role="option"
            aria-selected={isSelected}
            onClick={() => onSelect(match.entity_id)}
            className="relative w-full text-left flex items-start gap-2 px-3 py-2.5 group"
            style={{
              background: isSelected ? 'var(--accent-wash)' : 'transparent',
              borderBottom: '1px solid var(--line)',
              transition: 'background 150ms ease-out',
              cursor: 'pointer',
              outline: 'none',
              opacity: isDismissed ? 0.45 : 1,
            }}
            onMouseEnter={e => {
              if (!isSelected)
                (e.currentTarget as HTMLElement).style.background = 'var(--bg-2)';
            }}
            onMouseLeave={e => {
              if (!isSelected)
                (e.currentTarget as HTMLElement).style.background = 'transparent';
            }}
          >
            {/* Corner tick on selected row */}
            {isSelected && (
              <>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 6,
                    height: 6,
                    borderTop: '1px solid var(--accent)',
                    borderLeft: '1px solid var(--accent)',
                    pointerEvents: 'none',
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: 6,
                    height: 6,
                    borderBottom: '1px solid var(--accent)',
                    borderLeft: '1px solid var(--accent)',
                    pointerEvents: 'none',
                  }}
                />
              </>
            )}

            {/* Rank */}
            <span
              className="font-mono tabular-nums shrink-0 mt-0.5"
              style={{
                color: isSelected ? 'var(--accent)' : 'var(--fg-3)',
                fontSize: '0.75rem',
                width: '16px',
                transition: 'color 150ms',
              }}
            >
              {i + 1}
            </span>

            {/* Body */}
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <ScoreMiniBar score={match.score} />
                <span
                  className="font-mono tabular-nums"
                  style={{
                    color: scoreColor(match.score),
                    fontSize: '0.75rem',
                  }}
                >
                  {(match.score * 100).toFixed(0)}
                </span>
                {isAccepted && (
                  <span style={{ color: 'var(--clear)', fontSize: '0.6875rem' }}>
                    accepted
                  </span>
                )}
                {isDismissed && (
                  <span style={{ color: 'var(--fg-3)', fontSize: '0.6875rem' }}>
                    dismissed
                  </span>
                )}
              </div>

              <span
                className="font-mono truncate block"
                style={{
                  color: isSelected ? 'var(--fg)' : 'var(--fg-2)',
                  fontSize: '0.875rem', /* 14px — candidate name */
                  fontWeight: isSelected ? 500 : 400,
                  transition: 'color 150ms',
                }}
              >
                {match.matched_name}
              </span>

              <div className="flex items-center gap-1.5">
                <SourceChip source={match.source_list} />
                {match.nationality && (
                  <span
                    style={{ color: 'var(--fg-3)', fontSize: '0.625rem' }}
                  >
                    {match.nationality}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
