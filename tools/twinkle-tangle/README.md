# Twinkle Tangle

Mack and Pooch tangled the festival lights. Drag the lanterns until no strands cross, and the town lights up.
A cozy untangle puzzle: 120 levels in four seasons, a daily Midnight Knot, hints, outfits and stickers. No
timers, no jargon. Plain HTML, CSS and JavaScript, no libraries.

Route `/tangle/`, game ID `twinkleTangle` (cloud save and Firestore rules), save key `twinkleTangle`, analytics
slug `tangle`. The design, phase history and every rule as built are in `design/twinkle-tangle-roadmap.md`.

## Files

| File | What it is |
| --- | --- |
| `public/tangle/index.html` | The page: board, dragging, win sequence, hints and pup reactions, festival map, wardrobe, sticker album, Midnight Knot, settings |
| `public/tangle/rules.js` | Rules shared by the page, the tools and the tests: crossings, moving a lantern, paws and par, hints, the Midnight Knot, treats, stickers, outfits, the save format |
| `public/tangle/levels/<season>.js` | The 120 levels, 30 per season. Generated: never edit by hand |
| `public/tangle/themes/<season>.js`, `themes/midnight.js` | One look per season, and the daily puzzle's. The field list is at the top of `spring.js` |
| `public/tangle/festival.js` | Outfit and sticker art, loaded when first needed |
| `public/tangle/confetti.js` | The full-screen confetti |
| `tools/twinkle-tangle/generate-levels.mjs` | Builds the level files from the table in `specFor`. `--check` fails if a file is out of step |
| `tools/twinkle-tangle/report.mjs` | Draws the difficulty curve: `design/twinkle-tangle-difficulty.html` |
| `tools/twinkle-tangle/drag-speed.mjs` | Times a drag on a slowed-down CPU (for slow phones) |
| `tests/tangle-rules.test.mjs` | Every level solvable and in range, files match the generator, the difficulty curve, hints finish every level, the Midnight Knot, rewards, saves |
| `tests/tangle-themes.test.mjs` | Every theme has every field, readable text in light and dark, art drawn from its palette |
| `tests/play.test.mjs` (Twinkle Tangle tests) | Real play in Chromium at 390 × 844: winning, resume, loading seasons, hooks and bows, season welcomes, hints, map, wardrobe, Midnight Knot, Reduce Motion, Light effects, accessibility scans |

## Checks

    npm run lint
    npm run build                 # also runs the rules and theme tests
    npm run test:unit
    npm run test:browser          # or: node --test --test-name-pattern="Twinkle" tests/play.test.mjs

## Common jobs

- **Change a level or the difficulty curve.** Edit `specFor` (or `NAMES`) in `generate-levels.mjs`, run
  `node tools/twinkle-tangle/generate-levels.mjs`, then `node tools/twinkle-tangle/report.mjs` to look at the
  curve. Shipped levels must not change under players' feet: a changed level resets its in-progress layout
  (the page checks it still fits) but keeps its paws.
- **A new season or world.** Copy a theme file and fill in every field (`npm run test:unit` checks them),
  add an entry to `SEASONS` in `rules.js` with its level and theme files written out in full (the offline
  precache only finds full literal paths), and add its levels to the generator table.
- **A new outfit.** An entry in `OUTFITS` (`rules.js`: id, name, slot `head`, `face` or `neck`, price) and its
  drawing in `ART` (`festival.js`), drawn from the pup anchor points in `PUPS`. Add the id to the
  `outfit_bought` list in `docs/analytics/README.md`.
- **A new sticker.** An entry in `STICKERS` (`rules.js`), its art in `STICKER` (`festival.js`), and where it
  is given (`levelRewards`, `dailyRewards` or `buyOutfit`).
- **A change to the save.** Bump `SAVE_VERSION` in `rules.js` and add a step to `readSave`. Older saves must
  read back with nothing lost: add a case to the save tests.

## Playing well on every phone

- **Fast first load.** Spring's levels and theme come with the page (about 67 KB compressed on a first
  visit). Later seasons, the Midnight Knot's look and the outfit and sticker art load when first needed, and
  the service worker caches them for offline play. The limit is in `scripts/size-budgets.json`.
- **Slow phones.** Settings → Effects: Automatic (the default), Full or Light. Light drops the drifting
  particles, the background lean, the pups' breathing and shadows, the glow filters, and most of the
  confetti. Automatic starts light on a phone reporting 2 GB of memory or less, or two cores or fewer, and
  turns light for the visit if a drag averages slower than 30 ms a frame. While dragging, the board only
  redraws the strands, rings and labels that changed.
- **Reduce Motion.** The shared Motion setting, else the device's setting, unless "Ignore device
  reduced-motion setting" is on in the game's Settings. Reduced: nothing moves on its own, no confetti,
  the pups use their still art, and the lights simply come on.
- **Accessibility.** Every control is a real button of 44 px or more, lanterns move with the arrow keys
  (Shift for bigger steps), bows tap with Enter or Space, and crossings show as red rings as well as red.
  A screen reader hears the count after each move (not during a drag), each lantern's state, Mack's hints
  with the lantern's number, and the result. The page works at 125% text from 320 px wide.

## Analytics

`game_start`, `level_start`, `level_complete`, `hint_used`, `daily_played` and `outfit_bought`, through
`window.ntTrack` (`public/analytics.js`). Parameters, the Tag Manager import and how to read them:
`docs/analytics/README.md`.

## Before launch

- Add `/tangle/` to `public/sitemap.xml` with a preview image (`scripts/og/`), drop the `noindex`, and add it
  to the home page's JSON-LD game list.
- Add "Twinkle Tangle" as an answer to the feedback form's "Which game?" question, then add `tangle` to
  `FORM_CHOICES` in `public/feedback/index.html` so the form pre-fills it.
- Re-import `docs/analytics/gtm-ga4-network-tycoon.json` in Tag Manager and add the custom definitions listed
  in `docs/analytics/README.md`.
- Swap the placeholder art (themes, outfits, stickers) for finished art; the field lists say where each piece
  goes.
