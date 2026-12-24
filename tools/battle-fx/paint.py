"""BATTLE-FX: the trial's two sets of everyday battle effects, drawn by code (docs/notes/battle-fx-trial.md).

  python3 tools/battle-fx/paint.py [glass|painted] [--sheet <file.jpg>]

`glass`: stained glass, as the Eidolons' landings: panes of rich colour with light in them, held in dark leads, that part and fly.
`painted`: strokes of a loaded brush: a dark edge, a deep colour, a white-hot heart, and the brush running dry as it goes.
Both have the same moments in the same cells, so the game lays them the same way. Writes src/art/fx/trial/<style>.webp and
src/render/trialFxData.ts (where each lies). Cells are drawn at two pixels to one of the board's.
"""
import json, math, sys
import numpy as np, cv2
from PIL import Image

# name: cell w, h, frames, anchor x, y (shares of the cell)
CELLS = {
    'crit': (256, 256, 8, .5, .5), 'fire': (224, 224, 9, .5, .84), 'frost': (224, 224, 9, .5, .84), 'death': (224, 224, 9, .5, .84),
    'heal': (192, 240, 10, .5, .88), 'slash': (192, 192, 6, .5, .5), 'spark': (176, 176, 5, .5, .5), 'bolt': (384, 128, 5, .0, .5),
    'bite': (128, 128, 5, .5, .5), 'ball': (160, 96, 4, .74, .5), 'dart': (128, 64, 3, .7, .5), 'arrow': (160, 40, 1, .8, .5),
}
W = 2048
def layout():
    at, x, y, row = {}, 0, 0, 0
    for k, (w, h, n, ax, ay) in CELLS.items():
        if x + w * n > W: x, y, row = 0, y + row, 0
        at[k] = dict(x=x, y=y, w=w, h=h, n=n, ax=ax, ay=ay); x += w * n; row = max(row, h)
    return at, y + row

ease = lambda t: 1 - (1 - min(1, max(0, t))) ** 3
clamp = lambda x, a=0., b=1.: max(a, min(b, x))
rgb = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
def rot(p, a): c, s = math.cos(a), math.sin(a); p = np.asarray(p, float); return np.stack([p[..., 0] * c - p[..., 1] * s, p[..., 0] * s + p[..., 1] * c], -1)

# ------------------------------------------------------------------ the shapes, shared: in cell px, the anchor at (0, 0)
def crescent(R, wide, a0, a1, bias=.62, n=48):
    """The sweep of a blade: its edge the outer arc, thickest past its middle, both ends drawn to a point. Struck towards +x."""
    s = np.linspace(0, 1, n); a = a0 + (a1 - a0) * s
    w = wide * np.sin(np.pi * s ** (math.log(.5) / math.log(bias))) ** .9
    return s, a, w
def arc_pt(R, a, off=0.): return np.stack([(R - off) * np.cos(a) - R * .72, (R - off) * np.sin(a)], -1)
def jag(p0, p1, n, amp, rng):
    p0, p1 = np.array(p0, float), np.array(p1, float); d = p1 - p0; nn = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6)
    out = [p0]
    for i in range(1, n): out.append(p0 + d * (i / n + rng.uniform(-.42, .42) / n) + nn * amp * (1 if i % 2 else -1) * rng.uniform(.18, 1.25))
    return np.array(out + [p1])
def tongue(base, h, w, lean, curl, n=18):
    """One tongue of flame: a line up from its base that leans and curls, and how wide it is along it."""
    s = np.linspace(0, 1, n)
    return np.stack([base[0] + lean * s + curl * np.sin(s * math.pi * 1.35) * s, base[1] - h * s], -1), w * np.sin(np.pi * (s * .86 + .14) ** .62) * (1 - s ** 3 * .6)
FLAMES = [(-52, 58, 26, -26, 8), (-31, 92, 32, -14, -12), (-8, 128, 38, 4, 14), (17, 104, 33, 14, -12), (38, 76, 28, 22, 9), (57, 48, 20, 28, -5)]
# (a burst of flame as one mass: its tongues' x, height and width, melted together at the root, bent and torn by a draught that rises)
TONGUES = [(-58, 50, 17), (-37, 92, 21), (-12, 140, 27), (14, 104, 24), (36, 122, 20), (58, 62, 17)]
def flame(X, Y, i, n, rough=1.):
    """How deep in the flame each point lies, in px (under 0: outside it), frame `i` of `n`."""
    t = i / (n - 1); z = [.5, .95, 1.1, 1.08, 1.04, 1., .98, .96, .94][i]; wide = [.62, .92, 1, 1.05, 1.09, 1.13, 1.16, 1.19, 1.22][i]
    lift = 100 * clamp((t - .4) / .6) ** 1.5; h = -Y + 7 - 13 * (X / 72) ** 2 + 3 * np.sin(X / 7)
    N = lambda sx, sy, k, up: noise(k, scale=(sy, sx))[((Y * 1. + 400 + up).astype(int)) % 1024, (X * 1. + 300).astype(int) % 1024] - .5
    up = np.clip(h / 90, 0, 1.4); xx = X + N(38, 46, 61, i * 17) * 40 * up + N(15, 22, 62, i * 26) * 13 * up * rough + 7 * np.sin(h / 26 - i * .9) * up
    f = np.full(X.shape, -1e3, np.float32)
    for j, (x, H, w) in enumerate(TONGUES):
        H = H * z * (1 + .1 * math.sin(i * 1.7 + j * 2.3)); q = h / H; ww = w * (.75 + .25 * z) * np.clip(1 - q, 0, 1) ** .72 * np.clip((h + 9) / 15, 0, 1) ** .6
        d = np.where((q < 1) & (h > -9), ww - np.abs(xx - x * wide - x * .12 * q), -40.); f = np.maximum(f, d) + 4. * np.exp(-np.abs(f - d) / 5)
    gone = clamp((t - .3) / .75)
    return f - gone ** 1.6 * 13 - (N(20, 30, 63, i * 22) + .2) * 20 * gone - np.clip(lift - h, 0, 60) * .5
ICE = [(-66, 74, 22), (-40, 104, 26), (-13, 132, 30), (14, 112, 27), (39, 92, 25), (64, 62, 20)]   # lean (degrees), length, width
LEAVES = [(-54, 0, .0), (55, -14, .12), (-46, -46, .22), (48, -62, .34), (-58, -84, .44), (57, -106, .52)]   # x, y, when

# ------------------------------------------------------------------ A: stained glass
LEAD = rgb('1d1226')
SS = 3
class Glass:
    def __init__(s, w, h, ax, ay): s.w, s.h = w, h; s.o = np.array([w * ax, h * ay]); s.c = np.zeros((h * SS, w * SS, 3), np.float32); s.a = np.zeros((h * SS, w * SS), np.float32)
    def pane(s, poly, col, lit=.5, lead=2.6, alpha=1.):
        """One pane: rich at its edges, light through its middle, a bevel's glint on its upper left, a lead round it."""
        p = (np.asarray(poly, float) + s.o) * SS
        if len(p) < 3 or alpha <= 0.02: return
        ar = abs(cv2.contourArea(p.astype(np.float32)))
        if ar < 14: return
        lead = min(lead * SS, max(1. * SS, math.sqrt(ar) * .2))
        fix = np.round(p * 16).astype(np.int32)[None]
        m = np.zeros(s.a.shape, np.uint8); cv2.fillPoly(m, fix, 255, cv2.LINE_AA, 4)
        r = m.copy(); cv2.polylines(r, fix, True, 255, int(round(lead)), cv2.LINE_AA, 4)
        x0, y0 = np.maximum(p.min(0).astype(int) - 12, 0); x1, y1 = p.max(0).astype(int) + 13
        sl = (slice(y0, min(y1, s.a.shape[0])), slice(x0, min(x1, s.a.shape[1])))
        if sl[0].stop <= y0 or sl[1].stop <= x0: return
        M, RR = m[sl] / 255., r[sl] / 255.
        d = cv2.distanceTransform((m[sl] > 127).astype(np.uint8), cv2.DIST_L2, 5); dn = d / (d.max() + 1e-6)
        yy, xx = np.mgrid[sl[0], sl[1]]; g = (xx - x0) * .5 + (yy - y0); g = g / (g.max() + 1e-6)
        k = np.clip(lit * (.35 + .95 * dn) + .28 * (1 - g) - .05, 0, 1)[..., None]
        deep = col * .48; hot = np.clip(col * 1.12 + (1 - col) * (.16 + .5 * clamp(lit - .75, 0, .5) * 2) * np.array([1, .93, .72]), 0, 1)
        c = np.where(k < .5, deep + (col - deep) * k * 2, col + (hot - col) * (k * 2 - 1))
        inner = np.clip((d - lead * .5) / (1.2 * SS), 0, 1)
        glint = np.clip(inner * (1 - np.clip((d - lead * .5 - 1.5 * SS) / SS, 0, 1)) * (g < .5), 0, 1)[..., None]
        c = c + (1 - c) * glint * .5
        c = LEAD + (c - LEAD) * inner[..., None]
        A = RR * alpha
        s.c[sl] = s.c[sl] * (1 - A[..., None]) + c * A[..., None]; s.a[sl] = s.a[sl] * (1 - A) + A
    def shape(s, m, col, lit=.5, lead=1.9):
        """A pane of any outline: a mask at the sheet's own fineness."""
        n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
        for j in range(1, n):
            x, y, w, h, ar = st[j]
            if ar < 40 * SS: continue
            sl = (slice(max(0, y - 2), y + h + 2), slice(max(0, x - 2), x + w + 2)); q = np.pad((lab[sl] == j).astype(np.uint8), 1)
            d = cv2.distanceTransform(q, cv2.DIST_L2, 5)[1:-1, 1:-1]; q = q[1:-1, 1:-1].astype(np.float32); dn = d / (d.max() + 1e-6)
            yy, xx = np.mgrid[0:q.shape[0], 0:q.shape[1]]; g = (xx * .5 + yy) / (q.shape[1] * .5 + q.shape[0])
            k = np.clip(lit * (.4 + .85 * dn) + .25 * (1 - g) - .05, 0, 1)[..., None]
            hot = np.clip(col * 1.12 + (1 - col) * (.16 + clamp(lit - .75, 0, .5)) * np.array([1, .93, .72]), 0, 1); c = np.where(k < .5, col * .5 + col * .5 * k * 2, col + (hot - col) * (k * 2 - 1))
            c = LEAD + (c - LEAD) * np.clip((d - lead * SS * .5) / (1.1 * SS), 0, 1)[..., None]
            s.c[sl] = s.c[sl] * (1 - q[..., None]) + c * q[..., None]; s.a[sl] = np.maximum(s.a[sl], q)
    def rim(s, m, lead=1.5):
        """The outer lead round a whole shape."""
        q = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2); big = cv2.dilate(q, np.ones((int(lead * SS) * 2 + 1,) * 2, np.uint8)); o = np.clip(big - s.a, 0, 1)
        s.c += LEAD * o[..., None]; s.a = np.clip(s.a + o, 0, 1)
    def done(s, spill=.42):
        a = cv2.resize(s.a, (s.w, s.h), interpolation=cv2.INTER_AREA); c = cv2.resize(s.c, (s.w, s.h), interpolation=cv2.INTER_AREA)   # (both already times their cover)
        # (the light through the glass, spilt a little round it: its own colours, soft, so a dark lead still stands off a dark ground)
        lum = np.clip(c.max(-1) - .3, 0, 1); ga = cv2.GaussianBlur(lum, (0, 0), 7); gc = cv2.GaussianBlur(c * lum[..., None], (0, 0), 7) / np.maximum(ga, 1e-3)[..., None]
        ga = np.clip(ga * 1.5, 0, 1) * spill; A = a + ga * (1 - a); C = c + np.clip(gc * 1.15, 0, 1) * (ga * (1 - a))[..., None]
        return np.dstack([C / np.maximum(A, 1e-4)[..., None], A])

def part(poly, k, way=None, seed=0, shrink=.75, fall=0.):
    """A pane let go: it slides out along `way`, turns a little and shrinks to nothing as `k` goes to 1."""
    p = np.asarray(poly, float); c = p.mean(0); r = np.random.default_rng(seed)
    way = c / (np.hypot(*c) + 1e-6) if way is None else np.asarray(way, float)
    return rot((p - c) * (1 - shrink * k ** 1.4), (r.random() - .5) * 1.8 * k) + c + way * k + np.array([0, fall * k * k])
def lancet(tip, base, w, belly=.35):
    t, b = np.array(tip, float), np.array(base, float); d = t - b; n = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6); m = b + d * belly
    return [b, m + n * w / 2, t, m - n * w / 2]

def glass(k, i, n, cell):
    w, h, _, ax, ay = cell; g = Glass(w, h, ax, ay); t = i / max(1, n - 1); rng = np.random.default_rng(11)
    IVORY, RUBY, GOLD, AMBER, SKY, DEEP, ICEW, VIO, LEAF, MOSS = map(rgb, ('fff1cf', 'd3202c', 'ffc93a', 'ff7a16', '4fb4ee', '1f4fb8', 'd9f6ff', '7a3fe0', '37c46a', '0f7d4d'))
    if k in ('slash', 'crit'):
        big = k == 'crit'; R, wide = (112, 33) if big else (86, 22)
        s, a, wd = crescent(R, wide, -1.2, 1.12)
        grow = [.5, 1, 1, 1, 1, 1, 1, 1][i]; loose = clamp((i - (2 if big else 1)) / (n - (2 if big else 1)))
        cuts = np.linspace(0, 1, 7 if big else 5)
        off = 26 if big else 10
        for j in range(len(cuts) - 1):
            if cuts[j] >= grow: continue
            q = np.linspace(cuts[j], min(cuts[j + 1], grow), 9); aa, ww = np.interp(q, s, a), np.interp(q, s, wd)
            gone = clamp(loose * 1.9 - (.12 if big else .2) * j) if loose else 0
            mid = np.array([math.cos(aa[4]), math.sin(aa[4])])
            for band, (o0, o1, col, lit) in enumerate(((0, .5, IVORY, .95), (.5, 1., RUBY if j % 2 else AMBER * .5 + RUBY * .5, .5))):
                P = np.concatenate([arc_pt(R, aa, ww * o0), arc_pt(R, aa, ww * o1)[::-1]]) + [off, 0]
                g.pane(part(P, gone, mid * (30 - 14 * band), j * 2 + band), col, lit)
        if big and i < 7:
            z = [.55, 1.05, 1, .92, .7, .45, .25][i]; c = np.array([22, 0])
            for j in range(8):
                L = (104 if j % 4 == 0 else 74 if j % 2 == 0 else 42) * z; u = rot([1, 0], j * math.pi / 4 + .32)
                hole = 7 + 30 * clamp((i - 2) / 4)
                g.pane(np.array(lancet(u * (L + hole * .5), u * hole, 17 * z + 3, .22)) + c, GOLD if j % 2 == 0 else RUBY, .85)
            if i < 3: g.pane([rot([15 * z, 0], j * math.pi / 3) + c for j in range(6)], IVORY, 1.2)
    elif k == 'bite':
        z = [.75, 1, 1, .8, .5][i]; out = 15 * ease(t)
        for j, (an, L) in enumerate(((math.pi + .05, 54), (math.pi - .42, 27), (math.pi + .62, 20))):
            u = rot([1, 0], an); g.pane(lancet(u * (L * z + out + 6), u * (5 + out), 13 * z, .3), IVORY if j < 1 else AMBER, .95)
        if i < 2: g.pane([[14, 0], [0, 10], [-9, 0], [0, -10]], IVORY, 1.2)
    elif k == 'arrow':
        g.pane([[-118, 0], [-20, -4.5], [-20, 4.5]], IVORY, .8, 2.4, .85)
        g.pane([[-40, -2.2], [6, -2.2], [6, 2.2], [-40, 2.2]], rgb('8a5a2c'), .5, 2.2)
        for sg in (-1, 1): g.pane([[-46, sg * 1], [-58, sg * 11], [-38, sg * 11], [-26, sg * 1]], RUBY, .6, 2.4)
        g.pane([[28, 0], [2, -10], [9, 0], [2, 10]], IVORY, 1.1, 2.6)
    elif k == 'ball':
        for j, (y, L, col) in enumerate(((-13, 78, RUBY), (13, 70, RUBY), (0, 104, AMBER))):
            wob = math.sin(i * math.pi / 2 + j * 2) * 8
            g.pane([[8, y * .9], [-16, y * 1.6 - 8], [-46, y * 1.2 + wob * .5 - 6], [-L, y * .8 + wob], [-44, y * 1.1 + wob * .4 + 7], [-14, y * 1.2 + 10]], col, .55)
        g.pane([[34, 0], [22, -21], [-2, -25], [-20, -12], [-26, 2], [-18, 15], [0, 25], [23, 20]], AMBER, .7)
        g.pane([[26, 0], [14, -14], [-6, -13], [-14, 1], [-5, 14], [15, 13]], rgb('ffe488'), 1.15)
    elif k == 'fire':
        Y, X = np.mgrid[0:h * SS, 0:w * SS].astype(np.float32); X = X / SS - w * ax; Y = Y / SS - h * ay
        f = cv2.GaussianBlur(flame(X, Y, i, n, .3), (0, 0), 2.2 * SS)
        cool = clamp((i - 3) / 5); cut = np.floor((X + 13 * np.sin(Y / 24 + 1) + 200) / 31).astype(int); rise = np.floor((Y + X * .25 + 9 * np.sin(X / 13) + 400) / 46).astype(int)
        # (three depths of glass, red to gold, each parted by leads that wander up it as the flame does)
        for lo, hi, col, lit, way in ((0, 7.5, rgb('c4161c'), .55, rise + cut // 2 * 50), (7.5, 17 + 6 * cool, AMBER, .85, cut), (17 + 6 * cool, 99, rgb('ffcf3a'), 1.15 - .2 * cool, cut // 2)):
            m = (f > lo) & (f <= hi)
            for v in np.unique(way[m]): g.shape(((way == v) & m), col, lit)
        g.rim(f > 0)
    elif k == 'frost':
        z = [.35, 1.08, 1, 1, 1, .98, .98, .98, .98][i]; loose = clamp((i - 4) / 4.2)
        for j in (0, 5, 1, 4, 3, 2):
            deg, L, wd = ICE[j]; an = math.radians(deg); L *= z; b = np.array([deg * .62, 3 - abs(deg) * .06])
            at = lambda x, y: rot([[x, -y]], an)[0] + b
            hw = wd * .5
            tip, sl, sr, bl, br, ml, mm = at(1, L), at(-hw, L * .72), at(hw, L * .8), at(-hw * .7, 0), at(hw * .7, 0), at(-hw * .1, L * .74), at(-hw * .1, 0)
            u = rot([0, -1], an) * 16
            for m, (P, col, lit) in enumerate((([sl, tip, ml], ICEW, 1.), ([tip, sr, ml], SKY, .8), ([sl, ml, mm, bl], ICEW * .6 + SKY * .4, .85), ([ml, sr, br, mm], DEEP if j % 2 else SKY * .45 + DEEP * .55, .5))):
                g.pane(part(P, loose, u, j * 7 + m, .85, 46), col, lit, 3)
        if 0 < i < 5:
            for j in range(7): x = (j - 3) * 24; g.pane(lancet([x * 1.25, 14 - abs(j - 3) * 3 + 8], [x * .5, 3], 11), ICEW if j % 2 else SKY, .8, 2.6)
    elif k == 'bolt':
        r = np.random.default_rng(5 + i // 2 * 3); wd = [21, 19, 16, 11, 7][i]
        P = jag([0, 0], [w, 0], 9, 25, r); nn = np.gradient(P, axis=0); nn = np.stack([-nn[:, 1], nn[:, 0]], -1) / np.hypot(*nn.T)[:, None]
        for f in (2, 5):
            q = jag(P[f], P[f] + [66, (1 if f % 2 else -1) * 44], 3, 9, r); g.pane(np.concatenate([q[:-1] + [0, wd * .3], q[-1:], q[:-1][::-1] - [0, wd * .3]]), VIO, .7, 2.8)
        for j in range(9):
            e0, e1 = (.35 if j == 0 else 1), (.35 if j == 8 else 1)
            g.pane([P[j] + nn[j] * wd * .5 * e0, P[j + 1] + nn[j + 1] * wd * .5 * e1, P[j + 1] - nn[j + 1] * wd * .5 * e1, P[j] - nn[j] * wd * .5 * e0], rgb('ffe36a') if j % 3 else rgb('9a5cff'), 1.1 if i < 3 else .7, 2.6)
    elif k in ('spark', 'dart'):
        r = np.random.default_rng(3 + i)
        if k == 'dart': arms = [(0, 78, -56), ]
        else: arms = [(a + .2 * (i // 2), L, 0) for a, L in ((-.35, 74), (.75, 50), (1.9, 68), (3.0, 52), (4.2, 72), (5.2, 46))]
        z = [.8, 1, .95, .8, .55][i]; wd = [25, 25, 20, 14, 9][i]; hole = 0 if k == 'dart' else [0, 4, 16, 26, 34][i]
        for m, (an, L, x0) in enumerate(arms):
            q = jag([x0 + hole, 0], [x0 + hole + L * z if k == 'spark' else 34, 0], 4 if k == 'dart' else 3, 13 if k == 'dart' else 10, r); q = rot(q, an); wv = rot([0, 1], an) * wd * .5
            c0 = np.linspace(1 if k == 'spark' else .25, .1, len(q)) if k == 'spark' else np.array([.1, .8, 1, .9, .1])[:len(q)]
            for j in range(len(q) - 1): g.pane([q[j] + wv * c0[j], q[j + 1] + wv * c0[j + 1], q[j + 1] - wv * c0[j + 1], q[j] - wv * c0[j]], rgb('ffe36a') if j == 0 else rgb('9a5cff'), 1.15 if i < 3 else .75, 2.8)
    elif k == 'heal':
        for j, (x, y, at) in enumerate(LEAVES):
            q = (t * 1.25 - at) / .72
            if q <= 0 or q >= 1: continue
            z = math.sin(math.pi * min(1, q * 1.25 if q < .4 else .5 + (q - .4) * .83)) ** .7; c = np.array([x * (1 + .1 * math.sin(q * 5)), y * .8 - 26 - 60 * ease(q)])
            an = (-.5 if x < 0 else .5) * (1 - q * .6); L = 30 * z
            tip, base = np.array([0, -L]), np.array([0, L * .8]); l, rr = np.array([-14 * z, 2]), np.array([14 * z, 2])
            for P, col, lit in (([base, l, l * .8 + [0, -L * .5], tip], LEAF, .85), ([base, tip, rr * .8 + [0, -L * .5], rr], GOLD * .6 + LEAF * .4 if j % 2 else MOSS, .6)): g.pane(rot(np.array(P), an) + c, col, lit, 3)
        if i < 7:
            z = ease(i / 3); fade = clamp((i - 3) / 4)
            for j in range(10):
                a = j / 10 * 2 * math.pi + .3; u = np.array([math.cos(a), math.sin(a) * .42]); g.pane(lancet(u * (62 * z + 8 * fade), u * (62 * z - 20 * (1 - fade)), 14 * (1 - fade * .8), .5), GOLD if j % 2 else LEAF, .8, 2.6)
    elif k == 'death':
        q = ease(t * 1.1); r = np.random.default_rng(21)
        for j in range(9):
            a = -math.pi * (.02 + .96 * (j + .5) / 9) + r.uniform(-.1, .1); far = r.uniform(34, 88) * (.35 + .85 * q); S = r.uniform(17, 27) * (1 - .8 * clamp((t - .3) / .7)) * (.7 + .3 * min(1, i))
            c = np.array([math.cos(a) * far, math.sin(a) * far * .8 - 26 + 74 * t * t]); sp = r.uniform(-2, 2) * t
            P = rot([[S * 1.9, 0], [S * r.uniform(-.2, .3), S * .42], [-S * r.uniform(.6, 1.1), S * .1], [S * r.uniform(-.1, .2), -S * .38]], a + sp * .7) + c
            g.pane(P, (rgb('b01838'), rgb('5a2c8c'), rgb('d8342c'))[j % 3], .7 if i > 1 else 1.1)
        if 1 <= i < 9:
            z = math.sin(math.pi * clamp((i - .3) / 8.4)) ** .6; y = -20 - 74 * ease(t)
            P, ww = tongue((0, y + 34 * z), 82 * z, 26 * z, 6 * math.sin(i), 12 * math.cos(i * .9)); off = np.stack([ww * .6, ww * 0], -1)
            g.pane(np.concatenate([P + off, (P - off)[::-1]]), rgb('9fd8ff'), .75); q2 = slice(1, 11)
            g.pane(np.concatenate([P[q2] + off[q2] * .5, (P[q2] - off[q2] * .5)[::-1]]), ICEW, 1.2, 2.6)
    return g.done()

# ------------------------------------------------------------------ B: painted
NOISE = {}
def noise(seed, shape=(1024, 1024), scale=(1, 1)):
    key = (seed, scale)
    if key not in NOISE:
        r = np.random.default_rng(seed); a = r.random((int(shape[0] / scale[0]) + 2, int(shape[1] / scale[1]) + 2)).astype(np.float32)
        NOISE[key] = cv2.resize(a, shape[::-1], interpolation=cv2.INTER_CUBIC)
    return NOISE[key]
def crack(p0, p1, sway, rng, deep=5, keep=.52):
    """A bolt's own path: a line broken in two again and again, each break half as wide as the last."""
    P = [np.array(p0, float), np.array(p1, float)]
    for _ in range(deep):
        Q = [P[0]]
        for a, b in zip(P, P[1:]): d = b - a; Q += [(a + b) / 2 + np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6) * rng.normal(0, .62) * sway + d * rng.uniform(-.12, .12), b]
        P, sway = Q, sway * keep
    return np.array(P)
RAMPS = {k: [rgb(c) for c in v] for k, v in {
    'steel': ('2a0d18', 'a3202a', 'ff6a3c', 'ffe2b0', 'ffffff'), 'gold': ('3a1408', 'b8420e', 'ffa51e', 'ffe98a', 'ffffff'), 'fire': ('2b0a10', 'a01912', 'f4570f', 'ffb928', 'fffbe0'),
    'frost': ('0a2a4c', '0f5f90', '2aa9d0', 'a2ecf5', 'ffffff'), 'ice': ('0b1c44', '1c5cb4', '54b9ee', 'c0efff', 'ffffff'), 'volt': ('1c0d45', '6a2be0', 'a070ff', 'fff08a', 'ffffff'), 'leaf': ('06301f', '12804a', '4fcf62', 'e2f78c', 'ffffff'),
    'storm': ('1b2788', '3f5cf0', '6f9bff', 'd4e6ff', 'ffffff'), 'dust': ('33241c', '6e5542', 'a58a69', 'cfb994', 'efe2c4'), 'ember': ('8a1c0a', 'e2440f', 'ff8a22', 'ffc04a', 'fff3c0'),
    'ink': ('1c0a18', '5a1430', 'a8202e', 'e8553a', 'ffd0a0'), 'soul': ('14254a', '3c78b8', '8fd4f2', 'dcf8ff', 'ffffff'), 'arrow': ('24140c', '6b4424', 'c9a06a', 'fff0cc', 'ffffff')}.items()}
class Paint:
    def __init__(s, w, h, ax, ay):
        s.w, s.h = w, h; yy, xx = np.mgrid[0:h * 2, 0:w * 2].astype(np.float32); s.x, s.y = (xx + .5) / 2 - w * ax, (yy + .5) / 2 - h * ay
        s.c = np.zeros((h * 2, w * 2, 3), np.float32); s.a = np.zeros((h * 2, w * 2), np.float32)
    def stroke(s, P, width, ramp, heat=.8, dry=0., seed=0, tail=0., edge=0., waver=3.):
        """One stroke of the brush along P (its width a number or one a point). `heat`: how hot its heart; `dry`: how far the paint has run
        out (the bristles show, then break up), more towards its start by `tail`; `edge`: its hot side (-1 left of the way, 1 right)."""
        P = np.asarray(P, float); ww = np.broadcast_to(np.asarray(width, float), len(P)); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); tot = L[-1] + 1e-6
        if dry >= 1 or tot < 2 or ww.max() < .8: return
        pad = ww.max() + 6; x0, y0 = P.min(0) - pad; x1, y1 = P.max(0) + pad
        ix = np.where((s.x[0] > x0) & (s.x[0] < x1))[0]; iy = np.where((s.y[:, 0] > y0) & (s.y[:, 0] < y1))[0]
        if not len(ix) or not len(iy): return
        sl = (slice(iy[0], iy[-1] + 1), slice(ix[0], ix[-1] + 1)); X, Y = s.x[sl], s.y[sl]
        # (the hand's own waver; none for a blade or a bolt)
        X = X + (noise(77, scale=(24, 24))[iy[:, None] % 1024, ix[None] % 1024] - .5) * waver; Y = Y + (noise(78, scale=(24, 24))[iy[:, None] % 1024, ix[None] % 1024] - .5) * waver
        best = np.full(X.shape, 1e9, np.float32); S = np.zeros_like(best); O = np.zeros_like(best); WW = np.ones_like(best)
        for j in range(len(P) - 1):
            d = P[j + 1] - P[j]; l2 = d @ d + 1e-9; u = np.clip(((X - P[j][0]) * d[0] + (Y - P[j][1]) * d[1]) / l2, 0, 1)
            dx, dy = X - P[j][0] - d[0] * u, Y - P[j][1] - d[1] * u; dist = np.hypot(dx, dy); wv = ww[j] + (ww[j + 1] - ww[j]) * u + .01; q = dist / wv
            m = q < best; best[m] = q[m]; S[m] = ((L[j] + (L[j + 1] - L[j]) * u) / tot)[m]; WW[m] = wv[m]; O[m] = (np.sign(d[0] * dy - d[1] * dx) * dist / wv)[m]
        br = noise(100 + seed % 7, scale=(3, 60)); bri = br[np.clip(((O * .5 + .5) * 120 + seed * 31).astype(int) % 1024, 0, 1023), (S * tot * .9 + seed * 17).astype(int) % 1024]
        depth = 1 - best
        gone = dry + tail * np.clip(1 - S * 1.4, 0, 1)
        lay = depth * (1 - gone * .35) + (bri - .5) * .3 - np.clip((gone * 1.25 - bri) * 2.4, 0, 2)   # (the paint goes streak by streak, not from the edge in)
        al = np.clip(lay * np.clip(WW, 3, 40) * 1.1, 0, 1) * (best < 1.25)
        hot = np.clip((depth + edge * O * .55) * (1.15) * heat + (bri - .5) * .30 - gone * .5, 0, 1)
        rim = np.clip(lay * WW / np.clip(WW * .5, .6, 3.1), 0, 1)       # (the dark edge, a brush's width of it, whatever the stroke's)
        c = s.ramp(ramp, hot * .86 + .14); c = RAMPS[ramp][0] + (c - RAMPS[ramp][0]) * np.maximum(np.clip(rim * 1.5 - .5, 0, 1), np.clip(gone * 1.2, 0, .75))[..., None]
        s.c[sl] = s.c[sl] * (1 - al[..., None]) + c * al[..., None]; s.a[sl] = s.a[sl] * (1 - al) + al
    def field(s, f, streak, ramp, deep, gone=0.):
        """A mass of paint from how deep each point lies in it (px): dark at the edge, hot at the heart, dragged by the brush."""
        v = f + streak * (7 + 9 * gone); al = np.clip(v * 1.1, 0, 1); hot = np.clip(v / deep + streak * .16, 0, 1)
        c = s.ramp(ramp, hot * .84 + .13); c = RAMPS[ramp][0] + (c - RAMPS[ramp][0]) * np.clip((v - 1.2) / 1.6, 0, 1)[..., None]
        s.c = s.c * (1 - al[..., None]) + c * al[..., None]; s.a = s.a * (1 - al) + al
    def shard(s, foot, lean, L, w, light=0., seed=0, whole=1., belly=.34):
        """One crystal, from its foot along its lean (radians from upright): a lit face and a shaded one, streaked by the brush along its length,
        dark at its edge, and lit from its root as if the cold came up through it."""
        if L < 3 or whole <= 0: return
        u = np.array([math.sin(lean), -math.cos(lean)]); dx, dy = s.x - foot[0], s.y - foot[1]; al = (dx * u[0] + dy * u[1]) / L; ac = (-dx * u[1] + dy * u[0]) / (w * .5)
        half = np.where(al < belly, .62 + .38 * np.clip(al, 0, 1) / belly, np.clip((1 - al) / (1 - belly), 0, 1)); depth = (half - np.abs(ac)) * w * .5; depth = np.minimum(depth, al * L * .8)
        m = depth > 0
        if not m.any(): return
        ridge = .18 * (1 if seed % 2 else -1) + .1 * np.sin(al * 5 + seed); streak = noise(80 + seed % 5, scale=(70, 4))[np.clip((al * L * 2 + 300).astype(int), 0, 1023), np.clip((ac * w + 400 + seed * 37).astype(int), 0, 1023)] - .5
        face = np.where(ac < ridge, .6, .24) + light; edge = np.exp(-((ac - ridge) * w * .5 / 1.3) ** 2) * .22
        v = face + edge + .3 * np.clip(1 - al * 1.7, 0, 1) + .16 * np.clip(al - .72, 0, 1) + streak * .26
        c = s.ramp('frost', v); c = RAMPS['frost'][0] + (c - RAMPS['frost'][0]) * np.clip(depth / 1.7 - .25, 0, 1)[..., None]
        a = np.clip(depth * 1.3, 0, 1) * whole * m; s.c = s.c * (1 - a[..., None]) + c * a[..., None]; s.a = s.a * (1 - a) + a
    def glow(s, col, soft, k):
        """Light behind what has been painted so far, soft and in one colour."""
        g = np.clip(cv2.GaussianBlur(s.a, (0, 0), soft * 2) * k, 0, 1) * (1 - s.a); s.c = s.c + col * g[..., None]; s.a = s.a + g
    def ramp(s, name, v):
        R = np.array(RAMPS[name]); v = np.clip(v, 0, .9999) * 4; i = v.astype(int); f = v - i; f = np.clip((f - .28) / .44, 0, 1); f = f * f * (3 - 2 * f)   # (steps with a soft turn: laid paint, not a gradient)
        return R[i] + (R[np.minimum(i + 1, 4)] - R[i]) * f[..., None]
    def done(s): a = cv2.resize(s.a, (s.w, s.h), interpolation=cv2.INTER_AREA); c = cv2.resize(s.c, (s.w, s.h), interpolation=cv2.INTER_AREA); return np.dstack([c / np.maximum(a, 1e-4)[..., None], a])   # (colour already times its cover)

def taper(n, w, head=.3): s = np.linspace(0, 1, n); return w * np.where(s < head, (s / head) ** .6, ((1 - s) / (1 - head)) ** .8)
def painted(k, i, n, cell):
    w, h, _, ax, ay = cell; g = Paint(w, h, ax, ay); t = i / max(1, n - 1)
    if k in ('slash', 'crit'):
        # (a blade's own arc, struck from the one who swings it: long, thin, drawn to nothing at both ends, its edge white and its back red; it
        # runs along the arc, and what is left of it runs dry behind)
        big = k == 'crit'; R, wide = (118, 11.5) if big else (90, 7.5); off = 26 if big else 12
        s, a, wd = crescent(R, wide, -1.34, 1.2, .66, 72); reach = [.62, 1, 1, 1, 1, 1, 1, 1][i]; back = ([0, .04, .1, .2, .34, .5, .66, .82] if big else [0, .06, .24, .46, .66, .84])[i]
        dry = ([0, 0, .04, .16, .34, .54, .74, .9] if big else [0, 0, .12, .34, .58, .82])[i]
        q = np.linspace(back, reach, 48); aa = np.interp(q, s, a); ww = np.interp(q, s, wd) * np.clip((q - back) / .22 + .12, 0, 1) ** .8 * np.clip((reach - q) / .05, .04, 1)
        if big:
            for j, (an, L, w2) in enumerate(((.42, 112, 6), (.42 + math.pi, 76, 5), (-1.05, 84, 5), (-1.05 + math.pi, 62, 4))):
                u = rot([1, 0], an); st = 6 + 50 * clamp((i - 1) / 6); z = .7 if i == 0 else 1
                g.stroke([u * st * z + [20, 0], u * (st + L * .22) * z + [20, 0], u * (L + st * .4) * z + [20, 0]], [.6, w2 * (1 - t * .5), .4], 'gold', 1.15, dry * .8, j + 3, waver=0)
        # (the air drawn after it: two hair-lines inside the arc)
        for o, w2, late in ((13, 1.7, .1), (21, 1.1, .2)) if i else ():
            e = np.linspace(min(.98, back + late), .9, 30); g.stroke(arc_pt(R * (.97 if big else .96), np.interp(e, s, a), np.interp(e, s, wd) + o) + [off, 0], w2 * np.sin(np.pi * np.linspace(.03, .97, 30)), 'steel', .7, min(.95, dry + .15), 3 + o, waver=0)
        g.stroke(arc_pt(R, aa, ww) + [off, 0], ww + .25, 'steel', 1.08 if i < 3 else .92, dry, 1, .3 if i > 1 else 0, -.75, waver=.8)
        for j in range(5 if big else 3):
            an = -.75 + j * (.38 if big else .7); u = np.array([math.cos(an), math.sin(an)]); f = 14 + (54 if big else 34) * ease(t * 1.2); b = u * f + [off + 16, 0]
            if i: g.stroke([b, b + u * 6, b + u * (24 if big else 16) * (1 - t * .5)], [.4, 2.2 * (1 - t * .5), .3], 'gold', 1.2, max(0, t - .55), j, waver=0)
    elif k == 'bite':
        # (a small hard spark: two long needles crossed, a hot point, and three flecks thrown on the way the arrow came)
        z = [.8, 1, .9, .7, .5][i]; hole = [0, 0, 5, 12, 18][i]
        for an, L, w2 in ((math.pi, 44, 5), (0, 26, 4.6), (math.pi / 2 + .12, 28, 4.4), (-math.pi / 2 + .12, 28, 4.4), (math.pi * .75, 13, 2.2), (-math.pi * .72, 13, 2.2)):
            u = rot([1, 0], an); g.stroke([u * hole, u * (hole + 5), u * (hole + L * z)], [1.6 if hole else w2, w2 * (1 - t * .5), .3], 'gold', 1.25, max(0, t - .6), 3, waver=0)
        for j, an in enumerate((math.pi - .5, math.pi + .35, math.pi + .85)):
            u = rot([1, 0], an); f = 14 + 30 * ease(t); g.stroke([u * f, u * (f + 4), u * (f + 11 * (1 - t * .5))], [.4, 1.9 * (1 - t * .4), .3], 'gold', 1.2, max(0, t - .6), j, waver=0) if i else None
        if i < 2: g.stroke([[-5, 0], [5, 0]], 5.5 - i * 1.5, 'gold', 1.9, 0, 2, waver=0)
    elif k == 'arrow':
        g.stroke([[-120, 0], [-70, 0], [-10, 0]], [.6, 4.4, 6], 'steel', .9, .05, 2, .5); g.stroke([[-44, 0], [8, 0]], [3, 3], 'arrow', .7, 0, 1)
        for sg in (-1, 1): g.stroke([[-28, sg], [-54, sg * 10]], [5, 3.6], 'steel', .55, 0, 3)
        g.stroke([[2, 0], [10, 0], [30, 0]], [6, 10, .5], 'arrow', 1.3, 0, 4)
    elif k == 'ball':
        for j, (y, L, wd) in enumerate(((-14, 80, 8), (13, 70, 8), (-3, 108, 12), (6, 92, 10))):
            wob = math.sin(i * math.pi / 2 + j * 1.7) * 9; g.stroke([[-L, y + wob], [-L * .55, y * .9 - wob * .5], [4, y * .5]], [.5, wd, wd * 1.4], 'fire', .85, 0, j + i, .3)
        g.stroke([[-22, 0], [2, -2], [18, 0], [30, 0]], [10, 22, 18, 5], 'fire', 1.12, 0, 6 + i, 0, .1)
    elif k == 'fire':
        f = flame(g.x, g.y, i, n); streak = noise(64, scale=(34, 4))[((g.y * 2 + 400 + i * 40).astype(int)) % 1024, ((g.x + 8 * np.sin(g.y / 18)) * 2 + 500).astype(int) % 1024] - .5
        g.field(f, streak, 'fire', [27, 25, 27, 31, 37, 44, 50, 56, 60][i], clamp((t - .3) / .7))
        for j in range(8):
            if i < 1: break
            x = (((j * 29) % 8) - 3.5) * 16 + (j * 13 % 9); q = ease(t * 1.1); b = np.array([x * (1 + q * .8) + 6 * math.sin(i + j), -40 - 84 * q - ((j * 53 + 11) % 47)]); g.stroke([b + [0, 6 * (1 - t)], b, b - [-3, 8 * (1 - t) + 1]], [1, 2.9 * (1 - t * .7), .4], 'fire', .9, max(0, t - .7), j)
    elif k == 'frost':
        # (the game's own frost, in this paint: a low splash of points, then one crowded mass, a tall spire with shards stepped down either side of
        # it, lit from its root; then it bursts from the root up, and the splinters fly)
        z = [.34, 1.06, 1, 1, 1, .9, .74, .52, .3][i]; go = clamp((i - 4) / 4)
        MASS = ((-26, -.2, 116, 38), (20, .3, 138, 40), (-50, -.5, 94, 32), (50, .4, 74, 34), (-4, -.05, 172, 52), (-66, -.86, 60, 24), (72, .8, 66, 24), (-34, -.36, 72, 36), (30, .2, 100, 34), (-56, -.7, 38, 24), (52, .55, 54, 26), (10, .16, 48, 34), (-14, -.1, 66, 30))
        for j, (x, lean, L, wd) in enumerate(MASS):
            if i == 0: lean, L, wd = lean * 1.9 + .001 * x, L * .34 + 14, wd * .8
            else: L = L * (z if go == 0 else (1 - clamp(go * 1.5 - .16 * (j * 5 % 4)) * .92))
            g.shard((x * (1 + .06 * go), 10 - abs(x) * .16 + (4 if j > 6 else 0)), lean, L, wd * (1 - .25 * go), -.1 if j < 4 else .02 if j < 7 else .1, j, 1 - clamp((go - .7) / .3) * .85)
        if go > 0:
            r = np.random.default_rng(9); e = ease(go * .95)
            for j in range(17):
                an = r.uniform(-1.35, 1.35); far = r.uniform(46, 104); st = r.uniform(.1, .4); b = np.array([math.sin(an) * (far * (st + (1 - st) * e)), -30 - math.cos(an) * far * .95 * (st + (1 - st) * e) + 62 * go * go]); size = r.uniform(26, 46) * (1 - .55 * go)
                g.shard(b, an + go * r.uniform(-1.2, 1.2), size, size * .42, .12, j, 1 - clamp((go - .55) / .45) * .8, .45)
        if i < 6: g.glow(rgb('8fe9ff'), 5, [.6, .42, .28, .24, .24, .15][i])
    elif k == 'bolt':
        # (a real bolt's shape: thin, broken at every scale, thickest where it leaves, and small forks that die away; it holds, jumps once, and fades)
        r = np.random.default_rng((8, 8, 14, 14, 14)[i]); wd = [4.6, 5.4, 4.6, 3.4, 2.2][i]; dry = [0, 0, .04, .22, .5][i]
        P = crack([0, 0], [w, 0], 27, r, 5, .6); P[:, 1] = np.clip(P[:, 1], -44, 44); ww = wd * np.linspace(1.1, .62, len(P)); ww[0] = ww[-1] = 1
        for f, L, y in ((5, 74, 34), (10, 92, -40), (16, 70, 38), (21, 60, -30), (26, 40, 24)):
            q = crack(P[f], P[f] + [L * r.uniform(.8, 1.15), y * r.uniform(.7, 1.2)], 9, r, 4); g.stroke(q, wd * np.linspace(.55, .06, len(q)) + .15, 'storm', 1., min(.95, dry + .06), f, waver=0)
            q2 = crack(q[7], q[7] + [L * .4, -y * .35], 5, r, 3); g.stroke(q2, wd * np.linspace(.3, .05, len(q2)) + .1, 'storm', .9, min(.95, dry + .1), f + 1, waver=0)
        g.stroke(P, ww, 'storm', 1.5, dry, i, waver=0); g.glow(rgb('4a6cff'), 6, [.75, .7, .55, .32, .12][i])
    elif k in ('spark', 'dart'):
        r = np.random.default_rng(3 + i // 2); wd = [4.4, 5, 4.2, 3, 2][i]; dry = [0, 0, .06, .28, .5][i]
        if k == 'dart':
            r = np.random.default_rng(20 + i); P = crack([-82, 0], [34, 0], 11, r, 4); g.stroke(P, np.linspace(.4, 5.2, len(P)), 'storm', 1.45, 0, i, waver=0)
            for f, y in ((6, 17), (10, -18), (13, 12)): q = crack(P[f], P[f] + [-26, y], 5, r, 3); g.stroke(q, np.linspace(2.2, .3, len(q)), 'storm', 1., 0, f, waver=0)
            g.stroke([[20, 0], [36, 0]], [6, 1], 'storm', 1.8, 0, 2, waver=0); g.glow(rgb('4a6cff'), 6, .75)
        else:
            hole = [0, 2, 12, 24, 34][i]
            for m, (an, L) in enumerate(((-.35, 80), (.6, 52), (1.55, 66), (2.5, 54), (3.6, 74), (4.5, 48), (5.35, 62))):
                Q = rot(crack([hole, 0], [hole + L * [.75, 1, .95, .75, .5][i], 0], 11, r, 4), an); g.stroke(Q, wd * np.linspace(1, .08, len(Q)) + .15, 'storm', 1.4, dry, m, waver=0)
                if m % 2 == 0: q = crack(Q[7], Q[7] + rot([24, 0], an + (.7 if m % 4 else -.7)), 5, r, 3); g.stroke(q, wd * np.linspace(.5, .06, len(q)) + .1, 'storm', 1., min(.95, dry + .08), m + 1, waver=0)
            if i < 2: g.stroke([[-5, 0], [5, 0]], 8 - i * 2, 'storm', 2., 0, 1, waver=0)
            g.glow(rgb('4a6cff'), 7, [.7, .7, .5, .3, .1][i])
    elif k == 'heal':
        for j, (x, y, at) in enumerate(LEAVES):
            q = (t * 1.25 - at) / .72
            if q <= 0 or q >= 1: continue
            z = min(1, q * 4) ** .6; c = np.array([x * (1 + .1 * math.sin(q * 5)), y * .8 - 26 - 60 * ease(q)]); an = (-.55 if x < 0 else .55) * (1 - q * .6); L = 34 * z; bow = -7 if x < 0 else 7
            P = rot(np.array([[0, L * .8], [bow, L * .2], [bow * .8, -L * .4], [0, -L]]), an) + c; g.stroke(P, [.8, 11 * z, 9.5 * z, .4], 'leaf', 1.02, clamp((q - .55) / .5), j, 0, .35 if x < 0 else -.35)
            g.stroke(P[:3] * .96 + c * .04, [.4, 1.5, .4], 'leaf', 2.4, clamp((q - .4) / .4), j)
        dry = clamp(t * 1.5 - .1); a = np.linspace(.2, 2 * math.pi - .5, 40); z = ease(i / 3); r0 = 62 * (.35 + .65 * z)
        if i < 7: g.stroke(np.stack([np.cos(a) * r0, np.sin(a) * r0 * .42], -1), 5.5 * np.sin(np.pi * np.linspace(.04, .96, 40)) ** .5, 'leaf', 1.5, dry, 4)
    elif k == 'death':
        # (a body's weight comes down: dust rolls out low on both sides and lifts, embers are shaken loose and drift up, and one thin pale breath goes)
        r = np.random.default_rng(21); q = ease(t * 1.25)
        N = lambda sc, k, dx, dy: noise(k, scale=(sc, sc))[((g.y * 2 + 500 + dy).astype(int)) % 1024, ((g.x * 2 + 500 + dx).astype(int)) % 1024] - .5
        gone = clamp((t - .3) / .7); order = []
        for j in range(24):
            sd = -1 if j % 2 else 1; far = (j // 2 + r.uniform(.1, .9)) / 12 * 86; order.append((sd * far, r.uniform(11, 21), r.uniform(0, 1), r.uniform(0, 1), j))
        for x0, R0, up, deep, j in sorted(order, key=lambda o: o[3]):
            # (each roll of dust its own round of paint: soft at its edge, lit from above, one over another)
            x = x0 * (.25 + .8 * q); R = R0 * (.5 + .75 * q) * (1.1 - abs(x0) / 200); y = 3 + 7 * (deep - .5) - R * .55 - (8 + 26 * up) * t * (1.1 - abs(x0) / 130)
            d = np.hypot((g.x - x) * .9, (g.y - y) * 1.18); v = R - d + N(13, 70 + j % 5, j * 90, i * 5) * R * .75 + N(5, 76, j * 60, i * 7) * 3.5 - gone * (R * .55 + 5 * (j % 3))
            al = np.clip(v / 6.5, 0, 1); al = al * al * (3 - 2 * al) * .78 * (1 - .75 * gone)
            lit = np.clip(.5 - (g.y - y) / R * .3 - (g.x - x) / R * .1 + N(9, 74, j * 40, i * 6) * .34, .1, .95); c = g.ramp('dust', lit); c = c * .72 + RAMPS['dust'][2] * .28
            g.c = g.c * (1 - al[..., None]) + c * al[..., None]; g.a = g.a * (1 - al) + al
        if i < 4:
            for j in range(9):
                a = -math.pi * (.05 + .9 * (j + .5) / 9) + r.uniform(-.12, .12); u = np.array([math.cos(a), math.sin(a) * .8]); L = r.uniform(24, 46) * (1 - .15 * i); b = u * (10 + 46 * ease(t * 2)) + [0, -20]
                g.stroke([b, b + u * L * .35, b + u * L], [.6, 5.2 * (1 - i * .2), .4], 'ink', 1.05, max(0, i * .22 - .1), j, waver=0)
        for j in range(16):
            at = r.uniform(0, .3); x0, h0, sway = r.uniform(-50, 50), r.uniform(40, 118), r.uniform(4, 10); e = clamp((t - at) / (1 - at)); size = r.uniform(2., 3.8)
            if t <= at * .6 or i == 0: continue
            pt = lambda k: np.array([x0 * (.45 + .7 * k) + sway * math.sin(k * 7 + j), -12 - h0 * k ** .75]); g.stroke([pt(max(0, e - .09)), pt(e)], [.5, size * (1 - e * .55)], 'ember', 1.55 - e * .7, max(0, e - .72) * 2.4, j, waver=0)
        z = clamp(t * 3) * (1 - .3 * t); y = -26 - 58 * ease(t); m = np.linspace(0, 1, 22)
        if i: g.stroke(np.stack([9 * np.sin(m * 5.2 - i * .75) * (.35 + m), y + 26 - 74 * z * m], -1), 5.4 * z * np.sin(np.pi * (m * .88 + .1)) ** .9 * (1 - .5 * m) + .3, 'soul', 1.05, clamp(t * 1.5 - .75), 2, waver=1)
        g.glow(rgb('ff6a1a'), 5, .22 * (1 - t))
    return g.done()

def sheet(style):
    at, H = layout(); out = np.zeros((H, W, 4))
    for k, c in CELLS.items():
        for i in range(c[2]): f = (glass if style == 'glass' else painted)(k, i, c[2], c); p = at[k]; out[p['y']:p['y'] + c[1], p['x'] + i * c[0]:p['x'] + (i + 1) * c[0]] = f
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)), at
if __name__ == '__main__':
    import os
    args = sys.argv[1:]; os.makedirs('src/art/fx/trial', exist_ok=True)
    for style in [a for a in args if a in ('glass', 'painted')] or ['glass', 'painted']:
        im, at = sheet(style); im.save(f'src/art/fx/trial/{style}.webp', quality=88, alpha_quality=92, method=6); print(style, im.size, os.path.getsize(f'src/art/fx/trial/{style}.webp') // 1024, 'KB')
        if '--sheet' in args:
            bg = Image.new('RGB', im.size, (86, 98, 62)); bg.paste(im, (0, 0), im); bg.save(args[args.index('--sheet') + 1].replace('.jpg', f'-{style}.jpg'), quality=90)
    with open('src/render/trialFxData.ts', 'w') as f:
        f.write('// Where each of the battle-effects trial\'s clips lies on its sheet (written by tools/battle-fx/paint.py; do not edit).\n\n')
        f.write('export interface TrialCell {\n  x: number;\n  y: number;\n  w: number;\n  h: number;\n  n: number;\n  ax: number;\n  ay: number;\n}\n\nexport const TRIAL_CELLS = {\n')
        for k, p in at.items(): f.write(f"  {k}: {{ " + ', '.join(f'{a}: {v:g}' for a, v in p.items()) + ' },\n')
        f.write('} satisfies Record<string, TrialCell>;\n')
