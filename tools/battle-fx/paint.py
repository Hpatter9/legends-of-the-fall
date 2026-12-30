"""BATTLE-FX: the everyday battle effects, painted by code in one hand (docs/notes/battle-fx.md).

  python3 tools/battle-fx/paint.py [--sheet <file.jpg>]

Strokes of a loaded brush: a dark edge, a deep colour, a white-hot heart, and the brush running dry as it goes. Writes the sheet
src/art/fx/brush/brush.webp and where each frame lies on it, src/render/brushFxData.ts (each frame cut to what is painted of it, and laid
close), and the pieces of the king's casts, src/art/fx/king-casts/elements.webp and beams.webp. Cells are drawn at two pixels to one of the
board's.
"""
import json, math, sys
import numpy as np, cv2
from PIL import Image

# name: cell w, h, frames, anchor x, y (shares of the cell)
CELLS = {
    'crit': (256, 256, 8, .5, .5), 'fire': (224, 224, 9, .5, .84), 'frost': (224, 224, 9, .5, .84), 'death': (224, 224, 9, .5, .84),
    'heal': (192, 240, 10, .5, .88), 'slash': (192, 192, 6, .5, .5), 'spark': (176, 176, 5, .5, .5), 'bolt': (384, 128, 5, .0, .5),
    'bite': (128, 128, 5, .5, .5), 'ball': (160, 96, 4, .74, .5), 'dart': (128, 64, 3, .7, .5), 'arrow': (160, 40, 1, .8, .5),
    # (the ground's own dangers, and a caster's gathering)
    'rock': (224, 288, 9, .5, .86), 'dust': (256, 144, 8, .5, .78), 'geyser': (192, 320, 9, .5, .93), 'spikes': (192, 176, 8, .5, .84),
    'grasp': (208, 208, 9, .5, .86), 'splash': (176, 144, 6, .5, .74), 'strike': (160, 448, 5, .5, .93), 'gather': (192, 192, 8, .5, .5),
    'snare': (208, 144, 7, .5, .72), 'rune': (144, 176, 8, .5, .78),
    # (step B: the other elements, a burst each and a missile for those that are thrown; and a skeleton's fall)
    'light': (208, 208, 7, .5, .62), 'dark': (192, 192, 7, .5, .6), 'earth': (208, 176, 8, .5, .84), 'wind': (208, 176, 7, .5, .66),
    'forest': (192, 208, 8, .5, .84), 'poison': (192, 208, 8, .5, .5), 'blood': (192, 176, 6, .5, .58),
    'ray': (176, 64, 3, .78, .5), 'shade': (160, 80, 3, .74, .5), 'leaf': (128, 64, 3, .7, .5), 'spit': (128, 64, 3, .72, .5), 'gust': (128, 96, 3, .72, .5),
    'bones': (240, 192, 9, .5, .84),
    # (step C: what a hero does, painted pale and coloured by the element in the game: `skillDeeds.ts`)
    'wave': (288, 144, 7, .5, .56), 'whirl': (256, 144, 6, .5, .5), 'streak': (320, 56, 5, .5, .5), 'smoke': (176, 176, 8, .5, .62), 'beam': (256, 56, 4, .0, .5),
    'rope': (256, 40, 1, .0, .5), 'hook': (88, 72, 1, .5, .5), 'guard': (144, 160, 7, .5, .6), 'rise': (144, 208, 8, .5, .88), 'mark': (128, 128, 7, .5, .5),
    # (what rises behind a fighter while a state lasts, each a loop: `STATUS_AURAS`)
    **{k: (144, 144, 8, .5, .86) for k in ('auraFrenzy', 'auraRally', 'auraRegen', 'auraSlow', 'auraBanner', 'auraHaste')}, 'auraShield': (144, 144, 8, .5, .5), 'auraTrail': (72, 72, 8, .5, .5),
    # (step D: the rest of the falls; what is small and quick and many times a second: an ailment's tick, a blow turned aside or missed, a shield breaking)
    'fallBurn': (160, 240, 9, .5, .88), 'fallStone': (224, 192, 8, .5, .84), 'fallLight': (160, 288, 8, .5, .92),
    'tickBurn': (56, 72, 5, .5, .8), 'tickPoison': (56, 72, 5, .5, .7), 'tickBleed': (56, 72, 5, .5, .4), 'tickCurse': (56, 72, 5, .5, .7),
    'parry': (112, 128, 5, .5, .5), 'dodge': (144, 128, 5, .5, .5), 'wardBreak': (192, 208, 6, .5, .46),
    'sun': (224, 448, 4, .5, .93), 'song': (224, 144, 7, .5, .6), 'bind': (144, 160, 7, .5, .56), 'shell': (112, 56, 2, .7, .5), 'blast': (256, 240, 8, .5, .78),
}
W = 2048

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
def tongue(base, h, w, lean, curl, n=18):
    """One tongue of flame: a line up from its base that leans and curls, and how wide it is along it."""
    s = np.linspace(0, 1, n)
    return np.stack([base[0] + lean * s + curl * np.sin(s * math.pi * 1.35) * s, base[1] - h * s], -1), w * np.sin(np.pi * (s * .86 + .14) ** .62) * (1 - s ** 3 * .6)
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
LEAVES = [(-54, 0, .0), (55, -14, .12), (-46, -46, .22), (48, -62, .34), (-58, -84, .44), (57, -106, .52)]   # x, y, when

# ------------------------------------------------------------------ the brush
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
    'light': ('5a3208', 'c9821c', 'ffd454', 'fff3b8', 'ffffff'), 'dusk': ('0d0719', '35145c', '7a35c4', 'c08cf5', 'f6e8ff'), 'air': ('17494a', '4f9f98', 'a2e2d6', 'e4fff8', 'ffffff'),
    'venom': ('18260a', '4c6a1c', '97b82c', 'dcee64', 'fcffd4'), 'gore': ('2a0408', '7c0c15', 'c62424', 'f2664e', 'ffdcc0'), 'bone': ('2c2119', '75624c', 'bfab8c', 'ece0c4', 'fffdf2'),
    'rage': ('24030a', '7d0813', 'd41a1c', 'ff7a42', 'ffe9bc'), 'swift': ('0b3550', '1c7fae', '4fcdf0', 'c4f6ff', 'ffffff'),
    'rope': ('2a170c', '6b431f', 'a97a3e', 'dcb872', 'fff0c4'),
    'char': ('0c0808', '241a18', '4a3a34', '75655c', 'a89a8e'),
    'steel': ('2a0d18', 'a3202a', 'ff6a3c', 'ffe2b0', 'ffffff'), 'gold': ('3a1408', 'b8420e', 'ffa51e', 'ffe98a', 'ffffff'), 'fire': ('2b0a10', 'a01912', 'f4570f', 'ffb928', 'fffbe0'),
    'stone': ('241d1c', '4c403c', '85756a', 'bcab97', 'ece0cc'), 'iron': ('15171f', '3a404e', '7d8798', 'c9d2de', 'ffffff'), 'water': ('0f3a5c', '2b7fae', '79c6e6', 'd9f5ff', 'ffffff'),
    'grave': ('150d24', '35215a', '6d4fa0', 'b9a2e0', 'f3eaff'), 'white': ('4a4a50', '8d8d94', 'c4c4ca', 'eeeef0', 'ffffff'), 'pale': ('1c1c22', '5e5e68', 'a4a4ae', 'e6e6ea', 'ffffff'), 'thorn': ('0e2a16', '1f6b2e', '55b544', 'c2ec7a', 'ffffff'),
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
    def shard(s, foot, lean, L, w, light=0., seed=0, whole=1., belly=.34, ramp='frost'):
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
        c = s.ramp(ramp, v); c = RAMPS[ramp][0] + (c - RAMPS[ramp][0]) * np.clip(depth / 1.7 - .25, 0, 1)[..., None]
        a = np.clip(depth * 1.3, 0, 1) * whole * m; s.c = s.c * (1 - a[..., None]) + c * a[..., None]; s.a = s.a * (1 - a) + a
    def dust(s, t, q, i, r, wide=86, n=24, big=1., rise=1.):
        """Dust rolling out low on both sides and lifting: each roll its own round of paint, soft at its edge, lit from above, one over another."""
        N = lambda sc, k, dx, dy: noise(k, scale=(sc, sc))[((s.y * 2 + 500 + dy).astype(int)) % 1024, ((s.x * 2 + 500 + dx).astype(int)) % 1024] - .5
        gone = clamp((t - .3) / .7); order = []
        for j in range(n):
            sd = -1 if j % 2 else 1; far = (j // 2 + r.uniform(.1, .9)) / (n / 2) * wide; order.append((sd * far, r.uniform(11, 21) * big, r.uniform(0, 1), r.uniform(0, 1), j))
        for x0, R0, up, deep, j in sorted(order, key=lambda o: o[3]):
            x = x0 * (.25 + .8 * q); R = R0 * (.5 + .75 * q) * (1.1 - abs(x0) / (wide * 2.3)); y = 3 + 7 * (deep - .5) - R * .55 - (8 + 26 * up) * rise * t * (1.1 - abs(x0) / (wide * 1.5))
            d = np.hypot((s.x - x) * .9, (s.y - y) * 1.18); v = R - d + N(13, 70 + j % 5, j * 90, i * 5) * R * .75 + N(5, 76, j * 60, i * 7) * 3.5 - gone * (R * .55 + 5 * (j % 3))
            al = np.clip(v / 6.5, 0, 1); al = al * al * (3 - 2 * al) * .78 * (1 - .75 * gone)
            lit = np.clip(.5 - (s.y - y) / R * .3 - (s.x - x) / R * .1 + N(9, 74, j * 40, i * 6) * .34, .1, .95); c = s.ramp('dust', lit); c = c * .72 + RAMPS['dust'][2] * .28
            s.c = s.c * (1 - al[..., None]) + c * al[..., None]; s.a = s.a * (1 - al) + al
    def stone(s, at, R, seed, turn=0., whole=1.):
        """A lump of rock: broken faces, lit from the upper left, dark at its edge."""
        r = np.random.default_rng(seed); dx, dy = s.x - at[0], s.y - at[1]; k = 7 + seed % 3; an = np.sort(r.uniform(-.25, .25, k) + np.arange(k)) / k * 2 * math.pi + turn; ra = R * r.uniform(.78, 1.08, k)
        P = np.stack([np.cos(an) * ra, np.sin(an) * ra * .86], -1); depth = np.full(dx.shape, 1e3, np.float32)
        for j in range(k):
            a, b = P[j], P[(j + 1) % k]; e = b - a; depth = np.minimum(depth, (e[0] * (dy - a[1]) - e[1] * (dx - a[0])) / (np.hypot(*e) + 1e-6))
        if not (depth > 0).any(): return
        face = np.floor(((np.arctan2(dy + R * .2, dx + R * .15) - turn) / (2 * math.pi) % 1) * 5); tone = np.array([.42, .24, .3, .58, .72])[np.clip((face + np.round(turn / 1.25)).astype(int) % 5, 0, 4)]
        streak = noise(66, scale=(9, 26))[np.clip((dy * 2 + 400 + seed * 9).astype(int), 0, 1023), np.clip((dx * 2 + 400).astype(int), 0, 1023)] - .5
        c = s.ramp('stone', tone - (dx * .4 + dy) / R * .16 + streak * .3); c = RAMPS['stone'][0] + (c - RAMPS['stone'][0]) * np.clip(depth / 1.7 - .25, 0, 1)[..., None]
        a = np.clip(depth * 1.3, 0, 1) * whole; s.c = s.c * (1 - a[..., None]) + c * a[..., None]; s.a = s.a * (1 - a) + a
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
        g.dust(t, q, i, r)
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
    elif k == 'rock':
        # (stones come down out of the air with the wind drawn after them, break on the tile, and their pieces and dust go out low)
        r = np.random.default_rng(31); STONES = ((-6, 36, 0.), (38, 22, .5), (-46, 19, .8))
        if i >= 2: u = (i - 2) / 6.; g.dust(clamp(u * 1.05), ease(u * 1.3), i, np.random.default_rng(8), 84, 22, 1.05, .8)
        for j, (x, R, late) in enumerate(STONES):
            f = (i - late) / 2.
            if f < 1:
                y = -14 - R * .5 - 190 * (1 - max(0, f)) ** 1.15 if f > -.4 else -999
                for o in (-.55, .1, .6): g.stroke([[x + R * o + 16, y - R * 2.7 - 8 * abs(o)], [x + R * o + 5, y - R * .8]], [.3, 2.4], 'dust', 1.2, .1, j + 3, waver=0)
                g.stone((x, y), R, 5 + j, .5 * i)
            else:
                u = clamp((i - 2 - late) / 5.)
                for m in range(5 if j == 0 else 3):
                    an = -math.pi * (.08 + .84 * (m + .5) / (5 if j == 0 else 3)) + r.uniform(-.15, .15); far = (R * .5 + r.uniform(34, 66) * ease(u * 1.2)); hop = r.uniform(18, 46); S = R * r.uniform(.3, .5) * (1 - .5 * u)
                    g.stone((x + math.cos(an) * far, -8 + math.sin(an) * R * .3 - hop * 4 * u * (1 - u) * 1.1), S, 20 + j * 7 + m, u * 5 + m, 1 - clamp((u - .6) / .4))
    elif k == 'dust': g.dust(t, ease(t * 1.3), i, np.random.default_rng(14), 104, 30, 1.2, 1.1)
    elif k == 'geyser':
        # (a column of scalding water thrown up, its head breaking over; drops fall clear of it, steam goes on up)
        up = [.35, .82, 1.05, 1, .96, .86, .66, .42, .2][i]; dry = [0, 0, 0, .05, .14, .3, .5, .7, .88][i]; H = 236 * up; r = np.random.default_rng(17)
        for j in (0, 6, 1, 5, 2, 4, 3):
            o = (j - 3) / 3; top = -H * (1 - .3 * abs(o) - .06 * (j % 2)); x0 = o * 13; P = np.array([[x0, 3], [x0 * 1.05, top * .5], [x0 * 1.5 + o * 5, top * .86], [x0 * 2 + o * 14, top], [x0 * 2.3 + o * 27, top * (.93 - .06 * abs(o))], [x0 * 2.5 + o * 34, top * (.76 - .1 * abs(o))]]) + [3 * math.sin(i * 1.7 + j), 0]
            Q = np.stack([np.interp(np.linspace(0, 5, 30), range(6), P[:, m]) for m in (0, 1)], -1); Q = np.stack([cv2.GaussianBlur(Q[:, m:m + 1], (1, 9), 2).ravel() for m in (0, 1)], -1); g.stroke(Q, np.concatenate([np.linspace(13, 11, 20), np.linspace(11, .8, 10)]) * (1 - .22 * abs(o)), 'water', .95 - .2 * abs(o), min(.96, dry + .06 * abs(o)), j + i, waver=3)
        for j in range(14):
            an = -math.pi * r.uniform(.12, .88); f = r.uniform(.35, 1); b = np.array([math.cos(an) * 74 * f * (.4 + t), -H * (.72 + .3 * f) + 150 * t * t * f]); g.stroke([b, b + [math.cos(an) * 3, 9 * (.4 + t)]], [1.2, 3.1 * (1 - .5 * t)], 'water', 1.3, max(0, t - .7), j, waver=0)
        a = np.linspace(.15, math.pi - .15, 26); z = ease(t * 2); g.stroke(np.stack([np.cos(a) * 58 * z, np.sin(a) * 15 * z - 1], -1), 3.6 * (1 - .5 * t), 'water', 1.2, clamp(t * 1.4 - .3), 3, waver=1)
        if i < 6: g.glow(rgb('cdf3ff'), 7, .4 * (1 - t))
    elif k == 'spikes':
        z = [.3, 1.08, 1, 1, 1, .74, .4, .12][i]
        if i < 6: g.dust(clamp(.2 + t * .8), ease(.3 + t), i, np.random.default_rng(4), 62, 14, .62, .5)
        for j, (x, lean, L, wd) in enumerate(((-24, -.12, 96, 17), (22, .1, 104, 18), (0, .02, 128, 20), (-46, -.2, 70, 15), (46, .22, 74, 15), (-11, -.06, 74, 15), (12, .08, 66, 15), (-34, -.1, 48, 13), (35, .12, 46, 13))): g.shard((x, 6 - abs(x) * .16 + (4 if j > 4 else 0)), lean, L * z, wd, 0, j, 1, .12, 'iron')
        if i == 1:
            for j in range(5): x = (j - 2) * 22; g.stroke([[x, -100 - 16 * (j % 2)], [x + (j - 2) * 3, -126 - 20 * (j % 2)]], [2.2, .3], 'iron', 1.6, 0, j, waver=0)
    elif k == 'grasp':
        # (dead hands claw up out of the ground, close, and are drawn under)
        up = [.25, .8, 1.04, 1, 1, .92, .7, .4, .14][i]; shut = [0, .1, .25, .5, .85, 1, 1, 1, 1][i]
        if i < 8: g.dust(clamp(.15 + t * .85), ease(.3 + t), i, np.random.default_rng(6), 72, 14, .7, .5)
        for x, lean, L, sz, sd in ((-52, -.2, 66, 1.0, 1), (52, .24, 60, .96, -1), (-2, .03, 92, 1.32, 1)):
            u = np.array([math.sin(lean), -math.cos(lean)]); nn = np.array([-u[1], u[0]]); b = np.array([x, 10 - abs(x) * .14]); L *= up; pal = b + u * L * .62
            # (a forearm of two bones, a broad palm, and four fingers that all bend the one way at their knuckles, like a rake; the thumb against them)
            for o in (-1, 1): g.stroke([b + nn * o * 5 * sz - u * 4, b + nn * o * 3.4 * sz + u * L * .3, pal + nn * o * 4 * sz], np.array([4.6, 3.2, 4.4]) * sz, 'grave', .7 + .2 * (o == -sd), 0, 3 + o, waver=1)
            g.stroke([pal - nn * 13 * sz + u * 5 * sz, pal + nn * 13 * sz + u * 8 * sz], np.array([8.5, 9.5]) * sz, 'grave', .82, 0, 5, waver=1)
            def finger(root, an, size, w, bends):
                P = [np.array(root)]
                for len_, turn in zip((15, 12, 11), bends): an += turn * sd; P.append(P[-1] + np.array([math.sin(an), -math.cos(an)]) * len_ * size * min(1, up))
                Q = np.concatenate([np.linspace(P[j], P[j + 1], 5, endpoint=j == 2) for j in range(3)]); g.stroke(Q, np.interp(np.linspace(0, 1, len(Q)), [0, .12, .33, .42, .66, .74, 1], np.array([4.6, 3.6, 4.6, 3.3, 4, 3, .3]) * w), 'grave', 1.12, 0, int(size * 9), waver=0)
            finger(pal - nn * sd * -15 * sz + u * 2, lean + .75 * sd, .82 * sz, sz * .95, (0, -.35 - .5 * shut, -.45 - .4 * shut))
            for m, len_ in ((-1.5, .92), (-.5, 1.12), (.5, 1.16), (1.5, 1.)): finger(pal + nn * m * 8 * sz + u * 12 * sz, lean + m * .13, len_ * sz, sz, (-.1, .35 + .75 * shut, .5 + .6 * shut))
        g.glow(rgb('8a5cff'), 7, .5 * (1 - t))
    elif k == 'splash':
        r = np.random.default_rng(12); dry = clamp(t * 1.2 - .3); a = np.linspace(0, 2 * math.pi, 40); z = .4 + .65 * ease(t * 1.4)
        g.stroke(np.stack([np.cos(a) * 60 * z, np.sin(a) * 19 * z], -1), 4 * (1 - .4 * t), 'water', 1.05, dry, 2, waver=2)
        for j in range(11):
            an = -math.pi * (.06 + .88 * (j + .5) / 11); L = r.uniform(26, 52); f = 20 + 34 * ease(t * 1.3); h = r.uniform(.8, 1.5); b = np.array([math.cos(an) * f * 1.15, math.sin(an) * f * h + 58 * t * t]); d = np.array([math.cos(an), math.sin(an) * h * (1 - t * 1.4)]); g.stroke([b - d * L * .35, b + d * L * .2, b + d * L * .4], [.6, 5.2 * (1 - .55 * t), .8], 'water', 1.15, max(0, t - .45), j, waver=0)
    elif k == 'strike':
        r = np.random.default_rng((8, 8, 15, 15, 15)[i]); wd = [5.4, 6.4, 5.2, 3.8, 2.4][i]; dry = [0, 0, .04, .22, .5][i]; top = -h * ay - 6
        P = crack([18, top], [0, -4], 26, r, 5, .58); P[:, 0] = np.clip(P[:, 0], -66, 66)
        for f, L, x in ((6, 60, 40), (11, 74, -44), (17, 62, 38), (22, 48, -30), (27, 30, 24)): q = crack(P[f], P[f] + [x * r.uniform(.7, 1.1), L], 9, r, 4); g.stroke(q, wd * np.linspace(.5, .06, len(q)) + .15, 'storm', 1., min(.95, dry + .06), f, waver=0)
        g.stroke(P, wd * np.linspace(.75, 1.1, len(P)), 'storm', 1.5, dry, i, waver=0)
        for m in range(7): an = -math.pi * (m + .5) / 7; q = crack([0, -4], [math.cos(an) * 56 * [.6, 1, 1, .8, .5][i], -4 + math.sin(an) * 34 * [.6, 1, 1, .8, .5][i]], 8, r, 4); g.stroke(q, wd * np.linspace(.8, .08, len(q)) + .15, 'storm', 1.3, dry, m, waver=0)
        g.glow(rgb('4a6cff'), 7, [.75, .7, .5, .3, .1][i])
    elif k == 'snare':
        # (a noose laid open on the ground, jerked shut, its line pulled taut to one side)
        R = [70, 66, 46, 26, 23, 22, 21][i]; dry = [0, 0, 0, 0, .1, .4, .75][i]; lift = [0, 0, 4, 11, 12, 11, 9][i]
        if 1 < i < 6: g.dust(clamp(.2 + t * .7), ease(.2 + t), i, np.random.default_rng(9), 50, 10, .5, .4)
        def rope(P, w, seed):
            g.stroke(P, w, 'rope', .95, dry, seed, waver=0)
            for j in range(2, len(P) - 1, 2): d = P[j + 1] - P[j - 1]; d = d / (np.hypot(*d) + 1e-6); g.stroke([P[j] + rot(d, 2.2) * w * .8, P[j] - rot(d, 2.2) * w * .8], [1.1, .7], 'rope', .3, dry, j, waver=0)
        a = np.linspace(0, 2 * math.pi, 46); ring = np.stack([np.cos(a) * R, np.sin(a) * R * .42 - lift], -1); end = np.array([[94, -8], [94, -10], [96, -34], [97, -58], [97, -60], [97, -58], [97, -56]][i]); knot = np.array([R, -lift])
        sag = [16, 12, 3, 0, 0, 0, 0][i]; q = np.linspace(0, 1, 16)[:, None]; line = knot + (end - knot) * q + np.array([0, 1.]) * np.sin(q * math.pi) * sag
        rope(ring, 7.5, 1); rope(line, 6.2, 2); g.stroke([knot - [7, 6], knot + [7, 6]], [10, 8.5], 'rope', 1.1, dry, 3, waver=0)
    elif k == 'rune':
        # (a ward's sign: a ring cut in the ground, an angular glyph in it, and the light of it standing up; it burns bright, then breaks up)
        lit = [1.5, 1.35, 1.15, 1.05, 1, .95, .9, .85][i]; dry = [0, 0, 0, .05, .16, .36, .6, .84][i]; z = [.55, .92, 1.04, 1, 1, 1, 1, 1][i]; f = lambda P: np.asarray(P, float) * [z, z * .5]
        for R, w2 in ((54, 5.2), (41, 2.6)): a = np.linspace(0, 2 * math.pi, 48); g.stroke(f(np.stack([np.cos(a) * R, np.sin(a) * R], -1)), w2, 'pale', lit, dry, R, waver=0)
        for m in range(8): u = rot([1, 0], m * math.pi / 4 + .39); g.stroke([f(u * 43), f(u * 52)], [2.6, 2.6], 'pale', lit, dry, m, waver=0)
        for P in ([[0, -32], [26, 14], [-26, 14], [0, -32]], [[0, 32], [0, -14]], [[-14, 26], [0, 12], [14, 26]]): g.stroke([f(q) for q in P], 4.2, 'pale', lit * 1.15, dry, len(P), waver=0)
        if i < 7:
            for m in range(9): an = m * 2 * math.pi / 9 + .2; b = np.array([math.cos(an) * 54 * z, math.sin(an) * 27 * z]); L = [18, 70, 92, 84, 66, 46, 26][i] * (.6 + .4 * ((m * 5) % 4) / 3); up = [0, 0, 6, 16, 28, 42, 56][i]; g.stroke([b - [0, up], b - [0, up + L * .5], b - [0, up + L]], [2.8 * (1 - t * .5), 2, .2], 'pale', 1.45, max(0, dry - .1), m, waver=0)
        g.glow(rgb('ffffff'), 6, .35 * (1 - t))
    elif k == 'fallBurn':
        # (burnt away where it stood: a narrow flame takes the whole of it, climbs off the ground and tears; its ash goes up black, its embers after)
        r = np.random.default_rng(81); z = [.5, .95, 1.1, 1.1, 1.04, .94, .8, .6, .4][i]; up = [0, 0, 0, 4, 14, 32, 58, 88, 120][i]; dry = [0, 0, 0, 0, .06, .18, .36, .6, .84][i]
        for m, (x, H, w2) in enumerate(((-24, 66, 15), (24, 74, 15), (-11, 118, 21), (13, 104, 20), (0, 146, 25))):
            H *= z * (1 + .1 * math.sin(i * 1.9 + m * 2.1)); P, W2 = tongue([x * (1 - .25 * t), 4 - up * (1 + .1 * m)], H, w2 * (1 - .35 * t), 6 * math.sin(i * 1.3 + m), 9 * math.cos(i * 1.1 + m * 1.7)); g.stroke(P, W2, 'fire', 1.02 - .1 * (m < 2), dry, m + i, .25)
        for m in range(18):
            at = r.uniform(.05, .45); e = clamp((t - at) / (1 - at)); x0, h, sw, big = r.uniform(-34, 34), r.uniform(70, 190), r.uniform(5, 13), r.uniform(2.4, 4.6); ember = m % 3 == 0
            if e > 0: c = np.array([x0 * (1 + .5 * e) + sw * math.sin(e * 6 + m), -14 - h * e ** .8]); u = rot([1, 0], m + e * 5) * big; g.stroke([c - u, c, c + u], [.5, big * (1 - .5 * e), .4], 'ember' if ember else 'char', 1.3 if ember else .5, max(0, e - .74) * 2.6, m, waver=0)
        g.glow(rgb('ff6a1a'), 7, .4 * (1 - t))
    elif k == 'fallStone':
        # (it breaks where it stands and drops: broken lumps fall in, bounce once and lie, dust low round them)
        gone = [1, 1, 1, 1, 1, .9, .55, .2][i]; r = np.random.default_rng(83); g.dust(clamp(t * 1.1), ease(.1 + t), i, np.random.default_rng(16), 82, 18, .8, .5)
        for m in sorted(range(11), key=lambda q: (q * 5) % 11):
            x0, h0 = (-1 if m * 7 % 3 == 1 else 1 if m * 7 % 3 == 2 else .2) * r.uniform(10, 24), 12 + 9 * m; x1 = (-1 if m % 2 else 1) * r.uniform(8, 74) if m > 1 else r.uniform(-14, 14); R = r.uniform(12, 20) * (1.1 if m < 4 else .95); late = .035 * m; e = clamp((t * 1.9 - late) / .75)
            y = -h0 * (1 - e * e) - 17 * math.sin(math.pi * clamp((t * 1.9 - late - .75) / .5)) * (m % 3 != 0) - R * .35 + 6 - abs(x1) * .07; g.stone([x0 + (x1 - x0) * ease(e * .8), y], R, 20 + m, (1 - e) * (2 if m % 2 else -2), gone)
    elif k == 'fallLight':
        # (a hero down: a last breath of light goes up from it, in long quiet strokes, and motes after; the ring it leaves closes on the ground)
        r = np.random.default_rng(87); dry = [.2, 0, 0, .04, .14, .34, .6, .86][i]; a = np.linspace(0, 2 * math.pi, 46); R = 50 * (1 - .75 * ease(t)); g.stroke(np.stack([np.cos(a) * R, np.sin(a) * R * .38], -1), 4.2 * (1 - .5 * t), 'light', 1.05, clamp(t * 1.2 - .2), 1, waver=1)
        for m in range(11):
            x = (m - 5) * 7.5 + r.uniform(-2, 2); at = r.uniform(0, .22); e = clamp((t - at) / (1 - at)); H = r.uniform(120, 226) * (1 - abs(m - 5) * .07); L = r.uniform(46, 84) * math.sin(math.pi * clamp(e * .85 + .1)); y = -6 - H * ease(e)
            if e > 0: g.stroke([[x * (1 - .2 * e), y + L * .5], [x * (1 - .3 * e), y], [x * (1 - .4 * e), y - L * .5]], [.4, 4.8 * (1 - .5 * e), .2], 'light', 1.3, max(dry - .1, e - .7, 0), m, waver=1)
        for m in range(14):
            at = r.uniform(.05, .4); e = clamp((t - at) / (1 - at)); c = np.array([r.uniform(-42, 42) * (1 - .3 * e) + 6 * math.sin(e * 5 + m), -10 - r.uniform(60, 220) * e]); R = r.uniform(2.4, 4.4) * (1 - .4 * e)
            if e > 0: g.stroke([c - [0, R * 2], c, c + [0, R * 2]], [.2, R * .62, .2], 'light', 1.7, max(0, e - .8) * 3, m, waver=0); g.stroke([c - [R * 1.5, 0], c, c + [R * 1.5, 0]], [.2, R * .5, .2], 'light', 1.7, max(0, e - .8) * 3, m, waver=0)
        g.glow(rgb('ffc85a'), 7, .4 * (1 - t))
    elif k == 'tickBurn':
        for m, (x, H, w2) in enumerate(((-9, 22, 6), (9, 26, 6), (0, 40, 9))): H *= [.6, 1, 1.05, .9, .6][i]; up = [0, 0, 3, 11, 22][i]; P, W2 = tongue([x, 4 - up], H, w2 * (1 - .3 * t), 3 * math.sin(i + m), 5 * math.cos(i * 1.6 + m)); g.stroke(P, W2, 'fire', 1.1, [0, 0, .05, .3, .7][i], m, .2, waver=1)
    elif k == 'tickPoison':
        for m, (x, h, R, at) in enumerate(((-9, 26, 8, 0), (9, 34, 6.5, .12), (1, 44, 5, .25))):
            e = clamp((t - at) / (1 - at)); c = np.array([x, 6 - h * e]); a = np.linspace(0, 6.28, 16)
            if t < at: continue
            if e < .72: g.stroke(np.stack([c[0] + np.cos(a) * R * (.6 + .5 * e), c[1] + np.sin(a) * R * (.6 + .5 * e)], -1), 2.5, 'venom', 1.15, 0, m, waver=0); g.stroke([c + [-R * .4, -R * .3], c + [-R * .1, -R * .5]], 1.4, 'venom', 2, 0, m, waver=0)
            else: [g.stroke([c + rot([R * 1.0, 0], q * 1.05), c + rot([R * 1.7, 0], q * 1.05)], [2.2, .4], 'venom', 1.2, clamp(t - .8) * 2, q, waver=0) for q in range(6)]
    elif k == 'tickBleed':
        for m, (x, h, R, at) in enumerate(((-7, 34, 5.6, 0), (7, 28, 4.6, .18), (0, 38, 3.8, .34))):
            e = clamp((t - at) / (1 - at)); y = -14 + h * e * e
            if t >= at: g.stroke([[x, y - R * (2 + 2.2 * e)], [x, y - R * .4], [x, y + R * .5]], [.3, R * .62, R * .8], 'gore', .72, max(0, e - .7) * 2, m, waver=0)
    elif k == 'tickCurse':
        q = np.linspace(0, 1, 20)
        for sd in (-1, 1): g.stroke(np.stack([sd * (10 * np.sin(q * 5 + i * .8) * (1 - q * .4)), 6 - (16 + 34 * q) * [.6, .85, 1, 1.12, 1.24][i]], -1), taper(20, 4.6 * [.8, 1, 1, .8, .5][i], .3), 'dusk', 1.25, [0, 0, .05, .35, .72][i], sd + 3, waver=1)
    elif k == 'parry':
        # (a blow turned aside: the short bright arc of a guard, struck at its middle, and three sparks off it; the blow comes from +x)
        z = [.8, 1, 1.05, 1.08, 1.1][i]; dry = [0, 0, .1, .42, .78][i]; a = np.linspace(-1.05, 1.05, 24); g.stroke(np.stack([np.cos(a) * 40 * z - 22, np.sin(a) * 46 * z], -1), 6.4 * np.sin(np.pi * np.linspace(.06, .94, 24)) ** .7 * (1 - .45 * t) + .2, 'iron', 1.35, dry, 1, waver=0)
        for m, an in enumerate((-.95, -.2, .6, 1.25)): u = rot([1, 0], an); f = 4 + 26 * ease(t * 1.3); g.stroke([[20, 0] + u * f, [20, 0] + u * (f + 5), [20, 0] + u * (f + 17 * (1 - .5 * t))], [.4, 3 * (1 - .5 * t), .3], 'gold', 1.4, max(0, t - .6), m, waver=0)
        if i < 2: g.stroke([[15, 0], [23, 0]], 6 - 2 * i, 'iron', 2, 0, 2, waver=0)
    elif k == 'dodge':
        # (the blow finds air: three thin strokes of it, bowed round where the body was)
        for m, (R, off, w2, late) in enumerate(((56, 0, 5, 0), (44, 5, 3.6, .1), (64, -4, 2.8, .16))):
            e = clamp((t - late) / (1 - late) * 1.25 + .3); a0 = -1.25 + 1.5 * max(0, e - .55); a = np.linspace(a0, -1.25 + 2.5 * min(1, e), 22); g.stroke(np.stack([np.cos(a) * R - 12 + off, np.sin(a) * R * .82], -1), w2 * np.sin(np.pi * np.linspace(.04, .96, 22)) ** .8 + .1, 'air', 1.25, [0, 0, .08, .4, .78][i], m, .2, waver=0)
    elif k == 'wardBreak':
        # (a shield giving way: its rim in seven curved pieces, flung out and turning over, thinner as they go)
        dry = [0, 0, .06, .24, .52, .82][i]; r = np.random.default_rng(91)
        for m in range(7):
            an = m * 2 * math.pi / 7 + .2; f = 50 + 30 * ease(t * 1.2); c = np.array([math.cos(an) * f * .86, math.sin(an) * f + 16 * t * t]); a = np.linspace(-.36, .36, 12); turn = an + r.uniform(-1.4, 1.4) * t
            P = np.stack([np.cos(a) * 50 - 50, np.sin(a) * 50], -1); g.stroke(rot(P, turn) + c, 6 * np.sin(np.pi * np.linspace(.1, .9, 12)) * (1 - .45 * t) + .3, 'soul', 1.2, dry, m, waver=0)
            u = np.array([math.cos(an + .4), math.sin(an + .4)]); g.stroke([u * f * .9, u * (f * .9 + 13 * (1 - t * .5))], [2.6 * (1 - t * .6), .3], 'soul', 1.7, dry, m + 9, waver=0)
        if i == 0: a = np.linspace(0, 6.28, 40); g.stroke(np.stack([np.cos(a) * 43, np.sin(a) * 50], -1), 4, 'soul', 1.7, 0, 1, waver=0)
    elif k == 'sun':
        # (a broad shaft of the sun slanting down out of the sky, its edges long single strokes, the ground alight where it stands; it goes round for
        #  as long as the beam is there: the strokes shift in it, the shape holds)
        r = np.random.default_rng(60 + i); top = -h * ay - 8; sl = lambda x, y: [x - y * .13, y]
        for x, w2, hot, m in ((-27, 9, .55, 1), (28, 9, .55, 2), (-13, 13, .8, 3), (14, 13, .8, 4), (0, 17, 1.35, 5)):
            j = r.uniform(-2.5, 2.5); g.stroke([sl((x + j) * .62, top), sl((x + j) * .82, top * .5), sl(x + j, -26), sl(x * .92 + j, 2)], [w2 * .8, w2 * .95, w2 * 1.08, w2 * .55], 'light', hot, .03 + .05 * (m < 3), m * 7 + i, waver=0)
        for m in range(4): x = r.uniform(-44, 44); a, b = sorted(r.uniform(-390, -40, 2)); g.stroke([sl(x * .8, a), sl(x * .9, (a + b) / 2), sl(x, b)], [.3, 2.4, .3], 'light', 1.2, 0, m, waver=0)
        for m in range(13): an = 2 * math.pi * (m + .5) / 13; u = np.array([math.cos(an), math.sin(an) * .42]); L = (70, 48)[m % 2] * r.uniform(.86, 1.12); g.stroke([u * 16, u * L * .6, u * L], [1.4, (6, 4)[m % 2], .3], 'light', 1.2, 0, m, waver=0)
        g.stroke([[-19, 0], [0, 1], [19, 0]], [5, 9, 5], 'light', 2., 0, 9, waver=0); g.glow(rgb('ffb52e'), 9, .5)
        f = np.clip((g.y + h * ay) / 190, 0, 1) ** 1.3; g.c *= f[..., None]; g.a *= f      # (lost in the light it comes from: no end to be seen above)
    elif k == 'light':
        # (a ray comes down on the spot and breaks into long straight beams, short ones between; motes go up as it thins)
        r = np.random.default_rng(41); z = [.45, 1, 1.06, 1.08, 1.1, 1.12, 1.14][i]; dry = [0, 0, .06, .2, .42, .66, .86][i]; back = [0, 0, .12, .3, .5, .68, .84][i]; thin = 1 - t * .62
        if i < 5: g.stroke([[0, -124], [0, -60], [0, 6]], np.array([2, 8.5, 12]) * [.8, 1, .8, .5, .28][i], 'light', 1.4, dry, 1, waver=0)
        for m in range(14):
            an = -math.pi / 2 + (m + .5) * 2 * math.pi / 14; long = (76, 40)[m % 2] * r.uniform(.86, 1.1) * z; u = np.array([math.cos(an), math.sin(an) * .84]); g.stroke([u * long * back, u * long * (back * .7 + .3), u * long], np.array([1.4, (7.4, 5)[m % 2], .3]) * thin, 'light', 1.3, dry, m, waver=0)
        if i < 4: g.stroke([[-3, 0], [3, 0]], [[7, 7], [8.5, 8.5], [6, 6], [3, 3]][i], 'light', 2.2, 0, 2, waver=0)
        for m in range(8):
            if i > 1: x, h = r.uniform(-46, 46), r.uniform(20, 70); y = 10 - h * t * 1.3; g.stroke([[x, y - 5], [x, y], [x, y + 7]], [.3, 2.6 * (1 - t * .6), .3], 'light', 1.5, max(0, t - .7), m, waver=0)
        g.glow(rgb('ffb52e'), 8, .5 * (1 - t))
    elif k == 'dark':
        # (three talons of shadow close on the spot from above and rake down through it; what is left hangs in tatters)
        r = np.random.default_rng(43); reach = [.5, 1, 1, 1, 1, 1, 1][i]; back = [0, 0, .12, .34, .55, .74, .88][i]; dry = [0, 0, .04, .16, .34, .58, .82][i]
        for m, (x, L, w2) in enumerate(((-34, .86, 10), (0, 1.08, 13), (34, .9, 10.5))):
            q = np.linspace(back, reach, 26); P = np.stack([x + 26 * L - 58 * L * q ** 1.7 + 6 * (m - 1) * q, (-84 + 150 * q) * L - 4], -1); w3 = w2 * np.sin(np.pi * np.clip(np.interp(q, [0, .55, 1], [.02, .55, .99]), .02, .98)) ** .8 * (1 - .35 * t) * np.clip((q - back) / .3 + .04, 0, 1) ** .8 * np.clip((reach - q) / .12 + .04, 0, 1)
            g.stroke(P, w3 + .3, 'dusk', .92, dry, m + 2, .2, -.7, waver=1)
        for m in range(9):
            if i > 0: x, y0 = r.uniform(-52, 52), r.uniform(-60, 50); e = ease(t); u = r.uniform(-9, 9); y = y0 - 26 * e; g.stroke([[x, y], [x + u, y - 10], [x + u * .4, y - 24]], [.5, 5.4 * (1 - t * .7), .3], 'dusk', .62, clamp(t * 1.2 - .25), m, waver=2)
        g.glow(rgb('6a1fd0'), 7, .5 * (1 - t))
    elif k == 'earth':
        # (slabs of the ground driven up round the spot, leaning out, then sinking; clods thrown and dust rolling low)
        r = np.random.default_rng(45); z = [.35, 1.06, 1, 1, .92, .7, .42, .14][i]
        g.dust(clamp(.08 + t * .92), ease(.25 + t), i, r, 82, 18, .82, .7)
        for m, (x, lean, L, wd, y) in enumerate(((-20, -.2, 66, 30, -4), (22, .24, 72, 32, -4), (-52, -.52, 52, 27, 2), (54, .5, 50, 27, 2), (-30, -.34, 38, 25, 10), (30, .36, 36, 25, 10), (0, .04, 44, 28, 12))): g.shard((x, y), lean, L * z, wd, .02, m, 1, .62, 'stone')
        for m in range(8):
            if 0 < i < 7: an = -math.pi * (.12 + .76 * (m + .5) / 8); f = 34 + 66 * ease(t * 1.3); g.stone((math.cos(an) * f, math.sin(an) * f * .95 + 92 * t * t - 10), r.uniform(4, 8.5) * (1 - t * .4), 50 + m, i * .7 + m, clamp((1 - t) * 4))
    elif k == 'wind':
        # (thin crescents of air whipping round the body, one over another, and flying off along their own curve)
        r = np.random.default_rng(47); dry = [0, 0, .04, .16, .34, .58, .82][i]
        for m, (R, h, a0, sp, w2) in enumerate(((62, -34, 2.7, 1.5, 7.5), (74, -4, -.5, 1.6, 8.5), (52, -62, .4, 1.4, 6), (66, 18, 1.9, 1.5, 6), (84, -22, 4.2, 1.3, 4.4))):
            a1 = a0 + t * 3.1 * sp; q = np.linspace(0, 1, 34); an = a1 + q * (1.9 - .5 * t) * ([.55, 1, 1, 1, 1, .9, .8][i]); Rz = R * (.72 + .4 * ease(t * 1.4)); g.stroke(np.stack([np.cos(an) * Rz, h + np.sin(an) * Rz * .34], -1), w2 * (1 - .45 * t) * np.sin(np.pi * np.clip(q ** 1.5, .02, .98)) + .3, 'air', 1.12, dry, m, .15, .6, waver=0)
        for m in range(9): an = r.uniform(0, 6.28) + t * 5; R = r.uniform(40, 84) * (.7 + .45 * t); h = r.uniform(-60, 22); d = np.array([-math.sin(an), math.cos(an) * .34]); b = np.array([math.cos(an) * R, h + math.sin(an) * R * .34]); g.stroke([b - d * 9, b + d * 5], [.2, 2.3 * (1 - t * .6)], 'air', 1.3, max(0, t - .6), m, waver=0)
    elif k == 'forest':
        # (thorned stems burst out of the ground and hook inward over the spot, leaves shaken off them)
        r = np.random.default_rng(49); up = [.3, .82, 1.05, 1, 1, 1, .95, .9][i]; dry = [0, 0, 0, 0, .08, .3, .58, .84][i]
        g.dust(clamp(.1 + t * .9), ease(.2 + t), i, np.random.default_rng(3), 58, 10, .55, .4)
        for m, (x, sd, H, out, w2) in enumerate(((-40, 1, 96, 22, 6.2), (44, -1, 88, 24, 5.8), (-18, -1, 62, 30, 4.8), (20, 1, 108, 28, 6.4), (2, -1, 78, 34, 5))):
            q = np.linspace(0, up if up < 1 else 1, 28); P = np.stack([x - sd * out * np.sin(q * 3.4) + sd * 46 * q ** 2.6 - sd * 26 * np.clip(q - .8, 0, 1) * 5 * q, 6 - H * min(up, 1.05) * np.sin(q * 2.15)], -1); w3 = w2 * (1 - q * .9) + .4
            for n in range(3, 25, 5): d = P[n + 1] - P[n - 1]; d = d / (np.hypot(*d) + 1e-6); nn = np.array([-d[1], d[0]]) * (1 if (n // 5) % 2 else -1); g.stroke([P[n] - d * 3, P[n] + nn * (w3[n] + 9) + d * 5], [4, .2], 'thorn', .95, dry, n, waver=0)
            g.stroke(P, w3, 'thorn', .66, dry, m, .3, waver=2)
        for m in range(9):
            if i > 0: an = r.uniform(-2.9, -.25); f = r.uniform(28, 88) * ease(.25 + t); c = np.array([math.cos(an) * f, -26 + math.sin(an) * f * .9 + 44 * t * t]); u = rot([1, 0], r.uniform(0, 6) + t * 3); g.stroke([c - u * 8, c, c + u * 8], [.3, 4.4 * (1 - t * .4), .3], 'leaf', 1.15, max(0, t - .72) * 2, m, waver=0)
    elif k == 'poison':
        # (a thick gobbet bursts: a crown of it stretched out into drops, the drops fall and run down, bubbles rise off it)
        r = np.random.default_rng(51); dry = [0, 0, 0, .06, .16, .32, .56, .84][i]
        for m in range(11):
            an = m * 2 * math.pi / 11 + r.uniform(-.16, .16); f = r.uniform(34, 66) * ease(.28 + t * 1.5); fall = 96 * t * t; u = np.array([math.cos(an), math.sin(an) * .82]); tip = u * f + [0, fall]; root = tip - (u * f * .6 * (1 - t) + [0, 26 * t * r.uniform(.6, 1.4)]); ball = r.uniform(5.4, 10) * (1 - t * .5)
            g.stroke([root, root + (tip - root) * .6, tip, tip + (tip - root) / (np.hypot(*(tip - root)) + 1e-6) * ball * .5], [.8, ball * .42, ball, ball * .55], 'venom', 1.02, dry, m, waver=1)
        if i < 5:
            ang = np.arctan2(g.y, g.x); lump = 1 + .16 * np.sin(ang * 5 + i) + .1 * np.sin(ang * 8 - i * 2); R = [22, 34, 34, 27, 16][i]; st = noise(83, scale=(18, 8))[(g.y * 2 + 500).astype(int) % 1024, (g.x * 2 + 500).astype(int) % 1024] - .5; g.field(R * lump - np.hypot(g.x, g.y * 1.12 + 2), st, 'venom', [18, 24, 26, 26, 22][i], dry)
        for m in range(8):
            if i > 0: x, h = r.uniform(-44, 44), r.uniform(26, 74); at = r.uniform(0, .35); e = clamp((t - at) / (1 - at)); R = r.uniform(3.4, 7) * (.5 + e * .7); a = np.linspace(0, 6.28, 18); c = np.array([x, 6 - h * e]); e > 0 and g.stroke(np.stack([c[0] + np.cos(a) * R, c[1] + np.sin(a) * R], -1), 1.7, 'venom', 1.5, clamp(e * 2 - 1.15), m, waver=0)
        g.glow(rgb('7da812'), 6, .4 * (1 - t))
    elif k == 'blood':
        # (thrown out low and flat from the wound in long drops that thin, bend with their weight and are gone)
        r = np.random.default_rng(53); dry = [0, 0, .06, .24, .5, .8][i]
        for m in range(15):
            an = -math.pi * (-.12 + 1.24 * (m + .5) / 15) + r.uniform(-.1, .1); f = r.uniform(38, 84) * ease(.3 + t * 1.3); L = r.uniform(18, 40) * (1 - .35 * t); u = np.array([math.cos(an), math.sin(an) * .74]); drop = np.array([0, 60 * t * t]); b = u * f + drop; d = u * L; g.stroke([b - d, b - d * .3, b, b + u * 3], [.3, 3.2 * (1 - t * .5), r.uniform(4.6, 7) * (1 - t * .5), .6], 'gore', 1.08, dry, m, waver=.6)
        if i < 3:
            for m, (a0, L) in enumerate(((-2.7, 40), (-.5, 44), (-1.6, 30))): u = np.array([math.cos(a0), math.sin(a0) * .7]) * L * [.7, 1, 1.1][i]; g.stroke([[0, 3], u * .5 + [0, -4], u], np.array([10, 7, .4]) * [1, .8, .4][i], 'gore', .95, dry, m, waver=1.5)
    elif k == 'ray':
        # (a spear of light: long and straight, four short points round its head)
        w2 = [1, 1.12, .92][i]; g.stroke([[-124, 0], [-60, 0], [0, 0], [30, 0]], np.array([.3, 4, 8.6, .3]) * w2, 'light', 1.35, 0, i, .3, waver=.6)
        for sd in (-1, 1): g.stroke([[4, 0], [-2 - 5 * i, 21 * sd * w2]], [5, .3], 'light', 1.4, 0, i, waver=0); g.stroke([[-20 - 6 * i, 6 * sd], [-88 - 8 * i, 10 * sd]], [2.4, .2], 'light', 1.1, 0, i, waver=0)
        g.glow(rgb('ffb52e'), 7, .5)
    elif k == 'shade':
        # (a hooked claw of shadow, tatters streaming off it)
        r = np.random.default_rng(60 + i)
        for m, o in enumerate((-15, -5, 5, 15)): L = r.uniform(58, 100); q = np.linspace(0, 1, 14); g.stroke(np.stack([-6 - L * q, o * (1 + .3 * q) + 5 * np.sin(q * 6 + i * 2.1 + m)], -1), 7.6 * (1 - q) ** .8 + .3, 'dusk', .62, 0, m, .5, waver=1)
        for sd in (-1, 1): g.stroke([[-34, 3 * sd], [-14, 13 * sd], [8, 15 * sd], [30, 5 * sd]], [3, 7.6, 6, .3], 'dusk', .8, 0, 3, .3, waver=1)   # (two hooks reaching forward)
        g.stroke([[-46, 0], [-20, 1], [2, 0], [20, 0]], [.5, 8, 10.5, .4], 'dusk', 1.25, 0, 5, waver=1); g.glow(rgb('7a2be0'), 7, .5)
    elif k == 'leaf':
        turn = (-.22, .06, .3)[i]; q = np.linspace(0, 1, 24)
        for x, y, L, w2, a in ((0, 0, 56, 13, turn), (-46, -12 + 6 * i, 26, 6.4, turn + .7), (-58, 13 - 5 * i, 20, 5.2, turn - .8)):
            f = lambda P: rot(np.asarray(P, float), a) + [x, y]; g.stroke(f(np.stack([(q - .5) * L, np.sin(q * math.pi) * -2], -1)), w2 * np.sin(np.pi * np.clip(q ** 1.25, .02, .985)) + .3, 'leaf', .86, 0, i, waver=0); g.stroke(f([[-L * .55, 0], [L * .4, -1]]), [1.6, .3], 'leaf', 1.8, 0, 2, waver=0)
        for sd in (-1, 1): g.stroke([[-24, 9 * sd], [-76, 12 * sd]], [1.8, .2], 'air', 1., 0, i, waver=0)
    elif k == 'spit':
        g.stroke([[-72, 3 * (i - 1)], [-34, -2], [0, 0], [10, 0]], [.5, 5 + i, 14, 10], 'venom', 1.05, 0, i, waver=1.5)
        for m, (x, y, R) in enumerate(((-50, 13, 4.6), (-66, -11, 3.6), (-36, -15, 3))): c = np.array([x - 6 * i, y + 2 * i]); g.stroke([c - [7, 0], c], [.4, R], 'venom', 1.1, 0, m, waver=0)
        g.stroke([[1, -5], [7, -4]], [2.6, 1.6], 'venom', 2, 0, 1, waver=0)
    elif k == 'gust':
        q = np.linspace(0, 1, 30)
        for m, (R, x, w2) in enumerate(((38, 0, 8.4), (30, -20, 5), (22, -38, 3.2))): a = (q - .5) * 2.3; g.stroke(np.stack([np.cos(a) * R - R + 14 + x, np.sin(a) * R], -1), w2 * np.sin(np.pi * np.clip(q, .03, .97)) + .3, 'air', 1.14, 0, m + i, 0, .5, waver=0)
        for y in (-24, -8, 9, 25): L = 34 + 10 * ((i + int(abs(y))) % 3); g.stroke([[-8 - abs(y) * .4, y], [-8 - L - abs(y) * .4, y * .9]], [2.2, .2], 'air', 1.05, 0, i, waver=0)
    elif k == 'bones':
        # (a skeleton comes apart where it stood: the bones hop out, land and lie, the skull rolls; low dust under them)
        r = np.random.default_rng(57); gone = [1, 1, 1, 1, 1, 1, .8, .5, .2][i]; g.dust(clamp(.1 + t * .9), ease(.2 + t), i, np.random.default_rng(14), 78, 16, .72, .55)
        def bone(c, L, a, w2):
            u = rot([1, 0], a) * L * .5; nn = rot([1, 0], a + math.pi / 2) * w2 * .75; c = np.asarray(c, float)
            for e in (-1, 1):
                for sd in (-1, 1): g.stroke([c + u * e * .9, c + u * e + nn * sd], [w2, w2 * 1.02], 'bone', .95, 1 - gone, 1, waver=0)
            g.stroke([c - u, c, c + u], [w2 * 1.05, w2 * .72, w2 * 1.05], 'bone', 1.05, 1 - gone, 3, waver=0)
        def hop(x0, h0, x1, top, late): e = clamp((t * 1.75 - late) / .8); return (x0 + (x1 - x0) * e, -h0 * (1 - e) ** 1.4 - top * 4 * e * (1 - e) + 2 + (abs(x1) * -.06)), e
        for m, (x0, h0, x1, top, L, w2, a0, a1) in enumerate(((-8, 30, -62, 34, 34, 4.4, 1.4, .25), (9, 28, 60, 38, 34, 4.4, 1.6, -.3), (-16, 62, -34, 46, 28, 4, .9, -.45), (17, 64, 36, 42, 28, 4, 2.2, .5), (0, 44, -12, 26, 24, 3.8, 0, .1), (4, 54, 18, 52, 22, 3.6, .4, 2.9), (-4, 70, -82, 60, 18, 3.4, 1, 4.1), (6, 74, 84, 56, 18, 3.4, 2, -2.2))):
            c, e = hop(x0, h0, x1, top, .04 * m); bone(c, L, a0 + (a1 - a0) * e + (1 - e) * e * 9 * (1 if m % 2 else -1), w2)
        for m in range(3):
            c, e = hop(0, 56 - 9 * m, -20 + 21 * m, 20, .08 * m); a = np.linspace(.2, 2.5, 14); P = np.stack([np.cos(a) * 17 + c[0], np.sin(a) * (9 - 4 * e) + c[1] - 7], -1); g.stroke(P, 3 * np.sin(np.pi * np.linspace(.12, .9, 14)) + .5, 'bone', 1., 1 - gone, m, waver=0)
        c, e = hop(0, 86, 30, 20, .05); turn = e * 2.6 * (1 if e < 1 else 1) + .0; f = lambda P: rot(np.asarray(P, float), turn) + c + [0, -9]
        g.stroke([f([-4, -3]), f([5, -3])], [14.5, 13], 'bone', 1.05, 1 - gone, 1, waver=0); g.stroke([f([5, 6]), f([9, 10])], [7.5, 6], 'bone', .95, 1 - gone, 2, waver=0)
        if gone > .4:
            for q, w2 in (([3, 0], 4), ([11.5, -.5], 3.2), ([8.6, 6.4], 1.8)): q = f(q); d2 = np.hypot(g.x - q[0], g.y - q[1]); al = np.clip((w2 - d2) * 1.4, 0, 1) * gone; g.c = g.c * (1 - al[..., None]) + rgb('2c2119') * al[..., None]
    elif k == 'wave':
        # (a shock rolling out low over the ground: a thick crest with a thinner one behind, the ground jumping at its edge)
        q = ease(.16 + t * .84); R = 26 + 102 * q; dry = [0, 0, .04, .14, .32, .56, .8][i]; a = np.linspace(0, 2 * math.pi, 72); r = np.random.default_rng(61); w2 = 1 + .022 * np.sin(a * 7) + .016 * np.sin(a * 13 + 1)
        for f, wd, l in ((1, 8.5, 1.15), (.72, 4.2, .9)): g.stroke(np.stack([np.cos(a) * R * f * w2, np.sin(a) * R * f * w2 * .42], -1), wd * (1 - .5 * t) * (1 + .35 * np.sin(a)), 'pale', l, min(.96, dry + (1 - f) * .5), 3, 0, .5, waver=2)
        for m in range(30):
            an = m * 2 * math.pi / 30 + r.uniform(-.1, .1); b = np.array([math.cos(an) * R * 1.02, math.sin(an) * R * .43]); h = r.uniform(12, 34) * (1 - t * .55); lean = math.cos(an) * h * .5; g.stroke([b, b + [lean * .6, -h * .6], b + [lean, -h]], [6.5 * (1 - t * .5), 3.6, .2], 'pale', .95, max(0, dry - .05), m, waver=0)
    elif k == 'whirl':
        # (a blade carried right round the body: one long crescent, thickest at its leading end, a second behind it)
        dry = [0, 0, .06, .22, .5, .78][i]; a1 = -2.6 + [1.6, 4.0, 5.9, 7.0, 7.6, 8.0][i]
        for f, wd, back, l in ((1, 11, [1.5, 3.6, 4.6, 4.2, 3.4, 2.6][i], 1.2), (.78, 5, [1.0, 2.6, 3.8, 3.4, 2.6, 1.8][i], .95)):
            q = np.linspace(0, 1, 60); an = a1 - back * (1 - q); g.stroke(np.stack([np.cos(an) * 114 * f, np.sin(an) * 54 * f], -1), wd * q ** 1.4 * np.clip((1 - q) / .05 + .06, 0, 1) * (1 - .35 * t) + .3, 'pale', l, min(.96, dry + (1 - f) * .3), 2, .25, -.7, waver=.8)
    elif k == 'streak':
        back = [0, 0, .16, .42, .7][i]; dry = [0, .04, .16, .38, .7][i]; reach = [.7, 1, 1, 1, 1][i]
        for y, wd, x0, x1 in ((0, 9, 0, 1), (-11, 3.4, .16, .8), (12, 3.8, .08, .7), (-20, 1.8, .34, .62), (20, 1.6, .3, .9)):
            a0, a2 = -154 + 308 * max(x0, back), -154 + 308 * min(x1, reach)
            if a2 - a0 > 6: q = np.linspace(0, 1, 24); g.stroke(np.stack([a0 + (a2 - a0) * q, y * (1 - .5 * q)], -1), wd * np.sin(np.pi * np.clip(q ** 1.9, .01, .985)) + .25, 'pale', 1.2, dry, 3, .4, waver=.6)
    elif k == 'smoke':
        # (someone gone: rolls of smoke thrown up and curling away, a hollow left in the middle)
        r = np.random.default_rng(63); q = ease(.3 + t); gone = clamp((t - .35) / .65)
        N = lambda sc, kk, dx, dy: noise(kk, scale=(sc, sc))[((g.y * 2 + 500 + dy).astype(int)) % 1024, ((g.x * 2 + 500 + dx).astype(int)) % 1024] - .5
        for j in range(17):
            an = j * 2 * math.pi / 17 + r.uniform(-.2, .2); f = r.uniform(18, 56) * (.35 + .75 * q); R0 = r.uniform(17, 27) * (.55 + .6 * q); x, y = math.cos(an) * f, math.sin(an) * f * .95 - 12 - 30 * t * r.uniform(.4, 1.2)
            d = np.hypot(g.x - x, (g.y - y) * 1.06); v = R0 - d + N(22, 70 + j % 5, j * 90, i * 6) * R0 * .7 + N(9, 76, j * 60, i * 7) * 3 - gone * (R0 * .75 + 4 * (j % 3)); al = np.clip(v / 7, 0, 1); al = al * al * (3 - 2 * al) * .9 * (1 - .7 * gone)
            lit = np.clip(.52 - (g.y - y) / R0 * .42 - (g.x - x) / R0 * .14 + N(26, 74, j * 40, i * 6) * .22, .2, .98); c = g.ramp('pale', lit); g.c = g.c * (1 - al[..., None]) + c * al[..., None]; g.a = g.a * (1 - al) + al
    elif k == 'beam':
        # (a rope of power: two strands wound on each other round a bright heart; it joins to itself, end to end)
        x = np.linspace(-6, 262, 90); ph = i * math.pi / 2
        for sd in (0, 1): g.stroke(np.stack([x, 11 * np.sin(x * 4 * math.pi / 256 + ph + sd * math.pi)], -1), 3.4 + 1.6 * np.cos(x * 4 * math.pi / 256 + ph + sd * math.pi), 'pale', .8, 0, sd + 2, waver=0)
        g.stroke(np.stack([x, 1.6 * np.sin(x * 6 * math.pi / 256 - ph)], -1), 5.2 + 1.2 * np.sin(x * 8 * math.pi / 256 + ph), 'pale', 1.7, 0, 1, waver=0); g.glow(rgb('ffffff'), 5, .3)
    elif k == 'rope':
        x = np.linspace(-6, 262, 60); g.stroke(np.stack([x, x * 0], -1), 5, 'rope', .9, 0, 1, waver=0)
        for m in range(-1, 33): g.stroke([[m * 8 - 3, 5], [m * 8 + 5, -5]], [1.2, .8], 'rope', .25, 0, m % 5, waver=0)
    elif k == 'hook':
        a = np.linspace(-1.75, 1.5, 24); g.stroke([[-20, 0], [2, 0]], [5, 4], 'iron', .85, 0, 2, waver=0)
        for sd in (-1, 1): g.stroke(np.stack([4 + 20 * np.sin(np.linspace(0, 2.7, 20)), sd * (1 + 19 * (1 - np.cos(np.linspace(0, 2.0, 20))) * .72)], -1), np.concatenate([np.linspace(4.4, 3.8, 14), np.linspace(3.6, .3, 6)]), 'iron', 1.0, 0, 1, waver=0)
        for m in range(8): an = m * math.pi / 4; g.stroke([[-22 + 6 * math.cos(an), 6 * math.sin(an)], [-22 + 6 * math.cos(an + .8), 6 * math.sin(an + .8)]], 2.4, 'iron', .9, 0, 1, waver=0)
    elif k == 'guard':
        # (a shield stood up before the body: a broad kite, its rim and its boss catching the light)
        z = [.62, 1.08, 1, 1, 1, 1.02, 1.05][i]; dry = [0, 0, 0, .06, .24, .52, .8][i]; thin = [.5, .8, .74, .62, .46, .3, .16][i]; h = lambda P: np.asarray(P, float) * z
        rim = np.array([[-46, -50], [-24, -57], [0, -60], [24, -57], [46, -50], [47, -12], [36, 22], [18, 42], [0, 54], [-18, 42], [-36, 22], [-47, -12], [-46, -50]]); Q = np.stack([np.interp(np.linspace(0, 12, 80), range(13), rim[:, m]) for m in (0, 1)], -1)
        inside = cv2.fillPoly(np.zeros(g.x.shape, np.uint8), [np.round((h(Q) + [g.w * ax, g.h * ay]) * 2).astype(np.int32)], 1).astype(np.float32); lit = np.clip(.5 - g.x / 150 - g.y / 230 + (noise(65, scale=(5, 50))[(g.y * 2 + 500).astype(int) % 1024, (g.x * 2 + 500).astype(int) % 1024] - .5) * .5, .05, .9)
        al = inside * thin; g.c = g.c * (1 - al[..., None]) + g.ramp('pale', lit) * al[..., None]; g.a = g.a * (1 - al) + al
        g.stroke(h(Q), 5.4, 'pale', 1.15, dry, 1, waver=0); g.stroke([h([0, -54]), h([0, 46])], [3.4, 2.2], 'pale', 1.1, dry, 2, waver=0); g.stroke([h([-42, -16]), h([42, -16])], [3, 3], 'pale', 1.1, dry, 3, waver=0); g.stroke([h([-3, -16]), h([3, -16])], [9, 9], 'pale', 1.7, dry, 4, waver=0)
        if i in (1, 2): b = -1.9 if i == 1 else 1; [g.stroke([h([-40 + 34 * (i - 1) + o, -46]), h([-12 + 34 * (i - 1) + o, 30])], [1, 5], 'pale', 2.2, .1, 5, waver=0) for o in (0, 12)]
    elif k == 'rise':
        # (strength going up through someone: long strokes climbing either side of the body, a ring left at the feet)
        r = np.random.default_rng(67); dry = [0, 0, 0, .04, .16, .36, .6, .85][i]; a = np.linspace(0, 2 * math.pi, 44); z = .55 + .5 * ease(t * 1.8)
        g.stroke(np.stack([np.cos(a) * 52 * z, np.sin(a) * 19 * z], -1), 4.6 * (1 - .4 * t), 'pale', 1.1, clamp(t * 1.1 - .15), 1, waver=1)
        for m in range(13):
            sd = -1 if m % 2 else 1; x = sd * r.uniform(26, 58); at = r.uniform(0, .34); e = clamp((t - at) / (1 - at)); H = r.uniform(74, 158); L = r.uniform(26, 56) * math.sin(math.pi * clamp(e * .9 + .08)); y = 4 - H * e ** .8
            if e > 0: g.stroke([[x * (1 - .14 * e), y + L * .5], [x * (1 - .18 * e), y], [x * (1 - .22 * e), y - L * .5]], [.4, 4.4 * (1 - .4 * e), .2], 'pale', 1.25, max(0, e - .66) * 2.2, m, waver=0)
        for sd in (-1, 1): q = np.linspace(0, 1, 22); y0 = -118 * ease(t * 1.2); i < 6 and g.stroke(np.stack([sd * (34 - 35 * q), y0 - 26 + 26 * (1 - q)], -1), 5 * np.clip(q / .35, 0, 1) + .3, 'pale', 1.35, dry, 2, waver=0)
    elif k == 'mark':
        # (a sign struck in the air: a broken ring, four points driven in, an eye-shaped heart; it lands hard, burns and flakes off)
        z = [1.1, .94, 1, 1, 1, 1.02, 1.05][i]; dry = [.12, 0, 0, .03, .18, .46, .78][i]; turn = -.5 * (1 - ease(t * 3))
        for m in range(4): a = np.linspace(.2, 1.37, 16) + m * math.pi / 2 + turn; g.stroke(np.stack([np.cos(a) * 42, np.sin(a) * 42], -1) * z, 5 * np.sin(np.pi * np.linspace(.1, .9, 16)) + .6, 'pale', 1.1, dry, m, waver=0); u = rot([1, 0], m * math.pi / 2 + turn); g.stroke([u * 56 * z, u * 38 * z, u * 17 * z], [.4, 5.2, .3], 'pale', 1.3, dry, m + 4, waver=0)
        q = np.linspace(0, 1, 20)
        for sd in (-1, 1): g.stroke(np.stack([(-17 + 34 * q), sd * 9 * np.sin(np.pi * q)], -1) * z, 2.6, 'pale', 1.2, dry, 3, waver=0)
        g.stroke([[-1, 0], [1, 0]], [5.4, 5.4], 'pale', 2, dry, 1, waver=0); g.glow(rgb('ffffff'), 5, .3 * (1 - t))
    elif k == 'song':
        # (a stave of five lines curling out on the air, and notes carried on it)
        dry = [0, 0, 0, .06, .22, .5, .8][i]; grow = [.4, .8, 1, 1, 1, 1, 1][i]
        for sd in (-1, 1):
            q = np.linspace(.12, grow, 40); base = np.stack([sd * (14 + 92 * q), 6 - 26 * np.sin(q * 4.2 + t * 2.4)], -1)
            for m in range(4): g.stroke(base + [0, (m - 1.5) * 8 * 1], 1.8 * np.sin(np.pi * np.clip(np.linspace(.06, .98, 40), .05, .97)) + .25, 'pale', 1.0, dry, m, waver=0)
            for m, f in enumerate((.36, .64, .9)):
                if f < grow: c = np.array([sd * (14 + 92 * f), 6 - 26 * math.sin(f * 4.2 + t * 2.4) + (4, -8, 0)[m] - 16 * t]); g.stroke([c - [4, -1.5], c + [4, -1.5]], [5, 5], 'pale', 1.35, dry, m, waver=0); g.stroke([c + [7, -2], c + [8, -30]], [2.1, 2.1], 'pale', 1.3, dry, m, waver=0); g.stroke([c + [8, -30], c + [16, -24], c + [18, -14]], [3.4, 2.6, .3], 'pale', 1.3, dry, m, waver=0)
    elif k == 'bind':
        # (straps thrown round someone and pulled tight, each a little turned from the next, their ends flying)
        tight = [1.16, 1.06, .96, 1, 1, 1, 1.05][i]; dry = [0, 0, 0, .02, .14, .42, .76][i]
        for m, (y, tilt) in enumerate(((-44, .16), (-22, -.2), (2, .12), (24, -.1))):
            for half in (0, 1):      # (the back of each strap first, thinner, then its front)
                a = np.linspace(math.pi, 2 * math.pi, 26) if not half else np.linspace(0, math.pi, 26); P = np.stack([np.cos(a) * (36 - abs(y + 10) * .1) * tight, np.sin(a) * 9 * tight + y], -1); P[:, 1] += P[:, 0] * tilt; g.stroke(P, 4 if not half else 8.6, 'pale', .5 if not half else 1.0, dry, m + half, waver=1)
        for m, (x, y, u, v) in enumerate(((36, -48, 26, -22), (-36, -16, -28, 10), (36, 8, 24, 18), (-34, 28, -22, 22))): z = (1.25 - .5 * t); g.stroke([[x * tight, y], [x * tight + u * .5 * z, y + v * .2 * z], [x * tight + u * z, y + v * z]], [5, 3.6, .4], 'pale', 1, dry, m, waver=1)
    elif k == 'shell':
        r = np.random.default_rng(70 + i)
        for m in range(5): y = (m - 2) * 5.5; L = r.uniform(26, 54); g.stroke([[-10, y], [-14 - L * .5, y * 1.2], [-14 - L, y * 1.35]], [6, 4, .4], 'ember', .5 + .5 * (m == 2), .05, m, waver=1)
        g.stroke([[-3, 0], [5, 0]], [15, 13.5], 'iron', .55, 0, 1, waver=0); g.stroke([[-4, -7], [5, -7]], [3.4, 2], 'iron', 1.5, 0, 2, waver=0)
    elif k == 'blast':
        # (a shell or a ball of fire bursting on the ground: a dome of fire torn into tongues, black smoke folding out of it, clods thrown)
        r = np.random.default_rng(71); q = ease(.22 + t * 1.2); gone = clamp((t - .3) / .7); N = lambda sc, kk, dx, dy: noise(kk, scale=(sc, sc))[((g.y * 2 + 700 + dy).astype(int)) % 1024, ((g.x * 2 + 500 + dx).astype(int)) % 1024] - .5
        for j in range(15):
            an = -math.pi * (.02 + .96 * (j + .5) / 15); f = r.uniform(34, 78) * q; R0 = r.uniform(18, 30) * (.5 + .6 * q); x, y = math.cos(an) * f * 1.1, math.sin(an) * f - 14 - 22 * t; d = np.hypot(g.x - x, g.y - y); v = R0 - d + N(14, 70 + j % 5, j * 90, i * 6) * R0 * .8 - gone * (R0 * .8 + 3 * (j % 3)); al = np.clip(v / 4, 0, 1); al = al * al * (3 - 2 * al) * (.85 - .5 * gone)
            c = g.ramp('stone', np.clip(.24 - (g.y - y) / R0 * .22 + N(9, 74, j * 40, i * 6) * .3, .02, .6)); c = c * (1 - .5 * (1 - t)) + RAMPS['ember'][1] * .28 * (1 - t); g.c = g.c * (1 - al[..., None]) + c * al[..., None]; g.a = g.a * (1 - al) + al
        if i < 6:
            for m in range(17): an = -math.pi * (-.03 + 1.06 * (m + .5) / 17) + r.uniform(-.06, .06); L = r.uniform(52, 112) * q; u = np.array([math.cos(an) * 1.05, math.sin(an)]); b = max(0, t * 1.1 - .2); g.stroke([u * L * b, u * L * (b * .6 + .4) + [0, -6], u * L + [0, -10 * t]], [9 * (1 - t), r.uniform(13, 21) * (1 - t * .9), .4], 'fire', 1.05 - .35 * t, max(0, t - .2) * 1.1, m, waver=2)
        if i < 4: g.stroke([[-8, -10], [8, -10]], np.array([22, 22]) * [.9, 1, .6, .2][i], 'fire', 2.4, [0, 0, .1, .4][i], 1, waver=12)
        for m in range(9):
            if 0 < i < 7: an = -math.pi * (.1 + .8 * (m + .5) / 9); f = 40 + 80 * ease(t * 1.2); g.stone((math.cos(an) * f, math.sin(an) * f + 100 * t * t - 6), r.uniform(3.5, 7) * (1 - t * .5), 60 + m, i * .7 + m, clamp((1 - t) * 4))
        if i < 5: g.glow(rgb('ff6a1a'), 8, .4 * (1 - t))
    elif k.startswith('aura'):
        # (loops: `u` goes once round in the eight frames, and each piece is somewhere along its own rise, so the last frame runs into the first.
        # All of it close in at the body's sides, where it shows from behind the body, and none of it round or soft)
        u = i / n; r = np.random.default_rng(90)
        def rising(m, H, near, far, seed=90):
            """Piece `j` of `m`: which side and how far out, how far up its rise it is (0 to 1), and how large it is there."""
            q = np.random.default_rng(seed)
            for j in range(m): sd = -1 if j % 2 else 1; x, h, off = q.uniform(near, far), H * q.uniform(.75, 1.1), (j / m + q.uniform(-.04, .04)) % 1; e = (u + off) % 1; yield j, sd, x, -h * e, e, math.sin(math.pi * min(1, e * 1.02 + .02)) ** .7
        if k in ('auraFrenzy', 'auraRally'):
            low = k == 'auraRally'
            for j, sd, x, y, e, z in rising(6 if low else 8, 46 if low else 100, 24, 50):
                L = (24 if low else 27) * (.5 + .6 * z); lean = sd * (-.12 + .3 * math.sin(j * 1.7 + u * 2 * math.pi)); P = [np.array([sd * x, y + 6])]
                for m in range(1, 6): P.append(P[0] + np.array([math.sin(lean + .5 * math.sin(m * 1.5 + j + u * 2 * math.pi)) * L * m / 5 * .55, -L * m / 5]))
                g.stroke(P, np.array([1.5, 6.4, 7, 5, 2.8, .3]) * (.35 + .65 * z), 'fire' if low else 'rage', .95 if low else .66, max(0, e - .7) * 2.2, j, waver=2.5)
                if j % 3 == 0: c = np.array([sd * (x - 5), y - L - 4]); g.stroke([c, c - [0, 7 * z]], [2.6 * z, .3], 'fire' if low else 'rage', 1.3 if low else .8, 0, j, waver=0)
        elif k == 'auraRegen':
            for j, sd, x, y, e, z in rising(9, 94, 24, 46, 91):
                a = -1.2 * sd + .9 * math.sin(2 * math.pi * u + j * 2) ; c = np.array([sd * x + 4 * math.sin(2 * math.pi * u + j), y]); d = np.array([math.cos(a), math.sin(a) * .9 - .25]); L = 11.5 * z
                g.stroke([c - d * L, c - d * L * .2, c + d * L], [.4, 6.2 * z, .3], 'leaf', .74, max(0, e - .78) * 2.6, j, waver=0); g.stroke([c - d * L * 1.5, c + d * L * .5], [1.1, .3], 'leaf', 1.7, max(0, e - .78) * 2.6, 2, waver=0)
        elif k == 'auraSlow':
            for j, (x, L, lean) in enumerate(((-44, 26, -.3), (-31, 40, -.12), (30, 36, .12), (43, 24, .32), (-52, 15, -.5), (52, 16, .5))): z = .78 + .22 * math.sin(2 * math.pi * u + j * 1.3); g.shard((x, 5 - abs(x) * .08), lean, L * z, 11 + L * .12, .05, j, .95, .3, 'frost')
        elif k == 'auraBanner':
            for j, sd, x, y, e, z in rising(9, 78, 24, 46, 93): L = 30 * z; g.stroke([[sd * x, y + 6], [sd * x, y - L * .45], [sd * x, y - L]], [.4, 4.2 * z, .2], 'light', 1.05, max(0, e - .74) * 2.6, j, waver=0)
        elif k == 'auraHaste':
            for m, (R, h, w2) in enumerate(((52, -12, 5.6), (46, -40, 4.4))):
                for c in range(2): q = np.linspace(0, 1, 30); an = (2 * math.pi * u / 2 + c * math.pi + m * 1.1) + q * 1.9; g.stroke(np.stack([np.cos(an) * R, h + np.sin(an) * R * .34], -1), w2 * np.sin(np.pi * np.clip(q ** 1.7, .02, .985)) + .3, 'swift', 1.05, 0, m, waver=0)
        elif k == 'auraTrail':
            for j in range(4): e = (u + j * .27) % 1; x = 26 - 52 * e; L = 18 * math.sin(math.pi * e) ** .6; g.stroke([[x - L, (j - 1.5) * 9], [x, (j - 1.5) * 9], [x + L * .4, (j - 1.5) * 9]], [.2, 2.8 * math.sin(math.pi * e) + .2, .3], 'swift', 1.1, 0, j, waver=0)
        elif k == 'auraShield':
            for sd in (-1, 1): a = np.linspace(-1.15, 1.15, 34); g.stroke(np.stack([sd * (8 + np.cos(a) * 38), np.sin(a) * 58], -1), 4.6 * np.sin(np.pi * np.linspace(.04, .96, 34)) + .5, 'swift', .8, 0, 2, .2, waver=1)
            for sd in (-1, 1): at = -1.05 + 2.1 * ((u + (.5 if sd > 0 else 0)) % 1); a = np.linspace(at - .22, at + .22, 10); g.stroke(np.stack([sd * (8 + np.cos(a) * 38), np.sin(a) * 58], -1), 5.4 * np.sin(np.pi * np.linspace(.06, .94, 10)), 'swift', 2.1, 0, 1, waver=0)
    elif k == 'gather':
        # (power drawn in to one point: three strokes winding inward, a few motes ahead of them; pale, coloured by the element in the game)
        r = np.random.default_rng(2); near = 1 - t
        for j in range(3):
            q = np.linspace(0, 1, 30); a0 = j * 2 * math.pi / 3 + t * 3.4; R = (84 * near + 8) * (1 - q * .55); aa = a0 + q * 1.55; g.stroke(np.stack([np.cos(aa) * R, np.sin(aa) * R * .86], -1), (4.6 + 1.6 * t) * np.sin(np.pi * np.linspace(.03, .93, 30)) ** .8 * (.55 + .45 * min(1, i / 2)), 'white', 1.05, clamp(.25 - t) * 1.2, j + 1, waver=0)
        for j in range(9): an = r.uniform(0, 2 * math.pi); far = r.uniform(30, 90) * near + 6; u = np.array([math.cos(an + t), math.sin(an + t)]); g.stroke([u * (far + 12 * near + 2), u * far], [.3, 2.4], 'white', 1.3, 0, j, waver=0)
        if i > 3: L = 8 + 26 * (t - .4); [g.stroke([[0, 0], rot([L * (1 if m % 2 else .6), 0], m * math.pi / 4 + .2)], [3.4 * t, .3], 'white', 1.6, 0, 1, waver=0) for m in range(8)]
        g.glow(rgb('ffffff'), 6, .3)
    return g.done()

# ------------------------------------------------------------------ the king's pieces (64 of the game's px a cell, two of ours to one)
PIECES = ['fireball', 'burst', 'shard', 'ring', 'vine', 'glint', 'wisp', 'flare', 'dome', 'vortex', 'spear', 'gust', 'orb']
def borrowed(clip, i, size, cell=128):
    """A clip of the sheet made small, its anchor in the middle of the piece's cell."""
    c = CELLS[clip]; f = painted(clip, i % c[2], c[2], c); p = f[..., :3] * f[..., 3:]; M = np.float32([[size, 0, cell / 2 - c[0] * c[3] * size], [0, size, cell / 2 - c[1] * c[4] * size + (22 if clip == 'fire' else 0)]])
    q = cv2.warpAffine(np.dstack([p, f[..., 3]]).astype(np.float32), M, (cell, cell), flags=cv2.INTER_AREA); return np.dstack([q[..., :3] / np.maximum(q[..., 3:], 1e-4), q[..., 3]])
def piece(k, i):
    n = 8; t = i / 7; g = Paint(128, 128, .5, .5); turn = i / 8 * 2 * math.pi
    if k == 'fireball': return borrowed('ball', i, .62)
    if k == 'burst': return borrowed('fire', i + (i > 0), .5)
    if k == 'shard':
        z = ease(i / 5)
        for j, (x, L, wd) in enumerate(((-17, 62, 17), (17, 58, 17), (0, 86, 23))): g.shard((x, -38 + 5 * j), math.pi, L * z, wd * (.5 + .5 * z), 0, j, 1, .3)
        if i < 4: g.glow(rgb('a8ecff'), 5, .6)
    elif k == 'ring':
        a = np.linspace(.3, 2 * math.pi + .1, 60); R = 14 + 46 * ease(t * 1.1); g.stroke(np.stack([np.cos(a) * R, np.sin(a) * R * .48], -1), (5.6 - 3 * t) * np.sin(np.pi * np.linspace(.05, .95, 60)) ** .4, 'white', 1.15, clamp(t * 1.3 - .35), 2, waver=2)
    elif k == 'vine':
        up = [.25, .5, .78, 1, 1.03, 1, .86, .55][i]; dry = clamp((i - 5) / 3)
        for j, (x, H, c) in enumerate(((-14, 62, 10), (12, 74, -11), (0, 92, 8))):
            q = np.linspace(0, 1, 18); P = np.stack([x + c * np.sin(q * 5 + j) * q * 1.4, 30 - H * up * q], -1); g.stroke(P, np.linspace(5.6, .8, 18), 'thorn', .85, dry * .7, j, waver=1)
            for m in (4, 8, 12): sd = 1 if (m // 4 + j) % 2 else -1; g.stroke([P[m], P[m] + [sd * 11, -6]], [2.8, .3], 'thorn', 1.25, dry * .7, m, waver=0)
    elif k == 'glint':
        z = [1, .86, .7, .58, .52, .6, .76, .92][i]
        for m in range(8): u = rot([1, 0], m * math.pi / 4 + .1); L = (46 if m % 4 == 0 else 34 if m % 2 == 0 else 15) * z; g.stroke([u * 1, u * 6, u * L], [3.6, 3.2 * z + 1, .3], 'white', 1.7, 0, m, waver=0)
        g.glow(rgb('ffffff'), 5, .45)
    elif k == 'wisp':
        q = np.linspace(0, 1, 22); g.stroke(np.stack([-44 + 62 * q, 8 * np.sin(q * 5 - turn) * (1 - q)], -1), 10.5 * q ** .8 * np.clip((1.04 - q) / .2, 0, 1) ** .5 + .4, 'white', 1.05, .04, 2 + i % 2, .3, waver=1); g.glow(rgb('ffffff'), 5, .35)
    elif k == 'flare':
        z = [.55, .9, 1, 1, 1, 1, .96, .9][i]; hole = 26 * clamp((i - 2) / 5)
        for m in range(10): u = rot([1, 0], m * math.pi / 5 + .16); L = (54 if m % 2 == 0 else 32) * z; g.stroke([u * hole, u * (hole + L * .2), u * (hole * .5 + L)], [1.2 if hole else 4, 4.2 * (1 - .6 * t), .3], 'white', 1.5, clamp(t * 1.2 - .5), m, waver=0)
        if i < 3: g.glow(rgb('ffffff'), 6, .4)
    elif k == 'dome':
        up = [.3, .62, .92, 1, 1, 1, 1, 1][i]; dry = clamp((i - 4) / 3.6); a = np.linspace(math.pi * 1.0, math.pi * 2.0, 40); base = 34
        g.stroke(np.stack([np.cos(a) * 54, base + np.sin(a) * 72 * up], -1), 4.4 * np.sin(np.pi * np.linspace(.04, .96, 40)) ** .35, 'white', 1.15, dry, 1, waver=1)
        b = np.linspace(.12, math.pi - .12, 30); g.stroke(np.stack([np.cos(b) * 54, base + np.sin(b) * 13], -1), 3 * np.sin(np.pi * np.linspace(.05, .95, 30)) ** .4, 'white', 1., dry, 3, waver=1)
        c = np.linspace(math.pi * 1.1, math.pi * 1.42, 18); g.stroke(np.stack([np.cos(c) * 43, base - 3 + np.sin(c) * 58 * up], -1), 3.4 * np.sin(np.pi * np.linspace(.05, .95, 18)), 'white', 1.5, dry, 4, waver=0)
        inside = np.clip(1 - np.hypot(g.x / 54, np.minimum(0, g.y - base) / (72 * up)), 0, 1) * (g.y < base + 8); veil = (inside > 0) * (.1 + .12 * (1 - inside)) * (1 - dry) * (1 - g.a); g.c = g.c + veil[..., None]; g.a = g.a + veil
    elif k == 'vortex':
        for j in range(3): q = np.linspace(0, 1, 30); aa = j * 2 * math.pi / 3 + turn / 3 + q * 2.6; R = 7 + 50 * q; g.stroke(np.stack([np.cos(aa) * R, np.sin(aa) * R * .5], -1), 5 * np.sin(np.pi * np.linspace(.04, .97, 30)) ** .7, 'white', 1.1, .06, j, waver=1)
    elif k == 'spear':
        g.stroke([[-58, 0], [-20, 0], [20, 0]], [.4, 3.2, 3.8], 'steel', .9, .1, 2 + i % 2, .4, waver=0); g.stroke([[-34, 0], [26, 0]], [2.2, 2.2], 'arrow', .8, 0, 1, waver=0); g.shard((20, 0), math.pi / 2, 38, 15, .1, 2, 1, .3, 'iron')
    elif k == 'gust':
        for j, (y, L) in enumerate(((-17, 66), (0, 84), (17, 58))): x0 = -60 + 34 * t; q = np.linspace(0, 1, 24); g.stroke(np.stack([x0 + L * q, y + 7 * np.sin(q * 3 + j) - 4], -1), 4 * np.sin(np.pi * np.linspace(.02, .98, 24)) ** .8, 'white', 1.05, clamp(abs(t - .4) * 1.5 - .25), j, waver=0)
    elif k == 'orb':
        r = np.random.default_rng(30 + i)
        for m in range(6): an = m * math.pi / 3 + r.uniform(-.4, .4); q = crack([0, 0], [math.cos(an) * r.uniform(30, 50), math.sin(an) * r.uniform(30, 50)], 9, r, 4); g.stroke(q, np.linspace(3.2, .2, len(q)), 'storm', 1.2, 0, m, waver=0)
        g.stroke([[-3, 0], [3, 0]], 14 + 1.5 * math.sin(turn), 'storm', 1.5, 0, 3, waver=2); g.glow(rgb('4a6cff'), 7, .7)
    return g.done()
def beam(i):
    g = Paint(96, 384, .5, .92)
    if i < 4:
        r = np.random.default_rng(60 + i); P = crack([r.uniform(-12, 12), -350], [0, 0], 19, r, 5, .58); P[:, 0] = np.clip(P[:, 0], -38, 38)
        for f, x in ((9, 34), (16, -36), (23, 28)): q = crack(P[f], P[f] + [x, 52], 7, r, 4); g.stroke(q, np.linspace(2.6, .2, len(q)), 'white', 1.1, 0, f, waver=0)
        g.stroke(P, np.linspace(4, 5.6, len(P)), 'white', 1.6, 0, i, waver=0); g.glow(rgb('ffffff'), 6, .55)
    else:
        for j, (x, wd) in enumerate(((-21, 5), (20, 5), (-11, 8), (12, 8), (0, 12))): g.stroke([[x * .7, -346 + abs(x) * 3], [x * .9, -170], [x, 2 - abs(x) * .2]], [.6, wd * .8, wd], 'white', .8 + .5 * (j == 4), .1, j + 2, .35, waver=1)
        a = np.linspace(0, 2 * math.pi, 40); g.stroke(np.stack([np.cos(a) * 34, np.sin(a) * 11], -1), 3.2, 'white', 1.2, .05, 3, waver=1); g.glow(rgb('ffffff'), 8, .4)
    return g.done()

# ------------------------------------------------------------------ the sheets
def sheet(cells=CELLS, painted=painted):
    """Every frame cut to what is painted of it and laid close, tallest first, in rows."""
    cut = []
    for k, c in cells.items():
        for i in range(c[2]):
            f = painted(k, i, c[2], c); on = np.argwhere(f[..., 3] > .06)
            if not len(on): cut.append((k, i, np.zeros((2, 2, 4)), 0, 0)); continue
            (y0, x0), (y1, x1) = on.min(0), on.max(0) + 1; cut.append((k, i, f[y0:y1, x0:x1], x0, y0))
    def lay(key):     # (a skyline: how far down each column of the sheet is filled; a frame goes where it lies highest, wasting least under it)
        top = np.ones(W, int); put = []
        for one in sorted(cut, key=key):
            h, w = one[2].shape[:2]; win = np.lib.stride_tricks.sliding_window_view(top, w + 2); lie = win.max(1)[1:-1]; x = int(np.argmin(lie * 1. + (lie - win.mean(1)[1:-1]) * .5)) + 1; y = int(win[x].max())
            top[x:x + w + 2] = y + h + 2; put.append((one, x, y))
        return int(top.max()), put
    H, put = min((lay(k) for k in (lambda o: -o[2].shape[0], lambda o: -o[2].shape[1], lambda o: -max(o[2].shape[:2]), lambda o: -o[2].shape[0] * o[2].shape[1], lambda o: -o[2].shape[0] - o[2].shape[1])), key=lambda a: a[0])
    H += H % 2     # (even, so the half-size copy keeps every frame's place)
    at = {(o[0], o[1]): (x, y, o[2].shape[1], o[2].shape[0], o[3], o[4]) for o, x, y in put}; put = [(o[2], x, y) for o, x, y in put]
    out = np.zeros((H, W, 4))
    for f, x, y in put: out[y:y + f.shape[0], x:x + f.shape[1]] = f
    return picture(out), at
picture = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def save(im, path):
    import os
    im.save(path, quality=88, alpha_quality=92, method=6); print(path, im.size, os.path.getsize(path) // 1024, 'KB')
def contact(im, cells, at, out):
    """Every clip's frames in a row, on the green of a field, to look at."""
    big = np.zeros((sum(c[1] for c in cells.values()), max(c[0] * c[2] for c in cells.values()), 4)); y = 0; src = np.asarray(im) / 255.
    for k, c in cells.items():
        for i in range(c[2]): x, yy, w, h, ox, oy = at[(k, i)]; big[y + oy:y + oy + h, i * c[0] + ox:i * c[0] + ox + w] = src[yy:yy + h, x:x + w]
        y += c[1]
    p = picture(big); bg = Image.new('RGB', p.size, (86, 98, 62)); bg.paste(p, (0, 0), p); bg.save(out, quality=90)
CELL_TYPE = 'export interface BrushCell {\n  w: number;\n  h: number;\n  ax: number;\n  ay: number;\n  n: number;\n  at: readonly (readonly [number, number, number, number, number, number])[];\n}\n\n'
def write_cells(path, name, cells, at, head):
    with open(path, 'w') as f:
        f.write(f'{head}export const {name} = {{\n')
        for k, c in cells.items(): f.write(f"  {k}: {{ w: {c[0]}, h: {c[1]}, ax: {c[3]:g}, ay: {c[4]:g}, n: {c[2]}, at: [{', '.join('[' + ', '.join(str(int(v)) for v in at[(k, i)]) + ']' for i in range(c[2]))}] }},\n")
        f.write('} satisfies Record<string, BrushCell>;\n')
if __name__ == '__main__':
    args = sys.argv[1:]; im, at = sheet(); save(im, 'src/art/fx/brush/brush.webp'); save(im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.Resampling.LANCZOS).convert('RGBA'), 'src/art/fx/brush/half.webp')   # (the half for a phone short of memory)
    pieces = picture(np.vstack([np.hstack([piece(k, i) for i in range(8)]) for k in PIECES])); beams = picture(np.hstack([beam(i) for i in range(5)]))
    save(pieces, 'src/art/fx/king-casts/elements.webp'); save(beams, 'src/art/fx/king-casts/beams.webp')
    if '--sheet' in args:
        out = args[args.index('--sheet') + 1]
        contact(im, CELLS, at, out)
        for name, p in (('-king', pieces), ('-beams', beams)): bg = Image.new('RGB', p.size, (86, 98, 62)); bg.paste(p, (0, 0), p); bg.save(out.replace('.jpg', f'{name}.jpg'), quality=90)
    write_cells('src/render/brushFxData.ts', 'BRUSH_CELLS', CELLS, at, "// Where each frame of the painted battle effects lies on their sheet (written by tools/battle-fx/paint.py; do not edit). A clip's cell is\n// `w` by `h` with its anchor at (`ax`, `ay`) of it; a frame is [x, y, w, h] on the sheet and [x, y] in its cell.\n\n" + CELL_TYPE)
