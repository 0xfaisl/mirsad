# tests/test_pairs.py
from ingest import load_entities
from match.pairs import split_entities, build_positive_pairs, make_dataset

ENTS = load_entities(ofac_path="tests/fixtures/ofac_sample.xml",
                     un_path="tests/fixtures/un_sample.xml")

def test_split_is_entity_disjoint():
    train, test = split_entities(ENTS, test_frac=0.4, seed=1)
    train_ids = {e.entity_id for e in train}
    test_ids = {e.entity_id for e in test}
    assert train_ids.isdisjoint(test_ids)
    assert len(train) + len(test) == len(ENTS)

def test_positives_are_within_entity():
    pos = build_positive_pairs(ENTS)
    assert pos
    assert all(label == 1 for _, _, label, _ in pos)

def test_dataset_has_both_classes():
    rows = make_dataset(ENTS, seed=1)
    labels = {label for _, _, label, _ in rows}
    assert labels == {0, 1}
