"""以字與二字詞為單位的 BM25 關鍵字檢索。中文不需斷詞也能用，MCP 與 RAG 共用。"""
import math, re
from collections import Counter
from .data import load

_PUNCT = re.compile(r"[\s，。、；：！？「」『』（）()《》〈〉・,.;:!?\-—…]+")

def tokens(text: str) -> list[str]:
    out = []
    for seg in _PUNCT.split(text or ""):
        out += list(seg)
        out += [seg[i:i + 2] for i in range(len(seg) - 1)]
    return out

class Bm25Index:
    def __init__(self, docs: list[str], k1: float = 1.4, b: float = 0.75):
        self.docs = [Counter(tokens(d)) for d in docs]
        self.len = [sum(c.values()) for c in self.docs]
        self.avg = sum(self.len) / max(1, len(self.len))
        df = Counter(t for c in self.docs for t in c)
        n = len(self.docs)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}
        self.k1, self.b = k1, b

    def scores(self, query: str) -> list[float]:
        q = set(tokens(query))
        res = []
        for c, L in zip(self.docs, self.len):
            s = 0.0
            for t in q:
                f = c.get(t)
                if f:
                    s += self.idf[t] * f * (self.k1 + 1) / (f + self.k1 * (1 - self.b + self.b * L / self.avg))
            res.append(s)
        return res

def passage_doc(p: dict) -> str:
    return " ".join([p["text"], p["plain"], " ".join(p["tags"]), p["chapter"]])

_index = None
SEASONS = ["春", "夏", "秋", "冬"]

def expand_tags(query: str) -> set[str]:
    syn = load("synonyms")
    return {tag for word, tag in syn.items() if word in query}

def keyword_scores(query: str) -> list[float]:
    """BM25 加上主題標籤加分（與網站前端檢索同一套同義詞），季節不符扣分。"""
    global _index
    ps = load("neijing_passages")
    if _index is None:
        _index = Bm25Index([passage_doc(p) for p in ps])
    tags = expand_tags(query)
    base = _index.scores(query + " " + " ".join(tags))
    qs = [x for x in SEASONS if x in tags]
    qb = {t for t in tokens(query) if len(t) == 2}
    out = []
    for i, p in enumerate(ps):
        tag_hit = sum(1 for g in p["tags"] if g in tags)
        s = base[i] + 3 * tag_hit
        if qs and any(g in SEASONS for g in p["tags"]) and not any(g in qs for g in p["tags"]):
            s -= 8
        # 至少要有一個二字詞或主題標籤相符，避免只靠單字（例如「子」）撞到
        if not tag_hit and not any(t in _index.docs[i] for t in qb):
            s = 0.0
        out.append(s)
    return out

def search_neijing(query: str, k: int = 3, min_score: float = 4.0) -> dict:
    """回傳最相關的原文段落；分數都太低時回傳「內經沒有直接談到」。"""
    ps = load("neijing_passages")
    sc = keyword_scores(query)
    order = sorted(range(len(ps)), key=lambda i: -sc[i])[:max(1, min(int(k), 10))]
    hits = [{"id": ps[i]["id"], "text": ps[i]["text"], "chapter": ps[i]["chapter"], "plain": ps[i]["plain"],
             "source_url": ps[i]["source_url"], "score": round(sc[i], 2)} for i in order if sc[i] >= min_score]
    if not hits:
        return {"query": query, "results": [], "error": "內經沒有直接談到這個問題（示範資料庫目前收 %d 段原文）" % len(ps)}
    return {"query": query, "results": hits}
