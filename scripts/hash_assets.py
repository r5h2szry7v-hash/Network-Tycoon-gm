"""Content-hashed names for the site's code, so browsers can cache it for a year.

For every .js, .mjs and .css file a page loads, write a copy named <name>.v-<hash>.<ext> next to it
and point every literal reference at the copy: src/href in pages, import/export ... from and import()
in modules, url() and @import in stylesheets. firebase.json serves the copies as immutable and the
service worker answers them from its cache without asking the network. Pages (HTML) keep their names
and are always revalidated, so a release reaches players as soon as its page does.

Work goes bottom-up: a file's hash covers the hashed names of what it imports, so changing one module
renames everything that leads to it, and nothing else. The originals stay, unchanged: a page from an
older release (in a browser's cache or a service worker) still finds the files it names, and a path
built in code from pieces still works, just without the long cache.

Not rewritten: relative paths in scripts other than in import/export (those resolve against the page,
not the script), the service worker, and anything in a cycle of imports.

    python3 scripts/hash_assets.py dist     (scripts/build_site.py runs it on dist/)
"""
import hashlib
import re
import sys
from pathlib import Path

CODE = (".js", ".mjs", ".css")
SKIP = {"service-worker.js"}
HASHED = re.compile(r"\.v-[0-9a-f]{10}(?=\.(?:js|mjs|css)$)")
LITERAL = re.compile(r"""(?P<q>["'`])(?P<path>[^"'`\s<>()]+?\.(?:js|mjs|css))(?P<query>\?[^"'`\s<>]*)?(?P=q)""")
CSS_URL = re.compile(r"""url\(\s*(?P<q>["']?)(?P<path>[^"')\s]+?\.css)(?P<query>\?[^"')\s]*)?(?P=q)\s*\)""")
MODULE_CONTEXT = re.compile(r"""(?:\bfrom|\bimport)\s*\(?\s*$""")


def hashed_name(path, digest):
    stem, dot, ext = path.rpartition(".")
    return f"{stem}.v-{digest}.{ext}"


def unhashed(text):
    """Text with every hashed name turned back into the original (for checks that look for tags)."""
    return re.sub(r"\.v-[0-9a-f]{10}(?=\.(?:js|mjs|css)\b)", "", text)


class Site:
    def __init__(self, root):
        self.root = Path(root)
        self.names = {}  # site path (/x/y.js) -> hashed site path, filled bottom-up
        self.cycles = set()

    def file(self, site_path):
        return self.root / site_path.lstrip("/")

    def resolve(self, ref, base_dir, hashed=False):
        """Site path for a reference, or None if it is not one of our code files (or is already a
        hashed copy, unless hashed is true)."""
        if "://" in ref or ref.startswith("//") or (HASHED.search(ref) and not hashed):
            return None
        if ref.startswith("/"):
            path = ref
        else:
            parts = []
            for part in (base_dir + ref).split("/"):
                if part == "..":
                    if parts:
                        parts.pop()
                elif part not in ("", "."):
                    parts.append(part)
            path = "/" + "/".join(parts)
        if path.lstrip("/") in SKIP or not path.endswith(CODE) or not self.file(path).is_file():
            return None
        return path

    def refs(self, text, kind, base_dir, hashed=False):
        """(match, site path) for each reference this file makes that we may rewrite."""
        found = []
        for m in LITERAL.finditer(text):
            ref = m.group("path")
            relative = not ref.startswith("/")
            if relative and kind in ("script", "module") and not MODULE_CONTEXT.search(text[max(0, m.start() - 40):m.start()]):
                continue  # outside import/export, a relative string in a script resolves against the page
            path = self.resolve(ref, base_dir, hashed)
            if path:
                found.append((m, path))
        if kind == "css":
            found += [(m, p) for m in CSS_URL.finditer(text) if (p := self.resolve(m.group("path"), base_dir, hashed))]
        return found

    def kind(self, site_path):
        if site_path.endswith(".css"):
            return "css"
        if site_path.endswith(".html"):
            return "html"
        return "module" if site_path.endswith(".mjs") or self.is_module(site_path) else "script"

    def is_module(self, site_path):
        text = self.file(site_path).read_text(encoding="utf-8", errors="ignore")
        return bool(re.search(r"(?m)^\s*(?:import\s+[\w{*\"']|export\s)", text))

    def rewrite(self, site_path, text):
        base_dir = site_path.rsplit("/", 1)[0] + "/"
        kind = self.kind(site_path)
        out, last = [], 0
        for m, path in sorted(self.refs(text, kind, base_dir), key=lambda item: item[0].start()):
            target = self.names.get(path)
            if not target or m.start("path") < last:
                continue
            ref = m.group("path")
            new = ref[: len(ref) - len(path.rsplit("/", 1)[1])] + target.rsplit("/", 1)[1]
            out.append(text[last:m.start("path")] + new)
            last = m.end("path")
        return "".join(out) + text[last:]

    def deps(self, site_path, text):
        base_dir = site_path.rsplit("/", 1)[0] + "/"
        return {path for _, path in self.refs(text, self.kind(site_path), base_dir)} - {site_path}

    def visit(self, site_path, stack):
        if site_path in self.names or site_path in self.cycles:
            return
        if site_path in stack:
            self.cycles.update(stack[stack.index(site_path):])
            return
        text = self.file(site_path).read_text(encoding="utf-8")
        for dep in sorted(self.deps(site_path, text)):
            self.visit(dep, stack + [site_path])
        if site_path in self.cycles:
            return
        body = self.rewrite(site_path, text)
        digest = hashlib.sha256(body.encode("utf-8")).hexdigest()[:10]
        self.names[site_path] = hashed_name(site_path, digest)
        self.file(self.names[site_path]).write_text(body, encoding="utf-8")

    def run(self):
        pages = sorted(self.root.rglob("*.html"))
        for page in pages:
            site_path = "/" + page.relative_to(self.root).as_posix()
            for dep in sorted(self.deps(site_path, page.read_text(encoding="utf-8"))):
                self.visit(dep, [])
        for page in pages:
            site_path = "/" + page.relative_to(self.root).as_posix()
            text = page.read_text(encoding="utf-8")
            new = self.rewrite(site_path, text)
            if new != text:
                page.write_text(new, encoding="utf-8")
        return self.names


def hash_site(root):
    site = Site(root)
    names = site.run()
    print(f"Hashed {len(names)} code files" + (f"; left in import cycles: {', '.join(sorted(site.cycles))}" if site.cycles else ""))
    return names


if __name__ == "__main__":
    hash_site(sys.argv[1] if len(sys.argv) > 1 else "dist")
