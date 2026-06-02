# DESIGN.md — MIRSAD Watchtower Console

Design system for the screening console. Aesthetic: **Palantir-grade operational restraint** — near-black, one warm accent, hairlines, mono data, calm density. See [[PRODUCT.md]] for users/tone.

## Theme — the scene
A compliance analyst screening names at 2am in a dim operations room on a wide monitor, deciding fast whether a hit is real. → **Dark, low-glare, high-focus.** Light theme would be wrong here; the room is dim and the data must sit quietly without glare.

## Color (OKLCH — never `#000`/`#fff`; neutrals tinted warm toward the accent hue)

**Surfaces (warm near-black scale):**
- `--bg-0` canvas `oklch(0.15 0.006 50)`
- `--bg-1` panel `oklch(0.185 0.007 50)`
- `--bg-2` raised / row-hover `oklch(0.225 0.008 50)`
- `--line` hairline border `oklch(0.32 0.010 50)`
- `--line-bright` active border `oklch(0.42 0.014 48)`

**Text (warm off-white):**
- `--fg` primary `oklch(0.93 0.008 60)`
- `--fg-2` secondary `oklch(0.70 0.010 55)`
- `--fg-3` muted/labels `oklch(0.55 0.010 55)`

**Accent — Claude clay-orange (the single accent, ≤10% of surface; intensity carries confidence):**
- `--accent` `oklch(0.69 0.13 42)`  (~`#D97757`)
- `--accent-bright` hover/active/high-confidence `oklch(0.745 0.14 45)`
- `--accent-dim` low-confidence/secondary `oklch(0.58 0.09 42)`
- `--accent-wash` selected-row tint `oklch(0.69 0.13 42 / 0.10)`

**Flag — deep red, RARE, only for explicit high-risk/alert states:**
- `--flag` `oklch(0.56 0.17 25)`

**Restrained green for "cleared/dismissed" affirmations (sparing):** `oklch(0.70 0.09 150)`.

Confidence → intensity: score ≥0.85 uses `--accent-bright`; 0.6–0.85 `--accent`; <0.6 `--accent-dim`. The numeric score is always shown honestly next to the visual.

## Typography (each family one clear role)
- **UI sans** (labels, prose, buttons): **Inter** (`-apple-system` fallback).
- **Data mono** (Latin names-as-data, scores, IDs, reason values): **JetBrains Mono**.
- **Arabic** (the cross-script name): **IBM Plex Sans Arabic** (RTL, technical, pairs with Inter).
- Fixed rem scale, ratio ~1.2: `11 · 12 · 13(body) · 14 · 16 · 20 · 28(score)`. Weight + scale carry hierarchy; avoid flat scales. Tabular-nums on all numbers.

## Layout — 3-pane intel console
```
┌ MIRSAD ·· status: 8,192 entities · OFAC+UN ·· [⌖ search name (AR/EN) ⏎] ·· Console | Benchmark ┐
├───────────────┬──────────────────────────────────┬───────────────────────────────┤
│ CANDIDATES ·n │  ▣ DOSSIER                        │  WHY IT MATCHED                │
│ ranked rows:  │  AR name  ⟷  EN name              │  signal bars (SHAP), signed:   │
│  rank score   │  ◍ score gauge   band   source    │   core-token  ███████  +3.4    │
│  name  src    │  nationality locator (tiny map)   │   phonetic    ████     +1.3    │
│  ...          │  aliases (chips)                  │   edit-dist   ██       +0.7    │
│               │  [ accept ◯ ]   [ dismiss ✕ ]     │  rules fired · confidence band │
└───────────────┴──────────────────────────────────┴───────────────────────────────┘
   faint wireframe globe behind the whole console, very low opacity (ambient watch mood)
```
- Full-viewport shell; panes scroll internally, page does not.
- **Hairline rules** between panes; **corner ticks** (small L-marks) on each panel via pseudo-elements (inspo1).
- **Ambient globe:** a faint SVG/canvas wireframe globe + lat/long grid, opacity ~0.06, behind content, slow drift; never competes with data. `prefers-reduced-motion` → static.
- **Nationality locator:** tiny dotted-map dot for the entity's nationality (present on ~75% of entities); omit cleanly when absent.
- **Benchmark view** (second tab/route): the recall-vs-FP curve + adversarial-tier lift + headline metrics (recall@1%FP, ECE, latency) — reuse the real eval numbers.

## Components (each: default · hover · focus · active · disabled · loading · empty)
search · candidate-row · score-gauge (radial) · reason-bar · name-pairing · source-chip (OFAC/UN) · confidence-band · nationality-locator · accept/dismiss · skeleton (loading) · empty-state (teaches: "Screen a name to begin") · benchmark-chart.

## Motion
- 150–250ms, **ease-out-expo / quint**; no bounce/elastic.
- **View Transitions**: candidate row → dossier morph.
- Reason bars **resolve** (width grows from 0) on dossier open, staggered ~40ms.
- Faint scan-pulse on the globe; honor `prefers-reduced-motion` (static, still beautiful).
- Never animate layout properties.

## Bans (reaffirmed)
No glassmorphism-as-default, no gradient text, no side-stripe accent borders (use full hairlines / corner ticks / leading marks), no hero-metric template, no identical card grids, no modal-as-first-thought, no em dashes in copy.

## Stack
React + Vite + TypeScript + Tailwind (CSS variables above as tokens) + a small motion lib; talks to FastAPI `POST /screen`. Lives in `mirsad/ui/`; API in `mirsad/api/`.
