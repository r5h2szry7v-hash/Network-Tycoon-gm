"""Build the deployable site into dist/: the one build both deploy workflows run.

    python3 scripts/build_site.py                      # local build, release "local-<commit>"
    python3 scripts/build_site.py --channel live --release <sha>
    python3 scripts/serve_dist.py                      # then open http://localhost:8080

Steps, in order:
1. Source checks: Flow levels solvable, Daily Pack puzzles, the Match, Rescue, Starlight and Twinkle
   Tangle rules tests (Twinkle Tangle's also checks every level is solvable and matches its generator), companion art and tycoon-src builds
   match their checked-in output, and every page carries the shared markup
   (scripts/sync-page-includes.py --check).
2. Copy public/ to dist/ (the source tree is never modified).
3. Stage Network Tycoon at /tycoon/, split into the page and its module files, and minified
   (tycoon-src/build.py build_split; live and preview builds need esbuild from npm ci). Google Tag
   Manager is added on the live channel only, so previews and local builds don't count as real traffic.
   The other games' large modules (MINIFIED) are minified in dist/ the same way; the repo keeps them readable.
4. Stamp the PWA release (version.json, service worker).
5. Give code files content-hashed copies (scripts/hash_assets.py; firebase.json caches them for a
   year) and build the offline precache list.
6. Release checks: Story Mode in the game's sources and staged code, search basics, app icons, PWA
   artifacts, and each page's first-load size against scripts/size-budgets.json.

Pages are served as they are in the repo apart from steps 3-5: site nav, cloud save, companions,
the loading cookie and the update manager all live in the page sources.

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
sys.path.insert(0, str(ROOT / "tycoon-src"))
import build as tycoon_build  # noqa: E402  (tycoon-src/build.py)
from hash_assets import hash_site, unhashed  # noqa: E402  (scripts/hash_assets.py)
import check_size  # noqa: E402  (scripts/check_size.py)
# Files the build may rewrite are copied; everything else is hard-linked when possible to save
# time and disk (the build never writes to those).
REWRITTEN_SUFFIXES = {".html", ".js", ".mjs", ".json", ".css", ".txt", ".xml", ".webmanifest"}


def log(message):
    print(f"== {message}", flush=True)


def run(*command, env=None):
    result = subprocess.run(command, cwd=ROOT, env=env)
    if result.returncode:
        sys.exit(f"Failed: {' '.join(map(str, command))}")


# 1. Source checks ---------------------------------------------------------------------------

def source_checks():
    log("Validate Great Flow puzzle solvability")
    run("node", "scripts/validate-flow-levels.js")
    log("Validate Daily Puzzle Pack")
    run("node", "--test", "tools/daily-puzzle-pack/puzzles.test.mjs")
    log("Test the Match Garden, Critter Rescue, Starlight and Twinkle Tangle rules (and Twinkle Tangle's levels)")
    run("node", "--test", "tests/match-rules.test.mjs", "tests/rescue-rules.test.mjs", "tests/starlight-rules.test.mjs", "tests/tangle-rules.test.mjs", "tests/tangle-themes.test.mjs")
    log("Check Mack and Pooch art matches its build")
    run(sys.executable, "tools/companion-art/build.py", "--check")
    log("Check Network Tycoon index.html matches tycoon-src")
    run(sys.executable, "tycoon-src/build.py", "--check")
    log("Check the /play/ landing pages match scripts/build-landing-pages.py")
    run(sys.executable, "scripts/build-landing-pages.py", "--check")
    log("Check shared page markup (loading cookie, feedback, share, update manager)")
    run(sys.executable, "scripts/sync-page-includes.py", "--check")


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


# Markup Network Tycoon must carry from tycoon-src/page.html (text selection, cloud save, map touch panning).
TYCOON_REQUIRED = [
    '<link rel="stylesheet" href="/disable-text-selection.css">',
    '<script type="module">import { startCloudSync } from "/cloud-save.js?v=portfolio-cloud-v1"; startCloudSync("networkTycoon");</script>',
    '<script src="/map-touch-pan.js" defer></script>',
]


def stage_tycoon(out, channel):
    log("Stage Network Tycoon under its game route (page and js/)")
    page = out / "tycoon" / "index.html"
    page.parent.mkdir(parents=True, exist_ok=True)
    staged = tycoon_build.build_split(page.parent, require_minify=channel != "local")
    print(f"{len(staged['files'])} files, {'minified' if staged['minified'] else 'not minified (no esbuild: run npm ci)'}")
    html = page.read_text()
    missing = [tag for tag in TYCOON_REQUIRED + COMPANION_TAGS if tag not in html]
    if missing:
        sys.exit("Network Tycoon page is missing: " + ", ".join(missing))
    if channel == "live" and GTM_ID not in html:
        log("Add Google Tag Manager to Network Tycoon (live only)")
        analytics = '<script src="/analytics.js"></script>'
        if analytics in html:
            html = html.replace(analytics, analytics + "\n" + GTM_HEAD, 1)
        else:
            html = html.replace("<head>", "<head>\n" + GTM_HEAD, 1)
        html = re.sub(r"(<body(?:\s[^>]*)?>)", lambda m: m.group(1) + "\n" + GTM_BODY, html, count=1, flags=re.I)
    page.write_text(html)


# Game code kept readable in the repo and minified in dist/ (names kept): big modules and shared rules files.
MINIFIED = ["flow/game.mjs", "tinker/game.mjs", "match/rules.js", "match/garden.mjs", "paws/engine.mjs", "rescue/rules.js", "rescue/levels.js", "rescue/map.js", "rescue/trail.js", "starlight/rules.js", "starlight/game.js", "tycoon2/game.js"]


def minify_modules(out, channel):
    if not tycoon_build.ESBUILD.is_file():
        if channel != "local":
            sys.exit("esbuild is missing: run npm ci")
        return
    log("Minify game modules: " + ", ".join(MINIFIED))
    for name in MINIFIED:
        file = out / name
        file.write_text(tycoon_build.minify(file.read_text(encoding="utf-8"), "js"), encoding="utf-8")
        with tempfile.TemporaryDirectory() as folder:  # the minified module must still parse
            copy = Path(folder, "check" + file.suffix)
            shutil.copy(file, copy)
            run("node", "--check", str(copy))


# 4-5. PWA release, precache -----------------------------------------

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


# 6. Release checks --------------------------------------------------------------------------

def check_story_mode(out):
    log("Validate Story Mode in Network Tycoon")
    # Content checks read the sources (the staged code may be minified); the staged files must parse.
    app = tycoon_build.modules()["app.js"]
    page = (ROOT / "tycoon-src" / "page.html").read_text()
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
    staged = out / "tycoon"
    assert '<link rel="modulepreload" href="/tycoon/js/app.js">' in (staged / "index.html").read_text()
    with tempfile.TemporaryDirectory() as folder:  # node --check needs .mjs to parse a file as a module
        for name in tycoon_build.modules():
            copy = Path(folder, name.replace("/", "-") + ".mjs")
            shutil.copy(staged / "js" / name, copy)
            run("node", "--check", str(copy))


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
    missing = [str(page) for page in pages if tag not in unhashed(page.read_text())]
    assert not missing, "Update manager missing from: " + ", ".join(missing)
    assert any(header.get("source") == "service-worker.js" for header in config["hosting"]["headers"])
    assert config["hosting"]["public"] == "dist", "firebase.json must serve dist/"
    tycoon = unhashed((out / "tycoon" / "index.html").read_text())
    assert all(t in tycoon for t in COMPANION_TAGS)
    assets, layer, companions = (tycoon.index(t) for t in COMPANION_TAGS[1:])
    assert assets < layer < companions, "Shared companion assets and presentation must load before Network Tycoon companions."
    print(f"Validated {len(pages)} portfolio pages for release {version}.")


def add_art_tests(out):
    """Art experiments (art-tests/) go on preview links only, never on the live site. Runs after the site checks."""
    source = ROOT / "art-tests"
    if source.is_dir():
        shutil.copytree(source, out / "art-tests", ignore=shutil.ignore_patterns("*.py", "*.md", "frames", "*-sheet.png"))
        log("Added art-tests/ to this preview")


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
    log("Date sitemap pages from git history")
    helper("sitemap_lastmod.py", out)
    stage_tycoon(out, args.channel)
    minify_modules(out, args.channel)
    pwa_release(out, version)
    check_story_mode(out)
    log("Content-hashed copies of code files")
    hash_site(out)
    log("Build offline precache list")
    helper("build-precache.py", out)
    log("Check search basics (titles, sitemap, noindex)")
    helper("check-seo.py", out)
    check_icons(out)
    check_pwa(out, version)
    log("Page sizes: page plus the code it loads, compressed (limits in scripts/size-budgets.json)")
    minified = tycoon_build.ESBUILD.is_file()
    check_size.check(out, enforce=minified)
    if not minified:
        print("Not enforced: this build is not minified (run npm ci).")
    if args.channel == "preview":
        add_art_tests(out)
    log(f"Built {args.channel} release {version} in {args.out}/")


if __name__ == "__main__":
    main()
