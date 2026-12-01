"""Generate inline SVG markup for the Network Tycoon cookie, traced from the 1024 px app icon.

variant:
  "bitten"  - bites already taken (brand mark, loader)
  "intro"   - whole cookie; bites + crumb bursts are animated by CSS classes
"""
import math, sys

CX, CY, R = 100.0, 104.0, 70.0
ICON_C, ICON_R = (512.0, 520.0), 345.0
S = R / ICON_R

def radius(theta):
    # gentle hand-drawn wobble
    return R + 2.6 * math.sin(3 * theta + 0.6) + 1.8 * math.cos(5 * theta + 1.3) + 1.2 * math.sin(2 * theta)

def body_path(dx=0.0, dy=0.0, n=28):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = radius(t)
        pts.append((CX + dx + r * math.cos(t), CY + dy + r * math.sin(t)))
    # closed Catmull-Rom -> cubic Bezier
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d + "Z"

ICON_CHIPS = [(378, 300, -15), (503, 270, 75), (626, 337, -20), (305, 437, 10), (455, 430, -8),
              (682, 484, 10), (351, 583, -15), (510, 570, 80), (650, 651, -12), (424, 726, 12), (566, 783, 75)]
def chips():
    out = []
    for x, y, rot in ICON_CHIPS:
        cx, cy = CX + (x - ICON_C[0]) * S, CY + (y - ICON_C[1]) * S
        out.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="4.6" ry="3.6" transform="rotate({rot} {cx:.1f} {cy:.1f})"/>')
    return "".join(out)

# bites: angle (deg, screen coords), distance factor, radius
BITES = [(-58, 0.97, 13.6), (-44, 0.95, 14.0), (-30, 0.96, 13.2)]
def bite_centers():
    return [(CX + R * f * math.cos(math.radians(a)), CY + R * f * math.sin(math.radians(a)), r) for a, f, r in BITES]

CRUMB = "M0 -2.4L2.3 -1.1L1.6 2L-1.8 2.2L-2.4 -0.6Z"

def cookie_svg(variant, uid, extra_class=""):
    bites = bite_centers()
    if variant == "intro":
        bite_marks = "".join(f'<circle class="ck-bite ck-bite--{i+1}" cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>' for i, (x, y, r) in enumerate(bites))
    else:
        bite_marks = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>' for x, y, r in bites)
    mask = f'<mask id="{uid}-bite" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#fff"/><g fill="#000">{bite_marks}</g></mask>'
    body = (f'<g mask="url(#{uid}-bite)">'
            f'<path d="{body_path(3.2, 4.2)}" fill="#fff0d4"/>'
            f'<path d="{body_path()}" fill="#f28c30" stroke="#d9711f" stroke-width="1.6"/>'
            f'<g fill="#fff0d2" stroke="#ecc99a" stroke-width="1">{chips()}</g></g>')
    crumbs = ""
    if variant == "intro":
        # one burst per bite; each crumb flies out along (--dx, --dy) and falls
        dirs = [(26, -30), (40, -8), (14, -40), (34, 16), (-6, -34)]
        for i, (x, y, r) in enumerate(bites):
            for j, (dx, dy) in enumerate(dirs):
                rot = (j * 73 + i * 41) % 360
                crumbs += (f'<g class="ck-crumb ck-crumb--{i+1}" style="--dx:{dx + i*3}px;--dy:{dy}px;--rot:{rot}deg">'
                           f'<path transform="translate({x:.1f} {y:.1f}) scale({1.9 + (j % 3) * 0.35:.2f})" d="{CRUMB}"/></g>')
        crumbs = f'<g class="ck-crumbs" fill="#f28c30">{crumbs}</g>'
    cls = ("nt-cookie " + extra_class).strip()
    return (f'<svg class="{cls}" viewBox="0 0 200 200" overflow="visible" aria-hidden="true" focusable="false">'
            f'<defs>{mask}</defs>{body}{crumbs}</svg>')

if __name__ == "__main__":
    variant, uid = sys.argv[1], sys.argv[2]
    extra = sys.argv[3] if len(sys.argv) > 3 else ""
    sys.stdout.write(cookie_svg(variant, uid, extra))
