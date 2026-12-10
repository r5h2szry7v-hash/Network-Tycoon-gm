# Mack and Pooch's town: painted art spec

The home page town (`public/town.js`) is drawn in code for now. This spec lists the painted pictures that replace
it cleanly. The code places the pictures, swaps in the lit version of each building as the player progresses, and
adds what stays in code: Mack and Pooch (the painted wave poses we already have), the three street lamps, window
glow, fireflies, the name signs and the tap targets.

**20 pictures in all:** 4 backdrops and 16 buildings (8 games, each with lights off and lights on).

## Rules for every picture

- **Style:** the painted storybook style of the existing key art (attach `public/images/key-art/tinker.webp` or
  `rescue.webp` as the reference). Soft painterly brushwork, gentle texture, rich but calm colour.
- **Light:** the sun (day) or the moon (night) is on the **right**. Right-facing walls are lit, front walls are in
  soft shade, and shadows fall to the **front-left**.
- **View:** a slight 3/4 view from the front-left, looking a little down. The right side wall of each building is
  visible.
- **Leave out:**
  - text, letters, numbers and logos;
  - people;
  - Mack and Pooch (the code adds them);
  - street lamps in the square (the code adds them).
- **Format:** webp, quality about 82, sRGB, exactly the pixel size given. Buildings need a transparent background
  (alpha); backdrops do not.

## 1. Backdrops: 4 pictures

The town has two layouts: **wide** for tablets and desktop, and **tall** for phones. Each layout needs a day and a
night backdrop. Paint the day one first, then make the night one from it so everything lines up.

| File | Size | Use |
|---|---|---|
| `public/images/town/backdrop-wide-day.webp` | 2400 × 1280 | wide, light mode |
| `public/images/town/backdrop-wide-night.webp` | 2400 × 1280 | wide, dark mode |
| `public/images/town/backdrop-tall-day.webp` | 1200 × 1640 | phone, light mode |
| `public/images/town/backdrop-tall-night.webp` | 1200 × 1640 | phone, dark mode |

**What to paint:** an empty, cosy town square with no buildings. Sky at the top, then a grassy hill with trees and a
few tiny far-off rooftops along the back, then a warm cobblestone square to the bottom edge. A wider stone path runs
from the middle of the hill down to the bottom centre. Day is golden evening light with a low sun on the right.
Night is a deep blue sky with stars and a full moon on the right.

**Where things go.** Buildings stand on these ground lines, so keep each line as flat ground: grass along the hill
line, cobbles in the square. All positions are in the picture's own pixels, measured from the top-left corner.

Wide (2400 × 1280):
- **Hill line, y = 600:** four small buildings stand here at x 80–410, 500–837, 1580–1937 and 2000–2348. Keep the
  sky above them open; the tallest reaches the top edge.
- **Mack and Pooch:** they stand on the hill line between x 900 and 1500, centred at x 1200. Keep that patch as clear
  grass.
- **Front line, y = 1152:** four larger buildings stand here at x 52–485, 644–1103, 1248–1704 and 1840–2287. Their
  roofs reach up to about y 600.
- **Lamps:** the code adds three at x 608, 1206 and 1802, standing on y 1164.
- **Horizon:** the hill ridge sits about y 480–560. The sun or moon is about x 1970, y 350.

Tall (1200 × 1640):
- **Hill line, y = 520:** three buildings at x 36–286, 444–699 and 840–1110. The middle one is tall and reaches
  about y 60.
- **Middle line, y = 1040:** two buildings at x 28–330 and 800–1117.
- **Mack and Pooch:** they stand at x 340–860 with their feet at y 940.
- **Lamps:** the code adds two at x 444 and 760, standing on y 1170.
- **Front line, y = 1580:** three buildings at x 16–349, 410–762 and 808–1152.
- **Horizon:** the hill ridge sits about y 330–400. The sun or moon is about x 980, y 240.

## 2. Buildings: 16 pictures

Each building is its own picture:
- **Canvas:** 1024 × 1536, transparent background.
- **Width:** the building, including its visible right side wall, spans **x 102 to 922** (820 px wide). Roof
  overhangs and small props may go a little past this, but stay inside the canvas.
- **Ground line:** the bottom of the front wall touches **y = 1480**. Include a soft contact shadow on the ground,
  falling to the front-left. Paint nothing else below y 1480 except that shadow.
- **Top:** keep the top of the building (mast, chimney, dome) at or below y 40.
- **Two states.** Paint the "off" picture first, then make the "on" one from it so every edge lines up exactly:
  - `-off`: windows dark (dusky glass with a faint reflection), door lamp off, no glow.
  - `-on`: the same picture, with warm golden light glowing from every window and the porch lamp lit, plus a soft
    glow spilling onto the wall around them. Nothing else changes.
- **Files:** `public/images/town/<game>-off.webp` and `public/images/town/<game>-on.webp`.

| Game | `<game>` | Building | About how tall (front bottom to top) |
|---|---|---|---|
| Network Tycoon | `tycoon` | A four-storey red-brick office with rows of arched windows, a flat roof and a small radio mast with signal rings. Feels like the town's busy hub. | 1400 px (tallest) |
| Great Flow Expedition | `flow` | A cream stucco house with a flat teal roof and a wooden water tower on stilts on top, a little pipe running down the side wall. | 980 px |
| Pawprint Pursuit | `paws` | A golden-yellow cottage with a steep red tile roof, a round paw-print window in the gable and a dog-bone door knocker. | 850 px |
| Match Garden | `match` | A soft pink garden shop with a green roof, a striped pink-and-white awning, and flower boxes full of blooms under the windows. | 800 px |
| Critter Rescue | `rescue` | A log ranger cabin with a mossy green roof, a lantern by the door and a small wooden fence with a leaf sign. | 840 px |
| Starlight Tracer | `starlight` | A small pale-blue observatory: a square base with a big silver dome on top, an open slit, and a brass telescope pointing at the sky. | 960 px |
| Twinkle Tangle | `tangle` | A purple festival hall with a tall gold roof and a gold star on the peak, strings of coloured bulbs along the roof edge (unlit in `-off`, glowing in `-on`). | 940 px |
| Tinker Factory | `tinker` | A sage-green workshop with a brown roof, a brick chimney and a big brass gear mounted on the gable. | 800 px |

**Doors and signs:** give each building one clear front door at the centre of the front wall. Don't paint a name
sign: the code adds the name chip below each building.

## 3. Checklist before handing over

- [ ] 4 backdrops at the exact sizes above, with the ground lines where listed.
- [ ] 16 buildings at 1024 × 1536 with transparent backgrounds, standing on y 1480, spanning x 102–922.
- [ ] `-off` and `-on` pairs line up exactly; only the lights differ.
- [ ] Light from the right in every picture. No text, people, dogs or street lamps.
- [ ] Files are named exactly as listed and pushed to a branch, in `public/images/town/`.

## 4. What I do when the files land

1. Set `PAINTED = true` in `public/town.js` and list the 20 files in `scripts/build-precache.py`.
2. Check alignment in both layouts, light and dark, at phone and desktop sizes, and send screenshots.
3. Keep the code-drawn town as the fallback while a picture is still loading.
