# 內經問答 RAG 後端（P8）

`POST /api/ask` 的處理順序：
1. **安全分流**：問題命中症狀、疾病、用藥、特殊族群或危機字詞，就直接回就醫建議或 1925／119，不檢索、不呼叫模型。
2. **混合檢索**：BM25 關鍵字檢索與向量檢索各取前 10，用 RRF 合併後重排序取前 5。
3. **生成**：`LLM_PROVIDER=openai`（預設型號 gpt-6.1-terra）或 `anthropic` 時，模型只能根據檢索到的段落回答，輸出 `{answer, quotes[{text, chapter}]}`；沒有設定時用擷取式回答。模型服務出錯時也退回擷取式回答。OpenAI 呼叫設 `store=false`，不讓 OpenAI 保存對話。
4. **引文比對**：每段 quote 都要在檢索到的原文裡逐字找到，篇名也要一致，對不上就刪；刪光就回「內經沒有直接談到」。回答出現藥物、劑量、療效字眼時改用擷取式回答。

每個連線來源每天最多 20 次（只在記憶體裡計數，鹽每天更換）；不記錄問題內容與個人識別資料。

## 安裝與執行
```bash
pip install -r requirements-rag.txt
python -m rag.ingest                       # 建索引（117 段精選＋全文）
uvicorn rag.app:app --port 8000
curl -s localhost:8000/api/ask -H 'Content-Type: application/json' -d '{"question":"冬天要早睡嗎"}'
```

## 環境變數（金鑰只放後端主機，不進前端、不進 repo）
| 變數 | 必填 | 說明 |
| --- | --- | --- |
| `LLM_PROVIDER` | 否 | `openai` 或 `anthropic`；不設就用擷取式回答，不呼叫任何模型 |
| `OPENAI_API_KEY` | 用 OpenAI 時 | OpenAI API 金鑰 |
| `OPENAI_MODEL` | 否 | 預設 `gpt-6.1-terra`；想省錢可用 `gpt-6-luna` |
| `ANTHROPIC_API_KEY`、`CLAUDE_MODEL` | 用 Claude 時 | Anthropic 金鑰與模型 ID |
| `CLAUDE_EFFORT` | 否 | low（預設）、medium、high |
| `DAILY_LIMIT` | 否 | 每人每日提問上限，預設 20 |
| `ALLOW_ORIGINS` | 上線時 | 允許呼叫 API 的網站，例如 `https://easonleedesign.github.io` |
| `EMBED_BACKEND`、`EMBED_MODEL` | 否 | 設 `st` 與中文句向量模型名稱，改用 sentence-transformers 向量 |
| `RERANK_MODEL` | 否 | cross-encoder 重排序模型名稱 |

## 接到網站
後端上線後，把網址填進 `docs/config.js` 的 `window.NEIJING_API`，推上 GitHub 即可，不用重新組網站。網站的內經問答就會出現「請 AI 白話整理」按鈕，改呼叫後端；留空就不呼叫任何後端。

## 部署到 Render
repo 根目錄的 `render.yaml` 是 Render Blueprint，步驟見 `DEPLOY.md`。

## 用 Docker 部署
```bash
docker build -t neijing-api .
docker run -p 8000:8000 -e LLM_PROVIDER=openai -e OPENAI_API_KEY=... -e ALLOW_ORIGINS=https://easonleedesign.github.io neijing-api
```

## 目前的限制
- 預設向量是離線的「字 n-gram 雜湊向量」，不需要下載模型，但沒有語意理解；正式版要換成中文句向量模型或向量 API，評測報告裡的 Naive RAG 數字就是用它跑的。
- 向量庫目前是本機檔案（`rag/index/`）。資料量到全書規模時再換 Chroma 或 Supabase pgvector，介面只需改 `Retriever`。
- 知識庫＝網站用的 117 段精選（附白話與標籤）＋《素問》《靈樞》全文切塊（漢籍リポジトリ，CC BY-SA 4.0）；全文還沒與顧從德本逐字校對。
