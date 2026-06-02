from eval.calibration import isotonic_calibrate


def test_isotonic_returns_monotone_mapping():
    train_s = [0.1, 0.4, 0.35, 0.8, 0.9, 0.6]
    train_y = [0, 0, 0, 1, 1, 1]
    cal = isotonic_calibrate(train_s, train_y)
    out = [cal(s) for s in [0.1, 0.5, 0.9]]
    assert all(0.0 <= o <= 1.0 for o in out)
    assert out[0] <= out[1] <= out[2]
