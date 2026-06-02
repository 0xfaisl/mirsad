import { useState, useCallback } from 'react';
import { ScanGrid } from './components/ScanGrid';
import { ConsoleView } from './views/ConsoleView';
import { BenchmarkView } from './views/BenchmarkView';
import { Tabs, TabsList, TabsTrigger } from './components/ui/tabs';
import { TooltipProvider } from './components/ui/tooltip';

type Tab = 'console' | 'benchmark';

// View Transitions API helper — wraps a state update in a transition if supported.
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

function App() {
  const [tab, setTab] = useState<Tab>('console');
  // Grid state: hero (false) vs ambient backdrop (true)
  const [hasResults, setHasResults] = useState(false);

  const switchTab = useCallback(
    (next: Tab) => {
      if (next === tab) return;
      startViewTransition(() => setTab(next));
    },
    [tab]
  );

  const handleHasResults = useCallback((results: boolean) => {
    setHasResults(results);
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <div
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* ScanGrid sits behind everything (z-0). hasResults controls its opacity/scale. */}
        <ScanGrid hasResults={hasResults} />

        {/* ── Top bar ── */}
        <header
          style={{
            height: '48px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            padding: '0 16px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--bg-1)',
            position: 'relative',
            zIndex: 10,
            flexShrink: 0,
          }}
        >
          {/* Wordmark */}
          <div
            style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexShrink: 0 }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.9375rem',
                fontWeight: 600,
                letterSpacing: '0.18em',
                color: 'var(--fg)',
              }}
            >
              MIRSAD
            </span>
            <span
              style={{
                fontFamily: "'IBM Plex Sans Arabic', sans-serif",
                direction: 'rtl',
                color: 'var(--fg-3)',
                fontSize: '0.75rem',
              }}
            >
              مرصاد
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--line)', flexShrink: 0 }} />

          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              color: 'var(--fg-3)',
              fontSize: '0.625rem',
              letterSpacing: '0.04em',
            }}
          >
            Watchtower Console
          </span>

          {/* Grid state indicator — subtle, resting only */}
          {!hasResults && (
            <span
              className="font-mono hidden md:block animate-scanning-breath"
              style={{
                color: 'var(--accent-dim)',
                fontSize: '0.5rem',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                opacity: 0.6,
              }}
            >
              · scanning
            </span>
          )}

          {/* Tabs — right side (shadcn/ui Tabs, MIRSAD-themed) */}
          <div style={{ marginLeft: 'auto', flexShrink: 0 }}>
            <Tabs value={tab} onValueChange={v => switchTab(v as Tab)}>
              <TabsList>
                <TabsTrigger value="console">Console</TabsTrigger>
                <TabsTrigger value="benchmark">Benchmark</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </header>

        {/* ── Tab content ──
             Plain conditional render (NOT Radix Tabs.Content). Radix Tabs.Content
             did not reliably grow as a flex child, collapsing the panes to content
             height. The header Tabs still drives `tab`; this div fills the height. */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            zIndex: 1,
            viewTransitionName: 'main-content',
          }}
        >
          {tab === 'console' ? (
            <ConsoleView onHasResults={handleHasResults} />
          ) : (
            <BenchmarkView />
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

export default App;
