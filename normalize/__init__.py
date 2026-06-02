# normalize/__init__.py
from normalize.arabic import normalize_arabic
from normalize.latin import normalize_latin

__all__ = ["detect_script", "normalize_name", "normalize_arabic", "normalize_latin"]

def detect_script(text: str) -> str:
    has_arabic = any("؀" <= ch <= "ۿ" for ch in text)
    has_latin = any("a" <= ch.lower() <= "z" for ch in text)
    if has_arabic and has_latin:
        return "mixed"
    if has_arabic:
        return "arabic"
    if has_latin:
        return "latin"
    return "other"

def normalize_name(name: str) -> str:
    script = detect_script(name)
    if script == "arabic":
        return normalize_arabic(name)
    if script == "latin":
        return normalize_latin(name)
    if script == "mixed":
        return normalize_arabic(normalize_latin(name))
    return name.strip().lower()
