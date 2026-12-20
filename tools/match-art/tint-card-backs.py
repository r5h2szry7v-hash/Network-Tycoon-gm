"""Tinted copies of Match Garden's painted card back, one per card-back theme you can buy.

The painted back (public/match/art/card-back.webp, art batch 14) is violet. Every other theme in the
`themes` list in public/match/index.html gets its own copy: only the violet paint is recoloured, top to
bottom from the theme's first colour to its second, so the cream daisy and its gold centre stay as painted.
Writes public/match/art/card-back-<theme-name>.webp. Run after changing the painting or the themes:

    python3 tools/match-art/tint-card-backs.py
"""
import re
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public" / "match" / "art"


def rgb_to_hsv(a):
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn
    h = np.zeros_like(mx)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    nz = d > 1e-6
    i = nz & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = nz & (mx == g) & (mx != r); h[i] = (b - r)[i] / d[i] + 2
    i = nz & (mx == b) & (mx != r) & (mx != g); h[i] = (r - g)[i] / d[i] + 4
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    return h * 60, s, mx


def hsv_to_rgb(h, s, v):
    c = v * s
    x = c * (1 - np.abs((h / 60) % 2 - 1))
    m = v - c
    k = (h // 60).astype(int) % 6
    z = np.zeros_like(h)
    r = np.choose(k, [c, x, z, z, x, c]); g = np.choose(k, [x, c, c, x, z, z]); b = np.choose(k, [z, z, x, c, c, x])
    return np.stack([r + m, g + m, b + m], -1)


def hex_hsv(hx):
    return [float(t[0]) for t in rgb_to_hsv(np.array([[int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)]]))]


def main():
    page = (ROOT / "public" / "match" / "index.html").read_text(encoding="utf8")
    themes = re.findall(r"\{name:'([^']+)',cost:(\d+),colors:\['(#[0-9a-f]{6})','(#[0-9a-f]{6})'\]\}", page.split("themes=[", 1)[1].split("];", 1)[0])
    src = Image.open(ART / "card-back.webp").convert("RGBA")
    a = np.asarray(src).astype(np.float64) / 255
    h, s, v = rgb_to_hsv(a[..., :3])
    paint = (h > 235) & (h < 320) & (s > 0.25)
    bh, bs, bv = np.median(h[paint]), np.median(s[paint]), np.median(v[paint])
    y = np.linspace(0, 1, a.shape[0])[:, None] * np.ones(a.shape[:2])
    for name, cost, c0, c1 in themes[1:]:
        (h0, s0, v0), (h1, s1, v1) = hex_hsv(c0), hex_hsv(c1)
        dh = ((h1 - h0 + 180) % 360) - 180
        th = (h0 + dh * y) % 360
        ts, tv = s0 + (s1 - s0) * y, v0 + (v1 - v0) * y
        nh = np.where(paint, th + (h - bh) * 0.3, h) % 360
        ns = np.where(paint, np.clip(s * ts / bs, 0, 1), s)
        nv = np.where(paint, np.clip(v * tv / bv, 0, 1), v)
        out = np.dstack([hsv_to_rgb(nh, ns, nv), a[..., 3:]])
        slug = re.sub(r"[^a-z]+", "-", name.lower())
        Image.fromarray((out * 255).round().astype(np.uint8), "RGBA").save(ART / f"card-back-{slug}.webp", "WEBP", quality=84, method=6, alpha_quality=92)
        print("card-back-" + slug)


if __name__ == "__main__":
    main()
