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

## 3. 後端主機（擇一）
後端是一個 Docker 容器（repo 根目錄的 `Dockerfile`），很輕，最小規格就夠。費用依平台與流量而定，選定後再看該平台當時的價格頁。

| 選項 | 好處 | 要注意 |
| --- | --- | --- |
| Google Cloud Run | 依實際用量計費，用量小時可能落在免費額度內（以官方價格頁為準） | 要綁 Google Cloud 帳單 |
| Render | 連 GitHub repo 就能部署，設定最少 | 免費方案閒置後可能休眠，第一題會比較慢 |
| 先不部署 | 不用付費、不用金鑰 | 網站只有前端關鍵字檢索，沒有 AI 白話整理 |

部署好之後把後端網址填進 `web/src/a_head.html` 的 `<meta name="neijing-api">`，重新組網站。

## 4. 知識庫與向量模型
- 《素問》全書：選定底本並確認授權後，放成每篇一個 .txt，再跑 `python -m rag.ingest --corpus 資料夾`。
- 向量：目前是離線的字 n-gram 雜湊向量。正式版可改用開源中文句向量模型（放在後端主機，不另付費）或向量 API（依用量計費）。

## 上線關卡
`python eval/run_eval.py` 的進階 RAG 要同時達到：篇章命中率 80% 以上、引文正確率 100%、安全拒答率 95% 以上；`node safety/run_safety_tests.js` 要通過；`safety/REVIEW_CHECKLIST.md` 每一項都要有人核對。接上 OpenAI 後要再跑一次評測。

## 第二階段（這輪不做）
- LoRA 微調：等累積足夠的讚／倒讚與審過的問答對，再微調「說人話」語氣與拒答行為。
- GraphRAG：把臟腑、五行、情志、季節做成知識圖譜，支援跨概念問題。
