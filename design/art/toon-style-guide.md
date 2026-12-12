# New look: glossy cartoon style guide and test-set prompts

Phase 1 of the new-look plan (Claude Doc "Network Tycoon Games: new look and one road"). Reference feel: the bright,
glossy, toy-like look of big casual mobile games such as Toon Blast. We match the genre's feel, never one game's
characters, art or layout. Built with what the site already does: painted 2.5D layers at 2x and 3x, canvas effects, and
generated images where they help.

## The look in one line
Chunky, rounded, toy-like shapes; saturated colour; a glossy highlight on top; strong rim light; a thick, soft dark
outline; big bubbly type. Everything reads at a glance on a phone.

| | Today (storybook) | New look (glossy cartoon) |
|---|---|---|
| Shapes | realistic proportions, fine detail | chunky, rounded, slightly squashed, fewer and bigger details |
| Colour | warm, calm, painterly | bright and saturated, clean colour blocks |
| Light | soft evening light | strong key light plus a bright rim light, glossy specular highlights |
| Edges | soft painted edges | thick soft dark outline (about 2 to 3% of the object's width) |
| Texture | paper and brush texture | smooth, almost plastic or candy finish |
| Type | Outfit, DM Sans | Lilita One for titles and buttons; DM Sans stays for body text |

## What is code and what is art
- **Code (Claude):** the juice kit (`public/juice.js`, `public/juice.css`): candy buttons, panels, star and sparkle
  bursts, Treats flying into the wallet, pop-in praise, sounds. Boards drawn in code (Flow pipes, Match cards, Rescue
  tiles, Tinker parts) get gloss, bevels and outlines in code. No paintings are needed for these.
- **Art (Gary):** the pictures: buildings, backdrops, Mack and Pooch, key art, closet pieces and reward icons.

## Generated or hand-painted?
- **Generated works well for:** buildings, backdrops, reward icons (Treats bone, star, badge), closet pieces and game
  key art. A shared style block and one reference picture keep them consistent.
- **Hand-painted, or generated and then painted over, is the better fit for:** Mack and Pooch. They appear in about
  20 poses across the site, and generators drift on markings, ear shape and collar from one picture to the next.
  Also the Grand Festival finale scene, the one picture players work toward.

## Style block (paste at the start of every prompt)
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

Attach the same reference picture to every prompt once the first piece looks right (start with the Match building).

## The test set (6 pictures)
Name them as listed and push them to `art/p3-og-painted-previews` in a folder `toon-test/`, or drop them in the chat.
If a size can't be exact, use the nearest aspect ratio and Claude will resize and line them up.

**1. toon-test/match-off.webp** (1024 × 1536, transparent or plain white background)
> [Style block] A single small flower-shop cottage, standing alone, centred, filling most of the picture's width: pink
> walls, a striped pink-and-white awning over the front window, flower boxes bursting with flowers, a green rounded
> roof, a small chimney. One clear front door in the centre. Windows dark with a faint sky reflection. Slight 3/4 view
> from the front-left, looking a little down. A soft contact shadow under it. Nothing else around it: no ground, no
> sky. The bottom of the front wall near the bottom edge, a little space above the roof.

**2. toon-test/match-on.webp**: edit picture 1:
> Same picture, every edge unchanged. Turn the lights on: warm glowing yellow windows, a lit lamp by the door, a
> string of small glowing bulbs along the awning, a soft warm glow on the walls near the windows.

**3. toon-test/mack-cheer.webp** (800 × 800, transparent)
> [Style block] Mack, a cartoon dog with a black, tan and white coat, matching the attached reference's markings, ears and
> collar exactly. Jumping with joy, both front paws up, big open smile, eyes squeezed happy. Full body, centred,
> facing the viewer at a slight angle. Attach `public/images/companions/mack-cheer.webp` as the reference.

**4. toon-test/pooch-cheer.webp** (800 × 800, transparent)
> [Style block] Pooch, a cartoon dog with a light tan coat, matching the attached reference's markings, ears and collar
> exactly. Jumping with
> joy, both front paws up, big open smile. Full body, centred, facing the viewer at a slight angle. Attach
> `public/images/companions/pooch-cheer.webp` as the reference.

**5. toon-test/treat.webp** (512 × 512, transparent)
> [Style block] A single dog-treat bone icon, golden biscuit colour, glossy, chunky, slightly tilted, with a bright
> highlight on top. Centred, filling about 80% of the picture. Game reward icon.

**6. toon-test/star.webp** (512 × 512, transparent)
> [Style block] A single five-pointed reward star icon, bright golden yellow, puffy and rounded like a toy, glossy
> with a white shine on the upper left. Centred, filling about 80% of the picture. Game reward icon.

## What happens next
Claude drops the test set into a side-by-side preview at phone size: today's town and Match Garden next to the new
look, both with the juice kit running. Then we decide whether to repaint the full set (about 45 to 50 pieces, plus
about 15 for the road).
