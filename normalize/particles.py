# normalize/particles.py
PARTICLES = {"al", "el", "bin", "ibn", "bint", "abu", "ben", "ould", "abd", "abdel", "abdul"}

def strip_particles(name: str) -> str:
    """Drop standalone connective particles; keep the substantive tokens."""
    tokens = [t for t in name.split() if t not in PARTICLES]
    return " ".join(tokens)
