from ingest.ofac import parse_ofac

FIXTURE = "tests/fixtures/ofac_sample.xml"


def test_parses_individuals_with_names():
    entities = parse_ofac(FIXTURE)
    assert len(entities) == 5
    assert all(e.entity_type == "individual" for e in entities)
    assert all(e.primary_name.strip() for e in entities)
    assert all(e.entity_id.startswith("OFAC-") for e in entities)


def test_captures_weak_aliases():
    entities = parse_ofac(FIXTURE)
    types = {a.alias_type for e in entities for a in e.aliases}
    assert "primary" in types
    assert "weak" in types
    assert "strong" in types


def test_pins_known_entity():
    names = {e.primary_name for e in parse_ofac(FIXTURE)}
    assert "Mousa Mohammed ABU MARZOOK" in names
