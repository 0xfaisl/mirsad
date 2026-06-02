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
    rec = adversarial_recall(ENTS, baseline_score, tiers=(0,), top_k=5, seed=0)
    assert rec[0] >= 0.5
