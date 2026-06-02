from ingest import load_entities


def test_load_merges_sources_and_normalizes():
    entities = load_entities(ofac_path="tests/fixtures/ofac_sample.xml",
                             un_path="tests/fixtures/un_sample.xml")
    assert len(entities) == 10
    assert {e.source_list for e in entities} == {"OFAC", "UN"}
    for e in entities:
        for a in e.aliases:
            assert a.normalized == a.normalized.strip()
            assert a.script in {"arabic", "latin", "mixed", "other"}


def test_arabic_name_is_captured_and_normalized():
    # Pure-Arabic names come from the UN list's NAME_ORIGINAL_SCRIPT field
    entities = load_entities(un_path="tests/fixtures/un_sample.xml")
    arabic = [a for e in entities for a in e.aliases if a.script == "arabic"]
    assert arabic, "UN fixture should yield at least one Arabic-script name"
    # normalization ran: no Arabic tanwin diacritic survives
    assert all("ً" not in a.normalized for a in arabic)
