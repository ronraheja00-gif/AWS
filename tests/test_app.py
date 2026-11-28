"""Unit tests for the Lambda handler. Run: python3 -m pytest tests  (or: python3 tests/test_app.py)"""
import base64
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
import app  # noqa: E402


def call(method, path, body=None):
    ev = {"rawPath": path, "requestContext": {"http": {"method": method}}, "body": json.dumps(body) if body is not None else None}
    r = app.handler(ev)
    return r["statusCode"], json.loads(r["body"])


class FakeBedrock:
    def __init__(self, text):
        self.text, self.calls = text, []

    def converse(self, **kw):
        self.calls.append(kw)
        return {"output": {"message": {"content": [{"text": self.text}]}}}


def with_model(text):
    fake = FakeBedrock(text)
    app._clients[("bedrock-runtime", app.BEDROCK_REGION)] = fake
    return fake


IMG = base64.b64encode(b"\xff\xd8\xff fake jpeg").decode()


def test_parse_json_with_code_fence_and_prose():
    assert app._parse_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert app._parse_json('Sure! Here it is: {"a": {"b": 2}} hope this helps') == {"a": {"b": 2}}


def test_explain_normalises_model_output():
    fake = with_model(json.dumps({"title": "T", "urgency": "HIGH", "scam_risk": "weird", "key_points": "single",
                                  "deadlines": [{"label": "x", "date": "12/12/2026"}, {"label": "y", "date": "2026-12-15"}]}))
    status, r = call("POST", "/api/explain", {"language": "ta", "files": [{"type": "image/jpeg", "data": IMG}]})
    assert status == 200
    assert r["urgency"] == "high" and r["scam_risk"] == "medium"
    assert r["key_points"] == ["single"] and r["action_steps"] == [] and r["summary"] == ""
    assert r["deadlines"][0]["date"] is None and r["deadlines"][1]["date"] == "2026-12-15"
    assert r["language"] == "ta"
    content = fake.calls[0]["messages"][0]["content"]
    assert "image" in content[0] and "Tamil" in content[-1]["text"]


class FakeToolBedrock:
    def __init__(self):
        self.calls = []

    def converse(self, **kw):
        self.calls.append(kw)
        return {"output": {"message": {"content": [{"toolUse": {"name": "explain_document", "input": {
            "headline": "H", "summary": "S", "scam_risk": "high", "urgency": "low", "action_steps": ["a"]}}}]}}}


def test_explain_uses_forced_tool_output():
    fake = FakeToolBedrock()
    app._clients[("bedrock-runtime", app.BEDROCK_REGION)] = fake
    status, r = call("POST", "/api/explain", {"language": "en", "text": "hello"})
    assert status == 200 and r["headline"] == "H" and r["title"] == "H" and r["next_step"] == ""
    assert fake.calls[0]["toolConfig"]["toolChoice"] == {"tool": {"name": "explain_document"}}


def test_explain_repairs_trailing_commas():
    with_model('{"headline": "x", "action_steps": ["a", "b",],}')
    status, r = call("POST", "/api/explain", {"language": "en", "text": "hello"})
    assert status == 200 and r["action_steps"] == ["a", "b"]


def test_explain_pdf_uses_document_block():
    fake = with_model('{"title": "x"}')
    call("POST", "/api/explain", {"language": "hi", "files": [{"type": "application/pdf", "data": IMG}]})
    assert "document" in fake.calls[0]["messages"][0]["content"][0]


def test_explain_bad_model_output_is_friendly_error():
    with_model("I cannot read this image.")
    status, r = call("POST", "/api/explain", {"language": "hi", "text": "hello"})
    assert status == 502 and "photo" in r["error"]


def test_explain_validation():
    assert call("POST", "/api/explain", {"language": "hi"})[0] == 400
    assert call("POST", "/api/explain", {"files": [{"data": IMG}] * 4})[0] == 400
    assert call("POST", "/api/explain", {"files": [{"data": "A" * 5_000_000}]})[0] == 413


def test_share_roundtrip_drops_original_text():
    status, r = call("POST", "/api/share", {"document": {"title": "t", "original_text": "secret"}})
    assert status == 200
    status, doc = call("GET", f"/api/share/{r['id']}")
    assert status == 200 and doc["title"] == "t" and "original_text" not in doc
    assert call("GET", "/api/share/../../etc")[0] in (400, 404)
    assert call("GET", "/api/share/doesnotexist")[0] == 404


def test_speak_non_polly_language_falls_back_to_browser():
    status, r = call("POST", "/api/speak", {"text": "வணக்கம்", "language": "ta"})
    assert status == 200 and r["fallback"] == "browser"


def test_unknown_route_and_bad_json():
    assert call("GET", "/api/nope")[0] == 404
    r = app.handler({"rawPath": "/api/explain", "requestContext": {"http": {"method": "POST"}}, "body": "{bad"})
    assert r["statusCode"] == 400


def test_draft_letter():
    fake = with_model("To,\nThe Assistant Engineer\nSubject: Request")
    status, r = call("POST", "/api/draft", {"kind": "more_time", "language": "hi", "document": {"title": "t", "issued_by": "X"}, "me": {"name": "Ramesh"}})
    assert status == 200 and r["letter"].startswith("To,")
    prompt = fake.calls[0]["messages"][0]["content"][0]["text"]
    assert "instalments" in prompt and "Ramesh" in prompt and "Hindi" in fake.calls[0]["system"][0]["text"]
    assert call("POST", "/api/draft", {"kind": "more_time"})[0] == 400


def test_mock_mode_samples():
    app.MOCK_MODE = True
    try:
        for s in ("electricity", "scholarship", "scam"):
            for lang in ("en", "hi"):
                status, r = call("POST", "/api/explain", {"language": lang, "text": "x", "sample": s})
                assert status == 200 and r["title"] and r["language"] == lang
        assert call("POST", "/api/explain", {"language": "hi", "text": "x", "sample": "scam"})[1]["scam_risk"] == "high"
        assert "Cyber" in call("POST", "/api/draft", {"kind": "scam_report", "document": {"title": "x"}})[1]["letter"]
    finally:
        app.MOCK_MODE = False


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
