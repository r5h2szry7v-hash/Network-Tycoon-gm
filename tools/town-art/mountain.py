#!/usr/bin/env python3
"""Kettle Peak (home story chapters 15 and 16), from Gary's painted batch 23: the third town's pictures, made ready for the map.

An asleep house wears thick snow, so its outline is not the awake one's (fit.py would cut one to the other): both states are placed by the
awake house's walls instead, on the town's 1024 x 1536 canvas. Backdrops, neighbors, the cable car and thumbnails are scaled here too.

  python3 tools/town-art/mountain.py <folder with toon-mountain/*.webp> [public/images/mountain]
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "public/images/mountain"
HOUSES = "starlight paws flow match tinker rescue tangle tycoon2".split()
PALS = "leopard ermine marmot red-panda goat alpaca moose".split()
MAX_W, GROUND = 800, 1492
pic = lambda n: Image.open(os.path.join(SRC, n + ".webp"))
def save(im, n, q=84): im.save(os.path.join(OUT, n + ".webp"), quality=q, method=6)

def house(n):
    on, off = pic(n + "-on").convert("RGBA"), pic(n + "-off").convert("RGBA")
    ys, xs = np.where(np.array(on.getchannel("A")) > 40); left, right, foot = xs.min(), xs.max() + 1, ys.max() + 1; k = MAX_W / (right - left)
    for t, im in (("on", on), ("off", off)):
        full = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); cv = Image.new("RGBA", (1024, 1536)); cv.paste(full, (round((1024 - MAX_W) / 2 - left * k), round(GROUND - foot * k))); save(cv, f"{n}-{t}")
        th = cv.crop(cv.getchannel("A").getbbox()); th.thumbnail((170, 300), Image.LANCZOS); save(th, f"thumb/{n}-{t}")
def backdrop(n): save(pic("backdrop-" + n).convert("RGB"), "backdrop-" + n, 80)
def pal(n): save(pic(n).convert("RGBA").resize((256, 256), Image.LANCZOS), "pals/" + n)
def station(i): im = pic(f"station-{i}").convert("RGBA").crop((120, 20, 904, 996)); save(im.resize((392, 488), Image.LANCZOS), f"station/{i}", 86)
def car(_): im = pic("cable-car").convert("RGBA").crop((215, 20, 809, 1003)); save(im.resize((160, round(983 * 160 / 594)), Image.LANCZOS), "cable-car", 88)

if __name__ == "__main__":
    for d in ("", "thumb", "pals", "station"): os.makedirs(os.path.join(OUT, d), exist_ok=True)
    jobs = [(house, n) for n in HOUSES] + [(backdrop, f + "-" + t) for f in ("wide", "tall") for t in ("day", "night")] + [(pal, n) for n in PALS] + [(station, i) for i in range(1, 9)] + [(car, 0)]
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        for f in [ex.submit(fn, a) for fn, a in jobs]: f.result()
