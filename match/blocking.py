# match/blocking.py
from collections import defaultdict, Counter

def trigrams(s: str) -> set[str]:
    if not s:
        return set()
    s = f"  {s} "
    return {s[i:i + 3] for i in range(len(s) - 2)}

class Blocker:
    def __init__(self):
        self.index: dict[str, set[str]] = defaultdict(set)
        self.keys: dict[str, tuple[str, str]] = {}

    def add(self, key: str, entity_id: str, normalized: str) -> None:
        if not normalized:
            return
        self.keys[key] = (entity_id, normalized)
        for t in trigrams(normalized):
            self.index[t].add(key)

    def candidates(self, query_norm: str, min_shared: int = 2) -> set[str]:
        counts: Counter[str] = Counter()
        for t in trigrams(query_norm):
            for key in self.index[t]:
                counts[key] += 1
        return {k for k, c in counts.items() if c >= min_shared}

def build_blocker(entities) -> Blocker:
    b = Blocker()
    for e in entities:
        for i, a in enumerate(e.aliases):
            b.add(f"{e.entity_id}#{i}", e.entity_id, a.normalized)
    return b

def blocking_recall(entities, blocker: Blocker) -> float:
    hits = total = 0
    for e in entities:
        for a in e.aliases:
            if not a.normalized:
                continue
            total += 1
            cand_entities = {blocker.keys[k][0] for k in blocker.candidates(a.normalized)}
            hits += 1 if e.entity_id in cand_entities else 0
    return hits / total if total else 0.0
