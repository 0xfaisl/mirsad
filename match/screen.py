from dataclasses import dataclass
from ingest import load_entities
from normalize import normalize_name
from match.blocking import build_blocker
from match.pairs import split_entities, make_dataset
from match.scorer import MatchScorer
from match.explain import explain_match


@dataclass
class Match:
    entity_id: str
    name: str
    score: float
    reason: str


class Screener:
    def __init__(self, entities, scorer: MatchScorer, blocker):
        self.entities = entities
        self.scorer = scorer
        self.blocker = blocker

    @classmethod
    def build(cls, ofac_path=None, un_path=None, seed: int = 0):
        entities = load_entities(ofac_path=ofac_path, un_path=un_path)
        train, _ = split_entities(entities, seed=seed)
        scorer = MatchScorer().fit(make_dataset(train, seed=seed))
        return cls(entities, scorer, build_blocker(entities))

    def screen(self, query: str, top_k: int = 10) -> list[Match]:
        q = normalize_name(query)
        best: dict[str, tuple[float, str]] = {}
        for key in self.blocker.candidates(q):
            eid, name = self.blocker.keys[key]
            sc = self.scorer.score(q, name)
            if sc > best.get(eid, (-1.0, ""))[0]:
                best[eid] = (sc, name)
        ranked = sorted(best.items(), key=lambda kv: kv[1][0], reverse=True)[:top_k]
        return [Match(eid, name, score, explain_match(q, name, self.scorer))
                for eid, (score, name) in ranked]
