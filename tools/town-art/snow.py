#!/usr/bin/env python3
"""Snow for Mack and Pooch's town (home story chapter 4, Snow day), painted from the town's own art.

    python3 tools/town-art/snow.py            # needs Pillow and numpy

Writes public/images/town/snow/:
  backdrop-<tall|wide>-<day|night>.webp   the four backdrops with snowy hills, trees and square
  <game>.webp                             a see-through layer of snow for each building, drawn over its lights-off or lights-on picture

Snow keeps the light and shade of the painting under it (its brightness picks a colour between blue shadow and white), so
shingles, bushes and hills still read. Thick lobed drifts are then laid along the roofs' upper edges and on the square.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
TOWN = ROOT / "public/images/town"
OUT = TOWN / "snow"
RNG = np.random.default_rng(4)
DAY = [(128, 164, 218), (205, 224, 249), (255, 255, 255)]
NIGHT = [(40, 58, 124), (112, 140, 212), (206, 224, 255)]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    """Gaussian blur of a 0..1 field; wide ones run at a quarter size."""
    h, w = a.shape
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    if r > 12:
        im = im.resize((max(1, w // 4), max(1, h // 4)), Image.BILINEAR).filter(ImageFilter.GaussianBlur(r / 4)).resize((w, h), Image.BICUBIC)
    else:
        im = im.filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im, np.float32) / 255


def noise(h, w, cy, cx):
    """Soft value noise, 0..1, with cells about cy x cx pixels."""
    g = RNG.random((int(h / cy) + 3, int(w / cx) + 3)) * 255
    return np.asarray(Image.fromarray(g.astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255


def hsv(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.maximum(mx - mn, 1e-5)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, np.where(mx > 0, d / np.maximum(mx, 1e-5), 0), mx


def ramp(t, cols):
    c = np.array(cols, np.float32) / 255
    t = np.clip(t, 0, 1)[..., None]
    return np.where(t < .5, c[0] + (c[1] - c[0]) * t * 2, c[1] + (c[2] - c[1]) * (t * 2 - 1))


def lum(rgb):
    return rgb @ np.array([.3, .59, .11], np.float32)


def rank(l, m):
    """Brightness as 0..1 between the darkest and lightest parts of the masked area."""
    v = l[m > .5]
    lo, hi = np.percentile(v, [4, 96]) if v.size else (0, 1)
    return np.clip((l - lo) / max(hi - lo, .05), 0, 1)


FLOWERS = {"tall": [(.26, .402, .05), (.72, .401, .05), (.068, .486, .05), (.935, .483, .05)], "wide": [(.3, .477, .024), (.687, .477, .024), (.05, .547, .03), (.946, .555, .032)]}
FLIES = {"tall": [(.08, .438, .03), (.202, .486, .03), (.77, .489, .03), (.812, .423, .03)], "wide": [(.138, .53, .02), (.36, .525, .02), (.686, .535, .02), (.87, .518, .02)]}


def backdrop(name):
    im = Image.open(TOWN / f"backdrop-{name}.webp").convert("RGB")
    a = np.array(im, np.float32) / 255
    h, w, _ = a.shape
    for fx, fy, r in FLOWERS[name.split("-")[0]] + (FLIES[name.split("-")[0]] if name.endswith("night") else []):  # no daisies or fireflies in the snow
        x, y0, rx, ry = int(fx * w), int(fy * h), int(r * w), int(r * w * .6)
        side = 1 if fx < .8 and not .45 < fx < .6 else -1  # copy the lawn beside it, away from the lane
        ys, xs = slice(max(0, y0 - ry), y0 + ry), np.arange(max(0, x - rx), min(w, x + rx))
        yy, xx = np.mgrid[ys, 0:len(xs)]
        m = (1 - smooth(.7, 1, np.hypot((xs[xx] - x) / rx, (yy - y0) / ry)))[..., None]
        a[ys, xs[0]:xs[-1] + 1] = a[ys, xs[0]:xs[-1] + 1] * (1 - m) + a[ys, xs[0] + side * 2 * rx:xs[-1] + 1 + side * 2 * rx] * m
    night, tall = name.endswith("night"), name.startswith("tall")
    cols = NIGHT if night else DAY
    y = np.arange(h, dtype=np.float32)[:, None] / h
    hue, sat, _ = hsv(a)
    top = .53 if tall else .607   # where the cobbled square begins
    green = smooth(48, 60, hue) * (1 - np.where((y > (.27 if tall else .36)) & night, smooth(196, 208, hue), smooth(168, 185, hue))) * smooth(.12, .3, sat) * smooth(.03, .05, y + 0 * hue) * (1 - smooth(top, top + .01, y))
    green = blur(green, 1.6)
    l = lum(a)
    t = rank(l, green)
    snow = ramp(.2 + .85 * t ** .8, cols)
    # Leaves keep a little of their own green in the deepest shade, so trees still look like trees under the snow.
    keep = (1 - smooth(.02, .3, t)) * (.35 if night else .5)
    out = a * (1 - (green * (1 - keep))[..., None]) + snow * (green * (1 - keep))[..., None]
    # The square and the lane: drifts with a soft relief, stones showing through here and there.
    stone = np.where(y + 0 * hue > top, 1, smooth(.3, .33, y) * (1 - smooth(40, 50, hue)) * smooth(.12, .2, sat) if not night else smooth(.33, .36, y) * (1 - green) * smooth(.3, .4, l))
    lane = np.abs(np.arange(w)[None, :] / w - (.5 if tall else .55)) < .17
    stone = blur(np.where(y > top, 1, stone * lane).astype(np.float32), 2)
    depth = np.clip((y - .3) / .7, .05, 1)
    big, mid, fine = noise(h, w, h * .035, w * .16), noise(h, w, h * .014, w * .06), noise(h, w, 9, 22)
    field = big * .55 + mid * .33 + fine * .12
    cover = smooth(.33, .43, field + .1 * (1 - depth) * (y < .75))
    relief = blur(field, 11)
    gy, gx = np.gradient(relief)
    shade = np.clip(.72 + (gx * -.4 + gy * 1.0) * (30 if tall else 26), 0, 1)
    lip = np.clip(cover - np.roll(blur(cover, 3), -5, 0), 0, 1)      # the lit upper edge
    under = np.clip(np.roll(blur(cover, 5), 9, 0) - cover, 0, 1)     # soft shade on the stones below a drift
    ground = ramp(np.clip((.35 + .6 * shade if night else shade * .95) + lip * .25, .1, 1), cols)
    cool = a * (np.array([.62, .7, .98]) if night else np.array([.86, .93, 1.12]))
    cool = cool * (1 - .45 * under[..., None])
    sq = cool * (1 - cover[..., None] * .96) + ground * cover[..., None] * .96
    out = out * (1 - stone[..., None]) + sq * stone[..., None]
    # Winter air: the low sky and far hills fade a little toward the snow's colour.
    haze = np.exp(-((y - (.28 if tall else .36)) / .09) ** 2) * (.22 if night else .3)
    air = np.array(cols[1], np.float32) / 255
    out = out * (1 - haze[..., None]) + air * haze[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(OUT / f"backdrop-{name}.webp", quality=80, method=6)


# Roof areas in each building's 1024 x 1536 picture (polygons) and the colour there that takes snow.
ROOFS = {
    "paws": ([[(205, 610), (819, 610), (819, 993), (205, 993)]], "red"),
    "flow": ([[(406, 492), (639, 492), (639, 600), (406, 600)]], "teal"),
    "match": ([[(147, 686), (881, 686), (881, 1055), (147, 1055)]], "green"),
    "tinker": ([[(481, 733), (598, 766), (610, 840), (666, 881), (721, 827), (809, 993), (809, 1061), (659, 1061)], [(225, 1034), (467, 737), (492, 788), (266, 1065)]], "brown"),
    "rescue": ([[(174, 625), (856, 625), (856, 1040), (174, 1040)]], "green"),
}
# Ledges that carry a drift: polylines along an upward edge, with how thick the snow lies.
LEDGES = {
    "starlight": [
        ([(482, 548), (560, 534), (640, 556), (706, 624)], 40),
        ([(246, 848), (369, 877), (522, 885), (686, 872), (801, 836)], 20),
        ([(195, 934), (238, 922)], 22),
        ([(803, 913), (842, 909)], 22),
    ],
    "paws": [
        ([(455, 651), (586, 659)], 34),
        ([(233, 954), (442, 647)], 26),
        ([(668, 975), (799, 958)], 28),
        ([(594, 631), (707, 633)], 30),
        ([(377, 1141), (549, 1141)], 20),
    ],
    "flow": [
        ([(242, 840), (786, 834)], 28),
        ([(420, 582), (520, 537), (625, 582)], 20),
        ([(365, 1149), (524, 1149)], 20),
        ([(614, 657), (664, 666)], 14),
    ],
    "match": [
        ([(389, 762), (467, 723), (557, 715), (645, 750), (721, 827)], 38),
        ([(164, 1020), (287, 987)], 26),
        ([(758, 991), (864, 1020)], 26),
        ([(250, 698), (403, 698)], 26),
        ([(287, 647), (369, 647)], 16),
        ([(307, 1040), (852, 1040)], 28),
    ],
    "tinker": [
        ([(496, 741), (598, 770)], 28),
        ([(598, 721), (709, 721)], 24),
        ([(686, 1040), (799, 999)], 24),
        ([(250, 995), (455, 770)], 22),
    ],
    "rescue": [
        ([(442, 657), (614, 717)], 30),
        ([(618, 627), (774, 627)], 30),
        ([(668, 1022), (842, 1004)], 28),
        ([(197, 999), (389, 696)], 24),
        ([(195, 1266), (233, 1266)], 16),
        ([(262, 1288), (303, 1288)], 16),
        ([(512, 1286), (555, 1286)], 16),
        ([(772, 1241), (815, 1241)], 16),
    ],
    "tangle": [
        ([(217, 979), (365, 860), (483, 680)], 24),
        ([(594, 680), (688, 844), (819, 975)], 24),
        ([(381, 934), (496, 825), (618, 938)], 20),
    ],
    "tycoon2": [
        ([(205, 434), (707, 428), (844, 453)], 30),
        ([(203, 682), (707, 682), (842, 692)], 18),
        ([(203, 913), (707, 913), (842, 922)], 18),
        ([(197, 1141), (317, 1141)], 18),
        ([(604, 1141), (842, 1149)], 18),
        ([(344, 1147), (582, 1147)], 24),
        ([(647, 303), (715, 303)], 14),
    ],
}
# Where the front steps are (x from, x to): snow banks up along the rest of the wall.
STEPS = {"starlight": (250, 557), "paws": (319, 590), "flow": (330, 543), "match": (461, 674), "tinker": (287, 614), "rescue": (285, 547), "tangle": (262, 590), "tycoon2": (360, 590)}
HUES = {"red": (lambda h: np.maximum(1 - smooth(12, 22, h), smooth(335, 345, h)), .45), "teal": (lambda h: smooth(150, 160, h) * (1 - smooth(195, 205, h)), .3),
        "green": (lambda h: smooth(44, 54, h) * (1 - smooth(150, 165, h)), .3), "brown": (lambda h: np.maximum(1 - smooth(26, 32, h), smooth(335, 345, h)), .3)}


def drift(size, line, thick, seed):
    """A pillow of snow along a polyline: a lobed lower edge, rounded light, and its height field for shading."""
    rng = np.random.default_rng(seed)
    big = Image.new("L", size, 0)
    d = ImageDraw.Draw(big)
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        n = max(2, int(np.hypot(x1 - x0, y1 - y0) / (thick * .28)))
        for i in range(n + 1):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            r = thick * (.42 + .2 * rng.random())
            d.ellipse([x - r * 1.25, y - r, x + r * 1.25, y + r], fill=255)
            if rng.random() < .3:  # a soft drip over the edge
                q = r * (.5 + .3 * rng.random())
                d.ellipse([x - q, y + r * .1, x + q, y + r * (1.2 + .6 * rng.random())], fill=255)
    return np.asarray(big, np.float32) / 255


def building(game):
    im = Image.open(TOWN / f"{game}-on.webp").convert("RGBA")
    p = np.asarray(im, np.float32) / 255
    a, alpha = p[..., :3], p[..., 3]
    h, w = alpha.shape
    hue, sat, _ = hsv(a)
    l = lum(a)
    # Leaves and bushes anywhere on the house get a dusting on their lit side.
    leaf = smooth(56, 66, hue) * (1 - smooth(150, 165, hue)) * smooth(.5, .66, sat)
    if game == "tangle":
        leaf[:1050] = 0  # its green roof bulbs are not leaves
    roof = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(roof)
    polys, paint = ROOFS.get(game, ([], "green"))
    for poly in polys:
        d.polygon(poly, fill=255)
    of, least = HUES[paint]
    roof = blur(np.asarray(roof, np.float32) / 255 * of(hue) * smooth(least - .1, least + .05, sat), 1.6)
    tl = rank(l, leaf * alpha)
    tr = rank(blur(l, 1.2), roof * alpha)
    dust = leaf * (1 - roof) * smooth(.25, .6, tl) * .92
    cover = np.maximum(dust, roof * .97)
    tone = np.where(roof > .3, .3 + .72 * tr ** .75, .35 + .7 * tl)
    col = ramp(tone, DAY)
    a_out = cover * alpha
    # Drifts, with their own rounded light: a shadow is cast on the wall below first.
    pile = np.zeros((h, w), np.float32)
    for i, (line, thick) in enumerate(LEDGES.get(game, [])):
        pile = np.maximum(pile, drift((w, h), line, thick, i + len(game)))
    # Snow banked against the foot of the walls, either side of the steps.
    cols = [x for x in range(0, w, 24) if alpha[:, x].max() > .5]
    foot = [(x, h - 1 - int(np.argmax(alpha[::-1, x] > .5)) - 6) for x in cols]
    low = max(y for _, y in foot) - 110
    foot = [q for q in foot if q[1] > low]
    for side in ([q for q in foot if q[0] < STEPS[game][0]], [q for q in foot if q[0] > STEPS[game][1]]):
        if len(side) > 1:
            pile = np.maximum(pile, drift((w, h), side, 40, side[0][0]))
    # Festive bulbs shine through the snow.
    bulb = smooth(.5, .65, sat) * smooth(.6, .7, a.max(-1)) * np.maximum(smooth(75, 90, hue), 1 - smooth(8, 18, hue)) if game == "tangle" else None
    if pile.any():
        pile = smooth(.35, .65, blur(pile, 5))
        if bulb is not None:
            pile *= 1 - smooth(.1, .35, blur(bulb * alpha, 4))
        cast = np.clip(np.roll(blur(pile, 8), 14, 0) - pile, 0, 1) * alpha * .5
        shadow = np.array([.16, .2, .42])
        a2 = cast + a_out * (1 - cast)
        col = (shadow * cast[..., None] + col * (a_out * (1 - cast))[..., None]) / np.maximum(a2, 1e-4)[..., None]
        a_out = a2
        height = blur(pile, 9)
        gy, gx = np.gradient(height)
        light = np.clip(.8 + gy * 13 - gx * 5, 0, 1)
        pc = ramp(light, DAY)
        a3 = pile + a_out * (1 - pile)
        col = (pc * pile[..., None] + col * (a_out * (1 - pile))[..., None]) / np.maximum(a3, 1e-4)[..., None]
        a_out = a3
    a_out = np.where(a_out < .02, 0, a_out)
    out = np.dstack([np.clip(col, 0, 1), np.clip(a_out, 0, 1)])
    Image.fromarray((out * 255).astype(np.uint8), "RGBA").save(OUT / f"{game}.webp", quality=80, alpha_quality=85, method=6)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    only = sys.argv[1:]
    for n in ("tall-day", "tall-night", "wide-day", "wide-night"):
        if not only or n in only:
            backdrop(n)
    for g in ("starlight", "paws", "flow", "match", "tinker", "rescue", "tangle", "tycoon2"):
        if not only or g in only:
            building(g)
