# Twinkle Tangle (working title)

The night before the town festival, Mack and Pooch got into the decorations box and tangled every strand of
string lights. The player drags lanterns until no strands cross; then the strands pull tight, light up one
after another, and the pups dance. Cozy, colourful, no timers, no jargon.

Route `/tangle/`, game ID `twinkleTangle`, save key `twinkleTangle`, analytics slug `tangle`.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 1. Prototype | Board, drag, crossing detection, win animation, 10 Spring levels, placeholder art, home page card | Done |
| 2. Generator + validator | All 120 levels from the seeded table, paws/par, difficulty curve report | Built, in review |
| 3. Mechanics | Fixed lanterns, two colours, obstacles, stretch limit, bow knots, each with an intro | |
| 4. Theme system + four seasons | Theme files, parallax, particles, season-change scenes | |
| 5. Mack & Pooch + incentives | Hints, reactions, festival map, outfits, stickers, daily puzzle, milestones | |
| 6. Polish | Accessibility, Reduce Motion, low-end phones, analytics, README | |

## Files

| File | What it holds |
|---|---|
| `public/tangle/index.html` | The page: layout, drawing, dragging, win sequence, level picker, settings |
| `public/tangle/rules.js` | Rules shared by the page, generator and tests: board size, spacing, crossings, moving a lantern, paws, par estimate, best single move, save format |
| `public/tangle/levels/<season>.js` | Generated levels, one file per season of 30 (never edit by hand). Spring loads with the page; a later season's file loads the first time one of its levels opens, and the next season's starts loading two levels before the end of the current one |
| `public/tangle/confetti.js` | Full-screen confetti for a win (colours and shapes from the theme) |
| `public/tangle/themes/spring.js` | The Spring theme: palette (light and dark), strand and lantern art, background layers, obstacles, particles, win burst, dog accessories |
| `tools/twinkle-tangle/generate-levels.mjs` | Level generator; `--check` fails if a level file is out of step |
| `tools/twinkle-tangle/report.mjs` | Writes `design/twinkle-tangle-difficulty.html`: lanterns, crossings and par for every level |
| `tests/tangle-rules.test.mjs` | Rules, every level solvable and in range, files match the generator, the difficulty curve's shape, saves |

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
- Par: the smaller of (a) moving misplaced lanterns home one at a time and (b) a greedy solver that, each
  move, puts one lantern from a crossing on the grid spot (or answer spot) that clears the most crossings,
  sending a lantern home when nothing helps; then spare moves are added to (b): 1 from 6 lanterns, 2 from 10,
  3 from 13. A player rarely finds the greedy line, so the spares keep 3 paws fair on big boards. Tune with
  play data (`level_complete` carries `moves` and `par`).

## Level generation

Each level in the generator table has a seed, lantern and strand counts, a crossing range and how many
lanterns to shuffle. From the seed it places lanterns, adds the shortest strands that neither cross nor
brush past another lantern, trims strands at random while keeping every lantern on two or more and the
picture in one piece, then rotates some lanterns into each other's spots until the crossing count lands in
range. A lantern left touching a strand is nudged clear (levels 11 on; 1–10 keep their hand-tuned
layouts). Seeds that fail move on to the next; the seed that worked and every position are written to the
level files, so a level never changes once shipped. The whole run takes about 12 seconds.

The table (`specFor` in the generator) follows a sawtooth in blocks of ten:

- **Rising floor.** A block's base is 5 + 0.8 lanterns per block, so the easiest level of each block is
  never smaller than the block before; within a block a ramp climbs 0 → +3 lanterns.
- **Relief.** The 7th level of each block drops back (fewer lanterns, about a third as many crossings).
- **New ideas arrive gently.** A level that brings in a mechanic (21 fixed lanterns, 31 two colours,
  61 obstacles, 91 stretch limit, 101 bow knots) is a lantern smaller than its neighbour.
- **More strands and crossings later.** Strands per lantern rise from 1.35 to 1.75 and the crossing
  range from about half the lanterns to that plus four.
- Lanterns run 5 → 16; level 1 is one crossing, fixed in one move, with a first-visit hint, so the
  first win comes within a minute.

`tests/tangle-rules.test.mjs` rebuilds every level and checks it against the files, then checks the shape:
floor and average never fall from one block to the next, every block has a relief level, every intro is
smaller than the level before, and the last season reaches 16 lanterns. `node tools/twinkle-tangle/report.mjs`
draws the curve (`design/twinkle-tangle-difficulty.html`).

Until Phase 3 builds the mechanics, levels 21–120 play as plain untangles; Phase 3 regenerates their
layouts with the mechanic in place (levels 1–20 stay as they are).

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
