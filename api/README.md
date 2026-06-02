# api

**Status:** Phase 0 — no code yet.

## Responsibility
The FastAPI **screening service** — a thin HTTP layer over `match/`. Exposes a screen-a-name endpoint that returns ranked matches, each with a calibrated score and a human-readable rationale. Holds *no* matching logic itself.

## Planned contents
- `main.py` — FastAPI app + startup (load entity store, block index, model).
- `routes.py` — `POST /screen` (name + optional DOB/nationality → ranked matches + rationales); `GET /health`.
- `schemas.py` — request/response models (Pydantic).

## Depends on
- `match/` (all logic), `normalize/` (query normalization).
- External: `fastapi`, `uvicorn`. Consumed by: `ui/`. Stack note: [The FastAPI + Streamlit stack](../../The%20Dome/Shared-Foundations/The-FastAPI-Streamlit-Stack.md). **Never** exposes `adversarial/`.
