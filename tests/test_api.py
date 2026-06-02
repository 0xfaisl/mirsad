from fastapi.testclient import TestClient
from match.screen import Screener
from api.service import create_app

# small fixture-built screener (fast); the test app is created once
SCREENER = Screener.build(ofac_path="tests/fixtures/ofac_sample.xml",
                          un_path="tests/fixtures/un_sample.xml")
client = TestClient(create_app(SCREENER))

def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"

def test_screen_returns_enriched_matches():
    r = client.post("/screen", json={"name": "Mousa Mohammed ABU MARZOOK", "limit": 5})
    assert r.status_code == 200
    body = r.json()
    assert body["query"] == "Mousa Mohammed ABU MARZOOK"
    assert body["count"] >= 1
    m = body["matches"][0]
    for key in ("entity_id", "source_list", "score", "band", "matched_name",
                "primary_name", "aliases", "signals", "reason"):
        assert key in m
    assert 0.0 <= m["score"] <= 1.0
    assert m["band"] in ("strong", "possible", "weak")
    assert len(m["signals"]) >= 1 and all({"label", "value"} <= set(s) for s in m["signals"])
    assert any("marzook" in m["matched_name"].lower() or "marzook" in m["primary_name"].lower()
               for m in body["matches"])

def test_screen_empty_name_is_ok():
    r = client.post("/screen", json={"name": ""})
    assert r.status_code == 200 and r.json()["count"] == 0

def test_benchmark():
    r = client.get("/benchmark")
    assert r.status_code == 200
    b = r.json()
    assert "recall_at_1pct_fp" in b and "adversarial" in b and "latency_ms" in b
