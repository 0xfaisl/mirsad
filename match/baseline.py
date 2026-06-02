# match/baseline.py
from rapidfuzz import fuzz

def baseline_score(a: str, b: str) -> float:
    """Naive fuzzy reference: token-set ratio. The bar the learned model must clear."""
    return fuzz.token_set_ratio(a, b) / 100.0
