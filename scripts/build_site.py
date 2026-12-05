"""Build the deployable site into dist/: the one build both deploy workflows run.

    python3 scripts/build_site.py                      # local build, release "local-<commit>"
    python3 scripts/build_site.py --channel live --release <sha>
    python3 scripts/serve_dist.py                      # then open http://localhost:8080

Steps, in order:
1. Source checks: Flow levels solvable, Daily Pack puzzles, companion art and tycoon-src builds
   match their checked-in output.
2. Copy public/ to dist/ (the source tree is never modified).
3. Stage Network Tycoon at /tycoon/ and add its site nav, cloud save, map touch panning and
   companions. Google Tag Manager is added on the live channel only, so previews don't count
   as real traffic.
4. Add the loading cookie, feedback and share links to every game page.
5. Stamp the PWA release (version.json, service worker) and add the update manager to every page.
6. Build the offline precache list.
7. Release checks: Story Mode module, search basics, app icons, PWA artifacts.

firebase.json serves dist/, so deploy only after this script has run.
"""
import argparse
import base64
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
# Files the build may rewrite are copied; everything else is hard-linked when possible to save
# time and disk (the build never writes to those).
REWRITTEN_SUFFIXES = {".html", ".js", ".mjs", ".json", ".css", ".txt", ".xml", ".webmanifest"}


def log(message):
    print(f"== {message}", flush=True)


def run(*command, env=None):
    result = subprocess.run(command, cwd=ROOT, env=env)
    if result.returncode:
        sys.exit(f"Failed: {' '.join(map(str, command))}")


def insert_before_head_close(html, snippet, page):
    offset = html.lower().rfind("</head>")
    if offset < 0:
        sys.exit(f"Page has no head close tag: {page}")
    return html[:offset] + snippet + html[offset:]


# 1. Source checks ---------------------------------------------------------------------------

def source_checks():
    log("Validate Great Flow puzzle solvability")
    run("node", "scripts/validate-flow-levels.js")
    log("Validate Daily Puzzle Pack")
    run("node", "--test", "tools/daily-puzzle-pack/puzzles.test.mjs")
    log("Check Mack and Pooch art matches its build")
    run(sys.executable, "tools/companion-art/build.py", "--check")
    log("Check Network Tycoon index.html matches tycoon-src")
    run(sys.executable, "tycoon-src/build.py", "--check")


# 2. Copy ------------------------------------------------------------------------------------

def copy_public(out):
    log(f"Copy public/ to {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}")
    if out.exists():
        shutil.rmtree(out)

    def copy(src, dst):
        if Path(src).suffix.lower() not in REWRITTEN_SUFFIXES:
            try:
                os.link(src, dst)
                return dst
            except OSError:
                pass
        return shutil.copy2(src, dst)

    shutil.copytree(ROOT / "public", out, copy_function=copy)


# 3. Network Tycoon --------------------------------------------------------------------------

TYCOON_NAV_CSS = """<style>
.cross-game-links{display:flex;justify-content:flex-end;gap:8px;margin:0 0 10px}
.cross-game-links a,.setup-nav a{display:inline-flex;align-items:center;justify-content:center;padding:9px 12px;border:1px solid #cfe0d8;border-radius:10px;background:#f7fffb;color:#267568;text-decoration:none;font:800 12px system-ui,sans-serif}
.setup-nav{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.setup-nav .setup-back{margin:0}
.game-home-menu{position:relative;z-index:100;display:inline-block}
.game-home-menu summary{list-style:none;cursor:pointer;white-space:nowrap;border:1px solid #57717e;border-radius:10px;background:#285061;color:#fff;padding:8px 10px;font:800 12px system-ui,sans-serif}
.game-home-menu summary::-webkit-details-marker{display:none}
.game-home-menu-list{display:none;position:absolute;top:calc(100% + 6px);left:0;min-width:145px;padding:6px;border:1px solid #dbe5e6;border-radius:12px;background:#fff;box-shadow:0 12px 28px #102b3a30}
.game-home-menu[open] .game-home-menu-list{display:grid;gap:3px}
.game-home-menu-list a{display:block;padding:9px 10px;border-radius:8px;color:#173143;text-decoration:none;font:800 12px system-ui,sans-serif;white-space:nowrap}
.game-home-menu-list a:hover{background:#edf7f3}
@media(max-width:700px){.game-home-menu summary{padding:7px 8px;font-size:11px}}
</style>"""

GTM_ID = "GTM-TS2V39LR"
GTM_HEAD = """<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-TS2V39LR');</script>
<!-- End Google Tag Manager -->"""
GTM_BODY = """<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TS2V39LR" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->"""

COMPANION_TAGS = [
    '<link rel="stylesheet" href="/companion-layer.css">',
    '<script src="/companion-assets.js" defer></script>',
    '<script src="/companion-layer.js" defer></script>',
    '<script src="/tycoon-companions.js" defer></script>',
]


def stage_tycoon(out, channel):
    log("Stage Network Tycoon under its game route")
    page = out / "tycoon" / "index.html"
    page.parent.mkdir(parents=True, exist_ok=True)
    html = (ROOT / "index.html").read_text()

    link = '<link rel="stylesheet" href="/disable-text-selection.css">'
    if link not in html:
        html = html.replace("</head>", link + "</head>", 1)

    if 'class="game-home-menu"' not in html:
        html = html.replace("</head>", TYCOON_NAV_CSS + "</head>", 1)
        html = html.replace('<div class="setup-card home-card">', '<div class="setup-card home-card"><nav class="cross-game-links"><a href="/">← All games</a></nav>', 1)
        html = html.replace('<button id="setup-back" class="setup-back" type="button">← Home</button>', '<nav class="setup-nav"><button id="setup-back" class="setup-back" type="button">← Tycoon home</button><a href="/">All games</a></nav>', 1)
        html = html.replace('<div class="top-actions">', '<div class="top-actions"><details class="game-home-menu"><summary>⌂ Home</summary><div class="game-home-menu-list"><a href="/tycoon/">Tycoon home</a><a href="/">All games</a></div></details>', 1)
    login_nav = '<nav class="cross-game-links"><a href="/">← All games</a></nav>'
    login_nav_with_button = '<nav class="cross-game-links"><a href="/">← All games</a><button type="button" class="cloud-home-login" data-cloud-login><span data-cloud-label>☁ Log in to sync</span></button></nav>'
    if 'data-cloud-login' not in html and 'data-cloud-slot' not in html:
        html = html.replace(login_nav, login_nav_with_button, 1)
    cloud = '<script type="module">import { startCloudSync } from "/cloud-save.js?v=portfolio-cloud-v1"; startCloudSync("networkTycoon");</script>'
    if cloud not in html:
        html = html.replace("</body>", cloud + "</body>", 1)

    if channel == "live" and GTM_ID not in html:
        log("Add Google Tag Manager to Network Tycoon (live only)")
        analytics = '<script src="/analytics.js"></script>'
        if analytics in html:
            html = html.replace(analytics, analytics + "\n" + GTM_HEAD, 1)
        else:
            html = html.replace("<head>", "<head>\n" + GTM_HEAD, 1)
        html = re.sub(r"(<body(?:\s[^>]*)?>)", lambda m: m.group(1) + "\n" + GTM_BODY, html, count=1, flags=re.I)

    log("Enable touch panning on the map")
    pan = '<script src="/map-touch-pan.js" defer></script>'
    if pan not in html:
        html = html.replace("</head>", pan + "</head>", 1)

    log("Add Network Tycoon character companions")
    for tag in COMPANION_TAGS:
        html = html.replace(tag, "")
    html = insert_before_head_close(html, "".join(COMPANION_TAGS), page)
    page.write_text(html)


# 4-6. Shared page additions, PWA release, precache -----------------------------------------

def helper(script, out):
    run(sys.executable, str(SCRIPTS / script), env={**os.environ, "SITE_ROOT": str(out)})


def pwa_release(out, version):
    log("Prepare shared PWA release")
    (out / "version.json").write_text(json.dumps({"version": version}) + "\n")
    worker = out / "service-worker.js"
    source = worker.read_text()
    if "__DEPLOYMENT_VERSION__" not in source:
        sys.exit("Service worker deployment version token is missing.")
    worker.write_text(source.replace("__DEPLOYMENT_VERSION__", version))
    script = '<script src="/update-manager.js" defer></script>'
    for page in sorted(out.rglob("*.html")):
        html = page.read_text()
        if script not in html:
            page.write_text(insert_before_head_close(html, script, page))


# 7. Release checks --------------------------------------------------------------------------

def check_story_mode(out):
    log("Validate embedded Story Mode module")
    page = (out / "tycoon" / "index.html").read_text()
    match = re.search(r'<script type="application/json" id="tycoon-modules">(.*?)</script>', page, re.S)
    if match:
        modules = json.loads(match.group(1))
    else:
        match = re.search(r"atob\('([^']+)'\)", page)
        if not match:
            sys.exit("Embedded Network Tycoon module map not found")
        modules = json.loads(base64.b64decode(match.group(1)).decode("utf-8"))
    app = modules["app.js"]
    chapter_match = re.search(r"const storyChapters=\[([\s\S]*?)\];", app)
    assert chapter_match, "Story chapter list is missing"
    chapter_count = len(re.findall(r"(?m)^\s*\{title:", chapter_match.group(1)))
    assert chapter_count == 18, f"Expected 18 story chapters, found {chapter_count}"
    guide_match = re.search(r"const storyChapterGuidance=\{([\s\S]*?)\n\};", app)
    assert guide_match, "Regional story guide table is missing"
    guided = {int(value) for value in re.findall(r"(?m)^\s*(\d+):", guide_match.group(1))}
    assert set(range(4, 19)).issubset(guided), "A regional story chapter is missing its opening cue"
    for required in ("function storyActionGuidance()", "function tickStoryPlaytime(", "state.chapterPlayMs[chapter]",
                     "setStoryPauseCue('cash-buffer'", "setStoryPauseCue('rival-milestone'", "setStoryPauseCue('six-month-checkin'"):
        assert required in app, "Story Mode regression: " + required
    assert "Recorded Story Mode time" in app and "View chapter timing" in app
    assert "grid-column:1/-1" in page, "Inline Story coach must span the mobile tile grid"
    assert ".nt-coach-voice.portfolio-companion>span" in page, "Companion voice text must be allowed to shrink and wrap"
    with tempfile.TemporaryDirectory() as folder:
        app_file = Path(folder, "network-tycoon-app.js")
        app_file.write_text(app)
        run("node", "--check", str(app_file))


def png_size(data, label):
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"{label} is not a valid PNG"
    assert b"IEND" in data[-16:], f"{label} PNG is truncated"
    return struct.unpack(">II", data[16:24])


def check_icons(out):
    log("Validate app icons")
    manifest = json.loads((out / "manifest.webmanifest").read_text())
    for icon in manifest["icons"]:
        size = png_size((out / icon["src"].lstrip("/")).read_bytes(), icon["src"])
        assert "%dx%d" % size == icon["sizes"], f"{icon['src']} is {size}, manifest says {icon['sizes']}"
    svg = (out / "favicon.svg").read_text()
    root = ET.fromstring(svg)
    assert root.tag.endswith("svg") and root.get("viewBox"), "favicon.svg is not a valid SVG"
    for chunk in re.findall(r"data:image/png;base64,([A-Za-z0-9+/=]+)", svg):
        png_size(base64.b64decode(chunk), "favicon.svg image")
    for page in out.rglob("*.html"):
        for href in re.findall(r'<link[^>]*rel="(?:icon|apple-touch-icon)"[^>]*href="([^"?]+)', page.read_text()):
            assert (out / href.lstrip("/")).is_file(), f"{page} links a missing icon: {href}"
    print("App icons are valid.")


def check_pwa(out, version):
    log("Validate PWA release artifacts")
    for script in ("update-manager.js", "companion-assets.js", "companion-art.js", "companion-layer.js",
                   "tycoon-companions.js", "service-worker.js"):
        run("node", "--check", str(out / script))
    config = json.loads((ROOT / "firebase.json").read_text())
    stamped = json.loads((out / "version.json").read_text())["version"]
    assert stamped == version and len(version) >= 7
    worker = (out / "service-worker.js").read_text()
    assert "__DEPLOYMENT_VERSION__" not in worker and version in worker
    pages = list(out.rglob("*.html"))
    assert pages, "No portfolio pages found"
    tag = '<script src="/update-manager.js" defer></script>'
    missing = [str(page) for page in pages if tag not in page.read_text()]
    assert not missing, "Update manager missing from: " + ", ".join(missing)
    assert any(header.get("source") == "service-worker.js" for header in config["hosting"]["headers"])
    assert config["hosting"]["public"] == "dist", "firebase.json must serve dist/"
    tycoon = (out / "tycoon" / "index.html").read_text()
    assert all(t in tycoon for t in COMPANION_TAGS)
    assets, layer, companions = (tycoon.index(t) for t in COMPANION_TAGS[1:])
    assert assets < layer < companions, "Shared companion assets and presentation must load before Network Tycoon companions."
    print(f"Validated {len(pages)} portfolio pages for release {version}.")


def default_release():
    try:
        sha = subprocess.run(["git", "rev-parse", "--short=10", "HEAD"], cwd=ROOT, capture_output=True,
                             text=True, check=True).stdout.strip()
        return f"local-{sha}"
    except (OSError, subprocess.CalledProcessError):
        return "local-build"


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--channel", choices=["live", "preview", "local"], default="local",
                        help="live adds Google Tag Manager; preview and local don't.")
    parser.add_argument("--release", default=None, help="Release id stamped into the service worker (CI passes the commit SHA).")
    parser.add_argument("--out", default="dist", help="Output folder, relative to the repo root (default dist).")
    parser.add_argument("--skip-source-checks", action="store_true", help="Skip step 1 for a faster local rebuild.")
    args = parser.parse_args()

    out = (ROOT / args.out).resolve()
    if out == (ROOT / "public").resolve() or out == ROOT:
        sys.exit("Refusing to build into the source tree.")
    version = args.release or default_release()

    if not args.skip_source_checks:
        source_checks()
    copy_public(out)
    stage_tycoon(out, args.channel)
    log("Add loading cookie to game pages")
    helper("inject-cookie-loader.py", out)
    pwa_release(out, version)
    check_story_mode(out)
    log("Build offline precache list")
    helper("build-precache.py", out)
    log("Check search basics (titles, sitemap, noindex)")
    helper("check-seo.py", out)
    check_icons(out)
    check_pwa(out, version)
    log(f"Built {args.channel} release {version} in {args.out}/")


if __name__ == "__main__":
    main()
