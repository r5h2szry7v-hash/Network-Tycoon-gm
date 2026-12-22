# Story two: the harbor

Gary picked the harbor on Dec 22 2026. The train from the Grand Festival takes Mack, Pooch and Pip to Pip's home, a small
harbor town by the sea. It is a second map with the same eight games in new houses, eight new neighbors and seven chapters. The home town
stays finished, lit and open to visit, daily favors included; a train button goes back and forth.

**The story in one line:** fog has sat on the harbor for so long that the boats have stopped coming, and the old lighthouse is
dark. By the end the light is back, the boats are home and somebody far up a snowy mountain has seen it.

| # | Title | What happens | Grows in the harbor | Prize on the map |
|---|---|---|---|---|
| 8 | Fog on the water | The train arrives and nobody can see a thing. Each stop lifts the fog from one house and turns its lights on | The town itself, out of the fog | Clear skies, and gulls over the bay |
| 9 | The boats come home | Lanterns on the pier; one little boat after another finds its way in | Boats in the bay | Boats bobbing at anchor, lit at night |
| 10 | The old lighthouse | Behind the last of the fog there is a lighthouse with a broken lamp | The lighthouse, a piece a stop | The beam sweeping over the town |
| 11 | Market day | With boats come goods: fish, fruit, ribbons and a very loud bell | Market stalls | Striped awnings and flags over the pier |
| 12 | The glowing tide | One warm night the whole sea lights up blue, and something very large says hello | A coral garden under the pier | A glowing sea at night, and a whale that surfaces now and then |
| 13 | The Golden Biscuit | Marlow has kept the ribs of a sailing ship in the shed for thirty years | The ship, a part a stop | The ship under sail across the bay |
| 14 | The Lantern Regatta | Every boat, every lantern, one lap of the bay. From the mountain, somebody blinks a light back | The finish-line arch | The regatta, a captain's hat for each pup, and the Harbor Hero medal |

## The neighbors
| Game | Neighbor | House |
|---|---|---|
| Starlight Tracer | Nell the seal, who draws sea charts by the stars | The chart tower |
| Pawprint Pursuit | Gus the gull, who has never once stolen a chip | The upside-down boat |
| Great Flow | Percy the pelican, keeper of the pumps | The pump house |
| Match Garden | Sandy the crab, who sorts seashells | The shell shop |
| Tinker Factory | Dot the puffin, who mends boats | The boat shed |
| Critter Rescue | Tilda the turtle, who is never in a hurry | The turtle nursery |
| Twinkle Tangle | Coral the octopus, eight arms and still tangled | The net loft |
| Network Tycoon 2 | Marlow the walrus, the harbor master | The harbor office |

## How it is built
- Stops stay feats (`recordFeat()`), a lap a chapter, one Daily Pack stop each. Feats start gentler than chapter 7 and climb again.
- The harbor uses the home town's two layouts (`LAYOUTS` in `town.js`): same ground lines, same trail, same house positions. Only the
  pictures and the names change, so the art fits without new code for walking, badges or taps.
- Fog, waves, glints on the water, the lighthouse beam, the glowing tide, gulls and lantern light are code.
- Art comes in three batches: 20 (the town, chapters 8 and 9), 21 (the lighthouse and the market), 22 (the reef, the ship and the finale).

## Before it opens
1. Story progress, biscuits and the closet saved to the player's account (done, `public/story-save.js`).
2. `town.js` reads its place (pictures, houses, names) from data, so a second town is a second entry.
