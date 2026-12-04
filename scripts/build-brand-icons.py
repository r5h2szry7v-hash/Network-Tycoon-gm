"""Build the Network Tycoon cookie network brand mark and its icon set.
Static final frame of design/cookie-network-mark.svg (Option C) with two weights:
  regular - app icons 180 px and up
  bold    - favicons (16-48 px): thicker links and larger nodes so the network survives tiny sizes
"""
import subprocess, sys
from pathlib import Path
NAVY, ORANGE, BG = '#101A3A', '#F68B2A', '#071a36'
BITES = [(341, 55), (376, 74), (410, 102)]
NODES = [(165, 203), (347, 203), (256, 361)]

def mark(weight='regular', outline=True):
    node_r, link_w, ring_w = (35, 23, 12) if weight == 'regular' else (47, 38, 18)
    bite = ''.join(f'<circle cx="{x}" cy="{y}" r="60"/>' for x, y in BITES)
    ring_bite = ''.join(f'<circle cx="{x}" cy="{y}" r="{60-ring_w}"/>' for x, y in BITES)
    a, b, c = NODES
    return f'''<defs>
<radialGradient id="ntm-bake" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="210" fx="190" fy="180"><stop offset="0" stop-color="#FFA552"/><stop offset=".55" stop-color="{ORANGE}"/><stop offset=".88" stop-color="#EA7B22"/><stop offset="1" stop-color="#D9661C"/></radialGradient>
<mask id="ntm-bites" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><g fill="#000">{bite}</g></mask>
<mask id="ntm-ring" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><g fill="#000">{ring_bite}</g></mask>
</defs>
{f'<circle cx="256" cy="256" r="{210+ring_w}" fill="{NAVY}" mask="url(#ntm-ring)"/>' if outline else ''}
<circle cx="256" cy="256" r="210" fill="url(#ntm-bake)" mask="url(#ntm-bites)"/>
<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}L{c[0]} {c[1]}Z" fill="none" stroke="{NAVY}" stroke-width="{link_w}" stroke-linejoin="round"/>
<g fill="{NAVY}">{''.join(f'<circle cx="{x}" cy="{y}" r="{node_r}"/>' for x, y in NODES)}</g>'''

def svg_transparent(weight):
    # tight square around the outlined cookie (radius 210 + ring)
    ring = 12 if weight == 'regular' else 18
    r = 210 + ring + 4
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{256-r} {256-r} {2*r} {2*r}" role="img" aria-label="Network Tycoon Games">'
            f'<title>Network Tycoon Games</title>{mark(weight)}</svg>\n')

def svg_tile(scale, weight='regular', radius=0):
    # opaque navy square; the outlined cookie (radius 222) spans `scale` of the width
    k = scale * 512 / (2 * 222)
    t = 256 - 256 * k
    bg = f'<rect width="512" height="512" rx="{radius}" fill="{BG}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{bg}'
            f'<g transform="translate({t:.2f} {t:.2f}) scale({k:.4f})">{mark(weight, outline=False)}</g></svg>\n')

def render(svg_text, out, px):
    tmp = Path(out).with_suffix('.tmp.svg'); tmp.write_text(svg_text)
    subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), '-o', str(out), str(tmp)], check=True)
    tmp.unlink()

if __name__ == '__main__':
    # Run from the repo root: python3 scripts/build-brand-icons.py
    from PIL import Image
    pub, icons, brand = Path('public'), Path('public/icons'), Path('design/brand')
    brand.mkdir(parents=True, exist_ok=True)
    (pub / 'favicon.svg').write_text(svg_transparent('bold'))
    (brand / 'cookie-network-mark-static.svg').write_text(svg_transparent('regular'))
    (brand / 'cookie-network-mark-small.svg').write_text(svg_transparent('bold'))
    (brand / 'app-icon-tile.svg').write_text(svg_tile(.84))
    (brand / 'app-icon-maskable.svg').write_text(svg_tile(.70))
    render(svg_transparent('bold'), pub / 'favicon-32-v6.png', 32)
    for px in (16, 32, 48): render(svg_transparent('bold'), brand / f'favicon-{px}.png', px)
    frames = [Image.open(brand / f'favicon-{px}.png') for px in (48, 32, 16)]
    frames[0].save(pub / 'favicon.ico', sizes=[(48, 48), (32, 32), (16, 16)], append_images=frames[1:])
    for px in (16, 32, 48): (brand / f'favicon-{px}.png').unlink()
    render(svg_tile(.84), icons / 'apple-touch-icon-v6.png', 180)
    render(svg_tile(.84), icons / 'network-tycoon-192-v6.png', 192)
    render(svg_tile(.84), icons / 'network-tycoon-512-v6.png', 512)
    render(svg_tile(.70), icons / 'network-tycoon-maskable-512-v6.png', 512)
    render(svg_tile(.84), brand / 'app-icon-1024.png', 1024)
    render(svg_transparent('regular'), brand / 'cookie-network-mark-1024.png', 1024)
