# Companion art build

Builds Mack and Pooch's six runtime SVGs in `public/images/companions/` from
`design/companions/source-trace.svg`. Python 3 standard library only.

    python3 tools/companion-art/build.py          # write the files
    python3 tools/companion-art/build.py --check  # CI: fail if they are out of date

Tune the puppy look with the `PUPPY` table (warp strengths) and the per-dog `DOGS` entries (eye, tongue,
nose and cheek positions in source coordinates, eye sparkles, fur colour behind each eye). Tune motion in
`STYLE` (blink and tongue cycle lengths) and `anim_css()`.

The part IDs the build writes are the swap contract in `docs/COMPANION-ASSET-PIPELINE.md`.
