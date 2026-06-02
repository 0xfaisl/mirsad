# data

**Status:** Phase 0 — no code yet.

## Responsibility
Downloads and caches the open sanctions/PEP source files (the machine-readable **XML**) and nothing else. Raw downloaded data is gitignored — this module owns *fetching and caching*, not parsing.

## Planned contents
- `download.py` — fetch OFAC SDN advanced XML, UN Consolidated XML, EU Consolidated + UK OFSI structured files; cache locally with a fetch date.
- `pep_sim/` — the *simulated* PEP list for the prototype (production swaps in a commercial feed).
- `.gitignore` — keep raw `*.xml` / `*.csv` out of version control.

## Depends on
- Nothing internal (it's the upstream-most module).
- External: the OFAC/UN/EU/OFSI public download endpoints. See [`../../The Dome/MIRSAD/Self-Study/Resources.md`](../../The%20Dome/MIRSAD/Self-Study/Resources.md) for exact URLs.
- Feeds: `ingest/`.
