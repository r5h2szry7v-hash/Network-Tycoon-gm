# Shared PWA update management

Network Tycoon portfolio pages use the root-scoped `public/service-worker.js` and the shared `public/update-manager.js`. Every HTML page under `public/` and `tycoon-src/page.html` (served at `/tycoon/`) loads the manager directly; `scripts/sync-page-includes.py` adds the tag to new pages and `scripts/build_site.py` fails the build if one is missing, so new portfolio games receive the same update handling without local game changes.

## Release flow

Each hosting build writes `dist/version.json` with the checked-out commit SHA and substitutes that SHA into the service worker. The unique worker bytes and cache name make each deployment detectable. Firebase serves HTML, JavaScript, CSS, the service worker, and the version file with revalidation or no-store policies. Images and fonts use a short cache lifetime.

On launch, foreground resume, reconnection, and every 30 minutes while the page is active, the manager checks the deployment version and asks the root registration to update. A new worker remains waiting until the player chooses **Update Now**. The manager then asks the waiting worker to activate, waits for the controller change, and reloads once. It does not reload automatically.

## State and offline behavior

Game code continues to own local saves and the existing cloud synchronization. The update manager does not clear local storage, IndexedDB, portfolio preferences, or game saves.

`scripts/build-precache.py` writes an offline manifest into the worker: every local file the pages load, grouped as **core** (game picker, offline page, privacy page, shared scripts, fonts, icons, and any file two or more games use) and one group per game, each file with a 12-character content fingerprint. Level banners and the Starlight shape-library download stay out of it and load on demand. The build fails if the manifest exceeds 8 MB; the count includes folder pages such as `/tycoon/`.

Caching happens in stages:

1. **Install** caches core, any game open in a window, and every group the previous release already held. Files whose fingerprint matches the previous release's copy are copied from its cache, so an update downloads only the files that changed.
2. **The open game.** The update manager asks the worker to cache the current game's group.
3. **The rest of the portfolio.** About 8 seconds after load, when the page is idle, the update manager asks the worker to cache every other game, so games never opened before still work offline. It skips this step when the browser reports Data Saver or a 2G connection; those players get each game offline after their first visit to it.

Each cache keeps its fingerprints and groups in `/__precache-meta.json`. A cache from a release before this manifest existed has no fingerprints, so the first update after it downloads everything once and keeps every game offline.

Requests use network-first behavior for pages and code while online and cached responses when the connection is unavailable; images and fonts are served from the cache first.

## Validation in the build

`scripts/build_site.py` checks JavaScript syntax, release-version substitution, Firebase configuration parsing, and manager injection into every generated HTML page before either workflow deploys; every pull request into main gets a temporary Hosting preview channel. Browser smoke checks should confirm the manager is included and each game route loads. Device acceptance should additionally cover an installed iPhone Home Screen app across a subsequent deployment, offline/reconnect, foreground resume, safe update acceptance during/after a round, and desktop browsers. The preview pipeline does not emulate iOS standalone mode or actual offline network transitions.
