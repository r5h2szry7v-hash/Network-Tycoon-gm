#!/usr/bin/env python3
"""Pip's harbor (home story chapters 8 to 11), from Gary's painted batches 20 and 21: the second town's pictures, made ready for the map.

The houses and views go through fit.py, so the harbor has the home town's skyline. Neighbors, boats, thumbnails and the train button are
trimmed and scaled here. Chapters 12 to 14 are in harbor-finale.py.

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

# Batch 21: the lighthouse (every step cut to the same width and rock, so they swap on the spot), the market and two new faces.
for d in ("lighthouse", "stalls"): os.makedirs(os.path.join(OUT, d), exist_ok=True)
for n in ("bat", "badger"): save(pic(n).convert("RGBA").resize((256, 256), Image.LANCZOS), "pals/" + n)
for n in ("1", "2", "3", "4", "5", "6", "7", "8", "lit"):
    im = pic("lighthouse-" + n).convert("RGBA"); im = im.crop((66, im.getchannel("A").getbbox()[1], 952, 1528)); k = 480 / 1500; save(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), "lighthouse/" + n, 86)
STALLS = dict(starlight="fruit", paws="chips", flow="water", match="shells", tinker="toys", rescue="plants", tangle="ribbons", tycoon2="cakes")  # by the game whose stop opens it
for game, n in STALLS.items(): im = pic("stall-" + n).convert("RGBA").crop((28, 61, 996, 963)); im.thumbnail((250, 250), Image.LANCZOS); save(im, "stalls/" + game, 86)
# The bell is cut free of its frame, so it can swing; the hook stays on both.
bell = pic("market-bell").convert("RGBA"); half = lambda im: im.resize((round(im.width * .22), round(im.height * .22)), Image.LANCZOS)
whole = bell.crop((57, 35, 967, 1503)); save(whole.resize((round(910 * .3), round(1468 * .3)), Image.LANCZOS), "bell", 86)
ring = bell.crop((271, 505, 753, 1470)); save(half(ring), "bell-ring", 88)
bell.paste((0, 0, 0, 0), (271, 560, 753, 1470)); save(half(bell.crop((57, 35, 967, 1503))), "bell-frame", 88)
save(pic("market-flags").convert("RGBA").crop((0, 30, 2048, 482)).resize((900, 199), Image.LANCZOS), "flags", 86)
