# Twinkle Tangle (working title)

The night before the town festival, Mack and Pooch got into the decorations box and tangled every strand of
string lights. The player drags lanterns until no strands cross; then the strands pull tight, light up one
after another, and the pups dance. Cozy, colourful, no timers, no jargon.

Route `/tangle/`, game ID `twinkleTangle`, save key `twinkleTangle`, analytics slug `tangle`.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 1. Prototype | Board, drag, crossing detection, win animation, 10 Spring levels, placeholder art, home page card | Done |
| 2. Generator + validator | All 120 levels from the seeded table, paws/par, difficulty curve report | Done |
| 3. Mechanics | Fixed lanterns, two colours, obstacles, stretch limit, bow knots, each with an intro | Done |
| 4. Theme system + four seasons | Theme files, parallax, particles, season-change scenes | Done |
| 5. Mack & Pooch + incentives | Hints, reactions, festival map, outfits, stickers, daily puzzle, milestones | Done |
| 6. Polish | Accessibility, Reduce Motion, low-end phones, analytics, README | Built, in review |

## Files

| File | What it holds |
|---|---|
| `public/tangle/index.html` | The page: layout, drawing, dragging, win sequence, hints and reactions, festival map, wardrobe, sticker album, Midnight Knot, settings |
| `public/tangle/rules.js` | Rules shared by the page, generator and tests: board size, spacing, crossings, moving a lantern, paws, par estimate, best single move, hints, the Midnight Knot, treats, stickers and outfits, save format |
| `public/tangle/levels/<season>.js` | Generated levels, one file per season of 30 (never edit by hand). Spring loads with the page; a later season's file loads the first time one of its levels opens, and the next season's starts loading two levels before the end of the current one |
| `public/tangle/festival.js` | Outfit and sticker art, loaded when first needed (the map, wardrobe or album, a sticker won, or an outfit already worn) |
| `public/tangle/themes/midnight.js` | The Midnight Knot's look (same fields as a season), loaded when the daily puzzle opens |
| `public/tangle/confetti.js` | Full-screen confetti for a win (colours and shapes from the theme) |
| `public/tangle/themes/<season>.js` | One theme per season: palette (light and dark), strand, bow and lantern art, background layers, obstacles, particles, win burst and confetti, welcome card, what the pups wear. The field list is at the top of `spring.js` |
| `tools/twinkle-tangle/generate-levels.mjs` | Level generator; `--check` fails if a level file is out of step |
| `tools/twinkle-tangle/report.mjs` | Writes `design/twinkle-tangle-difficulty.html`: lanterns, crossings and par for every level |
| `tests/tangle-themes.test.mjs` | Every theme has every field, readable text colours in both modes, art that only uses its palette |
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

## Mechanics

One new idea a season, each first met on a smaller board with a card explaining it (shown once, kept in
`ideasSeen`; the ? button next to the counter shows the level's cards again) and a matching line from
Mack or Pooch. The rules live in `rules.js` (`rulesFor(level)` gathers a level's fields); the counter says
"tangles" instead of "crossings" on levels where snags or stretching also count.

| Idea | From | Rule | On the board |
|---|---|---|---|
| Hooks (`fixed`) | 21; then every 4th level from 44 | Listed lanterns never move; they start where the answer has them | Hook and nail above the lantern; a drag makes it shake and Mack says it won't budge |
| Two colours (`colors`) | 31–60 | Only strands of the same colour can cross; gold over blue is fine. The answer always has gold crossing blue | Gold cords with round bulbs, blue cords with diamond bulbs (shape as well as colour); blue lights up blue |
| Obstacles (`obstacles`) | 61–90 | `[x, y, r, kind]` fountain, tree or gazebo: a strand through one is snagged (one tangle each); no lantern within r + 21 | Theme art, a dashed red ring when snagged; a drag onto one is nudged off |
| Stretch (`stretch`) | 91–120 | A strand longer than the level's limit (115% of the answer's longest) is a tangle | Strands sag less as they near the limit; past it they turn red, dashed, and flicker |
| Bows (`knots`) | 101–120 | `[strand, strand]` pairs; tapping the bow (a move) swaps their far ends: a-b and c-d become a-d and c-b. `knotStart` is how each starts | A bow between the two strands with ribbon tails to each; Enter or Space taps it from the keyboard |

The par solvers treat a bow tap as a move, never move a hooked lantern and never place one on an obstacle.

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

Mechanics in the generator: obstacles are placed first and lanterns keep clear of them; strands avoid them.
On two-colour levels each strand joins whichever colour has fewer so far (or the other if it would cross
there), and the trim keeps the two balanced. Hooks go on well-connected lanterns and are left out of the
shuffle. Stretch levels use shorter strands (210 at most) so the limit matters, and allow three more
tangles in their range. Bows tie nearby strands with no lantern in common, oriented so tapping the bow
tangles the answer; at least one starts tied the other way. Levels 1–20 are byte for byte what Phase 2
shipped. The whole run takes about 30 seconds.

## Themes

A season is only a theme file; the board, rules and page never change for a new one. `TangleRules.SEASONS`
lists each season's level file and theme file (written out in full so the offline precache finds them).
Spring's theme comes with the page; a later season's theme loads together with its levels, the first
time one of them opens. If a theme cannot load, its levels play in Spring's look.

| Season | Look | Lanterns | Particles | Confetti | Pups wear |
|---|---|---|---|---|---|
| Spring | Blossom garden at dusk | Paper lanterns | Falling petals | Petals, stars | Daisy crowns |
| Summer | Seaside fair: sunny day (light), warm night (dark), lighthouse, sailboat, beach umbrella | Striped round lanterns | Floating fireflies | Circles, stars | Straw sun hats |
| Autumn | Harvest farm under a big moon, barn, scarecrow, orchard, pumpkins | Pumpkin lanterns | Falling leaves | Leaves | A maple leaf by the ear |
| Winter | Snowy night, cabin, snowy pines, snowman | Glass lanterns with snow caps | Falling snow | Snowflakes, stars | Bobble hats |

- **Colours.** Each theme's palette has the same names in light and dark mode (tested, with WCAG contrast
  for every kind of text). The page saves the current season's colours as `twinkleTangle.paint` (this
  device only), so the next visit paints them before any script loads, without a flash of Spring.
- **Parallax.** While a lantern is dragged, the background layers lean a few units away from it, nearer
  layers (higher `depth`) more; they ease back when it is let go. Off under reduced motion.
- **Season change.** The first level of a new season opens with a welcome card (the theme's `welcome`) while
  the scenery rises into place, far layers first, and the pups' new outfits drop on. The season's new idea
  card follows. Seen seasons are saved in `seasonsSeen`. Reduced motion: the card only.
- **Pups' outfits.** Drawn as SVG over the companion pictures in each picture's own units (Mack 480 × 599,
  Pooch 480 × 587), inside the same wrapper that breathes and dances, so they move together.
- **A new world** (forest, space, cozy home) is a new theme file with the same fields, a `SEASONS` entry
  and its levels. Theme SVG uses `style="fill:var(--tt-…)"`, not `fill="var(…)"`: presentation
  attributes do not read CSS variables (tested).

## Mack & Pooch

The pups are the shared companion art (`/images/companions/mack.svg`, `pooch.svg`). Each sits in a
`<figure class="pup">` whose `.pup-body` wrapper does the breathing squish (Mack 1.9 s, Pooch 1.35 s,
anchored at the paws) and the win dance, and holds the picture and the season's outfit (`.pup-gear`).
`public/companion-art.js` swaps to the still art under reduced motion. To use layered art later, replace
the `<img>` with the inline SVG; the wrapper keeps the motion, and the layer IDs follow
the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`. The shared "Mack & Pooch moments" switch also
hides their speech bubble here.

## Motion

Reduced when the shared Motion setting says Reduce, or when it is left on the device and the device asks
for less motion, unless "Ignore device reduced-motion setting" is on in the game's Settings (saved as
`ignoreDeviceReducedMotion`, the Match Garden and Starlight convention). Reduced: no petals, no dance or
burst, the lights come on at once and the win card appears straight away.

## Mack & Pooch: hints and reactions

- **Hint** (button next to Restart; free, never costs paws). Mack shows one step: a dotted path from a
  lantern to a ring, or a ring round a bow, and says which ("Try lantern 3…"), so screen readers hear it.
  `TangleRules.hintFor` picks a drag that clears everything if there is one; otherwise a step towards the
  level's answer (a bow tapped back, or a lantern sent to its answer spot), the one leaving the fewest
  tangles. No later hint undoes one, so following hints always finishes the level (tested on all 120 and on
  the Midnight Knot, in about 1.3 × par steps). A lantern standing on another's spot is moved aside first.
- **Reactions.** After a move the pups sometimes speak: a big clear-out, a step backwards, nearly there
  (at most one line every 3.5 s). After 30 quiet seconds Pooch suggests a hint, once a level. Tapping a pup
  gets a line from them. The speaking pup hops (not under reduced motion). The shared "Mack & Pooch
  moments" switch hides the bubble.

## Incentives

| Piece | How it works |
|---|---|
| Treats | Mack and Pooch's bones. One per paw a level adds to your best (so 3 for a first perfect solve, 1 for improving 2 → 3), 10 at every tenth level, 5 + streak (up to +5) for each night's Midnight Knot |
| Milestones | Every tenth level is a gift on the map; its first solve shows "Milestone! N levels lit", 10 treats and a sticker |
| Stickers | 18 in the album: one per milestone (12), first 3-paw level, first outfit, Midnight Knot streaks of 3, 7, 14 and 30 nights. Unwon ones show their outline and how to win them |
| Outfits | 9, bought once with treats and worn by either pup: neckwear (bandana, bow tie, bell collar, star scarf), glasses (heart, star), hats (party hat, lantern headband, golden crown). A hat replaces the season's hat. Prices 20–60 |
| Festival map | The map button (header). Each season is a patch of ground with a string of lights through its 30 lanterns, five a row; solved lanterns glow with their paws, the cord between two solved ones lights up. Chips up top: Midnight Knot, Wardrobe, Stickers, and the treats count |
| Midnight Knot | One puzzle a day (the player's own midnight), the same for everyone on that date, opens after level 5. Built fresh from the date each night (`TangleRules.dailyLevel`): a new untangled picture of short strands, then a handful of lanterns swapped round. Its size follows the week: 8 lanterns Monday and Tuesday, 9 midweek, 10 Friday and Saturday, 11 on Sunday. Checked: the answer has no crossings, the tangle is fair (60% of the lanterns up to lanterns + 3 crossings), and Mack's hints solve it. A night saved by the older knot starts fresh rather than reusing its spots (`daily.today.v`). If no seed passed, the night would fall back to a mirrored Spring answer; over two years of dates none needs it. Its own night-time look. Paid once a day; a streak counts nights in a row and lapses after a missed night. A red dot on the map button while tonight's is unsolved. It never moves the player's place in the seasons |
| In the Daily Puzzle Pack | From 2026-12-08 the knot is the pack's sixth puzzle (`/tangle/?pack=date`, the pack's Eastern date). It opens for everyone, without the level-5 lock or the map, and keeps its progress apart from the festival's. Paws become the medal (`TangleRules.packCost`: 3 Gold, 2 Silver, 1 Bronze). When the pack's date is the player's own, it is the same knot and one solve counts in both places: the festival streak and treats (once a night) and the pack medal. Otherwise each counts only where it was played |

## Polish (Phase 6)

- **Slow phones.** While a lantern is dragged, the board redraws only the strands whose ends moved, and
  rewrites the red rings, the counter and the spoken labels only when they change; the counter's pop uses
  the Web Animations API (no forced layout), and a crossing strand's red glow is a wide soft line instead of
  a blur filter. On the biggest level with the CPU slowed 6× (`tools/twinkle-tangle/drag-speed.mjs`), an
  average drag frame went from about 61 ms to 40 ms.
- **Effects setting** (Settings → Effects: Automatic, Full, Light; saved as `effects`). Light: no particles,
  background lean, pup breathing or shadows, no glow filters, 40% of the confetti (about 34 ms a frame in the
  same test). Automatic is light on a phone reporting ≤ 2 GB of memory or ≤ 2 cores, or after a drag
  averaging over 30 ms a frame (for that visit).
- **Screen readers.** The count is spoken once a move ends ("3 crossings left, 2 moves") from a separate
  live region, not on every frame of a drag; lantern labels update after the move; the result is spoken
  when the win card opens.
- **Small screens and large text.** Checked at 320, 360 and 390 px wide with 125% text: no overflow, every
  control 44 px or more (the ? button grew from 40). The map is drawn after it opens, at its real width.
- **Reduce Motion** and the game's "ignore device setting" switch are covered by a browser test: reduced
  means no running animations, no confetti, no background lean and the pups' still art; with the switch on
  the full show plays.
- Developer README: `tools/twinkle-tangle/README.md`.

## Save format (version 2)

    { "v": 2, "level": 2, "unlocked": 2, "best": { "1": { "paws": 3, "moves": 1 } }, "totalPaws": 3,
      "current": { "level": 2, "pos": [[x, y], …], "moves": 0, "knots": [1, 0] }, "introSeen": true,
      "ideasSeen": ["fixed"], "seasonsSeen": ["spring"], "ignoreDeviceReducedMotion": false, "effects": "auto",
      "treats": 3, "stickers": ["perfect"], "hints": 0,
      "outfits": { "owned": ["bandana"], "wear": { "mack": { "head": null, "face": null, "neck": "bandana" }, "pooch": { … } } },
      "daily": { "last": "2026-12-06", "streak": 1, "best": 1, "today": { "date": "2026-12-07", "pos": [[x, y], …], "moves": 2, "v": 2 } } }

Phase 3 added `ideasSeen` and `current.knots`, Phase 4 `seasonsSeen`, each with a default. Version 2
(Phase 5) adds treats, stickers, outfits, the Midnight Knot and a hint count; Phase 6 adds `effects`
(default `auto`), and the fresh nightly knot adds `daily.today.v`, the kind of knot that night was
saved from (missing means 1, the older Spring-based knot), so it is not resumed onto a different puzzle. A version 1 save is paid
what its levels would have earned: a treat per paw, plus the milestone stickers and treats it has passed
and the 3-paw sticker if it has one. Damaged fields are dropped one by one (an outfit not owned, a sticker
that does not exist, a date that is not a date).

`TangleRules.readSave` reads any older or damaged save field by field and keeps fields it does not know,
so a later version's data survives a rollback. Bump `SAVE_VERSION` and add a step there when the shape
changes.

## Analytics

`game_start` (first lantern touched), `level_start` (`level`, `par`), `level_complete` (`level`, `moves`,
`seconds`, `paws`, `par`, `kind` first/replay), `hint_used` (`level`, `kind` lantern/bow, `how`
level/daily), `daily_played` (`kind` start/complete/replay, `streak`, and on a solve `moves`, `seconds`,
`paws`, `par`), `outfit_bought` (`kind` outfit, `how` mack/pooch). See `docs/analytics/README.md`.

## Before launch

- Add `/tangle/` to `public/sitemap.xml` with a preview image (`scripts/og/`), drop the `noindex`, and add
  it to the home page's JSON-LD game list.
- Add "Twinkle Tangle" as an answer to the feedback form's "Which game?" question, then add `tangle` to
  `FORM_CHOICES` in `public/feedback/index.html` so the form pre-fills it.
