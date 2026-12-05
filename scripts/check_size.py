"""Size limits for each page's first load: the page plus every script, module and stylesheet it reaches
(src/href, imports, import(), @import), counted gzip-compressed as Firebase serves them. Images and fonts
are not counted: they load as the page needs them and are cached for a day.

Limits live in scripts/size-budgets.json (KB). scripts/build_site.py runs this after staging and fails
the build when a page goes over; raise a limit there, deliberately, when a page grows for a reason.

    python3 scripts/check_size.py dist          report, and fail on a page over its limit
"""
import gzip
import json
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


def check(root, enforce=True):
    site = Site(root)
    budgets = json.loads(BUDGETS.read_text())
    over = []
    for page, limit_kb in budgets.items():
        weight, files = page_weight(site, page)
        kb = weight / 1024
        print(f"  {page:24} {kb:7.1f} KB of {limit_kb} KB  ({len(files)} files)")
        if kb > limit_kb:
            over.append(f"{page} is {kb:.1f} KB, over its {limit_kb} KB limit")
    if over and enforce:
        sys.exit("Page size limits (scripts/size-budgets.json):\n  " + "\n  ".join(over))


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else "dist")
