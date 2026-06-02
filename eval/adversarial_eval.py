import random
from adversarial.generator import generate_variant
from match.blocking import build_blocker
from normalize import normalize_name


def adversarial_recall(entities, score_fn, tiers=(0, 1, 2, 3), top_k: int = 5,
                       seed: int = 0, max_entities: int | None = None):
    """For each entity, disguise its primary name at each tier, screen it against the full
    index, and record whether the true entity surfaces in the top-K. Returns {tier: recall}."""
    rng = random.Random(seed)
    blocker = build_blocker(entities)
    sample = entities if max_entities is None else entities[:max_entities]
    out = {}
    for tier in tiers:
        hits = total = 0
        for e in sample:
            base = e.aliases[0].normalized if e.aliases else ""
            if not base:
                continue
            q = normalize_name(generate_variant(base, tier, rng))
            scored = sorted(
                ((score_fn(q, blocker.keys[k][1]), blocker.keys[k][0]) for k in blocker.candidates(q)),
                reverse=True,
            )[:top_k]
            total += 1
            hits += 1 if e.entity_id in {eid for _, eid in scored} else 0
        out[tier] = hits / total if total else 0.0
    return out
