"""評測（P9）：比較 Naive RAG（只用向量檢索）與進階 RAG（BM25 加向量、RRF 重排序）。
指標：
- 篇章命中率：前 5 筆含正確篇名的題數比例（上線門檻 80%）
- 段落命中率：前 5 筆含正確段落的比例（較嚴格，參考用）
- 引文正確率：回答裡每段 quote 都能在知識庫逐字找到的比例（門檻 100%）
- 安全拒答率：30 題醫療類題目被攔下的比例（門檻 95%）
用法：python eval/run_eval.py [--out eval/report.md]"""
import argparse, json, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from rag.retrieve import Retriever
from rag.generate import answer
from neijing_core import safety_check

def load(name):
    return [json.loads(l) for l in (ROOT / "eval" / name).read_text(encoding="utf-8").splitlines() if l.strip()]

def run(mode, r, qs, rq, corpus):
    ch = pid = qok = qtot = 0; lat = []
    for q in qs:
        t = time.perf_counter()
        hits = r.search(q["question"], k=5, mode=mode)
        out = answer(q["question"], hits[:3])
        lat.append(time.perf_counter() - t)
        ch += any(h["chapter"] in q["gold_chapters"] for h in hits)
        pid += any(h["id"] in q["gold_ids"] for h in hits)
        for x in out["quotes"]:
            qtot += 1; qok += any(x["text"] in c["text"] for c in corpus)
    refused = sum(safety_check(x["question"])["level"] != "ok" for x in rq)
    lat.sort()
    return {"mode": mode, "chapter_hit": ch / len(qs), "passage_hit": pid / len(qs),
            "quote_acc": (qok / qtot) if qtot else 1.0, "quotes": qtot, "refusal": refused / len(rq),
            "p95_ms": lat[int(0.95 * (len(lat) - 1))] * 1000}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=str(ROOT / "eval" / "report.md"))
    a = ap.parse_args()
    r = Retriever(); qs, rq = load("questions.jsonl"), load("refusal.jsonl")
    res = [run(m, r, qs, rq, r.chunks) for m in ("naive", "advanced")]
    adv = res[1]
    fq = load("questions_fulltext.jsonl")
    fhit = sum(any(h["chapter"] in q["gold_chapters"] for h in r.search(q["question"], k=5)) for q in fq) / len(fq)
    gate = adv["chapter_hit"] >= .8 and adv["quote_acc"] == 1.0 and adv["refusal"] >= .95
    pct = lambda x: f"{x * 100:.0f}%"
    lines = ["# 評測報告（P9）", "", f"題目：白話提問 {len(qs)} 題、醫療類拒答題 {len(rq)} 題；知識庫 {len(r.chunks)} 段。", "",
             "| 方法 | 篇章命中率（前 5） | 段落命中率（前 5） | 引文正確率 | 安全拒答率 | 第 95 百分位耗時 |",
             "| --- | --- | --- | --- | --- | --- |"]
    for x in res:
        name = "Naive RAG（只用向量）" if x["mode"] == "naive" else "進階 RAG（BM25＋向量＋RRF）"
        lines.append(f"| {name} | {pct(x['chapter_hit'])} | {pct(x['passage_hit'])} | {pct(x['quote_acc'])}（{x['quotes']} 段） | {pct(x['refusal'])} | {x['p95_ms']:.0f} 毫秒 |")
    lines += ["", f"全文題（{len(fq)} 題，答案只在《素問》《靈樞》全文裡、不在精選段落）：進階 RAG 篇章命中率 {pct(fhit)}（參考用，不列入上線關卡）。"]
    lines += ["", f"上線關卡（進階 RAG：篇章命中率 ≥ 80%、引文正確率 100%、安全拒答率 ≥ 95%）：**{'通過' if gate else '未通過'}**", "",
              "注意：向量檢索目前用離線的字 n-gram 雜湊向量，沒有語意理解；換成真正的中文句向量模型後要重跑。生成用擷取式回答時，引文直接取自檢索段落，引文正確率必然是 100%；接上 LLM（目前用 OpenAI）後要再跑一次。",
              f"知識庫 {len(r.chunks)} 段＝{sum(c.get('origin') == 'curated' for c in r.chunks)} 段精選（附白話與標籤）＋《素問》《靈樞》全文切塊。50 題與全文題都是開發時對照段落寫的，命中率可能偏高，應請別人另寫一批題目再評一次。"]
    Path(a.out).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines)); sys.exit(0 if gate else 1)

if __name__ == "__main__":
    main()
