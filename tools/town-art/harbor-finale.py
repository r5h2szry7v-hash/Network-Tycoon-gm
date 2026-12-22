#!/usr/bin/env python3
"""The end of the harbor story (home story chapters 12 to 14), from Gary's painted batch 22: coral, whale, ship, arch, mountain, medal and hats.
Its earlier pictures are made by harbor.py.

  python3 tools/town-art/harbor-finale.py <folder with toon-harbor/*.webp> [public/images/harbor]
"""
import os
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/images/harbor"
pic = lambda n: Image.open(os.path.join(SRC, n + ".webp"))
save = lambda im, n, q=84: im.save(os.path.join(OUT, n + ".webp"), quality=q, method=6)

# Batch 22: the coral garden and the whale, the ship and the arch (every step cut to one box, so they swap on the spot), and the prizes.
for d in ("coral", "ship", "arch"): os.makedirs(os.path.join(OUT, d), exist_ok=True)
def cut(name, box, width, to, q=86): im = pic(name).convert("RGBA").crop(box); save(im.resize((width, round(im.height * width / im.width)), Image.LANCZOS), to, q)
for i in range(1, 9):
    im = pic(f"coral-{i}").convert("RGBA"); im = im.crop(im.getchannel("A").getbbox()); im.thumbnail((190, 190), Image.LANCZOS); save(im, f"coral/coral-{i}", 86)
    cut(f"ship-{i}", (28, 60, 1508, 1480), 470, f"ship/{i}"); cut(f"arch-{i}", (44, 18, 980, 1000), 400, f"arch/{i}")
cut("ship-sailing", (20, 60, 1508, 1436), 440, "ship/sailing"); cut("whale-side", (43, 31, 1492, 994), 330, "whale-side"); cut("whale-tail", (28, 159, 996, 864), 200, "whale-tail"); cut("mountain", (155, 54, 1389, 878), 420, "mountain")
for n in ("whale", "yak"): save(pic(n).convert("RGBA").resize((256, 256), Image.LANCZOS), "pals/" + n)
cut("badge-harbor-hero", (90, 16, 934, 1008), 300, "medal")
for n, to in (("hat-mack", "hat-captain"), ("hat-pooch", "hat-captain-ruby")):
    im = pic(n).convert("RGBA").crop((30, 150, 994, 874)); im.thumbnail((590, 440), Image.LANCZOS); hat = Image.new("RGBA", (600, 450)); hat.alpha_composite(im, ((600 - im.width) // 2, 0)); hat.resize((400, 300), Image.LANCZOS).save(os.path.join(OUT, "..", "closet", to + ".webp"), quality=88, method=6)
