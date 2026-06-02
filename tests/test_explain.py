from match.scorer import MatchScorer
from match.explain import explain_match
from tests.test_scorer import PAIRS


def test_reason_is_human_readable_string():
    s = MatchScorer().fit(PAIRS)
    reason = explain_match("ahmad mansour", "ahmad mansur", s)
    assert isinstance(reason, str) and reason
    assert any(tok in reason.lower() for tok in ["jaro", "token", "metaphone", "overlap", "match"])
