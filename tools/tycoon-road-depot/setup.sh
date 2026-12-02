#!/usr/bin/env bash
# Recreate the working folder for the road + Depot build in a fresh session.
# Needs the repo at /home/claude/network-tycoon-gm (any branch) with origin reachable.
set -e
R=/home/claude/network-tycoon-gm; W=/home/claude/work; H=/home/claude/qa-harness
mkdir -p $W $H /home/claude/shots
# 1. QA harness (common.py, serve.js, build.py that mirrors the deploy workflow) from chore/qa-harness
git -C $R fetch -q --depth=1 origin chore/qa-harness && (cd $H && git -C $R archive FETCH_HEAD qa | tar x)
ln -sfn $H/qa /home/claude/tools
python3 -c "import playwright, yaml, bs4, tinycss2" 2>/dev/null || pip install --break-system-packages -q playwright pyyaml beautifulsoup4 tinycss2
# 2. Build sources and tests
cp $R/tools/tycoon-road-depot/{route-view.js,css_prune.py,build.py,extract.py} $W/
cp $R/tools/tycoon-road-depot/qa/* $W/
# 3. Engine modules from the legacy base (for test saves), then test saves
git -C $R fetch -q --depth=50 origin main || true
(cd $W && git -C $R show c7f1105:index.html > /tmp/main_index.html && python3 - <<'PY'
import re,json,base64,os
h=open('/tmp/main_index.html',encoding='utf-8').read()
src=json.loads(base64.b64decode(re.search(r"atob\('([A-Za-z0-9+/=]+)'\)",h).group(1)).decode())
for k,v in src.items():
    p=os.path.join('src',k);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w').write(v)
PY
echo '{"type":"module"}' > package.json && node tycoon_clock_saves.mjs > clocksaves.json && node saves.mjs)
echo "Ready. Build: cd $R && python3 $W/build.py && python3 /home/claude/tools/build.py $R /home/claude/build"
echo "Test:  bash $W/run_all.sh"
