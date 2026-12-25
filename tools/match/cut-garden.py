#!/usr/bin/env python3
"""Cuts art batch 28's Match Garden sheets (on white) into public/match/art/grown/, and sizes its four backdrops.
Usage: python3 tools/match/cut-garden.py <folder with flowers.webp, vines.webp and garden-*.webp>."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public/match/art/grown"
FLOWERS = "daisy tulip sunflower rose blossom hibiscus wildflower mushroom strawberry carrot blueberries pineapple melon seedling grapes lavender".split()
KEY = (255, 0, 255)


def cut(cell, size, name, holes=(), pad=.02, square=False, top=.2):
    """Clears the white joined to the edges (and to `holes`), trims, and saves on a square canvas, standing on its foot."""
    flood, w = cell.copy(), cell.width
    for spot in [(0, 0), (w - 1, 0), (0, w - 1), (w - 1, w - 1), *[(int(x * w), int(y * w)) for x, y in holes]]:
        if min(flood.getpixel(spot)) > 225:
            ImageDraw.floodfill(flood, spot, KEY, thresh=110)
    # Gaps shut in between leaves and stems: patches of clean white. Up in the bloom, white is a petal or a shine.
    white = flood.copy().convert("RGB").point(lambda v: 255 * (v > 249)).convert("L").point(lambda v: 255 * (v == 255))
    for y in range(int(w * top), w, 3):
        for x in range(0, w, 3):
            if white.getpixel((x, y)) == 255 and min(flood.getpixel((x, y))) > 249 and flood.getpixel((x, y)) != KEY:
                spot = white.copy()
                ImageDraw.floodfill(spot, (x, y), 128)
                if spot.histogram()[128] > 90:
                    ImageDraw.floodfill(flood, (x, y), KEY, thresh=110)
                else:
                    ImageDraw.floodfill(white, (x, y), 0)
    r, g, b = flood.split()
    clear = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 * (v == 255)), g.point(lambda v: 255 * (v == 0))), b.point(lambda v: 255 * (v == 255)))
    alpha = ImageChops.invert(clear).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
    art = cell.copy()
    art.putalpha(alpha)
    art = art.crop(alpha.point(lambda v: 255 * (v > 40)).getbbox())
    if square:
        art.resize((size, size), Image.LANCZOS).save(OUT / f"{name}.webp", quality=82, method=6)
        return
    side = int(max(art.size) * (1 + pad))
    page = Image.new("RGBA", (side, side))
    page.paste(art, ((side - art.width) // 2, side - art.height))
    page.resize((size, size), Image.LANCZOS).save(OUT / f"{name}.webp", quality=82, method=6)


OUT.mkdir(parents=True, exist_ok=True)
sheet = Image.open(SRC / "flowers.webp").convert("RGB")
for i, name in enumerate(FLOWERS):
    x, y = i % 4 * 512, i // 4 * 512
    cut(sheet.crop((x, y, x + 512, y + 512)), 256, name, top={"daisy": .62, "mushroom": .62, "strawberry": .45}.get(name, .2))
sheet = Image.open(SRC / "vines.webp").convert("RGB")
for name, x, y, holes, square in [("vine-a", 0, 0, [(.5, .5)], True), ("vine-b", 1, 0, [(.5, .5)], True), ("soil", 0, 1, [], False), ("gust", 1, 1, [], False)]:
    cut(sheet.crop((x * 1024, y * 1024, x * 1024 + 1024, y * 1024 + 1024)), 360 if name != "soil" else 256, name, holes, square=square, top=1)
for shape, size in [("tall", (960, 1440)), ("wide", (1920, 1200))]:
    for time in ("day", "night"):
        Image.open(SRC / f"garden-{shape}-{time}.webp").convert("RGB").resize(size, Image.LANCZOS).save(OUT / f"garden-{shape}-{time}.webp", quality=74, method=6)
