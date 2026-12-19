"""向量化。預設用離線的「字 n-gram 雜湊向量」，不需要下載模型或 API 金鑰，方便本機與 CI 測試；
正式版可設 EMBED_BACKEND=st 與 EMBED_MODEL（例如中文句向量模型）改用 sentence-transformers。"""
import hashlib, math, os, re
import numpy as np

_PUNCT = re.compile(r"[\s，。、；：！？「」『』（）()《》〈〉・,.;:!?\-—…]+")

class HashingEmbedder:
    name = "hashing-char-ngram-v1"
    def __init__(self, dim: int = 4096, ngrams=(1, 2, 3)):
        self.dim, self.ngrams = dim, ngrams
        self.idf = None
    def _grams(self, text):
        for seg in _PUNCT.split(text or ""):
            for n in self.ngrams:
                for i in range(len(seg) - n + 1):
                    yield seg[i:i + n]
    def _h(self, g):
        return int.from_bytes(hashlib.blake2b(g.encode(), digest_size=4).digest(), "little") % self.dim
    def fit(self, texts):
        df = np.zeros(self.dim)
        for t in texts:
            for j in {self._h(g) for g in self._grams(t)}:
                df[j] += 1
        self.idf = np.log((1 + len(texts)) / (1 + df)) + 1
        return self
    def encode(self, texts):
        out = np.zeros((len(texts), self.dim), dtype=np.float32)
        for r, t in enumerate(texts):
            for g in self._grams(t):
                out[r, self._h(g)] += 1.0 + 0.5 * (len(g) - 1)   # 長一點的 n-gram 權重高一些
        if self.idf is not None:
            out *= self.idf
        out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-9
        return out
    def state(self):
        return {"name": self.name, "dim": self.dim, "idf": self.idf.tolist() if self.idf is not None else None}
    @classmethod
    def from_state(cls, s):
        e = cls(dim=s["dim"]); e.idf = np.array(s["idf"]) if s["idf"] is not None else None; return e

class SentenceTransformerEmbedder:
    def __init__(self, model: str):
        from sentence_transformers import SentenceTransformer  # 選用套件
        self.name, self.m = f"st:{model}", SentenceTransformer(model)
    def fit(self, texts): return self
    def encode(self, texts):
        return np.asarray(self.m.encode(list(texts), normalize_embeddings=True), dtype=np.float32)
    def state(self): return {"name": self.name}

def make_embedder(state=None):
    if os.environ.get("EMBED_BACKEND") == "st":
        return SentenceTransformerEmbedder(os.environ["EMBED_MODEL"])
    return HashingEmbedder.from_state(state) if state else HashingEmbedder()
