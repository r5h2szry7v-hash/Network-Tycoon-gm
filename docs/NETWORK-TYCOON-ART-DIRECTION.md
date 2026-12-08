# Network Tycoon: art direction (the Drive screen and everything that follows it)

Status: adopted 2026-12-02 (Gary approved the 2.5D drive prototype and asked for this to be the reference).
Applies to: the road (Drive screen) first, then the Depot, cards and future painted assets.
Prototype reference: the standalone "Drive Scene Prototype" artifact; the in-game version lives in
`tycoon-src/modules/drive.js`.

When a choice is not covered here, pick the option that keeps the screen **calm, warm and readable at
phone size**, and add the decision to this file.

---

## 1. The feeling we are after

- **A storybook road trip, not a dashboard.** The player rides behind their service truck through a
  little toy-like town. Watching the town grow is the reward; decisions come as forks and gentle markers.
- **Casual but meaningful.** Motion is constant but soft. Nothing flashes, shakes hard or demands a tap
  unless the player chose to act.
- **Diorama, not realism.** Simple confident shapes, soft light, a clear time of day, distance haze.
  Detail goes where the eye lands (the truck, Mack and Pooch, the nearest neighborhood), not everywhere.
- **Family friendly, general audience.** Friendly faces, rounded forms, warm colors, no grit.

Three words to test any new piece against: **warm, clear, alive.**

---

## 2. Camera and format

| Item | Rule |
| --- | --- |
| Orientation | Portrait first, designed at **390 × 844 CSS px** (iPhone 14/15/16 class). Must still read at 360 px wide. |
| Projection | Pseudo-3D "chase cam" (2.5D). A segmented road recedes to a single vanishing point; sprites are flat cards that scale with distance. No real 3D models. |
| Horizon | **40%** of the scene height from the top of the scene canvas. Sky above, world below. |
| Truck position | Bottom of the truck sits at **84–85%** of the scene height, centered on its lane. |
| Field of view | 100° horizontal; camera height 900 world units; road half-width 380 units (two lanes). |
| Draw distance | 240 road segments of 200 units each, faded with exponential haze. |
| Pixel density | Canvas is rendered at `min(2, devicePixelRatio)`. Never more than 2×. |
| Depth cue | Buildings show the **side face that turns toward the vanishing point** (extruded wall and roof). This is the single most important 2.5D trick; every building type must have it. |
| Safe areas | Respect `env(safe-area-inset-*)`. Nothing important in the top 64 px of the scene (header shadow) or behind the bottom tray. |

### Layering order (back to front)

1. Sky gradient, stars, sun or moon, clouds
2. Far range (blue mountains, always hazy)
3. Near layer by district: rolling hills, a city skyline, or open fields
4. Road segments and ground bands, far to near
5. Roadside sprites (buildings, trees, poles), far to near, interleaved with the road so hills hide what is behind them
6. The player's truck, with Mack and Pooch
7. Sprites closer than the truck
8. Light pass (additive glows: windows, lamps, tail lights, collectibles)
9. Vignette
10. Screen-space feedback (bursts, floating "+N", flying icons)
11. HTML overlays (header, ribbons, cards, tray) — always crisp HTML, never baked into the canvas

---

## 3. Color

### 3.1 Principles

- **The sky sets the palette.** All world colors are multiplied by an ambient tint and mixed toward the
  horizon color with distance (haze). Never hard-code a "night version" of an object; let the light do it.
- Saturated but not neon. Midtones dominate; pure white and pure black are reserved (white for lines and
  highlights, near-black only inside outlines).
- One accent per job: **teal** means "connected / good / your company", **gold** means "reward",
  **red-coral** means "needs attention", **blue** means "protection / shield".

### 3.2 Core accents

| Role | Hex | Use |
| --- | --- | --- |
| Company teal | `#22CBB6` (deep `#1D9E75`, stripe `#18BEAC`) | Connected homes glow, truck stripe, selected choices, progress |
| Reward gold | `#FFC94A` (light `#FFD36B`) | Coins, wrenches, "+$" text, lit progress bars |
| Attention coral | `#E24B4A` (soft `#D1495B`) | Outages, alerts, rival color default |
| Shield blue | `#4C9FFF` (deep `#2A6FE0`) | Marketing shields, protective aura |
| Ink (outlines) | `#4B3A2F` | The only outline color (see 4.2) |
| Glass HUD | `rgba(12,18,34,.42)` + 12 px blur, 1 px `rgba(255,255,255,.16)` border | In-scene overlay pills and sheets |

### 3.3 Sky by time of day

Each month is one day: week 1 is morning, week 4 turns to dusk and night (see `artPhaseAt`).

| Time | Sky top | Horizon | World tint (R,G,B multipliers) |
| --- | --- | --- | --- |
| Night | `#080C22` | `#1A2046` | 0.42, 0.46, 0.66 |
| Dawn | `#3E62AC` | `#FCAA7A` | warm: G × 0.86, B × 0.72 |
| Morning / day | `#2E82E4` | `#B0DCF8` | 1, 1, 1 |
| Late afternoon | `#3C80D6` | `#CADCEC` | 1, 1, 1 |
| Sunset | `#42428E` | `#FF8E5E` | warm: G × 0.86, B × 0.72 |
| Dusk | `#1E1E52` | `#724872` | blending to night |

Haze color = horizon color mixed 12% toward the sky top.

### 3.4 Ground and road by district

Ground alternates two tones in bands (every 3 segments; farmland every 7) to sell speed.

| District look | Ground A / B | Curb or shoulder | Road A / B | Center line |
| --- | --- | --- | --- | --- |
| Suburb (homes, new development) | `#78BA58` / `#6DAF50` | `#D8D6CE` / `#C2C0BA` | `#5C606C` / `#626672` | Yellow `#F7CE58` dashed |
| Town center (apartments, shops) | `#B8B6B0` / `#ACAAA5` (sidewalk) | `#E2E2E6` / `#C8C8D0` | `#464A56` / `#4C505C` | White dashed |
| Farmland (rural) | `#98BA54` / `#CEB862` (crop bands) | `#BA9E72` / `#AC9066` (dirt) | `#706A62` / `#76706A` | White dashed, no edge lines |

Seasons shift the ground and foliage, never the road:

| Season | Ground shift | Foliage |
| --- | --- | --- |
| Spring | +6% lighter, a touch greener | `#8CC77A` with pink blossom `#F6B8CB` |
| Summer | as listed above | `#5EA85A`, `#8FCF6C` |
| Autumn | toward `#D9C48C` | `#E0913A`, `#C95F32` |
| Winter | snow `#EEF2F5` / `#E2E8EC` | `#A7B9AE`, snow caps `#FFFFFF` on roofs and trees |

### 3.5 Buildings

- Walls: warm pastels `#FFF2DC #FDE0C8 #E2F0E2 #EBE3F5 #FFF1B8 #DCEBF5 #F9D6D0`.
- Roofs (suburb): `#D8694A #C45B44 #5F7EA8 #4F9A86 #B8674A`; apartments `#6F7F99`; shops `#3D8F9F`; barns `#8A5A2B` roof, `#B2382E` walls.
- Towers: `#7C9AC4 #B4765E #CCBC98 #707A90 #96ACAC #D6CCBE`.
- Side faces are the wall color × 0.62–0.72; the roof plane facing the vanishing point is the roof × 1.15.
- **Not yet connected or in an outage**: desaturate 70% toward `#CDC7BB`, no lit windows, no teal glow.

---

## 4. Shape language

### 4.1 World (no outlines)

- Flat-shaded shapes with **one soft gradient for light** (light from upper left by day).
- Every building = facade + side face toward the vanishing point + roof plane. Trees = trunk + 3–4
  overlapping round canopies with a radial light; pines = stacked triangles with a darker right half.
- Ground shadows are soft ellipses offset away from the light, fading with haze and at night.
- Corners are slightly rounded where a shape is small enough to read as a toy (windows, doors, signs).
- Detail budget: windows and doors only when the building is wider than ~14 px on screen; no window
  grid below ~24 px.

### 4.2 Outlines: characters, collectibles and tappable things only (Gary's decision)

- **Mack, Pooch, the townsfolk portraits, collectibles (wrenches, shields, sparkles, coins) and anything
  the player can tap** carry an outline in Ink `#4B3A2F`, roughly 2.5–4% of the object's height.
- The world never gets outlines. This contrast is what makes characters and interactive things pop.
- HUD pills and in-scene labels use a soft border (1 px white at 16% or a darker shade of the fill) instead
  of an ink outline.

---

## 5. Light and atmosphere

- **Haze**: fog factor `min(0.94, (n/240)^1.55 × 1.06)` toward the haze color, where n is the segment
  distance. Far objects lose contrast first; this is what makes the scene look deep.
- **Night is lit, not just dark.** Windows (warm `#FFCE82` to `#FFEEC4`), streetlamps (`#FFD28C` pools on
  the ground), shop fronts, tail lights (`#FF2832`), headlight beam (`#FFE8B4`, 42% at the truck fading
  out), teal "connected" dots and blinking red tower lights glow through an **additive light pass**.
  Cap: 180 glows per frame.
- Fireflies in suburbs and farmland at night; stars twinkle; the moon has two or three soft craters.
- **Weather** comes from the game state: grey clouds gather before a Speed Wave; an overcast tint and rain
  streaks while one is under way.
- A light vignette always (`rgba(0,0,20,.22)` at the edge, up to .50 at night).

---

## 6. Motion and feedback

Motion must be **soft, readable and purposeful**. Every looping motion pauses or stops completely when the
game's reduced-motion setting is on (`shouldReduceMotion()`; players may also choose to ignore the device
setting, as in every game in the portfolio).

| Thing | Motion |
| --- | --- |
| Road | Continuous scroll; band and dash rhythm show speed. Curves and hills come from smooth noise, never sharp. |
| Truck | Gentle two-frequency bob, small jolt on a pickup, leans 2–4° into curves. |
| Clouds | Slow drift plus parallax against the road's curves (far layers move less). |
| Collectibles | Float and bob; spin on the vertical axis; a glow disc on the ground beneath. |
| Pickup feedback | Sparkle burst + ring + floating label ("+3 Wrenches" stacks into one label), the icon flies to its counter in a curved arc, the counter bounces. A short haptic tick where supported. |
| Connected homes | Teal ripple rings and a rising "+$12" over the house; a coin flies to the cash counter. |
| District change | "Now entering …" title fades in for about 3 s; the near background layer cross-fades over 2 s. |
| Shake | Max 3 px for 0.18 s, never under reduced motion. |

Easing: `cubic-bezier(.2,1.1,.3,1)` for things arriving, `ease-in-out` (smoothstep) for loops, springy
overshoot only for celebrations.

---

## 7. Mack and Pooch

- **Source art**: `/images/companions/mack*.svg` and `pooch*.svg` (vector, built by
  `tools/companion-art/build.py`; see `docs/COMPANION-ASSET-PIPELINE.md`). Bold ink outline, cartoon cel
  shading, "paws over the edge" pose, friendly proportions (the original trace, no puppy reshaping).
  These are the character style anchor for every future character.
- **Mack** (black, tan points): the steady observer. He notices risks: outages, rivals, choices waiting.
- **Pooch** (beige, collar with orange tag): the upbeat guide. She celebrates progress and finds.
- **Placement on the road**: they ride at the back of whichever vehicle the player drives, peeking out of
  the rear window or over the tailgate, **paws resting on the sill**. Mack on the left, Pooch on the right.
- **Breathing (always on)**: a squish anchored at the paws, like the portfolio intro splash.
  Mack: 1.9 s period, height +2.8%, width −1.2%. Pooch: 1.35 s period, the same amounts. They never breathe
  in sync.
- **Blinking (always on)**: every 2.8–6 s, sometimes a double blink, using the eyes-closed frame. Off while
  dozing and under reduced motion.
- **Reactions** (whole-image transforms until layered art exists):

| Reaction | Motion | Triggered by |
| --- | --- | --- |
| Hop | 0.55 s jump with squash on take-off and landing | Pooch: a find, a week with new neighbors. Both: a neighborhood comes online |
| Bounce | two quick hops | Both: a road picked at the yearly fork |
| Wiggle | side-to-side rotation, ±7°, decaying | Both: month milestones and highlights |
| Tilt | head-tilt 10° held 1.6 s, toward the event's side | Both: the yearly fork appears. Mack: a choice waiting nearby |
| Look | slide 3 units toward the event's side | Mack: a rival van or billboard comes into view |
| Duck | sinks 25% below the sill for 1.4 s | Pooch: a rival comes near. Both: cash goes below zero, an outage comes into view |
| Lean | small rotation into curves | Always, with the road |

- **Future layered art** (when available): separate head, ears, eyes (blink), mouth/tongue and paws, same
  anchor (bottom center at the paws), the part IDs in the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`.
  The road code reads the same reaction names, so the layered version can replace the whole-image version
  without new events.

---

## 8. Vehicles (rear views)

All six Garage vehicles exist as rear views drawn in code with no outline (they are world objects), in
a 100-unit-wide coordinate box, anchored at the bottom center (ground contact).

| Vehicle | Rear-view recipe | Where the dogs ride |
| --- | --- | --- |
| Bucket Truck | White utility body, teal side stripes, yellow boom with orange bucket above | Over the open tailgate |
| Old Faithful (pickup) | Teal cab and bed, cream bumper | Over the tailgate, big and close |
| Fiber Van | White, blue stripes, ladder and orange spool on the roof, two rear windows | One dog per rear window |
| Cable Rig | Brown flatbed with a giant orange cable reel | On the back edge of the flatbed, in front of the reel |
| Spark EV | Rounded white and mint hatch, teal glow underneath at night | In the big rear glass |
| Mobile HQ | Navy bus, yellow stripes, satellite dish | In the rear window |

The company logo (emoji) sits on the vehicle's back. Tail lights always glow a little and fully at night.

---

## 9. Neighborhoods on the road

| Neighborhood type | Look | Night |
| --- | --- | --- |
| Suburb | 3 houses (gable fronts, garages, chimneys), picket fence, trees | Lit windows by share of connected homes |
| New development | 2–3 houses; a crane and cones until connected | Same |
| Apartments | 2 mid-rise towers with window grids, water tank | Lit window grid |
| Shops (business) | 2 storefronts with striped awnings and sign bands | Glowing shop fronts |
| Farmland | Barn, silo, crop field, hay bales | Barn loft light |

- **Connected share** shows as lit windows (night) and teal roof dots (day and night).
- **Status** is told with small HTML-style pills above the neighborhood (crews at work, outage, grumpy,
  wants more speed, needs a choice, now online), and the name sign with a progress bar at the roadside.
  Sign colors: served `#145A4C`, building `#854F0B`, not served `#5F5E5A`.
- **Rivals**: a billboard on posts by the road and their van parked on the shoulder, in the rival's color.

---

## 10. HUD and text on the road

- HTML for all text. In-canvas labels use the game's font stack and are clamped to **12–22 px**.
- Text never sits on the sky or the road without its own pill or shadow.
- Numbers use tabular figures. Use plain, playful wording (no industry jargon), as in the rest of the game.
- Touch targets: 44 px minimum.

---

## 11. Performance budget (phones)

- 60 fps target, 30 fps floor on a mid-range phone. Everything is drawn each frame procedurally, so keep
  per-sprite work small: skip details below the sizes in 4.1, cap glows at 180, cap particles at about 120.
- No image decoding during play except the two dog WebPs (and future sprite sheets, preloaded).
- DPR capped at 2.

---

## 12. Future painted or high-resolution assets

When replacing code-drawn pieces with illustrated ones (illustrator or AI tools):

- **Style**: match the dogs: bold ink outline `#4B3A2F` for characters and collectibles; **world pieces
  without outlines**, flat cel shading with one soft gradient, light from the upper left.
- **Format**: transparent WebP, 2× the largest on-screen size (e.g. a house shown at most 180 px wide →
  360 px source), sRGB, no baked shadows (the renderer draws them), no baked lighting beyond the
  upper-left key light.
- **Anchor**: bottom center at ground contact. Facade art and side-face art delivered separately for
  buildings, so the renderer can keep extruding toward the vanishing point.
- **Night**: no separate night art. Supply an optional "lights" layer (windows, signs) as a second WebP.
- **Consistency**: one style reference sheet per set; generate or paint whole sets together; check every
  new piece next to Mack and Pooch at phone size before it ships.

---

## 13. Do and don't

Do: let the sky color everything · keep characters outlined and the world soft · show cause and effect
(a connected home glows, a coin flies) · use haze for depth · keep the truck and dogs the clearest thing on
screen.

Don't: add hard shadows or black outlines to the world · flash or shake for anything routine · put text
straight on the sky or the road · use emoji as scenery (emoji are fine inside labels) · let night become
unreadable.

## 14. Open items

- Road-scene font: the road uses the game's system font stack today. The prototype used Fredoka; switching
  the whole game is a separate decision.
- Landmarks (parks, plazas) from the Depot map are not yet drawn on the 2.5D road.
- Depot, stop scenes, cards, Journal, recap and home get the art pack next (section 15).

## 15. The art pack (Dec 2026)

The richer "storybook" layer lives in `tycoon-src/modules/art/` and loads **after the first frame**, so the
first visit stays the same size:

- `drive.js` imports `./art/pack.js` from an idle callback once the road has drawn, then calls
  `install(api)` with live getters for the canvas, time, sky and helpers. Until it arrives, and if it ever
  fails, the core road draws exactly as before.
- `modules.json` lists these files under `lazy`: they are hashed and precached like the rest, but get no
  `modulepreload`. `scripts/size-budgets.json` gives Tycoon a first-visit limit (`first`) as well as the total.
- `art/rig.js` draws the rigged Mack and Pooch (`public/images/companions/*-rig.svg`, copied and minified from
  `design/companions/*-rigged.svg` by `tools/companion-art/build.py`). It splits each SVG into layers by part,
  rasterizes them once per size, and poses each part every frame: lids blink, ears twitch and trail in the wind,
  pupils wander and turn toward events, the tongue pants and Pooch's tag swings on a spring.
- `art/pack.js` adds the look: soft shaded clouds, lit tree crowns with leafy highlights, a gentle breeze,
  chimney smoke, sunlit roof edges and window glints, sun rays and a horizon bloom at the golden hours, birds,
  a far balloon in summer, shooting stars at night, and seasonal motes (petals, seeds, leaves, snow).
- The vehicles get the same finish through hooks in `dvRear`: light and shade across each body panel, a rim of
  light, glass reflections, chrome on the bumper, tires whose tread rolls, a slight body bounce on the springs
  and a small exhaust puff (the EV's light bar sweeps instead). The bucket truck's lift is drawn as a real aerial
  lift: a turntable, a yellow lower boom with its hydraulic ram, an elbow, a white insulated upper boom and a
  fiberglass bucket that hangs level from its pivot and sways with the road. The rival's van gets the panel
  light and a glass reflection.
- `art/depot.js` (imported by the pack) dresses the Depot. The yard's garage gets light across the wall, a
  sheen on the closed door, a workbench and pegboard under a hanging lamp in the open bay, a flag and a dish with
  a blinking light on the roof, a glossy sign and icicles in winter; out front sit the dogs' bed and water bowl and
  a couple of cones. The yard loads the pack itself, so it gets the sky, birds and motes even before the road.
- The isometric map (`drawMap` in `app.js`) is dressed after it draws: each tile sits on a little diorama of
  soil with sunlight across its top, trees sway (`.world-tree`), water flows, cloud shadows drift over and now
  and then a few birds cross. The added shapes ignore the pointer, and their CSS motion stops under reduced motion.
- The Garage's top-down vehicles get light across their panels, a glint on the glass and, for the bucket truck,
  a proper lift seen from above: turntable, folded booms with an elbow and an open bucket.
- `art/home.js` puts a live mini road scene in the home screen's hero: the player's own vehicle, season and
  shop theme driving past trees, houses and poles, lit by the real local time of day. It runs only while home is
  showing; under reduced motion it draws one still frame. Tapping it makes the dogs react. With no save it keeps
  the plain hero art.
- Each stop sheet opens with a picture of the place (`dyPaintLot` in `depot-look.js`, the same lot painter the
  Depot uses), fading into the sheet behind the speaker's face.
- `art/paper.js` gives the cards a storybook paper finish: warm paper with a faint grain and a lifted shadow on
  the stop sheet, road cards, recap and Journal; ribbon tabs on Journal headings; Journal postcards with a wavy
  edge, a dashed border and a paw stamp; recap months as ticket stubs. It changes only colors, shadows and
  decorations, never sizes, and has light and dark versions.
- Everything moving stops under reduced motion. If frames run slower than about 26 ms for 2 seconds the pack
  switches to `lite` and drops the motes and extras.
