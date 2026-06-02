from match.screen import Screener, Match

def test_screen_returns_ranked_matches_with_reasons():
    s = Screener.build(ofac_path="tests/fixtures/ofac_sample.xml",
                       un_path="tests/fixtures/un_sample.xml")
    results = s.screen("Mousa Mohammed ABU MARZOOK", top_k=5)
    assert results and isinstance(results[0], Match)
    assert results[0].score >= results[-1].score
    assert all(r.reason for r in results)
    assert any("MARZOOK".lower() in r.name.lower() for r in results)
