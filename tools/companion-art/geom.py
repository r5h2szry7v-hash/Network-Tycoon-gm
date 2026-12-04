"""Small, dependency-free SVG path geometry for the companion art build.

Paths are read into subpaths of cubic segments: each segment is (p0, c1, c2, p3) with points as
(x, y) tuples. Lines, quadratics and elliptical arcs are converted to cubics so that a smooth warp
can be applied to every control point.
"""
import math
import re

_TOKEN = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')
_ARGS = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'Q': 4, 'T': 2, 'A': 7, 'Z': 0}


def _line(p, q):
    return (p, (p[0] + (q[0] - p[0]) / 3, p[1] + (q[1] - p[1]) / 3),
            (p[0] + 2 * (q[0] - p[0]) / 3, p[1] + 2 * (q[1] - p[1]) / 3), q)


def _quad(p, c, q):
    return (p, (p[0] + 2 / 3 * (c[0] - p[0]), p[1] + 2 / 3 * (c[1] - p[1])),
            (q[0] + 2 / 3 * (c[0] - q[0]), q[1] + 2 / 3 * (c[1] - q[1])), q)


def _arc(p, rx, ry, phi, large, sweep, q):
    """Endpoint-parameterised SVG arc to cubic segments (SVG 1.1 implementation notes, F.6)."""
    if p == q:
        return []
    rx, ry = abs(rx), abs(ry)
    if rx == 0 or ry == 0:
        return [_line(p, q)]
    cphi, sphi = math.cos(math.radians(phi)), math.sin(math.radians(phi))
    dx, dy = (p[0] - q[0]) / 2, (p[1] - q[1]) / 2
    x1, y1 = cphi * dx + sphi * dy, -sphi * dx + cphi * dy
    lam = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry)
    if lam > 1:
        rx, ry = rx * math.sqrt(lam), ry * math.sqrt(lam)
    num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
    den = rx * rx * y1 * y1 + ry * ry * x1 * x1
    co = math.sqrt(max(0.0, num / den)) if den else 0.0
    if large == sweep:
        co = -co
    cx1, cy1 = co * rx * y1 / ry, -co * ry * x1 / rx
    cx = cphi * cx1 - sphi * cy1 + (p[0] + q[0]) / 2
    cy = sphi * cx1 + cphi * cy1 + (p[1] + q[1]) / 2

    def ang(ux, uy, vx, vy):
        a = math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
        return a

    t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
    dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
    if not sweep and dt > 0:
        dt -= 2 * math.pi
    elif sweep and dt < 0:
        dt += 2 * math.pi
    n = max(1, int(math.ceil(abs(dt) / (math.pi / 2) - 1e-9)))
    step = dt / n
    k = 4 / 3 * math.tan(step / 4)
    out, prev = [], p

    def pt(t):
        x, y = rx * math.cos(t), ry * math.sin(t)
        return (cphi * x - sphi * y + cx, sphi * x + cphi * y + cy)

    def dpt(t):
        x, y = -rx * math.sin(t), ry * math.cos(t)
        return (cphi * x - sphi * y, sphi * x + cphi * y)

    for i in range(n):
        a, b = t1 + i * step, t1 + (i + 1) * step
        pa, pb = (prev if i == 0 else pt(a)), (q if i == n - 1 else pt(b))
        da, db = dpt(a), dpt(b)
        out.append((pa, (pa[0] + k * da[0], pa[1] + k * da[1]), (pb[0] - k * db[0], pb[1] - k * db[1]), pb))
    return out


def parse(d):
    """Return a list of subpaths; each is a list of cubic segments. Every subpath is closed."""
    toks = _TOKEN.findall(d)
    i, cmd, cur, start = 0, None, (0.0, 0.0), (0.0, 0.0)
    subs, segs = [], []
    last_c = last_q = None
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
            if cmd in 'Zz':
                if segs:
                    if cur != start:
                        segs.append(_line(cur, start))
                    subs.append(segs)
                segs, cur = [], start
                last_c = last_q = None
                continue
        up, rel = cmd.upper(), cmd.islower()
        n = _ARGS[up]
        a = [float(t) for t in toks[i:i + n]]
        i += n
        ox, oy = cur if rel else (0.0, 0.0)
        if up == 'M':
            if segs:
                subs.append(segs)
            segs = []
            cur = start = (a[0] + ox, a[1] + oy)
            cmd = 'l' if rel else 'L'
            last_c = last_q = None
            continue
        if up == 'L':
            q = (a[0] + ox, a[1] + oy); segs.append(_line(cur, q)); cur = q; last_c = last_q = None
        elif up == 'H':
            q = (a[0] + (cur[0] if rel else 0), cur[1]); segs.append(_line(cur, q)); cur = q; last_c = last_q = None
        elif up == 'V':
            q = (cur[0], a[0] + (cur[1] if rel else 0)); segs.append(_line(cur, q)); cur = q; last_c = last_q = None
        elif up == 'C':
            c1, c2, q = (a[0] + ox, a[1] + oy), (a[2] + ox, a[3] + oy), (a[4] + ox, a[5] + oy)
            segs.append((cur, c1, c2, q)); cur = q; last_c, last_q = c2, None
        elif up == 'S':
            c1 = (2 * cur[0] - last_c[0], 2 * cur[1] - last_c[1]) if last_c else cur
            c2, q = (a[0] + ox, a[1] + oy), (a[2] + ox, a[3] + oy)
            segs.append((cur, c1, c2, q)); cur = q; last_c, last_q = c2, None
        elif up == 'Q':
            c, q = (a[0] + ox, a[1] + oy), (a[2] + ox, a[3] + oy)
            segs.append(_quad(cur, c, q)); cur = q; last_c, last_q = None, c
        elif up == 'T':
            c = (2 * cur[0] - last_q[0], 2 * cur[1] - last_q[1]) if last_q else cur
            q = (a[0] + ox, a[1] + oy)
            segs.append(_quad(cur, c, q)); cur = q; last_c, last_q = None, c
        elif up == 'A':
            q = (a[5] + ox, a[6] + oy)
            segs.extend(_arc(cur, a[0], a[1], a[2], int(a[3]), int(a[4]), q)); cur = q; last_c = last_q = None
    if segs:
        subs.append(segs)
    return subs


def split(seg):
    p0, c1, c2, p3 = seg
    m = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    a, b, c = m(p0, c1), m(c1, c2), m(c2, p3)
    d, e = m(a, b), m(b, c)
    f = m(d, e)
    return (p0, a, d, f), (f, e, c, p3)


def refine(subs, max_len):
    """Split segments whose control polygon is longer than max_len so a warp stays accurate."""
    out = []
    for segs in subs:
        res = []
        stack = list(reversed(segs))
        while stack:
            s = stack.pop()
            L = sum(math.dist(s[i], s[i + 1]) for i in range(3))
            if L > max_len:
                a, b = split(s)
                stack.append(b)
                stack.append(a)
            else:
                res.append(s)
        out.append(res)
    return out


def bbox(subs):
    xs = [p[0] for segs in subs for s in segs for p in s]
    ys = [p[1] for segs in subs for s in segs for p in s]
    return (min(xs), min(ys), max(xs), max(ys))


def mapped(subs, fn):
    return [[tuple(fn(p) for p in s) for s in segs] for segs in subs]


def fmt(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def to_d(subs):
    parts = []
    for segs in subs:
        if not segs:
            continue
        p = segs[0][0]
        out = [f'M{fmt(p[0])} {fmt(p[1])}']
        for _, c1, c2, q in segs:
            out.append(f'C{fmt(c1[0])} {fmt(c1[1])} {fmt(c2[0])} {fmt(c2[1])} {fmt(q[0])} {fmt(q[1])}')
        out.append('Z')
        parts.append(''.join(out))
    return ''.join(parts)


# ----- smoothing (used to take tufts out of the fur outline) ------------------------------------------
def _pt(s, t):
    u = 1 - t
    a, b, c, d = u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t
    return (a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0],
            a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1])


def sample(segs, step=1.0):
    """Points along a closed subpath, about `step` apart."""
    pts = []
    for s in segs:
        L = sum(math.dist(s[i], s[i + 1]) for i in range(3))
        n = max(1, int(L / step))
        pts.extend(_pt(s, i / n) for i in range(n))
    return pts


def smooth_closed(pts, sigma, weight):
    """Gaussian-smooth a closed polyline (sigma in samples); weight(p) in 0..1 says how much each point moves."""
    n = len(pts)
    r = int(sigma * 3)
    if n < 2 * r + 3 or sigma <= 0:
        return pts
    ks = [math.exp(-(k * k) / (2 * sigma * sigma)) for k in range(-r, r + 1)]
    tot = sum(ks)
    out = []
    for i, p in enumerate(pts):
        w = weight(p)
        if w <= 0:
            out.append(p)
            continue
        sx = sy = 0.0
        for j, kv in enumerate(ks):
            q = pts[(i + j - r) % n]
            sx += kv * q[0]
            sy += kv * q[1]
        out.append((p[0] + (sx / tot - p[0]) * w, p[1] + (sy / tot - p[1]) * w))
    return out


def rdp(pts, tol):
    """Ramer-Douglas-Peucker on an open polyline (iterative)."""
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-9
        best, idx = -1.0, -1
        for i in range(a + 1, b):
            d = abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / L
            if d > best:
                best, idx = d, i
        if best > tol:
            keep[idx] = True
            stack.append((a, idx))
            stack.append((idx, b))
    return [p for p, k in zip(pts, keep) if k]


def to_cubics(pts):
    """Closed Catmull-Rom spline through pts, as cubic segments."""
    n = len(pts)
    out = []
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        out.append((p1, c1, c2, p2))
    return out


def smooth_subs(subs, sigma, weight, tol=.5):
    """Smooth each closed subpath where weight > 0; untouched subpaths come back as they were."""
    out = []
    for segs in subs:
        pts = sample(segs)
        if not any(weight(p) > 0 for p in pts) or len(pts) < 12:
            out.append(segs)
            continue
        sm = smooth_closed(pts, sigma, weight)
        # unshrink: 2*G(x) - G(G(x)) keeps the response near 1 for broad shapes (thin fur patches keep their
        # size) while still removing tufts narrower than about sigma
        gg = smooth_closed(sm, sigma, weight)
        sm = [(2 * a[0] - b[0], 2 * a[1] - b[1]) for a, b in zip(sm, gg)]
        # simplify a closed ring as two open halves, split at the point farthest from the start
        m = max(range(len(sm)), key=lambda i: math.dist(sm[0], sm[i]))
        simple = rdp(sm[:m + 1], tol)[:-1] + rdp(sm[m:] + [sm[0]], tol)[:-1]
        out.append(to_cubics(simple) if len(simple) >= 3 else segs)
    return out
