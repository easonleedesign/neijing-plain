"""切塊與建立索引（P8）。
來源一：data/neijing_passages.json（網站用的 117 段精選，已有白話與標籤）。
來源二：data/neijing_fulltext.json（《素問》《靈樞》全文 162 篇，漢籍リポジトリ轉錄，CC BY-SA 4.0）。
每段一塊；超過 240 字的段落在句號處切成幾塊。沒有白話與標籤，檢索時排在精選段落之後比較。
來源三（選用）：--corpus 資料夾，每篇一個 UTF-8 .txt，檔名為篇名（例如「素問・上古天真論.txt」），
段落之間空一行；每塊一到三段。全文授權確認後再放進來。
用法：python -m rag.ingest [--corpus 路徑]"""
import argparse, json, re, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from neijing_core import load
from rag.embed import make_embedder

INDEX = Path(__file__).resolve().parent / "index"

def chunks_from_passages():
    out = []
    for p in load("neijing_passages"):
        out.append({"id": p["id"], "text": p["text"], "book": p["book"], "chapter": p["chapter"], "order": None,
                    "para": None, "plain": p["plain"], "tags": p["tags"], "source_url": p["source_url"], "origin": "curated"})
    return out

FULLTEXT_URL = {"素問": "https://github.com/kanripo/KR3e0001/tree/tls", "靈樞": "https://github.com/kanripo/KR3e0002"}

def _split(text, limit=240):
    if len(text) <= limit:
        return [text]
    out, cur = [], ""
    for s in re.findall(r"[^。！？]+[。！？]?", text):
        if cur and len(cur) + len(s) > limit:
            out.append(cur); cur = ""
        cur += s
    if cur:
        out.append(cur)
    return out

def chunks_from_fulltext():
    out = []
    try:
        full = load("neijing_fulltext")
    except FileNotFoundError:
        return out
    for b in full["books"]:
        for c in b["chapters"]:
            for p in c["paras"]:
                parts = _split(p["t"])
                for k, t in enumerate(parts):
                    out.append({"id": p["id"] + (f"#{k + 1}" if len(parts) > 1 else ""), "text": t, "book": b["book"],
                                "chapter": c["chapter"], "order": c["n"], "para": p["id"], "plain": "", "tags": [],
                                "source_url": FULLTEXT_URL[b["book"]], "origin": "fulltext"})
    return out

def chunks_from_corpus(folder: Path, size: int = 2):
    out = []
    for f in sorted(folder.glob("*.txt")):
        chapter = f.stem
        paras = [x.strip() for x in f.read_text(encoding="utf-8").split("\n\n") if x.strip()]
        for i in range(0, len(paras), size):
            out.append({"id": f"{chapter}#{i // size + 1}", "text": "".join(paras[i:i + size]), "book": chapter.split("・")[0],
                        "chapter": chapter, "order": None, "para": i + 1, "plain": "", "tags": [], "source_url": None, "origin": "corpus"})
    return out

def doc_text(c):
    return " ".join([c["text"], c["plain"], " ".join(c["tags"]), c["chapter"]])

def build(corpus=None):
    chunks = chunks_from_passages() + chunks_from_fulltext() + (chunks_from_corpus(Path(corpus)) if corpus else [])
    emb = make_embedder().fit([doc_text(c) for c in chunks])
    vecs = emb.encode([doc_text(c) for c in chunks])
    INDEX.mkdir(exist_ok=True)
    (INDEX / "chunks.json").write_text(json.dumps(chunks, ensure_ascii=False, indent=1), encoding="utf-8")
    np.save(INDEX / "vectors.npy", vecs)
    (INDEX / "embedder.json").write_text(json.dumps(emb.state()), encoding="utf-8")
    return len(chunks), vecs.shape

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--corpus")
    n, shape = build(ap.parse_args().corpus)
    print(f"已建立索引：{n} 塊，向量 {shape}")
