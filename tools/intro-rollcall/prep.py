# INTRO-ROLLCALL: cuts the film's art from the game's own paintings (docs/notes/intro-rollcall.md).
#   python3 tools/intro-rollcall/prep.py            writes out/intro-rollcall/art/
# Every figure gets one treatment, so the film holds one style: the cut-out scaled once to the size it is shown at,
# its paint flattened to cel tones, and a heavy ink line laid round it at the film's own pixels (so the line is
# always crisp, whatever the painting's size). The warlords are cut to ink with one accent colour; the keep to a
# three-tone poster. Nothing is drawn here that the game's art does not hold.
import os, sys, json
import cv2, numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'out', 'intro-rollcall', 'art')
os.makedirs(OUT, exist_ok=True)

def load(rel):
    return np.array(Image.open(os.path.join(ROOT, rel)).convert('RGBA'))

def bbox(a, t=40):
    ys, xs = np.where(a > t)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def clean_alpha(a):
    """A hard, smooth edge from a soft one, and no specks: the cut-outs' stray slivers go here (the largest pieces stay)."""
    m = (a > 110).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 2:
        big = stats[1:, cv2.CC_STAT_AREA].max()
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] < big * 0.012:
                m[lab == i] = 0
    return m * 255

def cel(rgb):
    """Paint to cel: the brushwork flattened, the tones stepped, the colour lifted."""
    f = rgb
    for _ in range(2):
        f = cv2.bilateralFilter(f, 9, 40, 7)
    hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV).astype(np.float32)
    v = hsv[..., 2] / 255
    n = 5
    q = (np.floor(v * n) + 0.5) / n
    v2 = v * 0.4 + q * 0.6
    v2 = np.clip((v2 - 0.5) * 1.15 + 0.52, 0, 1)
    hsv[..., 2] = v2 * 255
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.18, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)

# What flutters on each star, so no hold is ever fully still: (x, y, x radius, y radius) in the cut-out's own box, as fractions.
FLUTTER = {
    'knight': [(0.10, 0.55, 0.16, 0.26), (0.92, 0.80, 0.12, 0.16), (0.62, 0.66, 0.07, 0.16)],
    'samurai': [(0.20, 0.27, 0.24, 0.10), (0.30, 0.09, 0.28, 0.09), (0.18, 0.74, 0.20, 0.14)],
    'archer': [(0.84, 0.36, 0.18, 0.26), (0.14, 0.42, 0.14, 0.22), (0.22, 0.72, 0.16, 0.14)],
    'lightningMage': [(0.76, 0.26, 0.22, 0.20), (0.14, 0.58, 0.14, 0.20), (0.88, 0.62, 0.12, 0.2), (0.5, 0.9, 0.4, 0.08)],
    'barbarian': [(0.30, 0.13, 0.22, 0.10), (0.50, 0.74, 0.26, 0.12), (0.2, 0.32, 0.14, 0.12)],
    'minotaur': [(0.50, 0.76, 0.22, 0.14), (0.12, 0.62, 0.1, 0.12)],
    'lancer': [(0.36, 0.07, 0.16, 0.08), (0.82, 0.20, 0.18, 0.18), (0.08, 0.68, 0.10, 0.2), (0.3, 0.72, 0.2, 0.1)],
    'kunoichi': [(0.30, 0.12, 0.32, 0.13), (0.16, 0.30, 0.2, 0.10), (0.5, 0.80, 0.3, 0.1)],
    'ninjaMonk': [(0.30, 0.50, 0.26, 0.2), (0.12, 0.2, 0.12, 0.12)],
    'beastmaster': [(0.10, 0.30, 0.12, 0.3), (0.4, 0.62, 0.16, 0.14), (0.86, 0.6, 0.1, 0.1)],
}
VARIANTS = 3

def flutter(rgb, a, regions, v):
    """One step of the flutter: the cloth and hair pushed a few pixels along a wave, the rest untouched."""
    h, w = a.shape
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = np.zeros((h, w), np.float32); dy = np.zeros((h, w), np.float32)
    amp = h * 0.0075
    for i, (cx, cy, rx, ry) in enumerate(regions):
        wgt = np.exp(-((xs / w - cx) / rx) ** 2 - ((ys / h - cy) / ry) ** 2)
        ph = 2 * np.pi * v / VARIANTS + (ys / h - cy) / ry * 2.2 + (xs / w - cx) / rx * 1.4 + i * 1.7
        dx += amp * wgt * np.sin(ph); dy += amp * 0.55 * wgt * np.cos(ph)
    return (cv2.remap(rgb, xs + dx, ys + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE),
            cv2.remap(a, xs + dx, ys + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0))

def trace(rgb, a, s, colours=22):
    """A small painting to flat shapes with smooth edges, so it is crisp at any size: a few colours, each region's edge rounded."""
    for _ in range(3):
        rgb = cv2.bilateralFilter(rgb, 9, 45, s * 2.5)
    m = a > 120
    cv2.setRNGSeed(7)
    _, lab, cen = cv2.kmeans(rgb[m].astype(np.float32), colours, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 2, cv2.KMEANS_PP_CENTERS)
    labels = np.full(a.shape, -1, np.int32); labels[m] = lab[:, 0]
    best = np.full(a.shape, -1.0, np.float32); out = np.zeros(a.shape, np.int32)
    for i in range(colours):
        f = cv2.GaussianBlur((labels == i).astype(np.float32), (0, 0), s * 0.55)
        u = f > best; best[u] = f[u]; out[u] = i
    res = cen[out].astype(np.uint8)
    hsv = cv2.cvtColor(res, cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.15, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)

def figure(rel, height, ink=7, flip=False, crop=None, erase=(), warp=None, v=0, traced=False, oval=None):
    """A cut-out at `height` film pixels tall (its painted box), cel-toned, with an ink line `ink` pixels wide."""
    src = load(rel)
    for (x0, y0, x1, y1) in erase:
        src[y0:y1, x0:x1, 3] = 0
    if crop:
        src = src[crop[1]:crop[3], crop[0]:crop[2]]
    src[..., 3] = np.where(clean_alpha(src[..., 3]) > 0, src[..., 3], 0)
    x0, y0, x1, y1 = bbox(src[..., 3])
    src = src[y0:y1, x0:x1]
    if flip:
        src = src[:, ::-1]
    s = height / src.shape[0]
    w, h = int(round(src.shape[1] * s)), int(round(height))
    # (colour is scaled with its alpha held, so no dark fringe comes in from the empty pixels)
    pm = src.astype(np.float32)
    pm[..., :3] *= pm[..., 3:] / 255
    big = cv2.resize(pm, (w, h), interpolation=cv2.INTER_LANCZOS4 if s > 1 else cv2.INTER_AREA)
    a = np.clip(big[..., 3], 0, 255)
    rgb = np.clip(big[..., :3] / np.maximum(a[..., None] / 255, 1e-3), 0, 255).astype(np.uint8)
    if traced:
        rgb = trace(rgb, a, s)
    else:
        if s > 1.05:
            blur = cv2.GaussianBlur(rgb, (0, 0), 1.2 * s)
            rgb = np.clip(rgb.astype(np.float32) * 1.5 - blur.astype(np.float32) * 0.5, 0, 255).astype(np.uint8)
        rgb = cel(rgb)
    if warp:
        rgb, a = flutter(rgb, a, warp, v)
    if oval:  # (one piece cut out of the figure: Kwame's shield)
        cx, cy, rx, ry, deg = oval
        mask = np.zeros(a.shape, np.uint8)
        cv2.ellipse(mask, (int(cx * w), int(cy * h)), (int(rx * w), int(ry * h)), deg, 0, 360, 255, -1)
        a = np.where(mask > 0, a, 0).astype(np.float32)
        x0, y0, x1, y1 = bbox(a)
        rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    pad = ink + 3
    am = cv2.copyMakeBorder(((a > 120) * 255).astype(np.uint8), pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    am = ((cv2.GaussianBlur(am, (0, 0), 1.3) > 127) * 255).astype(np.uint8)
    rgb = cv2.copyMakeBorder(rgb, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * ink + 1, 2 * ink + 1))
    line = cv2.GaussianBlur(cv2.dilate(am, ker), (0, 0), 0.7)
    inner = (cv2.GaussianBlur(am, (0, 0), 0.7) / 255.0)[..., None]
    out = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    out[..., :3] = (rgb * inner).astype(np.uint8)
    out[..., 3] = line
    return out

def save(name, arr):
    Image.fromarray(arr).save(os.path.join(OUT, name + '.png'))
    return arr.shape[1], arr.shape[0]

def silhouette(rel, height, flip=False, crop=None):
    """A pose as a hard white shape: the small showcase poses are only ever shown this way, so they stay crisp at any size."""
    src = load(rel)
    if crop:
        src = src[crop[1]:crop[3], crop[0]:crop[2]]
    a = clean_alpha(src[..., 3])
    x0, y0, x1, y1 = bbox(a)
    a = a[y0:y1, x0:x1]
    if flip:
        a = a[:, ::-1]
    s = height / a.shape[0]
    big = cv2.resize(a, (int(round(a.shape[1] * s)), int(round(height))), interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), max(1.0, s * 0.9))
    hard = np.clip((big.astype(np.float32) - 112) * 8, 0, 255).astype(np.uint8)
    out = np.zeros(hard.shape + (4,), np.uint8)
    out[..., :3] = 255
    out[..., 3] = hard
    return out

def warlord(rel, height, accent, lo=150, hi=215, crop=None, oval=None):
    """A warlord as ink and three flat tones of one colour: black, a dark tone, the colour, and its lightest for the brightest paint.
    The paint is smoothed first, so the lit areas are broad shapes that read on a phone. `crop` (fractions of his box) frames him close;
    `oval` cuts one piece out (the Orc Warlord's axe)."""
    src = load(rel)
    x0, y0, x1, y1 = bbox(src[..., 3])
    src = src[y0:y1, x0:x1]
    if crop:
        hh, ww = src.shape[:2]
        src = src[int(crop[1] * hh):int(crop[3] * hh), int(crop[0] * ww):int(crop[2] * ww)]
    s = height / src.shape[0]
    big = cv2.resize(src, (int(round(src.shape[1] * s)), int(round(height))), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4)
    g = cv2.cvtColor(big[..., :3], cv2.COLOR_RGB2GRAY)
    for _ in range(2):
        g = cv2.bilateralFilter(g, 9, 40, 7)
    g = cv2.GaussianBlur(g, (0, 0), max(1.2, 1.6 * s)).astype(np.float32)
    step = lambda t: cv2.GaussianBlur((g > t).astype(np.float32), (0, 0), 0.7)[..., None]
    acc = np.array(accent, np.float32)
    rgb = acc * 0.30 * step(lo * 0.5) + acc * 0.42 * step(lo) + (acc * 0.28 + 40) * step(hi)
    rgb = np.clip(rgb, 0, 255)
    am = (big[..., 3] > 120).astype(np.uint8) * 255
    if oval:
        cx, cy, rx, ry, deg = oval
        mask = np.zeros(am.shape, np.uint8)
        cv2.ellipse(mask, (int(cx * am.shape[1]), int(cy * am.shape[0])), (int(rx * am.shape[1]), int(ry * am.shape[0])), deg, 0, 360, 255, -1)
        am = np.where(mask > 0, am, 0).astype(np.uint8)
        bx0, by0, bx1, by1 = bbox(am)
        rgb, am = rgb[by0:by1, bx0:bx1], am[by0:by1, bx0:bx1]
    pad = 10
    am = cv2.copyMakeBorder(am, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    rgb = cv2.copyMakeBorder(rgb.astype(np.uint8), pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    am = ((cv2.GaussianBlur(am, (0, 0), 1.2) > 127) * 255).astype(np.uint8)
    # (a rim of his colour round the black, so his shape reads against a dark ground)
    rim = cv2.GaussianBlur(cv2.dilate(am, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))), (0, 0), 0.7)
    inner = (cv2.GaussianBlur(am, (0, 0), 0.7) / 255.0)[..., None]
    out = np.zeros(am.shape + (4,), np.uint8)
    out[..., :3] = (rgb * inner + acc * 0.75 * (1 - inner)).astype(np.uint8)
    out[..., 3] = rim
    return out

def poster(rel, size, tones, crop=None):
    """A painting as a flat poster of a few tones (the keep, under the title)."""
    src = load(rel)[..., :3]
    if crop:
        src = src[crop[1]:crop[3], crop[0]:crop[2]]
    im = cv2.resize(src, size, interpolation=cv2.INTER_AREA)
    for _ in range(3):
        im = cv2.bilateralFilter(im, 9, 50, 9)
    g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    g = cv2.GaussianBlur(g, (0, 0), 0.8)
    edges = np.array([t[0] for t in tones[1:]], np.float32)
    idx = np.zeros(g.shape, np.int32)
    for e in edges:
        idx += (g > e)
    pal = np.array([t[1] for t in tones], np.uint8)
    out = pal[idx]
    out = cv2.GaussianBlur(out, (0, 0), 0.6)
    return np.dstack([out, np.full(g.shape, 255, np.uint8)])

P = lambda k: f'src/art/heroes/{k}-portrait.webp'
C = lambda k: f'art-source/heroes-20/{k}-cutout.png'
U = lambda k: f'art-source/ult-showcase/{k}.png'
F = lambda k: f'src/art/cine/foe-{k}.webp'

# The eight who are called by name: (file, height in film pixels, options).
STARS = {
    'knight': (P('knight'), 1090, {}),
    'samurai': (P('samurai'), 1120, {}),
    'archer': (P('archer'), 1130, {}),
    'lightningMage': (P('lightningMage'), 1090, {}),
    'barbarian': (P('barbarian'), 1080, {}),
    'minotaur': (P('minotaur'), 1000, {}),
    'lancer': (P('lancer'), 1060, {}),
    'kunoichi': (P('kunoichi'), 1090, {}),
    'ninjaMonk': (P('ninjaMonk'), 1040, {}),
    'beastmaster': (P('beastmaster'), 1090, {}),
}
# The roster's burst: many more, a few frames each. (Not Raiden, the five who are not cut-outs, or any with slivers left.)
BURST = ['paladin', 'kitsune', 'wizard', 'gunslinger', 'reaper', 'cleric', 'dreadPirate', 'timeWitch', 'ranger', 'siegeBot',
         'vampireLord', 'gorgon', 'buccaneer', 'dragoon', 'sage', 'mummy', 'seraph', 'tyrant', 'hemomancer', 'banneret']
NEW = {'seraph', 'dragoon'}  # (kept as portraits; the heroes-20 cut-outs are used where the portrait is missing)
# Each star's close shot: where the face is in the cut-out's own box (as fractions), and how tall the whole figure would be.
CLOSE = {
    'knight': (0.50, 0.115, 2050), 'samurai': (0.70, 0.215, 2000), 'archer': (0.46, 0.135, 2100), 'lightningMage': (0.50, 0.175, 2000),
    'barbarian': (0.60, 0.13, 1950), 'minotaur': (0.63, 0.19, 1750), 'lancer': (0.40, 0.17, 2000), 'kunoichi': (0.63, 0.215, 2000),
}
CLOSE_W, CLOSE_H, FACE_X, FACE_Y = 960, 1560, 480, 560

def close(rel, fx, fy, height, warp=None, v=0):
    """The close shot: the same figure cut again at twice the size, framed on the face."""
    f = figure(rel, height, ink=10, warp=warp, v=v)
    pad = 13
    cx, cy = int(pad + fx * (f.shape[1] - 2 * pad)), int(pad + fy * (f.shape[0] - 2 * pad))
    out = np.zeros((CLOSE_H, CLOSE_W, 4), np.uint8)
    x0, y0 = cx - FACE_X, cy - FACE_Y
    sx0, sy0 = max(0, x0), max(0, y0)
    sx1, sy1 = min(f.shape[1], x0 + CLOSE_W), min(f.shape[0], y0 + CLOSE_H)
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = f[sy0:sy1, sx0:sx1]
    return out

POSES = {
    'pose-samurai-draw': (U('samurai-iaido-crouch'), 760, {}),
    'pose-samurai-sheathe': (U('samurai-sheathe'), 900, {}),
    'pose-barbarian-leap': (U('barbarian-mid-air'), 900, {}),
    'pose-lancer-gallop': (U('lancer-gallop'), 620, {}),
    'pose-minotaur-charge': (U('minotaur-charge'), 760, {}),
    'pose-kunoichi-kneel': (U('kunoichi-kneeling-finish'), 760, {}),
}
# The action poses as whole figures, traced: (file, height in film pixels).
POSEFIG = {
    'p-samurai-draw': (U('samurai-iaido-crouch'), 840), 'p-samurai-sheathe': (U('samurai-sheathe'), 1040), 'p-barbarian-leap': (U('barbarian-mid-air'), 920),
    'p-lancer-gallop': (U('lancer-gallop'), 660), 'p-minotaur-charge': (U('minotaur-charge'), 820), 'p-kunoichi-kneel': (U('kunoichi-kneeling-finish'), 860),
    'p-monk-flurry': (U('ninja-monk-flurry'), 800), 'p-beastmaster-horn': (U('beastmaster-horn'), 1060),
}
LORDS = {
    'lichKing': (F('lichKing'), 1180, (150, 225, 255), 78, 165),
    'demonLord': (F('demonLord'), 1180, (255, 70, 40), 58, 140),
    'orcWarlord': (F('orcWarlord'), 1180, (190, 235, 80), 62, 145),
}
# Each warlord close: the part of his box that is framed (fractions), and its height in film pixels. The Lich King's takes in his open hand.
LORD_CLOSE = {'lichKing': ((0.0, 0.0, 1.0, 0.62), 1500), 'demonLord': ((0.0, 0.0, 1.0, 0.5), 1400), 'orcWarlord': ((0.0, 0.0, 1.0, 0.52), 1400)}

def main():
    only = set(sys.argv[1:])
    meta = {}
    def want(n):
        return not only or n in only
    for k, (rel, h, o) in STARS.items():
        if want(k):
            for v in range(VARIANTS): meta[f'{k}~{v}'] = save(f'{k}~{v}', figure(rel, h, warp=FLUTTER[k], v=v, **o))
    for k, (fx, fy, h) in CLOSE.items():
        if want('c-' + k):
            for v in range(VARIANTS): meta[f'c-{k}~{v}'] = save(f'c-{k}~{v}', close(STARS[k][0], fx, fy, h, warp=FLUTTER[k], v=v))
    if want('shield'): meta['shield'] = save('shield', figure(P('knight'), 1090, ink=9, oval=(0.805, 0.445, 0.185, 0.235, 8)))
    for k, (rel, h) in POSEFIG.items():
        if want(k): meta[k] = save(k, figure(rel, h, ink=7, traced=True))
    for k in BURST:
        if want(k): meta['b-' + k] = save('b-' + k, figure(P(k), 880, ink=6))
    for k, (rel, h, o) in POSES.items():
        if want(k): meta[k] = save(k, silhouette(rel, h, **o))
    for k, (rel, h, acc, lo, hi) in LORDS.items():
        if want(k):
            meta[k] = save(k, warlord(rel, h, acc, lo, hi))
            crop, ch = LORD_CLOSE[k]
            meta['L-' + k] = save('L-' + k, warlord(rel, ch, acc, lo, hi, crop=crop))
            if k == 'orcWarlord': meta['axe'] = save('axe', warlord(rel, 1180, acc, lo, hi, oval=(0.70, 0.74, 0.22, 0.2, 20)))
            meta['s-' + k] = save('s-' + k, silhouette(rel, 700))
    if want('keep'):
        tones = [(0, (16, 12, 34)), (0.11, (52, 32, 96)), (0.22, (150, 50, 92)), (0.36, (240, 110, 50)), (0.55, (255, 200, 70)), (0.8, (255, 244, 214))]
        keep = poster('src/art/cine/key-last-keep.webp', (1024, 1024), tones, crop=(0, 60, 1024, 1084))
        for v in range(VARIANTS):
            rgb, _ = flutter(keep[..., :3].copy(), keep[..., 3].copy(), [(0.09, 0.52, 0.07, 0.12), (0.72, 0.8, 0.03, 0.05)], v)
            meta[f'keep~{v}'] = save(f'keep~{v}', np.dstack([rgb, keep[..., 3]]))
    p = os.path.join(OUT, 'meta.json')
    old = json.load(open(p)) if os.path.exists(p) else {}
    old.update(meta)
    json.dump(old, open(p, 'w'), indent=1)
    print(len(meta), 'pictures in', OUT)

main()
