"""檢索（P8）：BM25 關鍵字檢索與向量檢索各取前 10，用 RRF 合併後重排序取前 5。
mode="naive" 時只用向量檢索前 5（評測時當作對照組）。"""
import json, os
from pathlib import Path
import numpy as np
from neijing_core.search import Bm25Index, expand_tags, tokens, SEASONS
from rag.embed import make_embedder
from rag.ingest import INDEX, doc_text

# 白話詞 → 古文常用字，讓全文段落（沒有白話與標籤）也能被關鍵字找到
CLASSICAL = {"做夢": "夢", "夢": "夢", "睡不著": "不瞑 不臥 目不瞑", "失眠": "不瞑 不臥", "睡覺": "臥 寐", "睡": "臥 寐",
             "打哈欠": "欠", "哈欠": "欠", "噴嚏": "嚏", "打嗝": "噦", "嘆氣": "太息", "嘆息": "太息", "生氣": "怒",
             "發怒": "怒", "害怕": "恐 懼", "憂愁": "憂", "傷心": "悲", "流口水": "涎", "口水": "涎", "眼淚": "泣 淚",
             "耳鳴": "耳鳴", "頭痛": "頭痛", "老人": "老", "變老": "老 衰", "年紀": "歲 年", "膽": "膽", "胃": "胃",
             "營衛": "營衛", "針灸": "鍼 灸", "針": "鍼", "扎針": "刺 鍼", "穴位": "穴 腧", "經絡": "經脈 絡",
             "流汗": "汗", "出汗": "汗", "口渴": "渴", "肚子": "腹", "喝酒": "酒", "吃太飽": "飽 飲食", "體質": "形 人", "臟腑": "藏府 十二藏", "內臟": "藏", "月經": "天癸 月事", "活到": "壽 天年", "長壽": "壽 天年",
             "壽命": "壽 天年", "哈": "欠"}

def classical_terms(q: str) -> str:
    return " ".join(v for k, v in CLASSICAL.items() if k in q)

class Retriever:
    def __init__(self, index_dir: Path = INDEX):
        self.chunks = json.loads((index_dir / "chunks.json").read_text(encoding="utf-8"))
        self.vecs = np.load(index_dir / "vectors.npy")
        self.emb = make_embedder(json.loads((index_dir / "embedder.json").read_text()))
        self.bm25 = Bm25Index([doc_text(c) for c in self.chunks])
        self.reranker = None
        if os.environ.get("RERANK_MODEL"):   # 選用：cross-encoder 重排序
            from sentence_transformers import CrossEncoder
            self.reranker = CrossEncoder(os.environ["RERANK_MODEL"])

    def _keyword(self, q):
        tags = expand_tags(q)
        extra = classical_terms(q)
        base = self.bm25.scores(q + " " + " ".join(tags) + " " + extra)
        qs = [x for x in SEASONS if x in tags]
        qb = {t for t in tokens(q) if len(t) == 2} | {t for t in tokens(extra) if t.strip()}
        out = []
        for i, c in enumerate(self.chunks):
            hit = sum(1 for g in c["tags"] if g in tags)
            s = base[i] + 3 * hit
            if qs and any(g in SEASONS for g in c["tags"]) and not any(g in qs for g in c["tags"]):
                s -= 8
            if not hit and not any(t in self.bm25.docs[i] for t in qb):
                s = 0.0
            out.append(s)
        return np.array(out)

    def _vector(self, q):
        return self.vecs @ self.emb.encode([q])[0]

    def search(self, q: str, k: int = 5, mode: str = "advanced", min_kw: float = 4.0, min_vec: float = 0.045):
        vs = self._vector(q)
        if mode == "naive":
            idx = [i for i in np.argsort(-vs)[:k] if vs[i] >= min_vec]
            return [dict(self.chunks[i], score=float(vs[i])) for i in idx]
        ks = self._keyword(q)
        top_kw = [i for i in np.argsort(-ks)[:10] if ks[i] >= min_kw]
        top_vec = [i for i in np.argsort(-vs)[:10] if vs[i] >= min_vec]
        rrf = {}
        for rank, i in enumerate(top_kw):
            rrf[i] = rrf.get(i, 0) + 1 / (60 + rank)
        for rank, i in enumerate(top_vec):
            rrf[i] = rrf.get(i, 0) + 1 / (60 + rank)
        # 只有向量相似、關鍵字完全沒命中的段落不收，避免「看起來像」但無關的原文
        cand = [i for i in rrf if i in top_kw]
        if self.reranker and cand:
            sc = self.reranker.predict([(q, doc_text(self.chunks[i])) for i in cand])
            order = [i for _, i in sorted(zip(sc, cand), key=lambda x: -x[0])]
        else:
            order = sorted(cand, key=lambda i: -(rrf[i] + 0.01 * ks[i]))
        return [dict(self.chunks[i], score=round(float(rrf[i]), 4)) for i in order[:k]]
