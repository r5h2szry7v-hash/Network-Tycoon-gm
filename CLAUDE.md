# Network Tycoon Games: project guide for Claude

This repo is **Network Tycoon Games** (networktycoongames.com), a free portfolio of browser games for kids and families. Repo: `r5h2szry7v-hash/Network-Tycoon-gm` (default branch `main`). It is a static site on Firebase Hosting, installable as a PWA. There is no framework: each game is hand-written HTML/CSS/JS under `public/`. Mack and Pooch, two cartoon dogs, are the shared companion characters.

## The games (route → source)
| Route | Game | Source |
|---|---|---|
| `/tycoon/` | **Network Tycoon**, the namesake game (road trip + Depot business sim; Story Chapters, Casual, Balanced and other modes) | `tycoon-src/` (`page.html` + `modules/*.js`), built into the root `index.html` |
| `/flow/` | Great Flow Expedition (pipe puzzle, 500 levels, timer + 3 hearts) | `public/flow/game.mjs`, `index.html` |
| `/paws/` | Pawprint Pursuit (puppy maze chase; Puppy mode removes hearts) | `public/paws/` |
| `/match/` | Match Garden (memory matching, countdown) | `public/match/` |
| `/rescue/` | Critter Rescue (logic puzzle) | `public/rescue/` |
| `/starlight/` | Starlight Tracer | `public/starlight/` |
| `/tangle/` | Twinkle Tangle (120 levels, seasons, Midnight Knot) | `public/tangle/` |
| `/tinker/` | Tinker Factory (chain-reaction puzzle) | `public/tinker/game.mjs` |
| `/daily/` | Daily Puzzle Pack (daily versions of several games) | `public/daily/`, `tools/daily-puzzle-pack/` |
| `/rebuild/` | Network Tycoon "Explore the City" | `public/rebuild/` |
| `/feedback/` | Player feedback form | `public/feedback/` |

Shared files in `public/`: `portfolio-shell.js`, `companion-layer.*`, `tycoon-companions.js` (Mack and Pooch lines for Tycoon), `cloud-save.js`, `analytics.js` (`window.ntTrack`), `color-mode.js`, `service-worker.js`. Design and roadmap notes are in `docs/`.

## Build and test
- `npm ci` once. Node 22+ and Python 3 are required. Chromium and Playwright are pre-installed in cloud sessions.
- `npm run build`: `scripts/build_site.py` runs source checks (including the solvability check for all 500 Great Flow levels), copies `public/` to `dist/`, and stages and minifies Tycoon. It **fails if the root `index.html` is out of date with `tycoon-src/`**: after any Tycoon edit, run `python3 tycoon-src/build.py` and commit the regenerated `index.html`. When `index.html` conflicts in a merge, regenerate it; never hand-merge it.
- `npm run test:unit`: rules and level tests (about 180).
- `npm run test:browser`: Playwright against `dist/` (smoke, a11y, caching, telemetry, color mode, and `tests/play.test.mjs`, which plays each game the way a player does). It takes several minutes, so run it in the background. `tests/helpers/site.mjs` serves `dist/`. Tests set `sessionStorage["nt-intro-seen"]="1"` to skip the site intro.
- `npm run lint`: eslint. Two `no-unused-vars` warnings in `public/flow` predate this work.
- CI on PRs: `test`, Firebase `preview` (a preview URL is posted as a comment), and, for Tycoon changes, **`road-depot`** (`.github/workflows/tycoon-qa.yml`), the full Tycoon regression suite. It takes **about 20 minutes**; wait for it before merging.

## Conventions
- **Code style:** dense, minified-style JS on one line, with explanatory comments above each new function. Match it.
- **Before claiming a UI change works,** check it in a real browser with Playwright at a phone size (390×844) and a desktop size (1280×800), and look at the screenshots. Phone layouts are tight: overlays easily cover tiles, buttons or the goal.
- **Respect reduced motion** (`html[data-portfolio-motion=reduce]`), the dark-mode classes, and `aria-live`/`role=status` for new messages.
- **Copy is for kids:** short and encouraging, and it tells them the next action.
- **Pull requests:**
  - One focused PR per area, squash-merged.
  - The PR body has three parts: what was wrong, what changed, and how it was tested.
  - Add a regression test to `tests/play.test.mjs` when possible. Two PRs that both append to that file conflict; resolve by keeping both tests.

## Recent history (Dec 2026): player feedback round
A tester reported three problems. All fixed and merged:
- **#166, Great Flow:**
  - A failed Flow! now floods water as far as it reaches (`waterReach()`/`waterStop()`), marks the tile where it stops, and explains why (open pipe, leak, closed gate, or wrong color). The clock pauses during the check.
  - Level 1 is untimed (`levelIsUntimed()`) and shows "Tap pipes to turn them. Then press Flow!" until the first turn.
- **#167, Network Tycoon:**
  - In Story mode, `openModal()` had added the "is here to help… paused decision" coach to every dialog, including Build and funding. It now does so only when `game.pendingDecision` is set.
  - `tycoon-companions.js` had read the `chapter-N` cue as tour step N, so Pooch repeated lines from the retired Quick tour. Chapter cues now get general lines.
- **#170, Paws and Tycoon:**
  - Paws shows a first-move hint on phones only, where the goal line is hidden (`@media (max-width:620px),(max-height:740px)`).
  - The unreachable Tycoon welcome tour is removed.
  - The depot tip now matches the default network, Wide Wireless.

Audit notes from that round:
- Tinker already explains a failed run.
- Rescue's timer is a stopwatch, not a limit.
- Match Garden gives 120 seconds on level 1, which is fine.
- Paws cats start chasing about 2 seconds into a level.

Open ideas, not started:
- Reply to the tester once the changes are deployed.
- Consider having timers start on the first move for Flow levels after level 1.
- The `level_complete` event reports 0 seconds for Flow level 1, because no countdown runs there.
