# Art batch 17: key art, link previews and leaderboard faces

The Dec 20 art audit left two gaps:

- **Old storybook key art.** Five game pictures were painted on Dec 10, before the toon look, and the Network Tycoon 2
  scene (Dec 17) was painted in the same way: soft painterly light, realistic dog fur, muted colour. They show on the home "All games" list, the town signs, the Daily Pack banner, the
  Critter Rescue board backdrop and the link previews people see when a game is shared. Two of them also show games
  that changed since: Starlight shows the old tracing game, and Tinker shows the old workbench.
- **Emoji on the Daily leaderboard.** The rivals and guests next to your score are emoji (🦊 🐸 🦔 🌙 🍁 …), and Mack and
  Pooch use old flat drawings.

Match Garden and Pawprint Pursuit already have new toon key art from batch 14 (`toon-match/key-art-match.webp`,
`toon-paws/key-art-paws.webp`). **They are the style target for every scene in this batch.**

**Part A** is the six scenes (paint first: every visitor sees them). **Part B** is five small portraits and icons for
the leaderboard. Claude covers the rest of the leaderboard with paintings you already made.

## How to work
- **Paste the style block** at the start of every prompt, then the picture's prompt, then the shared ending for its
  part.
- **Attach as references:** `toon-match/key-art-match.webp` for the look, plus the Mack and Pooch poses
  `images/companions/mack-cheer.webp` and `pooch-cheer.webp`, so the dogs are the same dogs everywhere. Each row names
  one more file from that game to attach, so the scene shows the game as it is now.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-key-art/`, named as listed, or drop them in the chat.
  WebP or PNG. Close sizes are fine: Claude crops and scales.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic, varnished wood and candy, a bright key light from the
> upper right, a warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around each shape,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no numbers, no logos.

## Part A: six game scenes

### Shared ending for scenes
> Mack is the black-and-tan dog and Pooch is the tan pup, exactly as in the attached poses, drawn in the same glossy toon
> style as the rest of the picture. Wide landscape picture, full bleed, no border. Keep the right third calmer (simple
> sky or soft background) so a title can sit there. No text anywhere.

The picture is cut three ways: a 16:9 link preview, a small rounded thumbnail on the games list, and a square-ish town
sign. So keep **both dogs and the game's main object in the middle half**, and nothing important near the edges.

| File | Size | Also attach | Prompt (style block, then this, then the shared ending) |
|---|---|---|---|
| `tycoon2.webp` | 1600×1000 | `toon-nt2/depot.webp` and `toon-nt2/house-a-on.webp` | Dusk over a little hillside town of glossy toy cottages. Mack holds a glowing cable plug up to the last dark cottage while Pooch sits on top of a small Depot tower with blinking antennas. A bright line of light runs from the tower past the other cottages, and every cottage it passes has warm glowing windows. Soft pink and gold sky. |
| `rescue.webp` | 1600×1000 | `images/rescue/world-autumn.webp` and two critters (`critter-fox.webp`, `critter-hedgehog.webp`) | A sunny meadow trail of round stepping-stone tiles winding toward a cosy little den. Mack sniffs a clue tile while Pooch leads a happy line of small critters (a fox cub, a hedgehog, a bunny, an owlet) along the safe path. A small red danger flag pokes out of one tile off to the side. The middle and bottom of the picture are calm, open grass (the game also uses this picture as a darkened board backdrop). |
| `starlight.webp` | 1600×1000 | `images/starlight/your-sky.webp` | A deep blue starry night over soft hills. Mack and Pooch sit on a picnic blanket, and Pooch traces a glowing line in the air with a paw: one unbroken bright path joining big chunky glowing stars into the shape of a kite. A comet streaks past, and a small swirling purple wormhole glows in the sky. Warm lantern beside them. |
| `tangle.webp` | 1600×1000 | `tangle/art/spring-backdrop.webp` | A spring garden festival at twilight with a gazebo and a fountain. Strings of glowing fairy lights in pink, gold and blue cross over each other in a playful knot between the trees; Pooch tugs one strand loose with his mouth while Mack untwists another with his paws. Lanterns and cherry blossoms. |
| `tinker.webp` | 1600×1000 | `tinker2/art/bg-garage.webp` and `tinker2/art/ramp.webp` | A side view of a sunny garage workshop. A playful chain-reaction machine runs across the picture: a glossy ball rolls down a wooden ramp, bounces off a spring, tips a seesaw and knocks a biscuit into a bowl. Mack in a tool apron watches proudly with a wrench; Pooch waits at the end with his mouth open to catch the biscuit. |
| `daily.webp` | 1600×600 | none | A cosy breakfast nook in morning light. Mack and Pooch sit at the table behind a fan of seven glossy puzzle cards, each showing one game's small object: a flower card, a gear, a paw print, a water drop, a leaf, a star and a fairy light. A calendar page on the wall (blank, no numbers) and a mug of cocoa. Very wide: both dogs in the left half; the right half is calm. |

### Not in this batch
- **Great Flow** already has toon art (`flow/assets/toon/menu-hero.webp`): Claude builds its link preview from that.
- **The original Network Tycoon** is retired, so its old picture stays as it is.
- **The home page link preview** is a collage: Claude rebuilds it from the new scenes.

## Part B: leaderboard faces (one sheet)

Claude uses your Match Garden cheerleader portraits for the fox, frog, owl, bee, bunny, otter, bear, penguin and
raccoon rivals. It uses Match card faces for most guest icons (moon, bolt, fern, cloud, pebble, rocket, strawberry,
butterfly, acorn, star, fish, owl, waffle and sunflower), and the toon cats for Kitty, Kit'n and Westley. Only these
five are missing:

| File | Size | Contents (style block, then this, then the ending) |
|---|---|---|
| `avatars/sheet.webp` | 1536×1536, 3×3 | Sheet, in this grid order: (1) a hedgehog, head-and-shoulders portrait smiling at the viewer, in the same style as the Match cheerleaders (attach `toon-match/cheer/sheet-1.webp`); (2) Mack, head-and-shoulders portrait smiling at the viewer; (3) Pooch, head-and-shoulders portrait smiling at the viewer; (4) a single red-orange maple leaf; (5) a sprig of blue bluebell flowers; then four empty squares. |

### Shared ending for the sheet
> Nine squares in an even 3 by 3 grid on a plain flat pure white background, each object centred in its own square with
> generous empty space around it, all the same size and the same lighting, none touching or overlapping, no shadows on
> the ground. Squares 6 to 9 are left completely empty.

## Checks before pushing
- **Scenes:** the dogs look like the batch 14 Match and Paws scenes (same faces, markings and glossy toon finish), not
  painterly fur. Both dogs and the game's object sit in the middle half, with the right third calmer.
- Each scene shows the game as it plays today (Starlight is one-line star puzzles, not tracing; Tinker is a
  chain-reaction machine, not a grid).
- **Rescue:** the middle and bottom stay calm enough to sit under the game board.
- **Portraits** match the Match cheerleaders in framing and size, and read at 32 px.
- No text, numbers or logos anywhere (the Daily calendar page is blank).

## What Claude does when it lands
1. Replaces `public/images/key-art/<game>.webp` (the games list, town signs, Daily banner and Rescue backdrop all update).
2. Rebuilds the link previews `public/og/*.jpg` for these six games, Great Flow and the home page with the title and
   pill used for Match and Paws, then regenerates the landing pages (`scripts/build-landing-pages.py`).
3. Cuts the sheet and swaps every leaderboard emoji and old Mack and Pooch drawing for paintings in
   `public/daily/progress.mjs`.
4. Sends phone (390×844) and desktop screenshots of home, the Daily Pack and Rescue before merging.
