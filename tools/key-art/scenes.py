"""2.5D layered vector placeholder scenes for the home cards (public/images/key-art/<game>.svg).

Placeholders until painted key art arrives (design/art/key-art-brief.md, design/art/art-replacements.md).
Each scene is a diorama in Network Tycoon's road style (docs/NETWORK-TYCOON-ART-DIRECTION.md): sky gradient, light
source with bloom, layered hills fading into haze, a lit subject with contact shadows, soft foreground framing and a
vignette. Painted Mack and Pooch (and Paws' painted cats) are laid over the scene in HTML, not here.

Run: python3 tools/key-art/scenes.py   (writes every scene; deterministic)
"""
import math, random
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "public" / "images" / "key-art"
W, H = 1600, 1000


def defs_common(sky, glow, haze):
    s0, s1, s2 = sky
    return f'''<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{s0}"/><stop offset=".55" stop-color="{s1}"/><stop offset="1" stop-color="{s2}"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{glow}" stop-opacity=".95"/><stop offset=".25" stop-color="{glow}" stop-opacity=".45"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{haze}" stop-opacity="0"/><stop offset=".6" stop-color="{haze}" stop-opacity=".55"/><stop offset="1" stop-color="{haze}" stop-opacity=".85"/></linearGradient>
<radialGradient id="vignette" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
<filter id="blur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur14" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .07"/></feComponentTransfer><feBlend in2="SourceGraphic" mode="overlay"/></filter>'''


def hill(y, amp, color, seed, top=None, rough=6):
    """A rolling hill band from y (mean top) down to the bottom, with a lighter rim on top for 2.5D light."""
    r = random.Random(seed)
    pts = []
    phase = r.random() * 6
    for i in range(0, rough + 1):
        x = i * W / rough
        pts.append((x, y + math.sin(i * 1.3 + phase) * amp + r.uniform(-amp * .4, amp * .4)))
    d = f"M0 {H} L0 {pts[0][1]:.0f} "
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        cx = (x0 + x1) / 2
        d += f"Q{x0 + (x1 - x0) * .25:.0f} {y0:.0f} {cx:.0f} {(y0 + y1) / 2:.0f} T{x1:.0f} {y1:.0f} "
    d += f"L{W} {H}Z"
    rim = f'<path d="{d}" fill="none" stroke="{top}" stroke-width="5" stroke-opacity=".55" filter="url(#blur2)"/>' if top else ""
    return f'<path d="{d}" fill="{color}"/>{rim}'


def clouds(seed, n, y0, y1, color="#fff", opacity=.8):
    r = random.Random(seed)
    out = []
    for _ in range(n):
        x, y, s = r.uniform(-100, W), r.uniform(y0, y1), r.uniform(.6, 1.4)
        blobs = "".join(f'<ellipse cx="{x + dx * s:.0f}" cy="{y + dy * s:.0f}" rx="{rx * s:.0f}" ry="{ry * s:.0f}"/>'
                        for dx, dy, rx, ry in [(0, 0, 90, 34), (60, -18, 70, 40), (120, 4, 80, 30), (-50, 8, 60, 24)])
        out.append(f'<g fill="{color}" opacity="{opacity}" filter="url(#blur6)">{blobs}</g>')
    return "".join(out)


def tree(x, y, s, leaf, dark, trunk="#6b4a34"):
    return (f'<ellipse cx="{x}" cy="{y + 4}" rx="{40 * s:.0f}" ry="{9 * s:.0f}" fill="#000" opacity=".18" filter="url(#blur6)"/>'
            f'<rect x="{x - 5 * s:.0f}" y="{y - 40 * s:.0f}" width="{10 * s:.0f}" height="{42 * s:.0f}" rx="{4 * s:.0f}" fill="{trunk}"/>'
            f'<circle cx="{x}" cy="{y - 70 * s:.0f}" r="{42 * s:.0f}" fill="{dark}"/>'
            f'<circle cx="{x - 14 * s:.0f}" cy="{y - 80 * s:.0f}" r="{30 * s:.0f}" fill="{leaf}"/>'
            f'<circle cx="{x + 16 * s:.0f}" cy="{y - 66 * s:.0f}" r="{24 * s:.0f}" fill="{leaf}" opacity=".85"/>')


def house(x, y, s, wall, roof, lit=True, side=None):
    """A 2.5D house: front wall, darker side wall, roof with a lit ridge, glowing windows, contact shadow."""
    w, h = 110 * s, 80 * s
    side = side or shade(wall, .78)
    win = "#ffd77a" if lit else "#8fb2c9"
    glow = f'<rect x="{x + 14 * s:.0f}" y="{y - h + 26 * s:.0f}" width="{26 * s:.0f}" height="{24 * s:.0f}" fill="#ffcf5a" filter="url(#blur14)" opacity=".8"/>' if lit else ""
    return (f'<ellipse cx="{x + w * .6:.0f}" cy="{y + 4 * s:.0f}" rx="{w * .75:.0f}" ry="{12 * s:.0f}" fill="#000" opacity=".22" filter="url(#blur6)"/>'
            f'<path d="M{x + w:.0f} {y - h:.0f} l{34 * s:.0f} {-18 * s:.0f} v{h:.0f} l{-34 * s:.0f} {18 * s:.0f}z" fill="{side}"/>'
            f'<rect x="{x:.0f}" y="{y - h:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{wall}"/>'
            f'<path d="M{x - 8 * s:.0f} {y - h:.0f} L{x + w / 2:.0f} {y - h - 52 * s:.0f} L{x + w + 8 * s:.0f} {y - h:.0f}z" fill="{roof}"/>'
            f'<path d="M{x + w / 2:.0f} {y - h - 52 * s:.0f} l{34 * s:.0f} {-18 * s:.0f} L{x + w + 42 * s:.0f} {y - h - 18 * s:.0f} L{x + w + 8 * s:.0f} {y - h:.0f}z" fill="{shade(roof, .75)}"/>'
            + glow +
            f'<rect x="{x + 14 * s:.0f}" y="{y - h + 26 * s:.0f}" width="{26 * s:.0f}" height="{24 * s:.0f}" rx="{3 * s:.0f}" fill="{win}"/>'
            f'<rect x="{x + w - 40 * s:.0f}" y="{y - h + 26 * s:.0f}" width="{26 * s:.0f}" height="{24 * s:.0f}" rx="{3 * s:.0f}" fill="{win}"/>'
            f'<rect x="{x + w / 2 - 12 * s:.0f}" y="{y - 40 * s:.0f}" width="{24 * s:.0f}" height="{40 * s:.0f}" rx="{4 * s:.0f}" fill="{shade(wall, .55)}"/>')


def shade(hexc, f):
    hexc = hexc.lstrip("#")
    r, g, b = (int(hexc[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(c * f))) for c in (r, g, b))


def wrap(name, title, defs, body, light_x=0.5, light_y=0.3, light_r=520):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="{title}">
<!-- 2.5D placeholder key art for {name}. Replace with painted art: design/art/art-replacements.md -->
<defs>{defs}</defs>
<rect width="{W}" height="{H}" fill="url(#sky)"/>
<circle cx="{W * light_x:.0f}" cy="{H * light_y:.0f}" r="{light_r}" fill="url(#glow)"/>
{body}
<rect width="{W}" height="{H}" fill="url(#vignette)"/>
<rect width="{W}" height="{H}" fill="#fff" opacity="0" filter="url(#grain)"/>
</svg>
'''


def tycoon():
    d = defs_common(("#7fb6e8", "#ffc58a", "#ffe2b0"), "#fff1c2", "#ffd8b0")
    d += '<linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d8a99"/><stop offset="1" stop-color="#4b4a57"/></linearGradient>'
    b = clouds(1, 6, 80, 260, "#fff6ea", .75)
    b += f'<circle cx="1180" cy="330" r="60" fill="#fff4cf"/>'
    b += hill(470, 30, "#b7a9c9", 2, "#fff1d8") + '<rect y="380" width="1600" height="620" fill="url(#haze)" opacity=".5"/>'
    b += hill(540, 26, "#8fb88a", 3, "#e9ffcf")
    # sea strip on the horizon
    b += '<rect x="0" y="505" width="1600" height="20" fill="#9fd3e6" opacity=".7"/>'
    b += hill(620, 18, "#6fa36b", 4, "#d6f5b4")
    # road in perspective
    b += '<path d="M770 560 L830 560 L1180 1000 L420 1000Z" fill="url(#road)"/>'
    b += '<path d="M796 580 L804 580 L812 640 L788 640Z M780 690 L820 690 L834 790 L766 790Z M752 860 L848 860 L866 1000 L734 1000Z" fill="#ffe08a"/>'
    b += '<path d="M770 560 L420 1000" stroke="#f4efe6" stroke-width="6" opacity=".7"/><path d="M830 560 L1180 1000" stroke="#f4efe6" stroke-width="6" opacity=".7"/>'
    # houses both sides, farther = smaller
    houses = [(560, 600, .45, "#f6d9b8", "#c0614a"), (900, 600, .45, "#dce8f3", "#4f7fb8"), (430, 680, .7, "#ffe9a8", "#3c8a7e"),
              (1000, 690, .72, "#f3c9d6", "#7b5aa6"), (230, 800, 1.0, "#e9f2df", "#d0703e"), (1160, 820, 1.05, "#fbe1c4", "#3f6fb0")]
    for x, y, s, w, r in houses:
        b += house(x, y, s, w, r)
    b += tree(340, 640, .8, "#8cc47a", "#5d9a57") + tree(1330, 700, 1.1, "#9ad183", "#5d9a57") + tree(120, 900, 1.5, "#7fbf6f", "#4f8a4a")
    # poles and a small tower
    for x, y, s in [(700, 600, .5), (610, 720, .8), (470, 900, 1.2)]:
        b += f'<rect x="{x}" y="{y - 120 * s:.0f}" width="{6 * s:.0f}" height="{120 * s:.0f}" fill="#6b5545"/><rect x="{x - 20 * s:.0f}" y="{y - 112 * s:.0f}" width="{46 * s:.0f}" height="{5 * s:.0f}" fill="#6b5545"/>'
    b += '<path d="M703 492 Q660 560 613 622 Q560 700 477 772" fill="none" stroke="#4a3b33" stroke-width="2" opacity=".6"/>'
    b += '<g transform="translate(1290 430)"><path d="M0 0 L-26 140 M0 0 L26 140 M-18 90 L18 90 M-12 50 L12 50" stroke="#a7b0bd" stroke-width="5"/><circle cx="0" cy="-6" r="7" fill="#ff8a5c"/><circle cx="0" cy="-6" r="30" fill="#ff8a5c" opacity=".25" filter="url(#blur6)"/></g>'
    # van (front view) driving toward the town
    b += '<ellipse cx="800" cy="975" rx="230" ry="26" fill="#000" opacity=".3" filter="url(#blur6)"/>'
    b += ('<g transform="translate(800 960)"><rect x="-200" y="-260" width="400" height="250" rx="40" fill="#f8f7f2"/>'
          '<rect x="-200" y="-90" width="400" height="34" fill="#1f9b8b"/><rect x="-170" y="-230" width="340" height="120" rx="24" fill="#2b4559"/>'
          '<rect x="-160" y="-222" width="320" height="104" rx="20" fill="#9cc9e4" opacity=".55"/><path d="M-150 -220 L-40 -220 L-120 -120 L-160 -120Z" fill="#fff" opacity=".25"/>'
          '<circle cx="-150" cy="-40" r="22" fill="#ffe7a1"/><circle cx="150" cy="-40" r="22" fill="#ffe7a1"/><circle cx="-150" cy="-40" r="60" fill="#fff3c4" opacity=".35" filter="url(#blur14)"/><circle cx="150" cy="-40" r="60" fill="#fff3c4" opacity=".35" filter="url(#blur14)"/>'
          '<rect x="-40" y="-36" width="80" height="22" rx="6" fill="#e3e1d8"/><text x="0" y="-19" font-family="system-ui" font-weight="800" font-size="18" text-anchor="middle" fill="#2b4559">NT</text>'
          '<rect x="-190" y="-10" width="70" height="26" rx="8" fill="#2c2c33"/><rect x="120" y="-10" width="70" height="26" rx="8" fill="#2c2c33"/></g>')
    return wrap("Network Tycoon", "A service van drives into a small town at golden hour", d, b, .73, .33, 620)


def match():
    d = defs_common(("#b9e3ff", "#fde7f3", "#fff6e3"), "#fffbe6", "#fff3e6")
    d += ('<linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c39a"/><stop offset="1" stop-color="#b9875c"/></linearGradient>'
          '<linearGradient id="card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b82ff"/><stop offset="1" stop-color="#5f43c9"/></linearGradient>'
          '<linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#f3eadf"/></linearGradient>')
    b = clouds(5, 5, 60, 220, "#fff", .85)
    b += hill(430, 26, "#c4e3b2", 6, "#f4ffe6") + hill(500, 20, "#9fd08f", 7, "#e4ffd0")
    b += tree(220, 520, 1.3, "#f7b6cf", "#e58fb2", "#7a5640") + tree(1400, 500, 1.2, "#f9c6da", "#e58fb2", "#7a5640")
    # table top in perspective
    b += '<path d="M260 560 L1340 560 L1600 1000 L0 1000Z" fill="url(#table)"/><path d="M260 560 L1340 560" stroke="#f7dcbd" stroke-width="6"/>'
    # 4x3 cards in perspective
    rows = [(600, .55), (700, .72), (830, .92)]
    for ri, (y, s) in enumerate(rows):
        cw, ch, gap = 150 * s, 200 * s, 38 * s
        total = 4 * cw + 3 * gap
        x0 = 800 - total / 2
        for ci in range(4):
            x = x0 + ci * (cw + gap)
            flipped = (ri, ci) in [(1, 1), (2, 2)]
            b += f'<ellipse cx="{x + cw / 2:.0f}" cy="{y + ch * .52:.0f}" rx="{cw * .62:.0f}" ry="{ch * .12:.0f}" fill="#5a3a20" opacity=".28" filter="url(#blur6)"/>'
            b += f'<path d="M{x:.0f} {y + ch * .45:.0f} L{x + cw:.0f} {y + ch * .45:.0f} L{x + cw * 1.04:.0f} {y - ch * .35:.0f} L{x - cw * .04:.0f} {y - ch * .35:.0f}Z" fill="url(#{"face" if flipped else "card"})" stroke="#fff" stroke-width="{5 * s:.0f}" stroke-linejoin="round"/>'
            cx, cy = x + cw / 2, y + ch * .05
            if flipped:
                petals = "".join(f'<ellipse cx="{cx:.0f}" cy="{cy - 26 * s:.0f}" rx="{11 * s:.0f}" ry="{26 * s:.0f}" fill="#ffc531" transform="rotate({a} {cx:.0f} {cy:.0f})"/>' for a in range(0, 360, 30))
                b += f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{70 * s:.0f}" fill="#ffe38a" opacity=".45" filter="url(#blur14)"/>' + petals + f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{17 * s:.0f}" fill="#7a4a1e"/>'
            else:
                b += f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{24 * s:.0f}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="{4 * s:.0f}"/><circle cx="{cx:.0f}" cy="{cy:.0f}" r="{7 * s:.0f}" fill="#fff" opacity=".7"/>'
    # foreground flowers (soft focus)
    r = random.Random(8)
    for _ in range(26):
        x, y, s = r.uniform(-40, 1640), r.uniform(930, 1020), r.uniform(.8, 1.6)
        col = r.choice(["#ff8fb1", "#ffd166", "#ffffff", "#c59bff"])
        b += f'<g filter="url(#blur2)">' + "".join(f'<ellipse cx="{x:.0f}" cy="{y - 12 * s:.0f}" rx="{8 * s:.0f}" ry="{14 * s:.0f}" fill="{col}" transform="rotate({a} {x:.0f} {y:.0f})"/>' for a in range(0, 360, 72)) + f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{5 * s:.0f}" fill="#ffb347"/></g>'
    for x, y in [(1180, 300), (380, 260), (1000, 200)]:
        b += f'<g transform="translate({x} {y})" opacity=".9"><path d="M0 0 C-30 -30 -50 10 0 6 C50 10 30 -30 0 0Z" fill="#ff9fc4"/><path d="M0 0 C-22 20 -34 34 0 10 C34 34 22 20 0 0Z" fill="#ffc2da"/></g>'
    return wrap("Match Garden", "Flower cards on a garden table, two sunflowers matched", d, b, .5, .2, 560)


def rescue():
    d = defs_common(("#141d3f", "#2a3a72", "#47609a"), "#cfe4ff", "#7f94c8")
    d += '<radialGradient id="stone" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffd86b"/><stop offset="1" stop-color="#d09a35"/></radialGradient>'
    r = random.Random(11)
    b = "".join(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, 420):.0f}" r="{r.uniform(1, 2.6):.1f}" fill="#fff" opacity="{r.uniform(.4, 1):.2f}"/>' for _ in range(140))
    b += '<circle cx="1260" cy="190" r="70" fill="#f5f1dc"/><circle cx="1240" cy="175" r="70" fill="#2a3a72" opacity=".12"/>'
    b += hill(470, 34, "#24345e", 12, "#6c86c4") + '<rect y="420" width="1600" height="580" fill="url(#haze)" opacity=".35"/>'
    b += hill(560, 26, "#1f3b4f", 13, "#5d8fa1") + hill(680, 20, "#1a3a3e", 14, "#4f8a7f")
    # lantern gate far away
    b += '<g transform="translate(1000 560)"><rect x="-50" y="-90" width="10" height="90" fill="#3b2c2a"/><rect x="40" y="-90" width="10" height="90" fill="#3b2c2a"/><path d="M-60 -92 Q0 -120 60 -92" stroke="#3b2c2a" stroke-width="10" fill="none"/><circle cx="0" cy="-70" r="12" fill="#ffd36a"/><circle cx="0" cy="-70" r="60" fill="#ffcf5a" opacity=".4" filter="url(#blur14)"/></g>'
    # glowing stepping stones receding to the gate
    stones = [(980, 590, .25), (930, 620, .32), (880, 660, .4), (820, 705, .5), (760, 760, .62), (690, 825, .76), (610, 900, .92), (520, 985, 1.1)]
    for x, y, s in stones:
        b += f'<ellipse cx="{x}" cy="{y}" rx="{120 * s:.0f}" ry="{60 * s:.0f}" fill="#ffd86b" opacity=".35" filter="url(#blur14)"/><ellipse cx="{x}" cy="{y}" rx="{70 * s:.0f}" ry="{28 * s:.0f}" fill="url(#stone)"/><ellipse cx="{x - 14 * s:.0f}" cy="{y - 8 * s:.0f}" rx="{30 * s:.0f}" ry="{8 * s:.0f}" fill="#fff" opacity=".5"/>'
    # tall grass foreground
    for i in range(80):
        x = r.uniform(-20, 1620); h = r.uniform(80, 220); y = 1000
        if 380 < x < 700: h *= .5
        b += f'<path d="M{x:.0f} {y} q{r.uniform(-30, 30):.0f} {-h / 2:.0f} {r.uniform(-40, 40):.0f} {-h:.0f}" stroke="{r.choice(["#173533", "#1e4440", "#24524b"])}" stroke-width="{r.uniform(4, 9):.0f}" fill="none" stroke-linecap="round"/>'
    for _ in range(40):
        x, y = r.uniform(0, W), r.uniform(450, 950)
        b += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(10, 22):.0f}" fill="#fff59a" opacity=".35" filter="url(#blur6)"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(2, 4):.1f}" fill="#fffbd0"/>'
    return wrap("Critter Rescue", "A glowing stepping-stone trail through a moonlit meadow", d, b, .78, .2, 420)


def starlight():
    d = defs_common(("#070b1f", "#16204a", "#33306b"), "#a9c7ff", "#5a4f8f")
    d += '<linearGradient id="aurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#46e2c0" stop-opacity="0"/><stop offset=".4" stop-color="#46e2c0" stop-opacity=".55"/><stop offset=".7" stop-color="#9b82ff" stop-opacity=".45"/><stop offset="1" stop-color="#9b82ff" stop-opacity="0"/></linearGradient>'
    r = random.Random(21)
    b = "".join(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, 700):.0f}" r="{r.uniform(.8, 2.4):.1f}" fill="#fff" opacity="{r.uniform(.3, 1):.2f}"/>' for _ in range(260))
    b += '<path d="M-100 560 C300 420 600 600 900 470 S1400 420 1700 520 L1700 640 C1400 540 1100 640 800 600 S200 600 -100 680Z" fill="url(#aurora)" filter="url(#blur30)"/>'
    # constellation being traced
    pts = [(420, 260), (560, 190), (720, 230), (860, 150), (1010, 210), (1120, 330), (980, 400)]
    path = "M" + " L".join(f"{x} {y}" for x, y in pts)
    b += f'<path d="{path}" stroke="#7fd8ff" stroke-width="14" fill="none" opacity=".35" filter="url(#blur6)" stroke-linejoin="round" stroke-linecap="round"/>'
    b += f'<path d="{path}" stroke="#d8f4ff" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    for i, (x, y) in enumerate(pts):
        big = 1.6 if i in (0, 3, 6) else 1
        b += f'<circle cx="{x}" cy="{y}" r="{34 * big:.0f}" fill="#a9e6ff" opacity=".35" filter="url(#blur14)"/><circle cx="{x}" cy="{y}" r="{7 * big:.0f}" fill="#fff"/>'
    b += '<circle cx="980" cy="400" r="70" fill="#fff" opacity=".2" filter="url(#blur14)"/>'
    b += hill(700, 30, "#1d1f45", 22, "#5b5aa0") + hill(800, 22, "#141632", 23, "#3f3f7a")
    # blanket on the hilltop
    b += '<ellipse cx="560" cy="860" rx="190" ry="34" fill="#000" opacity=".35" filter="url(#blur6)"/><path d="M380 850 L740 850 L700 800 L420 800Z" fill="#c25a7c"/><path d="M420 800 L700 800 L740 850 L380 850Z" fill="none" stroke="#f5a3bd" stroke-width="4" stroke-dasharray="14 10"/>'
    b += '<g transform="translate(1180 780)"><rect x="-8" y="-60" width="16" height="60" fill="#2a2440"/><path d="M-30 -60 L30 -60 L20 -90 L-20 -90Z" fill="#3a3060"/><circle cx="0" cy="-74" r="40" fill="#ffd27a" opacity=".3" filter="url(#blur14)"/></g>'
    return wrap("Starlight Tracer", "A glowing constellation traced across a starry sky above a hilltop", d, b, .6, .25, 500)


def tangle():
    d = defs_common(("#2f2a63", "#9a5d9e", "#f4a98c"), "#ffd9b0", "#e9a6b8")
    b = clouds(31, 4, 120, 260, "#f6c7d6", .5)
    b += hill(520, 24, "#7a5a8f", 32, "#f2b9cf") + '<rect y="440" width="1600" height="560" fill="url(#haze)" opacity=".35"/>'
    b += hill(620, 16, "#5f7c5a", 33, "#bfe0a8")
    for x, y, s, w, rf in [(120, 720, 1.1, "#f3dcc4", "#7b4a6f"), (420, 660, .8, "#f7e6cf", "#4f6aa8"), (1050, 660, .8, "#f0d8e6", "#7a5aa6"), (1300, 730, 1.15, "#f5e3c8", "#a4504a")]:
        b += house(x, y, s, w, rf)
    b += tree(330, 700, 1.0, "#ffc7da", "#f29bbd", "#6b4a3a") + tree(960, 690, .9, "#ffc7da", "#f29bbd", "#6b4a3a") + tree(1540, 760, 1.3, "#ffd2e2", "#f29bbd", "#6b4a3a")
    b += '<path d="M0 1000 L0 790 Q800 740 1600 800 L1600 1000Z" fill="#b28a73"/><path d="M0 790 Q800 740 1600 800" stroke="#e9c2a8" stroke-width="5" fill="none"/>'
    # lantern strings: catenaries crossing; one tangled
    strings = [((0, 330), (1600, 300), 190, ["#ff8f6b", "#ffd36a", "#9fe08a", "#8ec5ff", "#d39bff"]),
               ((0, 470), (1600, 420), 150, ["#ffd36a", "#ff8fb1", "#8ec5ff", "#ffb35c"]),
               ((200, 250), (1400, 560), -120, ["#9fe08a", "#ff8f6b", "#d39bff"])]
    for (x0, y0), (x1, y1), sag, cols in strings:
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2 + sag
        b += f'<path d="M{x0} {y0} Q{mx:.0f} {my:.0f} {x1} {y1}" stroke="#3b2f3f" stroke-width="3" fill="none"/>'
        n = len(cols)
        for i, c in enumerate(cols):
            t = (i + 1) / (n + 1)
            x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1
            y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1
            b += f'<circle cx="{x:.0f}" cy="{y + 30:.0f}" r="70" fill="{c}" opacity=".35" filter="url(#blur14)"/><line x1="{x:.0f}" y1="{y:.0f}" x2="{x:.0f}" y2="{y + 10:.0f}" stroke="#3b2f3f" stroke-width="3"/><rect x="{x - 22:.0f}" y="{y + 10:.0f}" width="44" height="50" rx="20" fill="{c}"/><rect x="{x - 14:.0f}" y="{y + 6:.0f}" width="28" height="8" rx="3" fill="#3b2f3f"/><rect x="{x - 14:.0f}" y="{y + 58:.0f}" width="28" height="6" rx="3" fill="#3b2f3f"/><ellipse cx="{x - 7:.0f}" cy="{y + 26:.0f}" rx="6" ry="12" fill="#fff" opacity=".45"/>'
    # tangle knot where strings cross
    b += '<circle cx="760" cy="455" r="40" fill="#fff" opacity=".18" filter="url(#blur14)"/><path d="M730 440 q30 -30 50 10 q-40 30 -20 -30 q40 10 10 40" stroke="#3b2f3f" stroke-width="3" fill="none"/>'
    r = random.Random(34)
    b += "".join(f'<ellipse cx="{r.uniform(0, W):.0f}" cy="{r.uniform(300, 980):.0f}" rx="7" ry="4" fill="#ffc7da" opacity=".8" transform="rotate({r.uniform(0, 180):.0f})"/>' for _ in range(0))
    for _ in range(40):
        x, y = r.uniform(0, W), r.uniform(500, 990)
        b += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="6" ry="3.5" fill="#ffd0e0" opacity=".85" transform="rotate({r.uniform(0, 180):.0f} {x:.0f} {y:.0f})"/>'
    return wrap("Twinkle Tangle", "Festival lanterns strung across a spring street at dusk", d, b, .5, .62, 620)


def tinker():
    d = defs_common(("#3a2a22", "#5a4032", "#7a5a44"), "#ffe2a8", "#b98a62")
    d += ('<linearGradient id="bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99464"/><stop offset="1" stop-color="#8c5a35"/></linearGradient>'
          '<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe39a"/><stop offset=".5" stop-color="#d9a441"/><stop offset="1" stop-color="#8f6420"/></linearGradient>'
          '<radialGradient id="marble" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9fe4ff"/><stop offset="1" stop-color="#2a6fb0"/></radialGradient>'
          '<linearGradient id="ray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></linearGradient>')
    # wall with window
    b = '<rect x="980" y="70" width="460" height="380" rx="16" fill="#ffe7b0"/><rect x="980" y="70" width="460" height="380" rx="16" fill="none" stroke="#5a3d2c" stroke-width="22"/><path d="M1210 70 V450 M980 260 H1440" stroke="#5a3d2c" stroke-width="14"/>'
    b += '<rect x="1000" y="90" width="420" height="340" fill="#fff6d8" opacity=".5"/><path d="M980 90 L1440 90 L900 1000 L120 1000Z" fill="url(#ray)" opacity=".7"/>'
    # shelf with jars
    b += '<rect x="120" y="300" width="560" height="18" fill="#6b4630"/>' + "".join(f'<rect x="{150 + i * 120}" y="{220 - (i % 2) * 20}" width="70" height="{80 + (i % 2) * 20}" rx="12" fill="{c}" opacity=".85"/>' for i, c in enumerate(["#8fc7c1", "#e8b96a", "#b7a3d8", "#e98f6b"]))
    # bench top in perspective
    b += '<path d="M0 560 L1600 560 L1600 1000 L0 1000Z" fill="url(#bench)"/><path d="M0 560 H1600" stroke="#e7b989" stroke-width="8"/>'
    r = random.Random(41)
    b += "".join(f'<path d="M0 {y:.0f} Q800 {y + r.uniform(-14, 14):.0f} 1600 {y + r.uniform(-8, 8):.0f}" stroke="#7a4a2a" stroke-width="2" opacity=".35" fill="none"/>' for y in range(600, 1000, 34))
    # marble run: ramps (3D slabs), spring, gear, bell
    def slab(x, y, w, h, t, col="url(#brass)"):
        return (f'<ellipse cx="{x + w / 2:.0f}" cy="{y + h + 30:.0f}" rx="{w * .55:.0f}" ry="16" fill="#000" opacity=".25" filter="url(#blur6)"/>'
                f'<path d="M{x} {y} L{x + w} {y + t} L{x + w} {y + t + h} L{x} {y + h}Z" fill="{shade("#b07a2e", .8)}"/>'
                f'<path d="M{x} {y} L{x + w} {y + t} L{x + w + 30} {y + t - 24} L{x + 30} {y - 24}Z" fill="{col}"/>')
    b += slab(180, 520, 360, 40, 90) + slab(620, 700, 300, 40, -60)
    # spring
    b += '<g transform="translate(560 640)">' + "".join(f'<ellipse cx="0" cy="{-i * 16}" rx="34" ry="10" fill="none" stroke="url(#brass)" stroke-width="7"/>' for i in range(6)) + '<rect x="-40" y="-104" width="80" height="12" rx="5" fill="#d9a441"/></g>'
    # gear
    teeth = "".join(f'<rect x="-12" y="-96" width="24" height="30" rx="4" fill="#c78a3a" transform="rotate({a})"/>' for a in range(0, 360, 30))
    b += f'<g transform="translate(1080 760)"><ellipse cx="10" cy="90" rx="100" ry="18" fill="#000" opacity=".25" filter="url(#blur6)"/>{teeth}<circle r="76" fill="url(#brass)"/><circle r="26" fill="#6b4630"/></g>'
    # bell
    b += '<g transform="translate(1330 720)"><ellipse cx="0" cy="96" rx="90" ry="16" fill="#000" opacity=".25" filter="url(#blur6)"/><rect x="-6" y="-80" width="12" height="40" fill="#6b4630"/><path d="M-70 60 Q-70 -50 0 -50 Q70 -50 70 60 Z" fill="url(#brass)"/><rect x="-82" y="56" width="164" height="18" rx="9" fill="#b07a2e"/><circle cx="0" cy="78" r="14" fill="#8f6420"/><path d="M-40 30 Q-40 -30 -10 -34" stroke="#fff6d0" stroke-width="10" fill="none" opacity=".6"/><circle cx="0" cy="0" r="140" fill="#ffe39a" opacity=".2" filter="url(#blur30)"/></g>'
    # marble mid-air with motion trail
    b += '<path d="M540 520 Q620 380 760 420" stroke="#bfeaff" stroke-width="18" fill="none" opacity=".35" filter="url(#blur6)" stroke-linecap="round"/><circle cx="780" cy="428" r="34" fill="url(#marble)"/><circle cx="768" cy="416" r="9" fill="#fff"/><ellipse cx="790" cy="560" rx="40" ry="10" fill="#000" opacity=".2" filter="url(#blur6)"/>'
    # dust motes
    b += "".join(f'<circle cx="{r.uniform(300, 1300):.0f}" cy="{r.uniform(100, 600):.0f}" r="{r.uniform(1.5, 4):.1f}" fill="#fff3c8" opacity="{r.uniform(.3, .8):.2f}"/>' for _ in range(50))
    return wrap("Tinker Factory", "A brass marble run on a sunlit wooden workbench", d, b, .75, .2, 700)


def paws():
    d = defs_common(("#8fd0ff", "#c9ecff", "#eefbe6"), "#fffbe0", "#e2f5d8")
    d += ('<linearGradient id="hedgeTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd06f"/><stop offset="1" stop-color="#5fa94c"/></linearGradient>'
          '<linearGradient id="hedgeSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7d3a"/><stop offset="1" stop-color="#2c5c2b"/></linearGradient>')
    b = clouds(51, 5, 60, 200, "#fff", .9)
    b += hill(330, 20, "#a7d89a", 52, "#efffe0")
    b += '<path d="M0 360 L1600 360 L1600 1000 L0 1000Z" fill="#d9e9b8"/>'
    # perspective maze: rows of hedge blocks, projected
    def proj(gx, gy):
        # gx 0..10, gy 0..7 (gy 0 = far)
        depth = 1 + gy * .32
        y = 380 + (gy ** 1.35) * 62
        x = 800 + (gx - 5) * 120 * depth * .62
        return x, y, depth
    maze = ["##########", "#..#.....#", "#.##.###.#", "#....#...#", "##.#.#.#.#", "#..#...#.#", "#.###.#..#", "##########"]
    blocks = []
    for gy, row in enumerate(maze):
        for gx, ch in enumerate(row):
            if ch == "#":
                blocks.append((gy, gx))
    bone_cells = [(1, 5), (3, 2), (5, 6), (3, 8)]
    for gy, gx in sorted(blocks):
        x0, y0, d0 = proj(gx, gy); x1, _, _ = proj(gx + 1, gy); xb0, yb, db = proj(gx, gy + 1); xb1, _, _ = proj(gx + 1, gy + 1)
        hgt = 46 * d0
        b += f'<path d="M{xb0:.0f} {yb:.0f} L{xb1:.0f} {yb:.0f} L{xb1:.0f} {yb - hgt:.0f} L{xb0:.0f} {yb - hgt:.0f}Z" fill="url(#hedgeSide)"/>'
        b += f'<path d="M{x0:.0f} {y0 - hgt:.0f} L{x1:.0f} {y0 - hgt:.0f} L{xb1:.0f} {yb - hgt:.0f} L{xb0:.0f} {yb - hgt:.0f}Z" fill="url(#hedgeTop)"/>'
    for gy, gx in bone_cells:
        x, y, s = proj(gx + .5, gy + .6)
        b += f'<g transform="translate({x:.0f} {y:.0f}) scale({s * .8:.2f}) rotate(-20)"><circle cx="-18" cy="-6" r="9" fill="#fff6e0"/><circle cx="-18" cy="6" r="9" fill="#fff6e0"/><circle cx="18" cy="-6" r="9" fill="#fff6e0"/><circle cx="18" cy="6" r="9" fill="#fff6e0"/><rect x="-18" y="-6" width="36" height="12" fill="#fff6e0"/><circle r="30" fill="#ffe9a8" opacity=".3" filter="url(#blur6)"/></g>'
    b += tree(140, 420, 1.1, "#8cc47a", "#5d9a57") + tree(1480, 430, 1.2, "#9ad183", "#5d9a57")
    return wrap("Pawprint Pursuit", "A hedge maze in a sunny backyard with bones to collect", d, b, .5, .15, 560)


SCENES = {"tycoon": tycoon, "match": match, "rescue": rescue, "starlight": starlight, "tangle": tangle, "tinker": tinker, "paws": paws}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in SCENES.items():
        (OUT / f"{name}.svg").write_text(fn())
        print("wrote", name)
