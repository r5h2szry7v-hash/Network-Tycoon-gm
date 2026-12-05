# Road + Depot build tools

Test tooling for Network Tycoon (the source is in `tycoon-src/`). See `docs/NETWORK-TYCOON-ROAD-DEPOT.md` for the design, the architecture and the roadmap.

| File | What it is |
| --- | --- |
| `qa/run_all.sh` | Full phone-size regression: builds and serves `dist/` if needed, makes the test saves from `tycoon-src/modules`, runs every test and exits 1 naming any that crashed, timed out or reported a problem. Options are listed at the top of the script. CI runs it in `.github/workflows/tycoon-qa.yml`. |
| `qa/common.py`, `qa/mockfb/` | The phone-size browser and console watcher every test uses, and Firebase stand-ins (from the old `chore/qa-harness` branch). |
| `qa/requirements.txt` | Python packages: `pip install -r tools/tycoon-road-depot/qa/requirements.txt`. |
| `qa/*.py`, `qa/*.mjs` | Individual tests and save generators. |
| `qa/analytics_test.py` | Drives the road and Depot and checks the events in `dataLayer`. |
| `qa/a11y_test.py` | Tap sizes, unnamed controls, the road list for screen readers, card and sheet focus. |
| `qa/theme_shots.py` | `dark`, `reduce` or `light` screenshots with a contrast (or running-animation) audit. |
| `qa/oldsave_test.py` | Plays older pages from git history to make real saves, then loads them in this build. |
| `qa/desks_test.py` | Opens every Depot desk, presses its buttons, runs every neighborhood action and the new-company flow. |
| `qa/pacing_test.py` | New game, first build, times the first-session beats at the default speed. |
| `qa/late_game_test.py` | Speed Wave and rival analytics by driving, "rival beaten", the Story tips for the first wave and billboards. |
| `qa/late_game_op.mjs`, `qa/late_game_summary.mjs` | Scripted player for late-game tuning (answers or ignores waves and billboards: `WAVES=ignore`, `RIVAL=ignore`, `PLANFORCE=growth`). Run from a folder with `src/` (engine modules): `node late_game_op.mjs out.json 20 120 balanced competent`, then `node late_game_summary.mjs out.json`. |
| `qa/home_test.py` | Home page: new and returning player, Keep driving, How to play, Settings and Hall of Fame, contrast in light and dark, tap sizes, Reduce Motion. |
| `qa/wheel_test.py` | New town setup: every name and logo picker reaches every choice (mouse wheel down and up, tap, arrow keys, End) at phone and desktop size. |

Workflow: edit `tycoon-src/`, run `python3 tycoon-src/build.py` and `python3 scripts/build_site.py`, run `bash tools/tycoon-road-depot/qa/run_all.sh`, commit the sources with `index.html`.

| `qa/drive25d_test.py` | 2.5D road: all six vehicles, seasons, day and night, dog reactions (shots `d25-*`). |
| `qa/film_test.py` | Strip of road frames while driving, to spot stretching. `film_test.py big film 16 1200` |
| `qa/pace_test.py` | Week cadence while driving at 1x. |
| `qa/stretch_test.py` | Checks the road canvas buffer keeps up with its on-screen size. |
| `qa/depot_shots.py`, `qa/map_shot.py`, `qa/lot_shots.py` | Depot yard, town map, neighborhood portraits. |
| `qa/mood_shot.py` | Town mood card in dark or light mode, with a text contrast audit of the open pop-up. |
| `qa/popup_sweep.py` | Opens every pop-up card type in `dark` or `light` mode, including moments that only happen in play (Town Hall invitations, recruiter and upgrade offers, new hires, found items, neighborhood and arcade mini-games, territory bids), and taps the first choice to check the result screen too. Scrolls each card and checks text by style and by pixels; in dark mode also flags bright panels left behind. `--only name,name`, `--shots`, `--owners`. Part of `run_all.sh` (dark). |
| `qa/live_popup_sweep.py` | Plays the game (drives, opens the tray, letters, Depot rooms, sheets, the Home menu, the recap) and checks every overlay that appears, by style and by pixels. `--only big,pressure,…`, `--months N`, `--shots` (annotated). Part of `run_all.sh` (dark). |
| `qa/pixel_contrast.py` | Shared pixel contrast check: hides the text for one screenshot and compares each line's color with the real pixels behind it (catches backgrounds from layers, images and overlays). Skips text that is covered, visually hidden or still animating. |
| `qa/css_dark_audit.py` | Lists CSS classes that paint a light background with no dark-mode override. |
