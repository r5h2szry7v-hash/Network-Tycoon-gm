# QA harness

Headless test tools used for the launch-game audit, the cloud-save fix and the difficulty analysis.
Nothing here is deployed (Firebase serves `public/` only).

Setup in a fresh session: `bash qa/setup.sh` — links this folder to `/home/claude/tools`, builds the
site exactly as the deploy workflow does (`build.py` runs the workflow's own steps) and serves it on
port 8080 with Firebase-style headers and gzip (`serve.js`, logs bytes per request).
Chrome: `/usr/bin/google-chrome`; Playwright for Python.

| Script | What it checks |
| --- | --- |
| `loadaudit.py fast\|slow4g flow match paws` | Load timings, transfer size, console errors, layout overflow at 390×844 |
| `flow_play.py full\|reduced`, `match_play.py`, `paws_play.py 390 844 phone` | Play level 1 to a win, analytics events, save/resume, New-game confirmations |
| `kick_repro.py <game> 3000` | Mid-game reload regression (slow sign-in, play during boot) |
| `cloud_matrix.py [games…]` | Cloud-save safety on all 8 game pages: boot-window saves, other-device conflict mid-play, restore before play |
| `sw_bytes.py <port> <log> match [--redeploy src dst] [--save-data]` | Service-worker download bytes: first visit, after a deploy, offline first open |
| `cloud_survey.py 390 844 phone` | Sign-in component size, placement and tone in every game |
| `mockfb/` | Stand-in Firebase SDK (routed in by `common.use_mock_firebase`); `__mockAuthDelay` / `__mockDbDelay` in localStorage simulate slow sign-in |
| `analysis/flow.js [html] [out.json]` + `flow_stats.py [json]` | All 250 Flow levels from the game's own code; difficulty index on a fixed scale (launch-build maxima), relief, spikes |
| `flow_levels_play.py <url> <flow html> [--old-html old.html --stale N] <levels…>` | Open chosen Flow levels from a save, screenshot, solve by tapping, check win + `level_complete`; `--stale` resumes a run saved on an older layout |
| `analysis/flow_prism_gen.js [out.json]` | Seeded generator for the 6×6 prism chapter (201–250); scores layouts with the difficulty index and writes the data embedded as `PRISM_CHAPTER` |
| `analysis/match_sim.py`, `paws_sim.py` | Player simulations for Match boards and Paws mazes |
| `analysis/tinker.js` | Tinker generators, levels 1–70 |
| `tycoon_clock.py <url> <saves.json> [w h]` | Tycoon weekly ticks (4 per month, same month result as +1 mo), Year in Review card and plan choice, season banner, no backward review on old saves; saves from `analysis/tycoon_clock_saves.mjs` |
| `weekcheck.py <url>` | Which Tycoon labels change on each week tick and during +1 mo (reads ../saves.json and ../clocksaves.json) |
| `swipe.py <url> <saves.json>` | Mack & Pooch cards: real-touch swipe right dismisses, short drag springs back, vertical drag scrolls, hint bubble swipes away, frame timing; writes `shots/swipe-dismiss.gif` |
| `tycoon_waves.py <url> <wavesaves.json> [w h]` | Speed Waves: wave card and Tune-Up, map meters, speed pill, neighborhood panel Tune-Up, Next Moves item, heads-up for saves made before waves |
| `clock_gif.py <url> <saves.json>` | Records the weekly ticks on a phone as `shots/clock-weekly-ticks.gif` |
| `analysis/tycoon-run.mjs` | Tycoon engine with a scripted operator (too weak to quote; needs a better strategy) |
