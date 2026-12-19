import json, os
from functools import lru_cache
from pathlib import Path

DATA_DIR = Path(os.environ.get("NEIJING_DATA_DIR", Path(__file__).resolve().parent.parent / "data"))

@lru_cache(maxsize=None)
def load(name: str):
    """讀取 data/<name>.json（name 不含副檔名）。"""
    with open(DATA_DIR / f"{name}.json", encoding="utf-8") as f:
        return json.load(f)
