# 問答後端（rag/app.py）的容器，任何支援 Docker 的主機都能用。金鑰在主機的環境變數設定，不放進映像檔。
FROM python:3.12-slim
WORKDIR /app
COPY requirements-rag.txt .
RUN pip install --no-cache-dir -r requirements-rag.txt
COPY data data
COPY neijing_core neijing_core
COPY rag rag
COPY eval/questions.jsonl eval/questions_fulltext.jsonl eval/
RUN python -m rag.ingest
ENV PORT=8000
CMD ["sh", "-c", "uvicorn rag.app:app --host 0.0.0.0 --port ${PORT}"]
