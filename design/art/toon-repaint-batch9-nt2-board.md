# Art batch 9: Network Tycoon 2, the board itself

Batch 8 painted everything that stands on the NT2 board. The board itself (grass, streets, water, bridges, the earth
edge), the piece pictures on the cards, and the sparkle effects are still drawn in code. The code version has been
pushed as far as it goes: textures, rim light, lane marks, glints and cloud shadows. The next big step in polish is
painting these parts too.

Paint **Part A first** (grass, street, water: 6 pictures). It changes the most screen area for the least work.
Claude swaps them in and sends phone screenshots. Then do Parts B and C.

## How to work
- Use the **style block** from batch 8 at the start of every prompt.
- **Attach the batch 8 `depot.webp` and `house-a-off.webp`** as the style reference, so the ground matches what stands on it.
- **Push to** `art/p3-og-painted-previews` in `toon-nt2/`, named as listed. WebP or PNG; close sizes are fine.

## Shared ending for tiles (Parts A and B)
> One square game-board tile, seen straight from above and a little in front (about 40 degrees down), so the top is a
> slightly squashed square and a thin front edge shows at the bottom. Chunky, rounded corners, like a thick toy tile.
> The top fills the picture's width. No objects on it, no shadow from anything else, transparent background outside
> the tile.

Grass and water tiles sit apart, with a small groove between them, so they need no seams. Street and bridge tiles
touch their neighbours, so the road, its kerbs and the lane dashes must run straight off the edges and line up when two
are placed side by side.

## Part A: the ground (6 pictures)
| File | Size | Prompt (then the shared ending) |
|---|---|---|
| `tile-grass-a.webp` | 512×440 | Lush, saturated spring grass top with soft painted clumps, a few tiny daisies, gentle light-to-dark variation; the front edge is darker green turf over a strip of rich brown soil. |
| `tile-grass-b.webp` | 512×440 | Same as grass-a, a slightly different pattern of clumps and no flowers (so the board doesn't repeat). |
| `tile-street-straight.webp` | 512×440 | A smooth dark-grey asphalt road running left to right across the tile, with cream lane dashes down the middle and a bright cream kerb along the top and bottom edges. |
| `tile-street-cross.webp` | 512×440 | The same asphalt and kerbs, but as a crossroads open on all four sides, with no lane dashes in the middle. |
| `tile-water.webp` | 512×440 | Clear turquoise toon water, bright at the top and deeper blue at the bottom, with a few soft white ripple strokes and two tiny sparkle glints. |
| `tile-bridge.webp` | 512×440 | Warm honey-coloured wooden plank bridge deck running left to right over turquoise water, with chunky rounded rails along the top and bottom edges. |

Claude turns the straight street for up-and-down roads and builds corners and tees from the two street tiles, so the
set stays small.

## Part B: the board edge (1 picture)
| File | Size | Prompt |
|---|---|---|
| `board-edge.webp` | 1536×192 | The front edge of a thick grassy game board, seen from the front: a scalloped grass lip hanging over layers of rich brown soil with small rounded pebbles and a few roots. Wide strip that tiles seamlessly left to right. Transparent background above and below. |

## Part C: the cards and effects (9 + 4 pictures)
The three cards in the tray show each piece as small code-drawn green blocks. Painted cards would make the tray as rich as the board.

| File | Size | Prompt (style block + "a small game icon on a transparent background, seen from the front and a little above") |
|---|---|---|
| `card-two.webp` … `card-four.webp` | 384×288 each | The piece's shape as chunky rounded grass tiles joined together, each with a little wooden pole with a teal socket on top, linked by a glossy teal cable. Shapes: `two` (2 in a row), `three` (3 in a row), `four` (4 in a row), `corner` (L of 3), `ell` (L of 4), `tee` (T of 4), `zig` (Z of 4). |
| `card-tower.webp` | 384×288 | The batch 8 tower on a single grass tile. |
| `card-boost.webp` | 384×288 | The batch 8 booster on a single grass tile. |
| `fx-spark.webp` | 128×128 | A four-pointed white-and-teal sparkle star with a soft glow. |
| `fx-flare.webp` | 256×256 | A soft round lens flare: white-hot centre, teal halo, faint rays. |
| `fx-beam.webp` | 128×512 | A soft vertical column of teal-white light, brightest at the bottom, fading to nothing at the top. |
| `fx-ring.webp` | 256×256 | A thin glowing teal ring, seen from slightly above (a flattened circle), soft at the edges. |

## Code side (Claude)
- Grass, street, water and bridge tiles drawn from the pictures, with tint and per-tile variation kept.
- The board edge repeats along the front.
- Card art swaps in when a picture exists (code shapes stay as the fallback).
- Sparks, flashes, light beams and rings use the FX pictures, additively, so they glow on any background.
