# Art replacements: painted art vs 2.5D layered art

Written Dec 10, 2026 for Gary's question: does painted art move engagement and polish enough, or is 2.5D layered
vector art good enough?

## Verdict: a hybrid

**Painted art wins where a player decides whether to tap.** That is the home cards, the share and link previews
(og images), each game's first screen, and the moments where Mack and Pooch show feeling (a win, a miss, a new
unlock). These are still images seen for a second or two, and that is where painting shows its worth. The Flow
banners and the painted pups are already the most attractive pictures in the portfolio. Painted art here should
help with first taps and shares. It will not keep players coming back by itself.

**2.5D layered art is the better choice inside the games.** Boards, tiles, mazes, pipes and backgrounds have to
animate, stay sharp at every size, change colour for themes and dark mode, and load fast on phones. Painted raster
does none of that well. The 500 Flow banners already weigh about 85 MB. Network Tycoon's 2.5D road is the
best-looking screen *in play* in the whole portfolio, and it is drawn in code.

**What brings players back is structure:** the daily loop, one shared reward, the win card and streaks
(roadmap Phase 3). Art is polish on top of that. It is not the reason players return.

So: about a dozen painted pieces where first impressions happen, and 2.5D layered art (lit, shaded, with depth and
texture, never flat icons) everywhere else.

## Status (Dec 10, 2026)

Gary delivered P1 (8 scenes), P2 (6 poses plus the repainted Paws pups) and P3 (10 Open Graph images). All are wired in
(PR #217). The two try-again poses (`mack-oops`, `pooch-oops`) are used by the shared try-again strip in
`public/treats-ui.js` (Phase 4b). The 2.5D SVG placeholders were removed; `tools/key-art/scenes.py` can still redraw them if needed.

## What was in place before (placeholders)

- `public/images/key-art/<game>.svg`: 2.5D layered scenes for tycoon, paws, match, tinker, rescue, starlight
  and tangle. They are 1600×1000, with layered hills, lighting, shading, a vignette and grain. The generator is
  `tools/key-art/scenes.py`; run `python3 tools/key-art/scenes.py` to redraw them.
- The home page game cards show these scenes, with the game icon as a small badge. Flow already uses its painted
  garden (`/flow/assets/intro-garden-v2.webp`).
- Prompts for the painted versions are in `design/art/key-art-brief.md`.

## How to swap in a painted piece

1. Save the image as WebP at the path in the table (quality 82 to 86, under 180 KB for card art).
2. On `public/index.html`, change the card's `--scene:url('/images/key-art/<game>.svg')` to `.webp`.
3. Delete the old `.svg` if nothing else uses it, run `npm run build`, and check the home page on a phone.

## Replacement list

Priority: **P1** is seen by every new player. **P2** is character and emotion. **P3** is for sharing and links.
**Keep** means stay with 2.5D or code-drawn art on purpose.

### P1: home and first screens (painted)

| # | Asset | Where it shows | Placeholder now | Size to deliver | Notes |
|---|---|---|---|---|---|
| 1 | `public/images/key-art/tycoon.webp` | Home card, Welcome back card | `key-art/tycoon.svg` (2.5D) | 1600×1000 | Van on the hill road, town lighting up. Brief row "tycoon". |
| 2 | `public/images/key-art/paws.webp` | Home card | `key-art/paws.svg` | 1600×1000 | Hedge maze, pups, three cats peeking. |
| 3 | `public/images/key-art/match.webp` | Home card, Match first screen | `key-art/match.svg` | 1600×1000 | Face-down flower cards, one matched pair. |
| 4 | `public/images/key-art/tinker.webp` | Home card | `key-art/tinker.svg` | 1600×1000 | Warm workshop with a chain reaction mid-run. |
| 5 | `public/images/key-art/rescue.webp` | Home card | `key-art/rescue.svg` | 1600×1000 | Moonlit meadow, glowing safe trail, three critters. |
| 6 | `public/images/key-art/starlight.webp` | Home card | `key-art/starlight.svg` | 1600×1000 | Night sky, glowing constellation being traced. The placeholder's foreground is the weakest, so replace this one first. |
| 7 | `public/images/key-art/tangle.webp` | Home card | `key-art/tangle.svg` | 1600×1000 | Festival lanterns on tangled strings at dusk. |
| 8 | `public/images/key-art/flow.webp` | Home card | painted `flow/assets/intro-garden-v2.webp` | 1600×1000 | Optional. The current painted garden already works. |
| 9 | `public/images/key-art/daily.webp` | Daily Puzzle Pack banner on home | CSS gradient + icons | 1600×600 | Mack and Pooch at a desk with a stack of six puzzle cards and a sunrise. |

### P2: Mack and Pooch with feeling (painted, transparent background)

| # | Asset | Where it shows | Placeholder now | Size to deliver | Notes |
|---|---|---|---|---|---|
| 10 | `public/images/companions/mack-cheer.webp`, `pooch-cheer.webp` | Shared win card (Phase 3) | Sticker SVGs `companions/mack.svg`, `pooch.svg` | 800×800 each, transparent | Jumping, tail up. |
| 11 | `public/images/companions/mack-oops.webp`, `pooch-oops.webp` | Miss or out-of-time cards | Same sticker SVGs | 800×800 each, transparent | Ears down, kind look ("try again" mood). |
| 12 | `public/images/companions/mack-wave.webp`, `pooch-wave.webp` | Welcome back card, first screens | Same sticker SVGs | 800×800 each, transparent | Waving paw. |
| 13 | `public/images/dog-tan.webp`, `dog-dark.webp` (repaint at 2x) | Paws home screen | Current 420×384 painted pups | 840×768 | Same pose, sharper on big phones. |

The `companions/*-rig.svg` files that blink and move in Tycoon stay as they are (see **Keep**). Painted stills are
for cards, not for animation.

### P3: sharing and links (painted, built from P1 art)

| # | Asset | Where it shows | Placeholder now | Size to deliver | Notes |
|---|---|---|---|---|---|
| 14 | `public/og/<game>.jpg` × 9 (home, tycoon, flow, paws, match, rescue, starlight, tangle, tinker) | Link previews in messages and social posts | Current og images | 1200×630 JPG | Crop of the P1 scene plus the game name. These can be made in code from the P1 art, so no extra painting is needed. |
| 15 | `public/og/daily.jpg` | Daily Pack share link | none | 1200×630 JPG | From art #9. |

### Keep: 2.5D or code-drawn on purpose

| Area | Why it stays |
|---|---|
| Network Tycoon road and depot (`tycoon-src/modules/drive.js`) | Already the best in-play look. It animates and has to react to the game. |
| Great Flow pipes, tiles and water | Rotate, animate and recolour. The painted banners already frame each level. |
| Paws maze, tiles, treats and boosts | The maze changes every run, and it needs to stay crisp at small sizes. |
| Match card faces and backs | Themes recolour them, and dark mode needs them. |
| Tinker parts and board | Parts move in the physics run. |
| Rescue board and number clues | Readability comes first. |
| Starlight stars and lines; Tangle lanterns and strings | Drawn live as the player traces or drags. |
| Game icons (`images/game-icons.svg`) | Small badges on top of the scene art. They are not the main art. |
| Mack and Pooch rigs (`companions/*-rig.svg`) | They blink and move. |

Inside the games, the next step is **richer** 2.5D work, not painting: light from one side, soft shadows under
pieces, texture on boards, and gentle depth parallax. That is roadmap Phase 4 (one visual system).

## Count

- Painted pieces needed: 9 scenes (one is optional), plus 6 Mack and Pooch poses, plus 2 repainted pups =
  **about 17 images**.
- The 10 og images are made in code from those, so they need no extra painting.

## Starlight Star Puzzles

Each solved Star Puzzle shows its constellation painted in code on a canvas (`paintArt` in
`public/starlight/js/puzzle-ui.js`). To use painted art instead: save a square image (1080 px or larger) as
`public/images/starlight/constellations/<puzzle id>.webp` and add the id to `PAINTED` in
`public/starlight/js/puzzles.js`. Ids: tent, kite, bow, house, fish, sailboat, star, rocket, envelope, paw. Wild sky
puzzles (`wild-<n>`) are generated and keep the code art.

## Starlight Sky Atlas

Each finished Atlas region shows a Mack and Pooch constellation painted in code (`public/starlight/js/atlas.js`
figures, drawn by `js/star-painter.js`). To use painted art for one: save a square image with transparent edges
(1080 px or larger) as `public/images/starlight/atlas/<region id>.webp` and add the id to `PAINTED` in `atlas.js`.
Region ids and figures: harbor (Pooch), aurora (Mack), desert (Mack's Bone), garden (Pooch's Kite), coast (The
Doghouse), pupstars (Mack and Pooch's Ball).
