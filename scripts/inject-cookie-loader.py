"""Insert the loading cookie (scripts/cookie-loader.html) right after <body> in every game page,
and load the shared "Send feedback" link script (public/feedback-link.js).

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
    html = html[:body.end()] + "\n" + snippet + html[body.end():]
    feedback = '<script src="/feedback-link.js" defer></script>'
    if feedback not in html:
        head_close = html.lower().rfind("</head>")
        if head_close < 0:
            sys.exit(f"No </head> tag in {page}")
        html = html[:head_close] + feedback + html[head_close:]
    page.write_text(html)
    print(f"Loading cookie and feedback link added to {page}")
