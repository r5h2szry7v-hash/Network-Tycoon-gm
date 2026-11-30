# Great Flow Banner Artwork Guidelines

## Purpose and placement
Banner artwork is the scenic backplate behind Mack and Pooch at the top of a Great Flow level. Keep the existing banner dimensions, avatar overlay positions, HUD, spacing, and gameplay layout fixed. The art should frame the dogs and give each level a recognizable sense of place.

## Visual direction
- Match the polished, colorful storybook game quality of the Great Flow home artwork.
- Use a wide panoramic composition with clear foreground, middle distance, and background. Favor graceful light, rich but balanced color, and a small number of readable focal elements.
- Illustrate the named level directly. Use its central landmark, material, weather, water feature, or mechanic as a visual cue.
- Keep recurring regions visually related through palette and motifs, while varying the focal subject and composition from level to level. Repeated titles still need distinct scenes.
- Keep the lower middle area relatively calm and low in contrast so the dog avatars remain legible. Avoid a bright focal object directly behind their faces.
- Do not include dogs, other characters, lettering, level numbers, logos, interface elements, or baked-in controls.

## Crop and export
- Compose for a 3:1 banner crop and preserve important landmarks across the full width.
- Export each production asset as a 1200 × 400 WebP at high visual quality.
- When cropping taller source art, use a consistent lower-biased crop that retains the quiet foreground around the avatars; inspect the resulting 3:1 crop rather than judging only the source.
- Use the filename pattern `level-NNN.webp`, with three-digit, one-based campaign numbering, under `public/flow/assets/banners/`.

## Mapping and release checks
- Confirm the title and number from the campaign level data before assigning artwork. Level N maps to `LEVELS[N - 1]`; do not use zero-based image numbering.
- Assign each image to only its intended level and keep the existing dog/avatar rendering layer untouched.
- Review contact sheets in campaign order. Check for incorrect assignments, repeated compositions, accidental text or characters, and crops that compete with the avatar overlay.
- Confirm every mapped file exists, is 1200 × 400 WebP, and loads from its public path. Do not alter the HUD or avatar positions as part of banner work.
