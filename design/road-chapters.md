# The storybook trail: chapters

The home screen is Mack and Pooch's town, full screen. A golden pawprint trail runs past every house in one order
(Starlight, Paws, Flow, Match, Tinker, Rescue, Tangle, then the Tycoon tower). Each chapter is one more lap of the
trail with slightly bigger goals. Clearing a stop pays 15 Treats; a whole chapter pays 100 and leaves a prize on the
map. Code: `public/road.js` (chapters, payouts), `public/town.js` (trail, badges, walk, prizes).

Chapters 1 to 3 count levels cleared in all since Treats began (`nt-treats` cleared keys), so progress made before a chapter
opens counts when it does.

**From chapter 4 a stop asks for a small feat, not a bigger number** (Dec 22 2026). Feats count from the moment the chapter
opens on the map, on any level, replays and Daily Pack games too (`recordFeat()` in `road.js`, kept in `nt-road.feats`), so
every stop is something new to do, a long-time player never opens a chapter that is already done, and no game can run out of
levels. One stop a chapter is a Daily Pack puzzle. Each chapter also has a story: an opening scene, a line from the neighbor at
every stop, something in the square that grows with each stop, and an ending scene (`public/story.js`, `story-lines.js`). The
banner over the town opens the chapter book, with every goal and its count.

## Story one: the Grand Festival

| # | Title | What happens | Stops ask for | Grows in the square | Prize on the map | Status |
|---|---|---|---|---|---|---|
| 1 | Light up the town | Every window is dark; the lights come back on | 1 of each (Flow, Tangle 2) | | Lantern strings | Live |
| 2 | Flags over the rooftops | A box of old flags | 3 to 6 of each in all | | Bunting flags | Live |
| 3 | Fireworks night | The old festival poster turns up | 6 to 12 of each in all | | Fireworks | Live |
| 4 | Snow day | First snow; Pip the penguin arrives from the harbor | Feats: no hints, all hearts, 3 pairs in a row, in par; Critter Rescue in the Daily Pack | A snowman, a piece a stop | Northern lights over the snowy town | Live |
| 5 | Garden party | The snow melts, the trees blossom and the neighbors plant the festival garden; Pooch digs up Bruno's old float drawing | Feats: no undo, 3 stars, under a minute, first try, under 2 minutes, no hint, in par with no hint; Match Garden in the Daily Pack | A flower bed, a planting a stop; each house bursts into flower when its stop is done | Flower garlands and drifting petals | Live |
| 6 | Starry parade | Everyone builds the parade float Bruno drew long ago; the town is at sunset, or under the Milky Way in dark mode | Feats: perfect skies, under a minute with all hearts, 4 pairs in a row, first try with no hints, gold paws, 3 paws and par without a hint; Paws in the Daily Pack | The float, a part a stop; each house trades its flowers for stars, bulbs and lamps when its stop is done | The float rolls round the trail with Mack and Pooch on board | Live |
| 7 | The Grand Festival | The poster's day arrives; the town builds a stage and dances. The harbor train pulls in with two empty seats | Feats: perfect skies, 3 stars with all hearts, under 45 seconds, 5 pairs in a row, first try with no hints, gold paws in under 2 minutes, par without a hint; and a whole day's Daily Pack (`pack: true`) | The bandstand, a part a stop; each neighbor helped comes out to dance in front of it, and their house wears flowers and lights together | Hot-air balloons by day, sky lanterns by night, the Town Hero medal (in the chapter book), two marshal collars in the closet, and Mack and Pooch dancing on the stage | Live |

Each chapter's look is its `scene` in `road.js` (`snow`, `spring`, `parade`, `festival`): `town.js` swaps the backdrop, dresses the houses and grows the
piece in the square; `LOOKS` in `story.js` does the same for the story pages. The snow and spring pictures are made by code from
the town's paintings (`tools/town-art/snow.py`, `snowman.mjs`, `garden.mjs`), and the parade's from
Gary's painted float (`parade.mjs`). The festival has no backdrop of its own: it uses spring by day and the parade's sky by night, with
Gary's painted bandstand, Pip, train, medal and collars (`festival.mjs`). From chapter 7 on, Pip and Bruno ride the float.

## After the festival

**Daily favors** (`public/favors.js`): once chapter 7 is paid on the map, one neighbor a day (midnight Eastern, the same for everyone) asks
for one small feat in their own game, worth 25 biscuits. Three favors a neighbor, so none repeats for 24 days; a missed day costs
nothing. `recordFeat()` counts it, `settleRoad()` pays it (`goal_reached` `favor`), and the map shows the neighbor over their house.

Ideas for later:

1. **New places.** The train from chapter 7 goes to the harbor Pip came from: a second map with its own neighbors, art and seven
   chapters. Then a snowy mountain, then a city in the stars. The finished home town stays lit and open to visit.
2. **A town that never runs out.** Between stories, one neighbor a day asks for a small favor (the feats from chapter 4 on are
   ready-made favors), paid in biscuits. The town changes with the real seasons; holidays come back each year.

Before story two:
- The story is saved only on the player's device (`nt-road` and `nt-treats` are not in cloud save). A longer story needs both added
  to `cloud-save.js` and `firestore.rules`.
- `town.js` draws one town. A second place needs its layout, art and trail moved into a data file per place.
- Critter Rescue's level expansion (its own thread, Dec 2026) matters most: it has the fewest numbered levels.
