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
cp $R/tools/tycoon-road-depot/qa/* $W/
# 3. Engine modules from tycoon-src (for test saves), then test saves
rm -rf $W/src && cp -r $R/tycoon-src/modules $W/src
(cd $W && echo '{"type":"module"}' > package.json && node tycoon_clock_saves.mjs > clocksaves.json && node saves.mjs && node pressure_saves.mjs && node townsfolk_saves.mjs && node recap_saves.mjs && node outage_saves.mjs)
echo "Ready. Edit $R/tycoon-src, then build: python3 $R/tycoon-src/build.py && python3 /home/claude/tools/build.py $R /home/claude/build"
echo "Test:  bash $W/run_all.sh"
