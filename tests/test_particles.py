# tests/test_particles.py
from normalize.particles import strip_particles

def test_removes_leading_and_internal_particles():
    assert strip_particles("al qaid") == "qaid"
    assert strip_particles("osama bin laden") == "osama laden"

def test_keeps_core_when_no_particles():
    assert strip_particles("ahmad mansour") == "ahmad mansour"

def test_empty_safe():
    assert strip_particles("") == ""
