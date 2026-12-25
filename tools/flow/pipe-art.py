#!/usr/bin/env python3
"""Great Flow's painted pipes (art batch 28). Cuts the ten pipe strips of pipes-1.webp and pipes-2.webp into the three
shapes a tile needs (straight, elbow, splitter) for each region: public/flow/assets/toon/pipe-NN-s|e|t.webp.
Usage: python3 tools/flow/pipe-art.py <folder with pipes-1.webp and pipes-2.webp>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

SOURCE, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public/flow/assets/toon"
# Each strip's top and bottom inside its dark outline, and where to start along it.
STRIPS = [("pipes-1", 96, 312), ("pipes-1", 516, 712), ("pipes-1", 934, 1122), ("pipes-1", 1324, 1541), ("pipes-1", 1746, 1950),
          ("pipes-2", 100, 311), ("pipes-2", 515, 711), ("pipes-2", 917, 1125), ("pipes-2", 1325, 1539), ("pipes-2", 1744, 1934)]
SIZE, WIDE, S = 200, 74, 4  # a tile is 200 px, the pipe 74 of them; masks are drawn 4 times larger
A, B = (SIZE - WIDE) // 2, (SIZE + WIDE) // 2


def mask(draw_shape):
    big = Image.new("L", (SIZE * S, SIZE * S), 0)
    draw_shape(ImageDraw.Draw(big))
    return big.resize((SIZE, SIZE), Image.LANCZOS)


def box(d, x0, y0, x1, y1, radius=0):
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius * S, fill=255)


for n, (sheet, top, bottom) in enumerate(STRIPS, 1):
    art = Image.open(SOURCE / f"{sheet}.webp").convert("RGB")
    long = round(SIZE * (bottom - top) / WIDE)
    lying = Image.new("RGB", (SIZE, SIZE))
    lying.paste(art.crop((420, top, 420 + long, bottom)).resize((SIZE, WIDE), Image.LANCZOS), (0, A))
    standing = lying.rotate(-90)  # its lit top edge now faces right, the inside of an elbow from north to east
    clear = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    straight = clear.copy()
    straight.paste(standing, (0, 0), mask(lambda d: box(d, A, 0, B, SIZE)))
    elbow = clear.copy()
    elbow.paste(lying, (0, 0), mask(lambda d: (box(d, A, A, SIZE + 40, B, WIDE // 2))))
    # The upright half meets the lying half along the corner's diagonal.
    up = mask(lambda d: (box(d, A, -40, B, B, WIDE // 2), d.polygon([(A * S, B * S), (B * S, A * S), (SIZE * S, 0), (SIZE * S, SIZE * S), (0, SIZE * S), (A * S - (SIZE - B) * S, SIZE * S)], fill=0)))
    elbow.paste(standing, (0, 0), up)
    tee = clear.copy()
    tee.paste(standing, (0, 0), mask(lambda d: box(d, A, SIZE // 2, B, SIZE)))
    tee.paste(lying, (0, 0), mask(lambda d: box(d, 0, A, SIZE, B)))
    for name, image in (("s", straight), ("e", elbow), ("t", tee)):
        image.save(OUT / f"pipe-{n:02d}-{name}.webp", quality=82, method=6)
