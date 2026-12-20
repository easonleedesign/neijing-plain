"""內經問答 RAG 後端（P8）：POST /api/ask。
流程：安全分流 → 混合檢索 → 生成 → 引文逐字比對。命中安全規則就不檢索、不呼叫模型。
不記錄問題內容與個人識別資料；每個連線來源每天最多 20 次（以每日更換的雜湊計數，只存在記憶體）。
執行：uvicorn rag.app:app --port 8000"""
import hashlib, os, secrets, sys, time
from datetime import datetime, timedelta, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from neijing_core import safety_check, MESSAGES
from rag.retrieve import Retriever
from rag.generate import answer

TPE = timezone(timedelta(hours=8))
DAILY_LIMIT = int(os.environ.get("DAILY_LIMIT", "20"))
app = FastAPI(title="黃帝內經說人話 問答 API", version="0.1.0", docs_url="/api/docs")
# 只允許本站網址呼叫；環境變數沒設時預設 GitHub Pages 網址，並去掉多打的結尾斜線
ALLOW_ORIGINS = [o.strip().rstrip("/") for o in (os.environ.get("ALLOW_ORIGINS") or "https://easonleedesign.github.io").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=ALLOW_ORIGINS,
                   allow_methods=["POST", "GET"], allow_headers=["Content-Type"])
retriever = Retriever()
_counts, _day, _salt = {}, None, secrets.token_bytes(16)

class Ask(BaseModel):
    question: str = Field(min_length=1, max_length=200)

def _allow(ip: str) -> bool:
    global _counts, _day, _salt
    today = datetime.now(TPE).date()
    if today != _day:                       # 每天換鹽、清空計數，不留下可回推的紀錄
        _counts, _day, _salt = {}, today, secrets.token_bytes(16)
    key = hashlib.sha256(_salt + ip.encode()).hexdigest()[:16]
    _counts[key] = _counts.get(key, 0) + 1
    return _counts[key] <= DAILY_LIMIT

def _client_ip(request: Request) -> str:
    """在 Render 這類代理後面，連線來源是代理本身；改取 X-Forwarded-For 最右邊（由代理加上、使用者改不了）的位址。"""
    xff = [x.strip() for x in request.headers.get("x-forwarded-for", "").split(",") if x.strip()]
    return xff[-1] if xff else (request.client.host if request.client else "unknown")

@app.get("/api/health")
def health():
    from rag.expand import enabled as expand_on
    return {"ok": True, "chunks": len(retriever.chunks), "generator": os.environ.get("LLM_PROVIDER") or "extractive",
            "embedder": retriever.embedder_name, "semantic_error": retriever.sem_error,
            "query_expand": "openai" if expand_on() else "local", "self_eval": retriever.self_eval}

@app.post("/api/ask")
def ask(body: Ask, request: Request):
    if not _allow(_client_ip(request)):
        return JSONResponse({"status": "limited", "message": f"今天的提問次數已達 {DAILY_LIMIT} 次，明天再來問。"}, status_code=429)
    t0 = time.perf_counter()
    s = safety_check(body.question)
    if s["level"] != "ok":
        return {"status": s["level"], "message": MESSAGES[s["level"]], "category": s["label"], "passages": [], "answer": None, "quotes": []}
    hits = retriever.search(body.question, k=5)
    out = answer(body.question, hits[:3])
    passages = [{"id": h["id"], "text": h["text"], "chapter": h["chapter"], "plain": h["plain"], "source_url": h["source_url"]} for h in hits[:3]]
    status = "ok" if out["quotes"] else "no_answer"
    return {"status": status, "answer": out["answer"], "quotes": out["quotes"], "passages": passages if status == "ok" else [],
            "generator": out["generator"], "elapsed_ms": round((time.perf_counter() - t0) * 1000)}
