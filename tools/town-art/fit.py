#!/usr/bin/env python3
"""Fit generated town art to the town spec (design/art/town-art-spec.md).

Generated buildings fill their canvas at any size; town.js expects each building on a 1024 x 1536 transparent canvas,
spanning x 102-922 and standing on y 1480. Lights-on pictures can carry a soft haze over the whole canvas, so they
take the lights-off picture's outline. Backdrops are resized to 2400 x 1280 (wide) and 1200 x 1640 (tall).

  python3 tools/town-art/fit.py <folder with toon-town/*.webp> public/images/town
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
MAX_W, GROUND, TOP = 800, 1492, 40
# Height of each building from its ground line to its top (town-art-spec.md), so the town keeps its skyline.
HEIGHT = {"tycoon2": 1400, "tycoon": 1400, "flow": 1000, "paws": 900, "match": 860, "rescue": 880, "starlight": 980, "tangle": 980, "tinker": 880}

def alpha(im): return np.array(im.getchannel("A"))

for name in sorted(f[:-9] for f in os.listdir(SRC) if f.endswith("-off.webp")):
    off = Image.open(os.path.join(SRC, name + "-off.webp")).convert("RGBA")
    on_path = os.path.join(SRC, name + "-on.webp")
    on = Image.open(on_path).convert("RGBA") if os.path.exists(on_path) and os.path.getsize(on_path) else None
    a = alpha(off)
    if on is not None:  # the lit picture keeps the unlit outline (drops any haze), softened by a pixel
        mask = Image.fromarray(np.where(a > 24, a, 0).astype("uint8")).filter(ImageFilter.GaussianBlur(.6))
        on.putalpha(mask)
    ys, xs = np.where(a > 40)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    w, h = box[2] - box[0], box[3] - box[1]
    k = min(MAX_W / w, HEIGHT.get(name, GROUND - TOP) / h)
    nw, nh = round(w * k), round(h * k)
    for state, im in (("off", off), ("on", on)):
        if im is None: continue
        piece = im.crop(box).resize((nw, nh), Image.LANCZOS)
        canvas = Image.new("RGBA", (1024, 1536), (0, 0, 0, 0))
        canvas.alpha_composite(piece, ((1024 - nw) // 2, GROUND - nh))
        canvas.save(os.path.join(OUT, f"{name}-{state}.webp"), quality=84, method=6)
    print(name, "fitted", nw, "x", nh, "(lit too)" if on is not None else "(no lit picture)")

for f, size in (("wide", (2400, 1280)), ("tall", (1200, 1640))):
    for t in ("day", "night"):
        p = os.path.join(SRC, f"backdrop-{f}-{t}.webp")
        if os.path.exists(p):
            Image.open(p).convert("RGB").resize(size, Image.LANCZOS).save(os.path.join(OUT, f"backdrop-{f}-{t}.webp"), quality=80, method=6)
            print("backdrop", f, t)
