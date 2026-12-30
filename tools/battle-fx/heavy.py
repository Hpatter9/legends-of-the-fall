"""HEAVY-SHOTS: the great shots, painted in the battle effects' own hand (docs/notes/heavy-shots.md).

  python3 tools/battle-fx/heavy.py [--sheet <file.jpg>]

The Siege Bot's cannon, the Gunslinger's long shot and the Fire Wizard's comet, with what each breaks into. A sheet of their own,
src/art/fx/brush/heavy.webp (and heavy-half.webp for a phone short of memory), and where each frame lies on it, src/render/heavyFxData.ts:
the everyday sheet (paint.py) has no room left. Everything flies to the right; cells are drawn at two pixels to one of the board's.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import paint
from paint import Paint, RAMPS, clamp, ease, noise, picture, rgb, rot, save, sheet, write_cells
from PIL import Image

RAMPS['powder'] = [rgb(c) for c in ('2a2322', '584c48', '8f827a', 'c6b9aa', 'f2e6d2')]
# name: cell w, h, frames, anchor x, y (shares of the cell)
CELLS = {
    'cannonFlash': (320, 208, 7, .14, .5), 'cannonball': (256, 96, 3, .82, .5), 'cannonHit': (320, 256, 9, .5, .8),
    'longFlash': (288, 208, 5, .2, .5), 'longBall': (200, 88, 2, .78, .5), 'longLine': (512, 64, 6, .0, .5), 'longHit': (320, 208, 7, .32, .5),
    # (the bows, the harpoon, the thrown bone and the turret)
    'warArrow': (264, 80, 2, .84, .5), 'thornArrow': (264, 88, 2, .84, .5), 'hawkArrow': (272, 144, 2, .8, .5), 'silverBolt': (232, 72, 2, .84, .5), 'harpoon': (264, 72, 1, .86, .5), 'boneShot': (128, 128, 1, .5, .5), 'turretShot': (168, 56, 2, .82, .5),
    'bowCast': (144, 176, 5, .4, .5), 'arrowHit': (272, 184, 6, .36, .5), 'silverHit': (248, 200, 6, .4, .5), 'boneHit': (208, 192, 7, .5, .5),
    'comet': (320, 160, 4, .8, .5), 'cometCast': (208, 208, 6, .5, .5), 'cometHit': (304, 288, 9, .5, .8),
}

def puffs(g, r, at, ramp, gone, i, soft=6., low=.16, lit=.0):
    """Rolls of smoke, each its own round of paint: (x, y, radius) one after another, lit from the upper left, eaten away as they go."""
    N = lambda sc, k, dx, dy: noise(k, scale=(sc, sc))[((g.y * 2 + 700 + dy).astype(int)) % 1024, ((g.x * 2 + 500 + dx).astype(int)) % 1024] - .5
    for j, (x, y, R) in enumerate(at):
        if R < 2: continue
        v = R - np.hypot(g.x - x, (g.y - y) * 1.06) + N(16, 70 + j % 5, j * 90, i * 6) * R * .75 + N(7, 76, j * 60, i * 7) * 3 - gone * (R * .8 + 3 * (j % 3))
        al = np.clip(v / soft, 0, 1); al = al * al * (3 - 2 * al) * (.92 - .5 * gone)
        c = g.ramp(ramp, np.clip(.46 + lit - (g.y - y) / R * .32 - (g.x - x) / R * .12 + N(10, 74, j * 40, i * 6) * .28, low, .95))
        g.c = g.c * (1 - al[..., None]) + c * al[..., None]; g.a = g.a * (1 - al) + al

def ball(g, at, R, turn):
    """An iron ball: dark, lit from the upper left, its leading edge still glowing from the barrel."""
    d = np.hypot(g.x - at[0], g.y - at[1]); dx, dy = (g.x - at[0]) / R, (g.y - at[1]) / R
    streak = noise(66, scale=(5, 22))[np.clip((dy * 30 + 300 + turn * 40).astype(int), 0, 1023), np.clip((dx * 40 + 400).astype(int), 0, 1023)] - .5
    c = g.ramp('iron', np.clip(.36 - dx * .2 - dy * .34 + streak * .22, .04, .8)); hot = np.clip((dx * .95 + .1 * dy - .42) * 2.2, 0, 1)[..., None]
    c = c * (1 - hot) + g.ramp('ember', np.clip(.35 + dx * .5, 0, 1)) * hot; shine = np.exp(-(((dx + .36) / .2) ** 2 + ((dy + .42) / .15) ** 2))[..., None]; c = c + (1 - c) * shine * .9
    c = RAMPS['iron'][0] + (c - RAMPS['iron'][0]) * np.clip((R - d) / 2.2 - .2, 0, 1)[..., None]; a = np.clip((R - d) * 1.3, 0, 1)
    g.c = g.c * (1 - a[..., None]) + c * a[..., None]; g.a = g.a * (1 - a) + a

def painted(k, i, n, cell):
    w, h, _, ax, ay = cell; g = Paint(w, h, ax, ay); t = i / max(1, n - 1)
    if k == 'cannonFlash':
        # (the barrel's mouth: a broad tongue of fire and two at its sides, then a great roll of powder smoke pushed out after the ball)
        r = np.random.default_rng(11); q = ease(.3 + t); gone = clamp((t - .4) / .6)
        puffs(g, r, [(18 + 175 * (j + .5) / 13 * q, r.uniform(-1, 1) * (12 + 44 * (j / 13)) * q - 10 * t, r.uniform(15, 27) * (.45 + .75 * q)) for j in range(13)], 'powder', gone, i, lit=.12)
        if i < 4:
            z = [.72, 1, .86, .5][i]
            for an, L, wd in ((.62, 92, 15), (-.62, 92, 15), (.27, 136, 18), (-.27, 136, 18), (0, 196, 30), (1.25, 48, 9), (-1.25, 48, 9)):
                u = rot([1, 0], an); b = [0, .04, .22, .45][i]; g.stroke([u * L * z * b, u * L * z * (.32 + b * .5), u * L * z], [wd * .55, wd * z, .5], 'fire', 1.25 - .15 * i, [0, 0, .15, .42][i], int(an * 10) + 20, waver=2)
            if i < 3: g.stroke([[4, 0], [40 * z, 0], [96 * z, 0]], [15 * z, 14 * z, 1], 'fire', 2.2, 0, 3, waver=2); g.glow(rgb('ff7a1e'), 9, .5)
        for j in range(8):
            an = r.uniform(-.6, .6); f = r.uniform(60, 170) * ease(.25 + t); u = rot([1, 0], an); g.stroke([u * f, u * (f + 16 * (1 - t))], [2.6 * (1 - t), .4], 'gold', 1.2, 0, j, waver=0) if i else None
    elif k == 'cannonball':
        # (the smoke and sparks it drags, then the ball itself, as large as a head)
        r = np.random.default_rng(30 + i)
        for m, (y, L) in enumerate(((-13, 120), (12, 132), (-5, 178), (6, 164))): wob = math.sin(i * 2.1 + m * 1.7) * 5; g.stroke([[-L, y * .5 + wob], [-L * .5, y - wob * .5], [2, y]], [.5, 8.5, 12], 'powder', .62, .12, m + i, .2, waver=5)
        for m, (y, L) in enumerate(((-8, 78), (8, 86), (0, 112))): g.stroke([[-L, y * .4 + math.sin(i * 2 + m) * 3], [-L * .45, y], [4, y]], [.4, 7, 13], 'fire', .95, .05, m + i, waver=3)
        for m in range(6): x, y = -r.uniform(50, 180), r.uniform(-19, 19); g.stroke([[x, y], [x - 12, y]], [2.3, .3], 'gold', 1.3, 0, m, waver=0)
        ball(g, (6, 0), 23, i)
    elif k == 'cannonHit':
        # (iron and powder going up under someone: a white heart, spikes of fire flung low and wide, the ground thrown up in clods, black smoke)
        r = np.random.default_rng(71); q = ease(.3 + t * 1.2); gone = clamp((t - .3) / .7)
        a = np.linspace(0, 2 * math.pi, 60); R = 40 + 112 * ease(t * 1.5)
        if i < 6: g.stroke(np.stack([np.cos(a) * R, np.sin(a) * R * .34 + 4], -1), 7.5 * (1 - t), 'dust', 1.25, clamp(t * 1.3), 2, waver=5)
        puffs(g, r, [(math.cos(an) * f * 1.25 * q, math.sin(an) * f * q - 16 - 34 * t, R0 * (.5 + .65 * q)) for an, f, R0 in [(-math.pi * (.0 + 1. * (j + .5) / 19), r.uniform(44, 98), r.uniform(20, 32)) for j in range(19)]], 'char', gone, i, soft=4.5, low=.1, lit=-.02 + .3 * (1 - t))
        if i < 6:
            for m in range(19): an = -math.pi * (-.06 + 1.12 * (m + .5) / 19) + r.uniform(-.06, .06); L = r.uniform(74, 148) * q; u = np.array([math.cos(an) * 1.08, math.sin(an) * .92]); b = max(0, t * 1.15 - .16); g.stroke([u * L * b, u * L * (b * .6 + .38) + [0, -6], u * L + [0, -8 * t]], [10 * (1 - t), r.uniform(14, 23) * (1 - t * .9), .4], 'fire', 1.1 - .35 * t, max(0, t - .22) * 1.1, m, waver=2)
        if i < 4: g.stroke([[-12, -14], [12, -14]], np.array([34, 34]) * [.9, 1, .66, .24][i], 'fire', 2.4, [0, 0, .1, .4][i], 1, waver=12)
        for m in range(13):
            if 0 < i < 8: an = -math.pi * (.08 + .84 * (m + .5) / 13); f = 46 + 104 * ease(t * 1.2); g.stone((math.cos(an) * f, math.sin(an) * f + 116 * t * t - 8), r.uniform(5, 10.5) * (1 - t * .45), 60 + m, i * .7 + m, clamp((1 - t) * 4))
        if i < 5: g.glow(rgb('ff6a1a'), 9, .42 * (1 - t))
    elif k == 'longFlash':
        # (one needle of white far out ahead, a thin cross behind it: a rifle's crack, not a cannon's roar)
        z = [.8, 1, .8, .5, .24][i]; dry = [0, 0, .12, .4, .7][i]
        for an, L, wd in ((math.pi / 2, 84, 7), (-math.pi / 2, 84, 7), (.75, 62, 6), (-.75, 62, 6), (2.5, 30, 4), (-2.5, 30, 4), (0, 218, 14)):
            u = rot([1, 0], an); g.stroke([u * 2, u * L * z * .22, u * L * z], [wd * .7, wd * z, .3], 'gold', 1.3, dry, int(an * 9) + 30, waver=0)
        if i < 3: g.stroke([[-3, 0], [26 * z, 0], [110 * z, 0]], [13 * z, 11 * z, .5], 'gold', 2.4, 0, 2, waver=0); g.glow(rgb('ffc65a'), 8, .55)
        r = np.random.default_rng(5); puffs(g, r, [(26 + 26 * j * (.6 + t * .7), r.uniform(-7, 7) - 12 * t, (7 + 8 * t) * (1 - j * .1)) for j in range(5)], 'powder', clamp(.25 + t * .8), i, lit=.2) if i > 1 else None
    elif k == 'longBall':
        # (the ball itself: a short white-hot slug in a sheath of fire, the air split round its point)
        for sd in (-1, 1): g.stroke([[24, 0], [-8, sd * 12], [-50 - 10 * i, sd * 23]], [1, 3.2, .3], 'ember', 1.1, .1, 3 + i, waver=0)
        for m, (y, L) in enumerate(((-5, 92), (5, 104), (0, 138))): g.stroke([[-L, y * .3 + (3 if (m + i) % 2 else -3)], [-L * .4, y], [6, y * .4]], [.3, 4.6, 7.5], 'fire', 1.05, .05, m + i, waver=3)
        g.stroke([[-30, 0], [0, 0], [27, 0]], [2.5, 7.5, .8], 'gold', 2.4, 0, i, waver=0); g.glow(rgb('ff8a26'), 8, .7)
    elif k == 'longLine':
        # (the way the ball went, held in the air a moment: a white wire with a gold edge, then it frays and the smoke of it curls off)
        # (thin at the muzzle, thickest behind the ball: a thing going, not a beam standing)
        x = np.linspace(0, 512, 120); wv = [0, .6, 2, 4.5, 8, 12][i]; ph = i * .8; y = wv * np.sin(x / 41 + ph) * np.sin(x / 97 + 1); far = (x / 512) ** 1.3
        g.stroke(np.stack([x, y], -1), 1.5 + far * [6, 6.5, 7, 7, 6.4, 5.6][i], 'powder', .7, [.6, .55, .5, .55, .68, .84][i], 2, .3, waver=5)
        if i < 4: g.stroke(np.stack([x, y * .4], -1), .7 + far * [2.6, 2.3, 1.8, 1.2][i], 'ember', [1.7, 1.5, 1.1, .8][i], [0, .05, .3, .6][i], 1, .2, waver=0)
        if i < 2: g.glow(rgb('ff8a26'), 5, .45)
    elif k == 'longHit':
        # (it goes in one side and out the other: a ring struck round the hole, and everything it carries thrown on along its way)
        r = np.random.default_rng(8); q = ease(.3 + t); dry = clamp((t - .3) / .7)
        a = np.linspace(0, 2 * math.pi, 48); R = 22 + 62 * ease(.1 + t * 1.2); g.stroke(np.stack([np.cos(a) * R * .3, np.sin(a) * R], -1), 6.5 * (1 - t) + .6, 'gold', 1.25, min(1, dry * 1.8), 4, waver=1) if i < 4 else None
        for m in range(15):
            an = (m / 14 - .5) * 1.05 + r.uniform(-.05, .05); L = r.uniform(95, 205) * (1 - abs(an) * .55) * q; b = clamp(t * 1.15 - .12); u = rot([1, 0], an); g.stroke([u * L * b, u * L * (b * .5 + .4), u * L], [2, r.uniform(5, 10) * (1 - t * .7), .3], 'fire' if m % 3 else 'gold', 1.25, dry * .9, m, waver=0)
        for an, L, wd in ((math.pi, 78, 8), (math.pi / 2, 60, 7), (-math.pi / 2, 60, 7), (2.4, 38, 4.5), (-2.4, 38, 4.5)): u = rot([1, 0], an); z = [.8, 1, .85, .6, .4, .2, .1][i]; h0 = 26 * t; g.stroke([u * h0, u * (h0 + 9), u * (h0 + L * z)], [2, wd * (1 - t * .6), .3], 'gold', 1.4, dry * .8, 3, waver=0)
        if i < 3: g.stroke([[-8, 0], [16, 0]], [17, 13, 7][i], 'gold', 2.5, 0, 2, waver=2); g.glow(rgb('ffb640'), 8, .5)
    elif k == 'comet':
        # (a head of white fire with its own weight, tongues streaming off it, and pieces of it falling behind)
        r = np.random.default_rng(80 + i); ph = i * math.pi / 2
        for j, (y, L, wd) in enumerate(((-34, 116, 11), (33, 108, 11), (-21, 170, 16), (22, 160, 16), (-6, 232, 19), (9, 206, 17))):
            wob = math.sin(ph + j * 1.7) * 13; g.stroke([[-L, y * .55 + wob], [-L * .62, y * .9 - wob * .6], [-L * .28, y + wob * .3], [6, y * .72]], [.5, wd * .75, wd * 1.15, wd * 1.3], 'fire', .9, .02, j + i, .3, waver=5)
        g.stroke([[-52, 0], [-12, -3], [20, 0], [47, 0]], [17, 37, 34, 9], 'fire', 1.05, 0, 6 + i, 0, .1, waver=6); g.stroke([[-34, 2 * math.sin(ph)], [4, -2], [30, 0]], [9, 21, 15], 'fire', 2.1, 0, 2 + i, .1, waver=5)
        for m in range(9): x, y = -r.uniform(90, 238), r.uniform(-46, 46); g.stroke([[x, y], [x - r.uniform(9, 20), y + r.uniform(-4, 4)]], [r.uniform(2, 4.2), .3], 'fire', 1.2, 0, m, waver=0)
        g.glow(rgb('ff5a14'), 9, .5)
    elif k == 'cometCast':
        # (the staff's head as it lets go: the fire drawn into a wheel, and thrown open)
        z = ease(.35 + t); dry = clamp((t - .3) / .7)
        for m in range(7): a = m * 2 * math.pi / 7 + t * 1.3; s = np.linspace(0, 1, 16); R = (14 + 70 * s) * z; g.stroke(np.stack([np.cos(a + s * 1.25) * R, np.sin(a + s * 1.25) * R], -1), 10.5 * np.sin(np.pi * (.12 + .86 * s)) * (1 - t * .55), 'fire', 1.15, dry, m, .2, waver=2)
        if i < 3: g.stroke([[-3, 0], [3, 0]], [25, 21, 12][i], 'fire', 2.4, 0, 1, waver=6); g.glow(rgb('ff7a1e'), 8, .45)
    elif k == 'cometHit':
        # (one great mass of flame thrown up off the ground, its heart white, a ring of fire running out from under it, burning gobbets flung wide)
        r = np.random.default_rng(14); dry = clamp((t - .32) / .68); Z = 1.42; X, Y = g.x / Z, g.y / Z
        a = np.linspace(0, 2 * math.pi, 60); R = 36 + 108 * ease(t * 1.5)
        if i < 7: g.stroke(np.stack([np.cos(a) * R, np.sin(a) * R * .34 + 4], -1), 9 * (1 - t) + 1, 'fire', 1.1, dry, 2, waver=5)
        streak = noise(64, scale=(34, 4))[((Y * 2 + 400 + i * 40).astype(int)) % 1024, ((X + 8 * np.sin(Y / 18)) * 2 + 500).astype(int) % 1024] - .5
        g.field(paint.flame(X, Y, i, n) * Z, streak, 'fire', [30, 34, 38, 44, 52, 62, 70, 78, 84][i], clamp((t - .3) / .7))
        if i < 5: g.stroke([[-22, -10], [0, -26], [22, -10]], np.array([27, 38, 27]) * [1, 1.1, .85, .5, .2][i], 'fire', 2.3, [0, 0, 0, .15, .4][i], 1, waver=14)
        for m in range(11):
            an = -math.pi * (.06 + .88 * (m + .5) / 11); f = r.uniform(96, 150) * ease(.12 + t * 1.15); c = np.array([math.cos(an) * f, math.sin(an) * f * .92 + 120 * t * t - 10]); u = np.array([math.cos(an), math.sin(an) + 1.5 * t]); L = r.uniform(20, 36) * (1 - t * .5)
            if 0 < i < 8: g.stroke([c - u * L, c - u * L * .3, c + u * 5], [.4, 4.2 * (1 - t * .6), 6.5 * (1 - t * .6)], 'fire', 1.25, max(0, t - .6), m, waver=2)
        if i < 6: g.glow(rgb('ff5a14'), 10, .45 * (1 - t))
    return g.done()

def flight(g, L, w, head, feather, hw=13, hl=40):
    """An arrow of a man's own length: a stout shaft, three feathers a side, a broad head with a lit edge. Its point is `hl` past the anchor."""
    g.stroke([[-L, 0], [4, 0]], [w, w], 'arrow', .75, 0, 1, waver=0)
    for sd in (-1, 1):
        for m in range(3): x = -L + 8 + m * 13; g.stroke([[x + 12, sd * 2], [x - 8, sd * 15], [x - 17, sd * 16]], [2.5, 5, .6], feather, 1.05, 0, m, waver=0)
        g.stroke([[4, sd * 1], [-7, sd * hw], [hl, 0]], [3, 4.5, .4], head, .95, 0, 3 + sd, .3 * sd, waver=0)
    g.stroke([[0, 0], [12, 0], [hl + 2, 0]], [6, 7, .5], head, 1.35, 0, 4, waver=0)

def arrows(k, i, n, cell):
    w, h, _, ax, ay = cell; g = Paint(w, h, ax, ay); t = i / max(1, n - 1); r = np.random.default_rng(40 + i)
    if k == 'warArrow':
        # (the air itself torn open round it)
        for sd in (-1, 1): g.stroke([[44, 0], [6, sd * 17], [-70, sd * 25], [-150 - 22 * i, sd * 21]], [.6, 4.6, 3.6, .3], 'white', 1.05, .12, 2 + i + sd, waver=2)
        g.stroke([[-216, 3 - 6 * i], [-120, 0], [-60, 0]], [.4, 5, 7], 'white', .95, .15, i, .3); flight(g, 92, 4.4, 'iron', 'gore')
    elif k == 'thornArrow':
        for m, (y, L) in enumerate(((-9, 190), (9, 170), (0, 214))): x = np.linspace(-L, -30, 30); g.stroke(np.stack([x, y + 9 * np.sin(x / 19 + m * 2 + i * 1.6)], -1), 5.4 * np.linspace(.1, 1, 30), 'thorn', .95, .05, m, waver=1)
        for m in range(7): c = np.array([-r.uniform(60, 200), r.uniform(-30, 30)]); a = r.uniform(-.7, .7); d = np.array([math.cos(a), math.sin(a)]) * 9; g.stroke([c - d, c, c + d], [.4, 5, .3], 'leaf', .9, 0, m, waver=0)
        flight(g, 88, 4.4, 'thorn', 'leaf', 16)
    elif k == 'hawkArrow':
        # (a hawk of light flies with it, its wings half shut to stoop)
        up = [1, .62][i]
        for sd in (-1, 1):
            # (each wing: four broad feathers fanned back from one bent arm, dark at their edges so they are told apart)
            wrist = np.array([-8, sd * 40 * up])
            for m, (x, y, wd) in enumerate(((-118, 30, 9), (-122, 46, 10), (-112, 60, 10), (-88, 68, 9))): tip = np.array([x, sd * y * up]); root = np.array([-22 + m * 6, sd * (14 + 9 * m) * up]); g.stroke([root, root * .45 + tip * .55 + [0, sd * 3], tip], [wd * .8, wd, .6], 'gold', .78, 0, m, waver=0)
            g.stroke([[14, sd * 5], wrist, [-34, sd * 50 * up]], [7, 9, 3], 'gold', 1.25, 0, 6, waver=0)
        for y in (-9, 9): g.stroke([[-98, y * .4], [-150, y * 1.7]], [5, 6.5], 'gold', .7, 0, 2, waver=0)
        flight(g, 78, 4.2, 'gold', 'light'); g.glow(rgb('ffb93a'), 6, .35)
    elif k == 'silverBolt':
        for m, (y, L) in enumerate(((-7, 150), (7, 162), (0, 186))): g.stroke([[-L, y * .3 + (4 if (m + i) % 2 else -4)], [-L * .5, y], [-6, y * .5]], [.3, 5, 6], 'gore', 1., .06, m + i, waver=3)
        g.stroke([[-58, 0], [6, 0]], 5.4, 'iron', .8, 0, 1, waver=0); g.stroke([[-44, 0], [-34, 0]], 9, 'gore', .8, 0, 1, waver=0)
        for sd in (-1, 1): g.stroke([[-52, 0], [-64, sd * 13]], [6, 2], 'iron', .7, 0, 2, waver=0)
        g.stroke([[2, 0], [13, 0], [35, 0]], [9, 11, .5], 'iron', 1.5, 0, 4, waver=0); g.glow(rgb('ff3b3b'), 6, .35)
    elif k == 'harpoon':
        for m, (y, L) in enumerate(((-9, 150), (9, 162))): g.stroke([[-L - 40, y * 1.6], [-L * .4, y], [10, y * .4]], [.3, 3.6, 3], 'water', 1., .15, m, waver=2)
        g.stroke([[-150, 0], [0, 0]], 7.4, 'rope', .7, 0, 1, waver=0); [g.stroke([[x - 3, 7], [x + 3, -7]], 3, 'bone', .7, 0, 2, waver=0) for x in (-128, -120, -34, -26, -18)]
        for sd in (-1, 1): g.stroke([[16, sd * 2], [-4, sd * 12], [-26, sd * 27]], [7, 6.5, .5], 'iron', 1., 0, 3, .3 * sd, waver=0)
        g.stroke([[-10, 0], [12, 0], [36, 0]], [8, 12, .5], 'iron', 1.25, 0, 4, waver=0)
    elif k == 'boneShot':
        # (it turns as it flies: a thigh bone end over end, in the grave's own light)
        for m in range(2): a = np.linspace(.3, 2.5, 24) + m * math.pi; g.stroke(np.stack([np.cos(a) * 50, np.sin(a) * 50], -1), 8 * np.linspace(0, 1, 24) ** 1.2, 'grave', 1.1, .08, m + i, waver=3)
        g.stroke([[-36, 0], [0, 2], [36, 0]], [8.5, 6.5, 8.5], 'bone', .95, 0, 1, waver=1)
        for sx in (-1, 1):
            for sy in (-1, 1): g.stroke([[sx * 37, sy * 6], [sx * 43, sy * 9]], [9.5, 8], 'bone', 1.05, 0, 2, waver=1)
        g.glow(rgb('9a6cff'), 7, .5)
    elif k == 'turretShot':
        for sd in (-1, 1): g.stroke([[20, 0], [-10, sd * 8], [-44, sd * 15]], [1, 3, .3], 'storm', 1.1, .1, i, waver=0)
        g.stroke([[-132, 3 - 6 * i], [-50, 0], [10, 0], [25, 0]], [.4, 6, 8.5, .6], 'storm', 1.5, 0, i, waver=1); g.stroke([[-24, 0], [2, 0], [19, 0]], [2, 5, .5], 'white', 2.3, 0, 1, waver=0); g.glow(rgb('4a7cff'), 7, .6)
    elif k == 'bowCast':
        # (the string let go: two bows of air thrown open, and the puff between them)
        for m in range(2): s0 = np.linspace(-1.15, 1.15, 40); R = 34 + 26 * m + 40 * ease(t); g.stroke(np.stack([np.cos(s0) * R * .62 - 10, np.sin(s0) * R], -1), (6.2 - 2 * m) * np.cos(s0 * 1.3).clip(0) ** .8 * (1 - t * .5), 'white', 1.2, clamp(t * 1.2 - .1 + m * .1), m, waver=1)
        for m in range(5): an = (m - 2) * .3; f = 12 + 40 * ease(t); u = np.array([math.cos(an), math.sin(an)]); g.stroke([u * f, u * (f + 26 * (1 - t))], [4 * (1 - t), .3], 'white', 1.4, max(0, t - .5), m, waver=0)
    elif k in ('arrowHit', 'silverHit'):
        # (driven home: a star at the wound, splinters and chips thrown on past it, the air clapped shut behind)
        silver = k == 'silverHit'; a_, b_ = ('gore', 'iron') if silver else ('arrow', 'white'); q = ease(.35 + t); dry = clamp((t - .35) / .65); z = [.85, 1, .85, .6, .35, .18][i]; h0 = 22 * t; r = np.random.default_rng(9)
        for m in range(13): an = (m / 12 - .5) * (1.7 if silver else 1.15) + r.uniform(-.06, .06); L = r.uniform(80, 158) * (1 - abs(an) * .4) * q; b = clamp(t * 1.1 - .1); u = np.array([math.cos(an), math.sin(an)]); g.stroke([u * L * b, u * L * (b * .5 + .42), u * L], [1.6, r.uniform(4.5, 9) * (1 - t * .7), .3], a_ if m % 3 else b_, 1.15, dry * .9, m, waver=0)
        for m in range(4 if silver else 3): an = [math.pi, math.pi / 2, -math.pi / 2, 0][m]; L = (84 if m == 0 else 66) * (1 if silver else .86); u = np.array([math.cos(an), math.sin(an)]); g.stroke([u * h0, u * (h0 + 8), u * (h0 + L * z)], [2, 8.5 * (1 - t * .6), .3], 'white', 1.5, dry * .8, 3, waver=0)
        if i < 4: s0 = np.linspace(1.75, 4.53, 40); R = 30 + 50 * ease(t * 1.3); g.stroke(np.stack([np.cos(s0) * R * .5, np.sin(s0) * R], -1), 5.4 * np.sin(np.linspace(0, math.pi, 40)) * (1 - t), 'white', 1.2, dry, 5, waver=1)
        if i < 3: g.stroke([[-6, 0], [10, 0]], [14, 11, 6][i], 'white', 2.4, 0, 2, waver=2); g.glow(rgb('ff5050' if silver else 'fff0c8'), 7, .45)
    elif k == 'boneHit':
        q = ease(.3 + t); dry = clamp((t - .4) / .6); r = np.random.default_rng(12); a = np.linspace(0, 2 * math.pi, 50); R = 24 + 58 * ease(t * 1.3)
        if i < 5: g.stroke(np.stack([np.cos(a) * R, np.sin(a) * R * .9], -1), 8 * (1 - t), 'grave', 1.1, dry, 3, waver=5)
        for m in range(11): an = m * 2 * math.pi / 11 + r.uniform(-.2, .2); f = r.uniform(44, 84) * q; c = np.array([math.cos(an) * f, math.sin(an) * f + 44 * t * t]); e = an + i * .9 + m; d = np.array([math.cos(e), math.sin(e)]) * r.uniform(7, 14) * (1 - t * .3); g.stroke([c - d, c, c + d], [2.4, 5.6 * (1 - t * .3), 1], 'bone', 1.05, max(0, t - .7) * 2.4, m, waver=0)
        for m in range(7): u = rot([1, 0], m * 2 * math.pi / 7 + .3); z = [.8, 1, .8, .5, .25, .1, 0][i]; g.stroke([u * 18 * t, u * (18 * t + 9), u * (18 * t + 56 * z)], [3, 7 * (1 - t * .6), .3], 'grave', 1.35, dry, m, waver=0)
        if i < 3: g.stroke([[-4, 0], [4, 0]], [18, 14, 7][i], 'soul', 2.3, 0, 1, waver=3); g.glow(rgb('9a6cff'), 7, .45)
    return g.done()
ARROWS = {'warArrow', 'thornArrow', 'hawkArrow', 'silverBolt', 'harpoon', 'boneShot', 'turretShot', 'bowCast', 'arrowHit', 'silverHit', 'boneHit'}
shots = painted
def painted(k, i, n, cell): return (arrows if k in ARROWS else shots)(k, i, n, cell)

if __name__ == '__main__':
    im, at = sheet(CELLS, painted); save(im, 'src/art/fx/brush/heavy.webp'); save(im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.Resampling.LANCZOS).convert('RGBA'), 'src/art/fx/brush/heavy-half.webp')
    write_cells('src/render/heavyFxData.ts', 'HEAVY_CELLS', CELLS, at, "// Where each frame of the great shots lies on their sheet (written by tools/battle-fx/heavy.py; do not edit). As `brushFxData.ts`.\n\nimport type { BrushCell } from './brushFxData';\n\n")
    if '--sheet' in sys.argv:
        paint.contact(im, CELLS, at, sys.argv[sys.argv.index('--sheet') + 1])
