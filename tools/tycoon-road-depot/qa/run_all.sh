#!/usr/bin/env bash
# Full road + Depot regression for Network Tycoon on a phone-size headless browser.
#
#   bash tools/tycoon-road-depot/qa/run_all.sh     from anywhere in the repo
#
# Builds dist/ if it is missing, serves it, makes the test saves from tycoon-src's engine in a work folder,
# runs every test with a time limit and prints a short summary of each. Every test's full output and its
# screenshots stay in the work folder. Exits 1 if any test crashed, timed out or reported a problem
# (see FAILURE below), naming them.
#
#   QA_BASE=<url>   test a site that is already running (a preview channel, say) instead of serving dist/
#   QA_WORK=<dir>   work folder (default .qa-work/ in the repo); QA_SHOTS defaults to its shots/
#   QA_CHROME=<bin> a Chrome or Chromium binary (default: Playwright's own Chromium)
#   OLD=1           also play older pages from git history to make real saves (about 8 minutes; needs full history)
#   QA_ONLY=a,b     run only the named tests (the names after each "run" below)
#   QA_SHARD=k/n    run only every n-th test starting at the k-th (k counts from 1), so CI can split the list
#                   across n machines (.github/workflows/tycoon-qa.yml); together the shards run every test.
#                   dark, reduce, live-dark and late-game read the save "story" writes, so they follow it
#   FULL=1          also check contrast on every Depot desk in both modes (about 8 minutes)
set -u
QA=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$QA/../../.." && pwd)
WORK=${QA_WORK:-$REPO/.qa-work}
export QA_SHOTS=${QA_SHOTS:-$WORK/shots} QA_REPO=$REPO QA_SITE_DIR=$REPO/dist
rm -rf "$WORK"; mkdir -p "$WORK/logs" "$QA_SHOTS"
cp -r "$QA"/. "$WORK"/; cp -r "$REPO/tycoon-src/modules" "$WORK/src"
cd "$WORK"
echo '{"type":"module"}' > package.json
{ node tycoon_clock_saves.mjs > clocksaves.json && node saves.mjs && node pressure_saves.mjs && node townsfolk_saves.mjs \
  && node recap_saves.mjs && node outage_saves.mjs && node acts_saves.mjs && node regions_saves.mjs; } > logs/saves.log 2>&1 || { cat logs/saves.log; echo "FAILED: making test saves"; exit 1; }

if [ -z "${QA_BASE:-}" ]; then
  [ -f "$REPO/dist/tycoon/index.html" ] || python3 "$REPO/scripts/build_site.py" > logs/build.log 2>&1 || { tail -20 logs/build.log; exit 1; }
  PORT=${QA_PORT:-8099}
  python3 "$REPO/scripts/serve_dist.py" --port "$PORT" --dir "$REPO/dist" > logs/server.log 2>&1 &
  SERVER=$!; trap 'kill $SERVER 2>/dev/null' EXIT
  export QA_BASE=http://127.0.0.1:$PORT
  for _ in $(seq 50); do curl -sf "$QA_BASE/tycoon/" -o /dev/null && break; sleep 0.2; done
fi
echo "Testing $QA_BASE; logs and screenshots in $WORK"

# FAILURE: a test exits non-zero (a Python error included) or runs out of time, or its output has a page
# error, a console error, a line the test marks FAIL or WRONG, or a contrast or theme audit that found
# something ("dark issues: ...", "3 problems", "5 low-contrast lines").
FAILURE='Traceback|PAGEERROR|^FAIL|WRONG|(^|[^a-z])error: |issues: [^n]| [1-9][0-9]* (problems|low-contrast)'
FAILED=()
RUN_INDEX=0
run(){
  local name=$1; shift
  [ -n "${QA_ONLY:-}" ] && [[ ",$QA_ONLY," != *",$name,"* ]] && return
  RUN_INDEX=$((RUN_INDEX + 1))
  if [ -n "${QA_SHARD:-}" ]; then
    # Tests that read story_save.json (written by "story") run on the same shard as "story", after it.
    local k=${QA_SHARD%/*} n=${QA_SHARD#*/}
    local mine=$(( (RUN_INDEX - 1) % n + 1 ))
    [ "$name" = story ] && STORY_SHARD=$mine
    [[ " dark reduce live-dark late-game " == *" $name "* ]] && mine=${STORY_SHARD:-$mine}
    [ "$mine" -eq "$k" ] || return
  fi
  echo "== $name"
  timeout 320 "$@" > "logs/$name.log" 2>&1; local status=$?
  grep -E "console|Error|Timeout|district now|after ->|after tune|^later|^end|after \{|continued|S1 after|S3 after|^analytics|^a11y|^road list|^card:|issues:|reduce:|^pacing|beats|^PASS|^FAIL|^oldsaves|^[1-4] |^desks|new company|^add room|^contrast|^   [0-9]|^pressure|^road:|^answer:|^herald|^reduce motion|^townsfolk|^new game:|^mid-game:|^older save:|^recap|^away|^home menu|^skip:|^new town|^card|^repair card|^after rush|^depot|^day/night|^portrait|^old save shop|^company tile|^garage|^after buy|^drive bucket|^analytics garage|^frames|^art:|^popup contrast|^live pop-up contrast|^   glare|^late game|^analytics herald|^analytics beaten|^story tip|^home|^  cards from home|^  keep driving|^reduce motion: running|^wheels|^journey|^settings (light|dark)|^journey [a-z]|^stop (light|dark)|^scene (light|dark)|^a11y:|^dark:|^reduce:|^first choice|^start: |^chapter [12]|^pop-ups on the way|^oldsaves|^act end|^regions saves|^   after|^   next|^   per 12 months|WRONG" "logs/$name.log"
  if [ $status -ne 0 ] || grep -qE "$FAILURE" "logs/$name.log"; then
    [ $status -eq 124 ] && echo "   timed out" || { [ $status -ne 0 ] && echo "   exit $status"; }
    grep -E "$FAILURE" "logs/$name.log" | head -5 | sed 's/^/   /'
    FAILED+=("$name")
  fi
}
run rooms   python3 dp_test.py
run people  python3 dp2_test.py big
run cards   python3 card2_test.py
run native  python3 cards_test.py
run drive   python3 rv_test.py drive
run tray    python3 rv_test.py tray
run stuck   python3 stuck_test.py
run story   python3 story_test.py
run analytics python3 analytics_test.py
run a11y    python3 a11y_test.py
run dark    python3 theme_shots.py dark
run reduce  python3 theme_shots.py reduce
run motion-override python3 motion_override_test.py
run desks   python3 desks_test.py
run pacing  python3 pacing_test.py story coax relaxed 45
# Older saves (about 8 minutes): OLD=1 bash run_all.sh
[ "${OLD:-0}" = 1 ] && run oldsaves python3 oldsave_test.py
run contrast-dark  python3 contrast_sweep.py dark
run contrast-light python3 contrast_sweep.py light
run popups-dark python3 popup_sweep.py dark
run live-dark python3 live_popup_sweep.py dark --months 1 --only route,big,pressure
# Every desk in both modes (about 8 minutes): FULL=1 bash run_all.sh
[ "${FULL:-0}" = 1 ] && run contrast-desks-dark python3 contrast_sweep.py dark --desks
[ "${FULL:-0}" = 1 ] && run contrast-desks-light python3 contrast_sweep.py light --desks
run pressure python3 pressure_test.py
run townsfolk python3 townsfolk_test.py
run recap python3 recap_test.py
run outage python3 outage_test.py
run late-game python3 late_game_test.py
run home python3 home_test.py
run wheels python3 wheel_test.py
run art python3 art_test.py
run journey-switch python3 journey_switch_test.py
run first-choice python3 first_choice_test.py story
run journey-director python3 journey_director_test.py route tray stuck
run journey-director-2 python3 journey_director_test.py wallet big card
run journey-director-3 python3 journey_director_test.py upg pressure herald
run journey-director-4 python3 journey_director_test.py tf tfold tfletter
run journey-director-5 python3 journey_director_test.py recap outage
run journey-stop python3 journey_director_test.py stops
run journey-a11y python3 journey_a11y_test.py
run journey-acts python3 journey_acts_test.py
run journey-act1 python3 journey_act1_test.py
run regions python3 regions_test.py
run regions-dark python3 regions_test.py dark
# Interruptions per 12 months (scripted player, no browser, about a minute): see interruptions.sh
run interruptions bash interruptions.sh "$WORK/interruptions"

if [ ${#FAILED[@]} -gt 0 ]; then echo "FAILED: ${FAILED[*]} (full output in $WORK/logs)"; exit 1; fi
echo "All road + Depot tests passed${QA_SHARD:+ (shard $QA_SHARD)}."
