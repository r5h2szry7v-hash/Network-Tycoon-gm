# New look repaint, batch 1: the town (18 pictures)

Gary approved the full repaint on Dec 12 2026 after the style test (`toon-test/` on `art/p3-og-painted-previews`).
This batch repaints the home page town. The Match cottage from the test is already done, so this batch is
**7 buildings × 2 (lights off and on) + 4 backdrops = 18 pictures**.

## How to work
- **Paste the style block** at the start of every prompt.
- **Attach `toon-test/match-off.webp` as the reference picture** to every building prompt, so all eight buildings look
  like one set.
- **Make each "on" picture by editing its "off" picture**, the same way as the test.
- **Sizes:**
  - Buildings: 1024 × 1536, transparent background.
  - Backdrops: as listed below, with no transparency.
  - Close is fine. Claude crops, scales and lines everything up in code (the test cottage needed this too), so you
    don't need to hit exact pixel positions.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-town/`, named as listed.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## Buildings (14 pictures)

### The shared ending for every building prompt
> A single building standing alone, centred, filling most of the picture's width. Slight 3/4 view from the
> front-left, looking a little down, with the right side wall visible. One clear front door in the centre of the front
> wall. The windows are dark with a faint sky reflection. A soft contact shadow under it. Nothing else around it: no
> ground, no sky, no people, no animals. Match the attached reference picture's style, outline, gloss and lighting
> exactly.

### The shared "on" edit for every building
> Same picture, every edge unchanged. Turn the lights on: warm glowing yellow windows, the lamp by the door lit, and a
> soft warm glow on the walls near the windows. Nothing else changes.

### One line per building (put it between the style block and the ending)

| Files | Building |
|---|---|
| `tycoon-off.webp`, `tycoon-on.webp` | A tall four-storey red-brick office tower, the tallest building in town, with rows of arched windows with white frames, a flat roof with a little railing, and a small radio mast on top with two glowing signal rings. A busy, important town hub. (For "on", also light the mast's signal rings.) |
| `flow-off.webp`, `flow-on.webp` | A cream two-storey house with a flat teal roof and a round wooden water tower on stilts on the roof, a shiny blue pipe running down the side wall into a little fountain basin by the door. |
| `paws-off.webp`, `paws-on.webp` | A golden-yellow cottage with a steep red tile roof, a round paw-print window in the gable, a dog-bone-shaped door knocker and a little dog bowl by the step. |
| `rescue-off.webp`, `rescue-on.webp` | A chunky log ranger cabin with a mossy green roof, a lantern hanging by the door, and a short wooden fence with a leaf-shaped sign (no writing on it). |
| `starlight-off.webp`, `starlight-on.webp` | A small pale-blue observatory: a square base with a big shiny silver dome on top, an open slit in the dome, and a brass telescope pointing up at the sky. |
| `tangle-off.webp`, `tangle-on.webp` | A purple festival hall with a tall pointed gold roof, a big gold star on the peak, and strings of coloured bulbs along the roof edges, unlit. (For "on", also light the bulb strings in bright colours and make the star glow.) |
| `tinker-off.webp`, `tinker-on.webp` | A sage-green workshop with a brown roof, a brick chimney with a puff of steam, and a big shiny brass gear mounted on the front gable, plus a couple of smaller gears and a spring by the door. |

## Backdrops (4 pictures)
Make the day one first, then turn it into the night one by editing it, so everything lines up.

**Wide day, `backdrop-wide-day.webp` (2400 × 1280, or the nearest wide size):**
> [Style block] A cheerful empty town square with no buildings, as a wide game background. At the top, a bright blue
> sky with big puffy cartoon clouds and a bright sun on the right. In the middle, rounded green hills with chunky
> round trees and a few tiny far-off rooftops along the back. A wide light stone path winds from the middle of the
> hills down to the bottom centre. The bottom third is a warm, clean cobblestone square. Keep a broad flat strip of
> grass across the middle and a flat open cobblestone area across the bottom, both empty, because buildings will be
> placed there. Smooth, glossy, toy-like and bright. No buildings in the foreground, no people, no animals, no lamps.

**Wide night, `backdrop-wide-night.webp`:** edit the day picture:
> Same picture, every shape unchanged. Make it a calm, friendly night: a deep blue sky with twinkling stars, a big
> glowing full moon where the sun was, soft blue moonlight on the hills and cobbles, and a few fireflies. Keep it
> bright enough to read clearly, not dark or scary.

**Tall day, `backdrop-tall-day.webp` (1200 × 1640, or the nearest tall size):**
> [Style block] The same cheerful empty town square as the attached wide picture, recomposed as a tall phone
> background: sky and sun at the top quarter, green hills with round trees below that, a stone path winding down the
> middle, and cobblestones filling the bottom half. Keep wide flat empty strips of grass and cobblestone, because
> buildings will be placed in three rows. No buildings in the foreground, no people, no animals, no lamps.
> (Attach `backdrop-wide-day.webp`.)

**Tall night, `backdrop-tall-night.webp`:** use the same night edit as the wide one, applied to the tall day picture.

## When the files land
Claude checks every picture for style match, transparency and the off/on pairs. Then Claude fits each building to the
town grid, swaps the files into `public/images/town/` (same names, so no code change beyond fitting), and sends
side-by-side phone and desktop screenshots, day and night, before merging.

## Later batches (prompts come when this one lands)
- **Batch 2, Mack and Pooch:** the wave and oops poses for each dog (cheer is done), plus the two home dogs, `dog-dark`
  and `dog-tan`. About 6 pictures.
- **Batch 3, game key art:** the 8 game cards, which are also the badges on the road. 8 pictures.
- **Batch 4, rewards and closet:** the 8 closet pieces. The new bone and star from the test go in with batch 1.
- **Batch 5, the road finale:** the Grand Festival scene and the Town Hero badge.
