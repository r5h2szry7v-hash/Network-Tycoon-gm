# Art batch 15: Match Garden card backs (16 styles)

Match Garden (`/match/`) is a memory card game: players flip two cards at a time to find pairs. The back of every card
is the same picture, and it is on screen the whole round. Card games on the App Store let players pick a card back
style and collect more as they play. This batch turns Match Garden's card backs into a collection.

Today there is one painted back (batch 14, `toon-match/card-back.webp`: a glossy violet tile with a cream daisy in a
diamond) and 14 colour tints of it that players buy with biscuits. This batch replaces the tints with **16 painted
styles**, each with its own picture in the middle and its own colours. Two are free; the rest unlock as players clear
levels, then cost biscuits.

## How the styles unlock (biscuit economics)
A Match level pays 10 biscuits the first time it is cleared, so a player who has cleared 20 levels has earned about 200
biscuits from Match alone (more from the other games). Each style opens at a level, then costs about 8 biscuits per
level of that gate, so a player can buy roughly every other style they reach by playing Match, and every one if they
also play the other games. The last few are long goals. Biscuits already spent on the old tints carry over: each old
tint owned becomes the new style in the same price order, free.

| # | Style | Opens at level | Price |
|---|---|---|---|
| 1 | Garden Daisy | start | free |
| 2 | Sunny Sunflower | 2 | free |
| 3 | Strawberry Patch | 3 | 30 |
| 4 | Mint Leaf | 5 | 45 |
| 5 | Honeycomb | 7 | 60 |
| 6 | Seashell Shore | 10 | 80 |
| 7 | Acorn Woods | 12 | 100 |
| 8 | Paw Prints | 15 | 120 |
| 9 | Candy Swirl | 18 | 150 |
| 10 | Biscuit Tin | 21 | 180 |
| 11 | Starry Night | 25 | 220 |
| 12 | Rainbow Kite | 30 | 260 |
| 13 | Frosty Snowflake | 35 | 300 |
| 14 | Autumn Lantern | 40 | 350 |
| 15 | Aurora Lights | 50 | 420 |
| 16 | Golden Crown | 60 | 500 |

## How to work
- **Edit, don't redraw.** Attach **`toon-match/card-back.webp`** (batch 14) to every prompt and ask for an edit that keeps
  the card's exact outline, size, rounded corners, bevelled border and shine, and changes only the colours and the
  emblem in the middle. All 16 must be the same shape, so they line up on the board.
- **Paste the style block**, then the card prompt, then the shared ending.
- **Push to** `art/p3-og-painted-previews` as `toon-match/backs/<file>`, or drop them in the chat. WebP or PNG, 512×560
  with a transparent background outside the corners. Close sizes are fine: Claude scales them.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic and candy, a bright key light from the upper left,
> soft ambient occlusion, a thick soft dark outline, clean and readable at small sizes. Friendly and cheerful. No text,
> no letters, no numbers, no logos.

### Shared ending
> The same card as the attached picture: exactly the same outline, size, rounded corners, raised bevelled border, glossy
> shine on the top left and soft inner shadow. A single raised emblem centred in a soft diamond in the middle, filling
> about half the card. Seen straight on. Transparent background outside the card's corners.

## The 16 card backs
| File | Card colours | Emblem in the middle |
|---|---|---|
| `garden-daisy.webp` | (already done: batch 14 `card-back.webp`; no new painting needed) | cream daisy |
| `sunny-sunflower.webp` | warm golden yellow face, orange border | a big glossy sunflower with a brown seed centre |
| `strawberry-patch.webp` | strawberry red face with tiny cream seed dots, pink border | a shiny strawberry with green leaves |
| `mint-leaf.webp` | fresh mint green face, darker green border | two glossy mint leaves crossed, a dew drop on one |
| `honeycomb.webp` | honey amber face with a faint hexagon pattern, brown border | a round honey pot with a drip of honey |
| `seashell-shore.webp` | sea blue face with soft white wave lines, sandy border | a pink and cream spiral seashell |
| `acorn-woods.webp` | forest green face with a faint leaf pattern, wood-brown border | a chunky acorn with a cap |
| `paw-prints.webp` | warm tan face with a faint pattern of small paw prints, chocolate border | a big glossy dog paw print, the bean pads pink |
| `candy-swirl.webp` | pink and white peppermint swirl face, cherry red border | a round swirl lollipop on a short stick |
| `biscuit-tin.webp` | navy blue tin face with a gold rim, like a cookie tin lid | a golden bone-shaped dog biscuit with three dots linked by thin lines like a little network (attach `images/brand/biscuit-whole.webp`) |
| `starry-night.webp` | deep indigo face with tiny gold stars, gold border | a glowing crescent moon with a small star beside it |
| `rainbow-kite.webp` | sky blue face with a soft rainbow arc across the top, white border | a diamond kite in rainbow colours with a curly tail |
| `frosty-snowflake.webp` | icy pale blue face with frost sparkles, silver border | a big crystal snowflake that shines |
| `autumn-lantern.webp` | pumpkin orange face with falling maple leaves, deep red-brown border | a round glowing paper lantern, warm light inside |
| `aurora-lights.webp` | night teal face with green and violet aurora ribbons, dark teal border | a glowing four-point star in aurora colours |
| `golden-crown.webp` | rich royal purple face with a gold filigree pattern, thick shiny gold border | a small jewelled golden crown with a ruby |

## Checks before pushing
- All 16 have exactly the same outline and size as `card-back.webp`: put two side by side and their edges match.
- The emblem reads at 70 px wide (the size of a card on a phone); keep it one simple shape.
- Each style is easy to tell apart from the others by colour alone: no two share a main colour.
- The middle of the card is not white or cream (the card front is cream; the back must look clearly different).
- No text or numbers.

## What Claude does when it lands
1. Scales each file to 280×306 and puts it in `public/match/art/backs/` (stand-ins with the same names show until then:
   tints of the daisy back, so the game works today).
2. Nothing else: the styles, prices and level gates are already in the game (`BACKS` in `public/match/index.html`).
3. Sends phone screenshots of the card back picker and a board in a few styles.
