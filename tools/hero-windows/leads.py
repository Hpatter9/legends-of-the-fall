# HERO-WINDOWS (docs/notes/hero-windows.md): the leading of every hero's window, made from the painting the game already ships.
#   python3 tools/hero-windows/leads.py [--marks] [kinds...]        (needs opencv, numpy, scipy, scikit-image)
# For each hero's two paintings (`heroes/<kind>-portrait.webp` and `heroes/awakened-<kind>.webp`):
#   - the figure is cut into panes along its own edges of colour (a cloak, a plate of armour, a sleeve), as a glazier would cut it. The face is
#     always one whole pane, so no lead crosses an eye or a mouth (checked here, and by test/hero-windows.test.ts from the data written);
#   - written as one small grey picture, `src/art/hero-windows/<kind>[-awakened].webp`, two halves side by side: how far each point is
#     from the nearest lead (so the line is sharp at any size), and each pane's own shade;
#   - the glass round the hero is its class's colour, moved in hue or value where the hero's own colours sit too near it.
# The colours and the figure's light go to `src/heroWindowsData.ts`. The page draws the window from these (`src/render/glassGl.ts`).
import cv2, glob, json, os, re, subprocess, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy import ndimage as ndi
from skimage.segmentation import slic

# (`--marks`: only the colours and places in the data again, the leading left as it is)
MARKS = '--marks' in sys.argv
OUT = 'src/art/hero-windows'
DATA = 'src/heroWindowsData.ts'
SCALE = .5          # the lead picture's size against its painting
REACH = 14.         # the farthest a lead is felt, in painting px (white in the picture)
QUALITY = 58
# A class's glass: the middle panes' hue (degrees), saturation and value. (The heart of the light and the rim are made from it.)
GLASS = dict(guardian=(216, .74, .80), bulwark=(28, .74, .68), blade=(2, .78, .72), marksman=(148, .66, .56), gunner=(40, .84, .78),
             caster=(278, .68, .74), arcanist=(204, .72, .84), support=(44, .70, .82), beast=(22, .84, .80), assassin=(256, .60, .70),
             trickster=(330, .68, .74), warden=(162, .62, .62), vanguard=(196, .74, .70))

def faces():
    out = {}
    for k, a, b in re.findall(r'^  (\w+): \{ art: \[([^\]]+)\], awakened: \[([^\]]+)\] \}', open('src/heroFaceRules.ts').read(), re.M):
        out[k] = [tuple(map(float, x.split(','))) for x in (a, b)]
    return out

# Where a face's own pane needs another size or place than its square in `HUD_FACES` gives (cx, cy, half width, half height: shares of the
# painting's width; found by eye on the contact sheets). Keyed '<kind>' or '<kind>-awakened'.
FACE = json.load(open('tools/hero-windows/faces.json')) if os.path.exists('tools/hero-windows/faces.json') else {}

def hsv(h, s, v):
    c = cv2.cvtColor(np.float32([[[h % 360, min(1, s), min(1, v)]]]), cv2.COLOR_HSV2RGB)[0, 0]
    return c
def lab(rgb):
    return cv2.cvtColor(np.float32(rgb).reshape(1, -1, 3), cv2.COLOR_RGB2LAB)[0]
hexs = lambda c: ''.join('%02x' % int(round(float(x) * 255)) for x in np.clip(c, 0, 1))

def join(seg, L, pane):
    """Neighbouring pieces of one colour made one pane, the likest first, up to a size; and the slivers taken in by whichever is nearest in colour."""
    n = seg.max() + 1; area = np.bincount(seg.ravel(), minlength=n).astype(float); mean = np.stack([np.bincount(seg.ravel(), L[:, :, c].ravel(), n) for c in range(3)], 1) / np.maximum(area, 1)[:, None]
    near = [set() for _ in range(n)]
    for u, v in ((seg[:, 1:], seg[:, :-1]), (seg[1:], seg[:-1])):
        m = (u != v) & (u > 0) & (v > 0)
        for i, j in set(zip(u[m].tolist(), v[m].tolist())): near[i].add(j); near[j].add(i)
    to = np.arange(n); live = area > 0; live[0] = False; most, least = 6.5 * pane ** 2, .42 * pane ** 2
    while True:
        best = None
        for i in np.where(live)[0]:
            for j in near[i]:
                if j <= i and area[i] >= least and area[j] >= least: continue
                d = np.linalg.norm(mean[i] - mean[j]); small = min(area[i], area[j]) < least
                if small: d = d * .35 - 6
                elif area[i] + area[j] > most or d > 15: continue
                else: d += 9 * (area[i] + area[j]) / most
                if best is None or d < best[0]: best = (d, i, j)
        if best is None: break
        _, i, j = best; mean[i] = (mean[i] * area[i] + mean[j] * area[j]) / (area[i] + area[j]); area[i] += area[j]; live[j] = False; to[to == j] = i
        near[i] = (near[i] | near[j]) - {i, j}
        for k in near[j]: near[k].discard(j); near[k].add(i) if k != i else None
        near[j] = set()
    return to[seg]

def marks(p, a, rgb, cx, cy, face, cls):
    """What a window needs to know of a painting beside its leading: its light, its glass, and where its figure ends (its box, in shares of the
    painting, and the sides where the painting itself cuts it off: a straight run down the figure's edge, never to be seen in a window)."""
    H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W]
    # The figure's light (its mean brightness), and its glass: the class's colour, moved where the hero's own rim of colour melts into it
    f = rgb[a].astype('float32') / 255; lum = float(np.percentile(f.max(1), 60))
    near = a & (ndi.distance_transform_edt(a) < W * .09) & (yy < (cy + face[2] * 2.2) * W) & (np.abs(xx - cx * W) < face[2] * 1.5 * W)
    c = rgb[near].astype('float32') / 255; c = c[(c.max(1) > .22)]
    if len(c) < 50: c = f
    cl = lab(np.clip(c[:: max(1, len(c) // 3000)] * 1.15, 0, 1)); h, s, v = GLASS[cls]; bestc = None
    for dh in (0, -9, 9, -16, 16):
        for tone, (ks, kv, cost0) in dict(own=(1, 1, 0), pale=(.50, 0, .07), deep=(1.06, .52, .05)).items():
            # (a yellow gone green, or a yellow gone dark, is olive: never glass here)
            if 48 < h + dh < 100: continue
            g = (h + dh - (8 if tone == 'deep' and 30 < h < 60 else 0), s * ks, v * kv if kv else .93); rgbg = hsv(*g); dE = np.linalg.norm((cl - lab(rgbg)) * (.9, 1, 1), axis=1)
            melt = float((dE < 34).mean()); cost = melt + abs(dh) * .006 + cost0
            if bestc is None or cost < bestc[0]: bestc = (cost, melt, dh, tone, g)
    _, melt, dh, dv, (h, s, v) = bestc
    heart, mid, rim = hsv(h - 6 if 30 < h < 200 else h + 6, s * .42, min(1, v * 1.35 + .12)), hsv(h, s, v), hsv(h - 12 if 20 < h < 60 else h + 6, min(1, s * 1.15 + .04), v * (.46 if dv != 'deep' else .6))
    ys, xs = np.where(a); cut = ''
    for side, at in (('l', a.argmax(1)), ('r', W - 1 - a[:, ::-1].argmax(1))):
        if np.bincount(at[a.any(1)] // 2).max() > H * .14 and a.shape == p.shape[:2]: cut += side
    box = [round(float(x), 3) for x in (xs.min() / W, ys.min() / H, (xs.max() + 1) / W, (ys.max() + 1) / H)]
    return dict(glass=[hexs(heart), hexs(mid), hexs(rim)], lum=round(lum, 2), melt=round(melt, 2)), box, cut, (dh, dv)

def one(job):
    kind, awake, face, cls = job
    name = kind + ('-awakened' if awake else '')
    p = cv2.imread(f'src/art/heroes/awakened-{kind}.webp' if awake else f'src/art/heroes/{kind}-portrait.webp', cv2.IMREAD_UNCHANGED)
    whole = p.shape[2] == 3
    if whole: p = np.dstack([p, np.full(p.shape[:2], 255, 'uint8')])
    H, W = p.shape[:2]
    a = p[:, :, 3] > 110
    # (loose crumbs of the cut-out are not leaded)
    lb, n = ndi.label(a)
    if n > 1:
        size = ndi.sum(a, lb, range(1, n + 1)); a = np.isin(lb, 1 + np.where(size > max(60, size.max() * .002))[0])
    rgb = p[:, :, :3][:, :, ::-1].copy(); sm = p[:, :, :3].copy()
    for _ in range(3): sm = cv2.bilateralFilter(sm, 9, 45, 8)
    L = cv2.cvtColor(sm.astype('float32') / 255, cv2.COLOR_BGR2LAB)
    cx, cy, rx, ry = FACE.get(name) or (face[0], face[1] * H / W, face[2] * .33, face[2] * .39)
    if MARKS:
        m, box, cut, mv = marks(p, a, rgb, cx, cy, face, cls)
        return name, dict(m, face=[round(float(x), 3) for x in (cx, cy, rx, ry)], size=[W, H], whole=whole, box=box, cut='' if whole else cut), 0, os.path.getsize(f'{OUT}/{name}.webp'), mv
    pane = max(34., W * min(.42, max(.21, face[2])) * .27)            # the least pane, a quarter of the head across
    if whole: pane *= 1.2
    seg = slic(L, n_segments=max(20, int(a.sum() / pane ** 2)), compactness=5, mask=a, start_label=1, channel_axis=2, convert2lab=False, enforce_connectivity=True)
    seg = join(seg, L, pane)
    # (the face, one pane: every piece mostly inside its oval, and the oval itself)
    yy, xx = np.mgrid[0:H, 0:W]; q = np.hypot((xx - cx * W) / (rx * W), (yy - cy * W) / (ry * W)); oval = q < 1
    ids = np.arange(1, seg.max() + 1); share = ndi.mean(q < 1.12, seg, ids); seg[np.isin(seg, ids[share > .62])] = 1; seg[oval & a] = 1
    # (borders drawn smooth, as cut glass is: each pane's softened mask, the strongest wins)
    best = np.full((H, W), -1., 'float32'); lab2 = np.zeros((H, W), 'int32')
    for i in np.unique(seg[seg > 0]):
        ys, xs = np.where(seg == i); m = 24; y0, y1, x0, x1 = max(0, ys.min() - m), min(H, ys.max() + m), max(0, xs.min() - m), min(W, xs.max() + m)
        s = cv2.GaussianBlur((seg[y0:y1, x0:x1] == i).astype('float32'), (0, 0), 5.5); t = s > best[y0:y1, x0:x1]
        best[y0:y1, x0:x1][t] = s[t]; lab2[y0:y1, x0:x1][t] = i
    lab2[~a] = 0
    e = np.zeros((H, W), bool)
    d = lab2[:, 1:] != lab2[:, :-1]; e[:, 1:] |= d; e[:, :-1] |= d; d = lab2[1:] != lab2[:-1]; e[1:] |= d; e[:-1] |= d
    # (no lead inside the oval but the silhouette's own)
    inner = (q < .97) & (ndi.distance_transform_edt(a) > 3); e &= ~inner
    dist = ndi.distance_transform_edt(~e)
    cross = int((e & (q < .9) & (ndi.distance_transform_edt(a) > 5)).sum())
    r = np.random.default_rng(sum(map(ord, name)) * 7 + 3); shade = r.uniform(.25, .75, lab2.max() + 1); shade[1] = .5; shade[0] = .5
    w2, h2 = int(W * SCALE), int(H * SCALE)
    A = cv2.resize(np.clip(dist / REACH, 0, 1).astype('float32'), (w2, h2), interpolation=cv2.INTER_AREA)
    B = cv2.resize(shade[lab2].astype('float32'), (w2, h2), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/{name}.webp', (np.hstack([A, B]) * 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, QUALITY])
    m, box, cut, mv = marks(p, a, rgb, cx, cy, face, cls)
    return name, dict(m, face=[round(float(x), 3) for x in (cx, cy, rx, ry)], size=[W, H], whole=whole, box=box, cut='' if whole else cut), cross, os.path.getsize(f'{OUT}/{name}.webp'), mv

if __name__ == '__main__':
    F = faces()
    cls = json.loads(subprocess.check_output(['node', 'tools/hero-windows/classes.mjs']))
    want = [a for a in sys.argv[1:] if a != '--marks'] or list(cls)
    os.makedirs(OUT, exist_ok=True)
    old = {}
    if os.path.exists(DATA): old = json.loads(re.search(r'= (\{.*\});', open(DATA).read(), re.S).group(1))
    with ProcessPoolExecutor(4) as ex: got = list(ex.map(one, [(k, aw, F[k][aw], cls[k]) for k in want for aw in (0, 1)]))
    for n, d, cross, size, mv in got:
        old[n] = d
        if cross or d['melt'] > .25: print(n, 'lead px in the face', cross, 'melt', d['melt'], mv)
    lines = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(old[k])}' for k in sorted(old))
    open(DATA, 'w').write("// HERO-WINDOWS: written by tools/hero-windows/leads.py from the heroes' paintings; do not edit by hand. For each painting ('<kind>', and\n// '<kind>-awakened'): its glass (the heart of the light, the middle panes, the rim), how bright the figure is, how much of its rim still sits\n// near the glass's colour, its face's pane (its middle and half sizes, in shares of the painting's width), the painting's size, and whether\n// the painting fills its frame (the five old legends: the whole picture is the glass), its figure's box (left, top, right, bottom, in shares of the painting), and the\n// sides ('l', 'r') where the painting itself cuts the figure off.\nexport const WINDOW_DATA: Record<string, { glass: string[]; lum: number; melt: number; face: number[]; size: number[]; whole: boolean; box: number[]; cut: string }> = {\n" + lines + '\n};\n')
    print(len(got), 'windows', sum(g[3] for g in got) // 1024, 'KB')
