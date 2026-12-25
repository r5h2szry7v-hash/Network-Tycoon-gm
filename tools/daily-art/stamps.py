"""Cut Gary's painted stamp sheet (batch 27: orange seal on the left, gold on the right, on white) into the Daily Pack's
two stamps, 160 x 160 with a clear background.
Run: git show origin/art/p3-og-painted-previews:toon-stamps/sheet.webp > /tmp/sheet.webp
     python3 tools/daily-art/stamps.py /tmp/sheet.webp"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "public/daily/art"
sheet = Image.open(sys.argv[1]).convert("RGB")
half = sheet.width // 2
for i, name in enumerate(("stamp-paw", "stamp-full")):
    seal = sheet.crop((i * half, 0, (i + 1) * half, sheet.height))
    # Everything white that touches a corner is background; the edge comes in 2 px so no white fringe shows on dark mode.
    flood, w, h = seal.copy(), half - 1, sheet.height - 1
    for corner in ((0, 0), (w, 0), (0, h), (w, h)):
        ImageDraw.floodfill(flood, corner, (0, 0, 255), thresh=60)
    body = (np.array(flood) != (0, 0, 255)).any(axis=2)
    mask = Image.fromarray((body * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    x0, y0, x1, y1 = mask.getbbox()
    cx, cy, r = (x0 + x1) // 2, (y0 + y1) // 2, int(max(x1 - x0, y1 - y0) / 2 * 1.03)
    seal.putalpha(mask)
    seal.crop((cx - r, cy - r, cx + r, cy + r)).resize((160, 160), Image.LANCZOS).save(OUT / f"{name}.webp", quality=90, method=6)
