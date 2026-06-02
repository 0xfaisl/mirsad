# ingest

**Status:** Built (Plan 1). Parses the real OFAC SDN + UN Consolidated lists; unit-tested against real fixtures.

## Responsibility
Turns vendor-shaped sanctions XML into clean internal **entity records** (individuals) — each with a stable ID, primary name, typed aliases, and structured fields — then attaches normalization.

## Shipped contents
- `models.py` — `Entity` and `Alias` dataclasses (`Alias` carries `name`, `alias_type`, `script`, `normalized`).
- `ofac.py` — `parse_ofac(path)`: OFAC `sdn.xml` (live namespace `sanctionslistservice.ofac.treas.gov/...`, **not** the stale `tempuri.org`) → individuals + akas (strong/weak), nationality, DOB.
- `un.py` — `parse_un(path)`: UN `consolidated.xml` → individuals + aliases (Good→strong / Low→weak) + the pure-Arabic `NAME_ORIGINAL_SCRIPT` name + nationality/DOB.
- `__init__.py` — `load_entities(ofac_path, un_path)`: merges sources and attaches `script` + `normalized` to every alias via `normalize/`.

On the real lists: **~8,192 individuals, ~21,800 aliases (~2,900 weak, ~332 Arabic-script)**. Arabic names come from the UN `NAME_ORIGINAL_SCRIPT` field — OFAC carries none.

## Deferred to Plan 2
- `Entity.gender` is modeled but not yet populated (both lists carry it; the matcher's structured tie-breakers will want it).
- Splitting UN `Latin (Arabic)` aliases into separate Latin + Arabic aliases — genuine cross-script positive pairs for the matcher.

## Depends on / feeds
- `data/` (cached raw XML), `lxml`, `normalize/`.
- Feeds `match/` and the entity-disjoint split in `eval/`. See [Entity-disjoint splits](../../The%20Dome/MIRSAD/Concepts/Entity-Disjoint-Splits.md).
