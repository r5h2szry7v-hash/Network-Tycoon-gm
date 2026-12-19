# Art batch 12: Starlight Tracer (one-line star puzzles)

Starlight Tracer (`/starlight/`) was rebuilt on Dec 19 2026: draw every star line once, in one path, through six
chapters and endless Wild Sky. Today everything on the board is drawn in code: soft glowing stars, dotted lines, violet
wormhole swirls, a tinted night sky per chapter, and flat colour shapes behind each solved picture. This batch paints
it in the portfolio's toon look. Nothing else in the game changes when a painting lands: Claude drops the file in
`public/images/starlight/` and adds its name to the `ART` list at the top of `public/starlight/game.js`.

Paint in this order: **Part B (the 10 pictures)** first, because those are the first 15 puzzles every player sees, then
Part C (finales), Part A (chapter skies), Part D (Your Sky) and Part E (sprites).

## How to work
- **Paste the style block** at the start of every prompt.
- **Attach the guide image** for every picture and finale (`design/art/starlight-guides/<id>.png`). The white dots are
  the stars, exactly where the game draws them; gold lines are bright lines, teal lines are comets, violet rings are
  wormhole swirls. The painting must line up with the dots: the picture's outline and features run through them.
- Attach your first finished picture (the tent) as the style reference for the rest, so the set matches.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-starlight/`, named as listed, or drop them in the chat.
  WebP or PNG. Close sizes are fine: Claude crops and scales them.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

### Night look (add to every Starlight prompt)
> Seen at night under starlight: cool blue moonlight on the shapes, a soft glow along the edges, gentle sparkles,
> rich deep blues and violets around it. Calm and magical, never spooky.

### Shared ending for pictures and finales (Parts B and C)
> Square, the subject large and centred, lined up exactly with the white dots of the attached guide (the dots sit on
> the subject's corners, tips and outline). Transparent background, the edges fading softly to transparent, no ground
> shadow, no other objects, no stars or dots painted in (the game draws its own stars on top).

## Part A: chapter skies (6 pictures)
Square night skies behind the board. The middle 80% must stay calm and dark enough that white stars and glowing lines
read on top; colour and detail go to the edges and corners. No stars brighter than faint dust (the game adds its own).

| File | Size | Prompt (style block, night look, then this) |
|---|---|---|
| `sky/first-light.webp` | 1080×1080 | A deep blue night sky at the first light of evening: soft navy fading to a gentle warm glow along the bottom edge, a few soft rounded clouds in the lower corners. |
| `sky/bright-nebula.webp` | 1080×1080 | A night sky filled with a soft violet and pink nebula: billowing candy-coloured cloud shapes curling in from the corners, a faint gold glow in their folds. |
| `sky/comet-trail.webp` | 1080×1080 | A teal and deep sea-green night sky with two soft comet tails streaking across the top left and bottom right corners, gentle aqua glow. |
| `sky/wormhole-way.webp` | 1080×1080 | A rich purple night sky with a faint, slow spiral of lighter violet turning around the edges, like a far-off galaxy, deep plum in the corners. |
| `sky/deep-sky.webp` | 1080×1080 | A deep indigo outer-space sky: very dark blue-black in the middle, soft distant galaxies and a ringed planet small in one corner. |
| `sky/starfall.webp` | 1080×1080 | A warm gold and deep blue night sky as stars fall: soft golden streaks raining diagonally from the top right corner, honey glow along the top edge. |

Save each without "sky/" in the name if that is easier; Claude puts them in place.

## Part B: the 10 pictures of chapter 1 (10 pictures)
Each fades in behind the lines when the puzzle is solved. Attach `starlight-guides/<id>.png`.

| File | Size | Prompt (style block, night look, then this, then the shared ending) |
|---|---|---|
| `constellations/tent.webp` | 1080×1080 | A small cosy camping tent in warm orange canvas with a dark open doorway, its peak and two bottom corners on the dots. |
| `constellations/kite.webp` | 1080×1080 | A pink diamond kite with a cross brace and a curling golden tail ending at the lowest dot. |
| `constellations/bow.webp` | 1080×1080 | A big glossy pink ribbon bow: two triangular loops meeting at a round knot in the middle. |
| `constellations/fish.webp` | 1080×1080 | A round cheerful blue fish swimming left with an orange triangle tail on the right and one big friendly eye. |
| `constellations/house.webp` | 1080×1080 | A little cream house with a red roof, a brown front door and a warm lit window, its roof peak and four corners on the dots. |
| `constellations/sailboat.webp` | 1080×1080 | A wooden sailboat with two white triangle sails on a tall mast and a brown hull, sailing on a small curl of sea. |
| `constellations/envelope.webp` | 1080×1080 | A cream paper envelope with its flap closed and a red heart seal floating just above it, on the top dot. |
| `constellations/star.webp` | 1080×1080 | A big glossy five-pointed golden star with a soft blue glow behind it, its five points on the outer dots. |
| `constellations/paw.webp` | 1080×1080 | Pooch's paw print: a big round tan pad with four smaller toe pads above it, soft and squishy. |
| `constellations/rocket.webp` | 1080×1080 | A white toy rocket with a red nose cone, a round blue window and orange fins, a small soft flame below. |

## Part C: chapter finales (6 pictures)
Mack and Pooch constellations, the picture players work toward in each chapter. Attach the guide and, for the dogs,
`images/dog-tan.webp` (Pooch) or the Mack reference from batch 2.

| File | Size | Prompt (style block, night look, then this, then the shared ending) |
|---|---|---|
| `constellations/pooch.webp` | 1080×1080 | Pooch's happy face front-on: tan fur, floppy ears out to the sides on the top dots, a cream muzzle, big dark eyes on the two eye dots and a black nose on the nose dot. |
| `constellations/mack.webp` | 1080×1080 | Mack's face front-on: dark brown fur, pointed ears up on the top corner dots, a tan muzzle, eyes and nose on their dots, a gentle grin. Gold glow along his brow and nose line. |
| `constellations/bone.webp` | 1080×1080 | Mack's favourite bone: a big glossy cream dog bone lying across, two round knobs at each end on the outer dots. |
| `constellations/pooch-kite.webp` | 1080×1080 | Pooch's kite: a pink and yellow diamond kite with a cross brace, a ribbon tail curling down to a small pink bow at the bottom. Two soft violet swirls glow at the top dot and the bow (the wormhole). |
| `constellations/doghouse.webp` | 1080×1080 | Mack and Pooch's red doghouse with a brown roof, a dark arched doorway and a bone sign shape over the door (no letters). |
| `constellations/ball.webp` | 1080×1080 | Mack and Pooch's big round yellow ball with a red stripe from the top left to the bottom right, glossy and bouncy. |

## Part D: Your Sky backdrop (1 picture)
| File | Size | Prompt |
|---|---|---|
| `your-sky.webp` | 1080×3240 (tall) | Style block, night look, then: A tall scroll of night sky from top to bottom in six soft bands blending into each other: deep blue, violet nebula, teal, purple, indigo, and warm gold at the bottom. Faint dust and a few soft clouds at the edges, calm in the middle. No stars brighter than dust, no objects, no text. |

## Part E: sprite sheet (1 picture)
| File | Size | Prompt |
|---|---|---|
| `sprites.webp` | 1536×256 | Style block, then: A row of six glowing game sprites on a transparent background, each centred in its own 256 px square, nothing touching: 1) a bright white star with a soft round blue-white glow; 2) the same star dimmer and pale blue (a used star); 3) a soft round blue-white halo only, no centre; 4) a violet wormhole swirl with three curling arms and a dark centre; 5) a tiny white four-point sparkle; 6) a soft round golden glow. Glows fade fully to transparent before the square's edge. |

## What Claude does when they land
1. Puts the files in `public/images/starlight/` (`constellations/`, `sky/`, `your-sky.webp`, `sprites.webp`), resized
   to the sizes above and compressed.
2. Adds their names to `ART` in `public/starlight/game.js` (`pictures`, `chapters`, `sky`, `sprites`).
3. Re-runs the smoothness test (paintings are decoded before they show, so play stays smooth) and sends phone
   screenshots.
