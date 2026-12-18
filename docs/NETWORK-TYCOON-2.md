# Network Tycoon 2 (preview)

Status: served at `/tycoon2/` (PR #292). Not linked from the home page and not in the sitemap (`noindex`); its page
and pictures are cached when visited, not up front. The live Network Tycoon at `/tycoon/` is unchanged.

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

## Towns

| Town | New idea |
| --- | --- |
| 1 Maple Hollow | front doors, the basics |
| 2 Riverbend | water and trees in the way; bridges |
| 3 Tower Hill | towers light the 8 tiles around them |
| 4 Lantern Ridge | signal reach 4: a home lights only if its door is within 4 poles of the Depot or a booster |
| 5 Zoomly's Turf | Zoomly's purple lines block tiles and their homes are already taken (some with reach too) |

8 levels each (40 in all), growing from 5 x 5 to 7 x 9. A level opens once the one before it has a star.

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
- `public/tycoon2/levels.js`: the 40 levels, generated. Each has its map, deck, reach, par and the solver's answer.
- `tools/tycoon2/gen-levels.mjs`: builds `levels.js`. Towns are laid out street-first; a deck is dealt from the
  town's pool, solved for par, then trimmed to what the answer uses plus a spare or two. From level 3 of each town on,
  a level is kept only if playing the obvious move every time (most homes now) needs more than par or gets stuck.
  Slow towns can be made in parts on two cores (`NT2_PART`, `NT2_FROM`, `NT2_LIMIT`), then `merge`.
- `public/tycoon2/game.js`, `index.html`: the page (flat three-quarter canvas diorama, cards, guide, hints, finale).
- Tests: `tests/tycoon2-rules.test.mjs` (every level solvable in par, doors reachable, greedy misses par, undo,
  reach, Zoomly), two "Network Tycoon 2" tests in `tests/play.test.mjs` (a level played in par; Turn finds a fit and
  homes light as their pulse arrives), and `/tycoon2/` in the smoke, accessibility, colour-mode and caching suites.

## Analytics

Existing events only: `game_start`, `level_start` and `level_complete` (`level` = 1 to 40, `moves` = pieces used,
`kind` = `par` or `over`, `how` = `hint` or `solo`). Game id `tycoon2`. No GTM or GA4 changes needed.

## Next

- A home-page entry once it graduates from preview.
- Daily Town (one seeded level for everyone), more towns.
