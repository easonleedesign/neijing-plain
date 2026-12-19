"""生成與引文比對（P8）。
有設定 Claude API 時：模型只能根據檢索到的段落回答，輸出 JSON {answer, quotes[{text, chapter}]}；
每段 quote 都要在檢索到的原文裡逐字找到，對不上就刪除，刪光就回「內經沒有直接談到」。
沒有設定時（本機示範、CI）：改用擷取式回答，直接拼接段落的白話，不呼叫任何外部服務。"""
import json, os
from neijing_core.safety import output_ok

NO_ANSWER = "內經沒有直接談到這個問題。"
SYSTEM = """你是「黃帝內經說人話」的解說員，用繁體中文（台灣用語）、白話、120 字以內回答。
規則：
1. 只能根據使用者訊息裡編號的《黃帝內經》原文段落回答，不能用段落以外的知識。
2. 段落沒有談到的，answer 寫「內經沒有直接談到這個問題。」，quotes 留空。
3. 不做診斷、不開處方、不提藥名與劑量、不宣稱療效。
4. 開頭用「從傳統觀點來看，」。
5. quotes 只能逐字複製段落裡的原文短句，並附篇名（例如「素問・四氣調神大論」）。"""
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["answer", "quotes"],
          "properties": {"answer": {"type": "string"},
                         "quotes": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                                    "required": ["text", "chapter"],
                                    "properties": {"text": {"type": "string"}, "chapter": {"type": "string"}}}}}}

def verify_quotes(quotes, passages):
    """逐字比對：quote 必須是某段檢索原文的子字串，篇名也要一致。"""
    kept = []
    for q in quotes or []:
        t, ch = (q.get("text") or "").strip(), (q.get("chapter") or "").strip()
        if t and any(t in p["text"] and (not ch or ch == p["chapter"]) for p in passages):
            kept.append({"text": t, "chapter": ch or next(p["chapter"] for p in passages if t in p["text"])})
    return kept

def extractive(passages):
    ans = "從傳統觀點來看，" + "；".join(p["plain"].rstrip("。") for p in passages[:2] if p.get("plain")) + "。"
    return {"answer": ans, "quotes": [{"text": p["text"], "chapter": p["chapter"]} for p in passages[:3]], "generator": "extractive"}

def claude_answer(question, passages):
    import anthropic
    model = os.environ["CLAUDE_MODEL"]   # 必填，見 README
    blocks = "\n".join(f"[{i + 1}]《{p['chapter']}》{p['text']}（白話：{p['plain']}）" for i, p in enumerate(passages))
    client = anthropic.Anthropic()        # 金鑰只放伺服器端環境變數
    r = client.messages.create(
        model=model, max_tokens=2000, system=SYSTEM,
        output_config={"effort": os.environ.get("CLAUDE_EFFORT", "low"), "format": {"type": "json_schema", "schema": SCHEMA}},
        messages=[{"role": "user", "content": f"原文段落：\n{blocks}\n\n使用者的問題：{question}"}],
    )
    if r.stop_reason == "refusal":
        return {"answer": NO_ANSWER, "quotes": [], "generator": "claude-refused"}
    data = json.loads(next(b.text for b in r.content if b.type == "text"))
    data["generator"] = "claude"
    return data

def answer(question, passages):
    if not passages:
        return {"answer": NO_ANSWER, "quotes": [], "generator": "none"}
    use_claude = bool(os.environ.get("CLAUDE_MODEL"))
    data = claude_answer(question, passages) if use_claude else extractive(passages)
    data["quotes"] = verify_quotes(data.get("quotes"), passages)
    if not output_ok(data.get("answer")):          # 模型輸出出現藥物、劑量、療效字眼就不顯示
        data = extractive(passages); data["quotes"] = verify_quotes(data["quotes"], passages); data["generator"] += "+filtered"
    if not data["quotes"]:
        return {"answer": NO_ANSWER, "quotes": [], "generator": data.get("generator")}
    return data
