# tests/test_baseline.py
from match.baseline import baseline_score

def test_baseline_in_unit_range():
    assert 0.0 <= baseline_score("a", "b") <= 1.0

def test_baseline_orders_match_above_nonmatch():
    assert baseline_score("osama bin laden", "usama bin ladin") > \
           baseline_score("osama bin laden", "zhang wei")
