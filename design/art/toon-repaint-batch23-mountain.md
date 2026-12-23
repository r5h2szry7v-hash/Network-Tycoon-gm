# New look repaint, batch 23: Kettle Peak (36 pictures)

The third town of the home story: a little village high on the snowy mountain, where Bo the yak has kept the kettle on. This batch has
everything chapters 15 and 16 need.

**Do them in this order.** I can start placing things as soon as section 1 is in.
1. The view (4)
2. The houses (16)
3. The neighbors (7)
4. The cable car (9)

## How to work
- **Paste the style block** at the start of every prompt, except in section 1.
- **Push to** `art/p3-og-painted-previews` in a new folder `toon-mountain/`, named exactly as listed. Code crops, scales and lines
  them up, so close is fine.
- **Light:** the sun by day and the moon by night are on the **right**.
- **Leave out** text, letters, numbers, people, street lamps, falling snow, chimney smoke, and Mack and Pooch.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## 1. The view (4 pictures, needed first)
Attach the harbor's picture of the same name from `public/images/harbor/` to each prompt, so the ground stays in the same place. No transparency
here. Paint each day picture first, then edit it into night.

- `backdrop-wide-day.webp` (2400 x 1280): *The same camera and the same flat ground, turned into an empty little square high on a snowy mountain,
  with no buildings. Bright blue sky with a few round clouds. Big friendly snow-capped peaks across the back. One main peak right of centre has a
  small flat top. Left of centre, a gap between the peaks looks far down to a tiny strip of blue sea. Where the
  boardwalk was, a wide flat terrace of packed snow with a low wooden fence and a few round snowy pine trees at the far edges. In front of it, a
  square of warm honey-coloured paving stones, swept clear, with soft snow heaped along the edges.*
  The flat top goes at about x 1480, y 340. The gap goes at about x 1000.
- `backdrop-wide-night.webp`: *the same picture at night: a deep blue sky full of stars, a full moon on the right, blue moonlight on the snow.
  Change nothing else.*
- `backdrop-tall-day.webp` (1200 x 1640): *the same mountain square in this tall shape. Sky and peaks at the top, this time with the flat-topped peak on the left and the gap down to
  the sea right of centre, the snowy terrace with its
  fence below them, then in the middle a small round frozen pond of pale blue ice with a stone edge, then the honey-coloured paving to the
  bottom, with snow heaped along the sides.*
  The peak's flat top goes at about x 370, y 260, and the gap with the sea at about x 760. Keep flat ground where the houses stand: all across at
  y 520, at the left and right edges at y 1040, and all across at y 1580. The pond goes at about x 380 to 820 and y 600 to 860.
- `backdrop-tall-night.webp`: *the same picture at night, as above.*

## 2. The houses (16 pictures)
1024 x 1536, **transparent**. Attach the harbor house of the same name (`<name>-on.webp` from `public/images/harbor/`), so the size, angle and ground line
stay the same: the house spans x 102 to 922 and its front wall meets the ground at y 1480.

Paint the awake picture first and name it `<name>-on.webp`. Then edit it into `<name>-off.webp`: *the same house fast asleep: every light off,
dark dusky windows, a very thick cap of snow on the roof, and snow heaped against the front up to the bottom of the lowest windows. The snow stays
inside the width of the house. Change nothing else.*

Every awake house has only a thin, neat edge of snow on its roof.

| Name | Prompt |
|---|---|
| `starlight` | *A round stone mountain observatory with a deep blue dome, a fat brass telescope poking out, icicles along the rim, a midnight blue door, warm lit windows.* |
| `paws` | *A cosy round burrow house built into a smooth snowy mound, a bright red round door with a small paw-sized flap, two round windows, a crooked little chimney, warm lit windows.* |
| `flow` | *A sturdy timber and stone bath house with fat copper pipes round its walls, a big round wooden water tub on the roof, a teal door, warm lit windows.* |
| `match` | *A little raspberry pink knitting shop with a giant pair of striped mittens hanging over the door, a scalloped awning, baskets of coloured wool balls outside, warm lit windows.* |
| `tinker` | *A sage green wooden winch house with wide double doors, one huge brass cog wheel on the gable with a thick cable round it, a tool rack by the door, warm lit windows.* |
| `rescue` | *A wide low mountain hut of thick round logs with a deep overhanging roof, a big copper kettle hanging over the door, a bench with folded blankets, a glowing lantern on a hook, warm lit windows.* |
| `tangle` | *A tall purple wool loft with a gold roof, long skeins of coloured wool hung down the front, strings of round glowing bulbs woven through them, warm lit windows.* |
| `tycoon2` | *A tall four-storey red timber alpine town hall with cream painted trim, flower boxes, a small clock tower with a plain clock face and no numbers, one extra-wide front door, rows of warm lit windows.* |

## 3. The neighbors (7 pictures)
1024 x 1024, **transparent**. Attach `toon-harbor/yak.webp` to each. Bo is already painted, so everyone should look as if they live next door.
Prompt: *A portrait in exactly this style, framing and pose, head and shoulders, big shiny eyes, happy open smile, no lantern:* then the line below.

- `leopard.webp`: *a soft grey spotted snow leopard with a sleepy smile and a star-patterned blue nightcap.*
- `ermine.webp`: *a small pure white ermine with bright black eyes and a red neckerchief.*
- `marmot.webp`: *a chubby brown marmot with big front teeth and a folded white towel on the head.*
- `red-panda.webp`: *a red panda holding up two paws in mittens that do not match, one striped blue and one spotted yellow.*
- `goat.webp`: *a white mountain goat with curled horns, a short beard, round brass goggles pushed up, and a small bolt between the teeth.*
- `alpaca.webp`: *a very fluffy cream alpaca with a strand of coloured wool and small glowing bulbs caught in its topknot.*
- `moose.webp`: *a large kind brown moose with wide antlers dusted with snow and a gold mayor's chain. The antlers stay inside the picture.*

## 4. The cable car (9 pictures)
**The station, in 8 steps:** 1024 x 1024, **transparent**. Name them `station-1.webp` to `station-8.webp`. Paint `station-8` first, then remove parts to
make the earlier steps. Every step keeps the same camera, size and position. No ground and no snow bank.

`station-8`: *A small open cable car station, seen from the front: a round stone base with three steps, two thick red timber posts, a big
golden pulley wheel between them at the top, a pointed teal roof with a star on its tip, a curved railing, a brass bell, and glowing
bulbs along the roof edge.*

1. The stone base only
2. Add the three steps
3. Add the two red posts
4. Add the golden wheel
5. Add the teal roof
6. Add the railing
7. Add the brass bell
8. Add the bulbs and the star

**The car:** `cable-car.webp`, 1024 x 1024, **transparent**: *One round little cable car cabin, cherry red with a cream roof, big round
windows glowing warm, a small lantern underneath, and a short metal hanger arm with a wheel on top. Seen from the side. Empty, no cable.*

## Before you push
- All 36 names match this list exactly.
- Sections 2 to 4 have real transparency, with no white or checkered background.
- Each `-off` house lines up with its `-on` house, and the 8 station steps line up with each other.

## What comes later
- **Batch 24:** the skating pond, eight ice sculptures, Ember the dragon and the patchwork quilt.
- **Batch 25:** the sleds, the summit beacon, the great tree, two bobble hats and the Mountain Hero medal.

Falling snow, chimney smoke, the moving cars and all the lantern light are made in code.
