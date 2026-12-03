#!/usr/bin/env bash
# Recreate the Tinker Factory test setup in a fresh session.
# Needs the repo at /home/claude/network-tycoon-gm (any branch) with origin reachable.
set -e
R=/home/claude/network-tycoon-gm; H=/home/claude/qa-harness
mkdir -p $H /home/claude/shots
# QA harness (common.py, serve.js, build.py that mirrors the deploy workflow) from chore/qa-harness
git -C $R fetch -q --depth=1 origin chore/qa-harness && (cd $H && git -C $R archive FETCH_HEAD qa | tar x)
ln -sfn $H/qa /home/claude/tools
python3 -c "import playwright, yaml, bs4, tinycss2" 2>/dev/null || pip install --break-system-packages -q playwright pyyaml beautifulsoup4 tinycss2
echo "Ready. Build and serve: python3 /home/claude/tools/build.py $R /home/claude/build && node /home/claude/tools/serve.js /home/claude/build/public 8080"
echo "Measure: node $R/tools/tinker-factory/qa/tinker_review.js $R/public/tinker/index.html 200 /tmp/review.json"
