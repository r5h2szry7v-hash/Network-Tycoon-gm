#!/usr/bin/env python3
"""Build Mack and Pooch's runtime SVGs from the traced source art.

  python3 tools/companion-art/build.py            write public/images/companions/*.svg
  python3 tools/companion-art/build.py --check    exit 1 if the committed files are out of date

Source: design/companions/source-trace.svg (both dogs, flat colour-traced paths, no layers).
For each dog the build:
  1. reads the dog's paths and converts every curve to cubics,
  2. applies the "puppy" warp (bigger head and eyes, shorter muzzle) as one smooth field over every
     control point, so stacked shapes stay aligned and no gaps open,
  3. gathers the eye and tongue shapes into named parts (the swap contract in
     docs/COMPANION-ASSET-PIPELINE.md) and adds catchlights, cheek blush and a tongue outline,
  4. crops to the dog with the paws on the bottom edge and writes three files:
       <id>.svg        animated (blink + tongue), for <img> when motion is allowed
       <id>-still.svg  same art, no animation (reduced motion, canvas drawing)
       <id>-blink.svg  eyes-closed frame (canvas drawing on the Network Tycoon road)

When layered art arrives, give it the same part IDs and write the three variants from it directly; the
warp and part-gathering steps exist only because the trace has no layers.
"""
import math
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parent))
import geom  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'design' / 'companions' / 'source-trace.svg'
OUT = ROOT / 'public' / 'images' / 'companions'
NS = '{http://www.w3.org/2000/svg}'
WIDTH = 480  # intrinsic width in CSS px; height follows the art


def read_paths():
    tree = ET.parse(SOURCE)
    parent = {c: p for p in tree.iter() for c in p}
    out = []
    for el in tree.iter(NS + 'path'):
        fill = el.get('fill') or parent[el].get('fill')
        out.append({'fill': fill.lower(), 'subs': geom.parse(el.get('d'))})
    return out


def center(b):
    return ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)


def find(paths, fill, near):
    """The path of this fill whose bbox centre is nearest `near`."""
    cands = [p for p in paths if p['fill'] == fill]
    return min(cands, key=lambda p: math.dist(center(geom.bbox(p['subs'])), near))


def inside(b, box, pad=1.5):
    return b[0] >= box[0] - pad and b[1] >= box[1] - pad and b[2] <= box[2] + pad and b[3] <= box[3] + pad


# ----- warps ------------------------------------------------------------------------------------------
def bulge(c, r, k):
    """Magnify by (1 + k) at c, falling smoothly to 1 at radius r. Monotonic for k < 1.2."""
    def f(p):
        dx, dy = p[0] - c[0], p[1] - c[1]
        d2 = (dx * dx + dy * dy) / (r * r)
        if d2 >= 1:
            return p
        s = 1 + k * (1 - d2) ** 2
        return (c[0] + dx * s, c[1] + dy * s)
    return f


def nudge(c, r, v):
    """Move points near c by v, falling smoothly to nothing at radius r."""
    def f(p):
        d2 = ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2) / (r * r)
        if d2 >= 1:
            return p
        w = (1 - d2) ** 2
        return (p[0] + v[0] * w, p[1] + v[1] * w)
    return f


def stretch_y(y0, y1, s):
    """Scale y about y1 by s above y0..y1 blend: points above y0 get the full scale, below y1 none."""
    def f(p):
        if p[1] >= y1:
            return p
        t = 1.0 if p[1] <= y0 else (y1 - p[1]) / (y1 - y0)
        t = t * t * (3 - 2 * t)
        return (p[0], p[1] + (p[1] - y1) * (s - 1) * t)
    return f


def slim(cx, k_head, k_body, y_head, y_body, inner, outer):
    """Pull the sides in toward x = cx. Points within `inner` of cx stay put (the face); the pull grows to
    full strength by `outer` and is k_head above y_head, k_body below y_body, blended between."""
    def f(p):
        dx = p[0] - cx
        t = min(1.0, max(0.0, (abs(dx) - inner) / (outer - inner)))
        g = t * t * (3 - 2 * t)
        u = min(1.0, max(0.0, (p[1] - y_head) / (y_body - y_head)))
        k = k_head + (k_body - k_head) * u * u * (3 - 2 * u)
        return (cx + dx * (1 - k * g), p[1])
    return f


def tuck(anchor, c, r, amount):
    """Draw the shapes around c (within r) toward anchor: shortens an ear toward where it meets the head."""
    def f(p):
        d2 = ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2) / (r * r)
        if d2 >= 1:
            return p
        w = amount * (1 - d2) ** 2
        return (p[0] + (anchor[0] - p[0]) * w, p[1] + (anchor[1] - p[1]) * w)
    return f


def soft_ellipses(zones):
    """0 inside any zone, rising smoothly to 1 a little outside it: where smoothing may move points."""
    def w(p):
        out = 1.0
        for (cx, cy), rx, ry in zones:
            d = math.sqrt(((p[0] - cx) / rx) ** 2 + ((p[1] - cy) / ry) ** 2)
            t = min(1.0, max(0.0, (d - .85) / .3))
            out *= t * t * (3 - 2 * t)
        return out
    return w


def chain(*fs):
    def g(p):
        for f in fs:
            p = f(p)
        return p
    return g


# ----- dogs ------------------------------------------------------------------------------------------
DOGS = {
    'mack': {
        'side': lambda b: b[2] <= 450,
        'eyes': [('#020101', (194, 139)), ('#020101', (296, 118))],
        'tongue': ('#fa7482', (283, 280)),
        'sparkles': [(200, 148, 2.6), (290, 126, 2.2)],  # second catchlight per eye, source coords
        'nose': (288, 185),
        'head': (232, 150),
        'blush': [((176, 218), 17, 11), ((330, 196), 13, 9)],
        'lids': ['#312728', '#312728'],
        'outline': '#200b05',
        # Mack only: fewer tufts, slimmer sides, smaller ears (source coordinates)
        'smooth': {'sigma': 14, 'protect': [((248, 172), 92, 96),                        # brows, eyes, nose
                                            ((115, 388), 72, 42), ((350, 388), 72, 42)],  # paws (toe lines)
                   'keep_inside': (188, 218, 332, 292),  # mouth: lips, teeth and inside stay exact
                   'face_sigma': 4},  # lighter smoothing inside the face area (brows, cheeks); ink lines stay exact
        'paws': [((122, 414), 84, .3), ((348, 414), 84, .3)],  # bigger puppy paws: centre, reach, growth
        'slim': {'cx': 232, 'k_head': .06, 'k_body': .14, 'y_head': 150, 'y_body': 260, 'inner': 70, 'outer': 190},
        'ears': [((150, 62), (92, 118), 88, .26), ((292, 40), (340, 76), 72, .26)],
    },
    'pooch': {
        'side': lambda b: b[0] >= 450,
        'eyes': [('#200b05', (649, 121)), ('#200b05', (741, 141))],
        'tongue': ('#fa7e7b', (678, 240)),
        'sparkles': [(651, 131, 2.6), None],  # Pooch's right eye already has a traced second sparkle
        'nose': (701, 189),
        'head': (690, 135),
        'blush': [((618, 176), 14, 9), ((741, 199), 10, 7)],
        'lids': ['#f2b676', '#f2b676'],  # fur colour behind each eye, shown while it blinks
        'outline': '#421806',
        'smooth': {'sigma': 11, 'protect': [((692, 150), 84, 78),                        # brows, eyes, nose
                                            ((570, 368), 50, 30), ((736, 370), 50, 30),   # paws (toe lines)
                                            ((650, 290), 62, 40),                         # collar and tag
                                            ((653, 392), 46, 16)],                        # sill line between paws
                   'keep_inside': (628, 165, 728, 292),  # mouth
                   'keep_box': (596, 244, 702, 326),     # collar, buckle and tag stay exact
                   'face_sigma': 4},
        'slim': {'cx': 680, 'k_head': .03, 'k_body': .08, 'y_head': 160, 'y_body': 260, 'inner': 60, 'outer': 160},
        'ears': [((640, 74), (585, 66), 70, .22), ((762, 92), (800, 122), 58, .22)],
        'paws': [((570, 384), 68, .3), ((736, 386), 68, .3)],
    },
}


PUPPY = {'head': .22, 'eye': .45, 'muzzle': .24, 'nose': -.08, 'eye_drop': 5}


def puppy_warp(cfg, eyes, P=None):
    """Compose the warp step by step; each step's centre is taken through the steps before it."""
    P = P or PUPPY
    fs = []
    now = lambda p: chain(*fs)(p)
    if 'slim' in cfg:
        fs.append(slim(**cfg['slim']))
    for anchor, c, r, amount in cfg.get('ears', []):
        fs.append(tuck(now(anchor), now(c), r, amount))
    for c, r, k in cfg.get('paws', []):
        fs.append(bulge(now(c), r, k))
    fs.append(bulge(now(cfg['head']), 215, P['head']))           # rounder, bigger head; paws untouched
    for e in eyes:                                         # bigger, rounder eyes, a little lower
        c, r = now(center(e)), max(e[2] - e[0], e[3] - e[1]) / 2 * (1 + P['head'])
        fs.append(bulge(c, r * 2.3, P['eye']))
        fs.append(nudge(c, r * 2.6, (0, P['eye_drop'])))
    ec = [now(center(e)) for e in eyes]
    n = now(cfg['nose'])
    m = ((ec[0][0] + ec[1][0]) / 2, (ec[0][1] + ec[1][1]) / 2)
    fs.append(nudge(n, 80, ((m[0] - n[0]) * P['muzzle'], (m[1] - n[1]) * P['muzzle'])))  # shorter muzzle
    fs.append(bulge(now(cfg['nose']), 40, P['nose']))      # slightly smaller nose
    return chain(*fs)


def build_dog(paths, cfg):
    mine = [dict(p, bb=geom.bbox(p['subs'])) for p in paths if cfg['side'](geom.bbox(p['subs']))]
    order = {id(p): i for i, p in enumerate(mine)}

    def cluster(seed):
        box = seed['bb']
        i0 = order[id(seed)]
        return [p for p in mine if p is seed or (order[id(p)] > i0 and inside(p['bb'], box))]

    eye_seeds = [find(mine, f, c) for f, c in cfg['eyes']]
    eyes = [cluster(s) for s in eye_seeds]
    tseed = find(mine, *cfg['tongue'])
    tongue = cluster(tseed)
    if 'smooth' in cfg:
        keep = {id(p) for part in eyes + [tongue] for p in part}
        weight = soft_ellipses(cfg['smooth']['protect'])
        for p in mine:
            b = p['bb']
            if id(p) in keep or (b[2] - b[0]) * (b[3] - b[1]) < 60 or any(inside(b, cfg['smooth'].get(k, (0, 0, 0, 0)), 0) for k in ('keep_inside', 'keep_box')):
                continue
            p['subs'] = geom.smooth_subs(p['subs'], cfg['smooth']['sigma'], weight)
            fs = cfg['smooth'].get('face_sigma')
            small_ink = p['fill'] == cfg['outline'] and (b[2] - b[0]) * (b[3] - b[1]) < 10000
            if fs and not small_ink:
                face = soft_ellipses(cfg['smooth']['protect'][:1])
                p['subs'] = geom.smooth_subs(p['subs'], fs, lambda q: 1 - face(q))
    warp = puppy_warp(cfg, [s['bb'] for s in eye_seeds])
    return mine, eyes, tongue, warp


# ----- output ----------------------------------------------------------------------------------------
STYLE = {
    'mack': (5.6, 0.0, 2.1),   # blink cycle s, blink delay s, tongue cycle s
    'pooch': (4.4, 1.3, 1.5),
}


def anim_css(dog):
    blink, delay, pant = STYLE[dog]
    return (
        '@media (prefers-reduced-motion:no-preference){'
        '#eye-l,#eye-r{transform-box:fill-box;transform-origin:50% 62%;'
        f'animation:blink {blink}s {delay}s infinite}}'
        '#eye-l .in,#eye-r .in{transform-box:fill-box;transform-origin:50% 62%;'
        f'animation:shut {blink}s {delay}s infinite}}'
        '#tongue{transform-box:fill-box;transform-origin:50% 8%;'
        f'animation:pant {pant}s ease-in-out infinite}}'
        '@keyframes blink{0%,86%,93%,100%{transform:scaleY(1)}89.5%{transform:scaleY(.1)}}'
        '@keyframes shut{0%,86.5%,92.5%,100%{transform:scaleY(1)}88.5%,90.5%{transform:scaleY(0)}}'
        '@keyframes pant{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,1.09)}}}'
    )


def emit(dog, cfg, mine, eyes, tongue, warp, frame='live', at='first'):
    """Return the SVG text. frame: live (animated), still, blink (eyes closed)."""
    w = lambda subs: geom.mapped(geom.refine(subs, 40), warp)
    groups = {}
    for gid, members in (('eye-l', eyes[0]), ('eye-r', eyes[1]), ('tongue', tongue)):
        for p in members:
            groups[id(p)] = gid
    last = {}
    first = {}
    for i, p in enumerate(mine):
        g = groups.get(id(p))
        if g:
            last[g] = i
            first.setdefault(g, i)
    warped = [w(p['subs']) for p in mine]
    bb = geom.bbox([s for subs in warped for s in subs])
    pad = 2
    ox, oy = bb[0] - pad, bb[1] - pad
    vw, vh = bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad
    shift = lambda subs: geom.mapped(subs, lambda p: (p[0] - ox, p[1] - oy))
    W = lambda p: (lambda q: (q[0] - ox, q[1] - oy))(warp(p))

    def path(i, extra=''):
        return f'<path fill="{mine[i]["fill"]}"{extra} d="{geom.to_d(shift(warped[i]))}"/>'

    def part(gid):
        idx = [i for i, p in enumerate(mine) if groups.get(id(p)) == gid]
        inner = []
        if gid == 'tongue':
            # its own outline, so the tongue keeps an ink edge when it stretches past the base art
            inner.append(f'<path fill="{cfg["outline"]}" stroke="{cfg["outline"]}" stroke-width="5" '
                         f'stroke-linejoin="round" d="{geom.to_d(shift(warped[idx[0]]))}"/>')
        if gid.startswith('eye'):
            inner += [path(idx[0]), '<g class="in">'] + [path(i) for i in idx[1:]] + [catchlight(gid), '</g>']
        else:
            inner += [path(i) for i in idx]
        tf = ''
        if frame == 'blink' and gid.startswith('eye'):
            b = geom.bbox(shift(warped[idx[0]]))
            cx, cy = (b[0] + b[2]) / 2, b[1] + (b[3] - b[1]) * .62
            tf = f' transform="translate({geom.fmt(cx)} {geom.fmt(cy)}) scale(1 .1) translate({geom.fmt(-cx)} {geom.fmt(-cy)})"'
            inner = [x for x in inner if not x.startswith('<g class="in">')]
            inner = inner[:1]  # closed: the ink outline alone
        return f'<g id="{gid}"{tf}>' + ''.join(inner) + '</g>'

    def catchlight(gid):
        spot = cfg['sparkles'][0 if gid == 'eye-l' else 1]
        if not spot:
            return ''
        x, y, r = spot
        p = W((x, y))
        return f'<circle fill="#fff" fill-opacity=".92" cx="{geom.fmt(p[0])}" cy="{geom.fmt(p[1])}" r="{geom.fmt(r * 1.5)}"/>'

    body = []
    for i in range(len(mine)):
        g = groups.get(id(mine[i]))
        if g is None:
            body.append(path(i))
            if i == 0:
                # fur patches the size of each eye, just above the ink silhouette and under all the fur:
                # what shows while an eye squashes shut (some eyes were traced over bare ink)
                for k, e in enumerate(eyes):
                    lid = cfg['lids'][k]
                    body.append(f'<path fill="{lid}" stroke="{lid}" stroke-width="3" '
                                f'd="{geom.to_d(shift(warped[mine.index(e[0])]))}"/>')
        elif i == (last[g] if at == 'last' else first[g]):
            body.append(part(g))
    body.append(blush(cfg, W))  # soft and translucent, so it sits on top of the fur and ink
    style = f'<style>{anim_css(dog)}</style>' if frame == 'live' else ''
    h = WIDTH * vh / vw
    defs = ('<defs><radialGradient id="blush"><stop offset="0" stop-color="#ff7d8c" stop-opacity=".55"/>'
            '<stop offset="1" stop-color="#ff7d8c" stop-opacity="0"/></radialGradient></defs>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {geom.fmt(vw)} {geom.fmt(vh)}" '
            f'width="{WIDTH}" height="{geom.fmt(h)}">{style}{defs}<g id="art">' + ''.join(body) + '</g></svg>\n')


def blush(cfg, W):
    out = []
    for c, rx, ry in cfg['blush']:
        p = W(c)
        out.append(f'<ellipse fill="url(#blush)" cx="{geom.fmt(p[0])}" cy="{geom.fmt(p[1])}" '
                   f'rx="{geom.fmt(rx * 1.1)}" ry="{geom.fmt(ry * 1.1)}"/>')
    return ''.join(out)


def main():
    paths = read_paths()
    OUT.mkdir(parents=True, exist_ok=True)
    check = '--check' in sys.argv
    stale = []
    for dog, cfg in DOGS.items():
        built = build_dog(paths, cfg)
        for frame, suffix in (('live', ''), ('still', '-still'), ('blink', '-blink')):
            text = emit(dog, cfg, *built, frame=frame)
            target = OUT / f'{dog}{suffix}.svg'
            if check:
                if not target.exists() or target.read_text() != text:
                    stale.append(target.name)
            else:
                target.write_text(text)
    if check and stale:
        sys.exit('Out of date: ' + ', '.join(stale) + ' (run python3 tools/companion-art/build.py)')


if __name__ == '__main__':
    main()
