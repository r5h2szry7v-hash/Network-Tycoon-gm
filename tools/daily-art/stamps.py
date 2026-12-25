"""Stand-in art for the Daily Pack's stamp page, until Gary's painted stamps (batch 27) replace the files.
Draws two wax-seal stamps with a raised paw, public/daily/art/stamp-paw.webp and stamp-full.webp (160x160).
Run: python3 tools/daily-art/stamps.py"""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "public/daily/art"
N = 640  # drawn at 4x


def mask(draw_fn, blur=0):
    im = Image.new("L", (N, N), 0)
    draw_fn(ImageDraw.Draw(im))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(blur)) if blur else im, dtype=np.float32) / 255


def paw(d):
    d.ellipse((222, 318, 418, 474), fill=255)
    for x, y, w, h in ((176, 262, 40, 54), (262, 196, 44, 60), (378, 196, 44, 60), (464, 262, 40, 54)):
        d.ellipse((x - w, y - h, x + w, y + h), fill=255)


def seal(d, bumps):
    pts = []
    for i in range(720):
        a = i * math.pi / 360
        r = 292 + 10 * math.cos(a * bumps)
        pts.append((320 + r * math.cos(a), 312 + r * math.sin(a)))
    d.polygon(pts, fill=255)


def build(name, base, bumps):
    body = mask(lambda d: seal(d, bumps), 1.5)
    # Height: a thick rim, a pressed-in middle and a raised paw; the light comes from the top left.
    height = mask(lambda d: seal(d, bumps), 16) * 60
    height -= mask(lambda d: d.ellipse((92, 84, 548, 540), fill=255), 12) * 34
    height += mask(paw, 9) * 46
    gy, gx = np.gradient(height)
    nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    nx, ny = -gx * nz, -gy * nz
    light = np.clip(nx * -.42 + ny * -.62 + nz * .66, 0, 1)
    shine = np.clip(nx * -.32 + ny * -.5 + nz * .8, 0, 1) ** 34
    y = np.linspace(1.1, .86, N)[:, None]
    rgb = np.array(base, dtype=np.float32)[None, None] * (.34 + light * 1.0)[..., None] * y[..., None]
    rgb = rgb * (1 - shine[..., None] * .55) + 255 * shine[..., None] * .55
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), body * 255]).astype(np.uint8), "RGBA")
    im.resize((160, 160), Image.LANCZOS).save(OUT / f"{name}.webp", quality=88, method=6)


build("stamp-paw", (240, 122, 58), 14)
build("stamp-full", (250, 190, 44), 22)
