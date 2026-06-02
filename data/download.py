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
