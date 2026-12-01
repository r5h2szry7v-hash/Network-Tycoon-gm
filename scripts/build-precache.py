"""Add every local file the portfolio pages load to the service worker's precache list.

Run by the deploy workflows after all pages are staged and patched, so a game opened
offline for the first time has its scripts, styles, art and fonts already cached.
Large level banners load on demand and stay out of the precache.
"""
import base64
import json
import re
import sys
from pathlib import Path

PUBLIC = Path("public")
SW = PUBLIC / "service-worker.js"
MARKER = "/* __PRECACHE_ASSETS__"
PAGES = ["index.html", "offline.html", "flow/index.html", "match/index.html", "rescue/index.html",
         "starlight/index.html", "tinker/index.html", "paws/index.html", "tycoon/index.html", "privacy/index.html"]
SKIP_PREFIXES = ("/flow/assets/banners/", "/rebuild/", "/service-worker.js", "/version.json")
LIMIT_BYTES = 8 * 1024 * 1024
REF = re.compile(r"""["'(]((?:\.{1,2}/|/)?[A-Za-z0-9_\-./]+\.(?:js|mjs|css|webp|png|svg|jpe?g|gif|woff2|json))(?:\?[^"')]*)?["')]""")
BLOB = re.compile(r"atob\('([A-Za-z0-9+/=]{200,})'\)")


def texts_in(path: Path):
    text = path.read_text(errors="ignore")
    yield text
    for blob in BLOB.findall(text):  # Network Tycoon embeds its modules as base64 JSON
        try:
            modules = json.loads(base64.b64decode(blob))
        except Exception:
            continue
        if isinstance(modules, dict):
            yield from (v for v in modules.values() if isinstance(v, str))


def resolve(ref: str, base_dir: str):
    if ref.startswith("/"):
        return ref
    parts = [p for p in (base_dir + ref).split("/") if p not in ("", ".")]
    out = []
    for part in parts:
        if part == "..":
            if out:
                out.pop()
        else:
            out.append(part)
    return "/" + "/".join(out)


found, queue, seen_files = set(), [PUBLIC / p for p in PAGES], set()
while queue:
    file = queue.pop()
    if file in seen_files or not file.is_file():
        continue
    seen_files.add(file)
    rel = "/" + file.relative_to(PUBLIC).as_posix()
    base_dir = rel.rsplit("/", 1)[0] + "/"
    for text in texts_in(file):
        for ref in REF.findall(text):
            if "://" in ref:
                continue
            path = resolve(ref, base_dir)
            if path.startswith(SKIP_PREFIXES) or not (PUBLIC / path.lstrip("/")).is_file():
                continue
            found.add(path)
            if path.endswith((".js", ".mjs", ".css")):
                queue.append(PUBLIC / path.lstrip("/"))  # follow what scripts and styles load

sw = SW.read_text()
if MARKER not in sw:
    sys.exit("Precache marker missing from service-worker.js")
core = set(re.findall(r'^\s+"(/[^"]*)"', sw.split("const CORE_FILES = [", 1)[1].split("];", 1)[0], re.M))
extra = sorted(found - core)
total = sum((PUBLIC / p.lstrip("/")).stat().st_size for p in found | {c for c in core if (PUBLIC / c.lstrip("/")).is_file()})
if total > LIMIT_BYTES:
    sys.exit(f"Precache would be {total / 1e6:.1f} MB, over the {LIMIT_BYTES / 1e6:.0f} MB limit; trim it first.")
lines = "".join(f',\n  "{p}"' for p in extra)
SW.write_text(re.sub(r"\n\s*/\* __PRECACHE_ASSETS__.*?\*/", lambda _: lines, sw, count=1, flags=re.S))
print(f"Precache: {len(core)} core + {len(extra)} discovered files, {total / 1e6:.2f} MB")
