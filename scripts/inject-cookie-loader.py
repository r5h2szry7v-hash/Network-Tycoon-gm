"""Insert the loading cookie (scripts/cookie-loader.html) right after <body> in every game page.

Run by the deploy workflows after Network Tycoon is staged under public/tycoon/.
The game picker (public/index.html) has its own loading screen, and the offline page needs none.
"""
import re
import sys
from pathlib import Path

GAMES = ["flow", "match", "rescue", "starlight", "tinker", "paws", "tycoon", "rebuild"]
snippet = Path(__file__).with_name("cookie-loader.html").read_text()

for game in GAMES:
    page = Path("public", game, "index.html")
    if not page.exists():
        sys.exit(f"Game page not found: {page}")
    html = page.read_text()
    if 'id="nt-loader"' in html:
        continue
    body = re.search(r"<body\b[^>]*>", html, re.I)
    if not body:
        sys.exit(f"No <body> tag in {page}")
    page.write_text(html[:body.end()] + "\n" + snippet + html[body.end():])
    print(f"Loading cookie added to {page}")
