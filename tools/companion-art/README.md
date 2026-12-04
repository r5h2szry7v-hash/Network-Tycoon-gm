# Companion art build

Builds Mack and Pooch's six runtime SVGs in `public/images/companions/` from
`design/companions/source-trace.svg`. Python 3 standard library only.

    python3 tools/companion-art/build.py          # write the files
    python3 tools/companion-art/build.py --check  # CI: fail if they are out of date

Tune the puppy look with the `PUPPY` table (warp strengths) and the per-dog `DOGS` entries (eye, tongue,
nose and cheek positions in source coordinates, eye sparkles, fur colour behind each eye). Each dog's entry also has `smooth` (how much to smooth his fur
outlines, and the face and paw areas left alone), `slim` (how far his sides draw in) `ears` (how much
each ear tucks toward the head) and `paws` (how much bigger each paw grows). Tune motion in
`STYLE` (blink and tongue cycle lengths) and `anim_css()`.

The part IDs the build writes are the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`.
