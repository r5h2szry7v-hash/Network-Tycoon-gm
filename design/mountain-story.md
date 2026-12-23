# Story three: Kettle Peak

The harbor story ended with a light blinking back from a snowy mountain (Dec 22 2026). This is who was blinking it. A third map with the
same eight games in new houses, seven new neighbors plus Bo the yak, and chapters 15 to 21. The home town and the harbor stay finished and
open to visit.

**The story in one line:** a whole village went to bed until somebody came to visit, and only Bo stayed up to keep the kettle on. By the
end everybody is awake, the summit light burns again, and the town, the harbor and the mountain can all see each other.

**The mystery:** why did the summit light go out? Chapter 15 asks it. The snoring in chapter 17 is the first clue. Chapter 18 answers it:
Ember, the small dragon who used to light the beacon every night, caught a cold and fell asleep.

| # | Title | What happens | Grows on the mountain | Prize on the map |
|---|---|---|---|---|
| 15 | The kettle's on | The train climbs into deep snow. Bo has poured eleven winters of tea for visitors who never came. Each stop digs out a house and wakes a neighbor | The village itself, out of the snow | Smoke from every chimney, and snow that sparkles |
| 16 | The little cable car | The rope still runs, but the station fell down. Rolf only ate two of the bolts | The cable car station, a part a stop | Cable cars gliding over the rooftops, lit at night |
| 17 | Skates on | The pond is frozen and everyone carves something. Then the ice hums. Somebody underneath is snoring | Ice sculptures, one a stop | Neighbors skating on the pond |
| 18 | Who's snoring? | It's Ember, a small dragon with a big cold. Kiki has an idea, and it needs a lot of wool | A patchwork quilt over the sleeping dragon, a patch a stop | Ember awake, flying loops over the peaks |
| 19 | Downhill all the way | Friends ride up from the town and the harbor for the great sled race. First prize is an old brass key | A sled for each neighbor | Sleds racing down the slope |
| 20 | The longest night | The key opens the summit door. Nobody has been up there for eleven winters | The beacon, a piece a stop | The summit light, and the harbor's lighthouse answering it from far below |
| 21 | Three lights | One tree, decorated by three towns. One line of light, from the peak to the harbor to home | The great tree, a decoration at a time | A golden line joining all three places, a bobble hat for each pup, and the Mountain Hero medal |

**The ending is a real ending.** Mack and Pooch started with one dark town and finish with three that can see each other. That is the network
in Network Tycoon. The last page is everyone at one long table, with the kettle on.

## New in this story: two ways up
Two stories have used the same kinds of goals, so this one gives players a choice. Each stop offers two paths, and either one clears it:
- **The gentle path:** more wins, no conditions.
- **The steep path:** fewer wins, played beautifully. It pays 25 biscuits instead of 15.

Both count at once, so nobody has to choose first. Nobody gets stuck on one hard goal, and a good player finishes sooner and earns more. The
Daily Pack stop has one path. Chapter 21's Daily Pack stop asks for a whole day's pack, as chapters 7 and 14 do.

Chapter 15's goals, to set the level. They climb from here:

| Game | Gentle path | Steep path |
|---|---|---|
| Starlight Tracer | Solve 4 puzzles | Solve 2 with no hint and no undo |
| Pawprint Pursuit | Finish 3 mazes | Earn 3 stars in 1 maze with all 3 hearts |
| Great Flow | Clear 5 levels | Clear 2 in under a minute with all 3 hearts |
| Match Garden | Clear 3 rounds | Match 5 pairs in a row in 1 round |
| Tinker Factory | Solve 3 puzzles | Solve 1 on the first try, no hints |
| Critter Rescue | Win 3 trails | Win 1 gold paw in under 2 minutes |
| Twinkle Tangle | Solve it in the Daily Pack | (one path) |
| Network Tycoon 2 | Clear 4 levels | Clear 2 in par without a hint |

## The neighbors
| Game | Neighbor | House |
|---|---|---|
| Starlight Tracer | Suki the snow leopard, who sleeps all day and calls it research | The summit observatory |
| Pawprint Pursuit | Nib the ermine, all white, impossible to find in snow | The snow burrow |
| Great Flow | Marta the marmot, keeper of the hot water | The bath house |
| Match Garden | Kiki the red panda, who knits mittens and has lost one of every pair | The mitten shop |
| Tinker Factory | Rolf the mountain goat, who mends the cable car and eats the spare bolts | The winch house |
| Critter Rescue | Bo the yak, who keeps the hut for lost travelers | The tea hut |
| Twinkle Tangle | Lumi the alpaca, whose own wool is the problem | The wool loft |
| Network Tycoon 2 | Magnus the moose, the mayor, who fits through one door in the village | The town hall |

And **Ember**, a small dragon with a big cold.

## After the story
Daily favors can come from all three places. That is 24 neighbors with three favors each, so 72 days before one repeats. The train
button becomes a small picture map with three stops.

## How it is built
- A third entry in `PLACES` (`town.js`), on the same two layouts, so walking, badges and taps need no new code. Its living pieces go in their
  own file, `mountain.js`, loaded only there, as `harbor.js` is.
- **Two paths need new code:** a second `feat` on a stop, a second count in `nt-road.feats`, both shown in the story book and the win
  tally, and the larger payout. The account save must merge both counts. Test it before the art goes in.
- Falling snow, chimney smoke, sparkle, skating, dragon fire, the beam and the golden line are code.
- The bobble hats use the head slot made for the captain's hats.
- Watch two limits: the offline list is nearly full (8 MB), and story text loads on every game page. Move the lines for finished
  chapters into a file that loads on demand first.

## Order of work
1. Two paths and the story text split (no art needed).
2. Batch 23, 36 pictures: the view, the houses, the neighbors, the cable car. Then chapters 15 and 16.
3. Batch 24, about 20 pictures: the pond, the ice sculptures, Ember and the quilt. Then chapters 17 and 18.
4. Batch 25, about 28 pictures: the sleds, the beacon, the tree, the bobble hats, the medal. Then chapters 19, 20 and 21.

## State
- Dec 23 2026: the two paths, chapters 15 and 16, batch 23's art (`tools/town-art/mountain.py`) and the train's picture map (home town, harbor,
  mountain) are built. A steep path's count is kept as `<stop>-s` in `nt-road.feats`; clearing a stop that way sends `goal_reached` with `how: steep`.
- Chapters 17 and 18 and batch 24's art (`tools/town-art/mountain-ember.py`) followed the same night. While Ember sleeps on the pond nobody skates.
- Chapters 19, 20 and 21, the end of the story, and batch 25's art (`tools/town-art/mountain-finale.py`) came the same night: sleds parked at the doors and
  then racing, the beacon on the summit and the lighthouse answering it, the great tree, and the golden line (`public/golden-line.js`), which each of the
  three maps draws its own stretch of. The harbor's far mountain has a steady light once chapter 20 is done. The bobble hats are `tall` hats in the closet.
- Later, if wanted: daily favors from the harbor's and the mountain's neighbors too, not only the home town's.
