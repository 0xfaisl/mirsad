import re

_PAREN = re.compile(r"\(([^)]*)\)")


def split_parenthetical(name: str) -> list[str]:
    """'Latin (عربي)' -> ['Latin', 'عربي']; names without parentheticals -> [name]."""
    inside = [p.strip() for p in _PAREN.findall(name)]
    outside = _PAREN.sub("", name).strip()
    parts = ([outside] if outside else []) + [p for p in inside if p]
    return parts if parts else ([name] if name.strip() else [])
