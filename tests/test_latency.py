from match.screen import Screener
from eval.latency import measure_latency


def test_latency_reports_stats():
    s = Screener.build(ofac_path="tests/fixtures/ofac_sample.xml",
                       un_path="tests/fixtures/un_sample.xml")
    stats = measure_latency(s, ["mohammed", "osama bin laden", "ali"])
    assert stats["n"] == 3
    assert stats["median_ms"] >= 0 and stats["p95_ms"] >= stats["median_ms"]
