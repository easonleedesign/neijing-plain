"""產生 today.json（P9 每日排程用）：呼叫與 MCP server 相同的 get_solar_term、get_shichen、search_neijing，
結果只來自 data/*.json。網站可以先讀這份快取，讀不到再自己算。
用法：python scripts/gen_today.py [--date YYYY-MM-DD] [--out docs/today.json]"""
import argparse, json, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from neijing_core import get_solar_term, search_neijing, load

def build(date: str):
    term = get_solar_term(date)
    if "error" in term:
        return {"date": date, "error": term["error"]}
    season = term["season"]
    ids = dict(load("season_quotes")).get(season, []) if isinstance(load("season_quotes"), list) else load("season_quotes").get(season, [])
    ps = {p["id"]: p for p in load("neijing_passages")}
    quotes = [{"id": i, "text": ps[i]["text"], "chapter": ps[i]["chapter"], "plain": ps[i]["plain"]} for i in ids if i in ps]
    if not quotes:
        quotes = search_neijing(season + "天", k=2).get("results", [])
    return {"generated_at": datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="minutes"),
            "date": date, "solar_term": term, "season_quotes": quotes,
            "note": "節氣時刻來自中央氣象署日曆資料表；建議為傳統觀點，不能取代醫師診斷。"}

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=datetime.now(timezone(timedelta(hours=8))).date().isoformat())
    ap.add_argument("--out", default=str(ROOT / "docs" / "today.json"))
    a = ap.parse_args()
    data = build(a.date)
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(data, ensure_ascii=False)[:300])
