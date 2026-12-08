#!/usr/bin/env bash
# Interruption counts for the Journey plan: the scripted player (late_game_op.mjs) drives 5 scenarios × 20 seeds ×
# 120 months, careful and lazy, in Balanced and Casual, on the current road and with the Journey on, and
# interruptions_summary.mjs prints counts per 12 months and the Journey's change. YEARS=1 adds a line per year.
#   bash tools/tycoon-road-depot/qa/interruptions.sh [out-dir]       (about a minute; default out-dir .qa-work/interruptions)
#   SRC=<modules folder> compares another build (default tycoon-src/modules); SEEDS=<n> changes the seed count.
set -eu
QA=$(cd "$(dirname "$0")" && pwd); REPO=${QA_REPO:-$(cd "$QA/../../.." && pwd)}
OUT=${1:-$REPO/.qa-work/interruptions}; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
cp "$QA"/*.mjs "$W"/; cp -r "${SRC:-$REPO/tycoon-src/modules}" "$W/src"; echo '{"type":"module"}' > "$W/package.json"; cd "$W"
# Each line twice: the current road, and with the Journey switch on (JOURNEY=1, the real director.js).
FILES=()
for mode in balanced casual; do for style in competent lazy; do
  node late_game_op.mjs "$OUT/$mode-$style.json" "${SEEDS:-20}" 120 "$mode" "$style" > "$OUT/$mode-$style.log"
  JOURNEY=1 node late_game_op.mjs "$OUT/$mode-$style-journey.json" "${SEEDS:-20}" 120 "$mode" "$style" > "$OUT/$mode-$style-journey.log"
  FILES+=("$OUT/$mode-$style.json" "$OUT/$mode-$style-journey.json")
done; done
node interruptions_summary.mjs ${YEARS:+--years} --json "$OUT/summary.json" "${FILES[@]}"
