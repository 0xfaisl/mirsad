from lxml import etree
from ingest.models import Entity, Alias

_NS = {"s": "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/XML"}


def _full_name(first: str | None, last: str | None) -> str:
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
        if not primary:
            continue
        aliases = [Alias(name=primary, alias_type="primary")]
        for aka in entry.findall("s:akaList/s:aka", _NS):
            name = _full_name(
                aka.findtext("s:firstName", namespaces=_NS),
                aka.findtext("s:lastName", namespaces=_NS),
            )
            if not name:
                continue
            category = (aka.findtext("s:category", namespaces=_NS) or "weak").lower()
            if category not in ("strong", "weak"):
                category = "weak"
            aliases.append(Alias(name=name, alias_type=category))
        out.append(Entity(
            entity_id=f"OFAC-{uid}", source_list="OFAC", entity_type="individual",
            primary_name=primary, aliases=aliases,
            nationality=entry.findtext(  # first nationality only — intentional for Pass 1
                ".//s:nationalityList/s:nationality/s:country", namespaces=_NS
            ),
            dob=entry.findtext(
                ".//s:dateOfBirthList/s:dateOfBirthItem/s:dateOfBirth", namespaces=_NS
            ),
        ))
    return out
