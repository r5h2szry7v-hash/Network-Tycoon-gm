# Twinkle Tangle (working title)

The night before the town festival, Mack and Pooch got into the decorations box and tangled every strand of
string lights. The player drags lanterns until no strands cross; then the strands pull tight, light up one
after another, and the pups dance. Cozy, colourful, no timers, no jargon.

Route `/tangle/`, game ID `twinkleTangle`, save key `twinkleTangle`, analytics slug `tangle`.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 1. Prototype | Board, drag, crossing detection, win animation, 10 Spring levels, placeholder art, home page card | Built, in review |
| 2. Generator + validator | All 120 levels from the seeded table, paws/par, difficulty curve report | |
| 3. Mechanics | Fixed lanterns, two colours, obstacles, stretch limit, bow knots, each with an intro | |
| 4. Theme system + four seasons | Theme files, parallax, particles, season-change scenes | |
| 5. Mack & Pooch + incentives | Hints, reactions, festival map, outfits, stickers, daily puzzle, milestones | |
| 6. Polish | Accessibility, Reduce Motion, low-end phones, analytics, README | |

## Files

| File | What it holds |
|---|---|
| `public/tangle/index.html` | The page: layout, drawing, dragging, win sequence, level picker, settings |
| `public/tangle/rules.js` | Rules shared by the page, generator and tests: board size, spacing, crossings, moving a lantern, paws, par estimate, best single move, save format |
| `public/tangle/levels.js` | Generated level table (never edit by hand) |
| `public/tangle/themes/spring.js` | The Spring theme: palette (light and dark), strand and lantern art, background layers, obstacles, particles, win burst, dog accessories |
| `tools/twinkle-tangle/generate-levels.mjs` | Level generator; `--check` fails if `levels.js` is out of step |
| `tests/tangle-rules.test.mjs` | Rules, every level solvable and in range, saves |

## Rules as built

- Board is 360 × 480 units, scaled to fit the screen. Lantern touch circles are 48 units across (44 CSS px
  or more once the board is 330 px wide; it is about 374 px on a 390 × 844 phone).
- Lanterns stay 26 units inside the edge and 44 apart (centre to centre). A drag that would overlap another
  lantern is nudged clear; one that cannot fit stays put.
- A crossing is two strands that cross (strands sharing a lantern never count), or a strand running within
  12 units of a lantern that is not one of its ends, since on screen that looks like a tangle too.
  Crossing strands turn red and each crossing gets a red ring, so colour is never the only signal.
- Strands are drawn with a slight sag (at most 9 units, only on mostly-level strands) and pull straight
  on the win; crossing logic always uses the straight line.
- A move is one drag that shifts a lantern more than 3 units, or a burst of arrow-key presses on one
  lantern. Paws: 3 at or under par, 2 within par + max(2, par/2), otherwise 1.
- Par (Phase 1 estimate): the smaller of moving misplaced lanterns home one at a time and a greedy
  "best spot on a grid" solver, plus one spare move from six lanterns up. Tune with play data.

## Level generation (Phase 1 slice)

Each level in the generator table has a seed, lantern and strand counts, a crossing range and how many
lanterns to shuffle. From the seed it places lanterns, adds the shortest strands that neither cross nor
brush past another lantern, trims strands at random while keeping every lantern on two or more and the
picture in one piece, then rotates some lanterns into each other's spots until the crossing count lands in
range (and no strand runs through a lantern). Seeds that fail move on to the next; the seed that worked
and every position are written to `levels.js`, so a level never changes once shipped.

Spring 1–10: lanterns 5, 5, 6, 6, 7, 5 (relief), 7, 8, 8, 8. Level 1 is one crossing, fixed in one move,
with a first-visit hint showing which lantern to move and where.

## Themes

A season is a theme file plus art; see the field list at the top of `themes/spring.js`. A new world
(forest, space, cozy home) is a new file registering `TangleThemes.<id>` with the same fields and a
`season` value in the level table. Phase 4 adds lazy loading (only the current season's file loads) and
parallax using each layer's `depth`. Theme SVG uses `style="fill:var(--tt-…)"`, not `fill="var(…)"`:
presentation attributes do not read CSS variables.

## Mack & Pooch

The pups are the shared companion art (`/images/companions/mack.svg`, `pooch.svg`) in `<figure class="pup">`
wrappers that do the breathing squish (Mack 1.9 s, Pooch 1.35 s, anchored at the paws) and the win dance.
`public/companion-art.js` swaps to the still art under reduced motion. To use layered art later, replace
the `<img>` inside each figure with the inline SVG; the figure keeps the motion, and the layer IDs follow
the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`. The shared "Mack & Pooch moments" switch also
hides their speech bubble here.

## Motion

Reduced when the shared Motion setting says Reduce, or when it is left on the device and the device asks
for less motion, unless "Ignore device reduced-motion setting" is on in the game's Settings (saved as
`ignoreDeviceReducedMotion`, the Match Garden and Starlight convention). Reduced: no petals, no dance or
burst, the lights come on at once and the win card appears straight away.

## Save format (version 1)

    { "v": 1, "level": 2, "unlocked": 2, "best": { "1": { "paws": 3, "moves": 1 } }, "totalPaws": 3,
      "current": { "level": 2, "pos": [[x, y], …], "moves": 0 }, "introSeen": true,
      "ignoreDeviceReducedMotion": false }

`TangleRules.readSave` reads any older or damaged save field by field and keeps fields it does not know,
so a later version's data survives a rollback. Bump `SAVE_VERSION` and add a step there when the shape
changes.

## Analytics

`game_start` (first lantern touched), `level_start` (`level`, `par`), `level_complete` (`level`, `moves`,
`seconds`, `paws`, `par`, `kind` first/replay). See `docs/analytics/README.md`.

## Before launch

- Add `/tangle/` to `public/sitemap.xml` with a preview image (`scripts/og/`), drop the `noindex`, and add
  it to the home page's JSON-LD game list.
- Add "Twinkle Tangle" as an answer to the feedback form's "Which game?" question, then add `tangle` to
  `FORM_CHOICES` in `public/feedback/index.html` so the form pre-fills it.
