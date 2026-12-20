"""設 SELF_EVAL=1 時，後端啟動、語意向量算好之後自我評測一次（只做檢索，不產生回答），結果放在 /api/health 的 self_eval。
用途：在有金鑰的主機上量語意檢索的命中率，並比較幾個相似度門檻。每次啟動約多 60 次查詢改寫與 60 次問題向量，費用極低。
沒有設定 SEM_MIN 時，取兩組題目命中總數最高的門檻（同分取較高、較嚴的門檻）。預設不跑（2026-12-20 量過：50 題 49/50、全文題 11/12，四個門檻結果相同，門檻預設 0.48）。"""
import os
import json, time
from pathlib import Path
from rag.expand import expand

EVAL = Path(__file__).resolve().parent.parent / "eval"

def _load(name):
    f = EVAL / name
    return [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines() if l.strip()] if f.exists() else []

def run(r):
    t0 = time.time()
    sets = {"basic": _load("questions.jsonl"), "fulltext": _load("questions_fulltext.jsonl")}
    terms = {q["question"]: expand(q["question"]) for qs in sets.values() for q in qs}
    out = {"embedder": r.embedder_name, "thresholds": {}}
    keep = r.sem_min
    for th in (0.30, 0.36, 0.42, 0.48):
        r.sem_min = th
        row = {}
        for name, qs in sets.items():
            if qs:
                hit = sum(any(h["chapter"] in q["gold_chapters"] for h in r.search(q["question"], k=5, terms=terms[q["question"]])) for q in qs)
                row[name] = f"{hit}/{len(qs)}"
        out["thresholds"][str(th)] = row
    def score(th):
        return sum(int(v.split("/")[0]) for v in out["thresholds"][str(th)].values())
    if os.environ.get("SEM_MIN"):
        r.sem_min = keep
    else:
        r.sem_min = max((0.30, 0.36, 0.42, 0.48), key=lambda th: (score(th), th))
    out["used"] = str(r.sem_min)
    out["seconds"] = round(time.time() - t0, 1)
    return out
