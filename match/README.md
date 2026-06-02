# match

**Status:** Phase 0 — no code yet.

## Responsibility
The matching engine — Layer A's blocking and all of Layer B/C scoring. Generates candidates (so a query isn't compared against the whole list), scores each candidate with the hybrid blend (rules + phonetic + edit-distance + learned), and assembles the human-readable explanation.

## Planned contents
- `blocking.py` — phonetic-key + character n-gram blocking, multi-pass, unioned candidate sets.
- `phonetic.py` — Arabic-adapted phonetic encoders (`abydos`/`jellyfish`).
- `editdist.py` — `rapidfuzz` Levenshtein/Damerau/Jaro-Winkler/token-set ratios.
- `learned.py` — the Siamese encoder (`sentence-transformers`) + training/augmentation.
- `hybrid.py` — feature assembly, calibrated combiner, threshold/operating point.
- `explain.py` — reason tokens + SHAP on the learned component, fused into one rationale.

## Depends on
- `normalize/` (all scoring runs on normalized forms).
- External: `rapidfuzz`, `jellyfish`, `abydos`, `recordlinkage`/`splink`, `sentence-transformers`, `shap`.
- Feeds: `api/`, `eval/`. Concepts: [Hybrid Scoring](../../The%20Dome/MIRSAD/Concepts/Hybrid-Scoring.md) · [Blocking](../../The%20Dome/MIRSAD/Concepts/Blocking-and-Candidate-Generation.md) · [Explainability](../../The%20Dome/MIRSAD/Concepts/Explainability-Rules-and-SHAP.md).
