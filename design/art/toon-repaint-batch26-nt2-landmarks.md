# New look repaint, batch 26: Network Tycoon 2 landmarks (15 pictures)

Phase 3 of the town rebuild. The new buildings in Network Tycoon 2 are stand-ins cut from other games. These pictures give each one its own
look, so players can tell at a glance what it does.

**Do them in this order.** Each section can go in by itself, so there is no need to wait for the whole batch.
1. The fireworks stand (2)
2. The water wheel and drop bridge (5)
3. The workshop (2)
4. The park (2)
5. Cogwheel Corner's backdrop (1)
6. The street party (3)

## How to work
- **Paste the style block** at the start of every prompt, and the **shared ending** at the end where it says so.
- **Attach** `toon-nt2/house-a-off.webp` and `toon-nt2/depot.webp` to every prompt, so the new buildings match the homes beside them.
- **Paint the "off" picture first. Make each "on" picture by editing it**, so every edge stays in the same place.
- **Push to** `art/p3-og-painted-previews`, in the folder `toon-nt2/`, named exactly as listed. WebP or PNG. Close sizes are fine.
- **They are seen very small**, about as wide as a thumbnail on a phone. Big simple shapes beat fine detail.
- **Leave out** text, letters, numbers, people, animals, smoke, sparkles, light beams and fireworks in the air. Code adds those and moves them.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## Shared ending
> A single object standing alone, centred. Seen straight from the front and a little above, looking down at about 40
> degrees, facing the viewer squarely: no side wall visible. It fills about 80% of the picture's width, with its front at the
> bottom. A soft round contact shadow under it. Nothing else around it: no ground, no sky. Transparent background. Match the
> attached pictures' style, outline, gloss and lighting.

## 1. The fireworks stand (2 pictures, 768 x 960)
It lights every home in its row, so it should point left and right.

- `stand-off.webp`: *A small festival fireworks stand: a chunky wooden market counter painted royal blue with golden stars, a red and white
  striped canopy, and a neat row of five fat colourful toy rockets standing on the counter. One big golden arrow-shaped wing sticks out from
  each side of the canopy, one pointing left and one pointing right. Unlit and calm.* + shared ending
- `stand-on.webp`, edit of `stand-off`: *Same picture, every edge unchanged. Small warm bulbs glow all along the canopy edge and around both
  golden arrows, and the rockets shine brightly. Nothing else changes.*

## 2. The water wheel and drop bridge (5 pictures)
The wheel is its own picture so it can turn.

- `mill-off.webp` (768 x 960): *A small riverside mill house: chunky cream stone walls, a rounded teal roof, one round-topped wooden door on
  the right half of the front, one window above it. On the left half of the front wall there is a big empty space with only a round wooden
  axle stub sticking out toward the viewer. No wheel. Windows dark.* + shared ending
- `mill-on.webp`, edit of `mill-off`: *Same picture, every edge unchanged. Warm glowing yellow windows and a lit lamp by the door. Nothing
  else changes.*
- `mill-wheel.webp` (768 x 768): *A single chunky wooden water wheel seen exactly flat from the front, a perfect circle, centred: thick honey
  coloured rim, eight spokes, eight short paddles round the outside, a round teal hub in the middle. Evenly lit all round, with no shadow.
  Transparent background.* No shared ending.
- `bridge-up.webp` (768 x 960): attach `toon-nt2/tile-bridge.webp`. *A small wooden drawbridge standing raised straight up, seen straight from
  the front: we see the underside of one honey-coloured plank deck standing upright like a gate, held between two short chunky wooden posts
  with a rope from the top of each post. Transparent background.*
- `bridge-down.webp` (512 x 440): attach `toon-nt2/tile-bridge.webp`. *The same drawbridge lying flat over turquoise water, seen from above and a
  little in front, running from the bottom edge of the tile to the top edge, planks going across, a chunky rail along the left and right
  sides. It fills the whole tile, edge to edge, like the attached picture turned a quarter.*

## 3. The workshop (2 pictures, 768 x 960)
It makes a bonus piece. A picture of the piece floats above the roof, so keep the top simple.

- `workshop-off.webp`: *A cosy inventor's workshop: warm brick red walls, a rounded copper roof, one big golden cogwheel mounted in the middle of the
  front wall above a wide arched double door, a short fat brass chimney on the right side of the roof, a round window on each side of the door.
  Windows dark, door closed.* + shared ending
- `workshop-on.webp`, edit of `workshop-off`: *Same picture, every edge unchanged. Warm golden light in the windows, a glowing lamp over the
  door, and the cogwheel shines bright gold. Nothing else changes.*

## 4. The park (2 pictures, 768 x 768)
It sleeps until a loop closes round it, then it blooms. The change should be big.

- `park-off.webp`: *A small square town garden that has not bloomed yet: a low rounded hedge border, soft green lawn, a small dry stone
  fountain in the middle, and closed green flower buds in the four corners. Quiet, muted greens.* + shared ending
- `park-on.webp`, edit of `park-off`: *Same picture, the hedge and fountain unchanged. The garden is in full bloom: big bright pink, yellow,
  purple and orange flowers in all four corners and along the hedge, and clear sparkling water filling the fountain.*

## 5. Cogwheel Corner's backdrop (1 picture, 1440 x 1920, no transparency)
`bg-cogwheel-corner.webp`: attach `toon-nt2/bg-maple-hollow.webp`. *The same kind of open meadow and camera, on a bright cool morning in a town of
inventors. Far away, rolling teal-green hills with a few small friendly windmills and brass weather vanes along the skyline, two striped
hot-air balloons in a clear blue sky, copper beech trees at the left and right edges. The lower two thirds is calm, open, soft green grass with
nothing on it.*

Keep the grass clearly green. Lantern Ridge already has the orange sunset.

## 6. The street party (3 pictures)
The last home of a town throws a party in the street.

- `party-bunting.webp` (1536 x 256): *A long string of chunky triangular party flags in red, yellow, teal, blue and pink, with a small round
  glowing bulb between each flag, hanging in one gentle curve from the top left corner to the top right corner. Transparent background.*
- `party-table.webp` (768 x 640): *A small party table with a white and teal cloth, a two-layer cake with pink icing, a bowl of golden
  bone-shaped biscuits and a jug of lemonade.* + shared ending
- `party-balloons.webp` (512 x 768): *A bunch of five glossy balloons in red, yellow, teal, blue and pink, tied together at the bottom with one
  short ribbon. Transparent background.*

## Code side (Claude)
Swapping them in, cropping and sizing, turning the wheel, swinging the bridge, smoke from the chimneys, moving light, the fireworks, the
critters who come to the party, and new tints of the ground for each town. The game keeps the stand-ins until each picture lands.
