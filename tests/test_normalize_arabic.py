# tests/test_normalize_arabic.py
from normalize.arabic import normalize_arabic

def test_strips_diacritics():
    assert normalize_arabic("مُحَمَّد") == "محمد"

def test_unifies_alef_variants():
    assert normalize_arabic("أحمد") == "احمد"
    assert normalize_arabic("إبراهيم") == "ابراهيم"

def test_taa_marbuta_to_haa():
    assert normalize_arabic("فاطمة") == "فاطمه"

def test_collapses_whitespace_and_tatweel():
    assert normalize_arabic("عبـــدالله   بن") == "عبدالله بن"
