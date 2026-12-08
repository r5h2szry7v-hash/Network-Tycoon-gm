"""Size limits for each page's first load: the page plus every script, module and stylesheet it reaches
(src/href, imports, import(), @import), counted gzip-compressed as Firebase serves them. Images and fonts
are not counted: they load as the page needs them and are cached for a day.

Each page also reports its first visit: only what its tags load straight away (see first_visit_weight).

Limits live in scripts/size-budgets.json (KB): a number limits everything the page can reach; an object
{"total": N, "first": M} also limits its first visit, for pages that load extra code after the first frame. scripts/build_site.py runs this after staging and fails
the build when a page goes over; raise a limit there, deliberately, when a page grows for a reason.

    python3 scripts/check_size.py dist          report, and fail on a page over its limit
"""
import gzip
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hash_assets import Site  # noqa: E402

BUDGETS = Path(__file__).resolve().parent / "size-budgets.json"


def page_weight(site, page):
    """Compressed bytes of a page and the code it reaches, and the files counted."""
    seen, queue = set(), [page]
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        seen.add(path)
        text = site.file(path).read_text(encoding="utf-8", errors="ignore")
        base_dir = path.rsplit("/", 1)[0] + "/"
        queue += [ref for _, ref in site.refs(text, site.kind(path), base_dir, hashed=True)]
    total = sum(len(gzip.compress(site.file(p).read_bytes(), 6)) for p in seen)
    return total, sorted(seen)


EAGER_HTML = re.compile(r"<(?:script|link)\b[^>]*$")
EAGER_IMPORT = re.compile(r"(?:\bfrom|(?:^|[;\n])\s*import)\s*$")


def first_visit_weight(site, page):
    """Compressed bytes of what a first visit downloads straight away: the page, the scripts and stylesheets its
    tags name, and their static imports. Files fetched later (by script, or import()) are left out. Reported
    only; the limits in size-budgets.json still count everything a page can reach."""
    seen, queue = set(), [page]
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        seen.add(path)
        text = site.file(path).read_text(encoding="utf-8", errors="ignore")
        kind, base_dir = site.kind(path), path.rsplit("/", 1)[0] + "/"
        for m, ref in site.refs(text, kind, base_dir, hashed=True):
            before = text[max(0, m.start() - 300):m.start()]
            if kind == "css" or (kind == "html" and EAGER_HTML.search(before)) or (kind in ("script", "module") and EAGER_IMPORT.search(before)):
                queue.append(ref)
    return sum(len(gzip.compress(site.file(p).read_bytes(), 6)) for p in seen)


def check(root, enforce=True):
    site = Site(root)
    budgets = json.loads(BUDGETS.read_text())
    over = []
    for page, limit in budgets.items():
        limit_kb, first_kb = (limit["total"], limit.get("first")) if isinstance(limit, dict) else (limit, None)
        weight, files = page_weight(site, page)
        kb = weight / 1024
        first = first_visit_weight(site, page) / 1024
        cap = f" of {first_kb} KB" if first_kb else ""
        print(f"  {page:24} {kb:7.1f} KB of {limit_kb} KB  ({len(files)} files; first visit {first:.1f} KB{cap})")
        if kb > limit_kb:
            over.append(f"{page} is {kb:.1f} KB, over its {limit_kb} KB limit")
        if first_kb and first > first_kb:
            over.append(f"{page} first visit is {first:.1f} KB, over its {first_kb} KB limit")
    if over and enforce:
        sys.exit("Page size limits (scripts/size-budgets.json):\n  " + "\n  ".join(over))


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else "dist")
