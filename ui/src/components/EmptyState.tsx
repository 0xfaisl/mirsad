/**
 * EmptyState — resting-state hero and "no results" state.
 *
 * Resting (idle): brand moment + TRY chips (shadcn Button, ghost variant).
 * No-results: clean feedback with query echo.
 *
 * onPick(query) — called when a TRY chip is clicked.
 * The ScanGrid is the visual hero behind this; this component provides
 * the legible overlay content.
 */
import { Button } from './ui/button';

interface EmptyStateProps {
  type: 'idle' | 'no-results';
  query?: string;
  onPick?: (query: string) => void;
}

const EXAMPLE_QUERIES = [
  { label: 'Abdullah Al-Hassan', script: 'latin' },
  { label: 'خالد الراشد', script: 'arabic' },
  { label: 'Yusuf Ibrahim', script: 'latin' },
] as const;

export function EmptyState({ type, query, onPick }: EmptyStateProps) {
  if (type === 'no-results') {
    return (
      <div
        className="flex flex-col items-center justify-center h-full gap-3"
        style={{ padding: '40px 24px', textAlign: 'center' }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            border: '1px solid var(--line)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--fg-3)',
            fontSize: '1rem',
          }}
        >
          0
        </div>
        <div>
          <div
            style={{ color: 'var(--fg-2)', fontSize: '0.875rem', marginBottom: '4px' }}
          >
            No matches for
          </div>
          <div
            className="font-mono"
            style={{ color: 'var(--accent-dim)', fontSize: '0.9375rem' }}
          >
            &ldquo;{query}&rdquo;
          </div>
        </div>
        <p
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.8125rem',
            maxWidth: '220px',
            lineHeight: 1.6,
          }}
        >
          No entities cleared the match threshold. Try a variant spelling or the
          primary script.
        </p>
      </div>
    );
  }

  // Resting / idle hero
  return (
    <div
      className="flex flex-col items-start justify-center h-full"
      style={{ padding: '24px 20px' }}
    >
      {/* Eyebrow */}
      <div
        className="font-mono"
        style={{
          color: 'var(--fg-3)',
          fontSize: '0.5625rem',
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          marginBottom: '12px',
          opacity: 0.7,
        }}
      >
        MIRSAD · Watchtower / Screening
      </div>

      {/* Primary instruction */}
      <div
        style={{
          color: 'var(--fg-2)',
          fontSize: '1.25rem', /* 20px — commanding idle-state hero */
          fontWeight: 500,
          marginBottom: '6px',
          lineHeight: 1.3,
          letterSpacing: '-0.01em',
        }}
      >
        Screen a name to begin.
      </div>
      <p
        style={{
          color: 'var(--fg-3)',
          fontSize: '0.8125rem',
          lineHeight: 1.6,
          marginBottom: '20px',
          maxWidth: '220px',
        }}
      >
        Arabic or Latin script. Results ranked by calibrated confidence.
      </p>

      {/* TRY chips — shadcn Button (ghost variant, styled inline) */}
      <div className="flex flex-col gap-1.5">
        <div
          className="font-mono"
          style={{
            color: 'var(--fg-3)',
            fontSize: '0.5625rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            marginBottom: '4px',
            opacity: 0.8,
          }}
        >
          Try
        </div>
        {EXAMPLE_QUERIES.map(q => (
          <TryChip
            key={q.label}
            label={q.label}
            script={q.script}
            onClick={() => onPick?.(q.label)}
          />
        ))}
      </div>
    </div>
  );
}

// ── TRY chip — using shadcn Button (ghost) with custom typography ─────────

interface TryChipProps {
  label: string;
  script: 'latin' | 'arabic';
  onClick: () => void;
}

function TryChip({ label, script, onClick }: TryChipProps) {
  const isArabic = script === 'arabic';
  return (
    <Button
      onClick={onClick}
      variant="ghost"
      size="sm"
      className={isArabic ? 'font-arabic' : 'font-mono'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        color: 'var(--fg-2)',
        fontSize: '0.75rem',
        padding: '5px 10px',
        background: 'oklch(0.185 0.007 50 / 0.70)',
        border: '1px solid var(--line)',
        borderRadius: '2px',
        direction: isArabic ? 'rtl' : 'ltr',
        textAlign: isArabic ? 'right' : 'left',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        width: '100%',
        maxWidth: '200px',
        justifyContent: 'flex-start',
        textTransform: 'none',
        letterSpacing: '0',
      }}
    >
      <span
        className="font-mono"
        style={{
          color: 'var(--fg-3)',
          fontSize: '0.5rem',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          flexShrink: 0,
          lineHeight: 1,
          direction: 'ltr',
        }}
      >
        TRY
      </span>
      {label}
    </Button>
  );
}
