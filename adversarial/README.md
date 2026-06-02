# adversarial

> ⚠️ **INTERNAL-ONLY, runnable body withheld by design.** This module is a dual-use red-team harness: a tool that reliably disguises a sanctioned name is, functionally, a sanctions-evasion cookbook. It is **never** exposed through `api/` or `ui/`, and the working generator is **withheld from publication**. We publish the tier definitions, methodology, and metrics only. See [ADR-0001](../../The%20Dome/MIRSAD/Decisions/0001-withhold-adversarial-generator.md).

## Responsibility
Generates evasive name variants across four difficulty tiers (clean → typo → structural → deliberate adversarial), grounded in cited Wolfsberg/FATF/OFAC typologies, purely to build adversarial **test sets** for `eval/`.

## What ships, and what does not
- `generator.py` — **published**: the call interface (`generate_variant`) plus `TIER_SOURCES` (the tier definitions and their cited typologies). The runnable transforms are not here.
- `_evasion_impl.py` — **withheld**: the working transforms (homoglyph maps, particle/token manipulation, adversarial splitting). Gitignored, local-only. When present, `generator.py` delegates to it so `eval/` runs; in the public repository it is absent and `generate_variant` raises by design.

## Depends on
- `normalize/` (operates on normalized names).
- Consumed by: `eval/` **only**. Concept: [Adversarial Benchmark Tiers](../../The%20Dome/MIRSAD/Concepts/Adversarial-Benchmark-Tiers.md).
