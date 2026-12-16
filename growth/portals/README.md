# Portal builds

Great Flow Expedition, Match Garden and Pawprint Pursuit, packaged for web game portals. CrazyGames first (Basic
Launch), itch.io second. Upload checklists: `SUBMIT-crazygames.md`, `SUBMIT-itch.md`.

## Make everything

```
npm ci
node growth/scripts/portals/build.mjs           # dist-portals/<game>/<target>/ and dist-portals/<game>/<game>-<target>.zip
node growth/scripts/portals/check.mjs           # plays each CrazyGames build in an iframe, phone and desktop
node growth/scripts/portals/check.mjs --target itch
node growth/scripts/portals/covers.mjs          # growth/portals/<game>/covers/
node growth/scripts/portals/trailer.mjs         # growth/portals/<game>/trailer-landscape.mp4, trailer-portrait.mp4
```
`dist-portals/` is not committed: rebuild it after any game change, then upload the new zip on the portal.
Trailers need ffmpeg.

## What a portal build is

The live game page and only the files it loads, copied from `public/` (`build.mjs`):

- **Relative paths everywhere**, so the zip runs from any folder. The zip's `index.html` opens `<game>/index.html`.
- **Nothing from the site:**
  - no service worker, install prompt, Tag Manager or GA4;
  - no cloud save or sign-in, no share or feedback links;
  - no "All games" or home button, and no storybook map arrival or road celebration.

  Every link that would leave the game is blocked. The games see `window.NTPortal` and switch those parts off
  (`portfolio-shell.js`, `analytics.js`, `cloud-save.js`, `game-entry.js`, `juice.js`). The site itself doesn't
  change.
- **Saves under their own prefix** (`ntcg:` on CrazyGames, `ntitch:` on itch.io), so they never mix with another
  game on the same portal. Players keep their progress between visits on that portal.
- **Fits portal frames:**
  - Flow and Match fit desktop frames as small as 821x462 (Flow shrinks its board, Match zooms out).
  - Text selection and the long-press menu are off, as CrazyGames asks.
- **Fast first load:** JS and CSS are minified. Each zip is about 2 to 2.6 MB, far under CrazyGames' 20 MB limit for
  its mobile homepage.

`check.mjs` serves the builds on one origin and frames them from another, like a portal's CDN. It fails on:

- any request to another site, a missing file or a script error;
- a visible link out of the game;
- a save outside the prefix;
- a demo run that doesn't reach the win screen.

It saves phone (390x844) and desktop (907x510 frame) screenshots to `dist-portals/screens/`.

## Listing art and copy

`growth/portals/<game>/`:

- `crazygames.md`: name, hook, description, controls, tags.
- `itch.md`: page text, tags and settings.
- `covers/`: every cover size.
- `screenshots/`: itch.io screenshots.
- `trailer-*.mp4`: preview videos.

The covers use the game's painted key art (Match, Paws), or a solved board filmed from the game at 3x in its painted
garden (Flow). Only the title is written on them. The trailers are real play from each build's demo mode, filmed with
the clip factory's recorder (`growth/scripts/clips/record.mjs`). They open on the cover, show two levels won, and have
no sound or text laid on top (CrazyGames' video rules).

## CrazyGames Full Launch (only if invited)

`node growth/scripts/portals/build.mjs --full` makes `dist-portals/<game>/crazygames-full/` with CrazyGames' HTML5 SDK
(`growth/scripts/portals/crazygames-full.js`). Don't upload it for Basic Launch.
