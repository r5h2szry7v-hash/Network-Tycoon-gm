# Art batch 13: Starlight Tracer, Wild Sky (1 picture)

Starlight Tracer (`/starlight/`) is a one-line star puzzle game: draw every star line once, in one path. It has six
chapters, each with its own painted night sky behind the board (batch 12: First Light, Bright Nebula, Comet Trail,
Wormhole Way, Deep Sky, Starfall). After the 90 chapter puzzles comes **Wild Sky**, endless puzzles from 91 on that mix
every twist (gold bright lines, teal one-way comets, violet wormhole swirls). Wild Sky is the only part of the game
still drawn in code, so this batch is one painting: its night sky.

The game draws its own stars (white glowing dots), lines (blue when drawn, gold for bright lines, teal with arrows for
comets) and violet wormhole swirls on top of this sky, so the sky must stay quiet in the middle.

## How to work
- **Paste the style block and the night look** at the start of the prompt, then the Wild Sky prompt.
- **Attach one or two of your batch 12 chapter skies** (for example `bright-nebula.webp` and `comet-trail.webp`) as the
  style reference, so Wild Sky matches the set.
- **Push to** `art/p3-og-painted-previews` as `toon-starlight/sky/wild-sky.webp`, or drop it in the chat.
  WebP or PNG. A close size is fine: Claude crops and scales it.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

### Night look
> Seen at night under starlight: cool blue moonlight on the shapes, a soft glow along the edges, gentle sparkles,
> rich deep blues and violets around it. Calm and magical, never spooky.

## The picture

| File | Size | Prompt (style block, night look, then this) |
|---|---|---|
| `sky/wild-sky.webp` | 1080×1080, no transparency | A wild, many-coloured night sky where all six chapter skies meet: violet and pink nebula clouds curling in from the top left corner, a soft teal comet tail streaking across the bottom right corner, a faint lighter-purple spiral turning in the bottom left corner like a far-off galaxy, and a warm honey-gold glow along the top edge, all blending into deep navy and indigo. The middle 80% stays calm, smooth and dark so white stars and glowing lines read clearly on top; colour and detail go only to the edges and corners. No stars brighter than faint dust (the game adds its own). Square. |

## Checks before pushing
- The middle 80% is dark and even: a white dot and a thin blue line would both read anywhere in it.
- No bright stars, planets or hard shapes in the middle; nothing that looks like a puzzle star.
- It feels like the six chapter skies mixed together, not like any single one of them.
- Square, about 1080×1080, no text.

## What Claude does when it lands
1. Puts the file in `public/images/starlight/sky/wild-sky.webp`, resized and compressed.
2. Adds `"wild-sky"` to `ART.chapters` in `public/starlight/game.js`, so Wild Sky puzzles draw it behind the board.
3. Re-runs the smoothness test and sends phone screenshots.
