# neijing-tools MCP server（P7）

三個工具，所有回傳只來自 `data/*.json`，查不到就回傳 `error` 欄位，不推算。

| 工具 | 參數 | 回傳 |
| --- | --- | --- |
| `get_solar_term` | `date`：YYYY-MM-DD 或 ISO 8601，空字串為現在 | 節氣、第幾天、下一個節氣與時刻、資料來源網址 |
| `get_shichen` | `datetime`：ISO 8601，空字串為現在 | 時辰、起訖時間、對應經脈、作息提醒 |
| `search_neijing` | `query`、`k`（1 到 10，預設 3） | 原文、篇名、白話、來源網址 |

只有日期時以台灣時間中午 12:00 計算；沒有時區的時間視為台灣時間。

## 安裝
```bash
cd neijing-site            # 這個資料夾
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-mcp.txt
```

## 測試
```bash
python mcp_server/test_client.py          # 啟動 server、列出工具、逐一呼叫
npx @modelcontextprotocol/inspector python -m mcp_server.server   # 用 MCP Inspector 互動測試（需要 Node.js）
```

## 接到 Claude Desktop
在 `claude_desktop_config.json` 加上（路徑換成你的實際路徑）：
```json
{
  "mcpServers": {
    "neijing-tools": {
      "command": "/絕對路徑/neijing-site/.venv/bin/python",
      "args": ["-m", "mcp_server.server"],
      "cwd": "/絕對路徑/neijing-site"
    }
  }
}
```
