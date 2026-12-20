"""生成與引文比對（P8）。
LLM_PROVIDER=openai（OpenAI API）或 anthropic（Claude API）時：模型只能根據檢索到的段落回答，輸出 JSON {answer, quotes[{text, chapter}]}；
每段 quote 都要在檢索到的原文裡逐字找到，對不上就刪除，刪光就回「內經沒有直接談到」。
沒有設定 LLM_PROVIDER 時（本機示範、CI）：改用擷取式回答，直接拼接段落的白話，不呼叫任何外部服務。"""
import json, os
from neijing_core.safety import output_ok

NO_ANSWER = "內經沒有直接談到這個問題。"
SYSTEM = """你是「黃帝內經說人話」的解說員，用繁體中文（台灣用語）、白話、120 字以內回答。
規則：
1. 只能根據使用者訊息裡編號的《黃帝內經》原文段落回答，不能用段落以外的知識。
2. 段落有相關內容就整理回答，可以把幾段合起來說明；段落完全沒有相關內容時，answer 才寫「內經沒有直接談到這個問題。」，quotes 留空。
3. 不做診斷、不開處方、不提藥名與劑量、不宣稱療效。
4. 開頭用「從傳統觀點來看，」。
5. quotes 只能逐字複製段落裡的原文短句（保留原本的標點），並附篇名（例如「素問・四氣調神大論」）。"""
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["answer", "quotes"],
          "properties": {"answer": {"type": "string"},
                         "quotes": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                                    "required": ["text", "chapter"],
                                    "properties": {"text": {"type": "string"}, "chapter": {"type": "string"}}}}}}

import re
_PUNCT = re.compile(r"[\s，。、；：！？「」『』《》〈〉（）()·・.,;:!?\"'…]")
def _norm(x):
    return _PUNCT.sub("", x or "")

def verify_quotes(quotes, passages):
    """逐字比對：quote 必須是某段檢索原文的子字串（忽略標點與空白差異），篇名一律改用該段原文的篇名。
    回傳的 text 取原文裡對應的那一段，確保顯示的字跟原文一模一樣。"""
    kept, seen = [], set()
    for q in quotes or []:
        for piece in re.split(r"[…⋯]+|\.\.\.", (q.get("text") or "")):
            t = _norm(piece)
            if len(t) < 3:
                continue
            for p in passages:
                if t in _norm(p["text"]):
                    exact = _exact_span(p["text"], t)
                    if exact and exact not in seen:
                        seen.add(exact); kept.append({"text": exact, "chapter": p["chapter"]})
                    break
    return kept

def _exact_span(text, normed):
    """在原文裡找出去掉標點後等於 normed 的最短連續片段。"""
    for i in range(len(text)):
        if _norm(text[i]) == "":
            continue
        acc = ""
        for j in range(i, len(text)):
            acc += _norm(text[j])
            if acc == normed:
                return text[i:j + 1]
            if not normed.startswith(acc):
                break
    return None

def extractive(passages):
    plains = [p["plain"].rstrip("。") for p in passages[:2] if p.get("plain")]
    ans = ("從傳統觀點來看，" + "；".join(plains) + "。") if plains else "《黃帝內經》有談到相關內容，請看下面引用的原文。"
    return {"answer": ans, "quotes": [{"text": p["text"], "chapter": p["chapter"]} for p in passages[:3]], "generator": "extractive"}

def claude_answer(question, passages):
    import anthropic
    model = os.environ["CLAUDE_MODEL"]   # 必填，見 README
    client = anthropic.Anthropic()        # 金鑰只放伺服器端環境變數
    r = client.messages.create(
        model=model, max_tokens=2000, system=SYSTEM,
        output_config={"effort": os.environ.get("CLAUDE_EFFORT", "low"), "format": {"type": "json_schema", "schema": SCHEMA}},
        messages=[{"role": "user", "content": _user_msg(question, passages)}],
    )
    if r.stop_reason == "refusal":
        return {"answer": NO_ANSWER, "quotes": [], "generator": "claude-refused"}
    data = json.loads(next(b.text for b in r.content if b.type == "text"))
    data["generator"] = "claude"
    return data

def _user_msg(question, passages):
    blocks = "\n".join(f"[{i + 1}]《{p['chapter']}》{p['text']}" + (f"（白話：{p['plain']}）" if p.get("plain") else "") for i, p in enumerate(passages))
    return f"原文段落：\n{blocks}\n\n使用者的問題：{question}"

def openai_answer(question, passages):
    from openai import OpenAI
    client = OpenAI()   # 讀取伺服器端環境變數 OPENAI_API_KEY
    r = client.responses.create(
        model=os.environ.get("OPENAI_MODEL", "gpt-6.1-terra"),
        instructions=SYSTEM,
        input=_user_msg(question, passages),
        text={"format": {"type": "json_schema", "name": "neijing_answer", "strict": True, "schema": SCHEMA}},
        max_output_tokens=2000,
        store=False,     # 不讓 OpenAI 保存這次對話
    )
    for item in r.output or []:
        for c in getattr(item, "content", None) or []:
            if getattr(c, "type", "") == "refusal":
                return {"answer": NO_ANSWER, "quotes": [], "generator": "openai-refused"}
    if getattr(r, "status", "completed") != "completed" or not r.output_text:
        return {"answer": NO_ANSWER, "quotes": [], "generator": "openai-incomplete"}
    data = json.loads(r.output_text)
    data["generator"] = "openai"
    return data

def answer(question, passages):
    if not passages:
        return {"answer": NO_ANSWER, "quotes": [], "generator": "none"}
    provider = os.environ.get("LLM_PROVIDER", "").lower()
    try:
        if provider == "openai":
            data = openai_answer(question, passages)
        elif provider == "anthropic":
            data = claude_answer(question, passages)
        else:
            data = extractive(passages)
    except Exception:            # 模型服務出錯時退回擷取式回答，不把錯誤細節回給使用者
        data = extractive(passages); data["generator"] = "extractive-fallback"
    data["quotes"] = verify_quotes(data.get("quotes"), passages)
    if not output_ok(data.get("answer")):          # 模型輸出出現藥物、劑量、療效字眼就不顯示
        data = extractive(passages); data["quotes"] = verify_quotes(data["quotes"], passages); data["generator"] += "+filtered"
    if not data["quotes"]:
        return {"answer": NO_ANSWER, "quotes": [], "generator": data.get("generator")}
    return data
