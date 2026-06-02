# tests/test_blocking.py
from match.blocking import trigrams, Blocker

def test_trigrams_basic():
    assert "abc" in trigrams("abc")
    assert trigrams("") == set()

def test_blocker_finds_similar_not_unrelated():
    b = Blocker()
    b.add("E1#0", "E1", "osama bin laden")
    b.add("E2#0", "E2", "zhang wei")
    cands = b.candidates("usama bin ladin")
    assert "E1#0" in cands
    assert "E2#0" not in cands
