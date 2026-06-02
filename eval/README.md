# eval

**Status:** Phase 0 — no code yet.

## Responsibility
The honesty engine — produces every headline number. Builds the entity-disjoint splits, sweeps the score threshold to draw the recall-vs-FP curve, computes adversarial lift per tier, blocker recall, and latency. If a number appears in the README or the pitch, it was computed here.

## Planned contents
- `split.py` — entity-disjoint train/val/test split keyed on entity ID (augmentation inherits side).
- `recall_fp.py` — recall-vs-FP curve; recall at the ≤ 1% FP operating point.
- `adversarial_lift.py` — per-tier recall vs the `rapidfuzz` baseline at matched FP; genuine-alias holdout.
- `blocking_eval.py` — blocker recall + candidate-set reduction ratio.
- `latency.py` — per-screen latency at the operating point (< 50 ms target).

## Depends on
- `match/` (the scorers + baseline), `adversarial/` (test sets), `ingest/` (entity IDs).
- External: `rapidfuzz` (baseline). Concepts: [Recall@FP](../../The%20Dome/MIRSAD/Concepts/Recall-at-Fixed-FP.md) · [Entity-disjoint splits](../../The%20Dome/MIRSAD/Concepts/Entity-Disjoint-Splits.md) · [ADR-0003](../../The%20Dome/MIRSAD/Decisions/0003-keep-deterministic-baseline.md).
