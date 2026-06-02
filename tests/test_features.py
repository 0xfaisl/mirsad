# tests/test_features.py
from match.features import feature_vector, FEATURE_NAMES

def test_vector_length_matches_names():
    v = feature_vector("osama bin laden", "usama bin ladin")
    assert len(v) == len(FEATURE_NAMES)
    assert all(0.0 <= x <= 1.0 for x in v)

def test_identical_names_score_high():
    v = feature_vector("ahmad mansour", "ahmad mansour")
    assert min(v) > 0.9

def test_unrelated_names_score_low():
    same = feature_vector("ahmad mansour", "ahmad mansour")
    diff = feature_vector("ahmad mansour", "zhang wei")
    assert sum(diff) < sum(same)
