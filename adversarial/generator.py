"""Adversarial name-variant generator — PUBLISHED INTERFACE, runnable body WITHHELD.

This module is intentionally a thin, public-safe shell. MIRSAD's red-team generator is
dual-use: a tool that reliably disguises a sanctioned name is, functionally, a
sanctions-evasion cookbook. Per ADR-0001 we publish the tier *methodology* and the
*metrics*, but deliberately do NOT ship the runnable generator.

What is published here: the tier definitions and their cited typology sources
(`TIER_SOURCES`), and the call interface (`generate_variant`).

What is withheld: the working transforms (homoglyph maps, particle/token manipulation,
adversarial splitting). They live in a gitignored, local-only drop-in
(`adversarial/_evasion_impl.py`) that is absent from the public repository. When the
drop-in is present, `generate_variant` delegates to it so the internal evaluation
harness in `eval/` runs as normal; when it is absent, `generate_variant` raises.

See: The Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md
"""

# Tier methodology is safe to publish: each tier maps to a documented, public typology.
TIER_SOURCES = {
    0: "legitimate transliteration variants (OFAC alias practice)",
    1: "honest data-entry typos (1-2 char edits)",
    2: "structural evasion: particle/token manipulation (Wolfsberg/FATF name-matching typologies)",
    3: "deliberate adversarial: homoglyph/vowel/splitting (OFAC alias-obfuscation observations)",
}

try:
    # Local-only implementation drop-in. Gitignored; absent in the public repository
    # by design (ADR-0001), so this import fails there and the generator is inert.
    from ._evasion_impl import generate_variant as _impl
except ImportError:  # pragma: no cover - the withheld public-repo path
    _impl = None


def generate_variant(name: str, tier: int, rng) -> str:
    """Apply the Tier-`tier` evasion transform to `name` (operates on normalized Latin).

    Functional only when the withheld implementation drop-in is present locally.
    In the public repository this raises by design (ADR-0001): the methodology and
    metrics are published, the runnable evasion generator is not.
    """
    if _impl is None:
        raise NotImplementedError(
            "The adversarial variant generator is withheld from publication (ADR-0001). "
            "MIRSAD publishes the tier methodology and the evaluation metrics; the "
            "runnable evasion generator is an internal-only harness and is not shipped."
        )
    return _impl(name, tier, rng)
