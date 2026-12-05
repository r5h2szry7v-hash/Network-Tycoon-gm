# Network Tycoon portfolio: development optimization roadmap

Survey date: December 2026, after PR #125. Scope: every game on networktycoongames.com — Network Tycoon (root, built from `tycoon-src/`), Great Flow Expedition (`/flow`), Tinker Factory (`/tinker`), Pawprint Pursuit (`/paws`), Starlight Tracer (`/starlight`), Critter Rescue (`/rescue`), Match (`/match`), Daily Puzzle Pack (`/daily`), Rebuild (`/rebuild`) and the home page.

This roadmap covers engineering health, not game content. Each phase can ship on its own, and the order puts the changes that cut risk on every later PR first.

## Where things stand

| Area | Finding |
| --- | --- |
| Page weight | Network Tycoon ships as one 1.27 MB `index.html`. Flow is 476 KB, Tinker 218 KB, Paws 179 KB, Starlight 137 KB (18 script tags), Rescue 111 KB, Match 73 KB, home 62 KB. |
| Assets | 500 Flow banners (webp) total 85 MB, about 175 KB each. `public/rebuild` is 8.4 MB. The git pack is 120 MB after 133 commits. |
| Caching | `firebase.json` sends JS, CSS and HTML as `no-cache`. Images get `max-age=86400` plus stale-while-revalidate. No file names carry a content hash. |
| CI duplication | `firebase-hosting-live.yml` and `firebase-hosting-preview.yml` repeat about 300 lines of inline Python that patches HTML at deploy time: tycoon nav and cloud tag, GTM, map touch panning, companions, cookie loader, PWA release stamp, precache, SEO, icon and PWA checks. |
| Previews | The preview workflow triggers only on about 25 hard-coded old branch names, so `claude/*` and other new branches get no preview channel. `story-guide-qa.yml` targets a branch that no longer exists. |
| Shared shell | `mountPortfolioShell` runs Flow, Paws, Tinker and Rebuild. Match, Rescue and Starlight still call `cloud-save.js` directly (see `docs/PORTFOLIO-GAME-SHELL.md`). |
| Tests in CI | Only the Daily puzzle unit test (`puzzles.test.mjs`), Flow level validation, the companion-art and tycoon build checks, SEO and PWA checks. |
| Tests outside CI | The Daily browser and portfolio tests (7 tests) hard-code `/usr/bin/chromium` and expect a staged server on `localhost:3100` that no script starts, so they fail on a fresh checkout. Tinker and Road Depot have large Python QA suites (`tools/*/qa`) that only run by hand. `paws-sim` (maze check, difficulty sim) is not in CI. Match, Rescue, Starlight and home have no tests. |
| Tooling | No `package.json`, lint, formatter or type checking. Precache entries come from regex matches in `scripts/build-precache.py`, so any templated asset path silently drops out of the offline cache (this happened with the Paws pups). |

## Phase 1: one build script, real previews

**Status: done.** `scripts/build_site.py` builds `dist/` (firebase.json now serves `dist/`), both workflows call it, every pull request into main gets a preview channel and a link comment, `story-guide-qa.yml` and the old branch list are gone, and `scripts/serve_dist.py` serves a build locally with Firebase's headers and 404 page. The live and preview builds were checked file for file against the old workflows' output.

1. Move the deploy-time Python from both workflows into `scripts/build_site.py` (stage to `dist/`, apply patches, build precache, run checks). Both workflows call it, so live and preview can no longer drift.
2. Run previews on `pull_request` for every branch, with one channel per PR number, and post the URL on the PR.
3. Delete `story-guide-qa.yml` and the hard-coded branch list.
4. Add `scripts/serve_dist.py` so the build output can be served locally exactly as Firebase serves it.

Done when one command builds `dist/` locally, a byte-for-byte match of what deploys, and every PR gets a preview link.

## Phase 2: move patches into source

**Status: done.** Pages are now served as they are in the repo, apart from three build steps: Network Tycoon is copied to `/tycoon/`, Google Tag Manager is added on the live channel only, and the PWA release is stamped.

- Network Tycoon's text-selection stylesheet, nav styles, cloud save, map touch panning and companion tags live in `tycoon-src/page.html`. The old nav markup replacements matched nothing in the current page and were dropped.
- The loading cookie (`scripts/cookie-loader.html`), feedback and share scripts, and the update manager live in every page. `scripts/sync-page-includes.py` copies the cookie between its start and end comments and adds missing tags; its `--check` mode runs in the build. `scripts/inject-cookie-loader.py` is gone.
- Checked against the Phase 1 build: the only differences are the cookie's comments, two comment lines, the service worker fingerprints that follow from them, and the Tag Manager `<noscript>` now sitting before the cookie on the live Tycoon page.

## Phase 3: finish the portfolio shell

**Status: done.** Match Garden, Critter Rescue and Starlight Tracer mount the shell with `bar: false` (they keep their own headers), so they get shared settings sync instead of calling cloud save directly. One shared colour mode (`public/color-mode.js`) replaces four separate dark-mode stores: with nothing saved every page follows the phone, and a choice in any game reaches every page. This fixed Great Flow and Rebuild ignoring a dark phone on "System", Match and Rescue keeping their own switches, and Network Tycoon's settings save undoing a dark-mode change. `tests/color-mode.test.mjs` covers it. Still per game: motion preferences (Match and Rescue have their own) and adding the shell bar to the three games, if wanted.

## Phase 4: a test harness in the repo and in CI

**Status: done.**

- `package.json` pins Playwright 1.63.0. `npm test` runs the unit checks (Daily puzzles, Paws mazes, Tinker levels 1–1000, Flow levels) and the browser tests. `tests/helpers/site.mjs` serves `dist/` on a free port (building it if missing) or uses `SITE_URL`.
- The Daily Pack browser tests use that helper. The side-by-side comparison with main runs only when `DAILY_BASELINE_URL` is set. The Sunday test's Paws route now follows Fetch (toy back to the basket) and the gate key, which it had fallen behind on.
- `tests/smoke.test.mjs` opens all ten pages on a dark phone: no script errors, no sideways scroll, dark background, start a game, save, reload, offline reload.
- `.github/workflows/test.yml` runs the build, the Paws and Tinker generator checks and the browser tests on every pull request (all games, no path filters: about the same time as the preview).
- Step 5: each game's rules now live in one classic script the page, the Daily Pack fixtures and the tests all load: `public/match/rules.js`, `public/rescue/rules.js`, `public/starlight/rules.js` (classic scripts rather than `engine.mjs`, because the three pages are classic scripts). Every Daily board, Rescue twist board and Starlight level was compared before and after the move and is unchanged, byte for byte. `tests/match-rules.test.mjs`, `tests/rescue-rules.test.mjs` and `tests/starlight-rules.test.mjs` check boards, scoring, unlocks, solvability, level shapes and save loading; the build runs them with its source checks. `tests/play.test.mjs` plays a winning round of each game in the browser (Rescue by reading the clues, Starlight by tracing). The build minifies the three rules files.
- Found and fixed by step 5: Match Garden shuffled its deck with `sort(() => Math.random() - .5)`, which is biased; it now uses a fair Fisher–Yates shuffle. A new player's first Critter Rescue trail on the Cozy 6×6 board used 2 dangers, which can never split the board into three clearings for the friends, so that first game always said it couldn't find a fair trail; it now starts at 3.
- Step 6: the road + Depot suite (`tools/tycoon-road-depot/qa/run_all.sh`, 26 tests, about 20 minutes) runs from any checkout: the old harness's helpers moved into the repo, paths come from a work folder, and it builds and serves `dist/` itself. It exits 1 naming any test that crashed, timed out, logged a page or console error, or whose contrast or theme audit found something (checked by planting a page error: the run failed and named the test). `.github/workflows/tycoon-qa.yml` runs it on pull requests that change Network Tycoon or its tests, every night against main, and on demand, keeping logs and screenshots as an artifact.
- Found along the way: Match Garden and Critter Rescue keep their own dark-mode switches, and Great Flow ignores a dark device when its setting is "System". Phase 3's shell migration is the place to unify these.

1. Add `package.json` at the root with Playwright pinned to the version CI uses, and scripts: `test:unit`, `test:browser`, `test:smoke`.
2. Fix the Daily browser tests: read the browser from Playwright's default (or `DAILY_CHROME`), and start the staged server in a test fixture instead of assuming port 3100.
3. Commit a portfolio smoke test: each game loads without console errors, starts a level, saves, reloads, plays offline from the service worker, and opens in dark mode on a phone viewport.
4. Run `paws-sim/check-mazes.mjs` and the Tinker `tinker_verify.js` level check on PRs that touch those games (path filters keep CI fast).
5. Add rule-level unit tests for Match, Rescue and Starlight, following the Paws pattern: pull the rules into an `engine.mjs` the page and the tests share.
6. Make `tools/tycoon-road-depot/qa/run_all.sh` runnable in CI (or a nightly job) against the preview build.

Done when a PR shows a green "Test" check covering unit, smoke and the per-game generators.

## Phase 5: lint, format, and safer asset lists

**Status: done, without a formatter.**

- `npm run lint` runs ESLint's recommended rules over every standalone script and, through `eslint-plugin-html`, the scripts inside every page, with errors enforced (the inline scripts were already clean, so no warn-only stage was needed). CI runs it first. Network Tycoon's modules share one scope, so undefined/unused names are not checked there. Six unused-name warnings remain in shared scripts and Starlight activities.
- It found one real slip: Starlight's Liquid Nebula assigned an undeclared variable on every frame, creating a page global. Fixed, along with a confusing reused name in Comet Tether.
- Offline files: rather than a hand-kept list per game (which could drift from the pages), `scripts/build-precache.py` now accounts for every file the site serves. Each is either found by the scan and cached, or named in `ON_DEMAND` with its reason (level banners, link-preview images, the companions' blink frames, and so on). A file in neither place fails the build with its path, which is exactly what a path built from pieces produces. Checked by hiding a Paws pup's path: the build stopped and named the file.
- No Prettier: the games are written in a deliberately compact style, and reformatting them would rewrite most shipped files without catching anything. `no-irregular-whitespace` and the other recommended rules cover the mistakes a formatter would surface.

## Phase 6: split the big pages

**Status: Network Tycoon, Great Flow and Tinker Factory step 1 done; Starlight not started.**

- `/tycoon/` is now served split: the modules are real files under `/tycoon/js/`, preloaded together from the end of the page, and code and CSS are minified with esbuild (pinned in `package.json`; the deploy workflows run `npm ci`). Code keeps its names, so error reports and the QA hooks stay readable; renaming would save another 18 KB. The committed single-file `index.html` is unchanged, for the QA tools and for opening as a file.
- The main stylesheet stays inline. As a separate file it competed with the code on a slow connection and delayed the first paint from about 0.9 s to 1.7 s.
- `scripts/measure-load.mjs` times a page on a throttled phone (Lighthouse's slow 4G, 4x CPU slowdown; median of 9). `scripts/serve_dist.py` now gzips text as Firebase does, so the byte counts are real.

| `/tycoon/` | Before | After |
| --- | --- | --- |
| Game's own files (compressed) | 347 KB | 333 KB |
| All bytes before ready | 509 KB | 501 KB |
| First paint, first visit | 916 ms | 872 ms |
| Ready (New Game wired), first visit | 3.04 s | 2.98 s |
| Ready, return visit (offline copy) | 673 ms | 361 ms |

**Great Flow and Tinker Factory:** each game's inline module (333 KB and 137 KB) moved unchanged into `flow/game.mjs` and `tinker/game.mjs`. The pages preload it and its imports from the head (without preloading the imports, the browser found them only after the module arrived, which made a first visit slower than before). `build_site.py` minifies both in `dist/` with names kept. The Flow validator, the Tinker QA scripts and the Daily fixtures now read the `.mjs` files with the same markers. Median of 9, same phone profile:

| | Flow before | Flow after | Tinker before | Tinker after |
| --- | --- | --- | --- | --- |
| Bytes, first visit | 420 KB | 420 KB | 83 KB | 78 KB |
| DOMContentLoaded, first visit | 2.44 s | 2.28 s | 832 ms | 808 ms |
| DOMContentLoaded, return visit | 435 ms | 315 ms | 199 ms | 163 ms |

Flow's code is mostly level data (about 220 KB raw), which minifying barely shrinks. Splitting it into `levels.mjs` would not cut a first visit, since the opening level needs it; it would only help maintainability, and the generators share globals with play code, so that is a refactor.

For Network Tycoon, a first visit stays bandwidth-bound: everything the home screen pulls in, including 70 KB of fonts and 54 KB of companion art, crosses a 200 KB/s link before the game is ready. Getting the first screen under 300 KB means loading part of `app.js` later, and its seven parts share one module scope, so that is a refactor (route view, drive, depot look, townsfolk and recap become modules that import what they use), not a build change.

- **Network Tycoon (1.27 MB):** `tycoon-src/build.py` already joins 8 modules. Emit separate JS and CSS files instead of inlining, and load rarely used parts (story chapters, road depot, companion art) on demand. Target: under 300 KB for the first screen.
- **Flow (476 KB):** pull level data and the generator into `flow/levels.mjs` and `flow/engine.mjs`, like Paws.
- **Tinker (218 KB):** same split. Its QA scripts already load the generators by parsing the HTML, and they get simpler with a module.
- **Starlight:** bundle its 18 script tags into one or two modules.

Use plain ES modules plus esbuild for minification in `build_site.py`. No framework change.

## Phase 7: caching and asset weight

**Status: steps 1, 3 and 4 done; 2 open (waiting for a week of real load-time data).**

- `scripts/hash_assets.py` (run by the build) gives every script, module and stylesheet a page loads a copy named `name.v-<hash>.ext` and points pages, imports and stylesheets at it, bottom-up, so a change renames only the files that lead to it. Originals stay for pages from older releases and paths built in code. 48 files are hashed; images and fonts keep their names (they already cache for a day and the service worker serves them from its cache).
- `firebase.json` serves the copies with `public, max-age=31536000, immutable`, and the service worker answers them from its cache without asking the network. Firebase does not document which of two matching header rules wins, so the preview workflow checks the deployed headers and fails if they are wrong (the later rule wins). That check also showed pages at folder URLs (`/tycoon/`) matched no rule and got Firebase's default one-hour cache; a first `**` rule now makes every page revalidate. If a page open across a deploy asks for a hashed file the new release no longer has, the service worker falls back to the unhashed original.
- `scripts/check_size.py` reports each page's first-load weight (page plus the code it reaches, compressed) and fails the build over the limits in `scripts/size-budgets.json`, set about 5% above today's sizes. `tests/caching.test.mjs` checks hashed loading, headers and the service worker.
- Return visits, same throttled phone, median of 9 (the local server now answers revalidations with 304, as Firebase does):

| Return visit | Tycoon before → after | Flow before → after | Tinker before → after |
| --- | --- | --- | --- |
| With the service worker (ready) | 308 → 280 ms | 294 → 251 ms | 220 → 177 ms |
| HTTP cache only (ready) | 1,043 → 372 ms | 698 → 392 ms | 680 → 313 ms |

"HTTP cache only" is a return visit before the service worker has installed, or after the browser has dropped it (iOS does this for sites not opened in a while): every code file used to cost a round trip to revalidate; now only the page does.

1. With Phase 6 output, add content hashes to JS, CSS and image file names, and serve them with `Cache-Control: public, max-age=31536000, immutable`. HTML stays `no-cache`. Repeat visits then download only the HTML.
2. Flow banners: generate AVIF plus a 2× and 1× size, served through `<picture>`. Expect a 40–60% cut. Move the source art out of git, to Git LFS or Cloud Storage, so clones stop growing by 85 MB.
3. Audit `public/rebuild` (8.4 MB) and `archive/network-tycoon-legacy` for files nothing references, and remove them. **Done:** the ten images in `public/rebuild/assets/` (8.0 MB: map backdrops and neighbourhood details) were referenced by nothing; the page draws its map from tiles on another host. They are removed, so the deployed site is 8 MB smaller (they were never in the offline cache). `archive/network-tycoon-legacy` is only its README and the old page, both kept on purpose and not deployed, so it stays. The git history still holds the images; shrinking the clone needs a history rewrite, which is not planned.
4. Add a size budget check in CI: fail if a page's first-load bytes grow past its budget.

## Phase 8: production visibility

**Status: done in code; Tag Manager and GA4 need a one-time update (`docs/analytics/README.md`).**

- `public/analytics.js` (on every page, first in the head) now sends `js_error` for uncaught errors and rejections from the site's own code: at most 5 different ones per visit, message cut to 100 characters with quoted text and addresses removed, source as file (without content hash) and line. And `web_vital` once per visit when the page is first hidden: LCP, CLS and INP from the browser's own performance entries, with Google's rating. Both respect the analytics opt-out and Global Privacy Control; the privacy page says so (effective date moved to December 5). `docs/analytics/gtm-ga4-network-tycoon.json` adds both events and the `metric_value`, `message` and `source` parameters: re-import it (Merge → Overwrite), publish, and add the custom definitions. `tests/telemetry.test.mjs` covers both.
- `tests/firestore-rules.test.mjs` runs `firestore.rules` on the emulator (`npm run test:rules`, pinned firebase-tools, Java 21): owner-only access, no listing, the exact save and settings shapes, everything else closed, and every game `cloud-save.js` syncs allowed by the rules. Loosening a read rule fails it. It runs on every PR and before the live workflow deploys the rules.
- `tests/a11y.test.mjs` runs axe-core (WCAG 2.1 A/AA) on ten pages, light and dark, and fails on any serious or critical issue not in `tests/a11y-baseline.json`. It found six, all fixed, so the baseline is empty: the home page's game cards had labels that hid their visible text, Critter Rescue had a label on a plain `div` and a Next button just under 4.5:1, and Match Garden and Tinker Factory had small grey text just under 4.5:1 (Tinker's dark eyebrow at 3.1:1). It checks each page's first screen, not dialogs or play.

- Error reporting: a small `window.onerror` and `unhandledrejection` handler in the shared shell that sends errors through `analytics.js` (`ntTrack`), rate-limited and without personal data.
- Web vitals (LCP, INP, CLS) per game through the same channel.
- Firestore rules tests with the emulator (`@firebase/rules-unit-testing`) for the 3 match blocks, run in CI before the rules deploy step.
- An accessibility check (axe-core) inside the smoke test, failing on new serious issues.

## Suggested order and size

| Phase | Effort | Why this position |
| --- | --- | --- |
| 1 Build script and previews | 1–2 days | Every later phase changes the build. Previews let you review each PR on a phone. |
| 2 Patches into source | 1–2 days | Makes the deployed pages match the repo. |
| 4 Test harness | 2–3 days | Protects phases 3, 6 and 7, which touch every game. |
| 3 Shell migration | 2–3 days | Uniform save, settings and update behaviour. |
| 5 Lint and manifests | 1 day | Cheap, and catches the offline-cache bug class. |
| 6 Split big pages | 3–5 days | Biggest load-time win for Network Tycoon. |
| 7 Caching and assets | 2–3 days | Depends on 6 for hashed files. |
| 8 Visibility | 1–2 days | Tells you whether the rest worked for real players. |

Phase 4 is listed third in the order so tests land before the larger refactors.
