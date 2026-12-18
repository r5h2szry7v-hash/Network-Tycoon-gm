# Art batch 10: the new Tinker Factory (machines in a side view)

The new Tinker (`/tinker2/`, notes in `docs/TINKER-FACTORY-2.md`) is drawn in code today: wooden planks, a teal ramp,
an orange curve, a pink bumper, a steel ball, a red bowl. This batch paints all of it in the portfolio's toon look.
Everything is seen **from the side, straight on**, like a cartoon cutaway of a machine on a workshop wall.

Paint **Part A first** (workshop 1, Mack's Garage: 16 pictures). That covers every level that is live now. Claude
swaps each picture in as it lands and sends phone screenshots. Parts B and C are for workshops 2 to 5, which are being
built next.

## How to work
- **Paste the style block** at the start of every prompt.
- **Attach `toon-nt2/depot.webp`** (batch 8) as the style reference for the first piece, then attach your first
  finished part (the ramp) as the reference for the rest, so the set matches.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-tinker/`, named as listed, or drop them in the chat.
  WebP or PNG. Close sizes are fine: Claude crops, scales and rotates them.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic, varnished wood and candy, a bright key light from the
> upper right, a warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## The camera (important)
The machine is a **flat side view**: no perspective, no top or bottom faces showing. Paint every part **straight from
the side and level** (planks and ramps lying flat and horizontal). Claude tilts them in the game to the angle each level
needs, so a tilted painting would end up crooked.

### Shared ending for every part
> A single object alone, centred, seen exactly from the side with no perspective, lying level. Transparent background,
> no shadow on the ground, no other objects.

## Part A: workshop 1, Mack's Garage (16 pictures)
| File | Size | Prompt (style block, then this, then the shared ending) |
|---|---|---|
| `plank.webp` | 1024×128 | A long straight varnished honey-wood shelf board with rounded ends, a light top edge and two small brass screws near each end. |
| `ramp.webp` | 768×160 | A short glossy teal-painted wooden ramp board with rounded ends, a cream stripe along its top edge and two round white bolts. |
| `curve.webp` | 640×640 | A thick orange quarter-circle chute bent like a quarter of a hoop, open at the top left and the bottom right, the inside curve facing up and right, with a cream inner lip. |
| `bumper.webp` | 256×256 | A round glossy pink-red bumper like a pinball bumper, a white ring around a raised centre cap, a bright shine at the top left. |
| `bumper-hit.webp` | 256×256 | The same bumper lit up: brighter, a glowing yellow rim, small light rays. (Edit `bumper.webp`, every edge unchanged.) |
| `ball.webp` | 128×128 | A shiny steel marble with a bright white highlight at the top left and soft blue-grey reflections. |
| `pipe.webp` | 256×768 | A chunky blue plastic pipe coming down from the top and bending at the bottom into a short spout pointing right, with a darker rim on the spout. |
| `bowl.webp` | 512×320 | A red dog food bowl seen from the side, wide at the top and narrower at the base, a cream rim, a paw print on the front (no letters). |
| `bolt.webp` | 192×192 | A chunky golden hex nut, glowing softly, with a sparkle on one corner. |
| `button-up.webp` | 256×128 | A big round red push button on a dark grey base, seen from the side, popped up. |
| `button-down.webp` | 256×128 | The same button pressed down and glowing green. (Edit `button-up.webp`.) |
| `lid.webp` | 512×96 | A flat striped yellow-and-black barrier bar with rounded ends, like a toy road barrier. |
| `hopper.webp` | 256×192 | A small grey-blue metal box with an open top and a little trapdoor at the bottom, seen from the side. |
| `bg-garage.webp` | 1200×1800 | A cosy cartoon garage wall at day: a big warm pegboard with neat round holes filling most of the picture, a few hanging tools painted softly in the background at the edges (not over the middle), a sunny window high on the right casting a soft light beam, warm wooden floorboards along the bottom tenth. Low detail in the middle, where the machine goes. No objects in the middle. |
| `bg-garage-night.webp` | 1200×1800 | The same garage at night: deep blue shadows, a warm hanging lamp at the top right lighting the pegboard in a soft cone. (Edit `bg-garage.webp`, every edge unchanged.) |
| `pooch-catch.webp` | 512×512 | Pooch (the tan pup, attach `images/dog-tan.webp`) leaping up, mouth open, catching a round biscuit, ears flying, very happy. Transparent background. |

## Part B: workshops 2 to 5, the parts (13 pictures)
| File | Size | Prompt |
|---|---|---|
| `domino.webp` | 128×384 | A tall glossy cream domino tile standing upright with three dark round dots, rounded corners. |
| `seesaw.webp` | 768×192 | A teal wooden seesaw board on a small red triangle pivot in the middle, lying level. |
| `lever.webp` | 512×256 | A short wooden lever arm on a round brass hinge at its left end, lying level, with a red knob at the right end. |
| `spring.webp` | 256×256 | A chunky shiny steel coil spring standing upright with a flat orange pad on top. |
| `trampoline.webp` | 512×192 | A small round-legged trampoline seen from the side: a stretchy blue mat on a red frame with two short legs. |
| `fan.webp` | 384×384 | A small cartoon box fan seen from the side, a green housing and a soft whirl of air lines coming out of the right side. |
| `balloon.webp` | 256×384 | A glossy red party balloon with a short curly string. |
| `pin.webp` | 128×128 | A shiny brass push pin seen from the side, pointing left. |
| `bucket.webp` | 256×256 | A small tin bucket on a rope, seen from the side, the rope going straight up. |
| `pulley.webp` | 256×256 | A round brass pulley wheel with a groove, held by a small bracket at the top. |
| `gear.webp` | 384×384 | A chunky purple toy gear with eight rounded teeth and a cream hub, seen face on. |
| `conveyor.webp` | 768×160 | A short conveyor belt: a dark rubber belt around two silver rollers, lying level. |
| `switch.webp` | 192×256 | A big wall light switch on a cream plate, the toggle pointing down. |

## Part C: workshops 2 to 5, the rooms (4 pictures, plus a night version of each)
Same framing as `bg-garage.webp` (low detail in the middle, the floor along the bottom tenth). Make each night version by
editing the day picture, every edge unchanged, named with `-night`.

| File | Prompt |
|---|---|
| `bg-toyshelf.webp` | A tall cartoon bedroom toy shelf seen from the front: soft lilac wallpaper with stars, a few toys at the edges (blocks, a teddy), a window with curtains high on the left. |
| `bg-backyard.webp` | A sunny cartoon backyard fence of rounded wooden planks with flowers along the bottom and a blue sky with soft clouds above. |
| `bg-attic.webp` | A cosy cartoon attic: sloped wooden beams at the top corners, a round window with moonlight blue sky, old boxes softly painted at the edges. |
| `bg-workshop.webp` | Mack's big town workshop: brick walls with warm lamps, a big round clock high in the middle, workbenches softly painted at the edges. |

## Code side (Claude)
- Each picture replaces its code-drawn stand-in as it loads; the code art stays as the fallback until then.
- Parts are scaled to their collision shapes and tilted per level; the bumper swaps to `bumper-hit` on a hit.
- Rooms fill the stage behind the machine; night versions follow dark mode.
- Pooch's catch pose plays on a win, then he settles back.
