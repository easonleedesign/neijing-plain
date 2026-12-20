"""檢索（P8）：BM25 關鍵字檢索與向量檢索各取前 10，用 RRF 合併後重排序取前 5。
mode="naive" 時只用向量檢索前 5（評測時當作對照組）。

查詢改寫：檢索前先把白話問題轉成古文關鍵詞（rag/expand.py），加進關鍵字檢索與向量檢索的查詢。
向量：預設是離線的字 n-gram 雜湊向量；EMBED_BACKEND=openai 且有金鑰時，啟動後在背景算 OpenAI 語意向量，
算好就切換過去（算好之前與呼叫失敗時都用雜湊向量）。語意向量夠相近的段落，即使關鍵字沒命中也會收進來。"""
import json, os, threading
from pathlib import Path
import numpy as np
from neijing_core.search import Bm25Index, expand_tags, tokens, SEASONS
from rag.embed import make_embedder, openai_ready
from rag.ingest import INDEX, doc_text
from rag.expand import expand, local_terms

class Retriever:
    def __init__(self, index_dir: Path = INDEX, semantic: bool | None = None):
        self.chunks = json.loads((index_dir / "chunks.json").read_text(encoding="utf-8"))
        self.vecs = np.load(index_dir / "vectors.npy")
        self.emb = make_embedder(json.loads((index_dir / "embedder.json").read_text()))
        self.bm25 = Bm25Index([doc_text(c) for c in self.chunks])
        self.sem_emb, self.sem_vecs, self.sem_error, self._qcache = None, None, None, {}
        self.self_eval = None
        self.sem_min = float(os.environ.get("SEM_MIN", "0.42"))   # 語意向量相似度門檻（只靠向量收進來的段落）
        self.reranker = None
        if os.environ.get("RERANK_MODEL"):   # 選用：cross-encoder 重排序
            from sentence_transformers import CrossEncoder
            self.reranker = CrossEncoder(os.environ["RERANK_MODEL"])
        if openai_ready() if semantic is None else semantic:
            threading.Thread(target=self._build_semantic, daemon=True).start()

    # ---- 語意向量 ----
    def _build_semantic(self, embedder=None):
        try:
            from rag.embed import OpenAIEmbedder
            e = embedder or OpenAIEmbedder()
            v = e.encode([doc_text(c) for c in self.chunks])
            self.sem_emb, self.sem_vecs = e, v
            if os.environ.get("SELF_EVAL", "1") == "1":
                from rag.selfeval import run
                self.self_eval = run(self)
        except Exception as err:          # 不把錯誤細節回給使用者，只留類別名稱
            self.sem_error = type(err).__name__

    @property
    def embedder_name(self):
        return self.sem_emb.name if self.sem_vecs is not None else self.emb.name

    def _vector(self, q):
        if self.sem_vecs is not None:
            try:
                if q not in self._qcache:
                    if len(self._qcache) > 256:
                        self._qcache.clear()
                    self._qcache[q] = self.sem_emb.encode([q])[0]
                return self.sem_vecs @ self._qcache[q], True
            except Exception:
                pass
        return self.vecs @ self.emb.encode([q])[0], False

    # ---- 關鍵字 ----
    def _keyword(self, q, terms):
        tags = expand_tags(q)
        extra = " ".join(terms)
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

    def search(self, q: str, k: int = 5, mode: str = "advanced", min_kw: float = 4.0, min_vec: float = 0.045,
               terms: list[str] | None = None):
        if terms is None:
            terms = expand(q) if mode == "advanced" else []
        vq = q + ("（" + "、".join(terms) + "）" if terms else "")
        vs, semantic = self._vector(vq)
        vmin = self.sem_min if semantic else min_vec
        if mode == "naive":
            idx = [i for i in np.argsort(-vs)[:k] if vs[i] >= vmin]
            return [dict(self.chunks[i], score=float(vs[i])) for i in idx]
        ks = self._keyword(q, terms)
        top_kw = [i for i in np.argsort(-ks)[:10] if ks[i] >= min_kw]
        top_vec = [i for i in np.argsort(-vs)[:10] if vs[i] >= vmin]
        rrf = {}
        for rank, i in enumerate(top_kw):
            rrf[i] = rrf.get(i, 0) + 1 / (60 + rank)
        for rank, i in enumerate(top_vec):
            rrf[i] = rrf.get(i, 0) + 1 / (60 + rank)
        # 雜湊向量沒有語意：只有向量相似、關鍵字完全沒命中的段落不收，避免「看起來像」但無關的原文。
        # 語意向量：相似度超過門檻的段落也收進來。
        cand = [i for i in rrf if i in top_kw or semantic]
        if self.reranker and cand:
            sc = self.reranker.predict([(q, doc_text(self.chunks[i])) for i in cand])
            order = [i for _, i in sorted(zip(sc, cand), key=lambda x: -x[0])]
        else:
            order = sorted(cand, key=lambda i: -(rrf[i] + 0.01 * ks[i] + (0.02 * vs[i] if semantic else 0)))
        return [dict(self.chunks[i], score=round(float(rrf[i]), 4)) for i in order[:k]]

def classical_terms(q: str) -> str:
    """舊名稱相容：本機對照表的古文關鍵詞。"""
    return " ".join(local_terms(q))
