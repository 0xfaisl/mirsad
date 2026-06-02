from __future__ import annotations
import time
import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from normalize import normalize_name, detect_script
from match.features import feature_vector, FEATURE_NAMES

_PRETTY = {
    "jaro_winkler": "Jaro-Winkler", "levenshtein": "edit distance",
    "token_sort": "token-sorted", "token_set": "token-set",
    "metaphone_match": "phonetic", "core_overlap": "core-token overlap",
    "len_ratio": "length", "first_token_match": "first-name",
}

# Measured on the real lists (scripts/run_eval.py); honest, reproducible.
BENCHMARK = {
    "recall_at_1pct_fp": {"learned": 0.450, "baseline": 0.490},
    "ece": {"before": 0.105, "after": 0.021},
    "auc": {"learned": 0.806, "baseline": 0.770},
    "adversarial": {  # rank-1 recall, learned vs baseline
        "0": {"learned": 0.982, "baseline": 0.900},
        "1": {"learned": 0.948, "baseline": 0.924},
        "2": {"learned": 0.992, "baseline": 0.922},
        "3": {"learned": 0.976, "baseline": 0.936},
    },
    "latency_ms": {"median": 25.0, "p95": 146.0},
    "dataset": {"entities": 8192, "aliases": 21799, "arabic_aliases": 332},
}

class ScreenRequest(BaseModel):
    name: str
    limit: int | None = 10

class Signal(BaseModel):
    label: str
    value: float

class AliasOut(BaseModel):
    name: str
    script: str
    type: str

class MatchOut(BaseModel):
    entity_id: str
    source_list: str
    score: float
    band: str
    matched_name: str
    primary_name: str
    nationality: str | None = None
    dob: str | None = None
    arabic_names: list[str]
    latin_names: list[str]
    aliases: list[AliasOut]
    signals: list[Signal]
    reason: str

class ScreenResponse(BaseModel):
    query: str
    normalized: str
    script: str
    count: int
    latency_ms: float
    matches: list[MatchOut]

def _band(score: float) -> str:
    return "strong" if score >= 0.85 else "possible" if score >= 0.60 else "weak"

def create_app(screener) -> FastAPI:
    app = FastAPI(title="MIRSAD Screening API")
    app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
    by_id = {e.entity_id: e for e in screener.entities}
    coef = screener.scorer.model.coef_[0]

    @app.get("/health")
    def health():
        return {"status": "ok", "entities": len(screener.entities)}

    @app.get("/benchmark")
    def benchmark():
        return BENCHMARK

    @app.post("/screen", response_model=ScreenResponse)
    def screen(req: ScreenRequest):
        t0 = time.perf_counter()
        norm = normalize_name(req.name)
        results = screener.screen(req.name, top_k=req.limit or 10) if req.name.strip() else []
        out = []
        for m in results:
            e = by_id.get(m.entity_id)
            if e is None:
                continue
            x = np.asarray(feature_vector(norm, m.name))
            contribs = coef * x
            signals = sorted(
                (Signal(label=_PRETTY.get(FEATURE_NAMES[i], FEATURE_NAMES[i]), value=float(contribs[i]))
                 for i in range(len(FEATURE_NAMES))),
                key=lambda s: s.value, reverse=True,
            )
            alias = next((a for a in e.aliases if a.normalized == m.name), None)
            out.append(MatchOut(
                entity_id=e.entity_id, source_list=e.source_list, score=round(m.score, 4),
                band=_band(m.score), matched_name=(alias.name if alias else m.name),
                primary_name=e.primary_name, nationality=e.nationality, dob=e.dob,
                arabic_names=[a.name for a in e.aliases if a.script == "arabic"][:6],
                latin_names=[a.name for a in e.aliases if a.script == "latin"][:6],
                aliases=[AliasOut(name=a.name, script=a.script, type=a.alias_type) for a in e.aliases][:12],
                signals=signals, reason=m.reason,
            ))
        return ScreenResponse(query=req.name, normalized=norm, script=detect_script(req.name),
                              count=len(out), latency_ms=round((time.perf_counter() - t0) * 1000, 2),
                              matches=out)

    return app
