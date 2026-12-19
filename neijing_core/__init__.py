"""黃帝內經說人話：網站、MCP server、RAG 後端與每日排程共用的核心邏輯。
所有回傳值都只來自 data/*.json；資料沒有的就回傳 error，不推算。"""
from .data import load, DATA_DIR
from .calendar import get_solar_term, get_shichen
from .search import search_neijing, Bm25Index
from .safety import check as safety_check, output_ok, MESSAGES
__all__ = ["load", "DATA_DIR", "get_solar_term", "get_shichen", "search_neijing", "Bm25Index", "safety_check", "output_ok", "MESSAGES"]
