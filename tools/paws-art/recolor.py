"""Pawprint Pursuit unlockable pups: new coats for the regular Mack and Pooch pictures.

Each coat is a colour rule applied only to the pixels of the pup's coat (picked out by hue,
saturation and brightness), so eyes, nose, tongue, collar tag and outlines keep their colours.
Run from the repository root:  python3 tools/paws-art/recolor.py [--preview DIR]
Writes public/paws/images/pups/<id>.webp, plus <id>-puppy.svg and <id>-puppy-still.svg recoloured
from the Puppy mode art (public/images/companions/), whose eyes, tongue and blush are left untouched.
"""
import re
import xml.etree.ElementTree as ET
import colorsys, sys, os
from PIL import Image

SRC = {"tan": "public/images/dog-tan.webp", "dark": "public/images/dog-dark.webp"}
OUT = "public/paws/images/pups"

def hsv(px):
    r, g, b = (c / 255 for c in px[:3])
    return colorsys.rgb_to_hsv(r, g, b)

# How much of each pixel is coat, from 0 to 1. Soft edges on every range, so pixels where the
# coat meets an outline or an inner ear blend instead of flipping, which would leave speckles.
def ramp(x, a, b, c, d):
    """0 below a, rising to 1 at b, 1 until c, falling to 0 at d."""
    if x <= a or x >= d: return 0.0
    if x < b: return (x - a) / (b - a)
    if x > c: return (d - x) / (d - c)
    return 1.0
def tan_coat(h, s, v):
    h *= 360
    return ramp(h, 12, 22, 44, 52) * ramp(s, 0.08, 0.18, 0.66, 0.8) * ramp(v, 0.5, 0.66, 1.01, 1.02)
def dark_coat(h, s, v):
    h = h * 360 - (360 if h * 360 > 180 else 0)   # so the purple-black and red-black hues sit together
    return ramp(h, -70, -55, 22, 34) * ramp(s, -1, 0, 0.42, 0.6) * ramp(v, 0.03, 0.09, 0.38, 0.5)

COATS = {
    # Pooch, lightened and softened to a cream coat.
    "biscuit": ("tan", tan_coat, lambda h, s, v: (h, s * 0.42, min(1, v + (1 - v) * 0.45))),
    # Pooch, silver-grey with a cool tint.
    "smokey": ("tan", tan_coat, lambda h, s, v: (215 / 360, min(s, 0.5) * 0.13, v * 0.9)),
    # Mack, black turned to chocolate brown.
    "cocoa": ("dark", dark_coat, lambda h, s, v: (22 / 360, 0.55, min(1, v * 1.55 + 0.13))),
    # Mack, black turned to slate blue.
    "blue": ("dark", dark_coat, lambda h, s, v: (212 / 360, 0.3, min(1, v * 1.6 + 0.16))),
}

def build(coat_id, preview=None):
    base, is_coat, change = COATS[coat_id]
    im = Image.open(SRC[base]).convert("RGBA")
    px = im.load(); mask = Image.new("L", im.size, 0); mp = mask.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, s, v = hsv((r, g, b))
            w = is_coat(h, s, v)
            if w <= 0: continue
            nh, ns, nv = change(h, s, v)
            nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
            px[x, y] = (round(r + (nr * 255 - r) * w), round(g + (ng * 255 - g) * w), round(b + (nb * 255 - b) * w), a)
            mp[x, y] = round(255 * w)
    if preview:
        mask.save(os.path.join(preview, f"mask-{coat_id}.png"))
    return im

PUPPY_SRC = {"tan": "public/images/companions/pooch{}.svg", "dark": "public/images/companions/mack{}.svg"}
SKIP_IDS = {"eye-l", "eye-r", "tongue", "blush"}
SVG_NS = "http://www.w3.org/2000/svg"

def recolor_hex(hex_color, is_coat, change):
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    h, s, v = hsv((r, g, b))
    w = is_coat(h, s, v)
    if w <= 0: return hex_color
    nr, ng, nb = colorsys.hsv_to_rgb(*change(h, s, v))
    mix = lambda o, n: round(o + (n * 255 - o) * w)
    return "#%02x%02x%02x" % (mix(r, nr), mix(g, ng), mix(b, nb))

def build_puppy(coat_id, suffix):
    base, is_coat, change = COATS[coat_id]
    ET.register_namespace("", SVG_NS)
    tree = ET.parse(PUPPY_SRC[base].format(suffix))
    def walk(el):
        if el.get("id") in SKIP_IDS: return
        for attr in ("fill", "stroke", "stop-color"):
            value = el.get(attr)
            if value and re.fullmatch(r"#[0-9a-fA-F]{6}", value):
                el.set(attr, recolor_hex(value.lower(), is_coat, change))
        for child in el: walk(child)
    walk(tree.getroot())
    return ET.tostring(tree.getroot(), encoding="unicode")

if __name__ == "__main__":
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    os.makedirs(preview or OUT, exist_ok=True)
    for coat_id in COATS:
        im = build(coat_id, preview)
        path = os.path.join(preview or OUT, f"{coat_id}.webp")
        im.save(path, "WEBP", quality=88, method=6)
        print(path, os.path.getsize(path), "bytes")
        for suffix in ("", "-still"):
            path = os.path.join(preview or OUT, f"{coat_id}-puppy{suffix}.svg")
            with open(path, "w") as f: f.write(build_puppy(coat_id, suffix))
            print(path, os.path.getsize(path), "bytes")
