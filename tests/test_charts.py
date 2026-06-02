import os
from eval.charts import plot_roc, plot_tier_lift


def test_charts_write_png(tmp_path):
    roc = plot_roc({"learned": ([0, 0.5, 1], [0, 0.8, 1]), "baseline": ([0, 0.5, 1], [0, 0.6, 1])},
                   str(tmp_path / "roc.png"))
    lift = plot_tier_lift({0: 0.9, 1: 0.8, 2: 0.6, 3: 0.4}, {0: 0.85, 1: 0.7, 2: 0.5, 3: 0.3},
                          str(tmp_path / "lift.png"))
    assert os.path.exists(roc) and os.path.getsize(roc) > 0
    assert os.path.exists(lift) and os.path.getsize(lift) > 0
