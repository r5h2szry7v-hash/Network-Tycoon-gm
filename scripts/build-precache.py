"""Write the service worker's offline manifest: every local file the portfolio pages load,
grouped by game, each with a short content fingerprint.

Run by scripts/build_site.py after all pages are staged and patched (SITE_ROOT, default public).

- "core" holds the game picker, offline page, privacy page, shared scripts, fonts, icons and
  any file two or more games use. The service worker installs it first.
- Each game group holds that game's page and the files only it uses. The worker caches the
  game a player opens, then fills in the others in the background when the connection allows.
- Fingerprints let a new release copy unchanged files from the previous cache instead of
  downloading them again.

Large level banners and download-only files load on demand and stay out of the manifest.
"""
import base64
import hashlib
import json
import os
import re
import sys
from pathlib import Path

PUBLIC = Path(os.environ.get("SITE_ROOT", "public"))
SW = PUBLIC / "service-worker.js"
MARKER = "/* __PRECACHE_MANIFEST__ */ {}"
CORE_PAGES = ["index.html", "daily/index.html", "offline.html", "privacy/index.html"]
GAME_PAGES = {
    "flow": "flow/index.html",
    "match": "match/index.html",
    "paws": "paws/index.html",
    "rescue": "rescue/index.html",
    "starlight": "starlight/index.html",
    "tinker": "tinker/index.html",
    "tycoon": "tycoon/index.html",
}
# Always installed, even if no page references them directly.
CORE_EXTRAS = [
    "/manifest.webmanifest?v=icons-6", "/favicon.svg", "/favicon-32-v6.png",
    "/icons/network-tycoon-192-v6.png", "/icons/network-tycoon-512-v6.png",
    "/icons/network-tycoon-maskable-512-v6.png", "/icons/apple-touch-icon-v6.png",
    "/fonts/fonts.css", "/cloud-save.js", "/portfolio-shell.js", "/update-manager.js",
]
SKIP_PREFIXES = ("/flow/assets/banners/", "/rebuild/", "/service-worker.js", "/version.json",
                 "/starlight/shape-library.svg")  # the shape library is a download link only
LIMIT_BYTES = 8 * 1024 * 1024
REF = re.compile(r"""["'(]((?:\.{1,2}/|/)?[A-Za-z0-9_\-./]+\.(?:js|mjs|css|webp|png|svg|jpe?g|gif|woff2|json|webmanifest))(?:\?[^"')]*)?["')]""")
BLOB = re.compile(r"atob\('([A-Za-z0-9+/=]{200,})'\)")
JSON_MODULES = re.compile(r'<script type="application/json" id="tycoon-modules">(.*?)</script>', re.S)


def texts_in(path: Path):
    text = path.read_text(errors="ignore")
    yield text
    for raw in JSON_MODULES.findall(text):  # Network Tycoon embeds its modules as JSON text
        try:
            modules = json.loads(raw)
        except Exception:
            continue
        if isinstance(modules, dict):
            yield from (v for v in modules.values() if isinstance(v, str))
    for blob in BLOB.findall(text):  # older pages embedded them as base64 JSON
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


def page_url(page: str):
    return "/" if page == "index.html" else "/" + page[: -len("index.html")] if page.endswith("/index.html") else "/" + page


def file_for(url: str) -> Path:
    path = url.split("?", 1)[0]
    file = PUBLIC / path.lstrip("/")
    return file / "index.html" if path.endswith("/") else file


def reach(pages):
    """Every local file the given pages load, following scripts and styles."""
    found = {page_url(p) for p in pages}
    queue, seen = [PUBLIC / p for p in pages], set()
    while queue:
        file = queue.pop()
        if file in seen or not file.is_file():
            continue
        seen.add(file)
        base_dir = "/" + file.relative_to(PUBLIC).parent.as_posix().strip(".") + "/"
        base_dir = base_dir.replace("//", "/")
        for text in texts_in(file):
            for ref in REF.findall(text):
                if "://" in ref:
                    continue
                path = resolve(ref, base_dir)
                if path.startswith(SKIP_PREFIXES) or not (PUBLIC / path.lstrip("/")).is_file():
                    continue
                found.add(path)
                if path.endswith((".js", ".mjs", ".css")):
                    queue.append(PUBLIC / path.lstrip("/"))
    return found


core = reach(CORE_PAGES) | {u for u in CORE_EXTRAS if file_for(u).is_file()}
per_game = {game: reach([page]) for game, page in GAME_PAGES.items()}
uses = {}
for files in per_game.values():
    for url in files:
        uses[url] = uses.get(url, 0) + 1
core |= {url for url, count in uses.items() if count > 1}
groups = {"core": sorted(core)}
for game, files in per_game.items():
    groups[game] = sorted(files - core)

# Every file the site serves is either cached for offline play or listed here as loaded on demand.
# A file in neither place is almost always a path the scan above could not see (built in code from
# pieces), which would quietly break that picture or script offline. Write the path out in full where
# the page loads it, or add it here with the reason it stays online-only.
ON_DEMAND = {
    "/flow/assets/banners/": "500 level banners (85 MB), each loaded when its level opens",
    "/rebuild/": "beta page, not part of the offline portfolio",
    "/starlight/shape-library.svg": "download link only",
    "/images/companions/mack-blink.svg": "blink frame, loaded on first use by companion-art.js",
    "/images/companions/pooch-blink.svg": "blink frame, loaded on first use by companion-art.js",
    "/og/": "link-preview images for other sites",
    "/feedback/": "feedback form, needs a connection to send",
    "/404.html": "served by Firebase Hosting for missing pages",
    "/favicon.ico": "browser default icon request",
    "/robots.txt": "for search engines",
    "/sitemap.xml": "for search engines",
    "/fonts/LICENSE.txt": "font licence",
    "/service-worker.js": "the worker itself",
    "/version.json": "release check, always from the network",
}
cached = {u.split("?", 1)[0] for g in groups.values() for u in g}
cached |= {u + "index.html" for u in cached if u.endswith("/")}
unaccounted = sorted(
    url for url in ("/" + f.relative_to(PUBLIC).as_posix() for f in PUBLIC.rglob("*") if f.is_file())
    if url not in cached and not url.startswith(tuple(ON_DEMAND)) and not url.rsplit("/", 1)[-1].startswith(".")
)
if unaccounted:
    sys.exit("Files neither in the offline precache nor listed as on-demand in scripts/build-precache.py "
             "(write their paths out in full where they are loaded, or add them to ON_DEMAND with a reason):\n  "
             + "\n  ".join(unaccounted))

missing = [u for g in groups.values() for u in g if not file_for(u).is_file()]
if missing:
    sys.exit("Precache entries with no file: " + ", ".join(missing))


def fingerprint(url):
    return hashlib.sha256(file_for(url).read_bytes()).hexdigest()[:12]


manifest = {name: [[url, fingerprint(url)] for url in urls] for name, urls in groups.items()}
sizes = {name: sum(file_for(u).stat().st_size for u in urls) for name, urls in groups.items()}
total = sum(sizes.values())
if total > LIMIT_BYTES:
    sys.exit(f"Precache would be {total / 1e6:.1f} MB, over the {LIMIT_BYTES / 1e6:.0f} MB limit; trim it first.")

sw = SW.read_text()
if MARKER not in sw:
    sys.exit("Precache marker missing from service-worker.js")
SW.write_text(sw.replace(MARKER, json.dumps(manifest, separators=(",", ":")), 1))
print(f"Precache: {sum(len(v) for v in groups.values())} files, {total / 1e6:.2f} MB — "
      + ", ".join(f"{name} {len(groups[name])} files {sizes[name] / 1e3:.0f} KB" for name in groups))
