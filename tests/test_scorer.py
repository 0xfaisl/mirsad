import numpy as np
from match.scorer import MatchScorer

PAIRS = [
    ("ahmad mansour", "ahmad mansur", 1, "A"),
    ("osama bin laden", "usama bin ladin", 1, "B"),
    ("mohamed salah", "muhammad salah", 1, "C"),
    ("ahmad mansour", "zhang wei", 0, "A"),
    ("osama bin laden", "john smith", 0, "B"),
    ("mohamed salah", "pierre dubois", 0, "C"),
] * 4


def test_scores_are_probabilities():
    s = MatchScorer().fit(PAIRS)
    p = s.score("ahmad mansour", "ahmad mansur")
    assert 0.0 <= p <= 1.0


def test_match_scores_above_nonmatch():
    s = MatchScorer().fit(PAIRS)
    assert s.score("ahmad mansour", "ahmad mansur") > s.score("ahmad mansour", "zhang wei")
