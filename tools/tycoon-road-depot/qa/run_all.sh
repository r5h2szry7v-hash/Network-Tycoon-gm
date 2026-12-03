#!/usr/bin/env bash
# Full road + Depot regression on a phone-size headless browser. Run from /home/claude/work (see ../README.md).
set -u
cd /home/claude/work
(pgrep -f tools/serve.js >/dev/null || (nohup node /home/claude/tools/serve.js /home/claude/build/public 8080 /tmp/bytes-8080.log >/tmp/serve.log 2>&1 &)); sleep 1
run(){ echo "== $1"; shift; timeout 320 "$@" 2>&1 | grep -E "console|Error|Timeout|district now|after ->|after tune|^later|^end|after \{|continued|S1 after|S3 after|^analytics|^a11y|^road list|^card:|issues:|reduce:|^pacing|beats|^PASS|^FAIL|^oldsaves|^[1-4] |^desks|new company|^add room|^contrast|^   [0-9]|^pressure|^road:|^answer:|^herald|^reduce motion|^townsfolk|^new game:|^mid-game:|^older save:|^recap|^away|^home menu|^skip:|^new town|^card|^repair card|^after rush|^depot|^day/night|^portrait|^old save shop|^company tile|^garage|^after buy|^drive bucket|^analytics garage|^frames|^art:|^popup contrast|^live pop-up contrast|^   glare|^late game|^analytics herald|^analytics beaten|^story tip|^home|^  cards from home|^  keep driving|^reduce motion: running|^wheels|WRONG" ; }
run rooms   python3 dp_test.py
run people  python3 dp2_test.py big
run cards   python3 card2_test.py
run native  python3 cards_test.py
run drive   python3 rv_test.py drive
run tray    python3 rv_test.py tray
run stuck   python3 stuck_test.py
run story   python3 story_test.py
run analytics python3 analytics_test.py
python3 - <<'PY'
import json
s=json.loads(open('story_save.json').read())
def v(**kw):
    t=json.loads(json.dumps(s));t['storyCampaign'].update(kw);return json.dumps(t)
json.dump({'s1':v(chapter=3,firstStoryComplete=True,storyTwoStarted=False),'s2':v(chapter=9,firstStoryComplete=True,storyTwoStarted=True),'s3':v(chapter=18,firstStoryComplete=True,storyTwoStarted=True,complete=True)},open('story_variants.json','w'))
PY
run story2  python3 story2_test.py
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
