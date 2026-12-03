# Tinker Factory tools

Test and measurement tooling for Tinker Factory (`public/tinker/index.html`). The plan these support: levels in 10-level workshops, rebuilt generators, new late-game mechanics (see `docs/TINKER-FACTORY-DIFFICULTY-ROADMAP.md`).

| File | What it is |
| --- | --- |
| `setup.sh` | Fresh-session setup: QA harness from `chore/qa-harness` linked at `/home/claude/tools`. |
| `qa/tinker_review.js` | Runs the game's own generators and win check for levels 1..N. Measures parts, walls, stars, bulbs, spare parts, taps, pattern and how alike each level is to earlier ones; prints a summary by band. `node tinker_review.js <tinker html> [last=200] [out.json]` |
| `qa/tinker_verify.js` | Builds every puzzle, places its own solution, runs `findPath` + `findSignalPaths` as `runMachine` does. Exit 1 if any level fails. `node tinker_verify.js <tinker html> [first] [last] [out.json]` |
| `qa/tinker_levels.py` | Phone run: seeds each level's solution as a saved layout, presses Run, expects it solved; checks an old version-2 save. `python3 tinker_levels.py http://localhost:8080 <tinker html> 3 12 25 47 120 199` |
| `qa/workshops_test.py` | Phone checks for workshops: workshop line, Workshops screen (lists, locks, replay, Continue), one-time rewards for workshops finished before the update, the reward on finishing a workshop, the new-part card, tap sizes, light and dark screenshots. |
| `qa/groundwork_test.py` | Phone checks for saves and analytics: schema 8 → 9 upgrade keeps everything, Run counting, `level_complete` (first and replay), tap sizes down the whole page, overflow, light and dark screenshots in `/home/claude/shots`. |

Paths come from the script's own folder or its arguments, so these run from any checkout.
