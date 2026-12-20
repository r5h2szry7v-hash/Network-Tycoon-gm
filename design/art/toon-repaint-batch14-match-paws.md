# Art batch 14: Match Garden and Pawprint Pursuit

These are the last two games that still play on code drawings and emoji (audit of Dec 20 2026, phone shots in project
files `art-gaps-2026-12-20/`). Everything else on the site already has your toon paintings.

- **Match Garden** (`/match/`): the cards are flat purple tiles with a drawn flower, the card fronts are emoji (20 decks
  of about 20 emoji each), the cheerleader is an emoji, the helper buttons are emoji, and the garden strip above the
  board is the old storybook painting.
- **Pawprint Pursuit** (`/paws/`): the maze hedges and floors are CSS colour, the bones, toys, keys and door are small
  vector drawings, the five Doghouse pups are SVG drawings, and the three cats are paintings from before the new look
  (Flow, Tycoon and the Daily Pack use those cats too).

Paint **Part A (Match)** and **Part B (Paws)** first: that is everything a new player sees in both games. **Part C** is
the next four Match decks and the cheerleaders, for when you have time. The rest of the Match decks come later, one small
brief at a time; Word Pairs, Number Pairs and Shapes & Symbols stay as lettering.

## How to work
- **Paste the style block** at the start of every prompt, then the picture's own prompt, then the shared ending.
- **Style reference:** attach **`toon-tinker/bowl.webp`** (batch 10) for
  objects and **`toon-polish/` Tangle backdrop** (batch 7, `spring-backdrop.webp`) for scenes. After your first finished
  piece in each part, attach that one instead so the set matches itself.
- **Sheets save you time.** Wherever a row says *sheet*, ask for **9 objects in an even 3×3 grid** on a plain flat white
  background, each centred in its own square with clear space around it, none touching. Claude cuts them apart, removes
  the white and names the files. If a sheet comes back with one bad object, regenerate only that one alone.
- **Push to** `art/p3-og-painted-previews` in folders `toon-match/` and `toon-paws/`, named as listed, or drop them in
  the chat. WebP or PNG. Close sizes are fine: Claude crops and scales.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic, varnished wood and candy, a bright key light from the
> upper right, a warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no numbers, no logos.

### Shared ending for single objects
> A single object alone, centred, facing the viewer. Transparent background, no shadow on the ground, no other objects.

### Shared ending for sheets
> Nine separate objects arranged in an even 3 by 3 grid on a plain flat pure white background, each centred in its own
> square with generous empty space around it, all the same size and the same lighting, none touching or overlapping,
> no shadows on the ground.

## Part A: Match Garden (first look, 33 pictures in 8 prompts)

Card faces are seen at about 70 px on a phone, so each object must read from its silhouette and colour alone: one
object, big and simple, no scene around it.

| File | Size | Prompt (style block, then this, then the ending) |
|---|---|---|
| `card-back.webp` | 512×560 | A glossy rounded card back like a candy tile: deep violet with a lighter lilac bevelled border, a raised cream daisy emblem in the middle inside a soft diamond, a bright shine on the top left corner. Seen straight on, filling the picture, rounded corners, transparent outside the corners. |
| `card-front.webp` | 512×560 | The same card shape turned over: a creamy white glossy face with a thin golden bevelled border and a faint soft vignette, completely empty in the middle (the game puts the picture there). Seen straight on, filling the picture. |
| `garden/sheet-1.webp` | sheet, 1536×1536 | Sheet: a yellow lemon, a red strawberry, a white daisy, a sunflower, a pair of red cherries, a pink tulip, a halved green kiwi, a little bunch of blueberries, a slice of watermelon. |
| `garden/sheet-2.webp` | sheet, 1536×1536 | Sheet: an orange, a pink cherry blossom flower, a bunch of purple grapes, a peach, a green pear, a halved avocado, a red rose, a pineapple, a red hibiscus flower. |
| `garden/sheet-3.webp` | sheet, 1536×1536 | Sheet: an orange carrot with leaves, a green apple, a tiny green seedling sprout in a pinch of soil, a round pale green melon, a shiny red apple, a red mushroom with white spots, a yellow wildflower bunch, and two empty squares (leave them blank). |
| `helper-hint.webp`, `helper-peek.webp`, `helper-time.webp` | sheet, 1536×512 (3 in a row) | Three separate objects in a row on plain white: a glowing yellow light bulb; a pair of big friendly cartoon eyes peeking over a card edge; a sand timer with pink sand and a small green plus sign beside it. |
| `garden-bed.webp` | 1600×400, no transparency | A wide, low cartoon flower bed seen from the front at eye level: rich dark soil with rounded clumps of flowers in pink, yellow, lilac and orange, a few big leaves, small toy-like stones along the front edge, a soft blue sky with one round cloud at the top. Busy at the bottom, calm at the top. |
| `key-art-match.webp` | 1600×900, no transparency | Mack (the black-and-tan dog, attach `images/companions/mack-cheer.webp`) and Pooch (the tan pup, attach `pooch-cheer.webp`) at a round garden table covered in glossy violet flip cards, Pooch nosing one card over to show a sunflower, Mack cheering. Sunny garden behind, flowers at the edges. Leave the right third calmer for a title. |

## Part B: Pawprint Pursuit (31 pictures in 10 prompts)

The maze is seen **from straight above**. A board cell is about 33 px on a phone, so floors and walls must be calm
textures, and objects must read as a silhouette at that size.

### The board: floors and walls (seamless tiles)
Each tile must **repeat seamlessly on all four sides** (the left edge continues into the right edge, the top into the
bottom), seen from directly above, evenly lit, with no single big feature. Claude adds the raised edges and shadows of
the walls in code. Make the Night pair by editing the Backyard pair, every edge unchanged.

| File | Size | Prompt (style block, then this) |
|---|---|---|
| `floor-backyard.webp` | 512×512 | A seamless top-down tile of short, soft, sunny cartoon lawn: light fresh green with gentle darker tufts and a few tiny white clover flowers. |
| `wall-backyard.webp` | 512×512 | A seamless top-down tile of the top of a clipped garden hedge: dense rounded leafy clumps in rich green, glossy, lit from the top right. |
| `floor-kitchen.webp` | 512×512 | A seamless top-down tile of a cartoon kitchen floor: big cream and butter-yellow checker tiles with soft rounded edges and a light shine. (Four tiles across.) |
| `wall-kitchen.webp` | 512×512 | A seamless top-down tile of a warm honey-wood kitchen counter top with soft wood grain and a light varnish shine. |
| `floor-park.webp` | 512×512 | A seamless top-down tile of a sandy park path: soft warm beige with tiny rounded pebbles and a few fallen petals. |
| `wall-park.webp` | 512×512 | A seamless top-down tile of a flowering bush top: round green leafy clumps with small pink and white blossoms. |
| `floor-rooftops.webp` | 512×512 | A seamless top-down tile of rounded terracotta roof tiles in soft orange rows. |
| `wall-rooftops.webp` | 512×512 | A seamless top-down tile of the top of a red brick chimney wall: rounded glossy bricks with cream mortar. |
| `floor-night.webp` | 512×512 | The Backyard lawn at night: cool blue moonlight, deep teal-green, a few tiny glowing fireflies. (Edit `floor-backyard.webp`.) |
| `wall-night.webp` | 512×512 | The Backyard hedge at night: deep blue-green, moonlit tops, soft glow along the leaf edges. (Edit `wall-backyard.webp`.) |

### The pieces (objects seen from a three-quarter top view, slightly from above)
| File | Size | Prompt |
|---|---|---|
| `items/sheet-1.webp` | sheet, 1536×1536 | Sheet: a golden dog biscuit bone; a brown teddy bear squeaky toy with a red bow; a shiny gold bell with a red ribbon; a big gold key; a yellow lightning bolt (speed boost) glowing; a yellow rubber duck; a red horseshoe magnet with silver tips; a woven wicker toy basket; a small red-roofed wooden doghouse. |
| `items/sheet-2.webp` | sheet, 1536×1536 | Sheet: a gold padlock; a closed round-topped wooden door with a small closed dog flap; the same door with the dog flap swung open and warm light inside; a blue bucket splashing water; a glowing green paw print; and four empty squares (leave them blank). |

### The cats and pups (portraits, three-quarter view, whole body, sitting, facing the viewer)
Attach `images/dog-tan.webp` (Pooch) as the style reference so they match the dogs.

| File | Size | Prompt (style block, then this, then the single-object ending) |
|---|---|---|
| `cat-kitty.webp` | 512×512 | Kitty, a sleek black cat with big green eyes and a sly happy grin, tail curled up. |
| `cat-kitn.webp` | 512×512 | Kit'n, a very fluffy black cat with round amber eyes and a proud fluffy chest. |
| `cat-westley.webp` | 512×512 | Westley, a dignified grey tabby cat with half-closed eyes, looking pleased with himself. |
| `pup-waffles.webp` | 512×512 | Waffles, a beagle puppy, tan, white and black, long floppy ears, wagging. |
| `pup-dottie.webp` | 512×512 | Dottie, a dalmatian puppy, white with black spots, one ear flipped up. |
| `pup-nugget.webp` | 512×512 | Nugget, a corgi puppy, orange and white, big ears, short legs, big smile. |
| `pup-snowball.webp` | 512×512 | Snowball, a husky puppy, grey and white, bright blue eyes, fluffy tail. |
| `pup-marshmallow.webp` | 512×512 | Marshmallow, a tiny white Pomeranian puppy, a round cloud of fluff, tongue out. |
| `key-art-paws.webp` | 1600×900, no transparency | Mack and Pooch (attach `mack-cheer.webp` and `pooch-cheer.webp`) running happily along a garden hedge maze path, golden bones on the path, a sleek black cat peeking over the hedge. Seen a little from above. Leave the right third calmer for a title. |

Keep **no collar** on the pups and cats: the Doghouse bandanas and collars are drawn on top by the game.

## Part C: Match, the next four decks and the cheerleaders (11 prompts, later)
Same sheet rules as Part A. Each pair in a sheet must look clearly different from the others in its deck.

| File | Sheet contents |
|---|---|
| `ocean/sheet-1.webp` | a blue whale, a striped tropical fish, a purple octopus, a red crab, a dolphin, a spiral seashell, a pink jellyfish, a friendly shark, a green sea turtle |
| `ocean/sheet-2.webp` | a grey seal, a squid, a branch of pink coral, a puffed-up pufferfish, a red lobster, a little blue fish, a curling wave, an anchor, a tiny palm island |
| `ocean/sheet-3.webp` | a pink shrimp, an otter floating on its back holding a shell, then seven empty squares |
| `woodland/sheet-1.webp` | a fox, a brown bear, an owl, a squirrel with an acorn, a deer, a hedgehog, a bunny, a raccoon, a green frog |
| `woodland/sheet-2.webp` | a blue butterfly, a bee, a ladybug, a snail, a green caterpillar, a small lizard, a little blue bird, a bat, a grey wolf |
| `woodland/sheet-3.webp` | a panda, a koala, then seven empty squares |
| `treats/sheet-1.webp` | a pink frosted doughnut, a cupcake, an ice cream cone, a chocolate chip cookie, a slice of strawberry cake, a swirl lollipop, a wrapped candy, a chocolate bar, a pretzel |
| `treats/sheet-2.webp` | a waffle, a honey pot, a croissant, a wobbly caramel pudding, three dango on a stick, a cup of shaved ice, a stack of pancakes, a bucket of popcorn, a bubble tea |
| `treats/sheet-3.webp` | an ice cream sundae, a slice of pie, then seven empty squares |
| `weather/sheet-1.webp` | a rainbow, a smiling sun, a gold crescent moon, a gold star, a white cloud, a rain cloud, a snowflake, a lightning bolt, a little tornado |
| `weather/sheet-2.webp` | a sun peeking from behind a cloud, a sun shower cloud with rain and sun, a purple galaxy swirl, a comet, a shooting star, a fog bank, a gust of wind swirl, a sleepy crescent moon with a face, a ringed planet (the deck's sunflower and wave reuse the Garden and Ocean paintings) |
| `cheer/sheet-1.webp` | head-and-shoulders portraits, smiling at the viewer: a fox, a frog, a panda, a white cat, a penguin, a unicorn, a brown bear cub, a koala, a purple octopus |
| `cheer/sheet-2.webp` | the same kind of portraits: a butterfly, a turtle, a bumblebee, an owl with round glasses, a green baby dinosaur, a bunny, a raccoon, a blue whale, a yellow chick |
| `cheer/sheet-3.webp` | a tiger cub, an otter, then seven empty squares |

## Checks before pushing
- **Match faces:** each object fills about 70% of its square and reads at thumbnail size; no two in one deck share a
  colour and shape (the two moons, the two apples and the two suns must look clearly different).
- **Card back and front** are exactly the same shape and size.
- **Paws tiles:** put two copies side by side and two stacked: no visible seam, no single big feature that makes a
  repeat obvious. Floors are lighter and calmer than walls, so a path always reads.
- **Paws pieces** read as a silhouette at 33 px; bone, key and bell are all gold, so keep their shapes very different.
- **Cats and pups** wear no collar, sit facing the viewer and sit inside the square with a little space around them.
- No text anywhere.

## What Claude does when it lands
1. Cuts the sheets apart, removes the white, trims, resizes (2× of their on-screen size) and compresses.
2. **Match:** card faces become pictures in place of the emoji for each painted deck (emoji stay for decks not yet
   painted); the card back art is tinted per card-back theme you can buy, so all 15 themes keep working; the painted
   cheerleader replaces the emoji and bounces on a win, droops on a miss (in place of the 🥳 and 😢 faces); helper
   buttons get their icons; the garden strip uses the new bed (it still saturates as you win levels).
3. **Paws:** each zone's floor and walls use the tiles; the pieces replace the vector sprites (the code drawing stays
   as the fallback until each picture loads); the new cats replace the old ones everywhere they show (Paws, Flow, Tycoon
   companions, Daily Pack leaderboard); the Doghouse pups get their paintings with their bandanas on top.
4. New key art goes on the home games list, town signs and the link previews for both games.
5. Sends phone (390×844) and desktop screenshots, light and dark, before merging.
