# Mack and Pooch's closet: painted art spec

The closet (`public/closet.js`, dialog in `public/closet-ui.js`) lets players spend Treats on a piece for Mack or
Pooch to wear. The piece shows on every painted pose: the win strip, the try-again strip, the Welcome back card, the
town and the closet itself. The pieces in `public/images/closet/` today are **stand-ins** rendered by
`tools/closet-art/standins.py`. A painted file with the same name replaces each one; no code changes.

**8 pictures in all**, one per piece. Each one is worn by both pups, so it is painted once, straight on.

## Rules for every picture

- **Style:** the painted style of Mack and Pooch (attach `public/images/companions/mack-wave.webp` and
  `pooch-wave.webp` as the reference). Soft painterly fabric with visible weave or knit, warm highlights and gentle
  shading. Not flat or vector-like.
- **Light:** soft light from the **upper left**, matching the poses. A faint contact shadow under the piece is
  welcome (30% at most), as if it rests on fur.
- **View:** straight on, as if the dog faces you. The piece wraps the neck, so the band curves down a little in the
  middle; the knot or clasp is behind the neck and does not show.
- **Leave out:** the dog, the neck, any background, text and logos.
- **Format:** webp, quality about 85, sRGB, **600 x 360 px**, transparent background (alpha).

## Framing (the same for every piece)

The code lines up one **neck line** with each pose's neck, so this must be exact:

- The neck line runs across **y = 90**, from **x = 60 to x = 540** (480 px wide), centred on **x = 300**.
- The band, collar or ribbon sits on that line: its top edge about 12 px above it, sagging about 20 px at the
  centre.
- Anything that hangs (bandana point, scarf tail, medal) hangs below the line, and stays inside the picture with
  about 15 px to spare (lowest point y 340 or higher up).
- Nothing above y = 50 except a bow tie's top lobes.

The code scales that 480 px line to each pose's neck width and turns it to the pose's tilt, so one picture fits all
six poses.

## The 8 pieces

| File | Name in the closet | Price | What to paint |
|---|---|---|---|
| `bandana-cherry.webp` | Cherry bandana | 60 | Classic cotton bandana in cherry red with small cream polka dots. The folded band across the neck line, a triangle hanging to a soft point at about y 330, two gentle folds running to the tip. |
| `bandana-ocean.webp` | Ocean bandana | 60 | The same bandana in ocean blue with small white dots. |
| `bowtie-scarlet.webp` | Scarlet bow tie | 80 | Satin bow tie in scarlet: two pleated lobes from x about 130 to 470, a round knot at the centre on the neck line, a thin matching ribbon along the neck line to each side. Satin sheen. |
| `bandana-sunflower.webp` | Sunflower plaid | 90 | Bandana in sunflower yellow plaid with rust and cream lines. Same shape as the cherry one. |
| `bowtie-polka.webp` | Polka-dot bow tie | 110 | The bow tie in leaf green with cream polka dots, cotton rather than satin. |
| `bandana-starry.webp` | Starry night bandana | 140 | Bandana in deep night blue with small gold stars and tiny white specks, like a clear night sky. |
| `scarf-cozy.webp` | Cozy striped scarf | 160 | Chunky knitted scarf in tomato red and cream stripes. A thick band across the neck line, one tail hanging from just left of centre to about y 300, with a short fringe at the end. |
| `medal-star.webp` | Gold star medal | 250 | A champion's medal: a royal blue ribbon along the neck line, a V of blue and white striped ribbon down to a polished gold disc (about 130 px across, centred near y 262) with a raised star. Bright, glinting highlight. |

## Where each piece sits (for reference)

Neck centre x, y, neck width and tilt, in the 800 x 800 painted poses (`ANCHORS` in `public/closet.js`):

| Pose | x | y | Width | Tilt |
|---|---|---|---|---|
| mack-cheer | 330 | 265 | 150 | -12 deg |
| mack-oops | 300 | 335 | 180 | 4 deg |
| mack-wave | 300 | 315 | 165 | -6 deg |
| pooch-cheer | 290 | 250 | 140 | -6 deg |
| pooch-oops | 350 | 300 | 160 | 0 deg |
| pooch-wave | 330 | 300 | 145 | 3 deg |

Pooch already wears a purple collar with an orange tag. The pieces sit on that collar.

## Swapping the art in

1. Save each painted picture over the stand-in with the same name in `public/images/closet/`.
2. Open the closet with `?closet=1` on any game page (or the home page) and check each piece on Mack and Pooch.
3. To open the closet to every player, set `CLOSET_LIVE = true` in `public/treats.js`.
