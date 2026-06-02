"""Build the full-data screener and serve the API on :8000."""
import uvicorn
from match.screen import Screener
from api.service import create_app

def main():
    print("Building screener on the full lists (a few seconds)...")
    screener = Screener.build(ofac_path="data/raw/sdn.xml", un_path="data/raw/consolidated.xml")
    uvicorn.run(create_app(screener), host="127.0.0.1", port=8000)

if __name__ == "__main__":
    main()
