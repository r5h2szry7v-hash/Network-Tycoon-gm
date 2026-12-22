# New look repaint, batch 20: Pip's harbor (33 pictures)

The second town of the home story. Pip's train has arrived, and this batch is the whole harbor: the view, eight houses, eight neighbors
and the first boats. It is everything chapters 1 and 2 of the new story need.

**Do them in this order.** I can start building as soon as section 1 is in.
1. The view (4)
2. The houses (16)
3. The neighbors (9)
4. The boats (4)

## How to work
- **Paste the style block** at the start of every prompt, except where a section says otherwise.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-harbor/`, named exactly as listed. Code crops, scales and lines
  them up, so close is fine.
- **Light:** the sun by day and the moon by night are on the **right**.
- **Leave out** text, letters, numbers, people, street lamps, and Mack and Pooch.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## 1. The view (4 pictures, needed first)
Attach the home town's picture of the same name from `public/images/town/` to each prompt, so the ground stays in the same place. No
transparency here. Paint each day picture first, then edit it into night.

- `backdrop-wide-day.webp` (2400 x 1280): *The same scene and camera, turned into an empty little seaside harbor with no buildings and no
  boats. Bright blue sky with a few round clouds. A calm turquoise bay across the back, its horizon about a third of the way down, with two small
  green islands far off. Where the grass was, a wide flat wooden boardwalk with rope railings along the water. In front of it, the same warm paved
  square, now pale sandy stone with a few shells and tufts of beach grass at the edges.*
- `backdrop-wide-night.webp`: *the same picture at night: a deep blue sky full of stars, a full moon on the right, a silver path of moonlight on
  the water. Change nothing else.*
- `backdrop-tall-day.webp` (1200 x 1640): *the same harbor in this tall shape. Sky and bay at the top, the wooden boardwalk where the grass was,
  then in the middle a small round boat basin of turquoise water with a stone edge, then the pale sandy stone square to the bottom.*
  Keep flat ground where the houses stand: all across at y 520, at the left and right edges at y 1040, and all across at y 1580. The
  basin goes in the middle, about x 380 to 820 and y 600 to 860, with flat paving below it.
- `backdrop-tall-night.webp`: *the same picture at night, as above.*

## 2. The houses (16 pictures)
1024 x 1536, **transparent**. Attach the matching home house (named in the table) from `public/images/town/` so the size, angle and ground line stay the
same: the house spans x 102 to 922 and its front wall meets the ground at y 1480.

Paint the lights-on picture first. Then edit it: *the same house with every light off: dark dusky windows, lamps out, no glow. Change
nothing else.* Name them `<name>-on.webp` and `<name>-off.webp`.

| Name | Attach | Prompt |
|---|---|---|
| `starlight` | `starlight-on.webp` | *A round white seaside tower with a blue glass dome, a brass telescope poking out, a little balcony with rope railing, a blue door, warm lit windows.* |
| `paws` | `paws-on.webp` | *A cosy cottage made from a red wooden boat turned upside down for a roof, round porthole windows, a yellow door with a small cat flap, warm lit windows.* |
| `flow` | `flow-on.webp` | *A sturdy cream stone pump house with shiny copper pipes running up its side, a round water tank on the roof, a small turning water wheel, a teal door, warm lit windows.* |
| `match` | `match-on.webp` | *A little pink seashell shop with a big scallop shell over the door, a striped pink and white awning, baskets of colourful shells outside, warm lit windows.* |
| `tinker` | `tinker-on.webp` | *A sage green wooden boat shed with wide double doors, a small crane with a hook on the front, a brass ship's wheel on the gable, warm lit windows.* |
| `rescue` | `rescue-on.webp` | *A round beach hut with a thick straw roof, a low driftwood fence, a sandy front step with a few round speckled eggs in a nest, warm lit windows.* |
| `tangle` | `tangle-on.webp` | *A tall purple net loft with a gold roof, fishing nets draped down the front, strings of round glass floats in many colours glowing like bulbs, warm lit windows.* |
| `tycoon2` | `tycoon2-on.webp` | *A tall four-storey red brick harbor office with a small signal mast on the flat roof, plain coloured flags on its lines, a brass bell by the door, rows of warm lit windows.* |

## 3. The neighbors (9 pictures)
1024 x 1024, **transparent**. Attach `match/art/cheer/otter.webp` to each. Prompt: *A portrait in exactly this style, framing and pose, head and
shoulders, big shiny eyes, happy open smile:* then the line below.

- `seal.webp`: *a soft grey seal with a tiny brass spyglass tucked under one flipper.*
- `gull.webp`: *a round white seagull with grey wings and an innocent look.*
- `pelican.webp`: *a cream pelican with a huge orange beak and a small blue plumber's cap.*
- `crab.webp`: *a bright red crab with both claws up, a little pearl necklace.*
- `puffin.webp`: *a puffin with a striped orange beak and a tool belt strap across the chest.*
- `turtle.webp`: *an old green sea turtle with small round glasses and a kind face.*
- `octopus.webp`: *a purple octopus with curly arms, a string of small coloured bulbs wound round two of them.*
- `walrus.webp`: *a big brown walrus with short white tusks, a grand moustache and a navy captain's hat.*
- `penguin-family.webp` (attach `toon-festival/pip-wave.webp`, not the otter): *four penguins standing together, full body: a mother in a yellow scarf, a father in
  a blue cap, and two fluffy grey chicks, all waving.*

## 4. The boats (4 pictures)
1024 x 1024, **transparent**. Attach `toon-festival/train.webp` as the style reference. Seen from the side, facing left, the whole hull visible, no
water. No people, no animals.

- `boat-fishing.webp`: *a small round red and white fishing boat with a little cabin, a net on a boom and a glowing lantern at the bow.*
- `boat-sail.webp`: *a small wooden sailing boat with one plump striped yellow and white sail.*
- `boat-tug.webp`: *a chubby green tugboat with a red and gold funnel and rope fenders round its sides.*
- `boat-row.webp`: *a tiny blue rowing boat with two oars resting inside and a lantern on a pole.*

## What comes later
- **Batch 21:** the lighthouse, built in 8 pieces, and the market stalls.
- **Batch 22:** the sailing ship in 8 pieces, the coral garden, the whale, the captain's hats and the Harbor Hero medal.

The fog, the waves, the moonlight on the water, the lantern glow and the gulls overhead are made in code.
