# New look repaint, batch 5: Critter Rescue (34 pictures)

Critter Rescue still draws every critter, danger, gate and marker with emoji, so it looks different on every phone and
nothing like the painted town. This batch replaces all of them. Code keeps the board, numbers, buttons and juice; these
pictures drop in by name.

**If you want to do it in two sittings**, do **Part A** first (22 pictures): that alone removes every emoji from the
board and the win card. Part B (12 pictures) adds the world backdrops, painted covered tiles and the last few buttons.

## How to work
- **Paste the style block** (below, the same as batches 1 to 4) at the start of every prompt.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-rescue/`, named exactly as listed. I crop, scale and wire
  them in; no code change is needed on your side.
- **Transparent background** for everything except the four backdrops and the four covered tiles.
- **Keep the set consistent:** after the first critter you like, attach it as a reference for the other eleven
  ("same style, same lighting, same outline").

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

---

## Part A: the board (22 pictures)

### A1. The twelve critters (1024 x 1024 each)
They show on the board when found, walk the trail home, fill the Journal and star on the win card. Shared prompt
ending for all twelve: *A baby animal, full body, sitting and facing the viewer three-quarters, big shiny eyes, a happy
little smile, chubby rounded proportions, centred with a small margin. One animal only.*

Moonlight Meadow (night, fireflies):
- `critter-fox.webp`: *a baby red fox with a fluffy white-tipped tail curled around its paws.*
- `critter-bunny.webp`: *a baby grey-white bunny with long soft ears, one ear flopped.*
- `critter-owl.webp`: *a baby brown owl, round and fluffy, big golden eyes, tiny wings tucked.*

Coral Cove (sea):
- `critter-turtle.webp`: *a baby green sea turtle with a glossy patterned shell, flippers out.*
- `critter-fish.webp`: *a small round orange-and-white striped reef fish, fins fanned, side-on but eyes to the viewer.*
- `critter-octopus.webp`: *a baby purple octopus with curly tentacles, little suction cups showing.*

Autumn Hollow (woods):
- `critter-hedgehog.webp`: *a baby hedgehog with soft brown spines and a pale cream face, holding a tiny acorn.*
- `critter-squirrel.webp`: *a baby red squirrel with a huge fluffy tail curled up behind it.*
- `critter-raccoon.webp`: *a baby raccoon with a black eye mask and a ringed, fluffy tail.*

Cloudtop Grove (sky):
- `critter-bluebird.webp`: *a baby bluebird, round as a ball, orange chest, wings slightly open.*
- `critter-glider.webp`: *a baby flying squirrel with grey fur and stretchy gliding flaps, arms spread wide.*
- `critter-butterfly.webp`: *a cheerful butterfly with a soft round body and big pink-and-yellow wings, seen from the front.*

### A2. The four dangers (768 x 768 each)
Shown when a danger is hit and on the "Oops" card, so they must read at 40 px. *An object only, centred, no animals.*
- `hazard-cactus.webp`: *a small clump of three round spiky green cactus pads with a pink flower.*
- `hazard-coral.webp`: *a clump of spiky red-orange fire coral on a patch of sand.*
- `hazard-burrow.webp`: *a dark hidden burrow hole in the ground, ringed by dirt and fallen autumn leaves.*
- `hazard-storm.webp`: *a small grumpy dark-grey storm cloud with a yellow lightning bolt below it.*

### A3. The four homes, the trail's finish (1024 x 1024 each)
- `exit-lantern-gate.webp`: *a small wooden garden gate under an arch strung with glowing paper lanterns, at night.*
- `exit-lagoon.webp`: *a big open pink seashell resting in a calm turquoise pool, like a cosy bed.*
- `exit-den.webp`: *a cosy woodland den: a round door in a mossy tree stump, warm light in its little window.*
- `exit-nest.webp`: *a round twig nest with a soft lining, sitting on top of a puffy white cloud.*

### A4. Two markers (512 x 512 each)
- `camp.webp` (the trail's start): *a tiny orange camping tent with a small glowing campfire beside it.*
- `danger-flag.webp` (what the player plants on a suspected danger): *a small red triangle flag on a wooden stake, pushed into a little mound of dirt.*

---

## Part B: worlds and buttons (12 pictures)

### B1. World backdrops (1024 x 1536, portrait, opaque)
The board sits in the middle, so keep the centre calm and put the detail at the top and bottom edges.
- `world-moon.webp`: *a soft moonlit meadow at night, rolling hills, fireflies, a big friendly moon, deep blue and violet.*
- `world-reef.webp`: *a sunny underwater cove, coral at the bottom edge, light rays from above, bubbles, turquoise.*
- `world-autumn.webp`: *an autumn woodland clearing, orange and red trees at the edges, falling leaves, warm golden light.*
- `world-cloud.webp`: *a sky grove above the clouds, pastel clouds and treetops, a soft rainbow, pale blue and pink.*

### B2. Covered tiles (512 x 512, square, opaque, top-down)
What a still-hidden square looks like. Numbers never sit on these, so they can be rich. *Seen straight from above,
filling the whole square edge to edge, a soft rounded bevel at the border.*
- `tile-moon.webp`: *a cushion of dark blue-green grass with two tiny glowing fireflies.*
- `tile-reef.webp`: *rippled turquoise water over pale sand.*
- `tile-autumn.webp`: *a pile of orange and red autumn leaves.*
- `tile-cloud.webp`: *a puffy white-pink cloud cushion.*

### B3. Four buttons (512 x 512 each, transparent)
- `icon-steps.webp` (Clear trail mode): *two small paw prints walking up and to the right.*
- `icon-journal.webp` (the critter Journal): *a small closed storybook with a paw print on its green cover.*
- `icon-hint.webp` (a hint): *a glowing little glass lantern with a warm light inside.*
- `icon-sad-cloud.webp` (the "Oops" card, replaces the sad cat): *a small worried-looking rain cloud with one tear drop.*

---

## Not needed
- **Player avatars:** I'll make the twelve critters the avatar choices, so the panda, frog, cat, penguin, unicorn,
  bear and koala emoji go away with no extra art.
- **The win card's pup, Treats and stars** already use painted art from earlier batches.
