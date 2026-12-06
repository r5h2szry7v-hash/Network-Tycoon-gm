"""Keep the markup every page shares in step with its one source.

    python3 scripts/sync-page-includes.py           update pages in place
    python3 scripts/sync-page-includes.py --check   exit 1 if any page is out of step (run by build_site.py)

What it manages:
- Game pages (GAMES below, plus tycoon-src/page.html for Network Tycoon): the loading cookie from
  scripts/cookie-loader.html, placed right after <body> and kept between its start and end comments,
  and the "Send feedback" and "Share" scripts (public/feedback-link.js, public/share.js).
- Every page under public/ and Network Tycoon: the shared colour mode (public/color-mode.js) first
  thing in <head>, so pages paint in the right mode, and the update manager (public/update-manager.js).

Edit scripts/cookie-loader.html, then run this script and commit the pages it changes. New pages get
the tags added; existing tags are left where they are.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
TYCOON = ROOT / "tycoon-src" / "page.html"
GAMES = ["flow", "match", "rescue", "starlight", "tinker", "paws", "rebuild", "tangle"]
GAME_PAGES = [PUBLIC / game / "index.html" for game in GAMES] + [TYCOON]
COOKIE = (ROOT / "scripts" / "cookie-loader.html").read_text()
COOKIE_START = "<!-- Loading cookie:"
COOKIE_END = "<!-- End loading cookie -->"
GAME_TAGS = ['<script src="/feedback-link.js" defer></script>', '<script src="/share.js" defer></script>']
UPDATE_MANAGER = '<script src="/update-manager.js" defer></script>'
COLOR_MODE = '<script src="/color-mode.js"></script>'

assert COOKIE.startswith(COOKIE_START) and COOKIE.endswith(COOKIE_END + "\n"), \
    "cookie-loader.html must start with its start comment and end with its end comment"


def before_head_close(html, tag, page):
    offset = html.lower().rfind("</head>")
    if offset < 0:
        sys.exit(f"No </head> tag in {page}")
    return html[:offset] + tag + html[offset:]


def with_cookie(html, page):
    start = html.find(COOKIE_START)
    if start >= 0:
        end = html.find(COOKIE_END, start)
        if end < 0:
            sys.exit(f"{page}: loading cookie has no end comment ({COOKIE_END})")
        end += len(COOKIE_END)
        if html[end:end + 1] == "\n":
            end += 1
        return html[:start] + COOKIE + html[end:]
    body = re.search(r"<body\b[^>]*>", html, re.I)
    if not body:
        sys.exit(f"No <body> tag in {page}")
    return html[:body.end()] + "\n" + COOKIE + html[body.end():]


def synced(page):
    html = page.read_text()
    if page in GAME_PAGES:
        html = with_cookie(html, page)
        for tag in GAME_TAGS:
            if tag not in html:
                html = before_head_close(html, tag, page)
    if COLOR_MODE not in html:
        head = re.search(r"<head\b[^>]*>", html, re.I)
        if not head:
            sys.exit(f"No <head> tag in {page}")
        html = html[:head.end()] + COLOR_MODE + html[head.end():]
    if UPDATE_MANAGER not in html:
        html = before_head_close(html, UPDATE_MANAGER, page)
    return html


def main():
    check = "--check" in sys.argv
    pages = sorted(PUBLIC.rglob("*.html")) + [TYCOON]
    missing = [page for page in GAME_PAGES if not page.is_file()]
    if missing:
        sys.exit("Game page not found: " + ", ".join(map(str, missing)))
    stale = []
    for page in pages:
        html = synced(page)
        if html != page.read_text():
            stale.append(page.relative_to(ROOT))
            if not check:
                page.write_text(html)
    if check and stale:
        sys.exit("Shared page markup is out of step in: " + ", ".join(map(str, stale))
                 + "\nRun python3 scripts/sync-page-includes.py (and python3 tycoon-src/build.py) and commit.")
    print(f"{'Updated' if stale and not check else 'Checked'} {len(pages)} pages"
          + (f": {', '.join(map(str, stale))}" if stale and not check else ""))


if __name__ == "__main__":
    main()
