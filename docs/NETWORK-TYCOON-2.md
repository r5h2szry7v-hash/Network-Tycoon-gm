# Network Tycoon 2 (preview)

Status: the site's Network Tycoon since Dec 17 2026, at `/tycoon2/`. It is the home town's tower (where every journey
line meets; the last stop of each journey chapter: clear 1, 4 and 8 levels), in the games list, the sitemap and the
offline cache (its painted pictures are cached on first play). Key art `images/key-art/tycoon2.webp` and share image
`og/tycoon2.jpg` are rendered from the game's painted town. The original Network Tycoon is off the site but kept in the
repo: see the `/tycoon/` row in `CLAUDE.md`.

## The idea

A placement puzzle about lighting up a little town. Each level is one small town with a Depot and a fixed deck of
pieces (lines of 2 to 4 tiles, towers, boosters).

1. **Three cards in hand.** Play one and the next card in the deck fills its slot. The **Next** chip at the end of the
   hand shows that card and how many are left; tap it to see the whole deck in order.
2. **Put it down yourself.** Tap the town where it should go, drag to slide, tap it (or Turn) to turn, then Place.
   The piece floats over the town and glides between tiles; its footprint glows teal where it fits and coral (with a
   cross on each taken tile) where it doesn't. Turn skips the ways that won't fit where it sits, and a drag that ends
   where it doesn't fit turns it to the way that fits and lights the most homes. Pieces go on
   open ground (grass, streets, bridges) and must touch the Depot or your lines. A home lights up when a line runs past
   its **front door** (the side facing the player, marked with a welcome mat). A tower lights the eight tiles around it.
3. **Light every home** to clear the level. **Par** is the fewest pieces it can be done in (found by the solver), and
   matching it earns three stars; one over par earns two; any finish earns one.
4. **Undo and Restart are free.** Cards always come in the same order, so every level has a best answer.
5. **Lighting up**: sparks snap where a piece plugs in, then a pulse of signal runs from the Depot along the cables
   to each new home, which lights (flash, light beam, +1) as its pulse arrives. Two or more homes in one move get a
   rising chime and "Double!", "Triple!" or "Amazing!".
6. **Power on**: when the last home connects, dusk falls and light runs out from the Depot home by home.

No days, no truck drive, no wrenches: the earlier day-by-day version is in the branch history (commits before
"NT2 puzzle levels").

7. **Wishes** (from level 1-3, but not on a level that brings in something new): one bonus goal per level, shown on a chip over the sky. It never blocks clearing a level.

   | Wish | What it asks |
   | --- | --- |
   | `bone` | run a line over the buried biscuit |
   | `flowers` | light the town without building on the flower tiles |
   | `big` | light 3 or more homes with one piece |
   | `first` | light the starred home within the first few pieces |

   Every wish is granted by at least one in-par answer (the stored one, so hints lead to both), and where the level allows
   it by only a small share of them. A first grant pays 5 biscuits.
8. **Town of the Day** (opens after level 1-4, under Towns): one extra town a day, the same for everyone, from a checked pool
   of 26 weeks. Easiest on Monday and a clear step harder each day to Sunday (`arrange` in `gen-daily.mjs` ranks the pool by how often a
   relaxed player lights the whole town: about 97% on Mondays, 26% on Sundays). Earlier days of the same week stay open. Five in a week pay 15 biscuits.
   Missing a day takes nothing away. Since Phase 4 its towns use the same buildings as the levels: each day of the week brings
   one of six looks (a fireworks stand, a water wheel, towers, a park to loop, Zoomly, a workshop), and the stored town is only kept
   if par can't be reached without lighting its building.
9. **Postcards.** Lighting a level in par keeps a postcard of the town as the player built it (`save.cards[id]`: `m` the moves,
   `w` a gold seal when the wish was granted too). Nothing is stored as an image: the moves are played again off screen and drawn at
   dusk (`drawCard`), so a card costs a few bytes. A level that is tuned later keeps its earlier versions in
   `was` (`gen-levels.mjs`), so cards won on them still draw. The album is under Towns, with Save picture on each big card.
10. **Town pictures.** The first time all eight levels of a town are lit, its big picture plays over the win card (`townPicture`): one home for
   each level, lit one by one up the road to the town's landmark, then fireworks and the neighbors. Shown once (`save.pics`), then
   kept in the album to watch again. A tap skips ahead; with Reduce motion it is a still.

## Towns

| Town | New idea | Letters |
| --- | --- | --- |
| 1 Maple Hollow | front doors and the basics; from 1-5 the **fireworks stand**: light it and its whole row lights, over water too | `F` |
| 2 Riverbend | bridges, and the **water wheel**: light it and the raised bridges drop | `M`, `V` |
| 3 Tower Hill | towers light the 8 tiles around them (with a stand or a wheel in some) | |
| 4 Lantern Ridge | **loops**: run a line all the way around a park and everything inside lights and blooms (a demo plays first) | `P` |
| 5 Zoomly's Turf | Zoomly's purple lines block tiles; rockets fly over them | `Z`, `R`, `h` |
| 6 Cogwheel Corner | the **workshop**: light it and it deals a bonus piece into a fourth slot; then mixes of two ideas | `K` |

8 levels each (48 in all). A level opens once the one before it has a star. Lighting all 8 levels of a town pays 30 biscuits once.
On the Towns screen each town is a painted banner that starts at dusk and brightens as its levels are lit.

**Landmarks** need their front door reached like a home (or a tower, a loop or a stand's rockets) and do their one thing right away. The
piece in hand shows it before Place, and tapping one says what it does. Never more than two of these ideas meet in a level.

**The climb.** Each town opens gently with its new idea, climbs, has a breather at levels 4 and 7, and is hardest at 8. "Ease" is the
share of relaxed players (`casual()` in `fast.mjs`: anything that lights something, no undo) who light the whole town: about 70 to 90%
at openers and 20 to 40% at the last level (it was 0% at 2-6 and 100% at 5-6 before). `gen-levels.mjs table` prints it, and a test guards it.

**The rebuild of Dec 23 2026** kept level ids, so stars, wishes and opened towns carry over (levels 1-1 to 1-4 did not change). Returning
players are told once (`tips.rebuilt`). Signal reach and boosters are gone from the levels and, since Phase 4, from the daily towns; `rules.js` still knows them.

## Look

Everything on the board is painted (art batches 8 and 9, briefs in `design/art/toon-repaint-batch8-nt2.md` and
`toon-repaint-batch9-nt2-board.md`; pictures in `public/images/tycoon2/`): homes and shops with lights off and on,
the Depot and Zoomly's, poles (lit and unlit), towers, boosters, trees, a backdrop per town, ground tiles (grass,
streets, water, bridges), the board edge, the cards and the glow effects. Streets are built from two tiles (straight,
turned for up-and-down roads, and a crossroads with kerbs added on closed sides). Each picture has a code-drawn
stand-in until it loads. Cloud shadows and pollen (fireflies at night) drift over the town.

Speed: a still town redraws at half rate; a device that can't keep up (about 35 frames a second for two seconds) drops
to a lower resolution without cloud shadows and pollen. Reduce Motion stills the glide, the twist and the drifting.

## Teaching and help

- First-level guide on the shared NTCoach (shown once): the goal, front doors, pick this card, tap here, Place; then
  after the first piece: par, the Next chip, Undo and hints.
- Hints: the bulb, 3 per level. While the player follows the stored answer it gives its next move; otherwise the
  solver looks for one from where they are, or says to undo when no answer is left.

## Files

- `public/tycoon2/rules.js`: pure rules (`window.NT2Rules`, or `require()` in Node): placing, lighting, reach,
  undo, stars, the beam-search solver and the greedy player.
- `public/tycoon2/levels.js`: the 48 levels, generated. Each has its map, deck, par, the solver's answer, `gift` (the workshop's piece)
  and `say` (the line shown when it brings in something new).
- `public/tycoon2/daily.js`: the Town of the Day pool, generated; fetched only when needed.
- `tools/tycoon2/fast.mjs`: a bit-board solver for the tools, about 50 times wider than the page's; it agrees with the page's rules on every level (tested).
  `wishes.mjs` picks the wishes with it (`gen-levels.mjs wishes`, `gen-daily.mjs wishes` re-pick them and keep the towns),
  `gen-daily.mjs` builds the pool (`gen-daily.mjs 0 7`, `7 13` and so on side by side, then `gen-daily.mjs merge`), `town-maker.mjs` lays out towns for both.
- `tools/tycoon2/gen-levels.mjs`: builds `levels.js` from its plan: a hand-drawn or seeded town per level, a par range, the ideas that must
  matter and the ease to aim for. Decks are dealt until the solver agrees the idea is needed and the obvious move every time misses par.
  Run one town at a time (`gen-levels.mjs 3`, side by side on several cores; `3 5` remakes one level), then `merge`.
- `public/tycoon2/game.js`, `index.html`: the page (flat three-quarter canvas diorama, cards, guide, hints, finale).
- Tests: `tests/tycoon2-rules.test.mjs` (every level solvable in par, doors reachable, greedy misses par, undo,
  reach, Zoomly), two "Network Tycoon 2" tests in `tests/play.test.mjs` (a level played in par; Turn finds a fit and
  homes light as their pulse arrives), and `/tycoon2/` in the smoke, accessibility, colour-mode and caching suites.

## Analytics

Existing events only: `game_start`, `level_start` and `level_complete` (`level` = 1 to 48, `moves` = pieces used,
`kind` = `par` or `over`, `how` = `hint` or `solo`, `mode` = `town` or `daily`, `goal` = `wish-<kind>` when the wish was granted). Daily towns
report `level` 1000 + days since Dec 21 2026. Game id `tycoon2`. No GTM or GA4 changes needed.

## Roadmap: landmarks and loops (agreed with Gary, Dec 23 2026)

The heart of the game becomes two ideas you can read off the board, with no story or dialogue in the game itself. Every idea
must be clear within seconds, change where you would put a piece, and make something happen on the board. One new idea per
town, never more than two in a level. Each phase ends with a preview for Gary, and the next starts only if he likes it.

- **Landmarks:** light one and it does its one thing right away. **Loops:** close a line around a block and everything inside
  lights up, homes no line can reach included, and the park inside blooms.
- **Phase 1, is it fun? (done)** Ten test towns. Gary, Dec 23 2026: the stands made sense right away and were fun; the loop needed a demo,
  and the demo works. The test towns were folded into the levels and `/tycoon2/?lab` is gone.
- **Phase 2, rebuild the towns (built Dec 23 2026, Gary: "Let's move to phase 3")** as a steady climb with breathers, 48 levels in six towns.
  Why: a relaxed player finished 2-6 and 2-8 almost never but 5-1, 5-2, 5-4 and 5-6 nearly every time.
- **Phase 3, make it beautiful (built Dec 23 2026):** Gary's 15 paintings (art batch 26), chimney smoke, a critter
  at each lit home, fireflies at dusk and a street party for the last home.
- **Phase 4, finishing touches (built Dec 23 2026):** a picture for each fully lit town, postcards for perfect levels, the Town of the Day
  rebuilt with the new buildings. Wishes stay: they earn a postcard's gold seal. Twin homes were not needed.
- **Left out on purpose:** neighbor dialogue or plot, two colors of line, a wandering cat, critters to walk home, Zoomly taking
  turns, closet keepsakes.

### How landmarks and loops work

- Rules: `chain()` and `enclosed()` in `rules.js`. A stand lights every home and landmark in its row. A loop is your line tiles (the Depot
  counts) joined side to side all the way round; a gap or a corner touch leaves it open; loops only count in a town with a park. One can
  set off the other. A wheel sets `s.bridge`, so the next piece can cross. A workshop fills `s.hand[3]`; playing it draws no card.
- **Loop demo** (`loopDemo()` in `game.js`): before the first park town a little town plays itself: a line goes round two homes no line can
  reach, the last gap is pointed out while nothing lights, then it closes. About 14 seconds; skip any time, watch again from the end, How
  to play or the Towns screen. Shown once (`tips.loopdemo`). Its town is not the answer to any other.
- **Street party** (`startParty()`, `drawParty()`): flags, bulbs on the lines, and the lit homes' critters (`CRITTERS`, Critter Rescue's
  pictures) dancing with Mack and Pooch. Balloons and fireworks too on a town's level 8. About 3 seconds; a tap skips it.
- **Painted art (batch 26, Dec 23 2026):** `stall-*` (fireworks stand), `watermill-*` with a separate `watermill-wheel` that turns,
  `inventor-*` (workshop), `garden-*` (park), `bridge-up`/`bridge-down`, `bg-cogwheel-meadow` and `party-*`. Give a repainted picture a
  new file name: browsers keep the old one for a day.