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
