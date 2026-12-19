"""neijing-tools：節氣、時辰與《黃帝內經》原文檢索的 MCP server（官方 Python MCP SDK 2.x）。
所有回傳只來自 data/*.json；查不到就回傳 error 欄位與原因，不推算。
執行：python -m mcp_server.server（stdio）"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from mcp.server.mcpserver import MCPServer
from neijing_core import get_solar_term as _term, get_shichen as _shichen, search_neijing as _search

server = MCPServer(
    name="neijing-tools",
    instructions="節氣、十二時辰與《黃帝內經》原文檢索。只回傳資料檔裡的確定值；資料沒有的回傳 error。不提供診斷、藥方或劑量。",
    version="0.1.0",
)

@server.tool(description="查某一天（或某個時間點）的二十四節氣：目前節氣、第幾天、下一個節氣與時刻、資料來源。date 用 YYYY-MM-DD 或 ISO 8601，空字串代表現在（台灣時間）。")
def get_solar_term(date: str = "") -> dict:
    return _term(date)

@server.tool(description="查某個時間點的十二時辰：時辰名稱、起訖時間、對應經脈與作息提醒。datetime 用 ISO 8601，空字串代表現在（台灣時間）。")
def get_shichen(datetime: str = "") -> dict:
    return _shichen(datetime)

@server.tool(description="用白話問題檢索《黃帝內經》原文段落，回傳原文、篇名、白話與來源網址。k 為筆數（1 到 10）。")
def search_neijing(query: str, k: int = 3) -> dict:
    return _search(query, k)

if __name__ == "__main__":
    server.run("stdio")
