# Companion source art

| File | What it is |
| --- | --- |
| `source-trace.svg` | Both dogs, flat colour trace, no layers. Input to `tools/companion-art/build.py`, which writes the six runtime files in `public/images/companions/`. |
| `mack-rigged.svg`, `pooch-rigged.svg` | Layered, animation-ready versions of each dog (Dec 2026). Not used by the site yet. |
| `mack-rig-test.html`, `pooch-rig-test.html` | Open in a browser to see each part move, with a button for each motion and an option to show the pivots. |

## The rigged files

Each moving part is its own group with its own outline, so nothing is left behind when it moves.

- Every movable group has `class="rig"` and `data-pivot="x y"` (viewBox units). In CSS use
  `transform-box: view-box; transform-origin: <x>px <y>px;`.
- Hierarchy (children move with their parent):
  - Mack: `mack > torso > { paw-r, paw-l, head > { ear-r, ear-l, eyebrow-r, eyebrow-l, eye-r > {pupil-r, lid-r}, eye-l > {pupil-l, lid-l}, nose, tongue } }`
  - Pooch: `pooch > torso > { paw-r, paw-l, head > { ear-r, ear-l, mouth, tongue, eyebrow-r, eyebrow-l, eye-r > {pupil-r, lid-r}, eye-l > {pupil-l, lid-l}, nose }, collar > tag }`
- `-r` / `-l` are the dog's own right and left (`ear-r` is on the viewer's left).
- Pupils are clipped to the eye: move them a few units to look around.
- Lids start open (moved up and clipped away). `data-closed` holds the transform that closes them.
- Mack's outline is drawn as real line shapes (`class="lines"`) instead of one solid fill behind the picture.
  Small hidden patches (`class="backing"`) sit only behind joints so a moving part never opens a hole.
  Pooch's outline is split into per-part pieces (`class="ink"`) of the original solid fill.

Safe ranges (tested at the extremes):

| Motion | Mack | Pooch |
| --- | --- | --- |
| Ear rotate | about ±10° | about ±10° |
| Head tilt | about ±4° | about ±4° |
| Tongue rotate | about ±7° | about ±8° |
| Paw lift | about 10 units | about 10 units |
| Tag swing | (none) | about ±18° |

Neither dog has a separate lower jaw, so the mouth can't open or close.

## Using them on the site later

The runtime swap contract in `docs/COMPANION-ASSET-PIPELINE.md` expects `eye-l`/`eye-r` with an inner
`<g class="in">` and a `tongue` group, plus the paws on the bottom edge at a 480 px intrinsic width. The rigged
files use the same part IDs but blink with lids instead of `.in`, so wiring them in needs the small second
input path described there, plus a blink rule that closes the lids.
