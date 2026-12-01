#!/usr/bin/env bash
# Recreate the QA workspace layout these scripts expect, then build and serve the site.
# Run from the repo root: bash qa/setup.sh
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
ln -sfn "$REPO/qa" /home/claude/tools
ln -sfn "$REPO/qa/analysis" /home/claude/analysis
mkdir -p /home/claude/shots
[ "$REPO" = /home/claude/network-tycoon-gm ] || ln -sfn "$REPO" /home/claude/network-tycoon-gm
python3 -c "import playwright, yaml, PIL, numpy" 2>/dev/null || pip install --break-system-packages -q playwright pyyaml pillow numpy
python3 /home/claude/tools/build.py "$REPO" /home/claude/build
pkill -f "qa/serve.js|tools/serve.js" 2>/dev/null || true
nohup node /home/claude/tools/serve.js /home/claude/build/public 8080 /tmp/bytes-8080.log >/tmp/serve.log 2>&1 &
sleep 1 && curl -s -o /dev/null -w "Local site on http://localhost:8080 (HTTP %{http_code})\n" localhost:8080/
