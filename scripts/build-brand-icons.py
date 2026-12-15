"""Build the Network Tycoon icon set from the painted Network biscuit (Gary, Dec 2026; prompts in
design/art/brand-network-biscuit.md, sources in design/brand/):
  biscuit-icon-blue.webp - the biscuit on its yellow glow fading to blue (tools/brand/blue-tile.py): app icons
  biscuit-whole.webp - the transparent biscuit: favicons (cropped tight so it fills a browser tab)
Run from the repo root: python3 scripts/build-brand-icons.py
"""
import base64, io
from pathlib import Path
from PIL import Image

V = 'v8'  # bump with every new mark so browsers and the service worker fetch the new pictures

def tight(img, pad=.04):
    # the transparent biscuit cropped to a square around what is drawn, with a little room
    box = img.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    cx, cy, half = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, max(box[2] - box[0], box[3] - box[1]) / 2 * (1 + pad)
    return img.crop((round(cx - half), round(cy - half), round(cx + half), round(cy + half)))

def png(img, px, colors=0):
    # colors: keep the PNG small for the offline precache with a 256-colour palette (the glow tile dithers cleanly)
    im = img.resize((px, px), Image.LANCZOS)
    if colors: im = im.quantize(colors, method=Image.Quantize.MEDIANCUT if im.mode == 'RGB' else Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    out = io.BytesIO(); im.save(out, 'PNG', optimize=True); return out.getvalue()

if __name__ == '__main__':
    brand, pub, icons = Path('design/brand'), Path('public'), Path('public/icons')
    tile = Image.open(brand / 'biscuit-icon-blue.webp').convert('RGB')
    mark = tight(Image.open(brand / 'biscuit-whole.webp').convert('RGBA'))
    for name, px in (('apple-touch-icon', 180), ('network-tycoon-192', 192), ('network-tycoon-512', 512), ('network-tycoon-maskable-512', 512)):
        (icons / f'{name}-{V}.png').write_bytes(png(tile, px, 256))
    (pub / f'favicon-32-{V}.png').write_bytes(png(mark, 32))
    frames = [mark.resize((px, px), Image.LANCZOS) for px in (48, 32, 16)]
    frames[0].save(pub / 'favicon.ico', sizes=[(48, 48), (32, 32), (16, 16)], append_images=frames[1:])
    data = base64.b64encode(png(mark, 96)).decode()
    (pub / 'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="Network Tycoon Games">'
                                     f'<title>Network Tycoon Games</title><image width="96" height="96" href="data:image/png;base64,{data}"/></svg>\n')
