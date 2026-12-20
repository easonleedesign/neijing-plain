# 黃帝內經說人話

把《黃帝內經》說成今天用得上的話：以二十四節氣與《內經》原文為底，用白話整理傳統養生觀念。

網站：從 `docs/` 用 GitHub Pages 發布（開啟方式見下方「GitHub Pages」）。

> **醫療免責**：本站內容為傳統養生知識整理，僅供參考，不能取代醫師診斷與治療。身體不適或正在用藥，請諮詢合格醫師或中醫師；緊急狀況請撥 119。有傷害自己的念頭，請撥衛福部安心專線 1925。

## 功能
- **今日節氣**：依當天節氣換配色與山水插畫，給起居、飲食、心情建議，附天時盤與十二時辰。
- **不舒服找穴位**：回答三個問題，先檢查需要就醫的情況，再推薦穴位並在 3D 人體上示範怎麼找。
- **辦公室按摩**：肩頸、眼睛、手腕三組 3 分鐘按摩，有語音與 3D 示範。
- **內經問答**：用白話問，回答附《內經》原文與篇名；另可查核轉傳的養生文。
- 問答的 AI 整理會從《素問》《靈樞》全文找原文；全文資料在 `docs/data/neijing-full.json`，只用來核對後端引用的原文，網站上沒有全文閱讀介面。
- **陰陽五行**：從身體狀態看五行相生相剋。
- **3D 人體穴位圖**（`docs/atlas/`）：14 經絡、62 個穴位，點穴位後鏡頭帶你去找。穴位位置為示意，未經醫學驗證。

## 資料夾
| 資料夾 | 內容 |
| --- | --- |
| `docs/` | GitHub Pages 網站（組好的單頁網站、3D 人體穴位圖、語音檔、安全測試頁、每日 `today.json`；`config.js` 填問答後端網址） |
| `web/` | 網站原始碼，`python web/build.py` 組成 `docs/index.html` |
| `atlas/` | 3D 人體穴位圖原始碼（Vite + React + three.js），`npm ci && npm run build` 後把 `dist/` 複製到 `docs/atlas/` |
| `data/` | 節氣、時辰、五行、經脈、穴位、117 段精選原文、《素問》《靈樞》全文（`neijing_fulltext.json`）等 JSON，網站與後端共用 |
| `safety/` | 安全守門規則、30＋30 題測試、上線前人工審查清單 |
| `neijing_core/` | Python 共用核心：節氣、時辰、檢索、安全規則 |
| `mcp_server/` | MCP server「neijing-tools」（get_solar_term、get_shichen、search_neijing） |
| `rag/` | 內經問答 RAG 後端（FastAPI `/api/ask`，LLM 用 OpenAI API），部署設定在 `render.yaml`、`Dockerfile` |
| `eval/` | 50 題白話提問、30 題拒答題、評測腳本與報告 |
| `scripts/` | `gen_today.py`：產生每日今日卡快取 |
| `.github/workflows/daily-card.yml` | 每天台灣時間 00:05 產生 `docs/today.json`；安全測試或評測沒過就不提交 |

## 本機檢查
```bash
node safety/run_safety_tests.js
pip install -r requirements-mcp.txt && python mcp_server/test_client.py
pip install -r requirements-rag.txt && python -m rag.ingest && python eval/run_eval.py
```

## GitHub Pages
Settings → Pages → Build and deployment：Source 選「Deploy from a branch」，Branch 選 `main`、資料夾選 `/docs`。

## 來源與授權
- **《黃帝內經》全文**（`data/neijing_fulltext.json`、`docs/data/neijing-full.json`）：轉錄來自[漢籍リポジトリ（Kanseki Repository）](https://www.kanripo.org/)，以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授權。
  - 《素問》：[KR3e0001 tls 分支](https://github.com/kanripo/KR3e0001/tree/tls)，已標點；每段與[四部叢刊本（KR3e0001 主分支）](https://github.com/kanripo/KR3e0001)比對用字並標出差異。
  - 《靈樞》：[KR3e0002](https://github.com/kanripo/KR3e0002)，四部叢刊本；本站刪去注文與卷末音釋、異體字改通行字，標點與分段由 AI 加上（程式檢查沒有改字），未經人工校對。
  - 本站的分段、標點、用字轉換與比對標註為改作，同樣以 CC BY-SA 4.0 授權。兩書都還沒與顧從德本逐字校對。產生方式見 `scripts/fulltext/`。
- **《黃帝內經》精選 117 段（附白話）**：後 78 段（p40–p117）的原文逐字取自上面的漢籍リポジトリ全文轉錄（CC BY-SA 4.0），《靈樞》部分的標點由 AI 加上、未經人工校對；每段的 `full_id` 對應全文段落。前 39 段（p1–p39）：比對與篇章連結來自 [黃帝內經原文在線（huangdineijing.org）](https://www.huangdineijing.org/)，以 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權；本站把原文轉為繁體，並與 [再探針灸大成網站](https://acupun.site/huangdineijing/suwen01.html) 交叉核對用字。白話說明為本站自寫。上線前仍需選定底本逐字校對。
- **節氣日期時刻**：中央氣象署 115、116 年日曆資料表。
- **按摩教練語音**（`docs/voice/`）：用 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 與 matcha-icefall-zh-baker 中文語音模型事先錄成。該模型的訓練資料（標貝中文語料）**僅限非商業用途**，商業使用前必須換成可商用的語音。
- **3D 人體模型與山水插畫**：本專案原創程式生成。
- **程式碼**：[MIT 授權](LICENSE)。three.js 與 meshoptimizer 為各自的 MIT 授權。
- **文字內容**：白話說明、穴位與節氣文字、`data/` 裡的資料（全文資料除外，見上）以 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 授權：可轉載與改作，須標示出處，不得商用。《黃帝內經》原文本身為公有領域。

## 還沒做的
- 問答後端還沒部署。LLM 用 OpenAI API（也支援 Claude），金鑰只放後端主機；沒有設定時用擷取式回答。部署選項、型號與費用見 `DEPLOY.md`。
- 全文與顧從德本逐字校對、《靈樞》標點人工校對、LoRA 微調與 GraphRAG 列在下一階段。問答檢索已改用 OpenAI 語意向量與古文關鍵詞改寫，說明見 `DEPLOY.md` 第 4 節。
