# Tinker Factory tools

Test and measurement tooling for Tinker Factory (`public/tinker/game.mjs`). The plan these support: levels in 10-level workshops, rebuilt generators, new late-game mechanics (see `docs/TINKER-FACTORY-DIFFICULTY-ROADMAP.md`).

| File | What it is |
| --- | --- |
| `setup.sh` | Fresh-session setup: QA harness from `chore/qa-harness` linked at `/home/claude/tools`. |
| `qa/tinker_alternates.js` | The win check accepts every build that physically works: swaps switches, ramps and belts that do the same job, builds other fuse routes of the same length, checks two-bulb boards in either order, checks hints count an equivalent part as done, and checks every flip-switch level fails without its loop and every magnet level fails without its fuse. Exit 1 if a working build is rejected. Runs in `npm run test:unit`. `node tinker_alternates.js <tinker game.mjs> [first] [last]` |
| `qa/tinker_review.js` | Runs the game's own generators and win check for levels 1..N. Measures parts, walls, stars, bulbs, spare parts, taps, pattern and how alike each level is to earlier ones; prints a summary by band. `node tinker_review.js <tinker html> [last=200] [out.json]` |
| `qa/tinker_verify.js` | Builds every puzzle, places its own solution, runs `findPath` + `findSignalPaths` as `runMachine` does. Exit 1 if any level fails. `node tinker_verify.js <tinker html> [first] [last] [out.json]` |
| `qa/tinker_levels.py` | Phone run: seeds each level's solution as a saved layout, presses Run, expects it solved; checks an old version-2 save. `python3 tinker_levels.py http://localhost:8080 <tinker html> 3 12 25 47 120 199` |
| `qa/bridges_gates_test.py` | Phone checks for bridges (loops and fuse crossings), buttons and gates, their cards, the bridge in the Parts Store, optional badges, workshop and Endless names, a generation-5 save; light and dark screenshots. |
| `qa/repair_tunnels_test.py` | Phone checks for bolted-down parts and tunnels: they show, can't be edited, don't count toward limits or medals, carry the marble; their cards; a generation-4 save keeps progress; light and dark screenshots. |
| `qa/generator_test.py` | Phone checks for the rebuilt puzzles: old generation-3 saves keep progress and lose only redesigned layouts, medals follow the part count, hints point at the solution, the new-idea cards, 44 px squares on 7×7, light and dark screenshots. |
| `qa/find_seed_shifts.js` | After any generator change: walks levels 1–1000 and prints `REPEAT_SEED_SHIFTS` (levels moved to a later seed so no level shares more than half its solution with the 50 before it). Paste the line into the page. |
| `qa/tinker_puzzle.js` | Prints generated puzzles as JSON. `node tinker_puzzle.js <tinker html> 12 31` |
| `qa/workshops_test.py` | Phone checks for workshops: workshop line, Workshops screen (lists, locks, replay, Continue), one-time rewards for workshops finished before the update, the reward on finishing a workshop, the new-part card, tap sizes, light and dark screenshots. |
| `qa/groundwork_test.py` | Phone checks for saves and analytics: schema 8 → 9 upgrade keeps everything, Run counting, `level_complete` (first and replay), tap sizes down the whole page, overflow, light and dark screenshots in `/home/claude/shots`. |

Paths come from the script's own folder or its arguments, so these run from any checkout.

After a generator change: `node qa/find_seed_shifts.js <html> 1000`, paste the table, then `node qa/tinker_review.js <html> 1000 /tmp/r.json` (expect 0 repeat-rule breaks) and `node qa/tinker_verify.js <html> 1 1000`.
