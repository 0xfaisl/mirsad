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
