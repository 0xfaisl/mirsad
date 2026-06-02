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
