#!/usr/bin/env python3
"""The end of the Kettle Peak story (home story chapters 19 to 21), from Gary's painted batch 25: the sleds, the key and the summit door, the beacon,
the great tree, the medal, the bobble hats, the long table and the picture of all three lights.

  python3 tools/town-art/mountain-finale.py <folder with toon-mountain/*.webp> [public/images/mountain]
"""
import os
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/images/mountain"
def pic(n): return Image.open(os.path.join(SRC, n + ".webp")).convert("RGBA")
def trim(im): return im.crop(im.getchannel("A").point(lambda v: 255 * (v > 12)).getbbox())
def save(im, n, box, q=85):
    im.thumbnail(box, Image.LANCZOS); path = os.path.join(OUT, n + ".webp"); os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, quality=q, method=6)

for g in "starlight paws flow match tinker rescue tangle tycoon2".split(): save(trim(pic("sled-" + g)), "sled/" + g, (320, 320))
save(trim(pic("key")), "key", (320, 320)); save(trim(pic("summit-door")), "summit-door", (320, 320)); save(trim(pic("badge-mountain-hero")), "medal", (300, 330))
# One frame for all eight steps of each, so they grow in place.
for i in range(1, 9): save(pic(f"beacon-{i}").crop((200, 16, 816, 1000)), f"beacon/{i}", (260, 400)); save(pic(f"tree-{i}").crop((144, 16, 868, 1000)), f"tree/{i}", (420, 540))
save(trim(pic("long-table")), "long-table", (680, 340)); save(pic("three-lights").convert("RGB"), "three-lights", (1600, 860), 80)
# The bobble hats: tall ones (tall: true in public/closet.js), in a 600 x 560 frame with the middle of the brim at (300, 469).
for n, to in (("bobble-mack", "hat-bobble"), ("bobble-pooch", "hat-bobble-ruby")):
    im = trim(pic(n)); im.thumbnail((516, 556), Image.LANCZOS); hat = Image.new("RGBA", (600, 560)); hat.alpha_composite(im, ((600 - im.width) // 2, 560 - im.height)); hat.resize((400, 373), Image.LANCZOS).save(os.path.join(OUT, "..", "closet", to + ".webp"), quality=88, method=6)
