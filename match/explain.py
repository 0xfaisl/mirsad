import numpy as np
import shap
from match.features import feature_vector, FEATURE_NAMES

_PRETTY = {
    "jaro_winkler": "Jaro-Winkler similarity",
    "levenshtein": "edit-distance ratio",
    "token_sort": "token-sorted match",
    "token_set": "token-set match",
    "metaphone_match": "phonetic (metaphone) match",
    "core_overlap": "core-token overlap",
    "len_ratio": "length similarity",
    "first_token_match": "first-name match",
}


def explain_match(a: str, b: str, scorer, top_k: int = 3) -> str:
    x = np.array([feature_vector(a, b)])
    bg = np.zeros((1, len(FEATURE_NAMES)))
    try:
        explainer = shap.LinearExplainer(scorer.model, bg)
        contribs = explainer.shap_values(x)[0]
    except Exception:
        # Linear fallback: for logistic regression, SHAP contribution == coef * feature value
        contribs = scorer.model.coef_[0] * x[0]
    order = np.argsort(contribs)[::-1]
    drivers = [
        f"{_PRETTY[FEATURE_NAMES[i]]} ({contribs[i]:+.2f})"
        for i in order[:top_k]
        if contribs[i] > 0
    ]
    if not drivers:
        return "Weak match: no strong supporting signal."
    return "Matched on " + "; ".join(drivers) + "."
