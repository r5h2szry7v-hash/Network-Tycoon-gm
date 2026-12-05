"""Serve dist/ the way Firebase Hosting does, for testing a build locally.

    python3 scripts/build_site.py && python3 scripts/serve_dist.py [--port 8080] [--dir dist]

Folders serve their index.html, missing paths get 404.html with status 404, the
Cache-Control headers come from firebase.json, text files are gzip-compressed for browsers that
accept it (as Firebase compresses them) and revalidations get 304 Not Modified, so transfer sizes and
load times are realistic.
"""
import argparse
import functools
import gzip
import io
import json
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def firebase_glob(pattern):
    """Turn a Firebase glob such as **/*.@(js|mjs) into a regex."""
    out, i = "", 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            out, i = out + "(?:.*/)?", i + 3
        elif pattern.startswith("**", i):
            out, i = out + ".*", i + 2
        elif pattern.startswith("@(", i):
            end = pattern.index(")", i)
            out, i = out + "(?:" + "|".join(map(re.escape, pattern[i + 2:end].split("|"))) + ")", end + 1
        elif pattern[i] == "*":
            out, i = out + "[^/]*", i + 1
        else:
            out, i = out + re.escape(pattern[i]), i + 1
    return re.compile(out + r"\Z")


HEADER_RULES = [
    (firebase_glob(rule["source"]), rule["headers"])
    for rule in json.loads((ROOT / "firebase.json").read_text())["hosting"]["headers"]
]


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript",
                      ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml"}

    COMPRESSIBLE = (".html", ".js", ".mjs", ".css", ".json", ".svg", ".webmanifest", ".txt", ".xml")

    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path.is_dir():
            path = path / "index.html"
        if (path.suffix not in self.COMPRESSIBLE or not path.is_file()
                or "gzip" not in self.headers.get("Accept-Encoding", "")):
            return super().send_head()
        if path.name == "index.html" and not self.path.split("?", 1)[0].endswith(("/", ".html")):
            return super().send_head()  # let the parent redirect /folder to /folder/
        modified = self.date_time_string(int(path.stat().st_mtime))
        if self.headers.get("If-Modified-Since") == modified:  # revalidation, as Firebase answers it
            self.send_response(304)
            self.send_header("Last-Modified", modified)
            self.end_headers()
            return None
        body = gzip.compress(path.read_bytes(), 6)
        self.send_response(200)
        self.send_header("Last-Modified", modified)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Vary", "Accept-Encoding")
        self.end_headers()
        return io.BytesIO(body)

    def end_headers(self):
        path = self.path.split("?", 1)[0].lstrip("/")  # matched as requested (tycoon/), as Firebase does
        headers = {}
        for pattern, rule_headers in HEADER_RULES:  # later rules win, as on Firebase
            if pattern.match(path):
                headers.update({h["key"]: h["value"] for h in rule_headers})
        for key, value in headers.items():
            self.send_header(key, value)
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        page = Path(self.directory, "404.html")
        if code != 404 or not page.is_file():
            return super().send_error(code, message, explain)
        body = page.read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--dir", default="dist")
    args = parser.parse_args()
    folder = (ROOT / args.dir).resolve()
    if not (folder / "index.html").is_file():
        raise SystemExit(f"No build in {folder}: run python3 scripts/build_site.py first.")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), functools.partial(Handler, directory=str(folder)))
    print(f"Serving {folder} at http://localhost:{args.port}/")
    server.serve_forever()


if __name__ == "__main__":
    main()
