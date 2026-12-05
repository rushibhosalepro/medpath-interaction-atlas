"""Download the public DDInter CSV splits to data/raw/ddinter/ for rebuilding."""

from pathlib import Path
from urllib.request import urlretrieve

ROOT = Path(__file__).resolve().parent
DDINTER_BASE = "https://ddinter.scbdd.com/static/media/download"
SPLITS = ("A", "B", "D", "H", "L", "P", "R", "V")


def main() -> None:
    destination = ROOT / "ddinter"
    destination.mkdir(parents=True, exist_ok=True)
    for split in SPLITS:
        filename = f"ddinter_downloads_code_{split}.csv"
        url = f"{DDINTER_BASE}/{filename}"
        path = destination / filename
        print(f"Downloading {filename}")
        urlretrieve(url, path)
    print(f"Saved DDInter raw splits to {destination}")


if __name__ == "__main__":
    main()