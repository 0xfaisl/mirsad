from lxml import etree
from ingest.models import Entity, Alias
from ingest.aliases import split_parenthetical


def _join(*parts: str | None) -> str:
    return " ".join(p.strip() for p in parts if p and p.strip())


def parse_un(path: str) -> list[Entity]:
    tree = etree.parse(path)
    out: list[Entity] = []
    for ind in tree.findall("INDIVIDUALS/INDIVIDUAL"):
        dataid = ind.findtext("DATAID") or ""
        primary = _join(
            ind.findtext("FIRST_NAME"), ind.findtext("SECOND_NAME"),
            ind.findtext("THIRD_NAME"), ind.findtext("FOURTH_NAME"),
        )
        if not primary:
            continue
        aliases = [Alias(name=primary, alias_type="primary")]
        for al in ind.findall("INDIVIDUAL_ALIAS"):
            name = (al.findtext("ALIAS_NAME") or "").strip()
            if not name:
                continue
            quality = (al.findtext("QUALITY") or "").lower()
            atype = "weak" if quality == "low" else "strong"
            for variant in split_parenthetical(name):
                aliases.append(Alias(name=variant, alias_type=atype))
        original = (ind.findtext("NAME_ORIGINAL_SCRIPT") or "").strip()
        if original:
            aliases.append(Alias(name=original, alias_type="strong"))
        out.append(Entity(
            entity_id=f"UN-{dataid}", source_list="UN", entity_type="individual",
            primary_name=primary, aliases=aliases,
            nationality=ind.findtext("NATIONALITY/VALUE"),
            dob=(ind.findtext("INDIVIDUAL_DATE_OF_BIRTH/DATE")
                 or ind.findtext("INDIVIDUAL_DATE_OF_BIRTH/YEAR")),
        ))
    return out
