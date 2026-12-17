# Network Tycoon 2 (preview)

Status: preview only, on branch `feat/nt2-lab`, served at `/tycoon2/`. Not linked from the home page, not in the
sitemap (`noindex`) and not cached for offline play. The live Network Tycoon at `/tycoon/` is unchanged.

## The idea

A cosy puzzle-builder instead of a business sim. One day is two pieces:

1. **Pick** one of three cards. The next three cards are shown too, so you can plan.
2. **Put it down** yourself: tap the town where it should go, drag to slide, tap it to turn, then Place. The game never
   picks the spot. It must touch your lines. A home lights up when a line runs past its **front door** (the side facing
   the player, marked with a welcome mat). A tower lights the homes in the eight tiles around it.
3. After the day's pieces, **Drive**: the truck runs your new lines, Mack and Pooch ride along, homes wave, and you pick
   up a wrench. Then night falls and everything glows.

There are never enough pieces for every home, so the choices are which streets to reach, whether to race Zoomly to the
far homes, and whether to go for whole streets and townsfolk, which pay wrenches. Wrenches swap your cards (2) or buy
one more piece today (4). Pressure stays calm: no game over, just 1 to 3 stars per town.

| Town | New idea | Days | Homes | Stars |
| --- | --- | --- | --- | --- |
| 1 Maple Hollow | the basics | 3 | 14 | 8 / 11 / 14 |
| 2 Riverbend | Zoomly, the rival, arrives after night 1 and grows 3 tiles a night; homes they reach first are theirs | 5 | 15 | 8 / 11 / 13 |
| 3 Hilltop Heights | Speed Wave from day 3: homes more than 4 poles from the Depot or a booster go slow and don't count | 5 | 16 | 8 / 10 / 12 |
| Endless | everything, a new town each time | 5 | 16 | 8 / 10 / 12 |

Star targets come from simulation (tools: a greedy bot that lights the most homes now, with and without buying extra
pieces, and a planner that also weighs wrenches and the next hand). Taking the nearest homes earns about 2 stars from
Riverbend on; 3 stars takes planning.

Teaching: a first-round guide on the shared NTCoach (shown once: the goal, front doors, pick a card, tap the town, Place;
then after the first piece: pieces per day and the next hand, hints, wrenches). Hints: the bulb button, 3 per town,
picks the card `bestMove()` likes, marks its spot in gold and says why (homes lit, whole street, townsfolk).

Extras: two townsfolk per town (Rosa, Dev, the Okafors, Mei, Hank, Lena and Theo) with a line and 2 wrenches when lit;
a "whole street" bonus of 2 wrenches; a hand with nowhere to go swaps free, and a fresh hand always has a card that fits.

## Files

- `public/tycoon2/rules.js`: pure rules (`window.NT2Rules`, or `require()` in Node). Town generator (streets first,
  homes above them, river and bridges, Zoomly's corner), placing, lighting, Zoomly's nights, Speed Waves, scoring.
- `public/tycoon2/game.js`: the canvas diorama (perspective board, side faces toward the vanishing point, day to night
  light, additive glows, particles), the pick / place / drive / night / morning loop, sound, HUD, save
  (`localStorage.networkTycoon2`) and test hooks (`window.NT2`).
- `public/tycoon2/index.html`: page, styles and markup.
- Tests: `tests/tycoon2-rules.test.mjs` (every town builds, rules hold, care beats chance) and the
  "Network Tycoon 2" test in `tests/play.test.mjs`.

Star targets came from simulation: a careful bot (most homes per piece) against a random one.

## Analytics

Uses existing events only (`game_start`, `level_start`, `level_complete` with `level` = town, `moves` = homes lit,
`kind` = `town` or `endless`). The game id is `tycoon2`. No GTM or GA4 changes needed.

## Next, if the core loop is fun

- Painted art for homes, Depot and truck (the code-drawn set follows `docs/NETWORK-TYCOON-ART-DIRECTION.md`).
- Daily Town (one seeded town for everyone), more towns with one new idea each, Garage and Depot decorations.
- A home-page building and a road stop once it graduates from preview.
