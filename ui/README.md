# MIRSAD Watchtower Console

React + Vite + TypeScript + Tailwind front-end for the MIRSAD sanctions name-screening engine.

## Running locally

You need two terminals.

**Terminal A -- API server** (run from `mirsad/` root):
```
PYTHONPATH=. .venv/bin/python scripts/serve_api.py
```
The FastAPI server starts at `http://127.0.0.1:8000`.

**Terminal B -- UI dev server** (run from `mirsad/ui/`):
```
npm run dev
```
Opens at `http://localhost:5173`.

## Building for production

```
cd ui/
npm run build
```
Output goes to `ui/dist/`. Served as static files.

## Stack

- React 19 + Vite 8
- TypeScript (strict)
- Tailwind CSS v3
- Fonts: Inter (UI), JetBrains Mono (data), IBM Plex Sans Arabic (Arabic names)
- Design tokens: OKLCH custom properties defined in `src/index.css`

## Architecture

```
src/
  api/          API client (POST /screen)
  components/   AmbientGlobe, CandidateList, Dossier, ReasonBars,
                ScoreGauge, SkeletonPane, EmptyState
  types/        ScreenResponse and related types
  views/        ConsoleView (the full 3-pane layout)
  App.tsx       Root component
  index.css     Design tokens + global styles
```
