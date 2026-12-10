# Key art brief: one painted scene per game

Purpose: the home page cards, the Welcome back card and each game's first screen get a rich painted scene instead of a
small vector icon (Gary's rule: no light vector work; art at the highest level the code can reach). Code can't paint
this level of art, so these scenes are made with an image model and dropped into the repo. The code side is ready to
take them.

## Style anchor (match these files)

- Painting style: `public/flow/assets/banners/*.webp`: luminous, storybook-fantasy digital painting, soft golden
  light, saturated but gentle colour, lots of small detail (flowers, water sparkle, depth haze), no hard outlines.
- Mack and Pooch, painted: `public/flow/assets/mack-intro-v2.webp` and `pooch-intro-v2.webp`.
  - **Mack:** black-and-tan mixed-breed dog, cream chest and paws, tan eyebrows and muzzle, floppy ears, happy open
    mouth with pink tongue.
  - **Pooch:** slim fawn/tan dog, darker brown muzzle, big soft ears, purple collar with a round orange tag.
- The cats (Paws): `public/paws/images/cat-*.webp`.

## Common rules for every scene

- Size: **1600 × 1000 px** (16:10), exported as PNG or high-quality WebP. Keep the main subject in the middle 70% so
  the card can crop to 4:3 on phones and 16:9 on desktop.
- Leave the **bottom-left third calm** (sky, grass or soft blur): the game name sits there on the card.
- No text, letters, logos or UI in the image.
- Mack and Pooch appear in every scene (small is fine), always the same two dogs as above.
- Daytime light for most games; Starlight Tracer and Twinkle Tangle can be dusk or night with warm lights.

## Prompts (paste one per image)

Start every prompt with: *"Luminous storybook fantasy digital painting, soft golden light, rich detail, gentle
saturated colours, depth and atmosphere, no text. Two friendly cartoon-realistic dogs: Mack, a black-and-tan mixed
breed with cream chest and floppy ears, and Pooch, a slim fawn dog with a dark brown muzzle and a purple collar with
an orange tag."*

| File to save as | Game | Scene |
| --- | --- | --- |
| `public/images/key-art/tycoon.webp` | Network Tycoon | A small cheerful seaside town at golden hour seen from a hill road; a white service van with a teal stripe drives toward it, Mack and Pooch grinning out of the windows; homes in the town glowing with warm window light as if just connected; a few utility poles and a tiny cell tower; hills and sea behind. |
| `public/images/key-art/flow.webp` | Great Flow Expedition | Use banner art as-is (crop `level-001.webp`) or paint: a sunlit storybook garden with a stone fountain, glowing turquoise water running through copper pipes across the lawn, Mack and Pooch watching the water arrive. |
| `public/images/key-art/paws.webp` | Pawprint Pursuit | A hedge-maze backyard seen from above at an angle, Mack and Pooch dashing along a path collecting bone-shaped biscuits, three mischievous cats (grey, black fluffy, black sleek) peeking around hedges; playful motion. |
| `public/images/key-art/match.webp` | Match Garden | A lush flower garden table at sunrise with large face-down cards with a flower pattern, two flipped to show matching sunflowers; Pooch nosing a card over, Mack watching with a paw raised; butterflies, dew sparkle. |
| `public/images/key-art/rescue.webp` | Critter Rescue | A moonlit meadow at blue hour with a glowing stepping-stone trail through tall grass, fireflies, a small lantern gate at the far end; a fox kit, a bunny and an owlet following Mack and Pooch along the safe path. |
| `public/images/key-art/starlight.webp` | Starlight Tracer | A calm hilltop under a deep starry sky; a bright constellation being traced in glowing light lines across the sky; Mack and Pooch sitting on a blanket watching, a soft aurora at the horizon. |
| `public/images/key-art/tangle.webp` | Twinkle Tangle | A spring festival street at dusk with strings of paper lanterns crossing between cottages and cherry trees; one string tangled; Mack and Pooch with festival flowers on their collars, Pooch tugging a lantern string. |
| `public/images/key-art/tinker.webp` | Tinker Factory | A warm wooden workshop bench with a marble run of brass springs, ramps, gears and a little bell; a glass marble mid-air; Mack in a tiny tool apron, Pooch watching the marble; afternoon light through a window, dust motes. |
| `public/images/key-art/daily.webp` | Daily Puzzle Pack | A cosy morning breakfast nook; a gift box open with six small glowing puzzle tokens (a card, a gear, a pipe, a paw, a lantern, a leaf); Mack and Pooch peeking over the table edge, excited. |

## After the images are in

Drop the files in `public/images/key-art/` (PNG or WebP; Claude converts them to WebP and AVIF at the sizes the cards need) and
ask Claude to wire them in. Until a game has its file, its card keeps today's look.
