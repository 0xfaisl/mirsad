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
