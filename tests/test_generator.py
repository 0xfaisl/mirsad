import random
from adversarial.generator import generate_variant, TIER_SOURCES


def test_tier0_clean_variant_changes_common_name():
    v = generate_variant("mohammed salah", 0, random.Random(0))
    assert v != "mohammed salah" and "salah" in v


def test_tier1_typo_is_close_but_different():
    v = generate_variant("kareem bin salem", 1, random.Random(0))
    assert v != "kareem bin salem"
    assert abs(len(v) - len("kareem bin salem")) <= 2


def test_every_tier_has_a_cited_source():
    assert set(TIER_SOURCES) >= {0, 1, 2, 3}
    assert all(TIER_SOURCES[t] for t in TIER_SOURCES)


def test_tier2_structural_changes_token_structure():
    v = generate_variant("kareem bin salem", 2, random.Random(3))
    assert v != "kareem bin salem"
    assert set(v.split()) <= set("kareem bin salem".split())


def test_tier3_adversarial_changes_string():
    v = generate_variant("kareem bin salem", 3, random.Random(2))
    assert v != "kareem bin salem"


def test_deterministic_given_seed():
    a = generate_variant("mohammed salah", 1, random.Random(7))
    b = generate_variant("mohammed salah", 1, random.Random(7))
    assert a == b
