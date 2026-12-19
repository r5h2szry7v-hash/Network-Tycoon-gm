# Key art: Network Tycoon 2

Network Tycoon 2 replaced the original game on the site (PR #294). Its key art is a stand-in for now: a render of the
game's own board (`public/images/key-art/tycoon2.webp`). The other games have a painted scene. This brief asks for one
for NT2, in the same style (`design/art/key-art-brief.md`).

The picture is used in three places:
- **The Games list on the home page**, as a thumbnail cropped to the middle.
- **The round sign on the town's tower**, as a circle cropped to the centre.
- **The share image** `og/tycoon2.jpg`. Claude lays the site badge and the title over it.

## Rules (same as the other key art)
- **Size: 1600 × 1000** (16:10), PNG or high-quality WebP.
- Keep the main subject in the **middle 70%**, so the thumbnail and the round sign both show it.
- Keep the **bottom-left third calm**, so the title can sit there on the share image.
- No text, letters, logos or UI.
- Mack and Pooch appear, as the same two dogs as in every other scene.

## The scene
A little storybook town at golden hour, seen from a gentle hill, at the moment its lights come on.
- **The Depot** stands near the middle: a small teal-roofed building with a satellite dish and a glowing teal ring on
  its roof.
- **Glowing teal lines** run out from the Depot along little wooden poles, each topped with a teal socket ring. They
  pass the front doors of cosy cottages.
- **The cottages** nearest the Depot already have warm yellow windows. Farther along the line, the homes are still
  dark, as if the light is travelling street by street.
- **Mack and Pooch** stand on the road beside the Depot, delighted, watching a pulse of light race along the line
  toward the next house.
- Soft sky, a winding road and gentle hills behind, matching the other key-art scenes.

## References to attach (from `toon-nt2/` on `art/p3-og-painted-previews`)
- `depot.webp`, `pole-on.webp`, `house-a-on.webp` and `house-b-off.webp`: so the Depot, the poles and the homes read
  as NT2's own.
- `public/flow/assets/mack-intro-v2.webp` and `pooch-intro-v2.webp`: the dogs.

## Delivery
Push `key-art-tycoon2.webp` to `art/p3-og-painted-previews` in `toon-nt2/`. Claude then:
- swaps it in at `public/images/key-art/tycoon2.webp`;
- rebuilds `og/tycoon2.jpg` with the badge and title;
- checks the thumbnail, the tower sign and the share image at phone and desktop sizes.
