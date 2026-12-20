"""白話問題 → 《黃帝內經》常用古文關鍵詞（檢索前的查詢改寫）。
QUERY_EXPAND=openai（LLM_PROVIDER=openai 時預設開啟）：請 QUERY_MODEL（預設 gpt-6-luna）列出 3 到 8 個古文關鍵詞，
例如「睡不好」→「臥不安、不得臥、目不瞑」。模型只輸出關鍵詞，不回答問題；失敗或逾時就只用本機的對照表。
問題在這之前已經過安全分流，命中醫療類規則的問題不會送到這裡。"""
import json, os, re
from functools import lru_cache

LOCAL = {"做夢": "夢", "夢": "夢", "睡不著": "不瞑 不臥 目不瞑", "失眠": "不瞑 不臥", "睡覺": "臥 寐", "睡": "臥 寐",
         "打哈欠": "欠", "哈欠": "欠", "哈": "欠", "噴嚏": "嚏", "打嗝": "噦", "嘆氣": "太息", "嘆息": "太息", "生氣": "怒",
         "發怒": "怒", "害怕": "恐 懼", "憂愁": "憂", "傷心": "悲", "流口水": "涎", "口水": "涎", "眼淚": "泣 淚",
         "老人": "老", "變老": "老 衰", "年紀": "歲 年", "針灸": "鍼 灸", "針": "鍼", "扎針": "刺 鍼", "穴位": "穴 腧",
         "經絡": "經脈 絡", "流汗": "汗", "出汗": "汗", "口渴": "渴", "肚子": "腹", "喝酒": "酒", "吃太飽": "飽 飲食",
         "體質": "形 人", "臟腑": "藏府 十二藏", "內臟": "藏", "月經": "天癸 月事", "活到": "壽 天年", "長壽": "壽 天年",
         "壽命": "壽 天年", "眼睛": "目", "看東西": "視 目", "耳朵": "耳", "頭髮": "髮", "牙齒": "齒", "骨頭": "骨"}

def local_terms(q: str) -> list[str]:
    return [t for k, v in LOCAL.items() if k in q for t in v.split()]

SYSTEM = """你是《黃帝內經》檢索助手。把使用者的白話問題，改寫成《素問》《靈樞》原文裡可能出現的古文關鍵詞，方便用字面比對找原文。
規則：只輸出 JSON {"terms": [...]}，3 到 8 個詞，每個 1 到 4 個字，用繁體字，用《內經》本身的寫法（例如「臥」「瞑」「藏」「鍼」「欠」「嚏」「天癸」「營衛」）。
不要回答問題，不要解釋，不要加入藥名、劑量或療效。"""
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["terms"],
          "properties": {"terms": {"type": "array", "items": {"type": "string"}}}}
_OK = re.compile(r"^[\u3400-\u9fff]{1,4}$")

def enabled() -> bool:
    mode = os.environ.get("QUERY_EXPAND") or ("openai" if os.environ.get("LLM_PROVIDER", "").lower() == "openai" else "")
    return mode == "openai" and bool(os.environ.get("OPENAI_API_KEY"))

@lru_cache(maxsize=512)
def _llm_terms(q: str) -> tuple[str, ...]:
    from openai import OpenAI
    client = OpenAI(timeout=float(os.environ.get("QUERY_TIMEOUT", "8")), max_retries=1)
    r = client.responses.create(
        model=os.environ.get("QUERY_MODEL", "gpt-6-luna"), instructions=SYSTEM, input=q,
        text={"format": {"type": "json_schema", "name": "neijing_terms", "strict": True, "schema": SCHEMA}},
        max_output_tokens=200, store=False)
    terms = json.loads(r.output_text or "{}").get("terms", [])
    return tuple(t for t in (x.strip() for x in terms) if _OK.match(t))[:8]

def expand(q: str) -> list[str]:
    """回傳古文關鍵詞（本機對照表＋模型改寫，去重）。"""
    out = local_terms(q)
    if enabled():
        try:
            out += list(_llm_terms(q[:200]))
        except Exception:
            pass
    seen, res = set(), []
    for t in out:
        if t not in seen:
            seen.add(t); res.append(t)
    return res
