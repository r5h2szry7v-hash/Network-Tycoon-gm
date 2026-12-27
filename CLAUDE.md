# Network Tycoon Games: project guide for Claude

This repo is **Network Tycoon Games** (networktycoongames.com), a free portfolio of browser games for kids and families. Repo: `r5h2szry7v-hash/Network-Tycoon-gm` (default branch `main`). It is a static site on Firebase Hosting, installable as a PWA. There is no framework: each game is hand-written HTML/CSS/JS under `public/`. Mack and Pooch, two cartoon dogs, are the shared companion characters.

## The games (route → source)
| Route | Game | Source |
|---|---|---|
| `/tycoon2/` | **Network Tycoon 2**, the namesake game since Dec 17 2026 (town-lighting placement puzzle, 48 levels in 6 towns, each with its own idea: fireworks stands, water wheels, towers, loops, Zoomly, workshops; wishes, a Town of the Day, postcards of perfect levels in an album, and a big picture for each fully lit town; in dark mode it is played at dusk under `bg-*-dusk.webp`; the home town's tower; design in `docs/NETWORK-TYCOON-2.md`) | `public/tycoon2/` (`game.js`, `rules.js`, `levels.js` from `tools/tycoon2/gen-levels.mjs`, `daily.js` from `gen-daily.mjs`) |
| *(retired)* `/tycoon/` | **Network Tycoon** (original): off the site since Dec 17 2026 but kept for later development. Still built and tested (`tycoon-src/` builds into the root `index.html`; `road-depot` QA still runs); `firebase.json` leaves its files out of the upload (`ignore`) and redirects `/tycoon/` to `/tycoon2/`. To bring it back, remove both. | `tycoon-src/` (`page.html` + `modules/*.js`) |
| `/flow/` | Great Flow Expedition (pipe puzzle, 500 levels, timer + 3 hearts). Since Dec 25 2026, after level 250, the last digit says what a level is for: 2 and 7 turning wheels (`d.w`), 4 and 9 numbered pots (`d.o`), 0 and 5 a breather (`tools/flow/gen-ideas.mjs`, difficulty with `--measure`). Since Dec 26 2026 the level list is the expedition map (`map.mjs`, `map.css`): ten dry lands that every cleared level waters, one flower each, also shown as a strip on the win card | `public/flow/game.mjs`, `map.mjs`, `index.html` |
| `/paws/` | Pawprint Pursuit (puppy maze chase; Puppy mode removes hearts). Since Dec 25 2026 each chapter's finale, and maze 4 from the Kitchen on, is for two pups (`engine.mjs` `DUO`, `chooseDuoMove`, `shutPens`): Swap changes who runs, a pup on a paw pad holds a fence open, a waiting pup draws one cat. Difficulty: `node tools/paws-sim/difficulty-sim.mjs` | `public/paws/` |
| `/match/` | Match Garden (memory matching). Since Dec 25 2026 every pair plants a flower in a garden that stays (`garden.mjs` draws it from `art/grown/`; `state.garden` in the save), numbered levels have no clock, careful ones have petals, and twists take turns (`rules.js` `levelPlan`; difficulty with `node tools/match/measure-garden.mjs`). Only the Daily board is timed | `public/match/` |
| `/rescue/` | Critter Rescue (logic puzzle; since Dec 22 2026, 12 numbered trails in each of 8 worlds on a trail map, plus free trails of any size). `levels.js` holds the trail table, the save (`critterRescue.trails`) and the words of the four worlds added that day; `rules.js` deals and proves every board, with the special clues (snow, crystals, twins, twinkling); `map.js`/`map.css` the map. Check the trails with `node tools/rescue/measure-trails.mjs`. | `public/rescue/` |
| `/starlight/` | **Starlight Tracer**, rebuilt Dec 19 2026 as one-line star puzzles (draw every line once, in one path; 6 chapters of 15, 90 puzzles, with bright lines, comets and wormholes, then endless Wild Sky from puzzle 91; `rules.js` solver, `sky.js` seeded sky maker (shared by the builder and Wild Sky), `levels.js` from `tools/starlight/build-levels.mjs` (12 of them painted pictures between the skies, `pictures.mjs` `SHAPES`; `--chart` redraws `design/starlight/difficulty-chart.svg`), `game.js` canvas board). Wild Sky nights: 3 Wild Sky solves in a day pay 15 biscuits once (`goal_reached` `wild-night`), nights on days in a row make a run. Since Dec 21 2026 it is also the Daily Pack's seventh puzzle (`/starlight/?pack=`, one sky a day from `sky.js` `daily()`, own save). The old tracing game is archived in `archive/starlight-tracer-classic/` (not served). Smoothness is tested in `tests/starlight-smooth.test.mjs`. | `public/starlight/` |
| `/tangle/` | Twinkle Tangle (120 levels, seasons, Midnight Knot). Since Dec 26 2026 the festival map (`map.js`, `map.css`) is each season's painting, dark until solved levels light their lanterns, with a painted attraction for every tenth level; the win card shows a piece of it | `public/tangle/` |
| `/tinker2/` | **Tinker Factory**, rebuilt Dec 2026 (side-view chain-reaction machine: drop parts, press Go, roll a biscuit to Pooch; 48 levels in 6 workshops; from workshop 3 on, every level that isn't teaching a part has 40 or more ways to fill its spots; **Build your own**, `/tinker2/?build`, makes a wall that is shared by link, `?m=`, once its maker has solved it; design in `docs/TINKER-FACTORY-2.md`) | `public/tinker2/` (`game.js`, `build.mjs`, `rules.js`, `levels.js` from `tools/tinker2/build-levels.mjs`) |
| *(retired)* `/tinker/` | Tinker Factory (original grid puzzle): off the site since Dec 18 2026 but kept in the repo, built and tested; `firebase.json` leaves `tinker/**` out of the upload and redirects `/tinker/` to `/tinker2/` (locally a line in its `index.html` does the same; `?classic` opens it). The Daily Pack's "tinker" puzzle is played in the new game (`/tinker2/?pack=`, a machine picked by `rules.js` `daily()`). Old players get a one-time 50-biscuit thank-you (`tinkerThanks()` in `treats.js`). Level workbench for new levels: `/tinker2/editor.html` (unlinked). | `public/tinker/game.mjs` |
| `/daily/` | Daily Puzzle Pack (daily versions of several games). Since Dec 25 2026 any one puzzle keeps the streak and all of them is a "full pack" bonus (`progress.mjs` `packStreak`, `fullPack`); the page shows the player's own scores (`scores.mjs` `records`), no rivals, and a monthly stamp page (`stamps.mjs`: 20 stamped days give one missed holiday piece, noted in the pack save's `gifts`). Home's Today card opens one suggested puzzle (`today.mjs` `suggest`), plus the Town of the Day (`/tycoon2/?today`) and Wild Sky (`/starlight/?wild`) once unlocked | `public/daily/`, `tools/daily-puzzle-pack/` |
| `/feedback/` | Player feedback form | `public/feedback/` |

Shared files in `public/`: `portfolio-shell.js`, `companion-layer.*`, `tycoon-companions.js` (Mack and Pooch lines for Tycoon), `cloud-save.js` (signed-in saves; the home road, biscuits and closet merge as one save, `homeStory`, through `story-save.js`; a new save ID also goes in both lists of `firestore.rules`), `analytics.js` (`window.ntTrack`), `color-mode.js`, `service-worker.js`, `game-music.js` (a short WebAudio song for each game that had none, started by the shell after the first tap; its switch is `nt-music`), `treats.js` (the shared wallet, shown to players as **biscuits**, the one currency since Dec 2026; games spend with `window.NTBiscuits.spend(n, what)`) `road.js`/`town.js`/`story.js` (the home story: chapters, map and story pages; chapters 8 to 14 are in Pip's harbor, a second town with `place: "harbor"`, drawn by `harbor.js` and reached by `train.js`; `/?visit=town` goes back to the home town; plan in `design/harbor-story.md`; chapters 15 on are on Kettle Peak, `place: "mountain"`, drawn by `mountain.js`, words in `story-three.js`, with a gentle and a `steep` way to clear a stop; a chapter finishes at `CHAPTER_STOPS`, 6, of its 8 stops since Dec 25 2026 and the last two stay open as a bonus; the story ends with chapter 21, and `golden-line.js` then joins all three maps; plan in `design/mountain-story.md`) and `closet.js`/`closet-ui.js` (Mack and Pooch's closet, where Treats are spent, neck pieces and, from chapter 14, hats; live since Dec 2026, switch `CLOSET_LIVE` in `treats.js`). `welcome-back.js` (home, since Dec 27 2026: after three or more days away, a card with what the player built in their last game, read from the games' saves, and one Play button; once per return, `nt-home-last`). All games share one top bar (`portfolio-shell.js`, options in `docs/PORTFOLIO-GAME-SHELL.md`) and one win and try-again card (`juice.css` `.nt-wc`); `tests/one-product.test.mjs` checks both, and that Match and Rescue fit 393x659. The refinement campaign's plan and log are in `design/refinement-campaign.md`. Design and roadmap notes are in `docs/` and `design/`; the engagement and look-and-feel plan is `design/portfolio-engagement-roadmap.md`.

## Android app (Capacitor 8, branch `capacitor-android` first)
- One app, **Network Tycoon Games** (`com.networktycoongames.app`), bundling the games in `app/games.json` so they play offline. README.md, "Build the Android app", has Gary's Mac steps.
- `npm run build:app` (`tools/app/build-app.mjs`) copies from `public/` into `www/` (gitignored) and puts `app/web/` scripts first in every page; they act only when `Capacitor.isNativePlatform()`. Never change `public/` for app-only behavior.
- `npm run test:app`: `www/` on a 390×844 phone with the internet blocked, app mode forced by `window.NTAppTest`.
- Gary builds on macOS Monterey 12 (Intel), Node 22: nothing that needs newer macOS, Node 24+ or Homebrew. No keystores or `local.properties` in git.

## Build and test
- `npm ci` once. Node 22+ and Python 3 are required. Chromium and Playwright are pre-installed in cloud sessions.
- `npm run build`: `scripts/build_site.py` runs source checks (including the solvability check for all 500 Great Flow levels), copies `public/` to `dist/`, and stages and minifies Tycoon. It **fails if the root `index.html` is out of date with `tycoon-src/`**: after any Tycoon edit, run `python3 tycoon-src/build.py` and commit the regenerated `index.html`. When `index.html` conflicts in a merge, regenerate it; never hand-merge it.
- `npm run test:unit`: rules and level tests (about 180).
- `npm run test:browser`: Playwright against `dist/` (smoke, a11y, caching, telemetry, color mode, and `tests/play.test.mjs`, which plays each game the way a player does). It takes several minutes, so run it in the background. `tests/helpers/site.mjs` serves `dist/`. Tests set `sessionStorage["nt-intro-seen"]="1"` to skip the site intro.
- `npm run lint`: eslint. It reports 0 warnings and 0 errors (cleared in Dec 2026); keep it that way: remove unused names rather than disabling the rule.
- CI on PRs: `test`, Firebase `preview` (a preview URL is posted as a comment), and, for Tycoon changes, **`road-depot`** (`.github/workflows/tycoon-qa.yml`), the full Tycoon regression suite, split across six side-by-side jobs (`road-depot (1/6)` to `(6/6)`, `QA_SHARD` in `run_all.sh`). It takes **about 10 to 12 minutes**; wait for all six before merging.
- If a preview deploy fails with **"channel quota reached"** (HTTP 429), the build is fine: Firebase allows 50 preview channels per site. A PR's channel is deleted when the PR closes (`firebase-hosting-preview-cleanup.yml`), so this should be rare; check that workflow's recent runs first. Otherwise ask Gary to delete old `pr*` channels (Firebase console → Hosting → Preview channels), then re-run the job.

## How Gary works
- **Before starting:** check open PRs (`gh api "repos/r5h2szry7v-hash/Network-Tycoon-gm/pulls?state=open"`), especially before analytics or Daily Pack work, so two sessions don't build the same thing.
- **Making changes:** work on a branch, open a PR and give Gary its preview link. **Merge only when he says "merge"**, then squash-merge.
- **Visual changes:** test headless first and show phone-size (390×844) screenshots.
- **Writing to Gary:** keep summaries short and the wording plain.
- **Console work (Tag Manager, GA4, Firebase console, anything behind Gary's logins):**
  - A cloud Claude Code session can't reach Gary's browser.
  - Gary does this kind of work in a **claude.ai chat with Claude in Chrome**. He can't install the local Claude Code app on his 2016 MacBook Pro.
  - Never stop at "I can't". Finish the repo side, then give him a ready-to-paste prompt for that chat. The prompt must name:
    - the container or property and IDs;
    - the exact clicks and values;
    - what not to touch (for example, never use GTM's top-level Overwrite);
    - the version name to publish;
    - how to verify the change.
  - Also give the manual steps, in case he'd rather do it himself.

## Analytics
Site: GA4 `G-7KFBVB9P6D` via Tag Manager `GTM-TS2V39LR`. Full details: `docs/analytics/README.md`.
- **Sending:** send events with `window.ntTrack(event, params)`. Add each new event to `EVENTS`, and each new param to `PARAMS`, in `public/analytics.js`: unknown names are silently dropped.
- **Every new event also needs:**
  - the trigger regex, the `DLV - nt_*` variables and the tag's `eventSettingsTable` updated in `docs/analytics/gtm-ga4-network-tycoon.json`;
  - a row in the README event table;
  - a test in `tests/telemetry.test.mjs`. That file checks that every allowed event is in the GTM trigger and the README.
- **Params:** prefer reusing `kind`, `how`, `level`, `streak`, `moves` and `seconds` over adding new ones. A new param also needs a GA4 custom definition.
- **Tell Gary** which GTM re-import and which GA4 custom definitions a change needs.
  - GTM import path: Admin → Import Container → Default Workspace → **Merge → Overwrite conflicting**. Never use top-level Overwrite: it wipes the workspace, including the Google tag.
  - In Chrome, the container only shows after also ticking "Inherited access" in the account filter.
- **Daily Puzzle Pack:** it reports through one event, `daily_pack`, with `kind` = `open`, `start`, `solve`, `miss` or `complete` (#179). Don't add separate `pack_*` events: #180 was closed as a duplicate. Games played from the pack also send their normal `game_start`/`level_complete`; use `daily_pack` to tell pack play apart.
- **Testing on the live site** is acceptable, because the audience is small.

## Conventions
- **Code style:** dense, minified-style JS on one line, with explanatory comments above each new function. Match it.
- **Before claiming a UI change works,** check it in a real browser with Playwright at a phone size (390×844) and a desktop size (1280×800), and look at the screenshots. Phone layouts are tight: overlays easily cover tiles, buttons or the goal.
- **Respect reduced motion** (`html[data-portfolio-motion=reduce]`), the dark-mode classes, and `aria-live`/`role=status` for new messages.
- **Copy is for all ages** (the audience widened in Dec 2026): short, warm and encouraging, and it tells players the next action. No "kid" voice.
- **Art at the highest level the code can reach; no light vector work** (Gary, Dec 2026). Hero art is painted or rendered with depth (layered raster at 2x/3x, lighting, texture, canvas or WebGL effects), not flat icons or simple SVG shapes. Details: `design/portfolio-engagement-roadmap.md`.
- **Pull requests:**
  - One focused PR per area, squash-merged when Gary says "merge".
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
