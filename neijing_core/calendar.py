from datetime import datetime, date, time, timedelta, timezone
from .data import load

TPE = timezone(timedelta(hours=8))

def _parse(value: str) -> datetime:
    """接受 YYYY-MM-DD 或 ISO 8601 日期時間。只有日期時以台灣時間中午 12:00 計算；沒有時區時視為台灣時間。"""
    v = (value or "").strip()
    if not v:
        return datetime.now(TPE)
    if len(v) == 10:
        return datetime.combine(date.fromisoformat(v), time(12, 0), TPE)
    dt = datetime.fromisoformat(v.replace("Z", "+00:00"))
    return dt if dt.tzinfo else dt.replace(tzinfo=TPE)

def _terms():
    d = load("solar_terms")
    return d, [(datetime.fromisoformat(t["datetime"]), t) for t in d["terms"]]

def get_solar_term(value: str = "") -> dict:
    """回傳該時間點所在的節氣、第幾天、下一個節氣與時刻。超出資料範圍回傳 error。"""
    try:
        at = _parse(value).astimezone(TPE)
    except ValueError:
        return {"error": "日期格式不對，請用 YYYY-MM-DD 或 ISO 8601"}
    meta, terms = _terms()
    end = datetime.combine(date.fromisoformat(meta["coverage"][1]), time(23, 59, 59), TPE)
    if at < terms[0][0] or at > end:
        return {"error": f"這個日期的節氣資料尚未匯入（目前涵蓋 {meta['coverage'][0]} 到 {meta['coverage'][1]}）", "coverage": meta["coverage"]}
    cur_i = max(i for i, (dt, _) in enumerate(terms) if dt <= at)
    cur_dt, cur = terms[cur_i]
    out = {
        "date": at.date().isoformat(),
        "term": cur["name"],
        "season": cur["season"],
        "day": (at.date() - cur_dt.date()).days + 1,
        "started_at": cur["datetime"],
        "advice": cur["advice"],
        "advice_label": cur["advice_label"],
        "foods": cur["foods"],
        "source": cur["source"],
    }
    if cur_i + 1 < len(terms):
        nxt_dt, nxt = terms[cur_i + 1]
        out["next_term"] = {"name": nxt["name"], "at": nxt["datetime"], "days_left": (nxt_dt.date() - at.date()).days}
    else:
        out["next_term"] = None
        out["next_term_note"] = "下一個節氣的資料尚未匯入"
    return out

def get_shichen(value: str = "") -> dict:
    """回傳時辰名稱、起訖時間、對應經脈與作息提醒。"""
    try:
        at = _parse(value).astimezone(TPE)
    except ValueError:
        return {"error": "時間格式不對，請用 ISO 8601，例如 2026-12-19T21:30"}
    idx = ((at.hour + 1) // 2) % 12
    s = load("shichen")[idx]
    return {"time": at.strftime("%Y-%m-%d %H:%M"), "shichen": s["name"] + "時",
            "range": f"{s['start_hour']:02d}:00–{s['end_hour']:02d}:00", "meridian": s["meridian"],
            "tip": s["tip"], "note": s["note"]}
