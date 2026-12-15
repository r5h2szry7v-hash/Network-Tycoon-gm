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


def stripes_multi(cols, period=None, angle=0.0):
    """Bands of several colours across the picture (angle tilts them, for candy or diagonal stripes)."""
    def f():
        y, x = np.mgrid[0:H, 0:W].astype(np.float32) / S
        t = y + x * angle
        per = period or (300 / len(cols))
        idx = (np.floor(t / per).astype(int)) % len(cols)
        return np.array(cols, np.float32)[idx] / 255
    return f


def scatter(base, draw_one, n=60, seed=3):
    """A base colour with small motifs (hearts, clovers, bursts) scattered over it."""
    def f():
        r = np.random.default_rng(seed)
        img = Image.new("RGB", (W, H), base)
        d = ImageDraw.Draw(img)
        for _ in range(n):
            draw_one(d, r.uniform(0, W), r.uniform(0, H), r)
        return np.array(img, np.float32) / 255
    return f


def heart_at(col, size=11):
    def one(d, cx, cy, r):
        s = size * S
        d.ellipse((cx - s, cy - s * .7, cx, cy + s * .3), fill=col); d.ellipse((cx, cy - s * .7, cx + s, cy + s * .3), fill=col)
        d.polygon([(cx - s * .97, cy - s * .05), (cx + s * .97, cy - s * .05), (cx, cy + s * 1.05)], fill=col)
    return one


def clover_at(col, size=8):
    def one(d, cx, cy, r):
        s = size * S
        for a in (-math.pi / 2, math.pi / 6, math.pi * 5 / 6):
            ox, oy = cx + math.cos(a) * s * .8, cy + math.sin(a) * s * .8
            d.ellipse((ox - s * .65, oy - s * .65, ox + s * .65, oy + s * .65), fill=col)
        d.line((cx, cy, cx + s * .4, cy + s * 1.6), fill=col, width=2 * S)
    return one


def burst_at(cols, size=20):
    def one(d, cx, cy, r):
        col = cols[int(r.integers(len(cols)))]; s = size * S * r.uniform(.6, 1.1)
        for k in range(12):
            a = k * math.pi / 6
            d.line((cx + math.cos(a) * s * .3, cy + math.sin(a) * s * .3, cx + math.cos(a) * s, cy + math.sin(a) * s), fill=col, width=2 * S)
        d.ellipse((cx - 3 * S, cy - 3 * S, cx + 3 * S, cy + 3 * S), fill=col)
    return one


def dot_at(cols, size=4):
    def one(d, cx, cy, r):
        col = cols[int(r.integers(len(cols)))]; s = size * S
        d.ellipse((cx - s, cy - s, cx + s, cy + s), fill=col)
    return one


def leaf_at(cols, size=12):
    def one(d, cx, cy, r):
        col = cols[int(r.integers(len(cols)))]; s = size * S; a = r.uniform(0, math.pi)
        p = [(cx + math.cos(a + k * math.pi / 3) * s * (1 if k % 2 == 0 else .45), cy + math.sin(a + k * math.pi / 3) * s * (1 if k % 2 == 0 else .45)) for k in range(6)]
        d.polygon(p, fill=col)
    return one


def gold_fill(cx, cy, r):
    """Polished gold, brightest toward the upper left of a round shape centred at cx, cy."""
    def f():
        y, x = np.mgrid[0:H, 0:W].astype(np.float32) / S
        dist = np.clip(np.hypot(x - (cx - r * .35), y - (cy - r * .4)) / (r * 1.6), 0, 1.2)
        return np.clip(np.stack([1.0 - .25 * dist, .80 - .35 * dist, .30 - .25 * dist], -1), 0, 1)
    return f


def ball(L, cx, cy, r, fill, edge_col, sheen=.3):
    """One round lit piece (a bell, a flower, a pom-pom, a charm)."""
    m = mask(lambda d: d.ellipse(pts([(cx - r, cy - r), (cx + r, cy + r)]), fill=255))
    paint(L, m, fill, light_y=cy / 360 - .05, edge=.45, noise=.3, sheen=sheen)
    outline(L, m, edge_col, .6, 2)
    return m


def collar(name, fill, edge_col, charms):
    """A plain collar band with things hanging at the front (bells, a charm, flowers)."""
    L = np.zeros((H, W, 4), np.float32)
    bm = band_mask(28, 12)
    paint(L, bm, fill, light_y=.2, edge=.5, sheen=.1)
    outline(L, bm, edge_col, .5)
    charms(L)
    finish(L, name)


def bib(name, fill, edge_col):
    L = np.zeros((H, W, 4), np.float32)
    shape = curve((150, 96), (300, 130), (450, 96)) + [(470, 250)] + curve((470, 250), (470, 318), (420, 318)) + [(180, 318)] + curve((180, 318), (130, 318), (130, 250))
    m = mask(lambda d: d.polygon(pts(shape), fill=255))
    paint(L, m, fill, light_y=.3, edge=.3)
    crease = mask(lambda d: d.line(pts(curve((250, 130), (240, 220), (260, 310))), fill=255, width=8 * S)).filter(ImageFilter.GaussianBlur(8 * S))
    L[..., :3] *= (1 - 0.2 * np.array(crease, np.float32) / 255 * np.array(m, np.float32) / 255)[..., None]
    outline(L, m, edge_col, .55)
    bm = band_mask(22, 12)
    paint(L, bm, fill, light_y=.2, edge=.5)
    outline(L, bm, edge_col, .5)
    for cx, cy in ((330, 200), (372, 262)):
        ball(L, cx, cy, 5, solid((214, 160, 90)), (110, 70, 30), 0)
    finish(L, name)


def necktie(name, fill, edge_col):
    L = np.zeros((H, W, 4), np.float32)
    cm = band_mask(24, 12)
    paint(L, cm, solid((250, 250, 252)), light_y=.2, edge=.5)
    outline(L, cm, (120, 130, 150), .5)
    for side in (-1, 1):
        tip = [(300, 104), (300 + side * 62, 88), (300 + side * 50, 128)]
        tm = mask(lambda d, tip=tip: d.polygon(pts(tip), fill=255))
        paint(L, tm, solid((250, 250, 252)), light_y=.3, edge=.5)
        outline(L, tm, (120, 130, 150), .5)
    blade = [(282, 130), (318, 130), (346, 300), (300, 340), (254, 300)]
    bm = mask(lambda d: d.polygon(pts(blade), fill=255))
    paint(L, bm, fill, light_y=.35, edge=.4, sheen=.15)
    outline(L, bm, edge_col, .6)
    km = mask(lambda d: d.polygon(pts([(276, 96), (324, 96), (316, 134), (284, 134)]), fill=255))
    paint(L, km, fill, light_y=.25, edge=.5, sheen=.2)
    outline(L, km, edge_col, .6)
    finish(L, name)


def lei(name):
    L = np.zeros((H, W, 4), np.float32)
    cols = [(240, 90, 140), (255, 150, 60), (255, 214, 70), (250, 246, 240), (230, 70, 110)]
    path = curve((70, 92), (300, 400), (530, 92), 22)
    for k, (x, y) in enumerate(path):
        leaf = mask(lambda d, x=x, y=y, k=k: d.ellipse(pts([(x - 22 + 14 * math.cos(k), y - 8), (x + 2 + 14 * math.cos(k), y + 14)]), fill=255))
        paint(L, leaf, solid((52, 150, 70)), light_y=y / 360, edge=.4, noise=.3)
    for k, (x, y) in enumerate(path):
        col = cols[k % len(cols)]
        for j in range(5):
            a = j * 2 * math.pi / 5 + k
            pm = mask(lambda d, a=a, x=x, y=y: d.ellipse(pts([(x + math.cos(a) * 12 - 12, y + math.sin(a) * 12 - 12), (x + math.cos(a) * 12 + 12, y + math.sin(a) * 12 + 12)]), fill=255))
            paint(L, pm, solid(col), light_y=y / 360 - .05, edge=.4, noise=.3, sheen=.12)
        outline(L, mask(lambda d, x=x, y=y: d.ellipse(pts([(x - 24, y - 24), (x + 24, y + 24)]), fill=255)), tuple(int(c * .45) for c in col), .35, 2)
        ball(L, x, y, 6, solid((255, 220, 90)), (150, 100, 20), .2)
    finish(L, name)


def ruff(name):
    L = np.zeros((H, W, 4), np.float32)
    for row, (depth, col, edge_col) in enumerate(((120, (40, 196, 200), (10, 80, 90)), (82, (255, 214, 60), (130, 90, 10)))):
        n = 13 - row * 2
        for k in range(n):
            t = k / (n - 1)
            x = 70 + t * 460; y = 84 + 40 * math.sin(math.pi * t)
            frill = [(x - 32, y), (x, y + depth * (0.75 + 0.25 * math.sin(math.pi * t))), (x + 32, y)]
            fm = mask(lambda d, frill=frill, x=x, y=y: d.polygon(pts(curve(frill[0], (x, y + 30), frill[2]) + curve(frill[2], (x + 40, frill[1][1] - 20), frill[1]) + curve(frill[1], (x - 40, frill[1][1] - 20), frill[0])), fill=255))
            paint(L, fm, solid(col), light_y=.35, edge=.45, sheen=.1)
            outline(L, fm, edge_col, .55)
    ball(L, 300, 150, 30, solid((240, 70, 110)), (110, 20, 40), .25)
    finish(L, name)


def pendant(name):
    L = np.zeros((H, W, 4), np.float32)
    path = curve((60, 90), (300, 128), (540, 90), 40)
    for k, (x, y) in enumerate(path):
        m = mask(lambda d, x=x, y=y, k=k: d.ellipse(pts([(x - 9, y - (6 if k % 2 else 9)), (x + 9, y + (6 if k % 2 else 9))]), fill=255))
        paint(L, m, gold_fill(x, y, 9), light_y=y / 360, edge=.3, noise=.2, sheen=.2)
        outline(L, m, (120, 74, 8), .5, 2)
    cx, cy = 300, 236
    bone = mask(lambda d: [d.rounded_rectangle(pts([(cx - 84, cy - 32), (cx + 84, cy + 32)]), radius=28 * S, fill=255)] + [d.ellipse(pts([(cx + sx * 96 - 30, cy + sy * 30 - 30), (cx + sx * 96 + 30, cy + sy * 30 + 30)]), fill=255) for sx in (-1, 1) for sy in (-1, 1)])
    hook = mask(lambda d: d.ellipse(pts([(cx - 12, 120), (cx + 12, 186)]), outline=255, width=6 * S))
    paint(L, hook, gold_fill(cx, 150, 14), light_y=.35, edge=.2, noise=.2, sheen=.2)
    paint(L, bone, gold_fill(cx, cy, 110), light_y=.62, edge=.25, noise=.25, sheen=.3)
    nodes = [(cx - 54, cy - 8), (cx - 14, cy + 14), (cx + 26, cy - 12), (cx + 62, cy + 10)]
    lines = mask(lambda d: d.line(pts(nodes), fill=255, width=4 * S))
    L[..., :3] *= (1 - 0.3 * np.array(lines, np.float32)[..., None] / 255)
    for x, y in nodes:
        ball(L, x, y, 8, solid((255, 236, 150)), (150, 96, 10), .3)
    outline(L, bone, (120, 74, 8), .65)
    finish(L, name)


def bells(L):
    for cx, cy, r in ((234, 170, 40), (366, 170, 40), (300, 200, 54)):
        ball(L, cx, cy, r, gold_fill(cx, cy, r), (120, 74, 8), .35)
        slot = mask(lambda d, cx=cx, cy=cy, r=r: d.line(pts([(cx - r * .55, cy + r * .35), (cx + r * .55, cy + r * .35)]), fill=255, width=4 * S))
        L[..., :3] *= (1 - 0.6 * np.array(slot, np.float32)[..., None] / 255)
    for side in (-1, 1):
        leaf = mask(lambda d, side=side: d.polygon(pts([(300, 112), (300 + side * 46, 96), (300 + side * 76, 118), (300 + side * 40, 128)]), fill=255))
        paint(L, leaf, solid((40, 140, 60)), light_y=.3, edge=.4, sheen=.15)
        outline(L, leaf, (10, 60, 20), .6, 2)
    for dx in (-10, 4, 14):
        ball(L, 300 + dx, 112 - abs(dx) * .3, 8, solid((214, 30, 44)), (90, 8, 14), .3)


def pumpkin(L, k=1.6):
    vine = mask(lambda d: d.line(pts(curve((200, 116), (250, 150), (300, 128)) + curve((300, 128), (350, 150), (400, 116))), fill=255, width=6 * S))
    paint(L, vine, solid((60, 150, 60)), light_y=.35, edge=.3)
    cx, cy = 300, 128 + 48 * k
    stem = mask(lambda d: d.rounded_rectangle(pts([(cx - 7 * k, cy - 50 * k), (cx + 7 * k, cy - 28 * k)]), radius=4 * S, fill=255))
    paint(L, stem, solid((90, 110, 40)), light_y=.4, edge=.3)
    outline(L, stem, (40, 50, 10), .6, 2)
    for dx, w in ((-30, 34), (30, 34), (0, 40)):
        ball(L, cx + dx * k, cy, w * k, solid((246, 132, 30)), (120, 50, 8), .2)
    q = lambda x, y: (cx + x * k, cy + y * k)
    face = mask(lambda d: [d.polygon(pts([q(-26, -10), q(-12, -22), q(-4, -6)]), fill=255), d.polygon(pts([q(26, -10), q(12, -22), q(4, -6)]), fill=255), d.chord(pts([q(-30, -4), q(30, 24)]), 0, 180, fill=255)])
    L[..., :3] = L[..., :3] * (1 - np.array(face, np.float32)[..., None] / 255) + np.array([.45, .2, .03], np.float32) * np.array(face, np.float32)[..., None] / 255


def blossom(L):
    egg = mask(lambda d: d.ellipse(pts([(256, 140), (344, 262)]), fill=255))
    paint(L, egg, stripes_multi([(170, 220, 250), (255, 240, 170), (255, 190, 220), (190, 240, 200)], 18), light_y=.5, edge=.35, sheen=.25)
    outline(L, egg, (90, 90, 140), .6)
    for k, (cx, cy) in enumerate(((200, 114), (250, 126), (300, 130), (350, 126), (400, 114))):
        for j in range(5):
            a = j * 2 * math.pi / 5 + k
            ball(L, cx + math.cos(a) * 15, cy + math.sin(a) * 15, 15, solid((255, 190, 210)), (170, 70, 100), .15)
        ball(L, cx, cy, 7, solid((255, 220, 120)), (150, 100, 20), .1)


PIECES = {
    "bandana-cherry": lambda: bandana("bandana-cherry", dots((205, 38, 48), (255, 236, 236), 6, 30), (90, 10, 18)),
    "bandana-ocean": lambda: bandana("bandana-ocean", dots((34, 104, 190), (232, 244, 255), 6, 30), (10, 40, 90)),
    "bandana-sunflower": lambda: bandana("bandana-sunflower", plaid((246, 192, 46), (196, 92, 20), (255, 246, 210)), (110, 60, 6)),
    "bandana-starry": lambda: bandana("bandana-starry", stars((30, 34, 92), (255, 214, 90)), (8, 10, 40)),
    "bowtie-scarlet": lambda: bowtie("bowtie-scarlet", solid((214, 30, 44)), (90, 8, 14)),
    "bowtie-polka": lambda: bowtie("bowtie-polka", dots((34, 150, 110), (255, 250, 236), 7, 28), (8, 60, 40)),
    "scarf-cozy": lambda: scarf("scarf-cozy", stripes((222, 82, 60), (255, 236, 200)), (110, 30, 16)),
    "medal-star": lambda: medal("medal-star"),
    # Dec 15 additions: everyday pieces
    "bib-checkers": lambda: bib("bib-checkers", lambda: np.where(((np.mgrid[0:H, 0:W][0] // (24 * S) + np.mgrid[0:H, 0:W][1] // (24 * S)) % 2)[..., None] == 0, np.array([.86, .16, .2], np.float32), np.array([.99, .97, .95], np.float32)).astype(np.float32), (110, 20, 26)),
    "bowtie-peppermint": lambda: bowtie("bowtie-peppermint", stripes_multi([(220, 30, 44), (255, 250, 248)], 16, 0.8), (110, 10, 20)),
    "tie-depot": lambda: necktie("tie-depot", stripes_multi([(28, 48, 110), (28, 48, 110), (28, 48, 110), (246, 140, 40)], 8, -1.0), (8, 16, 50)),
    "bandana-rainbow": lambda: bandana("bandana-rainbow", stripes_multi([(232, 50, 50), (250, 140, 40), (250, 210, 50), (70, 180, 80), (50, 130, 220), (130, 80, 200)], 42), (60, 30, 60)),
    "lei-flowers": lambda: lei("lei-flowers"),
    "ruff-clown": lambda: ruff("ruff-clown"),
    "pendant-biscuit": lambda: pendant("pendant-biscuit"),
    # Dec 15 additions: holiday pieces (free in their month, closet.js MONTHS)
    "scarf-newyear": lambda: scarf("scarf-newyear", lambda: np.clip(stripes_multi([(200, 205, 220), (240, 196, 70)], 26)() + scatter((0, 0, 0), dot_at([(255, 60, 120), (60, 190, 255), (255, 240, 120)], 4), 220, 5)(), 0, 1), (70, 60, 30)),
    "bowtie-hearts": lambda: bowtie("bowtie-hearts", scatter((250, 150, 190), heart_at((214, 30, 60), 10), 90, 4), (120, 20, 60)),
    "bandana-shamrock": lambda: bandana("bandana-shamrock", scatter((40, 160, 70), clover_at((245, 250, 240), 8), 70, 6), (10, 60, 20)),
    "collar-blossom": lambda: collar("collar-blossom", stripes_multi([(170, 220, 250), (255, 200, 225)], 10, 1.0), (90, 90, 140), blossom),
    "bandana-fireworks": lambda: bandana("bandana-fireworks", scatter((22, 30, 80), burst_at([(240, 60, 60), (255, 255, 255), (255, 210, 80)], 22), 40, 8), (6, 10, 40)),
    "collar-pumpkin": lambda: collar("collar-pumpkin", stripes_multi([(246, 132, 30), (120, 60, 160)], 14, 1.0), (60, 20, 60), pumpkin),
    "scarf-harvest": lambda: scarf("scarf-harvest", scatter((214, 110, 40), leaf_at([(176, 40, 30), (240, 186, 60), (150, 70, 20)], 11), 120, 9), (100, 40, 10)),
    "collar-jingle": lambda: collar("collar-jingle", solid((30, 120, 60)), (8, 50, 20), bells),
}


if __name__ == "__main__":
    # Renders only pieces with no picture yet, so painted pieces are never overwritten. --all redoes every stand-in.
    import sys
    for pid, make in PIECES.items():
        if "--all" in sys.argv or pid in sys.argv[1:] or not os.path.exists(os.path.join(OUT, pid + ".webp")):
            make()
