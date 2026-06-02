# match/pairs.py
import random
from itertools import combinations
from match.blocking import build_blocker

def split_entities(entities, test_frac: float = 0.2, seed: int = 0):
    es = list(entities)
    random.Random(seed).shuffle(es)
    n_test = int(len(es) * test_frac)
    return es[n_test:], es[:n_test]  # (train, test)

def build_positive_pairs(entities):
    pos = []
    for e in entities:
        forms = sorted({a.normalized for a in e.aliases if a.normalized})
        for a, b in combinations(forms, 2):
            pos.append((a, b, 1, e.entity_id))
    return pos

def build_negative_pairs(entities, max_per_entity: int = 5, n_random: int = 2, seed: int = 0):
    rng = random.Random(seed)
    blocker = build_blocker(entities)
    all_names = [(e.entity_id, a.normalized) for e in entities for a in e.aliases if a.normalized]
    neg = []
    for e in entities:
        forms = [a.normalized for a in e.aliases if a.normalized]
        if not forms:
            continue
        q = forms[0]
        # sorted() makes negative selection deterministic — blocker.candidates returns a
        # set, whose iteration order varies under hash randomization across runs.
        others = sorted(k for k in blocker.candidates(q) if blocker.keys[k][0] != e.entity_id)
        rng.shuffle(others)
        for key in others[:max_per_entity]:
            neg.append((q, blocker.keys[key][1], 0, e.entity_id))
        pool = [n for (eid, n) in all_names if eid != e.entity_id]
        for name in rng.sample(pool, min(n_random, len(pool))):
            neg.append((q, name, 0, e.entity_id))
    return neg

def make_dataset(entities, seed: int = 0):
    return build_positive_pairs(entities) + build_negative_pairs(entities, seed=seed)
