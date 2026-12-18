"""Paint the Android app's icon and splash sources in resources/ from the Network biscuit (the cookie network mark) and
its app-icon tile (tools/brand/blue-tile.py): the orange biscuit on a yellow glow fading to deep blue.
Then @capacitor/assets turns them into every Android size (see the README, "Build the Android app").
Run from the repo root: python3 tools/app/make-resources.py   (needs numpy and Pillow)

  resources/icon-only.png         1024  the whole tile (older Android, and Play's listing)
  resources/icon-foreground.png   1024  the biscuit alone, sized like the tile's (@capacitor/assets insets it to the icon's visible area)
  resources/icon-background.png   1024  the glow and blue, no biscuit
  resources/splash.png            2732  the glow and blue with a smaller biscuit (launch screen)
  resources/splash-dark.png       2732  the same (the brand looks the same in dark mode)
"""
import os
import numpy as np
from PIL import Image, ImageFilter

BLUE_IN, BLUE_OUT = (40, 130, 240), (8, 40, 120)        # as tools/brand/blue-tile.py
GOLD, AMBER = (255, 222, 80), (255, 168, 36)
MARK = Image.open('design/brand/biscuit-whole.webp').convert('RGBA')

def smooth(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

# The yellow glow fading to blue, n pixels square; glow scales the splash's size against the whole square.
def tile(n, glow=1.0):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    d = np.hypot(x - n * .5, y - n * .47) / (n * .72 * glow)
    t = smooth(.25, 1.0, d)[..., None]; base = np.array(BLUE_IN, np.float32) * (1 - t) + np.array(BLUE_OUT, np.float32) * t
    core = smooth(.5, .05, d)[..., None]; warm = np.array(AMBER, np.float32) * (1 - core) + np.array(GOLD, np.float32) * core
    g = smooth(.68, .2, d)[..., None]
    return Image.fromarray(np.clip(base * (1 - g) + warm * g, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')

# The biscuit at scale s of an n-pixel square, centred a little high like the tile, with its soft navy shadow.
def biscuit(n, s):
    m = MARK.resize((round(n * s), round(n * s)), Image.LANCZOS)
    ox, oy = round(n / 2 - m.width * 511 / 1024), round(n * 492 / 1024 - m.height * 517 / 1024)
    shade = Image.new('RGBA', m.size, (4, 20, 60, 0)); shade.putalpha(m.getchannel('A').point(lambda v: int(v * .6)))
    sh = Image.new('RGBA', (n, n), (0, 0, 0, 0)); sh.paste(shade, (ox + round(n * .004), oy + round(n * .03)), shade)
    sh = sh.filter(ImageFilter.GaussianBlur(n * .02))
    top = Image.new('RGBA', (n, n), (0, 0, 0, 0)); top.paste(m, (ox, oy), m)
    return Image.alpha_composite(sh, top)

if __name__ == '__main__':
    os.makedirs('resources', exist_ok=True)
    Image.alpha_composite(tile(1024), biscuit(1024, .84)).convert('RGB').save('resources/icon-only.png', optimize=True)
    biscuit(1024, .84).save('resources/icon-foreground.png', optimize=True)
    tile(1024).convert('RGB').save('resources/icon-background.png', optimize=True)
    splash = Image.alpha_composite(tile(2732, .55), biscuit(2732, .34)).convert('RGB')
    splash.save('resources/splash.png', optimize=True); splash.save('resources/splash-dark.png', optimize=True)
    print('resources/: icon-only, icon-foreground, icon-background, splash, splash-dark')
