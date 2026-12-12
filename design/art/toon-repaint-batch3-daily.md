# New look repaint, batch 3: Daily Puzzle Pack (12 pictures)

The Daily Pack screen is rebuilt in code in the home screen's look (town backdrop, candy buttons, ribbon banner, each
puzzle shown as its painted town house). Code can't paint these three things, so they need pictures:

1. **The Daily Pack key art** (1 picture). The banner picture `public/images/key-art/daily.webp` is still in the older
   soft painterly style, and it also shows on the home screen's Daily button.
2. **Player avatars** (10 pictures). Players pick one of ten animals; today they are emoji, which clash with the
   painted look and change from phone to phone.
3. **The gold star trophy** (1 picture). The "all puzzles solved" award is a gold star drawn in CSS; a painted
   trophy would match the medals and houses.

## How to work
- **Paste the style block** from batch 1 at the start of every prompt (same block as `toon-repaint-batch2-dogs.md`).
- **Push to** `art/p3-og-painted-previews` in a folder `toon-daily/`, named as listed. I crop, scale and wire them in.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## 1. Key art: `daily.webp` (wide, about 2400 x 900)
Attach today's `public/images/key-art/daily.webp` (for the scene) and `toon-test/mack-cheer.webp` +
`toon-test/pooch-cheer.webp` (for the dogs).
> Mack (black, tan and white) and Pooch (golden tan, purple collar) sit side by side at a wooden table at sunrise,
> paws on the table, grinning, with six glossy puzzle cards fanned out in front of them: a flower card, a gear card,
> a pipe card, a pawprint card, a lantern card and a leaf card. Warm cosy room, a big window behind them with rolling
> green hills and a soft sunrise. Keep the middle of the bottom edge calm (a ribbon banner sits there). Wide banner
> framing, dogs centred.

## 2. Avatars: `avatar-<id>.webp` (square, 512 x 512, transparent background)
One friendly animal head and shoulders per picture, facing the viewer, big shiny eyes, centred, filling about 80% of
the square, so it reads inside a small circle. Use the same lighting for all ten so they look like one set.

| File | Line to add |
|---|---|
| `avatar-fox.webp` | A cheerful orange fox with a white chest and a little green scarf. |
| `avatar-frog.webp` | A bright green frog with a big smile and pink cheeks. |
| `avatar-owl.webp` | A round brown owl with big golden eyes and tiny ear tufts. |
| `avatar-bee.webp` | A fuzzy yellow and black bumblebee with small shiny wings. |
| `avatar-rabbit.webp` | A soft white rabbit with long pink-lined ears. |
| `avatar-otter.webp` | A brown otter with whiskers, holding a small pebble. |
| `avatar-bear.webp` | A cuddly brown bear cub with a cream muzzle. |
| `avatar-penguin.webp` | A little penguin with an orange beak and a blue bobble hat. |
| `avatar-hedgehog.webp` | A hedgehog with soft brown spikes and a cream face. |
| `avatar-raccoon.webp` | A raccoon with a striped tail curled up beside its face and a black eye mask. |

## 3. Trophy: `trophy-star.webp` (square, 1024 x 1024, transparent background)
> A big glossy gold star trophy on a small round wooden base with a red ribbon, sparkling, with a pawprint embossed
> in the middle of the star. Centred, nothing else in the picture.

## Optional later
- The 16 "practice pups" rivals on the leaderboard (Luna Steps, Starling, and so on) are emoji too. They can keep them
  for now; a second avatar batch can cover them.
