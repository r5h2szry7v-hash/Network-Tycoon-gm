#!/usr/bin/env python3
"""Cuts art batch 28's sheet of twelve Starlight pictures (4 by 3, on white) into constellations/<name>.webp.
Usage: python3 tools/starlight/cut-pictures.py <pictures-2.webp>. The stars in pictures.mjs SHAPES sit on these cells."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "public/images/starlight/constellations"
NAMES = "teapot fox lantern whale feather acorn otter bell owl swan mitten harp".split()
# Gaps the white outside does not reach, as points on the 360 by 360 board.
GAPS = {"teapot": [(284, 172)], "fox": [(202, 216)], "lantern": [(178, 72)], "harp": [(x, y) for x in range(108, 225, 2) for y in (100, 130, 160, 190, 215)]}
KEY = (255, 0, 255)
sheet = Image.open(sys.argv[1]).convert("RGB")
for i, name in enumerate(NAMES):
    x, y = i % 4 * 512, i // 4 * 512
    art = sheet.crop((x, y, x + 512, y + 512)).resize((1080, 1080), Image.LANCZOS)
    flood = art.copy()
    for spot in [(0, 0), (1079, 0), (0, 1079), (1079, 1079), (540, 0), (540, 1079), (0, 540), (1079, 540)]:
        if min(flood.getpixel(spot)) > 225:
            ImageDraw.floodfill(flood, spot, KEY, thresh=110)
    for gx, gy in GAPS.get(name, []):
        if min(flood.getpixel((gx * 3, gy * 3))) > 249:
            ImageDraw.floodfill(flood, (gx * 3, gy * 3), KEY, thresh=14 if name == "harp" else 60)
    r, g, b = flood.split()
    clear = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 * (v == 255)), g.point(lambda v: 255 * (v == 0))), b.point(lambda v: 255 * (v == 255)))
    alpha = ImageChops.invert(clear).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(1.2))
    art.putalpha(alpha)
    art.resize((720, 720), Image.LANCZOS).save(OUT / f"{name}.webp", quality=80, method=6)
