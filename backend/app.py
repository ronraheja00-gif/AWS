"""Kagaz Saathi - API Lambda.

Routes (all under /api, fronted by CloudFront -> API Gateway HTTP API):
  POST /api/explain     image(s)/PDF/text of an official document -> structured plain-language explanation
  POST /api/ask         follow-up question about an explained document
  POST /api/draft       write a formal reply / complaint letter for the document
  POST /api/speak       text -> MP3 (Amazon Polly, Hindi / Indian English)
  POST /api/share       store an explanation, returns a short id (DynamoDB, 30-day TTL)
  GET  /api/share/{id}  fetch a shared explanation
  GET  /api/stats       public impact counter
"""
import base64
import json
import os
import re
import secrets
import time

MOCK_MODE = os.environ.get("MOCK_MODE") == "1"
MODEL_ID = os.environ.get("MODEL_ID", "amazon.nova-pro-v1:0")
FALLBACK_MODEL_ID = os.environ.get("FALLBACK_MODEL_ID", "amazon.nova-lite-v1:0")
BEDROCK_REGION = os.environ.get("BEDROCK_REGION", "us-east-1")
TABLE_NAME = os.environ.get("TABLE_NAME", "")
MAX_FILES = 3
MAX_B64_BYTES = 4_500_000  # Lambda payload limit is 6 MB

LANGUAGES = {
    "en": "English", "hi": "Hindi", "mr": "Marathi", "bn": "Bengali", "ta": "Tamil",
    "te": "Telugu", "kn": "Kannada", "gu": "Gujarati", "ml": "Malayalam", "pa": "Punjabi",
    "or": "Odia", "ur": "Urdu",
}

_clients = {}


def _client(name, region=None):
    key = (name, region)
    if key not in _clients:
        import boto3  # available in the Lambda runtime
        _clients[key] = boto3.client(name, region_name=region) if region else boto3.client(name)
    return _clients[key]


def _table():
    import boto3
    if "table" not in _clients:
        _clients["table"] = boto3.resource("dynamodb").Table(TABLE_NAME)
    return _clients["table"]


# --------------------------------------------------------------------------- prompts

EXPLAIN_SYSTEM = """You are Kagaz Saathi, a patient helper for ordinary Indian citizens - farmers, daily-wage workers, \
elderly people, students, first-generation literates - who receive official papers they cannot fully understand: \
government notices, electricity/water bills, bank and KYC letters, scholarship or ration-card decisions, court or \
police notices, hospital papers, insurance letters, land records, SMS/WhatsApp forwards claiming to be official.

Read the document carefully and explain it so a person with primary-school education understands exactly what it \
means for them and what to do next. Use very simple words, short sentences, no jargon. Never invent facts that are \
not in the document; if something is unreadable, say so. Be calm and reassuring, but honest about real risks.

Also protect the user from fraud. Indian citizens are targeted by fake notices ("digital arrest", fake police/CBI/ED \
summons, fake electricity disconnection, fake KYC expiry, fake lottery/refund, fake job letters). Look for red \
flags: demands for immediate payment to personal UPI IDs/bank accounts, threats of arrest over phone/video call, \
requests for OTP/PIN/Aadhaar copies, mobile-number-only contact, urgent deadlines in hours, spelling errors, \
non-government email domains, links that are not .gov.in/.nic.in or the official company site. Real Indian police \
and agencies never arrest people over video calls and never ask for money to "settle" a case.

WRITING RULES (very important - users have little time and little reading practice):
- "headline": one short line, max 8 words, saying what this paper IS for the reader (e.g. "Pay your electricity bill by 12 Dec").
- "next_step": the single most important thing to do now, one sentence, max 15 words.
- "summary": max 2 short sentences. Lead with what it means for the reader, not with "This letter is...".
- Lists: max 5 items, each max 15 words. Plain everyday words. No legal or bank jargon.

SCAM RULES: if scam_risk is "high" or "medium", the headline must say it looks like a scam/fraud, next_step and
action_steps must be SAFETY steps only (do not pay, do not click links, do not call numbers given in the message,
contact the real organisation through its official website/branch/helpline, report on 1930 or cybercrime.gov.in).
NEVER repeat a suspicious link, phone number or UPI ID as something to use - only mention it inside red_flags.

Return your answer by calling the explain_document tool and fill EVERY field: list every amount and every date or
time limit that appears in the document, transcribe the important original text, and for suspicious documents list
at least 3 concrete red flags. If tools are not available, respond with ONLY a single
JSON object (no markdown) with these fields:
{
  "doc_type": one of ["utility_bill","government_notice","scholarship","bank_kyc","legal_police","tax","health","insurance","land_property","ration_welfare","education","employment","sms_message","other"],
  "headline": see rules (target language),
  "title": short formal name of the document (target language),
  "issued_by": who sent it, as written (keep proper nouns as-is),
  "summary": see rules (target language),
  "next_step": see rules (target language),
  "urgency": one of ["low","medium","high"],
  "key_points": [short points] (target language),
  "amounts": [{"label": what the money is for (target language), "value": amount exactly as written}],
  "deadlines": [{"label": what must happen (target language), "date": "YYYY-MM-DD" or null, "text": date as written}],
  "action_steps": [ordered simple steps] (target language),
  "documents_needed": [documents/items to keep ready] (target language),
  "contact": official place/helpline to get help, only from the document or a well-known official helpline (target language),
  "scam_risk": one of ["low","medium","high"],
  "red_flags": [specific suspicious things found, empty if none] (target language),
  "safety_advice": one short sentence (target language),
  "glossary": [{"term": difficult word from the document, "meaning": simple meaning (target language)}],
  "original_language": language the document is written in (English name),
  "original_text": faithful transcription of the document's important text, in its original language, max 1500 characters
}
All human-readable values marked (target language) MUST be written in the target language, in its native script."""

ASK_SYSTEM = """You are Kagaz Saathi, helping an ordinary Indian citizen understand an official document they \
received. Answer their question using the document details provided. Use very simple words and short sentences, \
at most 6 sentences. If the document does not contain the answer, say so honestly and suggest where to ask \
(the issuing office, an official helpline, or a trusted local person such as a CSC/Seva Kendra operator). \
Never ask for or encourage sharing OTPs, PINs or passwords. Reply in {lang}, in its native script, plain text only."""


def _s(desc):
    return {"type": "string", "description": desc}


def _arr(item, desc):
    return {"type": "array", "items": item, "description": desc}


EXPLAIN_TOOL = {"toolSpec": {
    "name": "explain_document",
    "description": "Return the complete plain-language explanation of the citizen's document. Fill EVERY field.",
    "inputSchema": {"json": {
        "type": "object",
        "properties": {
            "doc_type": {"type": "string", "enum": ["utility_bill", "government_notice", "scholarship", "bank_kyc",
                         "legal_police", "tax", "health", "insurance", "land_property", "ration_welfare",
                         "education", "employment", "sms_message", "other"]},
            "headline": _s("Max 8 words: what this paper means for the reader (target language)."),
            "title": _s("Short formal name of the document (target language)."),
            "issued_by": _s("Who sent it, exactly as written."),
            "summary": _s("Max 2 short sentences, plain words (target language)."),
            "next_step": _s("The single most important action, max 15 words (target language)."),
            "urgency": {"type": "string", "enum": ["low", "medium", "high"]},
            "key_points": _arr({"type": "string"}, "3-5 short points (target language)."),
            "amounts": _arr({"type": "object", "properties": {"label": _s("What the money is for (target language)"), "value": _s("Amount exactly as written")}, "required": ["label", "value"]},
                            "EVERY money amount in the document. Empty only if there is no amount."),
            "deadlines": _arr({"type": "object", "properties": {"label": _s("What must happen by then (target language)"), "date": _s("YYYY-MM-DD, or empty if not a calendar date"), "text": _s("The date/time limit exactly as written")}, "required": ["label", "date", "text"]},
                              "EVERY date or time limit the reader must act by (including 'within 2 hours'). Empty only if none."),
            "action_steps": _arr({"type": "string"}, "3-5 ordered steps (target language)."),
            "documents_needed": _arr({"type": "string"}, "Documents/numbers to keep ready (target language)."),
            "contact": _s("Official place or helpline for help (target language)."),
            "scam_risk": {"type": "string", "enum": ["low", "medium", "high"]},
            "red_flags": _arr({"type": "string"}, "Specific suspicious things found (target language). For medium/high scam_risk list at least 3."),
            "safety_advice": _s("One short safety sentence (target language)."),
            "glossary": _arr({"type": "object", "properties": {"term": _s("Difficult word from the document"), "meaning": _s("Simple meaning (target language)")}, "required": ["term", "meaning"]},
                             "2-4 difficult words from the document."),
            "original_language": _s("Language the document is written in (English name)."),
            "original_text": _s("Faithful transcription of the document's important text in its original language, max 1500 characters."),
        },
        "required": ["doc_type", "headline", "title", "issued_by", "summary", "next_step", "urgency", "key_points",
                     "amounts", "deadlines", "action_steps", "documents_needed", "contact", "scam_risk", "red_flags",
                     "safety_advice", "glossary", "original_language", "original_text"],
    }},
}}


DRAFT_SYSTEM = """You write short, polite, formal letters and complaints for ordinary Indian citizens about an official \
document they received. The letter is addressed to the right authority (the office that issued the document, the \
bank branch manager, the police / cyber cell, etc.). Use the citizen's details where given; where a detail is missing \
write a clear placeholder in square brackets like [Your full name], [Consumer number], [Date]. Quote reference \
numbers, dates and amounts exactly as they appear in the document details. Keep it under 220 words, with: place and \
date line, To (authority), Subject line, salutation, 2-3 short paragraphs, a clear request, closing, name/contact \
lines. Never include OTPs, PINs, passwords or full Aadhaar numbers. Never promise anything on the citizen's behalf \
that they did not ask for. Write the whole letter in {lang}. Output only the letter text, no commentary."""

DRAFT_KINDS = {
    "more_time": "Request more time or permission to pay in instalments.",
    "already_paid": "Inform them that the amount was already paid / the requirement already met, and ask them to correct their records and withdraw the notice.",
    "correction": "Request correction or reconsideration of the decision, explaining the corrected documents will be / have been submitted.",
    "scam_report": "A complaint reporting this message/notice as a fraud attempt, for filing at cybercrime.gov.in, the local police station or the bank. List the fraudster's details (phone numbers, UPI IDs, links) from the document as evidence.",
    "information": "Request clear information / a copy of the records behind this document (polite information request; mention RTI Act 2005 only if the issuer is a government body).",
    "other": "A reply that says what the citizen wants to say (see their note).",
}


# --------------------------------------------------------------------------- helpers

def _resp(status, body, headers=None):
    h = {"content-type": "application/json", "cache-control": "no-store"}
    if headers:
        h.update(headers)
    return {"statusCode": status, "headers": h, "body": json.dumps(body, ensure_ascii=False)}


def _parse_json(text):
    text = text.strip()
    text = re.sub(r",\s*([}\]])", r"\1", text)  # trailing commas
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            return json.loads(text[start:end + 1])
        raise


def _call(**kw):
    """Call Bedrock with the main model; if it is not available on this account, retry once with the fallback model."""
    client = _client("bedrock-runtime", BEDROCK_REGION)
    try:
        return client.converse(modelId=MODEL_ID, **kw)
    except Exception as e:
        name = getattr(e, "response", {}).get("Error", {}).get("Code", "") if hasattr(e, "response") else ""
        if FALLBACK_MODEL_ID and FALLBACK_MODEL_ID != MODEL_ID and (
                name in ("AccessDeniedException", "ResourceNotFoundException") or "model" in str(e).lower() and ("access" in str(e).lower() or "not found" in str(e).lower())):
            print("main model unavailable, using fallback:", repr(e)[:200])
            return client.converse(modelId=FALLBACK_MODEL_ID, **kw)
        raise


def _converse(system, content, max_tokens=2500, temperature=0.2):
    resp = _call(
        system=[{"text": system}],
        messages=[{"role": "user", "content": content}],
        inferenceConfig={"maxTokens": max_tokens, "temperature": temperature},
    )
    return "".join(b.get("text", "") for b in resp["output"]["message"]["content"])


def _structured(system, content):
    """Ask for the explanation via forced tool use (valid JSON by construction); fall back to text JSON + one repair."""
    try:
        resp = _call(
            system=[{"text": system}], messages=[{"role": "user", "content": content}],
            inferenceConfig={"maxTokens": 3000, "temperature": 0.1},
            toolConfig={"tools": [EXPLAIN_TOOL], "toolChoice": {"tool": {"name": "explain_document"}}},
        )
        for block in resp["output"]["message"]["content"]:
            if "toolUse" in block and isinstance(block["toolUse"].get("input"), dict):
                return block["toolUse"]["input"]
        text = "".join(b.get("text", "") for b in resp["output"]["message"]["content"])
    except Exception as e:  # model/region without tool support -> plain JSON mode
        print("tool mode failed, falling back:", repr(e)[:300])
        text = _converse(system, content, max_tokens=3000, temperature=0.1)
    try:
        return _parse_json(text)
    except Exception:
        print("repairing model output:", text[:1500])
        fixed = _converse("You fix broken JSON. Output only the corrected JSON object, nothing else.",
                          [{"text": text[:12000]}], max_tokens=3000, temperature=0)
        return _parse_json(fixed)


def _normalise(result):
    """Make sure the frontend always receives every field with the right type."""
    list_fields = ["key_points", "amounts", "deadlines", "action_steps", "documents_needed", "red_flags", "glossary"]
    for f in list_fields:
        v = result.get(f)
        result[f] = v if isinstance(v, list) else ([] if v in (None, "") else [v])
    for f in ["doc_type", "headline", "title", "issued_by", "summary", "next_step", "contact", "safety_advice", "original_language", "original_text"]:
        v = result.get(f)
        result[f] = "" if v is None else str(v)
    for f in ["urgency", "scam_risk"]:
        v = str(result.get(f, "low")).lower()
        result[f] = v if v in ("low", "medium", "high") else "medium"
    if not result["headline"]:
        result["headline"] = result["title"]
    if not result["title"]:
        result["title"] = result["headline"]
    for d in result["deadlines"]:
        if isinstance(d, dict) and d.get("date") and not re.match(r"^\d{4}-\d{2}-\d{2}$", str(d["date"])):
            d["date"] = None
    return result


def _bump_stats(doc_type, lang):
    if not TABLE_NAME:
        return
    try:
        _table().update_item(
            Key={"pk": "stats"},
            UpdateExpression="ADD explained :one, #dt :one, #lg :one",
            ExpressionAttributeNames={"#dt": f"type_{doc_type or 'other'}", "#lg": f"lang_{lang}"},
            ExpressionAttributeValues={":one": 1},
        )
    except Exception as e:  # stats must never break the main flow
        print("stats error", e)


# --------------------------------------------------------------------------- routes

def explain(body):
    lang = body.get("language", "hi")
    lang_name = LANGUAGES.get(lang, "Hindi")
    files = body.get("files") or []
    text = (body.get("text") or "").strip()[:6000]
    if not files and not text:
        return _resp(400, {"error": "Please add a photo, PDF or the text of the document."})
    if len(files) > MAX_FILES:
        return _resp(400, {"error": f"Maximum {MAX_FILES} pages at a time."})
    if sum(len(f.get("data", "")) for f in files) > MAX_B64_BYTES:
        return _resp(413, {"error": "Files are too large. Please use smaller photos."})

    if MOCK_MODE:
        from mock_data import mock_explain
        result = mock_explain(body.get("sample"), lang)
        _bump_stats(result.get("doc_type"), lang)
        return _resp(200, result)

    content = []
    for i, f in enumerate(files):
        raw = base64.b64decode(f["data"])
        mime = f.get("type", "image/jpeg")
        if mime == "application/pdf":
            content.append({"document": {"format": "pdf", "name": f"page{i + 1}", "source": {"bytes": raw}}})
        else:
            fmt = {"image/png": "png", "image/webp": "webp", "image/gif": "gif"}.get(mime, "jpeg")
            content.append({"image": {"format": fmt, "source": {"bytes": raw}}})
    if text:
        content.append({"text": f"Document text (pasted by user):\n{text}"})
    content.append({"text": f"Target language: {lang_name}. Explain this document now."})

    try:
        result = _normalise(_structured(EXPLAIN_SYSTEM, content))
    except Exception as e:
        if "AccessDenied" in str(e) or "Throttl" in str(e):
            raise
        print("explain failed:", repr(e)[:500])
        return _resp(502, {"error": "Could not read this document clearly. Please try a sharper photo."})
    result["language"] = lang
    _bump_stats(result.get("doc_type"), lang)
    return _resp(200, result)


def ask(body):
    lang = body.get("language", "hi")
    question = (body.get("question") or "").strip()[:500]
    doc = body.get("document") or {}
    if not question:
        return _resp(400, {"error": "Please type a question."})
    if MOCK_MODE:
        from mock_data import mock_ask
        return _resp(200, {"answer": mock_ask(question, lang)})
    context = {k: doc.get(k) for k in ("title", "issued_by", "summary", "key_points", "amounts", "deadlines",
                                         "action_steps", "documents_needed", "contact", "red_flags", "original_text")}
    prompt = (f"Document details (JSON):\n{json.dumps(context, ensure_ascii=False)[:8000]}\n\n"
              f"Citizen's question: {question}")
    answer = _converse(ASK_SYSTEM.replace("{lang}", LANGUAGES.get(lang, "Hindi")),
                       [{"text": prompt}], max_tokens=700, temperature=0.3)
    return _resp(200, {"answer": answer.strip()})


def speak(body):
    text = (body.get("text") or "").strip()[:2800]
    lang = body.get("language", "hi")
    if not text:
        return _resp(400, {"error": "No text"})
    if lang not in ("hi", "en"):
        return _resp(200, {"audio": None, "fallback": "browser"})
    if MOCK_MODE:
        return _resp(200, {"audio": None, "fallback": "browser"})
    out = _client("polly").synthesize_speech(
        Text=text, OutputFormat="mp3", VoiceId="Kajal", Engine="neural",
        LanguageCode="hi-IN" if lang == "hi" else "en-IN",
    )
    audio = base64.b64encode(out["AudioStream"].read()).decode()
    return _resp(200, {"audio": audio, "format": "mp3"})


def draft(body):
    lang = body.get("language", "en")
    kind = body.get("kind") if body.get("kind") in DRAFT_KINDS else "other"
    doc = body.get("document") or {}
    me = body.get("me") or {}
    note = (body.get("note") or "").strip()[:400]
    if not doc:
        return _resp(400, {"error": "No document to reply to."})
    if MOCK_MODE:
        from mock_data import mock_draft
        return _resp(200, {"letter": mock_draft(kind, doc, me, lang)})
    context = {k: doc.get(k) for k in ("title", "issued_by", "summary", "amounts", "deadlines", "red_flags", "original_text", "scam_risk")}
    details = {k: str(me.get(k, ""))[:120] for k in ("name", "address", "phone", "ref") if me.get(k)}
    prompt = (f"Document details (JSON):\n{json.dumps(context, ensure_ascii=False)[:7000]}\n\n"
              f"Purpose of the letter: {DRAFT_KINDS[kind]}\n"
              f"Citizen's details: {json.dumps(details, ensure_ascii=False) if details else 'not given - use placeholders'}\n"
              f"Citizen's note: {note or 'none'}\nToday's date: {time.strftime('%d %B %Y')}")
    letter = _converse(DRAFT_SYSTEM.replace("{lang}", LANGUAGES.get(lang, "English")), [{"text": prompt}],
                       max_tokens=1200, temperature=0.3)
    return _resp(200, {"letter": letter.strip()})


def share_create(body):
    doc = body.get("document")
    if not isinstance(doc, dict):
        return _resp(400, {"error": "Nothing to share"})
    doc = dict(doc)
    doc.pop("original_text", None)  # do not keep the raw document text when sharing
    payload = json.dumps(doc, ensure_ascii=False)
    if len(payload) > 60_000:
        return _resp(413, {"error": "Too large to share"})
    sid = secrets.token_urlsafe(6)
    if TABLE_NAME:
        _table().put_item(Item={"pk": f"share#{sid}", "doc": payload, "ttl": int(time.time()) + 30 * 86400})
    else:
        _LOCAL_SHARES[sid] = payload
    return _resp(200, {"id": sid})


_LOCAL_SHARES = {}


def share_get(sid):
    if not re.match(r"^[A-Za-z0-9_-]{4,16}$", sid or ""):
        return _resp(400, {"error": "Bad id"})
    if TABLE_NAME:
        item = _table().get_item(Key={"pk": f"share#{sid}"}).get("Item")
        payload = item["doc"] if item else None
    else:
        payload = _LOCAL_SHARES.get(sid)
    if not payload:
        return _resp(404, {"error": "This shared link has expired."})
    return _resp(200, json.loads(payload))


def stats():
    data = {"explained": 0}
    if TABLE_NAME:
        try:
            item = _table().get_item(Key={"pk": "stats"}).get("Item") or {}
            data = {k: int(v) for k, v in item.items() if k != "pk"}
        except Exception as e:
            print("stats read error", e)
    return _resp(200, data, {"cache-control": "max-age=30"})


# --------------------------------------------------------------------------- entry point

def handler(event, context=None):
    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "/")
    try:
        body = {}
        if event.get("body"):
            raw = event["body"]
            if event.get("isBase64Encoded"):
                raw = base64.b64decode(raw).decode()
            body = json.loads(raw)
        if method == "POST" and path == "/api/explain":
            return explain(body)
        if method == "POST" and path == "/api/ask":
            return ask(body)
        if method == "POST" and path == "/api/draft":
            return draft(body)
        if method == "POST" and path == "/api/speak":
            return speak(body)
        if method == "POST" and path == "/api/share":
            return share_create(body)
        if method == "GET" and path.startswith("/api/share/"):
            return share_get(path.rsplit("/", 1)[-1])
        if method == "GET" and path == "/api/stats":
            return stats()
        if method == "GET" and path == "/api/health":
            return _resp(200, {"ok": True, "mock": MOCK_MODE, "model": MODEL_ID})
        return _resp(404, {"error": "Not found"})
    except json.JSONDecodeError:
        return _resp(400, {"error": "Invalid JSON"})
    except Exception as e:
        print("ERROR", repr(e))
        msg = str(e)
        if "AccessDenied" in msg or "model" in msg.lower() and "access" in msg.lower():
            return _resp(500, {"error": "AI model access is not enabled yet. See README > Bedrock access."})
        return _resp(500, {"error": "Something went wrong. Please try again."})
