#!/usr/bin/env python3
"""Build Network Tycoon's index.html from tycoon-src/.

The page is one file: page.html with the game's ES modules embedded as a base64 JSON source map
(the page's own loader turns them into blob-URL modules). This script only embeds; it changes no code.
app.js in the page is modules/app.js followed by modules/route-view.js (they share one module scope).

  python3 tycoon-src/build.py           write index.html at the repo root
  python3 tycoon-src/build.py --check   exit 1 if index.html is not what the sources build (used in CI)
"""
import base64, json, sys
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / 'index.html'


def build():
    spec = json.loads((SRC / 'modules.json').read_text(encoding='utf-8'))
    read = lambda name: (SRC / 'modules' / name).read_text(encoding='utf-8')
    modules = {}
    for name in spec['embed_order']:
        modules[name] = ''.join(read(part) for part in spec['app_parts']) if name == 'app.js' else read(name)
    blob = base64.b64encode(json.dumps(modules, separators=(',', ':'), ensure_ascii=False).encode('utf-8')).decode()
    page = (SRC / 'page.html').read_text(encoding='utf-8')
    assert page.count('__TYCOON_MODULES__') == 1, 'page.html needs exactly one __TYCOON_MODULES__ marker'
    return page.replace('__TYCOON_MODULES__', blob)


if __name__ == '__main__':
    html = build()
    if '--check' in sys.argv:
        current = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
        if current != html:
            sys.exit('index.html is out of date: run python3 tycoon-src/build.py and commit it')
        print('index.html matches tycoon-src')
    else:
        OUT.write_text(html, encoding='utf-8')
        print(f'wrote {OUT.name}: {len(html):,} bytes')
