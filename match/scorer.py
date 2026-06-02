import numpy as np
from sklearn.linear_model import LogisticRegression
from match.features import feature_vector


class MatchScorer:
    """Logistic-regression fusion over the deterministic features."""

    def __init__(self):
        self.model: LogisticRegression | None = None

    def fit(self, pairs):
        X = np.array([feature_vector(a, b) for a, b, _, _ in pairs])
        y = np.array([label for _, _, label, _ in pairs])
        self.model = LogisticRegression(max_iter=1000, class_weight="balanced")
        self.model.fit(X, y)
        return self

    def score(self, a: str, b: str) -> float:
        if self.model is None:
            raise RuntimeError("scorer not fitted")
        x = np.array([feature_vector(a, b)])
        return float(self.model.predict_proba(x)[0, 1])
