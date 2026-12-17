# Network Tycoon 2 (preview)

Status: preview only, on branch `feat/nt2-lab`, served at `/tycoon2/`. Not linked from the home page, not in the
sitemap (`noindex`) and not cached for offline play. The live Network Tycoon at `/tycoon/` is unchanged.

## The idea

A cosy puzzle-builder instead of a business sim. One day takes about a minute:

1. **Pick** one of three pieces (lines of 2 to 4 tiles, a tower, a booster).
2. **Place** it on the town, touching your lines. A home lights up when a line runs past its **front door** (the side
   facing the player, marked with a welcome mat). A tower lights every home close by.
3. After three pieces, **Drive**: the truck runs your new lines, Mack and Pooch ride along, homes wave, and you pick up
   a wrench. Then night falls and everything glows.

Pressure stays calm: no game over, just 1 to 3 stars per town.

| Town | New idea | Days | Homes | Stars |
| --- | --- | --- | --- | --- |
| 1 Maple Hollow | the basics | 3 | 14 | 7 / 10 / 13 |
| 2 Riverbend | Zoomly, the rival, arrives after night 1 and grows 4 tiles a night; homes they reach first are theirs | 4 | 15 | 9 / 12 / 14 |
| 3 Hilltop Heights | Speed Wave from day 3: homes more than 4 poles from the Depot or a booster go slow and don't count | 4 | 16 | 8 / 11 / 14 |
| Endless | everything, a new town each time | 4 | 16 | 8 / 11 / 14 |

Extras: two townsfolk per town (Rosa, Dev, the Okafors, Mei, Hank, Lena and Theo) with a line when lit; a "whole
street" bonus of 2 wrenches; wrenches swap the cards (a hand with nowhere to go swaps free).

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
