"""Local development server: serves frontend/ and routes /api/* to the Lambda handler.

  MOCK_MODE=1 python3 tools/dev_server.py          # offline, canned answers
  python3 tools/dev_server.py                      # real Bedrock/Polly using your local AWS credentials
"""
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "backend"))
import app  # noqa: E402

PORT = int(os.environ.get("PORT", "8080"))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=os.path.join(ROOT, "frontend"), **kw)

    def _api(self, method):
        length = int(self.headers.get("content-length") or 0)
        body = self.rfile.read(length).decode() if length else None
        event = {"rawPath": self.path.split("?")[0], "body": body,
                 "requestContext": {"http": {"method": method}}}
        out = app.handler(event)
        self.send_response(out["statusCode"])
        for k, v in out["headers"].items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(out["body"].encode())

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self._api("GET")
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/"):
            return self._api("POST")
        self.send_error(404)


if __name__ == "__main__":
    print(f"Kagaz Saathi dev server on http://localhost:{PORT}  (mock={app.MOCK_MODE})")
    http.server.ThreadingHTTPServer(("", PORT), Handler).serve_forever()
