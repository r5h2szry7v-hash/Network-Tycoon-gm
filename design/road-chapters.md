# The storybook trail: chapters

The home screen is Mack and Pooch's town, full screen. A golden pawprint trail runs past every house in one order
(Starlight, Paws, Flow, Match, Tinker, Rescue, Tangle, then the Tycoon tower). Each chapter is one more lap of the
trail with slightly bigger goals. Clearing a stop pays 15 Treats; a whole chapter pays 100 and leaves a prize on the
map. Code: `public/road.js` (chapters, payouts), `public/town.js` (trail, badges, walk, prizes).

Needs count levels cleared in all since Treats began (`nt-treats` cleared keys), so progress made before a chapter
opens counts when it does. Tycoon counts Story chapters finished (`goal_reached` chapter_N, recorded by `treats.js`).

| # | Title | Stops ask for (in all) | Prize on the map | Status |
|---|---|---|---|---|
| 1 | Light up the town | 1 of each (Flow, Tangle 2); start a Tycoon town | Lantern strings between the roofs | Live |
| 2 | Flags over the rooftops | 3-6 of each; 1 Tycoon Story chapter | Bunting flags on the strings | Live |
| 3 | Fireworks night | 6-12 of each; 2 Tycoon Story chapters | Fireworks over the town | Live |
| 4 | Garden party | 10-20 of each; 3 Tycoon chapters; a Daily Pack day | Flower garlands and petals drifting | Planned |
| 5 | Starry parade | 15-30 of each; a Sky Atlas region | A parade float that rolls along the trail | Planned |
| 6 | Snow day | 20-40 of each; a Midnight Knot | Snow on the roofs, warm windows | Planned |
| 7 | The Grand Festival | 30-60 of each; finish a Tycoon Story | Whole town connected, finale outfit, Town Hero badge | Planned |

Ideas for later chapters: a "special stop" each chapter that asks for a skill moment (3 stars in Starlight, a
no-heart-lost Paws maze) instead of a count; painted prize art to replace the code-drawn lanterns and flags.
