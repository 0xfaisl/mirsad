# MIRSAD Pass 1 — Plan 2: Matching Engine

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the normalized entity records from Plan 1 into a working name screener: given a query name, return ranked candidate matches — each with a human-readable reason — using a learned fusion of string/phonetic/structural features over blocked candidates, beating a fuzzy-matching baseline on a leak-free held-out split.

**Architecture:** Approach **B** from the spec. Deterministic feature functions (`rapidfuzz` + phonetic + particle/structural) produce a vector per `(query, candidate)` pair; a **logistic-regression fusion scorer** (scikit-learn) learns to combine them, trained on real same-entity alias pairs (positives) and block-together cross-entity pairs (hard negatives) under a strict **entity-disjoint** split; **SHAP** explains each match. A trigram **blocker** keeps screening fast. Everything stays an importable library (`match/`); the FastAPI/Streamlit wrappers are Plan 4.

**Tech Stack:** Python 3.12, `rapidfuzz`, `jellyfish`, `scikit-learn`, `shap`, `numpy` (on top of Plan 1's `lxml`/`normalize`/`ingest`).

> **This is Plan 2 of 4** for MIRSAD Pass 1. See the [Pass-1 spec](../specs/2026-06-01-mirsad-pass1-design.md) §7–10 and [Plan 1](2026-06-01-mirsad-pass1-data-foundation.md).
>
> **Before you start:** `git -C mirsad checkout main && git -C mirsad checkout -b feat/pass1-matching-engine`. Use the existing `.venv`. Commit after each task; append the trailer `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
>
> **Calibration note:** logistic regression yields probabilities directly; formal probability **calibration (isotonic) + ECE + the fixed-FP operating point** are part of **Plan 3 (evaluation)**, where they're measured. Plan 2 establishes that the learned scorer *works and beats the baseline*.

---

## File structure (Plan 2)

| File | Responsibility |
|---|---|
| `ingest/aliases.py` | `split_parenthetical()` — split `Latin (عربي)` into separate aliases. |
| `match/features.py` | `feature_vector(a, b)` + `FEATURE_NAMES` — the deterministic signals. |
| `match/blocking.py` | `Blocker` (trigram index) + `build_blocker` + `blocking_recall`. |
| `match/pairs.py` | `split_entities`, `build_positive_pairs`, `build_negative_pairs`, `make_dataset`. |
| `match/baseline.py` | `baseline_score(a, b)` — `rapidfuzz`-only reference. |
| `match/scorer.py` | `MatchScorer` — fit/score the logistic fusion. |
| `match/explain.py` | `explain_match()` — SHAP top-features → reason string. |
| `match/screen.py` | `Screener` + `Match` — end-to-end `screen(query)`. |
| `scripts/eval_matcher.py` | Real-data: learned vs baseline AUC + blocking recall. |
| `tests/…` | One test module per file above. |

---

## Task 1: Matching deps + split parenthetical aliases

**Files:** Modify `pyproject.toml`; Create `ingest/aliases.py`, `tests/test_aliases.py`; Modify `ingest/un.py`

- [ ] **Step 1: Add dependencies.** In `pyproject.toml`, change the `dependencies` line to:
```toml
dependencies = ["lxml>=5.0", "requests>=2.31", "rapidfuzz>=3.0", "jellyfish>=1.0", "scikit-learn>=1.4", "shap>=0.45", "numpy>=1.26"]
```
and extend the packages list to include `match`:
```toml
[tool.setuptools.packages.find]
include = ["normalize*", "ingest*", "match*"]
```
Then install: `.venv/bin/pip install -e ".[dev]"`. Confirm `.venv/bin/python -c "import rapidfuzz, jellyfish, sklearn, shap, numpy"` runs clean.

- [ ] **Step 2: Failing test** (`tests/test_aliases.py`):
```python
from ingest.aliases import split_parenthetical

def test_splits_latin_and_arabic():
    assert split_parenthetical("Abdelali Abou Dher (عبد العالي ابو ذر)") == \
        ["Abdelali Abou Dher", "عبد العالي ابو ذر"]

def test_no_parenthetical_returns_single():
    assert split_parenthetical("Osama Bin Laden") == ["Osama Bin Laden"]

def test_empty_safe():
    assert split_parenthetical("") == []
```
Run `.venv/bin/pytest tests/test_aliases.py -v` → FAIL.

- [ ] **Step 3: Implement** `ingest/aliases.py`:
```python
import re

_PAREN = re.compile(r"\(([^)]*)\)")

def split_parenthetical(name: str) -> list[str]:
    """'Latin (عربي)' -> ['Latin', 'عربي']; names without parentheticals -> [name]."""
    inside = [p.strip() for p in _PAREN.findall(name)]
    outside = _PAREN.sub("", name).strip()
    parts = ([outside] if outside else []) + [p for p in inside if p]
    return parts if parts else ([name] if name.strip() else [])
```

- [ ] **Step 4: Wire into the UN parser.** In `ingest/un.py`, import `from ingest.aliases import split_parenthetical`, and in the `INDIVIDUAL_ALIAS` loop replace the single `aliases.append(...)` with a split:
```python
            quality = (al.findtext("QUALITY") or "").lower()
            atype = "weak" if quality == "low" else "strong"
            for variant in split_parenthetical(name):
                aliases.append(Alias(name=variant, alias_type=atype))
```

- [ ] **Step 5: Run + commit.** `.venv/bin/pytest tests/ -v` → all pass (existing UN tests still green — entity counts unchanged, only alias names split). Commit: `feat(ingest): add matching deps + split parenthetical cross-script aliases`.

---

## Task 2: Feature vector

**Files:** Create `match/__init__.py` (empty), `match/features.py`, `tests/test_features.py`

- [ ] **Step 1: Failing test** (`tests/test_features.py`):
```python
from match.features import feature_vector, FEATURE_NAMES

def test_vector_length_matches_names():
    v = feature_vector("osama bin laden", "usama bin ladin")
    assert len(v) == len(FEATURE_NAMES)
    assert all(0.0 <= x <= 1.0 for x in v)

def test_identical_names_score_high():
    v = feature_vector("ahmad mansour", "ahmad mansour")
    assert min(v) > 0.9  # every similarity feature near 1 for identical input

def test_unrelated_names_score_low():
    same = feature_vector("ahmad mansour", "ahmad mansour")
    diff = feature_vector("ahmad mansour", "zhang wei")
    assert sum(diff) < sum(same)
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/features.py`:
```python
from rapidfuzz import fuzz
from rapidfuzz.distance import JaroWinkler
import jellyfish
from normalize.particles import strip_particles

FEATURE_NAMES = [
    "jaro_winkler", "levenshtein", "token_sort", "token_set",
    "metaphone_match", "core_overlap", "len_ratio", "first_token_match",
]

def _metaphone(s: str) -> str:
    try:
        return jellyfish.metaphone(s)
    except Exception:
        return ""

def _jaccard(a: set, b: set) -> float:
    if not a and not b:
        return 1.0
    return len(a & b) / len(a | b) if (a | b) else 0.0

def feature_vector(a: str, b: str) -> list[float]:
    ta, tb = a.split(), b.split()
    ma, mb = _metaphone(a), _metaphone(b)
    la, lb = max(len(a), 1), max(len(b), 1)
    return [
        JaroWinkler.normalized_similarity(a, b),
        fuzz.ratio(a, b) / 100.0,
        fuzz.token_sort_ratio(a, b) / 100.0,
        fuzz.token_set_ratio(a, b) / 100.0,
        1.0 if (ma and mb and ma == mb) else 0.0,
        _jaccard(set(strip_particles(a).split()), set(strip_particles(b).split())),
        min(la, lb) / max(la, lb),
        1.0 if (ta and tb and ta[0] == tb[0]) else 0.0,
    ]
```

- [ ] **Step 3: Run + commit.** `.venv/bin/pytest tests/test_features.py -v` → pass. Commit: `feat(match): deterministic feature vector (string/phonetic/structural)`.

---

## Task 3: Blocking / candidate generation

**Files:** Create `match/blocking.py`, `tests/test_blocking.py`

- [ ] **Step 1: Failing test** (`tests/test_blocking.py`):
```python
from match.blocking import trigrams, Blocker

def test_trigrams_basic():
    assert "abc" in trigrams("abc")
    assert trigrams("") == set()

def test_blocker_finds_similar_not_unrelated():
    b = Blocker()
    b.add("E1#0", "E1", "osama bin laden")
    b.add("E2#0", "E2", "zhang wei")
    cands = b.candidates("usama bin ladin")
    assert "E1#0" in cands       # shares many trigrams
    assert "E2#0" not in cands   # shares none
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/blocking.py`:
```python
from collections import defaultdict, Counter

def trigrams(s: str) -> set[str]:
    if not s:
        return set()
    s = f"  {s} "
    return {s[i:i + 3] for i in range(len(s) - 2)}

class Blocker:
    def __init__(self):
        self.index: dict[str, set[str]] = defaultdict(set)
        self.keys: dict[str, tuple[str, str]] = {}  # key -> (entity_id, normalized)

    def add(self, key: str, entity_id: str, normalized: str) -> None:
        if not normalized:
            return
        self.keys[key] = (entity_id, normalized)
        for t in trigrams(normalized):
            self.index[t].add(key)

    def candidates(self, query_norm: str, min_shared: int = 2) -> set[str]:
        counts: Counter[str] = Counter()
        for t in trigrams(query_norm):
            for key in self.index[t]:
                counts[key] += 1
        return {k for k, c in counts.items() if c >= min_shared}

def build_blocker(entities) -> Blocker:
    b = Blocker()
    for e in entities:
        for i, a in enumerate(e.aliases):
            b.add(f"{e.entity_id}#{i}", e.entity_id, a.normalized)
    return b

def blocking_recall(entities, blocker: Blocker) -> float:
    """Fraction of entities recoverable: each alias as a query must surface its own entity."""
    hits = total = 0
    for e in entities:
        for a in e.aliases:
            if not a.normalized:
                continue
            total += 1
            cand_entities = {blocker.keys[k][0] for k in blocker.candidates(a.normalized)}
            hits += 1 if e.entity_id in cand_entities else 0
    return hits / total if total else 0.0
```

- [ ] **Step 3: Run + commit.** Pass. Commit: `feat(match): trigram blocker + candidate generation + blocking recall`.

---

## Task 4: Training pairs + entity-disjoint split

**Files:** Create `match/pairs.py`, `tests/test_pairs.py`

- [ ] **Step 1: Failing test** (`tests/test_pairs.py`):
```python
from ingest import load_entities
from match.blocking import build_blocker
from match.pairs import split_entities, build_positive_pairs, build_negative_pairs, make_dataset

ENTS = load_entities(ofac_path="tests/fixtures/ofac_sample.xml",
                     un_path="tests/fixtures/un_sample.xml")

def test_split_is_entity_disjoint():
    train, test = split_entities(ENTS, test_frac=0.4, seed=1)
    train_ids = {e.entity_id for e in train}
    test_ids = {e.entity_id for e in test}
    assert train_ids.isdisjoint(test_ids)
    assert len(train) + len(test) == len(ENTS)

def test_positives_are_within_entity():
    pos = build_positive_pairs(ENTS)
    assert pos, "fixtures have multi-alias entities"
    assert all(label == 1 for _, _, label, _ in pos)

def test_dataset_has_both_classes():
    rows = make_dataset(ENTS, seed=1)
    labels = {label for _, _, label, _ in rows}
    assert labels == {0, 1}
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/pairs.py`:
```python
import random
from itertools import combinations
from match.blocking import build_blocker

# A pair is (name_a, name_b, label, group_entity_id). group_entity_id keeps
# leak-tracking trivial; pairs are only ever built within one entity-split.

def split_entities(entities, test_frac: float = 0.2, seed: int = 0):
    es = list(entities)
    random.Random(seed).shuffle(es)
    n_test = int(len(es) * test_frac)
    return es[n_test:], es[:n_test]  # (train, test)

def build_positive_pairs(entities):
    pos = []
    for e in entities:
        forms = sorted({a.normalized for a in e.aliases if a.normalized})
        for a, b in combinations(forms, 2):
            pos.append((a, b, 1, e.entity_id))
    return pos

def build_negative_pairs(entities, max_per_entity: int = 5, n_random: int = 2, seed: int = 0):
    """Negatives = hard (block-together, different entity) + random (guarantees the
    class exists even when nothing blocks, e.g. small/dissimilar sets)."""
    rng = random.Random(seed)
    blocker = build_blocker(entities)
    all_names = [(e.entity_id, a.normalized) for e in entities for a in e.aliases if a.normalized]
    neg = []
    for e in entities:
        forms = [a.normalized for a in e.aliases if a.normalized]
        if not forms:
            continue
        q = forms[0]
        # hard negatives
        others = [k for k in blocker.candidates(q) if blocker.keys[k][0] != e.entity_id]
        rng.shuffle(others)
        for key in others[:max_per_entity]:
            neg.append((q, blocker.keys[key][1], 0, e.entity_id))
        # random negatives (fallback that always yields some)
        pool = [n for (eid, n) in all_names if eid != e.entity_id]
        for name in rng.sample(pool, min(n_random, len(pool))):
            neg.append((q, name, 0, e.entity_id))
    return neg

def make_dataset(entities, seed: int = 0):
    """All pairs for one entity-split. Build train and test datasets SEPARATELY
    (call this on split_entities() halves) to stay entity-disjoint."""
    return build_positive_pairs(entities) + build_negative_pairs(entities, seed=seed)
```

- [ ] **Step 3: Run + commit.** Pass. Commit: `feat(match): training-pair construction + entity-disjoint split`.

---

## Task 5: Baseline scorer

**Files:** Create `match/baseline.py`, `tests/test_baseline.py`

- [ ] **Step 1: Failing test** (`tests/test_baseline.py`):
```python
from match.baseline import baseline_score

def test_baseline_in_unit_range():
    assert 0.0 <= baseline_score("a", "b") <= 1.0

def test_baseline_orders_match_above_nonmatch():
    assert baseline_score("osama bin laden", "usama bin ladin") > \
           baseline_score("osama bin laden", "zhang wei")
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/baseline.py`:
```python
from rapidfuzz import fuzz

def baseline_score(a: str, b: str) -> float:
    """Naive fuzzy reference: token-set ratio. The bar the learned model must clear."""
    return fuzz.token_set_ratio(a, b) / 100.0
```

- [ ] **Step 3: Run + commit.** Pass. Commit: `feat(match): rapidfuzz-only baseline scorer`.

---

## Task 6: Learned fusion scorer

**Files:** Create `match/scorer.py`, `tests/test_scorer.py`

- [ ] **Step 1: Failing test** (`tests/test_scorer.py`):
```python
import numpy as np
from match.scorer import MatchScorer

# tiny synthetic dataset: identical-ish positives, unrelated negatives
PAIRS = [
    ("ahmad mansour", "ahmad mansur", 1, "A"),
    ("osama bin laden", "usama bin ladin", 1, "B"),
    ("mohamed salah", "muhammad salah", 1, "C"),
    ("ahmad mansour", "zhang wei", 0, "A"),
    ("osama bin laden", "john smith", 0, "B"),
    ("mohamed salah", "pierre dubois", 0, "C"),
] * 4  # repeat so calibration/cv has samples

def test_scores_are_probabilities():
    s = MatchScorer().fit(PAIRS)
    p = s.score("ahmad mansour", "ahmad mansur")
    assert 0.0 <= p <= 1.0

def test_match_scores_above_nonmatch():
    s = MatchScorer().fit(PAIRS)
    assert s.score("ahmad mansour", "ahmad mansur") > s.score("ahmad mansour", "zhang wei")
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/scorer.py`:
```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from match.features import feature_vector

class MatchScorer:
    """Logistic-regression fusion over the deterministic features."""

    def __init__(self):
        self.model: LogisticRegression | None = None

    def fit(self, pairs):
        X = np.array([feature_vector(a, b) for a, b, _, _ in pairs])
        y = np.array([label for _, _, label, _ in pairs])
        self.model = LogisticRegression(max_iter=1000, class_weight="balanced")
        self.model.fit(X, y)
        return self

    def score(self, a: str, b: str) -> float:
        if self.model is None:
            raise RuntimeError("scorer not fitted")
        x = np.array([feature_vector(a, b)])
        return float(self.model.predict_proba(x)[0, 1])
```

- [ ] **Step 3: Run + commit.** `.venv/bin/pytest tests/test_scorer.py -v` → pass. Commit: `feat(match): logistic-regression fusion scorer`.

---

## Task 7: SHAP explanation + reason string

**Files:** Create `match/explain.py`, `tests/test_explain.py`

- [ ] **Step 1: Failing test** (`tests/test_explain.py`):
```python
from match.scorer import MatchScorer
from match.explain import explain_match
from tests.test_scorer import PAIRS  # reuse the tiny dataset

def test_reason_is_human_readable_string():
    s = MatchScorer().fit(PAIRS)
    reason = explain_match("ahmad mansour", "ahmad mansur", s)
    assert isinstance(reason, str) and reason
    # mentions at least one named feature signal
    assert any(tok in reason.lower() for tok in ["jaro", "token", "metaphone", "overlap", "match"])
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/explain.py` (SHAP for a linear model == coefficient × value; we use `shap.LinearExplainer` over the fitted features and surface the top positive contributors):
```python
import numpy as np
import shap
from match.features import feature_vector, FEATURE_NAMES

_PRETTY = {
    "jaro_winkler": "Jaro-Winkler similarity", "levenshtein": "edit-distance ratio",
    "token_sort": "token-sorted match", "token_set": "token-set match",
    "metaphone_match": "phonetic (metaphone) match", "core_overlap": "core-token overlap",
    "len_ratio": "length similarity", "first_token_match": "first-name match",
}

def explain_match(a: str, b: str, scorer, top_k: int = 3) -> str:
    x = np.array([feature_vector(a, b)])
    bg = np.zeros((1, len(FEATURE_NAMES)))  # neutral background
    explainer = shap.LinearExplainer(scorer.model, bg)
    contribs = explainer.shap_values(x)[0]
    order = np.argsort(contribs)[::-1]  # most positive first
    drivers = [f"{_PRETTY[FEATURE_NAMES[i]]} ({contribs[i]:+.2f})"
               for i in order[:top_k] if contribs[i] > 0]
    if not drivers:
        return "Weak match: no strong supporting signal."
    return "Matched on " + "; ".join(drivers) + "."
```
(If `shap.LinearExplainer` rejects the estimator type, fall back to `scorer.model.coef_[0] * x[0]` — same values for a linear model — and report that in the task as DONE_WITH_CONCERNS.)

- [ ] **Step 3: Run + commit.** Pass. Commit: `feat(match): SHAP-based match explanation`.

---

## Task 8: Screener (end-to-end) + real-data evaluation

**Files:** Create `match/screen.py`, `tests/test_screen.py`, `scripts/eval_matcher.py`

- [ ] **Step 1: Failing test** (`tests/test_screen.py`):
```python
from match.screen import Screener, Match

def test_screen_returns_ranked_matches_with_reasons():
    s = Screener.build(ofac_path="tests/fixtures/ofac_sample.xml",
                       un_path="tests/fixtures/un_sample.xml")
    # query a known fixture name; it should be the top hit
    results = s.screen("Mousa Mohammed ABU MARZOOK", top_k=5)
    assert results and isinstance(results[0], Match)
    assert results[0].score >= results[-1].score          # ranked
    assert all(r.reason for r in results)                  # every hit explained
    assert any("MARZOOK".lower() in r.name.lower() for r in results)  # finds the right entity
```
Run → FAIL.

- [ ] **Step 2: Implement** `match/screen.py`:
```python
from dataclasses import dataclass
from ingest import load_entities
from normalize import normalize_name
from match.blocking import build_blocker
from match.pairs import split_entities, make_dataset
from match.scorer import MatchScorer
from match.explain import explain_match

@dataclass
class Match:
    entity_id: str
    name: str
    score: float
    reason: str

class Screener:
    def __init__(self, entities, scorer: MatchScorer, blocker):
        self.entities = entities
        self.scorer = scorer
        self.blocker = blocker

    @classmethod
    def build(cls, ofac_path=None, un_path=None, seed: int = 0):
        entities = load_entities(ofac_path=ofac_path, un_path=un_path)
        train, _ = split_entities(entities, seed=seed)
        scorer = MatchScorer().fit(make_dataset(train, seed=seed))
        return cls(entities, scorer, build_blocker(entities))

    def screen(self, query: str, top_k: int = 10) -> list[Match]:
        q = normalize_name(query)
        best: dict[str, tuple[float, str]] = {}
        for key in self.blocker.candidates(q):
            eid, name = self.blocker.keys[key]
            sc = self.scorer.score(q, name)
            if sc > best.get(eid, (-1.0, ""))[0]:
                best[eid] = (sc, name)
        ranked = sorted(best.items(), key=lambda kv: kv[1][0], reverse=True)[:top_k]
        return [Match(eid, name, score, explain_match(q, name, self.scorer))
                for eid, (score, name) in ranked]
```

- [ ] **Step 3: Run the unit test.** `.venv/bin/pytest tests/test_screen.py -v` → pass. (The blocker indexes *all* entities, so the query's entity is findable even if it landed in the held-out split; `make_dataset` always yields both classes via the random negatives, so the scorer fits even on the small fixture train split.)

- [ ] **Step 4: Real-data evaluation script** `scripts/eval_matcher.py`:
```python
"""Train on real-data train split; report learned vs baseline AUC + blocking recall."""
from sklearn.metrics import roc_auc_score
from ingest import load_entities
from match.blocking import build_blocker, blocking_recall
from match.pairs import split_entities, make_dataset
from match.scorer import MatchScorer
from match.baseline import baseline_score

def main():
    ents = load_entities(ofac_path="data/raw/sdn.xml", un_path="data/raw/consolidated.xml")
    train, test = split_entities(ents, test_frac=0.2, seed=0)
    scorer = MatchScorer().fit(make_dataset(train, seed=0))
    test_rows = make_dataset(test, seed=1)
    y = [label for _, _, label, _ in test_rows]
    learned = [scorer.score(a, b) for a, b, _, _ in test_rows]
    base = [baseline_score(a, b) for a, b, _, _ in test_rows]
    print(f"test pairs: {len(y)}  (pos: {sum(y)})")
    print(f"learned AUC : {roc_auc_score(y, learned):.4f}")
    print(f"baseline AUC: {roc_auc_score(y, base):.4f}")
    print(f"blocking recall (test entities): {blocking_recall(test, build_blocker(test)):.4f}")

if __name__ == "__main__":
    main()
```

- [ ] **Step 5: Run it** (real data must be in `data/raw/` from Plan 1; if absent, `.venv/bin/python data/download.py`):
```bash
PYTHONPATH=. .venv/bin/python scripts/eval_matcher.py
```
Expected: learned AUC ≥ baseline AUC, blocking recall high (≳0.9). Record the numbers; if the learned model does NOT beat the baseline, that is a valid honest result — report it (do not tune to fake a win).

- [ ] **Step 6: Commit + merge.**
```bash
git add match/ scripts/eval_matcher.py tests/test_screen.py
git commit -m "feat(match): end-to-end Screener + real-data learned-vs-baseline evaluation"
git checkout main && git merge --no-ff feat/pass1-matching-engine -m "merge: Plan 2 — matching engine"
```

---

## Definition of done (Plan 2)

- [ ] `pytest -v` green; `match/` fully unit-tested.
- [ ] `screen(query)` returns ranked, **explained** matches over blocked candidates.
- [ ] Training pairs built under a **strictly entity-disjoint** split (no entity in both halves).
- [ ] `scripts/eval_matcher.py` reports learned-vs-baseline AUC + blocking recall on real data; learned **beats baseline** (or the honest null is reported).
- [ ] Parenthetical `Latin (عربي)` aliases split into cross-script forms.

---

## Roadmap — Plans 3–4 (unchanged)

- **Plan 3 — Adversarial benchmark + evaluation:** Tier 0–3 generator (internal-only), recall@≤1%FP, per-tier lift vs baseline, ECE + isotonic calibration at the operating point, latency, charts.
- **Plan 4 — Serving + polish:** FastAPI `POST /screen`, Streamlit analyst dashboard, README via `readme-writer`.
