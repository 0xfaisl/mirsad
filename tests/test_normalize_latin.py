# tests/test_normalize_latin.py
from normalize.latin import normalize_latin

def test_lowercases_and_strips_accents():
    assert normalize_latin("Yúsûf") == "yusuf"

def test_drops_punctuation_to_spaces():
    assert normalize_latin("Al-Qaïd, M.") == "al qaid m"

def test_collapses_whitespace():
    assert normalize_latin("  Bin   Laden ") == "bin laden"
