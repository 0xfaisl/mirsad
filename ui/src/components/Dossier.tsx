/**
 * Dossier — the selected match detail panel (center pane).
 *
 * Hierarchy: gauge commands the top, cross-script name pair is the hero,
 * meta and aliases below, accept/dismiss at the bottom.
 * Accent used with confidence on gauge, source, actions.
 *
 * Uses shadcn/ui Badge (SourceBadge, band chips) and Button (accept/dismiss).
 */
import type { ScreenMatch, DecisionState } from '../types/screen';
import { ScoreGauge } from './ScoreGauge';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

interface DossierProps {
  match: ScreenMatch;
  decision: DecisionState;
  onAccept: () => void;
  onDismiss: () => void;
}

function AliasChip({ name, script }: { name: string; script: string }) {
  const isArabic = script === 'arabic' || /[؀-ۿ]/.test(name);
  return (
    <span
      className={isArabic ? 'font-arabic' : 'font-mono'}
      style={{
        display: 'inline-block',
        padding: '3px 8px',
        background: 'var(--bg-2)',
        border: '1px solid var(--line)',
        borderRadius: '2px',
        color: 'var(--fg-2)',
        fontSize: '0.75rem',
        direction: isArabic ? 'rtl' : 'ltr',
        whiteSpace: 'nowrap',
      }}
    >
      {name}
    </span>
  );
}

export function Dossier({ match, decision, onAccept, onDismiss }: DossierProps) {
  const arabicName = match.arabic_names[0] ?? null;
  const latinName  = match.latin_names[0]  ?? match.primary_name;

  const isAccepted  = decision === 'accepted';
  const isDismissed = decision === 'dismissed';

  // Map confidence band to badge variant
  const bandVariant = match.band === 'strong' ? 'strong' : match.band === 'possible' ? 'possible' : 'weak';

  return (
    <div
      className="flex flex-col h-full overflow-y-auto animate-slide-in"
      style={{ padding: '28px 28px 0 28px' }}
    >
      {/* ── Entity ID + source badge ────────────────────────────────── */}
      <div
        className="flex items-center justify-between mb-6"
        style={{ minHeight: '28px' }}
      >
        <span
          className="font-mono tabular-nums"
          style={{ color: 'var(--fg-3)', fontSize: '0.6875rem', letterSpacing: '0.05em' }}
        >
          {match.entity_id}
        </span>
        {/* shadcn Badge for source list */}
        <Badge variant={match.source_list === 'OFAC' ? 'ofac' : 'un'}>
          {match.source_list}
        </Badge>
      </div>

      {/* ── Score gauge — the focal moment ─────────────────────────── */}
      <div
        className="flex flex-col items-center mb-8 gap-3"
        style={{
          padding: '20px 0',
          borderTop: '1px solid var(--line)',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <ScoreGauge score={match.score} band={match.band} />
        {/* Confidence band chip */}
        <Badge variant={bandVariant}>
          {match.band === 'strong' ? 'Strong hit' : match.band === 'possible' ? 'Possible hit' : 'Weak signal'}
        </Badge>
      </div>

      {/* ── Cross-script name pairing — the hero ────────────────────── */}
      <div className="mb-8" style={{ paddingTop: '4px' }}>
        {arabicName ? (
          <>
            {/* Label row — only shown when we have both scripts */}
            <div
              className="flex items-center justify-between mb-3"
              style={{
                color: 'var(--fg-3)',
                fontSize: '0.625rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              <span>Arabic</span>
              <span>Latin</span>
            </div>

            {/* Name pair — large, commanding, with bridge symbol */}
            <div
              className="flex items-stretch justify-between gap-3"
              style={{
                minHeight: '4rem',
                padding: '16px',
                background: 'var(--bg-1)',
                border: '1px solid var(--line)',
                borderRadius: '2px',
              }}
            >
              {/* Arabic name (RTL, large) */}
              <div
                className="font-arabic flex-1 flex items-center justify-end"
                style={{
                  direction: 'rtl',
                  color: 'var(--fg)',
                  fontSize: '1.75rem',
                  fontWeight: 500,
                  lineHeight: 1.2,
                  textAlign: 'right',
                }}
              >
                {arabicName}
              </div>

              {/* Bridge divider */}
              <div
                className="flex flex-col items-center justify-center shrink-0 gap-1"
                style={{ width: '28px' }}
              >
                <div style={{ width: '1px', flex: 1, background: 'var(--line)' }} />
                <span
                  style={{
                    color: 'var(--accent)',
                    fontSize: '0.875rem',
                    lineHeight: 1,
                  }}
                >
                  &#x27F7;
                </span>
                <div style={{ width: '1px', flex: 1, background: 'var(--line)' }} />
              </div>

              {/* Latin name (LTR, mono, large) */}
              <div
                className="font-mono flex-1 flex items-center"
                style={{
                  color: 'var(--fg)',
                  fontSize: '1.25rem',
                  fontWeight: 500,
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                {latinName}
              </div>
            </div>
          </>
        ) : (
          /* Latin-only hero — no Arabic name on file */
          <div
            className="flex flex-col items-center justify-center"
            style={{
              minHeight: '4rem',
              padding: '24px 16px 20px',
              background: 'var(--bg-1)',
              border: '1px solid var(--line)',
              borderRadius: '2px',
              textAlign: 'center',
            }}
          >
            <div
              className="font-mono"
              style={{
                color: 'var(--fg)',
                fontSize: '1.75rem',
                fontWeight: 500,
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
              }}
            >
              {latinName}
            </div>
            <div
              style={{
                marginTop: '10px',
                color: 'var(--fg-3)',
                fontSize: '0.6875rem',
                letterSpacing: '0.02em',
                fontStyle: 'italic',
              }}
            >
              Latin transliteration only — no original-script name on file
            </div>
          </div>
        )}

        {/* Matched-as note if different */}
        {match.matched_name !== match.primary_name && (
          <div
            className="mt-2"
            style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}
          >
            matched as{' '}
            <span className="font-mono" style={{ color: 'var(--fg-2)' }}>
              {match.matched_name}
            </span>
          </div>
        )}
      </div>

      {/* ── Meta row: nationality + DOB ─────────────────────────────── */}
      {(match.nationality || match.dob) && (
        <div className="flex items-center gap-6 mb-6">
          {match.nationality && (
            <div className="flex items-center gap-2">
              <span
                style={{
                  color: 'var(--accent-dim)',
                  fontSize: '0.75rem',
                  lineHeight: 1,
                }}
              >
                &#x2316;
              </span>
              <span
                style={{
                  color: 'var(--fg-3)',
                  fontSize: '0.625rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginRight: '2px',
                }}
              >
                NAT
              </span>
              <span style={{ color: 'var(--fg-2)', fontSize: '0.875rem' }}>
                {match.nationality}
              </span>
            </div>
          )}
          {match.dob && (
            <div className="flex items-center gap-2">
              <span
                style={{
                  color: 'var(--fg-3)',
                  fontSize: '0.625rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                }}
              >
                DOB
              </span>
              <span
                className="font-mono tabular-nums"
                style={{ color: 'var(--fg-2)', fontSize: '0.875rem' }}
              >
                {match.dob}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Aliases strip ────────────────────────────────────────────── */}
      {match.aliases.length > 0 && (
        <div className="mb-6">
          <div
            style={{
              color: 'var(--fg-3)',
              fontSize: '0.625rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              marginBottom: '10px',
            }}
          >
            ALIASES
          </div>
          <div className="flex flex-wrap gap-1.5">
            {match.aliases.slice(0, 12).map((alias, i) => (
              <AliasChip key={i} name={alias.name} script={alias.script} />
            ))}
            {match.aliases.length > 12 && (
              <span
                style={{
                  color: 'var(--fg-3)',
                  fontSize: '0.6875rem',
                  padding: '3px 4px',
                  alignSelf: 'center',
                }}
              >
                +{match.aliases.length - 12} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Spacer ──────────────────────────────────────────────────── */}
      <div className="flex-1" />

      {/* ── Accept / Dismiss controls — shadcn/ui Button ───────────── */}
      <div
        className="flex gap-2 py-4 sticky bottom-0"
        style={{
          borderTop: '1px solid var(--line)',
          background: 'var(--bg-0)',
        }}
      >
        <Button
          onClick={onAccept}
          disabled={isAccepted}
          variant={isAccepted ? 'ghost' : 'default'}
          className="flex-1"
          style={isAccepted ? {
            background: 'oklch(0.70 0.09 150 / 0.12)',
            borderColor: 'var(--clear)',
            color: 'var(--clear)',
          } : {}}
        >
          <span aria-hidden>&#9675;</span>
          <span>{isAccepted ? 'Accepted' : 'Accept'}</span>
        </Button>

        <Button
          onClick={onDismiss}
          disabled={isDismissed}
          variant={isDismissed ? 'ghost' : 'dismiss'}
          className="flex-1"
          style={isDismissed ? {
            background: 'oklch(0.55 0.010 55 / 0.10)',
            borderColor: 'var(--fg-3)',
            color: 'var(--fg-3)',
          } : {}}
        >
          <span aria-hidden style={{ fontSize: '1rem', lineHeight: 1 }}>&#xd7;</span>
          <span>{isDismissed ? 'Dismissed' : 'Dismiss'}</span>
        </Button>
      </div>
    </div>
  );
}
