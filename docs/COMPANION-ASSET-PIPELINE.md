# Companion asset and animation pipeline

This lightweight pipeline keeps Mack and Pooch consistent wherever the shared portfolio layer appears.

## Runtime sources of truth

- `public/companion-assets.js` registers character IDs, names, roles, image paths, fallback lines, supported motion states, and the shared Mack and Pooch visibility preference.
- `public/companion-layer.css` owns card styling, responsive sizing tokens, dark-mode colors, and motion keyframes.
- `public/companion-layer.js` owns rendering and game-specific mount points. It reads the registry instead of repeating the character assets and fallback lines.
- Games using the shared companion card load the stylesheet and both shared scripts from the portfolio root. The shared settings control stores the visibility preference in same-origin local storage, so it follows the player across supported games and browser tabs. Network Tycoon loads the shared stylesheet and registry before `tycoon-companions.js`, so its narrators, hints, and event reactions use the same Mack and Pooch image source, visibility preference, and thinking/reassuring motion while retaining Tycoon-specific presentation and cat behavior. Existing Tycoon guidance preferences migrate into the shared setting when it has not been chosen.

## Current image assets

Mack and Pooch are vector art (SVG) built from one traced source file. Every page and script points at
the files below; nothing else names the dogs' art.

| File | Use |
| --- | --- |
| `/images/companions/mack.svg`, `pooch.svg` | Animated: blink and tongue pant. Used by every `<img>` and SVG `<image>`. |
| `/images/companions/mack-still.svg`, `pooch-still.svg` | Same art, no motion. Swapped in under reduced motion; drawn on canvas. |
| `/images/companions/mack-blink.svg`, `pooch-blink.svg` | Eyes-closed frame, drawn on canvas for blinks on the Network Tycoon road. |

- **Source**: `design/companions/source-trace.svg` (both dogs, flat colour trace, no layers).
- **Build**: `python3 tools/companion-art/build.py` writes all six files; `--check` (run in CI) fails if they
  are out of date. The dogs keep the original trace's proportions: the build gathers the eye and tongue
  parts for animation and crops each dog with the paws on the bottom edge (480 CSS px wide intrinsic size).
  The earlier "puppy" reshaping (bigger head and eyes, shorter muzzle, extra sparkle, cheek blush, smoothed fur,
  slimmer sides, smaller ears, bigger paws) is switched off (`PUPPY = None`, Dec 2026: the eyes looked too big);
  the code is still there and git history (#118) has the old tuning. Pawprint Pursuit's Puppy mode uses the
  same Mack and Pooch pictures as its regular mode.
- **Motion rules**: `public/companion-art.js` (loaded on every page that shows the dogs) swaps animated files
  to still files while the page asks for reduced motion (`data-portfolio-motion="reduce"` or the
  `pref-reduced-motion` class), and back. The animated files also hold still under the device's reduced-motion
  setting on their own. Canvas code uses `window.CompanionArt.src(id, 'still' | 'blink')` or the paths above.
- The old `/images/dog-dark.webp` and `/images/dog-tan.webp` stay in the repo for the archived game only.

### Swap contract (for layered art later)

Any replacement art keeps the same six file names and these IDs, so no page or game code changes:

| ID | Part | Motion that uses it |
| --- | --- | --- |
| `eye-l`, `eye-r` | Each eye (viewer's left, right): the ink outline first, then a `<g class="in">` with the white, iris and sparkles | Blink: the eye squashes to a line while `.in` collapses |
| `tongue` | The tongue with its own outline | Pant: gentle stretch from the root |
| `art` | Everything | — |

Layered art should also draw what sits behind each moving part (fur under the eyes, mouth behind the tongue),
keep the paws on the bottom edge, and may add more parts for future motion: `head`, `ear-l`, `ear-r`, `paws`.
To use it, export an SVG with those IDs from Illustrator, Figma or Affinity (one layer or group per part,
named with the ID). The build then needs only a small second input path: skip the warp and part-gathering
steps (they exist because the trace has no layers) and write the same three variants from the layered file.

Layered versions of both dogs now exist as source art: `design/companions/mack-rigged.svg` and
`pooch-rigged.svg`, with test pages beside them. They are not wired into the site yet; see
`design/companions/README.md` for their part IDs, pivots and safe motion ranges.

## Mack and Pooch on the road (Network Tycoon)

On the 2.5D road (`tycoon-src/modules/drive.js`) the still SVGs ride at the back of the player's vehicle with their paws on the sill. They breathe (a squish anchored at the paws: Mack 1.9 s, Pooch 1.35 s) and react to road events with whole-image motion: hop, bounce, wiggle, tilt, look and duck. They blink every few seconds by drawing the blink frame for about 0.14 s, with an occasional double blink. Once the art pack loads (`tycoon-src/modules/art/`), the road switches to the rigged dogs (`public/images/companions/mack-rig.svg`, `pooch-rig.svg`, generated by `tools/companion-art/build.py` from `design/companions/*-rigged.svg`) and poses each part: lid blinks, ear twitches, wandering pupils, a panting tongue and Pooch's swinging tag. All motion stops under reduced motion. The reaction table and the rules for future layered art are in `docs/NETWORK-TYCOON-ART-DIRECTION.md` (section 7).

## Adding an asset or motion state

1. Add the approved runtime image under `public/images/` (Mack and Pooch: through the companion art build above) and note its source and dimensions in this document.
2. Add the character to `characters` in `public/companion-assets.js` with a stable lowercase ID, display name, role, image path, and short fallback lines.
3. To add a motion state, add its key to the manifest’s `moods` list, define a matching `[data-mood]` rule and keyframes in `public/companion-layer.css`, and pass that state through the shared `announce` API.
4. Keep companion portraits decorative to assistive technology when the nearby text names the character and carries the message. The message card remains a polite status announcement.
5. Preserve the existing dark-mode selectors and both reduced-motion overrides. New animation must become still when either system reduced motion or the game’s reduced-motion class is active.
6. Add the stylesheet and ordered deferred scripts to each game that adopts the shared layer. For Network Tycoon, load `companion-layer.css` and `companion-assets.js` before `tycoon-companions.js`; set supported `data-mood` states on the Tycoon-specific cards while keeping the cat registry in its own module. Preview the integration before merging.

## Responsive and motion conventions

- Adjust shared card dimensions with the CSS custom properties at the top of `companion-layer.css`; do not add per-game portrait sizes.
- Use a small looping motion that reads at card size. Celebration can be more energetic; thinking and reassuring states should stay gentle.
- Keep copy concise and useful without audio. A companion card should not replace the game’s existing status text or obscure a required control.
- Add new moods to the registry and stylesheet together so unsupported state names fall back to the idle treatment.
