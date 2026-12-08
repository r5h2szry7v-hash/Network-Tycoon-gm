#!/usr/bin/env bash
# Interruption counts for the Journey plan: the scripted player (late_game_op.mjs) drives 5 scenarios × 20 seeds ×
# 120 months, careful and lazy, in Balanced and Casual, and interruptions_summary.mjs prints counts per 12 months.
#   bash tools/tycoon-road-depot/qa/interruptions.sh [out-dir]       (about a minute; default out-dir .qa-work/interruptions)
#   SRC=<modules folder> compares another build (default tycoon-src/modules); SEEDS=<n> changes the seed count.
set -eu
QA=$(cd "$(dirname "$0")" && pwd); REPO=${QA_REPO:-$(cd "$QA/../../.." && pwd)}
OUT=${1:-$REPO/.qa-work/interruptions}; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
cp "$QA"/*.mjs "$W"/; cp -r "${SRC:-$REPO/tycoon-src/modules}" "$W/src"; echo '{"type":"module"}' > "$W/package.json"; cd "$W"
for mode in balanced casual; do for style in competent lazy; do
  node late_game_op.mjs "$OUT/$mode-$style.json" "${SEEDS:-20}" 120 "$mode" "$style" > "$OUT/$mode-$style.log"
done; done
node interruptions_summary.mjs --years --json "$OUT/summary.json" "$OUT"/balanced-competent.json "$OUT"/balanced-lazy.json "$OUT"/casual-competent.json "$OUT"/casual-lazy.json
