# Companion source art

| File | What it is |
| --- | --- |
| `source-trace.svg` | Both dogs, flat colour trace, no layers. Input to `tools/companion-art/build.py`, which writes the six runtime files in `public/images/companions/`. |
| `mack-rigged.svg`, `pooch-rigged.svg` | Layered, animation-ready versions of each dog (Dec 2026). Used on the Network Tycoon road through `public/images/companions/*-rig.svg`. |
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

## Where they are used

`tools/companion-art/build.py` copies each file, minified, to `public/images/companions/mack-rig.svg` and
`pooch-rig.svg`. Network Tycoon's art pack (`tycoon-src/modules/art/rig.js`) draws them on the road and poses
the parts listed above. After editing a rigged file, run `python3 tools/companion-art/build.py`. The other
pages still use the still SVGs and the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`.
