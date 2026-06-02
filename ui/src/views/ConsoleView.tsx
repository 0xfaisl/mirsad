/**
 * ConsoleView — 3-pane intel console.
 * Left: CANDIDATES  |  Center: DOSSIER  |  Right: WHY IT MATCHED
 *
 * Resting state: panes are transparent, globe hero visible behind.
 * Populated state: panes gain opaque backgrounds, globe recedes.
 *
 * View Transitions: selecting a candidate triggers a morph via the
 * view-transition-name on the dossier content element.
 */
import { useState, useRef, useCallback } from 'react';
import { screenName } from '../api/screen';
import type { ScreenMatch, DecisionState, ScreenResponse } from '../types/screen';
import { CandidateList } from '../components/CandidateList';
import { Dossier } from '../components/Dossier';
import { ReasonBars } from '../components/ReasonBars';
import { EmptyState } from '../components/EmptyState';
import {
  CandidateSkeleton,
  DossierSkeleton,
  ReasonSkeleton,
} from '../components/SkeletonPane';

type ViewState = 'idle' | 'loading' | 'results' | 'no-results' | 'error';

interface ConsoleState {
  view: ViewState;
  query: string;
  response: ScreenResponse | null;
  selectedId: string | null;
  decisions: Record<string, DecisionState>;
  errorMsg: string | null;
}

interface ConsoleViewProps {
  onHasResults: (hasResults: boolean) => void;
}

// View Transitions helper
function startViewTransition(cb: () => void) {
  if (
    'startViewTransition' in document &&
    typeof (document as Document & { startViewTransition?: (cb: () => void) => void })
      .startViewTransition === 'function'
  ) {
    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(
      cb
    );
  } else {
    cb();
  }
}

function PanelHeader({
  label,
  badge,
  meta,
}: {
  label: string;
  badge?: string | number;
  meta?: string;
}) {
  return (
    <div
      className="flex items-center gap-2 px-3 shrink-0"
      style={{
        borderBottom: '1px solid var(--line)',
        minHeight: '36px',
        padding: '0 12px',
      }}
    >
      <span
        className="font-mono"
        style={{
          color: 'var(--fg-3)',
          fontSize: '0.6875rem', /* 11px → ~11px, section label bump */
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      {badge !== undefined && (
        <span
          className="font-mono tabular-nums"
          style={{
            color: 'var(--accent-dim)',
            fontSize: '0.6875rem',
            padding: '1px 5px',
            border: '1px solid var(--line)',
            borderRadius: '2px',
          }}
        >
          {badge}
        </span>
      )}
      {meta && (
        <span
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.625rem',
            marginLeft: 'auto',
            letterSpacing: '0.04em',
          }}
        >
          {meta}
        </span>
      )}
    </div>
  );
}

export function ConsoleView({ onHasResults }: ConsoleViewProps) {
  const [state, setState] = useState<ConsoleState>({
    view: 'idle',
    query: '',
    response: null,
    selectedId: null,
    decisions: {},
    errorMsg: null,
  });
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedMatch: ScreenMatch | null =
    state.response?.matches.find(m => m.entity_id === state.selectedId) ?? null;

  const handleSearch = useCallback(
    async (queryOverride?: string) => {
      const q = (queryOverride ?? inputValue).trim();
      if (!q) return;

      // If an override came in, sync the input box
      if (queryOverride !== undefined) {
        setInputValue(queryOverride);
      }

      setState(prev => ({
        ...prev,
        view: 'loading',
        query: q,
        response: null,
        selectedId: null,
        errorMsg: null,
      }));
      onHasResults(true); // globe recedes immediately on search start

      try {
        const response = await screenName(q, 10);
        const firstId = response.matches[0]?.entity_id ?? null;

        const hasHits = response.matches.length > 0;
        // Globe stays receded whether or not we got hits — search surface is active.
        // Only restores to hero on error (i.e. nothing happened).
        onHasResults(true);

        setState(prev => ({
          ...prev,
          view: hasHits ? 'results' : 'no-results',
          response,
          selectedId: firstId,
        }));
      } catch (err) {
        onHasResults(false); // restore globe hero on error (search didn't run)
        setState(prev => ({
          ...prev,
          view: 'error',
          errorMsg: err instanceof Error ? err.message : 'Screening failed',
        }));
      }
    },
    [inputValue, onHasResults]
  );

  /** Called by TRY chips — sets input value AND runs the screen. */
  const handlePick = useCallback(
    (query: string) => {
      setInputValue(query);
      // Focus the input so the analyst can see the populated box
      inputRef.current?.focus();
      handleSearch(query);
    },
    [handleSearch]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleSelect = useCallback((id: string) => {
    startViewTransition(() => {
      setState(prev => ({ ...prev, selectedId: id }));
    });
  }, []);

  const handleAccept = useCallback(() => {
    if (!state.selectedId) return;
    setState(prev => ({
      ...prev,
      decisions: { ...prev.decisions, [prev.selectedId!]: 'accepted' },
    }));
  }, [state.selectedId]);

  const handleDismiss = useCallback(() => {
    if (!state.selectedId) return;
    setState(prev => ({
      ...prev,
      decisions: { ...prev.decisions, [prev.selectedId!]: 'dismissed' },
    }));
  }, [state.selectedId]);

  const { view, response, decisions } = state;
  const matches = response?.matches ?? [];
  const isLoading = view === 'loading';
  // Truly at rest: no search has been run yet (or it errored out immediately)
  const isIdle = view === 'idle' || view === 'error';

  // Pane backgrounds:
  // - CANDIDATES (left) and WHY IT MATCHED (right): near-solid so text/chips always
  //   sit on a legible surface — never floating on the scan-cell texture.
  // - DOSSIER (center): transparent at rest so the ambient grid glow pools here
  //   as the focal atmosphere; solid once content is present.
  const paneBg1 = isIdle
    ? 'oklch(0.185 0.007 50 / 0.82)' // slightly transparent at rest so grid reads subtly behind
    : 'var(--bg-1)';
  const paneBg0 = isIdle ? 'transparent' : 'var(--bg-0)';

  return (
    <div
      className="flex flex-col"
      style={{
        flex: 1,
        height: '100%',
        overflow: 'hidden',
        minHeight: 0,
      }}
    >
      {/* ── Search bar ───────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-3 shrink-0"
        style={{
          padding: '0 16px',
          height: '44px',
          borderBottom: '1px solid var(--line)',
          background: 'var(--bg-1)',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Status */}
        <span
          className="font-mono hidden sm:block shrink-0"
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.625rem',
            letterSpacing: '0.04em',
          }}
        >
          8,192 entities · OFAC + UN
        </span>

        <div style={{ width: 1, height: 14, background: 'var(--line)', flexShrink: 0 }} />

        {/* Search input */}
        <div className="flex-1 relative flex items-center" style={{ maxWidth: '480px' }}>
          <input
            ref={inputRef}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Screen a name — Arabic or Latin"
            className="w-full font-mono"
            spellCheck={false}
            autoComplete="off"
            aria-label="Screen a name"
            style={{
              background: 'var(--bg-0)',
              border: '1px solid var(--line)',
              color: 'var(--fg)',
              fontSize: '0.875rem',
              padding: '5px 32px 5px 10px',
              borderRadius: '2px',
              outline: 'none',
              transition: 'border-color 150ms ease-out',
            }}
            onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
            onBlur={e => (e.target.style.borderColor = 'var(--line)')}
          />
          <span
            className="font-mono pointer-events-none absolute right-2"
            style={{
              color: 'var(--fg-3)',
              fontSize: '0.5625rem',
              letterSpacing: '0.04em',
            }}
          >
            &#x23CE;
          </span>
        </div>

        {/* Latency badge */}
        {response && (
          <span
            className="font-mono tabular-nums hidden md:block"
            style={{
              color: 'var(--fg-3)',
              fontSize: '0.625rem',
            }}
          >
            {response.latency_ms.toFixed(0)} ms
          </span>
        )}

        {/* Error badge */}
        {view === 'error' && (
          <span
            className="font-mono"
            style={{ color: 'var(--flag)', fontSize: '0.6875rem' }}
          >
            Error: check API
          </span>
        )}
      </div>

      {/* ── 3-pane body ──────────────────────────────────────────────── */}
      <div
        className="flex flex-1 overflow-hidden"
        style={{ minHeight: 0, position: 'relative', zIndex: 1 }}
      >
        {/* ── Left pane: CANDIDATES ──────────────────────────────────── */}
        <aside
          className="panel flex flex-col shrink-0"
          style={{
            width: '272px',
            borderRight: '1px solid var(--line)',
            background: paneBg1,
            overflow: 'hidden',
            transition: 'background 500ms ease-out',
          }}
        >
          <PanelHeader
            label="CANDIDATES"
            badge={isLoading ? undefined : matches.length || undefined}
          />
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <CandidateSkeleton />
            ) : view === 'idle' || view === 'error' ? (
              <EmptyState type="idle" onPick={handlePick} />
            ) : view === 'no-results' ? (
              <EmptyState type="no-results" query={state.query} onPick={handlePick} />
            ) : (
              <CandidateList
                matches={matches}
                selectedId={state.selectedId}
                decisions={decisions}
                onSelect={handleSelect}
              />
            )}
          </div>
        </aside>

        {/* ── Center pane: DOSSIER ────────────────────────────────────── */}
        <main
          className="panel flex flex-col"
          style={{
            flex: 1,
            minWidth: '440px',
            borderRight: '1px solid var(--line)',
            background: paneBg0,
            overflow: 'hidden',
            transition: 'background 500ms ease-out',
          }}
        >
          <PanelHeader
            label="DOSSIER"
            meta={selectedMatch ? selectedMatch.entity_id : undefined}
          />
          {/* View transition container — content capped + centered so a wide
              dossier pane stays composed instead of sprawling */}
          <div
            className="flex-1 overflow-hidden"
            style={{ viewTransitionName: 'dossier-panel', width: '100%', maxWidth: '560px', margin: '0 auto' }}
          >
            {isLoading ? (
              <DossierSkeleton />
            ) : selectedMatch ? (
              <Dossier
                key={selectedMatch.entity_id}
                match={selectedMatch}
                decision={decisions[selectedMatch.entity_id] ?? null}
                onAccept={handleAccept}
                onDismiss={handleDismiss}
              />
            ) : (
              <div
                className="flex items-center justify-center h-full"
                style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}
              >
                {view === 'idle' ? null : null}
              </div>
            )}
          </div>
        </main>

        {/* ── Right pane: WHY IT MATCHED ───────────────────────────────── */}
        <aside
          className="panel flex flex-col"
          style={{
            flex: '0 0 460px',
            background: paneBg1,
            overflow: 'hidden',
            transition: 'background 500ms ease-out',
          }}
        >
          <PanelHeader label="WHY IT MATCHED" />
          <div className="flex-1 overflow-y-auto" style={{ padding: '20px 20px' }}>
            {isLoading ? (
              <ReasonSkeleton />
            ) : selectedMatch ? (
              <ReasonBars
                key={selectedMatch.entity_id}
                signals={selectedMatch.signals}
                reason={selectedMatch.reason}
                band={selectedMatch.band}
              />
            ) : (
              <div
                style={{
                  color: 'var(--fg-3)',
                  fontSize: '0.8125rem',
                  lineHeight: 1.6,
                  paddingTop: '8px',
                }}
              >
                {!isIdle && 'Signal contributions and match reasoning appear here when a candidate is selected.'}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
