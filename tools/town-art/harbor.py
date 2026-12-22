#!/usr/bin/env python3
"""Pip's harbor (home story chapters 8 and 9), from Gary's painted batch 20: the second town's pictures, made ready for the map.

The houses and views go through fit.py, so the harbor has the home town's skyline. Neighbors, boats, thumbnails and the train button are
trimmed and scaled here.

  python3 tools/town-art/harbor.py <folder with toon-harbor/*.webp> [public/images/harbor]
"""
import os
import subprocess
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/images/harbor"
HOUSES = "starlight paws flow match tinker rescue tangle tycoon2".split()
PALS = "seal gull pelican crab puffin turtle octopus walrus".split()
for d in ("", "thumb", "pals", "boats"): os.makedirs(os.path.join(OUT, d), exist_ok=True)
pic = lambda n: Image.open(os.path.join(SRC, n + ".webp"))
save = lambda im, n, q=84: im.save(os.path.join(OUT, n + ".webp"), quality=q, method=6)

subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "fit.py"), SRC, OUT], check=True)
for n in HOUSES:
    for t in ("off", "on"):
        im = Image.open(os.path.join(OUT, f"{n}-{t}.webp")).convert("RGBA"); im = im.crop(im.getchannel("A").getbbox()); im.thumbnail((170, 300), Image.LANCZOS); save(im, f"thumb/{n}-{t}")
engine = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/town/festival/train.webp")).convert("RGBA").crop((30, 0, 430, 480)); engine.thumbnail((192, 192), Image.LANCZOS)
icon = Image.new("RGBA", (192, 192)); icon.alpha_composite(engine, ((192 - engine.width) // 2, (192 - engine.height) // 2)); icon.save(os.path.join(OUT, "..", "icons", "icon-train.webp"), quality=86, method=6)
for n in PALS: save(pic(n).convert("RGBA").resize((256, 256), Image.LANCZOS), "pals/" + n)
save(pic("penguin-family").convert("RGBA").resize((420, 420), Image.LANCZOS), "pals/penguin-family")
for n in ("fishing", "sail", "tug", "row"):
    im = pic("boat-" + n).convert("RGBA"); im = im.crop(im.getchannel("A").getbbox()); k = 360 / im.width
    save(im.resize((360, round(im.height * k)), Image.LANCZOS), "boats/" + n, 86); print(n, 360, round(im.height * k))
