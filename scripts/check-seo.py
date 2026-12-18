"""Check search basics on the staged site (SITE_ROOT, default public; run by scripts/build_site.py).

- robots.txt points at the sitemap.
- Every sitemap page has a sensible title and description, a canonical (and og:url, if set) that match its
  address, valid JSON-LD (if any) and no noindex.
- Every other page is marked noindex, so betas, feedback, offline and 404 pages stay out of search (pages firebase.json
  leaves out of the upload are skipped: they are never served).
"""
import json
import os
import re
import sys
from pathlib import Path

SITE = "https://networktycoongames.com"
PUBLIC = Path(os.environ.get("SITE_ROOT", "public"))
errors = []

robots = (PUBLIC / "robots.txt").read_text()
if f"Sitemap: {SITE}/sitemap.xml" not in robots:
    errors.append("robots.txt does not point at the sitemap")

listed = re.findall(r"<loc>([^<]+)</loc>", (PUBLIC / "sitemap.xml").read_text())
listed_files = set()
for url in listed:
    if not url.startswith(SITE + "/"):
        errors.append(f"sitemap URL is off-site: {url}")
        continue
    page = PUBLIC / url[len(SITE) + 1:] / "index.html"
    listed_files.add(page)
    if not page.is_file():
        errors.append(f"sitemap URL has no page: {url}")
        continue
    html = page.read_text()
    head = html[:html.lower().find("</head>")]
    title = re.search(r"<title>(.*?)</title>", head, re.S)
    desc = re.search(r'<meta name="description" content="([^"]*)"', head)
    if not title or not 10 <= len(title.group(1)) <= 65:
        errors.append(f"{page}: title missing or not 10-65 characters")
    if not desc or not 50 <= len(desc.group(1)) <= 160:
        errors.append(f"{page}: description missing or not 50-160 characters")
    canonical = re.search(r'<link rel="canonical" href="([^"]+)"', head)
    if not canonical or canonical.group(1) != url:
        errors.append(f"{page}: canonical should be {url}")
    og_url = re.search(r'<meta property="og:url" content="([^"]+)"', head)
    if og_url and og_url.group(1) != url:
        errors.append(f"{page}: og:url should be {url}")
    if 'name="robots" content="noindex' in head:
        errors.append(f"{page}: listed in the sitemap but marked noindex")
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try:
            json.loads(block)
        except ValueError as exc:
            errors.append(f"{page}: JSON-LD does not parse ({exc})")

# Files firebase.json leaves out of the upload (the original Network Tycoon, kept in the build) are never served.
from fnmatch import fnmatch
IGNORED = json.loads((Path(__file__).resolve().parent.parent / "firebase.json").read_text())["hosting"].get("ignore", [])
for page in PUBLIC.rglob("*.html"):
    if page in listed_files or any(fnmatch(page.relative_to(PUBLIC).as_posix(), pat) for pat in IGNORED):
        continue
    if 'name="robots" content="noindex' not in page.read_text():
        errors.append(f"{page}: not in the sitemap, so it should be marked noindex")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"Search basics OK for {len(listed)} sitemap pages.")
