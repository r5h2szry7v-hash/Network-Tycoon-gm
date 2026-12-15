"""Paint the app-icon tile: the Network biscuit on its yellow glow, fading out to a deep blue at the edges (Gary, Dec 2026:
"keep the orange bone and yellow splash, fade into a complementary blue"). Writes design/brand/biscuit-icon-blue.webp,
which scripts/build-brand-icons.py turns into the app and touch icons.
Run from the repo root: python3 tools/brand/blue-tile.py   (needs numpy and Pillow)
"""
import numpy as np
from PIL import Image, ImageFilter

N = 1024
BLUE_IN, BLUE_OUT = (40, 130, 240), (8, 40, 120)        # bright azure near the glow, deep navy in the corners
GOLD, AMBER = (255, 222, 80), (255, 168, 36)            # the splash: yellow core, warm amber rim

def smooth(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

if __name__ == '__main__':
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    d = np.hypot(x - N * .5, y - N * .47) / (N * .72)   # distance from the glow's middle, a little above centre
    t = smooth(.25, 1.0, d)[..., None]; base = np.array(BLUE_IN, np.float32) * (1 - t) + np.array(BLUE_OUT, np.float32) * t
    core = smooth(.5, .05, d)[..., None]; warm = np.array(AMBER, np.float32) * (1 - core) + np.array(GOLD, np.float32) * core
    g = smooth(.68, .2, d)[..., None]                    # a short blend, so yellow never muddies into green-grey
    bg = Image.fromarray(np.clip(base * (1 - g) + warm * g, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    # the biscuit, inside the maskable safe circle, with a soft navy shadow under it
    s = .84; m = Image.open('design/brand/biscuit-whole.webp').convert('RGBA'); m = m.resize((round(N * s), round(N * s)), Image.LANCZOS)
    ox, oy = round(512 - 511 * s), round(492 - 517 * s)
    shade = Image.new('RGBA', m.size, (4, 20, 60, 0)); shade.putalpha(m.getchannel('A').point(lambda v: int(v * .6)))
    sh = Image.new('RGBA', (N, N), (0, 0, 0, 0)); sh.paste(shade, (ox + 4, oy + 30), shade); sh = sh.filter(ImageFilter.GaussianBlur(20))
    top = Image.new('RGBA', (N, N), (0, 0, 0, 0)); top.paste(m, (ox, oy), m)
    Image.alpha_composite(Image.alpha_composite(bg, sh), top).convert('RGB').save('design/brand/biscuit-icon-blue.webp', quality=94, method=6)
