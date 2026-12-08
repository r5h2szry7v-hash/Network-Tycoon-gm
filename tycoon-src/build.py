#!/usr/bin/env python3
"""Build Network Tycoon from tycoon-src/, in two forms.

Single file (index.html at the repo root, committed): page.html with the game's ES modules embedded as
JSON text in a <script type="application/json" id="tycoon-modules"> element; the page's own loader turns
them into blob-URL modules. It runs from anywhere, even opened as a file, and the QA tools read it.

Split (what the site serves at /tycoon/, written by scripts/build_site.py through build_split): the
modules become real files under /tycoon/js/, preloaded together from the end of the page, and the code
and main stylesheet are minified with esbuild when available. The page itself is then about 80 KB
compressed instead of 350 KB, so it paints sooner, and the browser can cache compiled code between
visits, which blob modules never get. Modules listed under "lazy" in modules.json (the art pack) are written
too but not preloaded: the game imports them after its first frame. The stylesheet stays inline: as a separate file it competed with
the code for a slow connection and delayed the first paint by about 0.8 s.

app.js in both is modules/app.js followed by the other app_parts in modules.json (they share one module
scope). The build only joins and moves code; minifying aside, it changes none.

  python3 tycoon-src/build.py           write index.html at the repo root
  python3 tycoon-src/build.py --check   exit 1 if index.html is not what the sources build (used in CI)
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / 'index.html'
ESBUILD = SRC.parent / 'node_modules' / '.bin' / 'esbuild'
URL = '/tycoon/'
LOADER = re.compile(r'<script type="application/json" id="tycoon-modules">__TYCOON_MODULES__</script>'
                    r'<script type="module">.*?</script>', re.S)
MAIN_STYLE = re.compile(r'<style>(.*?)</style>', re.S)  # the page's first <style>: the game's main sheet


def modules():
    """The page's modules by path: app.js (all app_parts joined), game/*.js, then the lazy modules (art/*.js)."""
    spec = json.loads((SRC / 'modules.json').read_text(encoding='utf-8'))
    read = lambda name: (SRC / 'modules' / name).read_text(encoding='utf-8')
    return {name: ''.join(read(part) for part in spec['app_parts']) if name == 'app.js' else read(name)
            for name in spec['embed_order'] + spec.get('lazy', [])}


def lazy():
    """Modules the game loads later with import() (the art pack): written as files, never preloaded, so the
    first visit does not wait for them."""
    return set(json.loads((SRC / 'modules.json').read_text(encoding='utf-8')).get('lazy', []))


def build():
    text = json.dumps(modules(), separators=(',', ':'), ensure_ascii=False)
    # Inside a <script>, the HTML parser ends the element at "</script" and changes state at "<!--" and
    # "<script". "<" only ever appears inside JSON strings, so escaping it there keeps the JSON identical.
    text = text.replace('</', '<\\/').replace('<!--', '\\u003c!--')
    text = re.sub(r'<(?=script)', r'\\u003c', text, flags=re.I)
    page = (SRC / 'page.html').read_text(encoding='utf-8')
    assert page.count('__TYCOON_MODULES__') == 1, 'page.html needs exactly one __TYCOON_MODULES__ marker'
    return page.replace('__TYCOON_MODULES__', text)


def minify(code, loader):
    """Minify with esbuild. Code keeps its names (whitespace and syntax only): renaming would save
    another 18 KB compressed, but error reports would show meaningless names and the QA hooks in
    tools/tycoon-road-depot/qa call the game's functions by name."""
    flags = ['--minify'] if loader == 'css' else ['--minify-whitespace', '--minify-syntax']
    result = subprocess.run([str(ESBUILD), f'--loader={loader}', *flags, '--charset=utf8', '--log-level=error'],
                            input=code, capture_output=True, text=True, encoding='utf-8')
    if result.returncode:
        sys.exit(f'esbuild could not minify Network Tycoon {loader}: {result.stderr}')
    return result.stdout


def build_split(out, require_minify=False):
    """Write the split game into out/ (served at /tycoon/): index.html and js/."""
    squeeze = ESBUILD.is_file()
    if require_minify and not squeeze:
        sys.exit('esbuild is missing: run npm ci (Network Tycoon is minified for deploys)')
    page = (SRC / 'page.html').read_text(encoding='utf-8')
    style = MAIN_STYLE.search(page)
    assert style and len(style.group(1)) > 100_000, 'page.html should open with its main <style> block'
    assert len(LOADER.findall(page)) == 1, 'page.html needs exactly one module map and loader'
    code = modules()
    if (out / 'js').exists():
        shutil.rmtree(out / 'js')
    for name, text in code.items():
        file = out / 'js' / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(minify(text, 'js') if squeeze else text, encoding='utf-8')
    css = style.group(1)
    page = page[:style.start()] + '<style>' + (minify(css, 'css') if squeeze else css) + '</style>' + page[style.end():]
    # Preload every module so they download together, not one import level at a time. They go at the end
    # of the page so the page's own styles, fonts and scripts are asked for first.
    later = lazy()
    preload = ''.join(f'<link rel="modulepreload" href="{URL}js/{name}">' for name in code if name not in later)
    start = ("<script type=\"module\">import('" + URL + "js/app.js').catch(error=>{console.error('Network Tycoon could not "
             "start:',error);document.body.insertAdjacentHTML('afterbegin','<p style=\"margin:1rem;padding:1rem;"
             "background:#fff;color:#922\">The game could not start. Reload the page and try again.</p>');});</script>")
    page = LOADER.sub(lambda _: preload + start, page)
    (out / 'index.html').write_text(page, encoding='utf-8')
    return {'minified': squeeze, 'files': ['index.html'] + [f'js/{name}' for name in code]}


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
