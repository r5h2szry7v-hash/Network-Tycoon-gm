# New look repaint, batch 2: Mack and Pooch (6 pictures)

The cheer poses are done (style test). This batch repaints the other six dog pictures so the dogs match the new town.

## How to work
- **Paste the style block** (same as batch 1) at the start of every prompt.
- **Attach two pictures** to every prompt:
  1. **the pose:** today's picture of that pose (listed below), so the pose, angle and framing stay the same;
  2. **the style:** the new `toon-test/mack-cheer.webp` (for Mack) or `toon-test/pooch-cheer.webp` (for Pooch), so
     the markings, outline and gloss match the cheer pose exactly.
- **Size:** square with a transparent background (your 1254 × 1254 is perfect). For the two peeking dogs, any size
  close to 840 × 768 works.
- **Push to** `art/p3-og-painted-previews` in a folder `toon-dogs/`, named as listed.

## Style block
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## The shared ending for every prompt
> Redraw the first attached picture in the exact style of the second attached picture: same pose, same angle, same
> framing, and the same dog's markings, ears and collar as the second picture. Full body unless the first picture
> is cropped, centred, on a transparent background. Nothing else in the picture.

## The six pictures

| File | Pose picture to attach | One line to add |
|---|---|---|
| `mack-wave.webp` | `public/images/companions/mack-wave.webp` | Mack, the black, tan and white dog, standing and waving hello with one front paw raised high, a big friendly open-mouth smile. |
| `pooch-wave.webp` | `public/images/companions/pooch-wave.webp` | Pooch, the light tan dog with a purple collar and orange tag, sitting and waving hello with one front paw raised, a big happy smile. |
| `mack-oops.webp` | `public/images/companions/mack-oops.webp` | Mack sitting with his head tilted, a gentle, slightly sheepish "oh well, try again" smile, ears relaxed. Kind and encouraging, never sad. |
| `pooch-oops.webp` | `public/images/companions/pooch-oops.webp` | Pooch sitting with her head tilted, a soft, slightly sheepish "oops, let's try again" smile. Kind and encouraging, never sad. |
| `dog-dark.webp` | `public/images/dog-dark.webp` | Mack's head and front paws peeking up over the bottom edge of the picture, big bright eyes, tongue out, a huge happy grin. |
| `dog-tan.webp` | `public/images/dog-tan.webp` | Pooch's head and front paws peeking up over the bottom edge of the picture, big bright eyes, tongue out, a huge happy grin, purple collar with orange tag. |

## When the files land
Claude checks markings against the cheer poses, resizes to the sizes the site uses (800 × 800 for the poses and 840 ×
768 for the peeking dogs), swaps the files in under the same names, and adds the new cheer poses and the new bone and
star icons in the same pull request. Phone screenshots before merging.

## Next batch
Batch 3: the 8 game key-art cards (they are also the stops on the road).
