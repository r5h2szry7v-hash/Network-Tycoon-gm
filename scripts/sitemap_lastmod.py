"""Stamp each sitemap page's <lastmod> with the date its own files last changed in git.

Usage:
  python3 scripts/sitemap_lastmod.py                 # update public/sitemap.xml in place
  SITE_ROOT=dist python3 scripts/sitemap_lastmod.py  # update a staged copy (scripts/build_site.py does this)

A page's date is the newest commit touching its own folder (the home page: public/index.html; Network
Tycoon: tycoon-src/, which builds its page). Shared files every page loads are ignored, so a fix to the
footer doesn't make Google think all eight games changed.

When git history isn't available (no git, or a shallow clone whose cut-off commit is the newest one
touching a page) the date already in the file is kept, so a shallow build never stamps a wrong date.
"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://networktycoongames.com"
SOURCES = {"/": ["public/index.html"], "/tycoon/": ["tycoon-src"]}


def sources_for(path):
    return SOURCES.get(path, ["public" + path])


def git(*args):
    try:
        result = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    except OSError:
        return ""
    return result.stdout.strip() if result.returncode == 0 else ""


def shallow_boundaries():
    shallow = git("rev-parse", "--git-path", "shallow")
    file = ROOT / shallow if shallow else None
    return set(file.read_text().split()) if file and file.is_file() else set()


def last_changed(path, boundaries):
    line = git("log", "-1", "--format=%H %cs", "HEAD", "--", *sources_for(path))
    if not line:
        return None
    sha, date = line.split()
    # A shallow clone's cut-off commit looks like it added every file: its date means nothing.
    return None if sha in boundaries else date


def stamp(text):
    boundaries = shallow_boundaries()
    missing = []

    def entry(match):
        block = match.group(0)
        url = re.search(r"<loc>([^<]+)</loc>", block).group(1)
        date = last_changed(url[len(SITE):], boundaries)
        if not date:
            if "<lastmod>" not in block:
                missing.append(url)
            return block
        if "<lastmod>" in block:
            return re.sub(r"<lastmod>[^<]*</lastmod>", f"<lastmod>{date}</lastmod>", block)
        return block.replace("</loc>", f"</loc><lastmod>{date}</lastmod>", 1)

    return re.sub(r"<url>.*?</url>", entry, text, flags=re.S), missing


def main():
    site_root = Path(os.environ.get("SITE_ROOT", ROOT / "public"))
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else site_root / "sitemap.xml"
    before = target.read_text()
    after, missing = stamp(before)
    if missing:
        print("No date for: " + ", ".join(missing))
    if after != before:
        target.write_text(after)
    print(f"Sitemap dates {'updated' if after != before else 'already current'} in {target}")


if __name__ == "__main__":
    main()
