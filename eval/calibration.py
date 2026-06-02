from sklearn.isotonic import IsotonicRegression


def isotonic_calibrate(train_scores, train_labels):
    """Fit isotonic regression score->prob; return a callable mapping one score to a calibrated prob."""
    ir = IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0)
    ir.fit(list(train_scores), list(train_labels))
    return lambda s: float(ir.predict([s])[0])
