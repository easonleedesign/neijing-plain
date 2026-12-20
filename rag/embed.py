"""向量化。預設用離線的「字 n-gram 雜湊向量」，不需要下載模型或 API 金鑰，方便本機與 CI 測試。
EMBED_BACKEND=openai（沒設定而 LLM_PROVIDER=openai 時也會開啟）：改用 OpenAI 語意向量（EMBED_MODEL，預設 text-embedding-3-small），需要伺服器端的 OPENAI_API_KEY。
  原文向量在後端啟動時算一次放在記憶體（rag/retrieve.py），每題只多算一次問題向量；沒有金鑰或呼叫失敗時退回雜湊向量。
EMBED_BACKEND=st：用 sentence-transformers 本機模型（EMBED_MODEL）。"""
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

class OpenAIEmbedder:
    """OpenAI 語意向量。只送原文與使用者問題，不送任何個人資料。"""
    def __init__(self, model: str | None = None, batch: int = 256):
        from openai import OpenAI
        self.model = model or os.environ.get("EMBED_MODEL", "text-embedding-3-small")
        self.name, self.batch = f"openai:{self.model}", batch
        self.client = OpenAI(timeout=float(os.environ.get("EMBED_TIMEOUT", "20")), max_retries=2)
    def fit(self, texts): return self
    def encode(self, texts):
        texts = [t[:2000] or " " for t in texts]
        rows = []
        for i in range(0, len(texts), self.batch):
            r = self.client.embeddings.create(model=self.model, input=texts[i:i + self.batch])
            rows += [d.embedding for d in sorted(r.data, key=lambda d: d.index)]
        out = np.asarray(rows, dtype=np.float32)
        out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-9
        return out
    def state(self): return {"name": self.name}

def openai_ready() -> bool:
    """EMBED_BACKEND 沒設定時，LLM_PROVIDER=openai 就一併用 OpenAI 語意向量（設 EMBED_BACKEND=hash 可關閉）。"""
    backend = os.environ.get("EMBED_BACKEND") or ("openai" if os.environ.get("LLM_PROVIDER", "").lower() == "openai" else "")
    return backend == "openai" and bool(os.environ.get("OPENAI_API_KEY"))

def make_embedder(state=None):
    if os.environ.get("EMBED_BACKEND") == "st":
        return SentenceTransformerEmbedder(os.environ["EMBED_MODEL"])
    return HashingEmbedder.from_state(state) if state else HashingEmbedder()
