# Network biscuit brand mark: art prompts (Gary picked this Dec 14)

The new brand mark replaces the chocolate-chip cookie: a glossy bone-shaped dog biscuit. Its little baked dots are
linked by bright gold lines, like a tiny network. It has to match the biscuit players earn
(`public/images/icons/treat.webp`), so attach that picture as the reference to every prompt.

Push the files to the art branch in a folder `brand-biscuit/` (or drop them in the thread). Claude wires them in:
- the intro (the biscuit rolls in and a bite chomps out with crumbs, as the cookie does today),
- the home title mark and the loading screen,
- the favicon and app icons, made from the same picture.

## Style block (start every prompt with this)
> Stylized 3D cartoon render in the style of a polished mobile casual game: chunky rounded toy-like shapes, vibrant
> saturated colours, smooth glossy materials like painted plastic or candy, a bright key light from the upper right,
> a strong warm rim light on the left edges, soft ambient occlusion, a thick soft dark outline around the object,
> clean and readable at small sizes. Friendly and cheerful. No text, no letters, no logos.

## 1. brand-biscuit/biscuit-whole.webp (1024 × 1024, transparent background)
> [Style block] One big bone-shaped dog biscuit, golden baked orange like the attached reference, seen from the front
> and tilted about 15 degrees clockwise, filling about 80% of the picture's width. Five small round baked dots on its
> face are joined by glowing gold lines into a simple network: one dot in the centre, four around it, each line
> thick and rounded like a candy rope. Each dot glows warm yellow at its centre. Sugary glossy highlight across the
> top, a few toasted freckles, a soft contact shadow under it. Nothing else in the picture.

## 2. brand-biscuit/biscuit-bitten.webp (1024 × 1024, transparent): edit picture 1
> Same picture, every edge and colour unchanged, except one round bite is taken out of the upper-right knob of the
> bone: a clean cartoon bite with three tooth scallops, the inside showing lighter, crumbly baked texture. The network
> lines and dots stay whole.

## 3. brand-biscuit/crumbs.webp (512 × 512, transparent)
> [Style block] Six small glossy biscuit crumbs in the same golden colour, scattered loosely as if just flying off a
> bite, each a chunky rounded nugget with its own highlight. Nothing else.

## 4. brand-biscuit/biscuit-icon.webp (1024 × 1024, solid background)
> Picture 1's biscuit, centred and a little smaller (about 70% of the width), on a smooth warm orange-to-gold radial
> gradient background with a soft glow behind the biscuit. For the app icon and favicon; it must still read at 32 px.

If a size can't be exact, use the nearest square size. Claude will resize the pictures and line them up.
