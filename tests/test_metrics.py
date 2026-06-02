import numpy as np
from eval.metrics import recall_at_fp, roc_points, expected_calibration_error

def test_recall_at_fp_perfect_separation():
    scores = [0.9, 0.8, 0.85, 0.1, 0.2, 0.15]
    labels = [1, 1, 1, 0, 0, 0]
    recall, thr = recall_at_fp(scores, labels, fp_rate=0.0)
    assert recall == 1.0

def test_roc_points_monotonic():
    fpr, tpr = roc_points([0.9, 0.1, 0.8, 0.2], [1, 0, 1, 0])
    assert fpr[0] == 0.0 and fpr[-1] == 1.0
    assert all(b >= a for a, b in zip(tpr, tpr[1:]))

def test_ece_zero_when_calibrated():
    probs = [0.0, 0.0, 1.0, 1.0]
    labels = [0, 0, 1, 1]
    assert expected_calibration_error(probs, labels) == 0.0
