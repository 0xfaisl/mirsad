from ingest.un import parse_un

FIXTURE = "tests/fixtures/un_sample.xml"


def test_parses_un_individuals():
    entities = parse_un(FIXTURE)
    assert len(entities) == 5
    assert all(e.source_list == "UN" for e in entities)
    assert all(e.primary_name.strip() for e in entities)
    assert all(e.entity_id.startswith("UN-") for e in entities)


def test_un_alias_quality_mapped():
    entities = parse_un(FIXTURE)
    types = {a.alias_type for e in entities for a in e.aliases}
    assert "primary" in types
    assert "weak" in types


def test_pins_known_entity():
    names = {e.primary_name for e in parse_un(FIXTURE)}
    assert "MOHAMED BELKALEM" in names


def test_captures_original_script_name():
    entities = parse_un(FIXTURE)
    names = {a.name for e in entities for a in e.aliases}
    assert "محمد بلكلام" in names  # NAME_ORIGINAL_SCRIPT captured as an alias
