# Art batch 8: Network Tycoon 2 (the town puzzle)

NT2 (`/tycoon2/`, PR #292) is a placement puzzle: lay lines from the Depot past front doors to light every home. Today
every picture in it is drawn in code (pastel boxes, thin stick poles), which breaks the art rule. This batch gives it
the same glossy toon look as the home town and Match, and makes the **connection points** (where lines plug in) easy
to see at a glance.

Start with **Part A, the 4-picture test**. Claude drops it into the board and sends phone screenshots; once the look
is right, paint Part B.

## How to work
- **Paste the style block** at the start of every prompt.
- **Attach `toon-test/match-off.webp` (the Match cottage) as the reference** for every building, and the
  first finished pole as the reference for the other line parts, so the set matches.
- **Make each "on" picture by editing its "off" picture** ("every edge unchanged"), as in batch 1.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-nt2/`, named as listed, or drop them in the chat.
  WebP or PNG. Close sizes are fine: Claude crops, scales and lines them up.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## The camera (important)
The NT2 board is seen **straight from the front, looking down at about 40 degrees**: every tile is the same size and
no side walls show. So every piece is painted **facing straight at the viewer, not turned**, standing on one square
tile, with its front at the bottom of the picture.

### Shared ending for every piece in this batch
> A single object standing alone, centred. Seen straight from the front and a little above, looking down at about 40
> degrees, facing the viewer squarely: no side wall visible. It stands on an invisible square tile and fills about 80%
> of the picture's width. A soft round contact shadow under it. Nothing else around it: no ground, no sky, no people,
> no animals. Transparent background. Match the attached reference picture's style, outline, gloss and lighting.

### Shared "on" edit
> Same picture, every edge unchanged. Turn the lights on: warm glowing yellow windows, the lamp by the door lit, a
> soft warm glow on the walls near the windows. Nothing else changes.

## Part A: the test (4 pictures)

**toon-nt2/house-a-off.webp** (768 × 960)
> [Style block] A small chunky family cottage: cream walls, a rounded terracotta-red roof with a tiny chimney, two
> square front windows with white frames, a round-topped green front door in the centre of the front wall with a
> little lamp beside it and a small doormat in front. Windows dark with a faint sky reflection. [Shared ending]

**toon-nt2/house-a-on.webp**: [Shared "on" edit] of house-a-off.

**toon-nt2/depot.webp** (960 × 960)
> [Style block] A small chunky utility depot building, the hub where the town's lines start: teal walls, a flat
> rounded roof with a big white satellite dish and a short antenna with a glowing teal ball on top, a wide roll-up
> garage door in the centre of the front, one warm lit window beside it, three thick glossy teal cables coming out of
> a round teal socket on the roof edge. [Shared ending]

**toon-nt2/pole.webp** (512 × 768)
> [Style block] A single chunky cartoon utility pole for a toy town: a short thick rounded wooden pole, a sturdy
> crossarm near the top, and on top of the pole a big round glossy teal connector socket, like a chunky plug ring,
> clearly the place where cables attach, with a soft white shine. Two small rounded white insulator knobs on the
> crossarm. The socket must be the boldest, most readable part, even when small. [Shared ending]

## Part B: the full set (after the test looks right)

### Homes (6 pictures, 768 × 960)
Same prompt shape as house-a, with the [Shared ending]; then the [Shared "on" edit] for each "on".

| Files | Home |
| --- | --- |
| `house-b-off` / `house-b-on` | a tall narrow townhouse: sky-blue walls, a steep dark-blue roof, a round attic window, a yellow front door |
| `house-c-off` / `house-c-on` | a wide bungalow: mint-green walls, a low orange roof, a flower box under each window, a white front door |
| `shop-off` / `shop-on` | a corner shop: butter-yellow walls, a flat roof, a big front window, a striped red-and-white awning over the door |

### Line parts (5 pictures)
Attach the finished `pole.webp` as the reference so the sockets match.

| File | Size | Prompt (between the style block and the [Shared ending]) |
| --- | --- | --- |
| `pole-on.webp` | 512 × 768 | Edit of `pole.webp`, every edge unchanged: the connector socket glows bright teal with a soft halo, as if power is flowing. Nothing else changes. |
| `tower.webp` | 512 × 1024 | A chunky cartoon signal tower: a tapered lattice frame made of rounded bars, a round teal connector socket at its foot, a glowing teal beacon ball at the top with three soft rings around it. |
| `booster.webp` | 512 × 640 | A small chunky street cabinet that boosts the signal: a rounded green-teal box with a domed lid, a round teal connector socket on top, a glowing lightning-bolt shaped light on the front (a shape, not text). |
| `zoomly-pole.webp` | 512 × 768 | The rival's utility pole: same shape as the attached pole, painted purple, with a purple connector socket. |
| `zoomly-depot.webp` | 960 × 960 | The rival's small depot: purple walls, a flat roof with a tall purple antenna and a blinking purple ball, a purple roll-up door, a small purple flag on the roof. |

### Scenery (2 pictures, 512 × 640)
| File | Prompt |
| --- | --- |
| `tree-a.webp` | A chunky round cartoon tree with a puffy green crown and a short brown trunk. |
| `tree-b.webp` | A chunky cartoon pine tree, three rounded tiers of deep green. |

### Town backdrops (5 pictures, 1440 × 1920, no transparency)
The board sits in the lower two thirds; keep that area calm (soft open grass), put detail in the sky and along the
far edge and the sides. No buildings, poles or lines in the middle.

| File | Town |
| --- | --- |
| `bg-maple-hollow.webp` | Late morning, blue sky with chunky clouds, soft green hills, maple trees at the edges. |
| `bg-riverbend.webp` | Bright afternoon, a winding river glinting in the far distance, willow trees at the edges. |
| `bg-tower-hill.webp` | Breezy day on a hilltop, a distant valley, wind-bent grass, a few kites. |
| `bg-lantern-ridge.webp` | Golden hour on a ridge, warm peach sky, paper lanterns strung between trees at the edges. |
| `bg-zoomly-turf.webp` | Bright day with a playful purple tint in the sky, purple bunting at the far edge. |

**Totals:** Part A 4 pictures; Part B 18 pictures.

## Code part (Claude, in the NT2 branch; no art needed)
These make the connections obvious on their own, and get even better once the painted pole lands.
1. **Connection sockets.** Every pole top gets a round glossy socket. Grey and empty until signal reaches it, then it
   lights teal with a soft halo. Wires attach to the socket, not the pole tip.
2. **Toon cables.** Thicker cables with a dark outline and a white glossy highlight, a gentle sag, and light flowing
   outward from the Depot.
3. **Open plug points.** With a card in hand, every tile where a new piece can attach (open ground touching your
   lines) shows a pulsing teal plug marker on the ground. Players see at once where they can build.
4. **Snap feedback.** While sliding a piece, each spot where it touches your lines shows a bright "click" spark and
   a short cable preview; if it touches nothing, its edge shows red with a small unplugged-plug mark.
5. **Home drops.** A lit home gets a short glossy cable from its door pole to a small glowing plug on the house wall.
6. **Board gloss.** Chunky rounded tiles with a bevel and soft outline; glossy roads, water and bridges; candy cards
   and buttons from the juice kit (matching Flow and Tangle).
7. **Painted art swaps in** as each file lands, with the code-drawn version kept as a fallback.
