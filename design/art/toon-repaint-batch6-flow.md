# New look repaint, batch 6: Great Flow (17 pictures, plus 10 optional)

**Status (Dec 14):** all 27 pieces plus the menu picture landed on `art/p3-og-painted-previews` `toon-flow/` (7db7cd4) and
are wired in from `public/flow/assets/toon/` (regions 720 x 1080, ground 192, icons 128, start and finish 256). The
500 level banners and their guidelines doc are gone.

Great Flow shows a painted banner above the board for each of its 500 levels, in the older storybook style. Gary chose
(Dec 14) to replace them with **10 region backdrops**, one per 50 levels, that fill the screen behind the board, the way
Critter Rescue's worlds work. The board, pipes and water stay drawn in code (glossy pipes, glowing water, juice); these
pictures drop in by name.

**Two sittings:** Part A (10 backdrops) is the big visual change. Part B (7 pieces) replaces the start, the finish,
the helper buttons and the menu picture. Part C is optional.

## How to work
- **Paste the style block** (below, the same as batches 1 to 5) at the start of every prompt.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-flow/`, named exactly as listed. I crop, scale and wire
  them in; no code change is needed on your side.
- **Transparent background** for Part B. Backdrops and ground tiles are opaque.
- **Keep the set consistent:** after the first backdrop you like, attach it as a reference for the other nine
  ("same style, same lighting, same level of detail").

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

---

## Part A: ten region backdrops (1024 x 1536, portrait, opaque)
The board sits over the middle of the picture, so **keep the centre calm and soft** (open water, sky, lawn) and put the
detail at the top and bottom edges. Water should appear in every scene: this is a game about bringing water home.
Shared prompt ending for all ten: *Portrait scene, seen from a little above. Calm, soft, low-detail centre; detail
and landmarks at the top and bottom edges. No characters, no people, no animals.*

- `region-01-gardens.webp` (levels 1 to 50): *a sunny flower garden with a round stone fountain at the bottom,
  hedges and flower beds, trimmed lawn in the middle, a few fluffy clouds and a garden gate at the top.*
- `region-02-harbor.webp` (51 to 100): *a cheerful seaside harbor, a red-and-white lighthouse at the top, wooden docks
  and little boats at the bottom, calm turquoise water in the middle.*
- `region-03-marsh.webp` (101 to 150): *a twilight marsh, glowing fireflies, lily pads and cattails at the bottom, a big
  soft moon at the top, still violet-blue water in the middle.*
- `region-04-mill.webp` (151 to 200): *an old wooden water mill with a big turning waterwheel at the top, copper pipes
  and valves along the bottom, a calm millpond in the middle, autumn trees.*
- `region-05-clouds.webp` (201 to 250): *floating sky islands with waterfalls pouring off their edges into soft clouds,
  a rainbow at the top, pastel sky in the middle.*
- `region-06-caverns.webp` (251 to 300): *a cosy crystal cave, glowing amber and teal crystals at the top and bottom,
  a smooth underground pool in the middle, warm lantern light.*
- `region-07-jungle.webp` (301 to 350): *a lush jungle lagoon, a tall waterfall and big leaves at the top, ferns and
  pink flowers at the bottom, clear green-blue water in the middle.*
- `region-08-icefalls.webp` (351 to 400): *frozen waterfalls and snowy pines at the top, icy blue pools and snowdrifts
  at the bottom, a smooth frozen lake in the middle, light snowfall.*
- `region-09-canyon.webp` (401 to 450): *a warm red-rock canyon with a river winding through, cliffs and arches at the
  top, cactus and smooth stones at the bottom, a soft rainbow mist in the middle.*
- `region-10-crown.webp` (451 to 500, the finale): *a grand palace of fountains at dusk, golden domes and arcs of water
  at the top, glowing pools and steps at the bottom, a gentle aurora in a deep blue sky in the middle.*

## Part B: start, finish, helpers and menu (7 pictures)
### B1. The start and the finish (768 x 768 each, transparent)
The board tints them for coloured-water levels, so keep them mostly neutral stone and gold with clear water.
- `source-spring.webp`: *a small round stone well, seen from a little above, clear water bubbling up and over its rim,
  a few splashes. Object only, centred.*
- `goal-bud.webp`: *a small terracotta flower pot with one closed flower bud drooping a little, thirsty, dry soil.
  Object only, centred.*
- `goal-bloom.webp`: edit `goal-bud.webp`: *Same pot, every edge unchanged. The bud has burst open into a big bright
  flower, standing tall, the soil wet and shiny, a few sparkles and water drops around it.*

### B2. Four helper buttons (512 x 512 each, transparent)
*An icon only, centred, filling about 80% of the picture.*
- `icon-bulb.webp` (show one right pipe): *a glowing yellow light bulb with a warm shine.*
- `icon-life.webp` (extra heart): *a glossy red heart with a small green plus badge.*
- `icon-pressure.webp` (test the water without losing a heart): *a round brass pressure gauge with a blue water drop on
  its face.*
- `icon-freeze.webp` (stop the clock): *a pale blue stopwatch encased in a block of ice, a few frost sparkles.*

### B3. The menu picture (1536 x 1024, landscape, opaque)
- `menu-hero.webp`: *the region 1 flower garden: a big round stone fountain in the centre with water arcing high and
  sparkling, flower beds and hedges around it, blue sky. Room at the bottom left and right for two small dogs (added
  in code, not in the picture).*

## Part C (optional): ground tiles (512 x 512, square, opaque, top-down)
The empty squares of the board, one per region. *Seen straight from above, filling the whole square edge to edge, a
soft rounded bevel at the border, low detail so pipes beside them stay easy to see.* Name them `ground-01.webp` to
`ground-10.webp`, matching the regions: lawn, sand and shells, lily-pad water, wooden planks, cloud, smooth cave stone,
moss, snow, red sand, gold-and-blue mosaic tiles.

---

## Not needed
- **The pipes, water and board frame:** drawn in code with gloss, outlines and juice, so every skin in the Garden shop
  keeps working.
- **Mack and Pooch:** the new-look poses from batch 2 are reused.
- **The 500 old level banners:** they go once the backdrops land, which also makes the game a lot smaller to download.
