"""用官方 SDK 的 stdio client 實際啟動 server、列出工具並逐一呼叫（等同 MCP Inspector 的檢查）。"""
import asyncio, json, sys
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parent.parent

async def main():
    params = StdioServerParameters(command=sys.executable, args=["-m", "mcp_server.server"], cwd=str(ROOT))
    async with stdio_client(params) as (r, w):
        async with ClientSession(r, w) as s:
            await s.initialize()
            tools = await s.list_tools()
            print("工具：", [t.name for t in tools.tools])
            cases = [("get_solar_term", {"date": "2026-12-19"}), ("get_solar_term", {"date": "2026-12-22T04:50"}),
                     ("get_solar_term", {"date": "2030-01-01"}), ("get_shichen", {"datetime": "2026-12-19T23:10"}),
                     ("search_neijing", {"query": "冬天要早睡嗎", "k": 2}), ("search_neijing", {"query": "股票會漲嗎"})]
            for name, args in cases:
                res = await s.call_tool(name, args)
                data = res.structuredContent if getattr(res, "structuredContent", None) else [c.text for c in res.content]
                print(f"\n{name}({args})\n", json.dumps(data, ensure_ascii=False)[:300])

asyncio.run(main())
