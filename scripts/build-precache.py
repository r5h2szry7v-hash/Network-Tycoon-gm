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
    "tangle": "tangle/index.html",
    "tinker2": "tinker2/index.html",
    "tycoon2": "tycoon2/index.html",
}
# Always installed, even if no page references them directly.
CORE_EXTRAS = [
    "/manifest.webmanifest?v=icons-8", "/favicon.svg", "/favicon-32-v8.png",
    "/icons/network-tycoon-192-v8.png", "/icons/network-tycoon-512-v8.png",
    "/icons/network-tycoon-maskable-512-v8.png", "/icons/apple-touch-icon-v8.png",
    "/images/game-icons.svg",  # pages use it as <use href="...svg#id">, which REF does not see
    "/fonts/fonts.css", "/cloud-save.js", "/portfolio-shell.js", "/update-manager.js",
]
SKIP_PREFIXES = ("/flow/assets/toon/region-", "/flow/assets/toon/wide-", "/service-worker.js", "/version.json", "/paws/images/around/")
LIMIT_BYTES = 8 * 1024 * 1024
REF = re.compile(r"""["'(]((?:\.{1,2}/|/)?[A-Za-z0-9_\-./]+\.(?:js|mjs|css|webp|png|svg|jpe?g|gif|woff2|json|webmanifest))(?:\?[^"')]*)?["')]""")


def texts_in(path: Path):
    yield path.read_text(errors="ignore")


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


def current(url):
    """The content-hashed copy of a code file (scripts/hash_assets.py), if the build made one."""
    path, _, query = url.partition("?")
    stem, dot, ext = path.rpartition(".")
    copies = sorted(file_for(path).parent.glob(Path(stem).name + ".v-*." + ext)) if ext in ("js", "mjs", "css") else []
    return ("/" + copies[0].relative_to(PUBLIC).as_posix() + ("?" + query if query else "")) if len(copies) == 1 else url


core = reach(CORE_PAGES) | {current(u) for u in CORE_EXTRAS if file_for(u).is_file()}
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
    "/tinker2/editor.html": "Tinker Factory level workbench, a tool for making levels; not linked and online only",
    "/tinker2/art/": "Tinker Factory painted pieces (art batch 10); game.js builds the paths from its ART list and draws code art until each one loads",
    "/images/tycoon2/": "Network Tycoon 2 painted pieces (art batches 8 and 9); game.js builds the paths from NT2_PAINTED and each town's backdrop, the browser caches them on first play",
    # The original Network Tycoon (Dec 2026): kept in the repo and the build for later development, but not on the site.
    # firebase.json leaves these files out of the upload ("ignore") and sends /tycoon/ to Network Tycoon 2.
    # The original Tinker Factory (Dec 2026): replaced by /tinker2/ and kept in the repo for later, but not on the site.
    # firebase.json leaves its files out of the upload ("ignore") and sends /tinker/ to the new game.
    "/tinker/": "original Tinker Factory page and code; not uploaded",
    "/tycoon/": "original Network Tycoon page and code; not uploaded",
    "/images/tycoon/": "original Network Tycoon menu icons; not uploaded",
    "/images/key-art/tycoon.webp": "original Network Tycoon key art; not uploaded",
    "/tycoon-companions.": "original Network Tycoon's Mack and Pooch lines; not uploaded",
    "/map-touch-pan.": "original Network Tycoon map panning; not uploaded",
    "/images/companions/mack-rig.svg": "original Network Tycoon companion rig; not uploaded",
    "/images/companions/pooch-rig.svg": "original Network Tycoon companion rig; not uploaded",
    "/flow/assets/toon/wide-": "Great Flow's region scenes for wide screens (art batch 28); the browser caches the ones a player sees",
    "/flow/assets/toon/pipe-": "Great Flow's painted pipes per region (art batch 28); game.mjs builds the paths, and the drawn pipes show until they load",
    "/paws/images/around/": "Pawprint Pursuit's painted world around the maze (art batch 28), a tall and a wide one per chapter; the browser caches the ones a player sees, a plain colour shows offline until then",
    "/paws/images/duo/finale-": "Pawprint Pursuit's finale pictures on the maze's opening card (art batch 28); the path is built from the chapter",
    "/match/art/": "Match Garden painted card faces, cheerleaders (art batch 14) and card back styles in backs/ (batch 15); built from rules.js `art` and the BACKS list, emoji show offline until each picture loads",
    "/tangle/art/": "Twinkle Tangle painted seasons (polish pass); listed per season in TANGLE_PAINTED, cached on first play",
    "/images/starlight/": "Starlight Tracer paintings (art batch 12, about 2 MB); game.js builds the paths from its ART list and draws code art until each one loads",
    "/images/rescue/": "Critter Rescue painted art (art batch 5); pic() builds the paths, the browser caches them on first play",
    "/images/companions/mack-explain.webp": "first-play guide pose, loaded by coach.js only for new players",
    "/images/companions/pooch-explain.webp": "first-play guide pose, loaded by coach.js only for new players",
    "/flow/assets/toon/region-": "Great Flow's 10 painted region backdrops (about 640 KB), each loaded when its 50 levels open; a plain colour shows offline",
    "/images/companions/mack-blink.svg": "blink frame, loaded on first use by companion-art.js",
    "/images/companions/pooch-blink.svg": "blink frame, loaded on first use by companion-art.js",
    "/images/town/": "painted town pieces (about 2.6 MB), loaded by town.js when the town scrolls near; the code-drawn town shows until they arrive",
    "/images/harbor/": "Pip's harbor, the home story's second town (about 3 MB), loaded by town.js once the story gets there",
    "/images/mountain/": "Kettle Peak, the home story's third place (about 2.7 MB), loaded by town.js once the story gets there",
    "/images/closet/": "Mack and Pooch closet pieces, loaded only for what a player owns or browses (public/closet.js)",
    "/og/": "link-preview images for other sites",
    "/feedback/": "feedback form, needs a connection to send",
    "/play/": "marketing landing pages for new visitors arriving from links (scripts/build-landing-pages.py); players already have the games",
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
# A code file with a content-hashed copy stays only for pages from older releases (and paths built in
# code); the copy is what current pages load and what is cached.
superseded = {url for url in cached if re.search(r"\.v-[0-9a-f]{10}\.(?:js|mjs|css)$", url)}
superseded = {re.sub(r"\.v-[0-9a-f]{10}(?=\.)", "", url) for url in superseded}
unaccounted = sorted(
    url for url in ("/" + f.relative_to(PUBLIC).as_posix() for f in PUBLIC.rglob("*") if f.is_file())
    if url not in cached and url not in superseded and not url.startswith(tuple(ON_DEMAND))
    and not url.rsplit("/", 1)[-1].startswith(".")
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
