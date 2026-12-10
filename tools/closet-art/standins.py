#!/usr/bin/env python3
"""Stand-in art for Mack and Pooch's closet (public/closet.js).

Renders each accessory as a shaded, textured raster (lit fabric, sheen, soft shadow) at 2x and saves
public/images/closet/<id>.webp, 600x360, transparent. These hold the place of Gary's painted pieces
(spec: design/art/closet-art-spec.md); a painted file with the same name drops straight in.

Frame every piece the same way so it sits on any pose: the neck line (where the piece wraps the neck)
runs across y=90 from x=60 to x=540, centred on x=300. closet.js scales that 480 px line to each pose's
neck width and turns it to the pose's tilt.

Run: python3 tools/closet-art/standins.py
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 2  # supersample
W, H = 600 * S, 360 * S
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "images", "closet")
rng = np.random.default_rng(7)


def mask(draw_fn):
    m = Image.new("L", (W, H), 0)
    draw_fn(ImageDraw.Draw(m))
    return m


def pts(seq):
    return [(x * S, y * S) for x, y in seq]


def curve(p0, p1, p2, n=24):
    """Quadratic curve points from p0 to p2 bending toward p1."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def fabric_noise(scale=1.0):
    """Fine woven grain: crossing thread lines plus soft blotches."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    weave = 0.035 * np.sin(x * 0.9 / S) * np.sin(y * 0.9 / S)
    blot = np.array(Image.fromarray((rng.random((H // 16, W // 16)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255 - 0.5
    return (weave + 0.06 * blot) * scale


def shade(m, light_y=0.25, edge=0.32, blur=26):
    """Light map for a shape: brighter toward the upper middle, darker at its edges (cloth rolling away)."""
    a = np.array(m, np.float32) / 255
    soft = np.array(m.filter(ImageFilter.GaussianBlur(blur * S)), np.float32) / 255
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    lift = 1.08 - 0.28 * np.abs(y - light_y)
    return a, lift * (1 - edge * (1 - soft))


def paint(layer, m, colour_fn, light_y=0.25, edge=0.32, noise=1.0, sheen=0.0):
    """Composite one lit shape onto `layer` (an RGBA float array)."""
    a, light = shade(m, light_y, edge)
    rgb = colour_fn()  # HxWx3 in 0..1
    rgb = rgb * light[..., None] + fabric_noise(noise)[..., None]
    if sheen:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        band = np.exp(-(((x - y * 0.8) / W - 0.12) ** 2) / 0.004)
        rgb = rgb + sheen * band[..., None]
    rgb = np.clip(rgb, 0, 1)
    out_a = a + layer[..., 3] * (1 - a)
    layer[..., :3] = (rgb * a[..., None] + layer[..., :3] * layer[..., 3:4] * (1 - a[..., None])) / np.maximum(out_a[..., None], 1e-6)
    layer[..., 3] = out_a


def solid(c):
    col = np.array(c, np.float32) / 255
    return lambda: np.broadcast_to(col, (H, W, 3)).copy()


def dots(base, dot, r=9, step=34):
    def f():
        img = Image.new("RGB", (W, H), base)
        d = ImageDraw.Draw(img)
        for j, yy in enumerate(range(0, H + step * S, step * S)):
            for xx in range(-step * S, W + step * S, step * S):
                cx = xx + (step * S // 2 if j % 2 else 0)
                d.ellipse((cx - r * S, yy - r * S, cx + r * S, yy + r * S), fill=dot)
        return np.array(img, np.float32) / 255
    return f


def plaid(base, a, b):
    def f():
        y, x = np.mgrid[0:H, 0:W].astype(np.float32) / S
        col = np.ones((H, W, 3), np.float32) * np.array(base, np.float32) / 255
        for period, width, c, k in ((60, 14, a, .55), (60, 4, b, .7)):
            on_x = ((x + y * 0.0) % period) < width
            on_y = (y % period) < width
            for on in (on_x, on_y):
                col[on] = col[on] * (1 - k) + np.array(c, np.float32) / 255 * k
        return col
    return f


def stars(base, star):
    def f():
        img = Image.new("RGB", (W, H), base)
        d = ImageDraw.Draw(img)
        for _ in range(70):
            cx, cy, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(5, 12) * S
            p = [(cx + r * (1 if i % 2 == 0 else .42) * math.cos(-math.pi / 2 + i * math.pi / 5), cy + r * (1 if i % 2 == 0 else .42) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)]
            d.polygon(p, fill=star)
        for _ in range(260):
            cx, cy = rng.uniform(0, W), rng.uniform(0, H)
            d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=(200, 210, 255))
        return np.array(img, np.float32) / 255
    return f


def stripes(base, stripe, period=38, width=14):
    def f():
        y = np.mgrid[0:H, 0:W][0].astype(np.float32) / S
        col = np.ones((H, W, 3), np.float32) * np.array(base, np.float32) / 255
        on = (y % period) < width
        col[on] = np.array(stripe, np.float32) / 255
        # knit: little vertical V ribs
        x = np.mgrid[0:H, 0:W][1].astype(np.float32) / S
        col *= (1 - 0.09 * (np.abs(((x + (y % 8)) % 10) - 5) / 5))[..., None]
        return col
    return f


def band_mask(thick=26, sag=22):
    top = curve((60, 90 - thick / 2), (300, 90 - thick / 2 + sag * 2), (540, 90 - thick / 2))
    bot = curve((540, 90 + thick / 2), (300, 90 + thick / 2 + sag * 2), (60, 90 + thick / 2))
    return mask(lambda d: d.polygon(pts(top + bot), fill=255))


def finish(layer, name, shadow=True):
    img = Image.fromarray((np.clip(layer, 0, 1) * 255).astype(np.uint8), "RGBA")
    if shadow:  # soft contact shadow where the piece rests on fur
        a = img.split()[3].filter(ImageFilter.GaussianBlur(9 * S))
        sh = Image.new("RGBA", img.size, (40, 22, 8, 0))
        sh.putalpha(a.point(lambda v: int(v * 0.32)))
        base = Image.new("RGBA", img.size, (0, 0, 0, 0))
        base.alpha_composite(sh, (0, 7 * S))
        base.alpha_composite(img)
        img = base
    img = img.resize((600, 360), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    img.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=88, method=6)
    print("wrote", name)


def outline(layer, m, colour, alpha=0.5, width=3):
    edge = m.filter(ImageFilter.MaxFilter(width * S // 2 * 2 + 1))
    e = (np.array(edge, np.float32) - np.array(m, np.float32)) / 255 * alpha
    out = np.zeros_like(layer)
    out[..., :3] = np.array(colour, np.float32) / 255
    out[..., 3] = e
    a = out[..., 3]
    oa = a + layer[..., 3] * (1 - a)
    layer[..., :3] = (out[..., :3] * a[..., None] + layer[..., :3] * layer[..., 3:4] * (1 - a[..., None])) / np.maximum(oa[..., None], 1e-6)
    layer[..., 3] = oa


def bandana(name, fill, edge_col):
    L = np.zeros((H, W, 4), np.float32)
    tri = curve((92, 100), (190, 230), (300, 338)) + curve((300, 338), (410, 230), (508, 100))
    tm = mask(lambda d: d.polygon(pts(tri + curve((508, 100), (300, 150), (92, 100))), fill=255))
    paint(L, tm, fill, light_y=.35, edge=.38)
    # folds: two soft darker creases running toward the tip
    folds = mask(lambda d: [d.line(pts(curve(a, b, (300, 330))), fill=255, width=7 * S) for a, b in (((170, 120), (220, 230)), ((430, 120), (380, 230)))])
    f = np.array(folds.filter(ImageFilter.GaussianBlur(7 * S)), np.float32) / 255 * (np.array(tm, np.float32) / 255)
    L[..., :3] *= (1 - 0.22 * f)[..., None]
    outline(L, tm, edge_col, .55)
    bm = band_mask(30, 14)
    paint(L, bm, fill, light_y=.2, edge=.5)
    outline(L, bm, edge_col, .5)
    finish(L, name)


def bowtie(name, fill, edge_col):
    L = np.zeros((H, W, 4), np.float32)
    bm = band_mask(16, 10)
    paint(L, bm, fill, edge=.55, sheen=.12)
    outline(L, bm, edge_col, .5)
    for side in (-1, 1):
        lobe = [(300, 112), (300 + side * 60, 70), (300 + side * 150, 52), (300 + side * 168, 118), (300 + side * 150, 186), (300 + side * 60, 168)]
        lm = mask(lambda d, lobe=lobe: d.polygon(pts(lobe), fill=255))
        lm = lm.filter(ImageFilter.GaussianBlur(5 * S)).point(lambda v: 255 if v > 128 else 0)
        paint(L, lm, fill, light_y=.2, edge=.45, sheen=.18)
        pleat = mask(lambda d, side=side: [d.line(pts([(300 + side * 48, 112 + k), (300 + side * 140, 118 + k * 2.2)]), fill=255, width=5 * S) for k in (-26, 0, 26)])
        p = np.array(pleat.filter(ImageFilter.GaussianBlur(6 * S)), np.float32) / 255 * (np.array(lm, np.float32) / 255)
        L[..., :3] *= (1 - 0.25 * p)[..., None]
        outline(L, lm, edge_col, .55)
    km = mask(lambda d: d.rounded_rectangle(pts([(268, 84), (332, 144)])[0] + pts([(332, 144)])[0], radius=18 * S, fill=255))
    paint(L, km, fill, light_y=.3, edge=.5, sheen=.2)
    outline(L, km, edge_col, .6)
    finish(L, name)


def scarf(name, fill, edge_col):
    L = np.zeros((H, W, 4), np.float32)
    bm = band_mask(52, 12)
    paint(L, bm, fill, light_y=.22, edge=.5, noise=1.6)
    outline(L, bm, edge_col, .5)
    tail = [(206, 96), (290, 100), (304, 306), (212, 300)]
    tm = mask(lambda d: d.polygon(pts(tail), fill=255))
    paint(L, tm, fill, light_y=.5, edge=.4, noise=1.6)
    fr = mask(lambda d: [d.line(pts([(x, 300 + (x - 212) * 0.07), (x + 2, 332)]), fill=255, width=5 * S) for x in range(216, 302, 10)])
    paint(L, fr, fill, light_y=.9, edge=.2, noise=1.2)
    outline(L, tm, edge_col, .5)
    tie = mask(lambda d: d.line(pts([(204, 104), (292, 108)]), fill=255, width=10 * S)).filter(ImageFilter.GaussianBlur(5 * S))
    L[..., :3] *= (1 - 0.3 * np.array(tie, np.float32) / 255 * np.array(tm, np.float32) / 255)[..., None]
    finish(L, name)


def medal(name):
    L = np.zeros((H, W, 4), np.float32)
    blue = solid((40, 92, 200))
    bm = band_mask(20, 12)
    paint(L, bm, blue, edge=.5, sheen=.12)
    for side in (-1, 1):
        rib = [(300 + side * 70, 102), (300 + side * 22, 110), (300 + side * 6, 236), (300 + side * 46, 226)]
        rm = mask(lambda d, rib=rib: d.polygon(pts(rib), fill=255))
        paint(L, rm, stripes((40, 92, 200), (250, 250, 255), 26, 6) if side < 0 else stripes((40, 92, 200), (250, 250, 255), 26, 6), light_y=.4, edge=.4, sheen=.1)
        outline(L, rm, (14, 30, 80), .5)
    cx, cy, r = 300, 262, 66
    dm = mask(lambda d: d.ellipse(pts([(cx - r, cy - r)])[0] + pts([(cx + r, cy + r)])[0], fill=255))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32) / S
    dist = np.hypot(x - (cx - 22), y - (cy - 26)) / (r * 1.6)

    def gold():
        g = np.stack([1.0 - .25 * dist, .80 - .35 * dist, .30 - .25 * dist], -1)
        return np.clip(g, 0, 1)
    paint(L, dm, gold, light_y=.6, edge=.2, noise=.3, sheen=.25)
    rim = np.clip(np.abs(np.hypot(x - cx, y - cy) - (r - 9)) < 3, 0, 1).astype(np.float32)
    L[..., :3] *= (1 - 0.25 * rim)[..., None]
    sp = [(cx + 38 * (1 if i % 2 == 0 else .45) * math.cos(-math.pi / 2 + i * math.pi / 5), cy + 4 + 38 * (1 if i % 2 == 0 else .45) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)]
    sm = mask(lambda d: d.polygon(pts(sp), fill=255))
    paint(L, sm, solid((255, 214, 90)), light_y=.65, edge=.5, noise=.2, sheen=.3)
    outline(L, sm, (150, 96, 10), .55, 2)
    outline(L, dm, (120, 74, 8), .6)
    finish(L, name)


if __name__ == "__main__":
    bandana("bandana-cherry", dots((205, 38, 48), (255, 236, 236), 6, 30), (90, 10, 18))
    bandana("bandana-ocean", dots((34, 104, 190), (232, 244, 255), 6, 30), (10, 40, 90))
    bandana("bandana-sunflower", plaid((246, 192, 46), (196, 92, 20), (255, 246, 210)), (110, 60, 6))
    bandana("bandana-starry", stars((30, 34, 92), (255, 214, 90)), (8, 10, 40))
    bowtie("bowtie-scarlet", solid((214, 30, 44)), (90, 8, 14))
    bowtie("bowtie-polka", dots((34, 150, 110), (255, 250, 236), 7, 28), (8, 60, 40))
    scarf("scarf-cozy", stripes((222, 82, 60), (255, 236, 200)), (110, 30, 16))
    medal("medal-star")
