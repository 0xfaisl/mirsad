# MIRSAD Pass 1 — Plan 3: Adversarial Benchmark + Evaluation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce MIRSAD's headline, defensible numbers: **recall at ≤1% false-positive rate** on real held-out aliases, **adversarial recall lift per evasion tier** (learned vs. baseline), **calibration (ECE)**, and **latency** — rendered as charts for the README.

**Architecture:** An **internal-only** red-team generator (`adversarial/`, ADR-0001) emits evasive name variants across four documented tiers; `eval/` computes the metrics from the entity-disjoint test pairs (recall@FP, ROC, ECE) and by screening generated variants against the full index (per-tier adversarial recall). A `scripts/run_eval.py` ties it together and writes PNG charts. Pure measurement — no model changes.

**Tech Stack:** Python 3.12, `matplotlib` (new), `numpy`, `scikit-learn` (on top of Plan 2's `match/`).

> **This is Plan 3 of 4** for MIRSAD Pass 1. See the [Pass-1 spec](../specs/2026-06-01-mirsad-pass1-design.md) §6, §11–12 and the [matching-engine journal note](../../The%20Dome/MIRSAD/Engineering-Journal/2026-06-01-matching-engine-and-the-reproducible-auc.md) (recall@FP — not AUC — is the headline; metaphone is dead on Arabic; cross-list duplicates exist).
>
> **Before you start:** `git -C mirsad checkout main && git -C mirsad checkout -b feat/pass1-adversarial-eval`. Use the existing `.venv`. Commit per task; trailer `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
>
> **Ethics (ADR-0001), non-negotiable:** the generator lives in `adversarial/` and is imported ONLY by `eval/`. It is never exposed via `api/`/`ui/`, never shipped as a runnable tool. Each tier carries a cited typology source. The README publishes methodology + metrics + a few low-risk examples and states the withholding deliberately.

---

## File structure (Plan 3)

| File | Responsibility |
|---|---|
| `adversarial/__init__.py` | empty package marker. |
| `adversarial/generator.py` | `generate_variant(name, tier, rng)` + `TIER_SOURCES` — internal-only red-team transforms. |
| `eval/__init__.py` | empty package marker. |
| `eval/metrics.py` | `recall_at_fp`, `roc_points`, `expected_calibration_error`. |
| `eval/calibration.py` | `isotonic_calibrate` + ECE before/after. |
| `eval/adversarial_eval.py` | `adversarial_recall(entities, score_fn, ...)` — per-tier top-K recall by screening variants. |
| `eval/latency.py` | `measure_latency(screener, queries)`. |
| `eval/charts.py` | matplotlib: recall-vs-FP curve, per-tier lift bars, latency histogram. |
| `scripts/run_eval.py` | full real-data report + writes `eval/figures/*.png`. |
| `tests/…` | one test module per file. |

---

## Task 1: matplotlib dep + Tier 0–1 generator (clean variant + typo)

**Files:** Modify `pyproject.toml`; Create `adversarial/__init__.py` (empty), `adversarial/generator.py`, `tests/test_generator.py`

- [ ] **Step 1: Add dep.** In `pyproject.toml` `dependencies`, append `"matplotlib>=3.8"`, and add `"adversarial*"`, `"eval*"` to `[tool.setuptools.packages.find]` include. Run `.venv/bin/pip install -e ".[dev]"`; confirm `.venv/bin/python -c "import matplotlib"`.

- [ ] **Step 2: Failing test** (`tests/test_generator.py`):
```python
import random
from adversarial.generator import generate_variant, TIER_SOURCES

def test_tier0_clean_variant_changes_common_name():
    v = generate_variant("mohammed salah", 0, random.Random(0))
    assert v != "mohammed salah" and "salah" in v   # transliteration of "mohammed"

def test_tier1_typo_is_close_but_different():
    v = generate_variant("kareem bin salem", 1, random.Random(0))
    assert v != "kareem bin salem"
    assert abs(len(v) - len("kareem bin salem")) <= 2

def test_every_tier_has_a_cited_source():
    assert set(TIER_SOURCES) >= {0, 1, 2, 3}
    assert all(TIER_SOURCES[t] for t in TIER_SOURCES)
```
Run → FAIL.

- [ ] **Step 3: Implement** `adversarial/generator.py`:
> **Code withheld from publication (ADR-0001).** The runnable generator body (the per-tier evasion transforms and `generate_variant`) is dual-use and is not published. In the repository, `adversarial/generator.py` ships as a public stub that exposes `TIER_SOURCES` and the `generate_variant` interface, and delegates to a gitignored, local-only implementation drop-in. The tier *methodology* below and the measured *metrics* are the publishable contribution; the working evasion code is not. See `adversarial/README.md` and `The Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md`.

Tiers (published methodology): **0** legitimate transliteration variants, **1** 1-2 char data-entry typos, **2** structural (particle drop / token reorder), **3** deliberate adversarial (homoglyph / vowel / split), each grounded in cited Wolfsberg / FATF / OFAC typologies.
Run → pass. Commit: `feat(adversarial): internal-only Tier 0-3 red-team variant generator`.

---

## Task 2: Generator self-checks (tiers behave) + structural/adversarial tests

**Files:** Modify `tests/test_generator.py`

- [ ] **Step 1: Add tests**:
```python
def test_tier2_structural_changes_token_structure():
    v = generate_variant("kareem bin salem", 2, random.Random(3))
    assert v != "kareem bin salem"
    assert set(v.split()) <= set("kareem bin salem".split())  # tokens dropped/reordered, none invented

def test_tier3_adversarial_changes_string():
    v = generate_variant("kareem bin salem", 3, random.Random(2))
    assert v != "kareem bin salem"

def test_deterministic_given_seed():
    a = generate_variant("mohammed salah", 1, random.Random(7))
    b = generate_variant("mohammed salah", 1, random.Random(7))
    assert a == b
```
- [ ] **Step 2: Run** `.venv/bin/pytest tests/test_generator.py -v` → all pass (no impl needed; if a tier occasionally returns the input for a given seed, pick a seed in the test where it changes — verify by running, adjust the literal seed only, never loosen the assertion). Commit: `test(adversarial): tier behavior + determinism checks`.

---

## Task 3: Core metrics — recall@FP, ROC, ECE

**Files:** Create `eval/__init__.py` (empty), `eval/metrics.py`, `tests/test_metrics.py`

- [ ] **Step 1: Failing test** (`tests/test_metrics.py`):
```python
import numpy as np
from eval.metrics import recall_at_fp, roc_points, expected_calibration_error

def test_recall_at_fp_perfect_separation():
    scores = [0.9, 0.8, 0.85, 0.1, 0.2, 0.15]
    labels = [1, 1, 1, 0, 0, 0]
    recall, thr = recall_at_fp(scores, labels, fp_rate=0.0)
    assert recall == 1.0  # perfectly separable -> full recall at 0% FP

def test_roc_points_monotonic():
    fpr, tpr = roc_points([0.9, 0.1, 0.8, 0.2], [1, 0, 1, 0])
    assert fpr[0] == 0.0 and fpr[-1] == 1.0
    assert all(b >= a for a, b in zip(tpr, tpr[1:]))

def test_ece_zero_when_calibrated():
    probs = [0.0, 0.0, 1.0, 1.0]
    labels = [0, 0, 1, 1]
    assert expected_calibration_error(probs, labels) == 0.0
```
Run → FAIL.

- [ ] **Step 2: Implement** `eval/metrics.py`:
```python
import numpy as np
from sklearn.metrics import roc_curve

def recall_at_fp(scores, labels, fp_rate: float = 0.01):
    scores = np.asarray(scores, float); labels = np.asarray(labels, int)
    pos, neg = scores[labels == 1], scores[labels == 0]
    if len(pos) == 0 or len(neg) == 0:
        return 0.0, None
    thr = float(np.quantile(neg, 1.0 - fp_rate))  # FP-rate of negatives lie above thr
    return float((pos >= thr).mean()), thr

def roc_points(scores, labels):
    fpr, tpr, _ = roc_curve(labels, scores)
    return list(map(float, fpr)), list(map(float, tpr))

def expected_calibration_error(probs, labels, n_bins: int = 10):
    probs = np.asarray(probs, float); labels = np.asarray(labels, int)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        lo, hi = edges[i], edges[i + 1]
        m = (probs >= lo) & (probs < hi if i < n_bins - 1 else probs <= hi)
        if m.sum() == 0:
            continue
        ece += abs(probs[m].mean() - labels[m].mean()) * (m.sum() / len(probs))
    return float(ece)
```
Run → pass. Commit: `feat(eval): recall@FP, ROC points, expected calibration error`.

---

## Task 4: Calibration (isotonic) + ECE before/after

**Files:** Create `eval/calibration.py`, `tests/test_calibration.py`

- [ ] **Step 1: Failing test** (`tests/test_calibration.py`):
```python
from eval.calibration import isotonic_calibrate

def test_isotonic_returns_monotone_mapping():
    train_s = [0.1, 0.4, 0.35, 0.8, 0.9, 0.6]
    train_y = [0, 0, 0, 1, 1, 1]
    cal = isotonic_calibrate(train_s, train_y)
    out = [cal(s) for s in [0.1, 0.5, 0.9]]
    assert all(0.0 <= o <= 1.0 for o in out)
    assert out[0] <= out[1] <= out[2]  # monotone non-decreasing
```
Run → FAIL.

- [ ] **Step 2: Implement** `eval/calibration.py`:
```python
from sklearn.isotonic import IsotonicRegression

def isotonic_calibrate(train_scores, train_labels):
    """Fit isotonic regression score->prob; return a callable mapping one score to a calibrated prob."""
    ir = IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0)
    ir.fit(list(train_scores), list(train_labels))
    return lambda s: float(ir.predict([s])[0])
```
Run → pass. Commit: `feat(eval): isotonic calibration of match scores`.

---

## Task 5: Adversarial recall per tier (learned vs baseline)

**Files:** Create `eval/adversarial_eval.py`, `tests/test_adversarial_eval.py`

- [ ] **Step 1: Failing test** (`tests/test_adversarial_eval.py`):
```python
from ingest import load_entities
from match.baseline import baseline_score
from eval.adversarial_eval import adversarial_recall

ENTS = load_entities(ofac_path="tests/fixtures/ofac_sample.xml",
                     un_path="tests/fixtures/un_sample.xml")

def test_recall_per_tier_is_fraction():
    rec = adversarial_recall(ENTS, baseline_score, tiers=(0, 1), top_k=5, seed=0)
    assert set(rec) == {0, 1}
    assert all(0.0 <= v <= 1.0 for v in rec.values())

def test_tier0_clean_variants_mostly_caught():
    # clean transliteration variants stay close to the original, so most surface in top-5
    rec = adversarial_recall(ENTS, baseline_score, tiers=(0,), top_k=5, seed=0)
    assert rec[0] >= 0.5
```
Run → FAIL.

- [ ] **Step 2: Implement** `eval/adversarial_eval.py`:
```python
import random
from adversarial.generator import generate_variant
from match.blocking import build_blocker
from normalize import normalize_name

def adversarial_recall(entities, score_fn, tiers=(0, 1, 2, 3), top_k: int = 5,
                       seed: int = 0, max_entities: int | None = None):
    """For each entity, disguise its primary name at each tier, screen it against the full
    index, and record whether the true entity surfaces in the top-K. Returns {tier: recall}."""
    rng = random.Random(seed)
    blocker = build_blocker(entities)
    sample = entities if max_entities is None else entities[:max_entities]
    out = {}
    for tier in tiers:
        hits = total = 0
        for e in sample:
            base = e.aliases[0].normalized if e.aliases else ""
            if not base:
                continue
            q = normalize_name(generate_variant(base, tier, rng))
            scored = sorted(
                ((score_fn(q, blocker.keys[k][1]), blocker.keys[k][0]) for k in blocker.candidates(q)),
                reverse=True,
            )[:top_k]
            total += 1
            hits += 1 if e.entity_id in {eid for _, eid in scored} else 0
        out[tier] = hits / total if total else 0.0
    return out
```
Run → pass. Commit: `feat(eval): per-tier adversarial recall (screen disguised names)`.

---

## Task 6: Latency benchmark

**Files:** Create `eval/latency.py`, `tests/test_latency.py`

- [ ] **Step 1: Failing test** (`tests/test_latency.py`):
```python
from match.screen import Screener
from eval.latency import measure_latency

def test_latency_reports_stats():
    s = Screener.build(ofac_path="tests/fixtures/ofac_sample.xml",
                       un_path="tests/fixtures/un_sample.xml")
    stats = measure_latency(s, ["mohammed", "kareem bin salem", "ali"])
    assert stats["n"] == 3
    assert stats["median_ms"] >= 0 and stats["p95_ms"] >= stats["median_ms"]
```
Run → FAIL.

- [ ] **Step 2: Implement** `eval/latency.py` (use `time.perf_counter`; do NOT import `time.time` at module import in a way that breaks — `perf_counter` is fine):
```python
import time
import numpy as np

def measure_latency(screener, queries):
    times_ms = []
    for q in queries:
        t0 = time.perf_counter()
        screener.screen(q)
        times_ms.append((time.perf_counter() - t0) * 1000.0)
    arr = np.asarray(times_ms)
    return {"n": len(queries), "median_ms": float(np.median(arr)),
            "p95_ms": float(np.percentile(arr, 95)), "max_ms": float(arr.max())}
```
Run → pass. Commit: `feat(eval): per-screen latency benchmark`.

---

## Task 7: Charts

**Files:** Create `eval/charts.py`, `tests/test_charts.py`

- [ ] **Step 1: Failing test** (`tests/test_charts.py`):
```python
import os
from eval.charts import plot_roc, plot_tier_lift

def test_charts_write_png(tmp_path):
    roc = plot_roc({"learned": ([0, 0.5, 1], [0, 0.8, 1]), "baseline": ([0, 0.5, 1], [0, 0.6, 1])},
                   str(tmp_path / "roc.png"))
    lift = plot_tier_lift({0: 0.9, 1: 0.8, 2: 0.6, 3: 0.4}, {0: 0.85, 1: 0.7, 2: 0.5, 3: 0.3},
                          str(tmp_path / "lift.png"))
    assert os.path.exists(roc) and os.path.getsize(roc) > 0
    assert os.path.exists(lift) and os.path.getsize(lift) > 0
```
Run → FAIL.

- [ ] **Step 2: Implement** `eval/charts.py` (headless backend; no display):
```python
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

def plot_roc(curves: dict, path: str) -> str:
    fig, ax = plt.subplots(figsize=(5, 5))
    for label, (fpr, tpr) in curves.items():
        ax.plot(fpr, tpr, label=label)
    ax.plot([0, 1], [0, 1], "k--", alpha=0.3)
    ax.set_xlabel("False-positive rate"); ax.set_ylabel("Recall (TPR)")
    ax.set_title("Recall vs. false-positive rate"); ax.legend()
    fig.tight_layout(); fig.savefig(path, dpi=120); plt.close(fig)
    return path

def plot_tier_lift(learned: dict, baseline: dict, path: str) -> str:
    tiers = sorted(learned)
    x = range(len(tiers)); w = 0.38
    fig, ax = plt.subplots(figsize=(6, 4))
    ax.bar([i - w / 2 for i in x], [baseline[t] for t in tiers], w, label="baseline")
    ax.bar([i + w / 2 for i in x], [learned[t] for t in tiers], w, label="learned")
    ax.set_xticks(list(x)); ax.set_xticklabels([f"Tier {t}" for t in tiers])
    ax.set_ylabel("Recall (top-5)"); ax.set_title("Adversarial recall by evasion tier"); ax.legend()
    fig.tight_layout(); fig.savefig(path, dpi=120); plt.close(fig)
    return path
```
Run → pass. Commit: `feat(eval): ROC + tier-lift chart rendering`.

---

## Task 8: Full evaluation report + merge

**Files:** Create `scripts/run_eval.py`, `eval/figures/.gitkeep`

- [ ] **Step 1: Implement** `scripts/run_eval.py`:
```python
"""Full MIRSAD evaluation on real data. Writes charts to eval/figures/."""
import os
from ingest import load_entities
from match.pairs import split_entities, make_dataset
from match.scorer import MatchScorer
from match.baseline import baseline_score
from match.screen import Screener
from match.blocking import build_blocker
from eval.metrics import recall_at_fp, roc_points, expected_calibration_error
from eval.calibration import isotonic_calibrate
from eval.adversarial_eval import adversarial_recall
from eval.latency import measure_latency
from eval.charts import plot_roc, plot_tier_lift
from adversarial.generator import TIER_SOURCES

def main():
    os.makedirs("eval/figures", exist_ok=True)
    ents = load_entities(ofac_path="data/raw/sdn.xml", un_path="data/raw/consolidated.xml")
    train, test = split_entities(ents, test_frac=0.2, seed=0)
    scorer = MatchScorer().fit(make_dataset(train, seed=0))

    train_rows, test_rows = make_dataset(train, seed=0), make_dataset(test, seed=1)
    ty = [l for _, _, l, _ in test_rows]
    learned = [scorer.score(a, b) for a, b, _, _ in test_rows]
    base = [baseline_score(a, b) for a, b, _, _ in test_rows]

    r_learned, thr = recall_at_fp(learned, ty, 0.01)
    r_base, _ = recall_at_fp(base, ty, 0.01)
    print(f"Recall @ <=1% FP   learned={r_learned:.3f}  baseline={r_base:.3f}")

    cal = isotonic_calibrate([scorer.score(a, b) for a, b, _, _ in train_rows],
                             [l for _, _, l, _ in train_rows])
    ece_before = expected_calibration_error(learned, ty)
    ece_after = expected_calibration_error([cal(s) for s in learned], ty)
    print(f"ECE  before={ece_before:.3f}  after isotonic={ece_after:.3f}")

    adv_learned = adversarial_recall(test, scorer.score, max_entities=500, seed=0)
    adv_base = adversarial_recall(test, baseline_score, max_entities=500, seed=0)
    print("Adversarial recall (top-5) by tier:")
    for t in sorted(adv_learned):
        print(f"  Tier {t} [{TIER_SOURCES[t]}]: learned={adv_learned[t]:.3f} baseline={adv_base[t]:.3f}")

    scr = Screener(ents, scorer, build_blocker(ents))
    lat = measure_latency(scr, ["mohammed salah", "kareem bin salem", "ali hassan", "ibrahim", "yusuf"])
    print(f"Latency/screen  median={lat['median_ms']:.1f}ms  p95={lat['p95_ms']:.1f}ms")

    plot_roc({"learned": roc_points(learned, ty), "baseline": roc_points(base, ty)},
             "eval/figures/recall_vs_fp.png")
    plot_tier_lift(adv_learned, adv_base, "eval/figures/adversarial_lift.png")
    print("charts -> eval/figures/")

if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Run on real data** (data in `data/raw/` from Plan 1):
```bash
PYTHONPATH=. .venv/bin/python scripts/run_eval.py
```
Record the EXACT numbers. **Report them honestly whatever they are** — a modest recall@FP, or adversarial recall that falls off sharply at Tier 3, is the truthful finding for a Pass-1 rules+linear matcher; do NOT tune to inflate. Confirm `eval/figures/*.png` were written (these ARE committed — small, for the README). `data/raw/` stays gitignored.

- [ ] **Step 3: Run the suite + commit + merge**
```bash
.venv/bin/pytest tests/ -v   # all pass
git add adversarial/ eval/ scripts/run_eval.py
git commit -m "feat(eval): full adversarial + recall@FP + calibration + latency evaluation report"
git checkout main && git merge --no-ff feat/pass1-adversarial-eval -m "merge: Plan 3 — adversarial benchmark + evaluation"
```

---

## Definition of done (Plan 3)

- [ ] `pytest -v` green; `adversarial/` + `eval/` unit-tested.
- [ ] Tier 0–3 generator (internal-only; cited sources) — never imported by `api/`/`ui/`.
- [ ] `run_eval.py` reports on real data: **recall@≤1%FP** (learned vs baseline), **per-tier adversarial recall** (learned vs baseline), **ECE** before/after isotonic, **latency** median/p95.
- [ ] Charts written to `eval/figures/` (recall-vs-FP curve, per-tier lift).
- [ ] Results reported honestly (no tuning to inflate).

---

## Roadmap — Plan 4 (unchanged)
- **Plan 4 — Serving + polish:** FastAPI `POST /screen`, Streamlit analyst dashboard (search, reasons, accept/dismiss, benchmark tab embedding these charts), README via `readme-writer` leading with the recall@FP + adversarial-lift claim.
