import numpy as np
from sklearn.metrics import roc_curve


def recall_at_fp(scores, labels, fp_rate: float = 0.01):
    scores = np.asarray(scores, float)
    labels = np.asarray(labels, int)
    pos, neg = scores[labels == 1], scores[labels == 0]
    if len(pos) == 0 or len(neg) == 0:
        return 0.0, None
    thr = float(np.quantile(neg, 1.0 - fp_rate))
    return float((pos >= thr).mean()), thr


def roc_points(scores, labels):
    fpr, tpr, _ = roc_curve(labels, scores)
    return list(map(float, fpr)), list(map(float, tpr))


def expected_calibration_error(probs, labels, n_bins: int = 10):
    probs = np.asarray(probs, float)
    labels = np.asarray(labels, int)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        lo, hi = edges[i], edges[i + 1]
        m = (probs >= lo) & (probs < hi if i < n_bins - 1 else probs <= hi)
        if m.sum() == 0:
            continue
        ece += abs(probs[m].mean() - labels[m].mean()) * (m.sum() / len(probs))
    return float(ece)
