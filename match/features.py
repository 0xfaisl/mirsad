# match/features.py
from rapidfuzz import fuzz
from rapidfuzz.distance import JaroWinkler
import jellyfish
from normalize.particles import strip_particles

FEATURE_NAMES = [
    "jaro_winkler", "levenshtein", "token_sort", "token_set",
    "metaphone_match", "core_overlap", "len_ratio", "first_token_match",
]

def _metaphone(s: str) -> str:
    try:
        return jellyfish.metaphone(s)
    except Exception:
        return ""

def _jaccard(a: set, b: set) -> float:
    if not a and not b:
        return 1.0
    return len(a & b) / len(a | b) if (a | b) else 0.0

def feature_vector(a: str, b: str) -> list[float]:
    ta, tb = a.split(), b.split()
    ma, mb = _metaphone(a), _metaphone(b)
    la, lb = max(len(a), 1), max(len(b), 1)
    return [
        JaroWinkler.normalized_similarity(a, b),
        fuzz.ratio(a, b) / 100.0,
        fuzz.token_sort_ratio(a, b) / 100.0,
        fuzz.token_set_ratio(a, b) / 100.0,
        1.0 if (ma and mb and ma == mb) else 0.0,
        _jaccard(set(strip_particles(a).split()), set(strip_particles(b).split())),
        min(la, lb) / max(la, lb),
        1.0 if (ta and tb and ta[0] == tb[0]) else 0.0,
    ]
