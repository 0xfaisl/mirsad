# MIRSAD Pass 1 — Plan 1: Data Foundation (ingest + normalize)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up MIRSAD's data layer — deterministic Arabic/Latin name normalization plus an ingest pipeline that turns the real OFAC SDN and UN Consolidated sanctions lists into clean, normalized individual records with aliases — and extract the reusable `arabic-text-normalization` skill.

**Architecture:** Two thin, single-purpose packages. `normalize/` is pure string functions (no I/O, fully unit-testable). `ingest/` parses the real sanctions XML (`lxml`) into `Entity`/`Alias` dataclasses and attaches normalized forms by calling `normalize/`. Raw XML is fetched by `data/download.py` and gitignored; tests run offline against small **real** fixtures committed to `tests/fixtures/`.

**Tech Stack:** Python 3.11, `lxml`, `requests`, `pytest`. (Matching/ML/serving libraries arrive in later plans.)

> **This is Plan 1 of 4** for MIRSAD Pass 1. See the [Pass-1 spec](../specs/2026-06-01-mirsad-pass1-design.md). Roadmap for Plans 2–4 is at the bottom.

> **Before you start:** branch off `main` — `git -C mirsad checkout -b feat/pass1-data-foundation`. Commit after every task (each task ends with a commit step).

---

## File structure (Plan 1)

| File | Responsibility |
|---|---|
| `pyproject.toml` | Deps + pytest config (`pythonpath = ["."]`). |
| `normalize/__init__.py` | Public API: `detect_script`, `normalize_name`. |
| `normalize/arabic.py` | Arabic normalization (diacritics, letter unification). |
| `normalize/latin.py` | Latin normalization (diacritics, case, punctuation). |
| `normalize/particles.py` | Name-particle handling (Al/Bin/Abu…). |
| `ingest/__init__.py` | `load_entities()` — parse + attach normalization. |
| `ingest/models.py` | `Entity`, `Alias` dataclasses. |
| `ingest/ofac.py` | Parse OFAC `sdn.xml` → `Entity` list. |
| `ingest/un.py` | Parse UN `consolidated.xml` → `Entity` list. |
| `data/download.py` | Fetch the real lists to `data/raw/` (gitignored). |
| `tests/…` | One test module per source file above. |
| `tests/fixtures/` | Small **real** XML slices (committed). |
| `skills/arabic-text-normalization/SKILL.md` | The extracted reusable skill. |

---

## Task 1: Project setup

**Files:**
- Create: `pyproject.toml`, `normalize/__init__.py`, `ingest/__init__.py`, `tests/__init__.py`, `tests/test_smoke.py`

- [ ] **Step 1: Write `pyproject.toml`**

```toml
[project]
name = "mirsad"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["lxml>=5.0", "requests>=2.31"]

[project.optional-dependencies]
dev = ["pytest>=8.0"]

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]
```

- [ ] **Step 2: Create empty package files**

Create `normalize/__init__.py`, `ingest/__init__.py`, `tests/__init__.py` (empty for now). The repo already has `normalize/README.md` and `ingest/README.md`; leave them.

- [ ] **Step 3: Write a smoke test**

```python
# tests/test_smoke.py
def test_python_and_imports():
    import lxml  # noqa: F401
    assert True
```

- [ ] **Step 4: Create the venv, install, run**

```bash
cd mirsad
python3.11 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
pytest tests/test_smoke.py -v
```
Expected: 1 passed.

- [ ] **Step 5: Commit**

```bash
git add pyproject.toml normalize/__init__.py ingest/__init__.py tests/
git commit -m "chore: project setup — pyproject, packages, smoke test"
```

---

## Task 2: Arabic normalization

**Files:**
- Create: `normalize/arabic.py`, `tests/test_normalize_arabic.py`

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_normalize_arabic.py
from normalize.arabic import normalize_arabic

def test_strips_diacritics():
    assert normalize_arabic("مُحَمَّد") == "محمد"

def test_unifies_alef_variants():
    assert normalize_arabic("أحمد") == "احمد"
    assert normalize_arabic("إبراهيم") == "ابراهيم"

def test_taa_marbuta_to_haa():
    assert normalize_arabic("فاطمة") == "فاطمه"

def test_collapses_whitespace_and_tatweel():
    assert normalize_arabic("عبـــدالله   بن") == "عبدالله بن"
```

- [ ] **Step 2: Run to verify failure**

Run: `pytest tests/test_normalize_arabic.py -v`
Expected: FAIL (`ModuleNotFoundError: normalize.arabic`).

- [ ] **Step 3: Implement**

```python
# normalize/arabic.py
import re
import unicodedata

# Combining marks only (U+0610-061A, 064B-065F, 0670, 06D6-06ED).
# Letters U+0620-064A are NOT in these ranges, so they survive.
_DIACRITICS = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]")
_TATWEEL = "ـ"

# Map orthographic variants to a single canonical letter
_LETTER_MAP = {
    "آ": "ا",  # آ -> ا
    "أ": "ا",  # أ -> ا
    "إ": "ا",  # إ -> ا
    "ٱ": "ا",  # ٱ -> ا
    "ى": "ي",  # ى -> ي
    "ة": "ه",  # ة -> ه
    "ؤ": "و",  # ؤ -> و
    "ئ": "ي",  # ئ -> ي
}

def strip_diacritics(text: str) -> str:
    return _DIACRITICS.sub("", text).replace(_TATWEEL, "")

def unify_letters(text: str) -> str:
    return "".join(_LETTER_MAP.get(ch, ch) for ch in text)

def normalize_arabic(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = strip_diacritics(text)
    text = unify_letters(text)
    return re.sub(r"\s+", " ", text).strip()
```

- [ ] **Step 4: Run to verify pass**

Run: `pytest tests/test_normalize_arabic.py -v`
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
git add normalize/arabic.py tests/test_normalize_arabic.py
git commit -m "feat(normalize): Arabic diacritic + letter normalization"
```

---

## Task 3: Latin normalization

**Files:**
- Create: `normalize/latin.py`, `tests/test_normalize_latin.py`

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_normalize_latin.py
from normalize.latin import normalize_latin

def test_lowercases_and_strips_accents():
    assert normalize_latin("Yúsûf") == "yusuf"

def test_drops_punctuation_to_spaces():
    assert normalize_latin("Al-Qaïd, M.") == "al qaid m"

def test_collapses_whitespace():
    assert normalize_latin("  Bin   Laden ") == "bin laden"
```

- [ ] **Step 2: Run to verify failure**

Run: `pytest tests/test_normalize_latin.py -v`
Expected: FAIL (`ModuleNotFoundError`).

- [ ] **Step 3: Implement**

```python
# normalize/latin.py
import re
import unicodedata

def strip_latin_diacritics(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))

def normalize_latin(text: str) -> str:
    text = strip_latin_diacritics(text).lower()
    text = re.sub(r"[^a-z\s]", " ", text)  # punctuation/digits -> space
    return re.sub(r"\s+", " ", text).strip()
```

- [ ] **Step 4: Run to verify pass**

Run: `pytest tests/test_normalize_latin.py -v`
Expected: 3 passed.

- [ ] **Step 5: Commit**

```bash
git add normalize/latin.py tests/test_normalize_latin.py
git commit -m "feat(normalize): Latin diacritic + case + punctuation normalization"
```

---

## Task 4: Particle handling

**Files:**
- Create: `normalize/particles.py`, `tests/test_particles.py`

Connective particles (Al/Bin/Abu/Ibn/Bint/Abd…) are normal, not adversarial, and they shift word order. We expose `strip_particles` to produce a "core tokens" form used later as an extra matching signal — we keep the full form too.

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_particles.py
from normalize.particles import strip_particles

def test_removes_leading_and_internal_particles():
    assert strip_particles("al qaid") == "qaid"
    assert strip_particles("osama bin laden") == "osama laden"

def test_keeps_core_when_no_particles():
    assert strip_particles("ahmad mansour") == "ahmad mansour"

def test_empty_safe():
    assert strip_particles("") == ""
```

- [ ] **Step 2: Run to verify failure**

Run: `pytest tests/test_particles.py -v`
Expected: FAIL.

- [ ] **Step 3: Implement**

```python
# normalize/particles.py
PARTICLES = {"al", "el", "bin", "ibn", "bint", "abu", "ben", "ould", "abd", "abdel", "abdul"}

def strip_particles(name: str) -> str:
    """Drop standalone connective particles; keep the substantive tokens."""
    tokens = [t for t in name.split() if t not in PARTICLES]
    return " ".join(tokens)
```

- [ ] **Step 4: Run to verify pass**

Run: `pytest tests/test_particles.py -v`
Expected: 3 passed.

- [ ] **Step 5: Commit**

```bash
git add normalize/particles.py tests/test_particles.py
git commit -m "feat(normalize): connective-particle stripping for core tokens"
```

---

## Task 5: Unified `normalize_name` + script detection

**Files:**
- Modify: `normalize/__init__.py`
- Create: `tests/test_normalize_name.py`

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_normalize_name.py
from normalize import detect_script, normalize_name

def test_detect_script():
    assert detect_script("محمد") == "arabic"
    assert detect_script("Mohammed") == "latin"
    assert detect_script("محمد Ali") == "mixed"
    assert detect_script("12345") == "other"

def test_normalize_name_routes_by_script():
    assert normalize_name("أحمد") == "احمد"
    assert normalize_name("Yúsûf") == "yusuf"

def test_normalize_name_empty_safe():
    assert normalize_name("") == ""
```

- [ ] **Step 2: Run to verify failure**

Run: `pytest tests/test_normalize_name.py -v`
Expected: FAIL (`ImportError: cannot import name 'detect_script'`).

- [ ] **Step 3: Implement**

```python
# normalize/__init__.py
from normalize.arabic import normalize_arabic
from normalize.latin import normalize_latin

__all__ = ["detect_script", "normalize_name", "normalize_arabic", "normalize_latin"]

def detect_script(text: str) -> str:
    has_arabic = any("؀" <= ch <= "ۿ" for ch in text)
    has_latin = any("a" <= ch.lower() <= "z" for ch in text)
    if has_arabic and has_latin:
        return "mixed"
    if has_arabic:
        return "arabic"
    if has_latin:
        return "latin"
    return "other"

def normalize_name(name: str) -> str:
    script = detect_script(name)
    if script == "arabic":
        return normalize_arabic(name)
    if script == "latin":
        return normalize_latin(name)
    if script == "mixed":
        return normalize_arabic(normalize_latin(name))
    return name.strip().lower()
```

- [ ] **Step 4: Run all normalize tests**

Run: `pytest tests/test_normalize_name.py tests/test_normalize_arabic.py tests/test_normalize_latin.py -v`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add normalize/__init__.py tests/test_normalize_name.py
git commit -m "feat(normalize): unified normalize_name + script detection"
```

---

## Task 6: Extract the `arabic-text-normalization` skill

**Files:**
- Create: `../skills/arabic-text-normalization/SKILL.md`

This is the first skill-tracker item to flip 🟢→✅ (`The Dome/Meta/Skill-Candidates.md`). The procedure now lives in `normalize/`; the skill captures it for reuse in QIRAA/ITMINAN.

- [ ] **Step 1: Write the skill**

```markdown
---
name: arabic-text-normalization
description: Normalize Arabic and Latin text/names before any matching or model. Use whenever ingesting Arabic names, symptoms, or financial text; when comparing Arabic strings; or when an Arabic NLP pipeline needs a deterministic preprocessing front end. Handles diacritic stripping, alef/hamza/taa-marbuta unification, tatweel, Latin accent folding, case, punctuation, and connective particles (Al/Bin/Abu).
---

# Arabic Text Normalization

Deterministic, testable preprocessing that makes Arabic and Latin text comparable. Run it BEFORE any phonetic encoder, edit-distance metric, or transformer — residual nuance is the model's job; canonicalizing orthography is this skill's job.

## When
Any Arabic-first pipeline: name screening (MIRSAD), financial text (QIRAA), clinical symptoms (ITMINAN).

## The procedure
1. Unicode NFKC.
2. **Arabic:** strip harakat/tashkīl + tatweel; unify آأإٱ→ا, ى→ي, ة→ه, ؤ→و, ئ→ي.
3. **Latin:** NFKD + drop combining marks (accent fold); lowercase; punctuation/digits → space.
4. Collapse whitespace.
5. Route by detected script; for mixed text, apply both.
6. Optionally derive a particle-stripped "core tokens" form (drop Al/Bin/Abu/Ibn/Bint/Abd…) as an extra signal — keep the full form too.

## Gotchas
- Normalize deliberately, not maximally — over-stripping collapses genuinely different words.
- Evaluate on the messy/dialectal text you actually expect, not just clean MSA.
- Particle handling changes token order; keep both full and core forms.

## Reference implementation
See `mirsad/normalize/` (arabic.py, latin.py, particles.py, __init__.py) and its tests.
```

- [ ] **Step 2: Verify it loads (optional)**

If using a skill loader, confirm it appears. Otherwise this is a documentation artifact for now.

- [ ] **Step 3: Update the tracker**

In `The Dome/Meta/Skill-Candidates.md`, change the `arabic-text-normalization` row status from 🟢 **ready** to ✅ **built**.

- [ ] **Step 4: Save (no mirsad commit)**

> `skills/` lives at the **workspace root** (shared across all three projects), *outside* the mirsad repo — so there is no mirsad commit for it. Just save `../skills/arabic-text-normalization/SKILL.md` and the `Skill-Candidates.md` tracker edit. (The workspace root isn't git-tracked yet.)

---

## Task 7: Download script + real fixtures

**Files:**
- Create: `data/download.py`, `tests/fixtures/ofac_sample.xml`, `tests/fixtures/un_sample.xml`, `tests/fixtures/SCHEMA_NOTES.md`

- [ ] **Step 1: Write the download script**

```python
# data/download.py
from pathlib import Path
import requests

OFAC_SDN_URL = "https://www.treasury.gov/ofac/downloads/sdn.xml"
UN_CONSOLIDATED_URL = "https://scsanctions.un.org/resources/xml/en/consolidated.xml"

def download(url: str, dest: str) -> str:
    Path(dest).parent.mkdir(parents=True, exist_ok=True)
    resp = requests.get(url, timeout=180)
    resp.raise_for_status()
    Path(dest).write_bytes(resp.content)
    return dest

if __name__ == "__main__":
    download(OFAC_SDN_URL, "data/raw/sdn.xml")
    download(UN_CONSOLIDATED_URL, "data/raw/consolidated.xml")
    print("Downloaded OFAC sdn.xml + UN consolidated.xml to data/raw/")
```

- [ ] **Step 2: Fetch the real data and inspect the schema**

```bash
python data/download.py
python -c "from lxml import etree; t=etree.parse('data/raw/sdn.xml'); print(t.getroot().tag); print([c.tag for c in list(t.getroot())[:3]])"
python -c "from lxml import etree; t=etree.parse('data/raw/consolidated.xml'); print([e.tag for e in t.findall('.//INDIVIDUALS/INDIVIDUAL')[:1]])"
```
Note in `tests/fixtures/SCHEMA_NOTES.md`: the OFAC default namespace (`http://tempuri.org/sdnList.xsd`), the `sdnEntry/sdnType/firstName/lastName/akaList/aka(category)` shape, and the UN `INDIVIDUAL/FIRST_NAME…/INDIVIDUAL_ALIAS(ALIAS_NAME,QUALITY)` shape. **If the real tags differ from what Tasks 8–9 assume, adjust the XPaths there to match what you observed here.**

- [ ] **Step 3: Build small real fixtures**

Extract ~5 real individual entries from each downloaded file into `tests/fixtures/ofac_sample.xml` and `tests/fixtures/un_sample.xml` (keep the root element + namespace; trim to a handful of `sdnEntry`/`INDIVIDUAL` nodes, at least one with a `weak`/`Low`-quality alias and at least one Arabic-script alias). These are committed (they're tiny and public).

- [ ] **Step 4: Commit**

```bash
git add data/download.py tests/fixtures/
git commit -m "feat(data): download script + real OFAC/UN test fixtures + schema notes"
```

---

## Task 8: Entity model + OFAC parser

**Files:**
- Create: `ingest/models.py`, `ingest/ofac.py`, `tests/test_ingest_ofac.py`

- [ ] **Step 1: Write the model**

```python
# ingest/models.py
from dataclasses import dataclass, field

@dataclass
class Alias:
    name: str
    alias_type: str          # "primary" | "strong" | "weak"
    script: str = ""         # filled by ingest: arabic | latin | mixed | other
    normalized: str = ""     # filled by ingest

@dataclass
class Entity:
    entity_id: str
    source_list: str         # "OFAC" | "UN"
    entity_type: str         # "individual"
    primary_name: str
    aliases: list[Alias] = field(default_factory=list)
    dob: str | None = None
    nationality: str | None = None
    gender: str | None = None
```

- [ ] **Step 2: Write the failing test** (structural assertions — robust to exact data)

```python
# tests/test_ingest_ofac.py
from ingest.ofac import parse_ofac

FIXTURE = "tests/fixtures/ofac_sample.xml"

def test_parses_individuals_with_names():
    entities = parse_ofac(FIXTURE)
    assert len(entities) >= 3
    assert all(e.entity_type == "individual" for e in entities)
    assert all(e.primary_name.strip() for e in entities)
    assert all(e.entity_id.startswith("OFAC-") for e in entities)

def test_captures_weak_aliases():
    entities = parse_ofac(FIXTURE)
    types = {a.alias_type for e in entities for a in e.aliases}
    assert "primary" in types
    assert "weak" in types or "strong" in types
```

- [ ] **Step 3: Run to verify failure** — `pytest tests/test_ingest_ofac.py -v` → FAIL.

- [ ] **Step 4: Implement** (adjust XPaths if Task 7 revealed differences)

```python
# ingest/ofac.py
from lxml import etree
from ingest.models import Entity, Alias

_NS = {"s": "http://tempuri.org/sdnList.xsd"}

def _full_name(first, last) -> str:
    return " ".join(p for p in (first, last) if p).strip()

def parse_ofac(path: str) -> list[Entity]:
    tree = etree.parse(path)
    out: list[Entity] = []
    for entry in tree.findall(".//s:sdnEntry", _NS):
        if (entry.findtext("s:sdnType", namespaces=_NS) or "") != "Individual":
            continue
        uid = entry.findtext("s:uid", namespaces=_NS) or ""
        primary = _full_name(
            entry.findtext("s:firstName", namespaces=_NS),
            entry.findtext("s:lastName", namespaces=_NS),
        )
        aliases = [Alias(name=primary, alias_type="primary")]
        for aka in entry.findall(".//s:akaList/s:aka", _NS):
            name = _full_name(
                aka.findtext("s:firstName", namespaces=_NS),
                aka.findtext("s:lastName", namespaces=_NS),
            )
            if not name:
                continue
            category = (aka.findtext("s:category", namespaces=_NS) or "weak").lower()
            aliases.append(Alias(name=name, alias_type=category))
        out.append(Entity(
            entity_id=f"OFAC-{uid}", source_list="OFAC", entity_type="individual",
            primary_name=primary, aliases=aliases,
            nationality=entry.findtext(".//s:nationalityList/s:nationality/s:country", namespaces=_NS),
            dob=entry.findtext(".//s:dateOfBirthList/s:dateOfBirthItem/s:dateOfBirth", namespaces=_NS),
        ))
    return out
```

- [ ] **Step 5: Run to verify pass** — `pytest tests/test_ingest_ofac.py -v` → pass.

- [ ] **Step 6: Commit**

```bash
git add ingest/models.py ingest/ofac.py tests/test_ingest_ofac.py
git commit -m "feat(ingest): Entity/Alias model + OFAC sdn.xml parser"
```

---

## Task 9: UN parser

**Files:**
- Create: `ingest/un.py`, `tests/test_ingest_un.py`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_ingest_un.py
from ingest.un import parse_un

FIXTURE = "tests/fixtures/un_sample.xml"

def test_parses_un_individuals():
    entities = parse_un(FIXTURE)
    assert len(entities) >= 3
    assert all(e.source_list == "UN" for e in entities)
    assert all(e.primary_name.strip() for e in entities)
    assert all(e.entity_id.startswith("UN-") for e in entities)

def test_un_alias_quality_mapped():
    entities = parse_un(FIXTURE)
    types = {a.alias_type for e in entities for a in e.aliases}
    assert types & {"primary", "strong", "weak"}
```

- [ ] **Step 2: Run to verify failure** — FAIL.

- [ ] **Step 3: Implement** (adjust to the schema from Task 7)

```python
# ingest/un.py
from lxml import etree
from ingest.models import Entity, Alias

def _join(*parts) -> str:
    return " ".join(p.strip() for p in parts if p and p.strip())

def parse_un(path: str) -> list[Entity]:
    tree = etree.parse(path)
    out: list[Entity] = []
    for ind in tree.findall(".//INDIVIDUALS/INDIVIDUAL"):
        dataid = ind.findtext("DATAID") or ""
        primary = _join(
            ind.findtext("FIRST_NAME"), ind.findtext("SECOND_NAME"),
            ind.findtext("THIRD_NAME"), ind.findtext("FOURTH_NAME"),
        )
        aliases = [Alias(name=primary, alias_type="primary")]
        for al in ind.findall("INDIVIDUAL_ALIAS"):
            name = (al.findtext("ALIAS_NAME") or "").strip()
            if not name:
                continue
            quality = (al.findtext("QUALITY") or "").lower()
            aliases.append(Alias(name=name, alias_type="weak" if quality == "low" else "strong"))
        out.append(Entity(
            entity_id=f"UN-{dataid}", source_list="UN", entity_type="individual",
            primary_name=primary, aliases=aliases,
            nationality=ind.findtext("NATIONALITY/VALUE"),
            dob=(ind.findtext("INDIVIDUAL_DATE_OF_BIRTH/DATE")
                 or ind.findtext("INDIVIDUAL_DATE_OF_BIRTH/YEAR")),
        ))
    return out
```

- [ ] **Step 4: Run to verify pass** — pass.

- [ ] **Step 5: Commit**

```bash
git add ingest/un.py tests/test_ingest_un.py
git commit -m "feat(ingest): UN consolidated.xml parser"
```

---

## Task 10: Unified `load_entities` (parse + attach normalization)

**Files:**
- Modify: `ingest/__init__.py`
- Create: `tests/test_load_entities.py`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_load_entities.py
from ingest import load_entities

def test_load_merges_sources_and_normalizes():
    entities = load_entities(ofac_path="tests/fixtures/ofac_sample.xml",
                             un_path="tests/fixtures/un_sample.xml")
    assert len(entities) >= 6
    assert {e.source_list for e in entities} == {"OFAC", "UN"}
    # every alias has a non-empty normalized form and a detected script
    for e in entities:
        for a in e.aliases:
            assert a.normalized == a.normalized.strip()
            assert a.script in {"arabic", "latin", "mixed", "other"}

def test_arabic_alias_is_normalized():
    entities = load_entities(ofac_path="tests/fixtures/ofac_sample.xml")
    arabic = [a for e in entities for a in e.aliases if a.script == "arabic"]
    assert arabic, "fixture should contain at least one Arabic alias"
    assert all("ً" not in a.normalized for a in arabic)  # no diacritics survive
```

- [ ] **Step 2: Run to verify failure** — FAIL (`ImportError: load_entities`).

- [ ] **Step 3: Implement**

```python
# ingest/__init__.py
from ingest.models import Entity, Alias
from ingest.ofac import parse_ofac
from ingest.un import parse_un
from normalize import detect_script, normalize_name

__all__ = ["Entity", "Alias", "load_entities"]

def load_entities(ofac_path: str | None = None, un_path: str | None = None) -> list[Entity]:
    entities: list[Entity] = []
    if ofac_path:
        entities += parse_ofac(ofac_path)
    if un_path:
        entities += parse_un(un_path)
    for e in entities:
        for a in e.aliases:
            a.script = detect_script(a.name)
            a.normalized = normalize_name(a.name)
    return entities
```

- [ ] **Step 4: Run the full suite**

Run: `pytest -v`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add ingest/__init__.py tests/test_load_entities.py
git commit -m "feat(ingest): load_entities — merge sources + attach normalization"
```

---

## Task 11: Integration smoke on the real lists

**Files:**
- Create: `scripts/build_dataset.py`

- [ ] **Step 1: Write the dataset builder**

```python
# scripts/build_dataset.py
"""Run end-to-end on the real downloaded lists; print summary counts."""
from ingest import load_entities

def main():
    entities = load_entities(ofac_path="data/raw/sdn.xml", un_path="data/raw/consolidated.xml")
    alias_count = sum(len(e.aliases) for e in entities)
    weak = sum(1 for e in entities for a in e.aliases if a.alias_type == "weak")
    arabic = sum(1 for e in entities for a in e.aliases if a.script == "arabic")
    print(f"entities: {len(entities)}")
    print(f"aliases : {alias_count}  (weak: {weak}, arabic-script: {arabic})")

if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Run it** (requires Task 7's `python data/download.py` first)

```bash
PYTHONPATH=. python scripts/build_dataset.py
```
Expected: thousands of entities, tens of thousands of aliases, a non-trivial Arabic-script count. Sanity-check the numbers; record them in a new `The Dome/MIRSAD/Engineering-Journal/` note if anything surprised you.

- [ ] **Step 3: Commit**

```bash
git add scripts/build_dataset.py
git commit -m "feat: end-to-end dataset build summary script"
```

- [ ] **Step 4: Merge the branch**

```bash
git checkout main && git merge --no-ff feat/pass1-data-foundation -m "merge: Plan 1 — data foundation"
```

---

## Definition of done (Plan 1)

- [ ] `pytest -v` green; `normalize/` and `ingest/` fully unit-tested.
- [ ] Real OFAC + UN lists parse into normalized individual `Entity` records with typed aliases.
- [ ] `arabic-text-normalization` skill extracted; tracker updated ✅.
- [ ] `scripts/build_dataset.py` prints sane counts on the real data.

---

## Roadmap — Plans 2–4 (detailed when we reach each)

- **Plan 2 — Matching engine (`match/`):** training-pair construction (positives from same-entity aliases, hard negatives), entity-disjoint split, blocking/candidate generation + blocking-recall metric, feature functions (`rapidfuzz`, Arabic phonetic, particle-aware overlap, structured tie-breakers), the calibrated learned-fusion scorer, and SHAP rationale. Produces a working `screen(name) → ranked matches with reasons` + a baseline comparison.
- **Plan 3 — Adversarial benchmark + evaluation (`adversarial/`, `eval/`):** Tier 0–3 generator (typology-tagged, internal-only), recall@≤1%FP, per-tier lift vs `rapidfuzz` baseline, blocking recall, latency, and chart generation. Produces the headline numbers + figures.
- **Plan 4 — Serving + polish (`api/`, `ui/`):** FastAPI `POST /screen`, the Streamlit analyst dashboard (search, reasons, accept/dismiss, benchmark tab), and the README via `readme-writer` leading with the defensible claim. Produces the demo + the cool GitHub.
