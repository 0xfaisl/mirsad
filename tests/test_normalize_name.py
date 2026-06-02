# tests/test_normalize_name.py
from normalize import detect_script, normalize_name

def test_detect_script():
    assert detect_script("محمد") == "arabic"
    assert detect_script("Mohammed") == "latin"
    assert detect_script("محمد Ali") == "mixed"
    assert detect_script("12345") == "other"

def test_normalize_name_routes_by_script():
    assert normalize_name("أحمد") == "احمد"
    assert normalize_name("Yúsûf") == "yusuf"

def test_normalize_name_empty_safe():
    assert normalize_name("") == ""
