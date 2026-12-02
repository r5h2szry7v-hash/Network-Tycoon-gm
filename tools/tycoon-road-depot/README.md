# Road + Depot build tools

Source and tests for the Network Tycoon road + Depot version. See `docs/NETWORK-TYCOON-ROAD-DEPOT.md` for the design, the architecture and the roadmap.

| File | What it is |
| --- | --- |
| `route-view.js` | The road, the Depot, action cards, the tray and the Story guide. Appended to the game's `app.js`. |
| `build.py` | Rebuilds `index.html` from the legacy base (`archive/network-tycoon-legacy/index.html`, main at commit `c7f1105`): app.js patches, page slimming, CSS pruning, re-embedding. |
| `css_prune.py` | Drops CSS rules whose class or id names no longer appear anywhere. |
| `extract.py` | Writes the embedded modules of an `index.html` to `src/`. |
| `setup.sh` | Fresh-session setup: QA harness from `chore/qa-harness`, working folder `/home/claude/work`, engine modules, test saves. |
| `qa/run_all.sh` | Full phone-size regression (Playwright + Chrome via the QA harness). |
| `qa/*.py`, `qa/*.mjs` | Individual tests and save generators. |
| `qa/analytics_test.py` | Drives the road and Depot and checks the events in `dataLayer`. |
| `qa/a11y_test.py` | Tap sizes, unnamed controls, the road list for screen readers, card and sheet focus. |
| `qa/theme_shots.py` | `dark`, `reduce` or `light` screenshots with a contrast (or running-animation) audit. |
| `qa/oldsave_test.py` | Plays older pages from git history to make real saves, then loads them in this build. |
| `qa/pacing_test.py` | New game, first build, times the first-session beats at the default speed. |

Workflow: edit in `/home/claude/work`, rebuild, run `run_all.sh`, then copy the changed files back here and commit with `index.html`.
