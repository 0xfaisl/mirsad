---
title: MIRSAD Pass 1 — Design Spec
project: MIRSAD
status: approved
date: 2026-06-01
supersedes: none
---

# MIRSAD Pass 1 — Design Spec

> **Scope of this document.** The design for **Pass 1** of MIRSAD: a real-data, honest, demoable cross-script name-screening engine with an adversarial benchmark, an analyst dashboard, charts, and a polished README. The deep learned Siamese encoder, latency hardening, and the entity-graph view are **Pass 2** and explicitly out of scope here (see §13).
>
> **Authoritative inputs:** the project brief at [`../../../briefs/01-Mozn-MIRSAD.md`](../../../briefs/01-Mozn-MIRSAD.md) and the vault hub [`../../../The%20Dome/MIRSAD/MIRSAD-MOC.md`](../../../The%20Dome/MIRSAD/MIRSAD-MOC.md). This spec operationalizes them for the first build cycle.

---

## 1. Summary

MIRSAD screens an incoming person-name against open sanctions lists (OFAC SDN + UN Consolidated) and returns ranked matches, each with a human-readable reason. It is built cross-script (Arabic + Latin) and is evaluated under **deliberate adversarial pressure**. The headline deliverable is a defensible, two-sided quantitative claim:

> *"Catches **X%** of deliberate Tier-3 adversarial name evasions at **≤1%** false positives — a **+Y-point** lift over a fuzzy-matching baseline,"* backed by a recall-vs-FP curve, per-tier lift charts, SHAP-explained matches, and a live analyst dashboard.

Every headline number is produced from **real open data** (real sanctioned entities and their real aliases) on an **entity-disjoint** held-out split. Synthetic data is used only where it is appropriate by design (the adversarial variants, training-pair augmentation, a simulated PEP list) and is always disclosed.

## 2. Goals & non-goals

**Goals (Pass 1):**
- Ingest OFAC SDN + UN Consolidated, focused on individuals, with aliases and structured fields.
- Cross-script normalization (Arabic + Latin) — extracted as the reusable `arabic-text-normalization` skill.
- Candidate generation via blocking (no full-list scans).
- A **lightweight learned fusion scorer** (logistic regression / gradient boosting over engineered features), calibrated, with **SHAP** explanations.
- An **adversarial benchmark** (Tier 0–3) grounded in documented evasion typologies, generator kept internal-only.
- Honest evaluation: **recall @ ≤1% FP** on an entity-disjoint test set, adversarial lift per tier vs a `rapidfuzz` baseline, blocking recall, and latency.
- A **Streamlit analyst dashboard** + a thin **FastAPI** service.
- Charts + a polished README leading with the defensible claim.

**Non-goals (deferred to Pass 2, §13):**
- The deep learned **Siamese embedding encoder** (`sentence-transformers`).
- Sub-50 ms latency *hardening* (we target <50 ms but do not optimize aggressively in Pass 1).
- The entity **graph view** / related-party linking.
- ISO 20022 message parsing; concept-drift monitoring.
- Comprehensive PEP coverage (Pass 1 uses a small simulated PEP list, disclosed).

## 3. Context & constraints

- **Open data only.** No bank data, no NDA, no private feeds. Everything is reproducible from public downloads.
- **Honesty is the headline, not accuracy.** The pitch is *"I built it and tried to break it."* Faking the core metric would sink it — so the headline numbers are real and on an entity-disjoint split. See [`Evaluation-Rigor-101`](../../../The%20Dome/Shared-Foundations/Evaluation-Rigor-101.md).
- **Cross-script, Arabic-aware.** The differentiator is matching that survives transliteration variance and script mixing.
- **Regulator-grade explainability.** Every match returns *why* it matched.
- **Target employer:** Mozn (FOCAL). The framing mirrors their stated phonetic-name-matching differentiator.

## 4. Architecture & module map

Each module is thin and single-purpose; `api/` and `ui/` only call `match/`.

```
mirsad/
  data/        # download scripts + cached XML (raw data gitignored)
  ingest/      # lxml parse OFAC SDN + UN -> normalized entity records
  normalize/   # Arabic/Latin normalization + particle handling  ← first skill
  match/       # features → blocking → learned fused scorer → SHAP rationale
  adversarial/ # Tier 0–3 red-team generator (INTERNAL-only; ADR-0001)
  eval/        # recall@FP, adversarial lift, blocking recall, latency, charts
  api/         # FastAPI POST /screen
  ui/          # Streamlit analyst dashboard
```

## 5. Data sources & ingestion (`data/`, `ingest/`)

**Sources (machine-readable XML, not HTML):**
- OFAC SDN advanced XML: `https://www.treasury.gov/ofac/downloads/sdn_advanced.xml`
- UN Consolidated XML: `https://scsanctions.un.org/resources/xml/en/consolidated.xml`

**`data/`** holds download scripts and cached raw XML. Raw data is **gitignored**; a `make data` / script re-fetches it. Record the download date for reproducibility.

**`ingest/`** parses with `lxml` into normalized entity records:
- `entity_id` (source + native id), `source_list` (OFAC/UN), `entity_type` (filter to **individual** for Pass 1).
- `primary_name`, `akas: [{name, type: strong|weak, script}]` — **weak akas are the fuzzy variants we care about most.**
- Structured fields where present: `dob`, `nationality`, `gender`.
- Output: a normalized table (parquet/JSON) the rest of the pipeline reads. Report entity/alias counts after ingest.

## 6. Normalization (`normalize/`) — and the first skill

For every name (primary + akas), produce a normalized form:
- **Arabic:** strip diacritics (tashkīl); unify alef forms (أ إ آ ا → ا), hamza, and taa-marbuta (ة↔ه); normalize alef-maqsura; collapse tatweel; handle particles (Al-/El-/Bin/Ibn/Bint/Abu).
- **Latin:** lowercase; strip punctuation and Latin diacritics; normalize whitespace; particle handling; light transliteration folding so common variants converge.
- Normalization is **deterministic and documented** — each step is a named, testable function.

This procedure is identical across MIRSAD/QIRAA/ITMINAN, so it is extracted into the **`arabic-text-normalization`** skill in `../../../skills/` as we build it (see [`Skill-Candidates`](../../../The%20Dome/Meta/Skill-Candidates.md)). Related concepts: [`Name-Normalization-and-Particles`](../../../The%20Dome/MIRSAD/Concepts/Name-Normalization-and-Particles.md), [`Transliteration-and-Cross-Script-Matching`](../../../The%20Dome/MIRSAD/Concepts/Transliteration-and-Cross-Script-Matching.md).

## 7. Candidate generation / blocking (`match/`)

Never score a query against the whole list. Build an index over all normalized names:
- **Phonetic-key blocking** (Arabic-adapted phonetic key) and/or **character n-gram** index.
- A query returns a bounded **candidate set**; only candidates are scored.
- **Blocking recall is reported separately** — a blocker that drops true matches caps the whole system, so we measure what fraction of true matches survive candidate generation. Concept: [`Blocking-and-Candidate-Generation`](../../../The%20Dome/MIRSAD/Concepts/Blocking-and-Candidate-Generation.md).

## 8. Feature engineering (`match/`)

For a `(query, candidate)` pair, compute a feature vector:
- **Edit-distance:** Jaro-Winkler, Levenshtein ratio, token-sort ratio, token-set ratio (`rapidfuzz`).
- **Phonetic:** Arabic-adapted phonetic-match score (`jellyfish` / `abydos`) — *not* raw English Soundex/Double-Metaphone (English-biased). Concept: [`Phonetic-Matching-Arabic`](../../../The%20Dome/MIRSAD/Concepts/Phonetic-Matching-Arabic.md).
- **Structural:** particle-aware token overlap, token count delta, length delta, given/family alignment.
- **Structured tie-breakers (optional inputs):** DOB match, nationality match, gender match — present only when both records carry them.

## 9. Scoring engine (`match/`) — Approach B

Feature vector → **calibrated learned fusion**:
- **Model:** logistic regression (baseline) over the features; gradient boosting as an optional accuracy bump. This is the *fusion* layer — it learns how to weight the signals; it is **not** a deep model.
- **Calibration:** Platt or isotonic calibration so the output probability maps to a real operating point (threshold ↔ FP rate). Concept: [`Recall-at-Fixed-FP`](../../../The%20Dome/MIRSAD/Concepts/Recall-at-Fixed-FP.md).
- **Explainability:** **SHAP** on the fused scorer yields per-match feature contributions; the deterministic phonetic/edit layer contributes "which rule fired." These combine into **one human-readable rationale string** per match. SHAP applies to the *learned* layer only — the rules are inherently explainable. Concept: [`Explainability-Rules-and-SHAP`](../../../The%20Dome/MIRSAD/Concepts/Explainability-Rules-and-SHAP.md).
- The learned scorer **must beat the rules/phonetics + `rapidfuzz` baseline** on the held-out set, or we report an honest null (ADR-0003).

## 10. Training data & honesty controls

- **Positives:** name pairs within the same entity (primary↔aka, aka↔aka) = real variants of one identity.
- **Negatives:** cross-entity pairs, including **hard negatives** — names that block together but belong to different entities.
- **Augmentation:** raw aka pairs are thin (low tens of thousands); augment with controlled perturbations (transliteration permutations, particle drops). **Report the final pair count and the augmented fraction.** If augmentation dominates, say so and lean on the rules+phonetics baseline.
- **Entity-disjoint split (the anti-leakage guarantee):** no entity's names appear in both train and test. Every headline metric is on the held-out, entity-disjoint test set. Concept: [`Entity-Disjoint-Splits`](../../../The%20Dome/MIRSAD/Concepts/Entity-Disjoint-Splits.md).

## 11. Adversarial benchmark (`adversarial/`, `eval/`)

A red-team generator takes **held-out** sanctioned names and emits evasive variants across four tiers, each transform tagged with its documented source typology (Wolfsberg / FATF / OFAC) so the benchmark is defensible, not invented:

| Tier | Transform | Tests |
|---|---|---|
| **0 — clean** | legitimate alternate transliteration (Mohammed↔Muhammad) | baseline robustness |
| **1 — typo** | 1–2 char insert/delete/substitute/transpose | honest data-entry error |
| **2 — structural** | particle drop/add/reorder, token reorder, given/family swap, dropped middle name | normal cross-cultural handling that breaks naive matching |
| **3 — adversarial** | homoglyph / visually-similar substitution, cross-script mixing, vowel manipulation, name splitting | deliberate evasion |

**Reporting:** for each tier, generate variants of held-out entities, screen them, and measure **recall at a fixed ≤1% FP** vs a `rapidfuzz`-only baseline → **recall + lift per tier**. Also triangulate with a held-out slice of **genuine** aliases (real, not synthetic) reported separately.

**Ethics (ADR-0001):** the generator is **internal-only** — used by `eval/`, never exposed by `api/` or shipped as a runnable tool. The README publishes tier definitions, methodology, metrics, and a few **low-risk illustrative examples**, and states the withholding is deliberate. Concepts: [`Adversarial-Benchmark-Tiers`](../../../The%20Dome/MIRSAD/Concepts/Adversarial-Benchmark-Tiers.md), [`0001-withhold-adversarial-generator`](../../../The%20Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md).

## 12. Evaluation & reporting (`eval/`)

Metrics, all reproducible from a script:
- **Recall @ ≤1% FP** on the entity-disjoint real-alias test set, with the **full recall-vs-FP curve**.
- **Adversarial recall lift per tier** vs the `rapidfuzz` baseline at matched FP.
- **Blocking recall** (candidate-gen retention).
- **Latency** per single-name screen (report distribution; target <50 ms, not hardened).

Charts (matplotlib/plotly) are written to `eval/` and embedded in the README: the recall-vs-FP curve, the per-tier lift bar chart, and the latency histogram.

## 13. API & dashboard

**FastAPI (`api/`):** `POST /screen`
- Request (Pydantic): `{ name: str, dob?: str, nationality?: str, gender?: str, limit?: int }`
- Response: `{ matches: [{ entity_id, name, source_list, score, band, reason }], latency_ms }`
- Thin — imports `match/`; no logic in the endpoint. Auto-docs at `/docs`.

**Streamlit (`ui/`):** the analyst dashboard
- Search box (name + optional DOB/nationality/gender) → ranked matches with confidence **band**, the **reason** (top SHAP contributors + which rules fired), and source list.
- **Accept / dismiss** buttons (analyst review) that log the decision with timestamp.
- A **Benchmark** tab rendering the eval charts.
- Model/index loaded once via `@st.cache_resource`. This view is the demo GIF.

## 14. Testing strategy

TDD throughout (superpowers `test-driven-development`):
- Unit tests for each normalization function (the skill ships with its own tests).
- Unit tests for each feature function (known inputs → expected scores).
- Blocking-recall test on a labeled mini-set.
- Scorer calibration + "beats baseline" assertion on the held-out split.
- Adversarial-transform tests (each tier produces the expected class of variant).
- The full eval is reproducible from one script.

## 15. Tech stack

Python 3.11 · `lxml` · `rapidfuzz` · `jellyfish` / `abydos` · `scikit-learn` · `shap` · `pandas` · `matplotlib` / `plotly` · `fastapi` · `streamlit` · `pytest`. Environment via `uv` or `venv` + `requirements.txt`/`pyproject.toml`.

## 16. Definition of done (Pass 1)

- [ ] Ingests OFAC SDN + UN Consolidated; normalized individual records with aliases + structured fields; counts reported.
- [ ] Deterministic, tested Arabic/Latin normalization; `arabic-text-normalization` skill extracted.
- [ ] Blocking candidate generation; blocking recall reported.
- [ ] Calibrated learned fusion scorer with SHAP rationale; **beats the `rapidfuzz` baseline** on the entity-disjoint test, or honest null reported.
- [ ] Recall-vs-FP curve + recall @ ≤1% FP.
- [ ] Adversarial benchmark: recall + lift per tier (Tier 0–3); genuine-alias slice reported separately; generator withheld.
- [ ] Latency distribution reported (<50 ms target).
- [ ] FastAPI `POST /screen` + Streamlit analyst dashboard (search, reasons, accept/dismiss, benchmark tab).
- [ ] Charts generated; README polished via `readme-writer`, leading with the defensible claim.

## 17. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Aka pairs too thin for a learned model | Augment + **report** the fraction; lean on rules/phonetics baseline; logistic regression is low-data-friendly. |
| "Grading your own homework" (synthetic adversarial) | Ground transforms in documented typologies **and** report the genuine-alias slice separately. |
| Leakage inflating numbers | Entity-disjoint split, enforced mechanically and tested. |
| Blocker silently drops true matches | Report blocking recall as a first-class metric; test it. |
| Learned scorer doesn't beat baseline | Report the honest null (ADR-0003) — still a valid, defensible result. |
| Scope creep into Pass 2 | Siamese model / graph / latency hardening are explicitly out of scope here. |

## 18. Pass 2 (out of scope — noted for the upgrade path)

Deep **Siamese similarity encoder** (`sentence-transformers`, contrastive/triplet loss) added as **one more feature** into the same fused scorer; latency hardening to a firm <50 ms; entity **graph view**; optional ISO 20022 parsing; drift monitoring. The Pass-1 scoring/eval harness is designed so these slot in without rework.

## 19. References

- Brief: [`01-Mozn-MIRSAD.md`](../../../briefs/01-Mozn-MIRSAD.md)
- Vault hub: [`MIRSAD-MOC`](../../../The%20Dome/MIRSAD/MIRSAD-MOC.md)
- ADRs: [`0001-withhold-adversarial-generator`](../../../The%20Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md) · [`0002-hybrid-scoring-over-single-method`](../../../The%20Dome/MIRSAD/Decisions/0002-hybrid-scoring-over-single-method.md) · [`0003-keep-deterministic-baseline`](../../../The%20Dome/MIRSAD/Decisions/0003-keep-deterministic-baseline.md)
- Evaluation discipline: [`Evaluation-Rigor-101`](../../../The%20Dome/Shared-Foundations/Evaluation-Rigor-101.md)
