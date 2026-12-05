"""Insert the loading cookie (scripts/cookie-loader.html) right after <body> in every game page,
and load the shared "Send feedback" and "Share" link scripts (public/feedback-link.js, public/share.js).

Run by scripts/build_site.py on the staged site (SITE_ROOT, default public).
The game picker (public/index.html) has its own loading screen, and the offline page needs none.
"""
import os
import re
import sys
from pathlib import Path

GAMES = ["flow", "match", "rescue", "starlight", "tinker", "paws", "tycoon", "rebuild"]
snippet = Path(__file__).with_name("cookie-loader.html").read_text()

for game in GAMES:
    page = Path(os.environ.get("SITE_ROOT", "public"), game, "index.html")
    if not page.exists():
        sys.exit(f"Game page not found: {page}")
    html = page.read_text()
    if 'id="nt-loader"' in html:
        continue
    body = re.search(r"<body\b[^>]*>", html, re.I)
    if not body:
        sys.exit(f"No <body> tag in {page}")
    html = html[:body.end()] + "\n" + snippet + html[body.end():]
    for tag in ('<script src="/feedback-link.js" defer></script>', '<script src="/share.js" defer></script>'):
        if tag not in html:
            head_close = html.lower().rfind("</head>")
            if head_close < 0:
                sys.exit(f"No </head> tag in {page}")
            html = html[:head_close] + tag + html[head_close:]
    page.write_text(html)
    print(f"Loading cookie and feedback link added to {page}")
