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

def figure(rel, height, ink=7, flip=False, crop=None, erase=()):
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
    if s > 1.05:
        blur = cv2.GaussianBlur(rgb, (0, 0), 1.2 * s)
        rgb = np.clip(rgb.astype(np.float32) * 1.5 - blur.astype(np.float32) * 0.5, 0, 255).astype(np.uint8)
    rgb = cel(rgb)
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

def warlord(rel, height, accent, lo=150, hi=215):
    """A warlord as ink: black, with only his brightest paint kept, in one colour."""
    src = load(rel)
    x0, y0, x1, y1 = bbox(src[..., 3])
    src = src[y0:y1, x0:x1]
    s = height / src.shape[0]
    big = cv2.resize(src, (int(round(src.shape[1] * s)), int(round(height))), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4)
    g = cv2.cvtColor(big[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
    g = cv2.bilateralFilter(g, 7, 30, 5)
    mid = np.clip((g - lo * 0.55) * 6, 0, 255) / 255      # a dim second tone
    top = np.clip((g - lo) / (hi - lo), 0, 1)
    top = (top > 0.25).astype(np.float32) * 0.55 + (top > 0.7).astype(np.float32) * 0.45
    top = cv2.GaussianBlur(top, (0, 0), 0.6)
    acc = np.array(accent, np.float32)
    rgb = acc[None, None, :] * (mid[..., None] * 0.16 + top[..., None] * 0.84)
    rgb = np.clip(rgb + (top[..., None] > 0.8) * 60, 0, 255)
    a = ((cv2.GaussianBlur(((big[..., 3] > 120) * 255).astype(np.uint8), (0, 0), 1.2) > 127) * 255).astype(np.uint8)
    a = cv2.GaussianBlur(a, (0, 0), 0.7)
    out = np.zeros(big.shape[:2] + (4,), np.uint8)
    out[..., :3] = rgb.astype(np.uint8)
    out[..., 3] = a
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
}
# The roster's burst: many more, a few frames each. (Not Raiden, the five who are not cut-outs, or any with slivers left.)
BURST = ['paladin', 'kitsune', 'wizard', 'gunslinger', 'reaper', 'druid', 'werewolf', 'cleric', 'dreadPirate', 'timeWitch',
         'ranger', 'siegeBot', 'priestess', 'vampireLord', 'gorgon', 'ninjaMonk', 'dragoon', 'sage', 'mummy', 'seraph',
         'buccaneer', 'tyrant', 'beastmaster', 'arcBlade']
NEW = {'seraph', 'dragoon'}  # (kept as portraits; the heroes-20 cut-outs are used where the portrait is missing)
# Each star's close shot: where the face is in the cut-out's own box (as fractions), and how tall the whole figure would be.
CLOSE = {
    'knight': (0.50, 0.115, 2050), 'samurai': (0.70, 0.215, 2000), 'archer': (0.46, 0.135, 2100), 'lightningMage': (0.50, 0.175, 2000),
    'barbarian': (0.60, 0.13, 1950), 'minotaur': (0.63, 0.19, 1750), 'lancer': (0.40, 0.17, 2000), 'kunoichi': (0.63, 0.215, 2000),
}
CLOSE_W, CLOSE_H, FACE_X, FACE_Y = 960, 1560, 480, 560

def close(rel, fx, fy, height):
    """The close shot: the same figure cut again at twice the size, framed on the face."""
    f = figure(rel, height, ink=10)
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
LORDS = {
    'lichKing': (F('lichKing'), 1180, (150, 225, 255), 100, 185),
    'demonLord': (F('demonLord'), 1180, (255, 70, 40), 82, 170),
    'orcWarlord': (F('orcWarlord'), 1180, (190, 235, 80), 88, 175),
}

def main():
    only = set(sys.argv[1:])
    meta = {}
    def want(n):
        return not only or n in only
    for k, (rel, h, o) in STARS.items():
        if want(k): meta[k] = save(k, figure(rel, h, **o))
    for k, (fx, fy, h) in CLOSE.items():
        if want('c-' + k): meta['c-' + k] = save('c-' + k, close(STARS[k][0], fx, fy, h))
    for k in BURST:
        if want(k): meta['b-' + k] = save('b-' + k, figure(P(k), 880, ink=6))
    for k, (rel, h, o) in POSES.items():
        if want(k): meta[k] = save(k, silhouette(rel, h, **o))
    for k, (rel, h, acc, lo, hi) in LORDS.items():
        if want(k):
            meta[k] = save(k, warlord(rel, h, acc, lo, hi))
            meta['s-' + k] = save('s-' + k, silhouette(rel, 700))
    if want('keep'):
        tones = [(0, (16, 12, 34)), (0.11, (52, 32, 96)), (0.22, (150, 50, 92)), (0.36, (240, 110, 50)), (0.55, (255, 200, 70)), (0.8, (255, 244, 214))]
        meta['keep'] = save('keep', poster('src/art/cine/key-last-keep.webp', (1024, 1024), tones, crop=(0, 60, 1024, 1084)))
    p = os.path.join(OUT, 'meta.json')
    old = json.load(open(p)) if os.path.exists(p) else {}
    old.update(meta)
    json.dump(old, open(p, 'w'), indent=1)
    print(len(meta), 'pictures in', OUT)

main()
