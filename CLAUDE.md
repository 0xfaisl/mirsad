# CLAUDE.md — MIRSAD

> Project-scoped agent instructions for **MIRSAD** (مرصاد, "The Watchtower"). This file is authoritative inside `mirsad/`. It **inherits the workspace root** `../CLAUDE.md` (shared standards: open data only, Python 3.11 / FastAPI / Streamlit, evaluation honesty over accuracy, Arabic-first, no cross-contamination). Where this file is silent, the root applies.

## Mission

MIRSAD is an adversarial, explainable **sanctions-and-PEP name-screening engine** that matches names across Arabic and Latin scripts, survives names that have been *deliberately* misspelled or disguised to evade screening, and returns a human-readable reason for every match that a compliance analyst — and a regulator — can act on. It exists because Mozn's FOCAL platform positions phonetic Arabic/Latin name matching as its differentiator and the industry runs at >90% false positives; MIRSAD builds that core and stress-tests it with an adversarial-evasion benchmark almost nobody publishes.

## Non-negotiables (these define the project — do not violate)

1. **The adversarial generator is internal-only.** It is dual-use (a sanctions-evasion cookbook). Publish metrics, methodology, and a few low-risk examples; **never ship the runnable generator** via `api/` or `ui/`, and say so in the README. (See `../The Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md`.)
2. **Cross-script, Arabic-aware.** Normalize Arabic deliberately (diacritics, alef/hamza/taa-marbuta, Al/Bin/Abu particles); bridge Arabic↔Latin; don't assume English phonetics. Soundex/Metaphone are English-biased — adapt or replace.
3. **Report recall@fixed-FP, never accuracy.** Headline = recall ≥ 0.95 at ≤ 1% false-positive rate, as the full curve. Accuracy is meaningless under this class imbalance.
4. **Split by entity, not by name.** No entity's aliases may straddle train/test. Augment within the split, never across it.
5. **Every match returns a human-readable reason.** Which rule fired + phonetic bridge + SHAP on the learned component, fused with a calibrated confidence band.
6. **The learned model must beat the deterministic baseline — or we report that it didn't.** Keep a permanent rules+phonetics baseline; the learned layer ships only if it wins on the held-out, entity-disjoint split. An honest null is a valid, publishable result.

## Stack

- **Python 3.11.** Screening API in **FastAPI**; analyst review UI in **Streamlit** (React only as a deliberate résumé upgrade).
- **Key libraries:** `lxml` (sanctions XML), `rapidfuzz` (edit distance + the naive baseline), `jellyfish` / `abydos` (phonetics), `recordlinkage` / `splink` (blocking), `sentence-transformers` (Siamese encoder, contrastive/triplet loss, multilingual base), `shap` (explain the learned component).
- Keep model/logic code **out** of the `api/` and `ui/` layers — those stay thin.

## Repo map

```
data/         download scripts + cached XML (raw data gitignored)
ingest/       XML parsing -> normalized entity records
normalize/    Arabic/Latin normalization, particle handling
match/        phonetic, edit-distance, blocking, learned scorer, hybrid + explanation
adversarial/  red-team variant generator (INTERNAL-ONLY — eval harness, never served)
eval/         recall@FP, adversarial lift per tier, latency, blocker recall
api/          FastAPI screening service (thin)
ui/           Streamlit analyst dashboard (thin)
docs/         ARCHITECTURE.md + formal incident reports
```

## Phase

**Phase 0** as of 2026-06-01: architecture, planning, and documentation only. Folder skeletons exist; **no application code yet.** Do not scaffold code until MIRSAD's spec → plan → build cycle is approved.

## Knowledge & decisions live in the vault

The deep "why," the concepts explained from first principles, the ADRs, and the engineering journal live in **`../The Dome/MIRSAD/MIRSAD-MOC.md`** — open that hub first for context and prior decisions before changing design. Repo docs here (`README.md`, `docs/ARCHITECTURE.md`, per-module READMEs) keep the code navigable on its own; the understanding lives in The Dome.
