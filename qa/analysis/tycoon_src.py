# Network Tycoon ships its game modules as one base64 JSON source map inside index.html.
# Usage: python3 tycoon_src.py extract <index.html> <dir>   -> writes app.js, game/*.js
#        python3 tycoon_src.py pack    <index.html> <dir>   -> re-embeds the files from <dir> (same keys)
import sys, re, json, base64, os
cmd, page, d = sys.argv[1:4]
s = open(page).read()
head = "const sourceMap=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('"
i = s.index(head) + len(head); j = s.index("')", i)
src = json.loads(base64.b64decode(s[i:j]).decode())
if cmd == 'extract':
    for k, v in src.items():
        p = os.path.join(d, k); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(v)
    print('extracted', len(src), 'modules')
else:
    changed = []
    for k in src:
        v = open(os.path.join(d, k)).read()
        if v != src[k]: changed.append(k); src[k] = v
    blob = base64.b64encode(json.dumps(src, separators=(',', ':'), ensure_ascii=False).encode()).decode()
    open(page, 'w').write(s[:i] + blob + s[j:])
    print('packed; changed:', changed or 'none')
