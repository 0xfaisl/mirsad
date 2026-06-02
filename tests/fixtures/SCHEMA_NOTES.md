# Sanctions List XML Schema Notes

Observed 2026-06-01 by inspecting real downloaded files. Parser tasks should rely on this.

---

## OFAC `sdn.xml`

**Download URL:** `https://www.treasury.gov/ofac/downloads/sdn.xml`
**File size (observed):** ~27 MB
**Total `sdnEntry` count:** 19 014 (of which ~7 462 are `Individual`)

### Namespace

**ACTUAL namespace (differs from the task brief):**

```
https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/XML
```

The task brief documented `http://tempuri.org/sdnList.xsd`, which is **outdated**. The live file uses the OFAC Publication Preview endpoint namespace. All element lookups must use this URI or XPath `{*}` wildcard notation.

### Root element

```xml
<sdnList xmlns="https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/XML"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <publshInformation>          <!-- note the typo: publsh not publish -->
    <Publish_Date>05/29/2026</Publish_Date>
    <Record_Count>19014</Record_Count>
  </publshInformation>
  <sdnEntry>...</sdnEntry>
  ...
</sdnList>
```

### `sdnEntry` element shape (Individual)

```xml
<sdnEntry>
  <uid>3754</uid>
  <firstName>Mousa Mohammed</firstName>
  <lastName>ABU MARZOOK</lastName>
  <title>Political Leader...</title>          <!-- optional -->
  <sdnType>Individual</sdnType>
  <programList>
    <program>SDGT</program>
  </programList>
  <idList>
    <id>
      <uid>1008</uid>
      <idType>Passport</idType>
      <idNumber>92/664</idNumber>
      <idCountry>Egypt</idCountry>            <!-- optional -->
      <issueDate>18 Jan 1984</issueDate>      <!-- optional -->
    </id>
    ...
  </idList>
  <akaList>
    <aka>
      <uid>3341</uid>
      <type>a.k.a.</type>
      <category>strong</category>             <!-- "strong" or "weak" -->
      <lastName>MARZUK</lastName>
      <firstName>Musa Abu</firstName>         <!-- optional; absent for single-name weak aliases -->
    </aka>
    ...
  </akaList>
  <addressList>
    <address>
      <uid>1835</uid>
      <country>Egypt</country>
    </address>
  </addressList>
  <nationalityList>
    <nationality>
      <uid>40121</uid>
      <country>Egypt</country>
      <mainEntry>true</mainEntry>
    </nationality>
  </nationalityList>
  <dateOfBirthList>
    <dateOfBirthItem>
      <uid>1029</uid>
      <dateOfBirth>09 Feb 1951</dateOfBirth>  <!-- free-text, e.g. "09 Feb 1951" -->
      <mainEntry>true</mainEntry>
    </dateOfBirthItem>
  </dateOfBirthList>
  <placeOfBirthList>
    <placeOfBirthItem>
      <uid>1030</uid>
      <placeOfBirth>Gaza, Egypt</placeOfBirth>
      <mainEntry>true</mainEntry>
    </placeOfBirthItem>
  </placeOfBirthList>
</sdnEntry>
```

### Key observations

- `firstName` can be absent for single-name weak aliases (e.g. `<lastName>ABU-'UMAR</lastName>` with no `<firstName>`).
- `nationalityList`, `addressList`, `placeOfBirthList` are **optional** — not every Individual has them.
- `dateOfBirth` is a free-text string in the format `"DD Mon YYYY"` (e.g. `"09 Feb 1951"`), not ISO-8601.
- `category` values observed: `"strong"` and `"weak"`.
- **Arabic script is NOT present** in any OFAC alias field. All names are Latin-script transliterations only.

---

## UN `consolidated.xml`

**Download URL:** `https://scsanctions.un.org/resources/xml/en/consolidated.xml`
**File size (observed):** ~2.1 MB
**Total `INDIVIDUAL` count:** 730

### Namespace

**No default namespace.** The file only declares `xsi` for schema location:

```xml
<CONSOLIDATED_LIST
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:noNamespaceSchemaLocation="https://www.un.org/sc/resources/sc-sanctions.xsd"
    dateGenerated="2026-06-01T08:53:49.923Z">
```

This matches the task brief. XPath queries need no namespace prefix.

### Root element structure

```xml
<CONSOLIDATED_LIST ...>
  <INDIVIDUALS>
    <INDIVIDUAL>...</INDIVIDUAL>
    ...
  </INDIVIDUALS>
  <ENTITIES>...</ENTITIES>
</CONSOLIDATED_LIST>
```

### `INDIVIDUAL` element shape

```xml
<INDIVIDUAL>
  <DATAID>2902221</DATAID>
  <VERSIONNUM>1</VERSIONNUM>
  <FIRST_NAME>MOHAMED</FIRST_NAME>
  <SECOND_NAME>BELKALEM</SECOND_NAME>
  <THIRD_NAME/>                              <!-- optional; empty element if absent -->
  <FOURTH_NAME/>                             <!-- optional; empty element if absent -->
  <UN_LIST_TYPE>Al-Qaida</UN_LIST_TYPE>
  <REFERENCE_NUMBER>QDi.279</REFERENCE_NUMBER>
  <LISTED_ON>2010-04-22</LISTED_ON>
  <NAME_ORIGINAL_SCRIPT>محمد بلكلام</NAME_ORIGINAL_SCRIPT>  <!-- Arabic script; optional -->
  <COMMENTS1>...</COMMENTS1>
  <HAS_INTERPOL_LINK>YES</HAS_INTERPOL_LINK>
  <INTERPOL_LINK>https://...</INTERPOL_LINK>
  <NATIONALITY>
    <VALUE>Algeria</VALUE>
  </NATIONALITY>
  <LIST_TYPE>
    <VALUE>UN List</VALUE>
  </LIST_TYPE>
  <LAST_DAY_UPDATED>
    <VALUE>2014-04-15</VALUE>
    <VALUE>2023-12-14</VALUE>                <!-- may have multiple VALUE children -->
  </LAST_DAY_UPDATED>
  <INDIVIDUAL_ALIAS>
    <QUALITY>Low</QUALITY>                   <!-- "Good" or "Low"; may be empty -->
    <ALIAS_NAME>Abdelali Abou Dher (عبد العالي ابو ذر)</ALIAS_NAME>
  </INDIVIDUAL_ALIAS>
  <INDIVIDUAL_ALIAS>
    <QUALITY>Low</QUALITY>
    <ALIAS_NAME>El Harrachi (الحراشي)</ALIAS_NAME>
  </INDIVIDUAL_ALIAS>
  <INDIVIDUAL_ADDRESS>
    <CITY>...</CITY>                         <!-- optional -->
    <STATE_PROVINCE>...</STATE_PROVINCE>     <!-- optional -->
    <COUNTRY>Mali</COUNTRY>
    <NOTE>...</NOTE>                         <!-- optional -->
  </INDIVIDUAL_ADDRESS>
  <INDIVIDUAL_DATE_OF_BIRTH>
    <TYPE_OF_DATE>EXACT</TYPE_OF_DATE>       <!-- "EXACT", "APPROXIMATELY", or empty -->
    <DATE>1969-12-19</DATE>                  <!-- ISO-8601 date; OR use YEAR below -->
    <YEAR>1948</YEAR>                        <!-- year-only when full date unknown -->
  </INDIVIDUAL_DATE_OF_BIRTH>
  <INDIVIDUAL_PLACE_OF_BIRTH>
    <CITY>Hussein Dey</CITY>
    <STATE_PROVINCE>Algiers</STATE_PROVINCE>
    <COUNTRY>Algeria</COUNTRY>
  </INDIVIDUAL_PLACE_OF_BIRTH>
  <INDIVIDUAL_DOCUMENT/>
  <SORT_KEY/>
  <SORT_KEY_LAST_MOD/>
</INDIVIDUAL>
```

### Key observations

- **`ALIAS_NAME` may embed Arabic in parentheses** alongside a Latin transliteration, e.g.
  `"Abdelali Abou Dher (عبد العالي ابو ذر)"`. Parsers must handle this inline mixed-script pattern.
- **`NAME_ORIGINAL_SCRIPT`** is a separate element with a pure Arabic string (e.g. `محمد بلكلام`). Present on many Middle Eastern / North African entries; absent on others.
- DOB is stored as **either** `<DATE>1969-12-19</DATE>` (ISO-8601) **or** `<YEAR>1948</YEAR>` (year-only) — parsers must check both.
- `<THIRD_NAME>` and `<FOURTH_NAME>` are always present in the element but may be empty — check text, not just element existence.
- `<INDIVIDUAL_ALIAS>` with empty `<QUALITY/>` and `<ALIAS_NAME/>` appears when there are no aliases; do not treat as a real alias.
- `<LAST_DAY_UPDATED>` may contain multiple `<VALUE>` children.
- `QUALITY` values observed: `"Good"` and `"Low"` (matches task brief).

---

## Differences from task brief

| Field | Task brief | Actual |
|---|---|---|
| OFAC namespace | `http://tempuri.org/sdnList.xsd` | `https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/XML` |
| OFAC Arabic aliases | "Arabic-script alias expected in `aka` fields" | **Not present** — all OFAC aliases are Latin-script only |
| UN `ALIAS_NAME` Arabic | Described as separate field | Often inline: `"Latin name (عربي)"` parenthetical pattern |
| UN `NAME_ORIGINAL_SCRIPT` | Not mentioned in brief | Present on MENA entries — pure Arabic string |

---

## Plan 1 outcome & known limitations (carry into Plan 2)

What the ingest+normalize layer produces on the real lists: **~8,192 individuals, ~21,800 aliases (~2,900 weak, ~332 Arabic-script)**. Arabic names are sourced from UN `NAME_ORIGINAL_SCRIPT` (captured as a `"strong"` alias) — OFAC has none.

Known limitations, deliberately deferred to Plan 2 (the matching engine), where they're the natural fit:

- **Mixed `Latin (Arabic)` aliases keep only the Latin part.** `normalize_name` routes "mixed" script through the Latin path, which strips non-`[a-z]`. So `"Abdelali Abou Dher (عبد العالي ابو ذر)"` → `"abdelali abou dher"`; the Arabic is dropped. Real impact is tiny (only one entity loses Arabic with no other Arabic name to recover it). **Plan 2 should split these parentheticals into separate Latin + Arabic aliases** — they're genuine cross-script positive pairs, valuable for training the matcher.
- **`Entity.gender` is modeled but not populated.** OFAC carries it in `idList/id[idType='Gender']/idNumber`; UN in `<GENDER>`. Populate when the matcher's structured tie-breakers need it.
- **`strip_particles` is built+tested but not wired into the default normalization.** Plan 2's feature layer consumes it (particle-aware overlap / core-token blocking key).
- **Non-Arabic/Latin scripts (e.g. Cyrillic) pass through as `other`,** lowercased only (punctuation not stripped). Correct for the Arabic/Latin Pass-1 scope; don't assume normalization on those.
