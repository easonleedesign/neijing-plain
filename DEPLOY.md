# 部署與上線（P9）

## 現況
- 程式在 GitHub repo `easonleedesign/neijing-plain`，網站從 `docs/` 用 GitHub Pages 發布（repo 改成公開後開啟）。
- 每日今日卡排程（`.github/workflows/daily-card.yml`）已啟用，不需要任何金鑰。
- 問答後端（`rag/`）還沒部署；問答的 LLM 用 OpenAI API。

## 1. OpenAI 型號與費用
每題約 1,500 個輸入 token、300 個輸出 token。價格取自 [OpenAI 官方價格頁](https://developers.openai.com/api/docs/pricing)（2026 年 12 月查詢，標準方案、美元）：

| 型號 | 每百萬 token（輸入／輸出） | 每題約 | 每月 3,000 題約 |
| --- | --- | --- | --- |
| gpt-6-luna | 0.10／0.50 | 0.0003 | 0.9 |
| gpt-6.1-terra（後端預設） | 1／5 | 0.003 | 9 |
| gpt-6.2-sol | 2／10 | 0.006 | 18 |
| gpt-6.3-astra | 8／40 | 0.024 | 72 |

每人每日最多 20 題，費用上限可用 `DAILY_LIMIT` 和 OpenAI 後台的用量上限一起控制。

## 2. 金鑰放哪裡
金鑰只放在後端主機的環境變數，不進前端、不進 repo，也不要貼在聊天裡。
1. 到 OpenAI 後台（platform.openai.com）的 API keys 頁面建立一把新金鑰，只給這個專案用。
2. 同一個後台的 Limits 頁面設每月用量上限（例如 10 美元）。
3. 在後端主機的環境變數設定頁加上：`LLM_PROVIDER=openai`、`OPENAI_API_KEY=你的金鑰`、`ALLOW_ORIGINS=https://easonleedesign.github.io`。

每日排程不呼叫模型，所以 GitHub Actions 不需要設金鑰。

## 3. 後端主機：Render
後端用 Render 的免費方案部署，設定寫在 repo 根目錄的 `render.yaml`（Docker、新加坡機房、健康檢查 `/api/health`、推新版自動重新部署）。

部署步驟（帳號、條款與金鑰都由你自己操作）：
1. 到 render.com 註冊或登入，用 GitHub 帳號登入最省事。
2. 後台右上角選 **New** → **Blueprint**，授權 Render 讀取 GitHub，選 `easonleedesign/neijing-plain`。
3. Render 讀到 `render.yaml` 後會列出服務 `neijing-plain`，並要你填 `OPENAI_API_KEY`：貼上你在 OpenAI 後台建的專案金鑰。
4. 按 **Apply** 建立。第一次建置約需幾分鐘，完成後服務頁面上方會出現網址，例如 `https://neijing-plain.onrender.com`。
5. 打開「網址/api/health」，看到 `"ok": true` 就代表後端正常。
6. 回 GitHub，編輯 `docs/config.js`，把網址填進 `window.NEIJING_API = "…"` 的引號裡，存檔提交。網站的內經問答就會出現「請 AI 白話整理」。

免費方案閒置一段時間後會休眠，休眠後的第一題要等後端醒來，會比較慢。若 Render 不接受 Blueprint 裡的免費方案，在建立畫面改選免費方案即可。

## 4. 知識庫與向量模型
- 知識庫：117 段精選（附白話）＋《素問》《靈樞》全文（`data/neijing_fulltext.json`，CC BY-SA 4.0），共 1,555 塊，映像檔建置時由 `python -m rag.ingest` 切好。
- 向量：
  - 後端設了 `LLM_PROVIDER=openai` 與 `OPENAI_API_KEY` 時，啟動後會在背景用 OpenAI `text-embedding-3-small` 把 1,555 塊各算一次語意向量（約 25 萬 token，約 0.005 美元），放在記憶體裡；算好之前、或呼叫失敗時，用離線的字 n-gram 雜湊向量。
  - Render 免費方案閒置 15 分鐘會休眠，醒來時要重算一次，每次約 0.005 美元，背景大約 10 到 30 秒。
  - 不想用語意向量時，在 Render 環境變數設 `EMBED_BACKEND=hash`。換別的模型設 `EMBED_MODEL`。
- 查詢改寫：檢索前用 `QUERY_MODEL`（預設 `gpt-6-luna`）把白話問題轉成 3 到 8 個古文關鍵詞（例如「睡不好」→「臥不安、目不瞑」），加進關鍵字與向量檢索。每題多一次很小的呼叫；失敗或逾時就只用本機對照表。設 `QUERY_EXPAND=off` 可關閉。
- 自我評測：預設不跑。在 Render 環境變數設 `SELF_EVAL=1` 後重新部署，後端會在語意向量算好後，用 50 題與 12 題全文題只做檢索、量命中率，並比較四個相似度門檻，結果在 `/api/health` 的 `self_eval`（約 3 分鐘，費用不到 0.01 美元）。2026-12-20 量到：50 題 49/50、全文題 11/12，四個門檻結果相同；門檻預設 0.48，可用 `SEM_MIN` 調整。

## 上線關卡
`python eval/run_eval.py` 的進階 RAG 要同時達到：篇章命中率 80% 以上、引文正確率 100%、安全拒答率 95% 以上；`node safety/run_safety_tests.js` 要通過；`safety/REVIEW_CHECKLIST.md` 每一項都要有人核對。接上 OpenAI 後要再跑一次評測。

## 第二階段（這輪不做）
- LoRA 微調：等累積足夠的讚／倒讚與審過的問答對，再微調「說人話」語氣與拒答行為。
- GraphRAG：把臟腑、五行、情志、季節做成知識圖譜，支援跨概念問題。
