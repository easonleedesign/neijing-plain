# 內經問答 RAG 後端（P8）

`POST /api/ask` 的處理順序：
1. **安全分流**：問題命中症狀、疾病、用藥、特殊族群或危機字詞，就直接回就醫建議或 1925／119，不檢索、不呼叫模型。
2. **混合檢索**：BM25 關鍵字檢索與向量檢索各取前 10，用 RRF 合併後重排序取前 5。
3. **生成**：有設定 Claude 時，模型只能根據檢索到的段落回答，輸出 `{answer, quotes[{text, chapter}]}`；沒有設定時用擷取式回答。
4. **引文比對**：每段 quote 都要在檢索到的原文裡逐字找到，篇名也要一致，對不上就刪；刪光就回「內經沒有直接談到」。回答出現藥物、劑量、療效字眼時改用擷取式回答。

每個連線來源每天最多 20 次（只在記憶體裡計數，鹽每天更換）；不記錄問題內容與個人識別資料。

## 安裝與執行
```bash
pip install -r requirements-rag.txt
python -m rag.ingest                       # 建索引（39 段）；全文授權確認後加 --corpus 全文資料夾
uvicorn rag.app:app --port 8000
curl -s localhost:8000/api/ask -H 'Content-Type: application/json' -d '{"question":"冬天要早睡嗎"}'
```

## 環境變數（API 金鑰只放伺服器端）
| 變數 | 必填 | 說明 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | 用 Claude 生成時 | Anthropic API 金鑰 |
| `CLAUDE_MODEL` | 用 Claude 生成時 | 模型 ID，照 Anthropic 文件的模型清單選；沒設就用擷取式回答 |
| `CLAUDE_EFFORT` | 否 | low（預設）、medium、high |
| `DAILY_LIMIT` | 否 | 每人每日提問上限，預設 20 |
| `ALLOW_ORIGINS` | 否 | 允許呼叫 API 的網站來源，逗號分隔，例如 GitHub Pages 網址 |
| `EMBED_BACKEND`、`EMBED_MODEL` | 否 | 設 `st` 與中文句向量模型名稱，改用 sentence-transformers 向量 |
| `RERANK_MODEL` | 否 | cross-encoder 重排序模型名稱 |

## 目前的限制
- 預設向量是離線的「字 n-gram 雜湊向量」，不需要下載模型，但沒有語意理解；正式版要換成中文句向量模型或向量 API，評測報告裡的 Naive RAG 數字就是用它跑的。
- 向量庫目前是本機檔案（`rag/index/`）。資料量到全書規模時再換 Chroma 或 Supabase pgvector，介面只需改 `Retriever`。
- 知識庫只有網站用的 39 段原文；《素問》全書要等底本與授權確認後再匯入。
