# MIRSAD — Architecture

> The engineering design doc. **Status: Phase 0 — design only, no code yet.** Numeric targets are commitments to design *toward*, tuned to what's actually achieved during the build. The deep "why" for every concept named here lives in the vault — see the cross-links (relative markdown paths into `../The Dome/MIRSAD/`).

## 1. System overview — the three layers

MIRSAD is a screening service built as three layers. A name enters; a ranked list of matches with human-readable reasons exits.

```
            ┌──────────────────────────────────────────────────────────────┐
            │  LAYER A — Normalization & Candidate Generation               │
 name in ──►│  normalize (Arabic/Latin) ──► blocking / candidate generation │
            └───────────────────────────────┬──────────────────────────────┘
                                            │ candidate shortlist (~tens)
            ┌───────────────────────────────▼──────────────────────────────┐
            │  LAYER B — Hybrid Scoring                                     │
            │  rules + phonetic + edit-distance + learned Siamese           │
            │  + structured tie-breakers (DOB, nationality)  ──► calibrated │
            └───────────────────────────────┬──────────────────────────────┘
                                            │ scored, calibrated matches
            ┌───────────────────────────────▼──────────────────────────────┐
            │  LAYER C — Explainability & Analyst Review                    │
            │  "which rule fired" + phonetic bridge + SHAP(learned)         │
            │  + confidence band ──► one rationale ──► analyst accept/dismiss│
            └──────────────────────────────────────────────────────────────┘
```

## 2. Data flow (name in → analyst review)

1. **Ingest** (`ingest/`). Parse OFAC/UN/EU/OFSI sanctions **XML** with `lxml` into normalized entity records. Each entity has a stable ID and one or more `aka` (alias) records carrying a **strong/weak** type — weak akas are the fuzzy variants used downstream for training and evaluation.
2. **Normalize** (`normalize/`). Run the *same* deterministic normalizer on every list entity (at ingest) and every incoming query (at screen time): strip diacritics; unify alef/hamza/taa-marbuta/yaa forms; handle Al/Bin/Bint/Abu/Ibn particles and theophoric compounds (عبدالله); fold toward a consistent transliteration so cross-script names share a space; emit a canonical form, a sorted token set, and particle metadata. → [Normalization & Particles](../../The%20Dome/MIRSAD/Concepts/Name-Normalization-and-Particles.md) · [Cross-script matching](../../The%20Dome/MIRSAD/Concepts/Transliteration-and-Cross-Script-Matching.md)
3. **Block / candidate-gen** (`match/`). Build a block index over normalized entities (phonetic-key blocking + character n-gram blocking, multi-pass, unioned). At query time, retrieve only entities sharing a blocking key — a shortlist of tens, not all ~15k. → [Blocking & Candidate Generation](../../The%20Dome/MIRSAD/Concepts/Blocking-and-Candidate-Generation.md)
4. **Hybrid score** (`match/`). For each candidate, compute features from each method — rules, Arabic-adapted phonetics, edit-distance/Jaro-Winkler (on normalized forms), and the learned Siamese cosine — plus structured tie-breakers where present (DOB, nationality). Combine into one **calibrated** match probability; threshold chosen on the recall-vs-FP curve. → [Hybrid Scoring](../../The%20Dome/MIRSAD/Concepts/Hybrid-Scoring.md) · [Siamese encoders](../../The%20Dome/MIRSAD/Concepts/Siamese-Encoders-and-Contrastive-Loss.md)
5. **Explain** (`match/`). Each scorer emits a reason token; SHAP attributes the learned component's contribution; fuse into one human-readable rationale + a calibrated confidence band. → [Explainability — Rules & SHAP](../../The%20Dome/MIRSAD/Concepts/Explainability-Rules-and-SHAP.md)
6. **Serve & review** (`api/`, `ui/`). FastAPI returns ranked matches with rationales; the Streamlit dashboard lets an analyst search, see *why*, and accept/dismiss. Both layers stay thin — logic lives in `match/`.

## 3. Hybrid scoring detail

No single method survives the whole evasion spectrum, so all four signal families are blended (see [ADR-0002](../../The%20Dome/MIRSAD/Decisions/0002-hybrid-scoring-over-single-method.md)):

| Signal | Catches | Blind to |
|---|---|---|
| Rules (particle/transliteration folds) | Known structured variation | Anything not enumerated |
| Phonetic (`abydos`/`jellyfish`, Arabic-adapted) | Sound-equivalent + cross-script-via-sound | Over-groups unrelated names |
| Edit-distance (`rapidfuzz`) | Honest typos, transpositions | Cross-script, phonetic equivalence |
| Learned Siamese (`sentence-transformers`) | The long tail no rule enumerates | Opaque; needs data; can overfit |
| Structured (DOB, nationality) | Disambiguates same-name people | Often missing |

The learned encoder is fine-tuned on a multilingual base with contrastive/triplet loss; positives are alias pairs, negatives are sampled unrelated entities, augmented to a usable size with the **final pair count reported honestly**. The combined score is calibrated so the analyst-facing confidence band means something.

## 4. Adversarial benchmark design

A red-team generator (`adversarial/`) produces evasive variants across four tiers, grounded in cited Wolfsberg/FATF/OFAC typologies → [Adversarial Benchmark Tiers](../../The%20Dome/MIRSAD/Concepts/Adversarial-Benchmark-Tiers.md):

- **Tier 0** clean transliteration variant · **Tier 1** 1–2 char typo · **Tier 2** structural (particle drop/reorder, token swap, dropped middle name) · **Tier 3** deliberate adversarial (homoglyph, cross-script mixing, vowel manipulation, name splitting).

`eval/` reports, **per tier**, recall *at the fixed ≤ 1% FP operating point* and the **lift over the naive `rapidfuzz`-only baseline**, plus a separate result on **genuine sanctions-list aliases** (real, not synthetic). The generator is **internal-only and never served** — dual-use restraint, see [ADR-0001](../../The%20Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md).

## 5. Blocking strategy

Multi-pass blocking: phonetic-key blocking groups sound-alike variants ("Mohammed"/"Muhammad"); character n-gram blocking is robust to single typos; results are unioned for higher blocker recall at a modest candidate-size cost. **Blocker recall is reported separately** because anything the blocker drops is an unrecoverable miss — it caps total system recall. `recordlinkage` at prototype scale; `splink` noted for larger scale. → [Blocking & Candidate Generation](../../The%20Dome/MIRSAD/Concepts/Blocking-and-Candidate-Generation.md)

## 6. Definition of done (numeric targets)

- **Recall ≥ 0.95 @ ≤ 1% FP** on a held-out, **entity-disjoint** split → [Recall@FP](../../The%20Dome/MIRSAD/Concepts/Recall-at-Fixed-FP.md) · [Entity-disjoint splits](../../The%20Dome/MIRSAD/Concepts/Entity-Disjoint-Splits.md). Report the **full curve**, not one point.
- **Adversarial recall lift** vs the `rapidfuzz` baseline, per tier, at matched FP.
- **< 50 ms** per single-name screen at the operating point.
- The **learned model beats the rules+phonetics baseline** on the held-out split, or the **honest null** is reported → [ADR-0003](../../The%20Dome/MIRSAD/Decisions/0003-keep-deterministic-baseline.md).
- **Blocker recall** and candidate-set reduction ratio reported as first-class metrics.

## 7. Open datasets

- **OFAC SDN** advanced XML (`sdn_advanced.xml`) + consolidated non-SDN list — parse `aka` strong/weak. ~10–15k entities.
- **UN Consolidated List** XML.
- **EU Consolidated** + **UK OFSI** structured downloads — also a cross-jurisdiction romanization stress test.
- **PEP** — simulated for the prototype; production swaps in a commercial feed.

All open; no bank data, no NDA. Raw downloads are gitignored under `data/`. Full annotated source list: [Resources](../../The%20Dome/MIRSAD/Self-Study/Resources.md).

## See also

Project hub and all concept notes: [MIRSAD-MOC](../../The%20Dome/MIRSAD/MIRSAD-MOC.md). Project rules: [`../CLAUDE.md`](../CLAUDE.md).
