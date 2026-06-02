# normalize

**Status:** Built (Plan 1). Deterministic, I/O-free, fully unit-tested.

## Responsibility
The canonicalization step run on every list name and every incoming query, so cross-script names share a space. Strips Arabic diacritics, unifies Arabic letter variants, folds Latin accents/case/punctuation, and offers optional connective-particle stripping.

## Shipped contents
- `arabic.py` — `normalize_arabic(text)`: NFKC → strip harakat/tatweel → unify آأإٱ→ا, ى→ي, ة→ه, ؤ→و, ئ→ي → collapse whitespace.
- `latin.py` — `normalize_latin(text)`: NFKD accent-fold → lowercase → punctuation/digits → space → collapse.
- `particles.py` — `strip_particles(name)`: drops connective particles (al/bin/ibn/bint/abu/abd…) to a "core tokens" form. Built + tested; wired into the matcher's features in **Plan 2**, not into the default `normalize_name`.
- `__init__.py` — `detect_script(text)` → `arabic | latin | mixed | other`, and `normalize_name(name)` which routes by detected script.

## Known limitations (Pass 1)
- **Mixed** (Latin+Arabic) names route through the Latin path, which keeps only the Latin content — a parenthetical Arabic component is dropped. Splitting `Latin (Arabic)` aliases into cross-script pairs is handled in **Plan 2** pair construction (where those pairs are used).
- Non-Arabic/Latin scripts (e.g. Cyrillic) pass through as `other` (lowercased only).

## Depends on / feeds
- No dependencies (pure stdlib `re` / `unicodedata`).
- Consumed by `ingest/` (attaches `script` + `normalized` to every alias) and by `match/` in Plan 2.
- Extracted as the reusable `arabic-text-normalization` skill (`../../skills/`).
- Concepts: [Normalization & Particles](../../The%20Dome/MIRSAD/Concepts/Name-Normalization-and-Particles.md) · [Cross-script matching](../../The%20Dome/MIRSAD/Concepts/Transliteration-and-Cross-Script-Matching.md).
