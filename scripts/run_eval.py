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

    # rank-1 recall (does the TRUE entity rank #1 among candidates?) — discriminating; shows the learned lift
    adv_learned = adversarial_recall(test, scorer.score, max_entities=500, seed=0, top_k=1)
    adv_base = adversarial_recall(test, baseline_score, max_entities=500, seed=0, top_k=1)
    print("Adversarial recall @ rank-1 by tier (learned vs baseline):")
    for t in sorted(adv_learned):
        print(f"  Tier {t} [{TIER_SOURCES[t]}]: learned={adv_learned[t]:.3f} baseline={adv_base[t]:.3f}")
    # top-5 retrieval recall (would the analyst see it at review depth 5?) — robust, reported for context
    ret5 = adversarial_recall(test, scorer.score, max_entities=500, seed=0, top_k=5)
    print("Retrieval recall @ top-5 (analyst review depth):", {t: round(v, 3) for t, v in ret5.items()})

    scr = Screener(ents, scorer, build_blocker(ents))
    lat = measure_latency(scr, ["mohammed salah", "osama bin laden", "ali hassan", "ibrahim", "yusuf"])
    print(f"Latency/screen  median={lat['median_ms']:.1f}ms  p95={lat['p95_ms']:.1f}ms")

    plot_roc({"learned": roc_points(learned, ty), "baseline": roc_points(base, ty)},
             "eval/figures/recall_vs_fp.png")
    plot_tier_lift(adv_learned, adv_base, "eval/figures/adversarial_lift.png")
    print("charts -> eval/figures/")

if __name__ == "__main__":
    main()
