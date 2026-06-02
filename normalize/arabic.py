# normalize/arabic.py
import re
import unicodedata

# Combining marks only (U+0610-061A, 064B-065F, 0670, 06D6-06ED).
# Letters U+0620-064A are NOT in these ranges, so they survive.
_DIACRITICS = re.compile("[ؐ-ًؚ-ٰٟۖ-ۭ]")
_TATWEEL = "ـ"

_LETTER_MAP = {
    "آ": "ا",  # آ -> ا
    "أ": "ا",  # أ -> ا
    "إ": "ا",  # إ -> ا
    "ٱ": "ا",  # ٱ -> ا
    "ى": "ي",  # ى -> ي
    "ة": "ه",  # ة -> ه
    "ؤ": "و",  # ؤ -> و
    "ئ": "ي",  # ئ -> ي
}

def strip_diacritics(text: str) -> str:
    return _DIACRITICS.sub("", text).replace(_TATWEEL, "")

def unify_letters(text: str) -> str:
    return "".join(_LETTER_MAP.get(ch, ch) for ch in text)

def normalize_arabic(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = strip_diacritics(text)
    text = unify_letters(text)
    return re.sub(r"\s+", " ", text).strip()
