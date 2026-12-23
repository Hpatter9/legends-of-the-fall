"""EIDOLON-CALLS 5: the puppets of Aurelan's three window films (docs/notes/eidolon-calls-5.md), cut as `prep_dawn.py` cuts his others: black paper, and only what burns in his paintings shining through.
`lion-morph`: his head from rest to the roar, eight pictures; `lion-glass`: him leaded in coloured glass; `foe-*`: the host, each burning away from its edges in, eight pictures.
    python3 tools/eidolon-shadow/prep_rose.py        (after prep_dawn.py, dawn/cards.py, dawn/paint.py and dawn/parts.py)"""
import json, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
from skimage.segmentation import slic, find_boundaries
HERE = os.path.dirname(os.path.abspath(__file__)); DW, OUT = os.path.join(HERE, 'dawn/work'), os.path.join(HERE, 'work'); sat = lambda x: np.clip(x, 0, 1); N = 1536
rd = lambda f: np.asarray(Image.open(os.path.join(DW, f + '.png')).convert('RGB'), float) / 255
save = lambda rgb, a, n: Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255).round().astype('u1'), 'RGBA').save(os.path.join(OUT, n + '.png'))
def light(v):          # (as prep_dawn's: gold where it is brightest, rose wherever it is, white for the eyes)
    r, g, b = [v[..., i] * 255 for i in range(3)]; lum = 0.3 * r + 0.59 * g + 0.11 * b
    return np.maximum(np.maximum((sat((lum - 150) / 65) * sat((r - b - 20) / 80)) ** 1.3, sat((r - g - 95) / 60) * sat((b - 70) / 60) * sat((r - 170) / 50)), sat((lum - 225) / 22))
# ---- his head, from rest to the roar -------------------------------------------------------------------------------------------------------------------------------------
M = json.load(open(os.path.join(DW, 'parts.json')))['morph']; G = M['G']; gu, gv = np.meshgrid(np.arange(G + 1) / G, np.arange(G + 1) / G); ident = np.stack([gu, gv], -1); grid = {k: np.array(M[k]).reshape(G + 1, G + 1, 2) * [1, -1] + [0, 1] for k in ('rest', 'jaw', 'roar0', 'roar1')}
def inverse(pos):      # (where each point of the picture comes from, for a mesh whose corners have gone to `pos`)
    src = np.full((N, N, 2), -1, np.float32); P = pos * N; Q = ident * N
    for j in range(G):
        for i in range(G):
            for t in (((0, 0), (0, 1), (1, 0)), ((0, 1), (1, 1), (1, 0))):
                p = np.float32([P[j + a, i + b] for a, b in t]); q = np.float32([Q[j + a, i + b] for a, b in t]); x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int) + 1; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, N), min(y1, N)
                if x1 <= x0 or y1 <= y0: continue
                A = cv2.getAffineTransform(p, q); yy, xx = np.mgrid[y0:y1, x0:x1]; e = [(p[(k + 1) % 3] - p[k], p[k]) for k in range(3)]; s = [d[0] * (yy - o[1]) - d[1] * (xx - o[0]) for d, o in e]; m = np.all([c >= -0.5 for c in s], 0) | np.all([c <= 0.5 for c in s], 0); src[y0:y1, x0:x1][m] = np.stack([A[0, 0] * xx + A[0, 1] * yy + A[0, 2], A[1, 0] * xx + A[1, 1] * yy + A[1, 2]], -1)[m]
    return src
warp = lambda im, s: cv2.remap(im.astype(np.float32), s[..., 0], s[..., 1], cv2.INTER_LINEAR, borderValue=0)
R = {n: [rd(f'paint-{n}-{f}') for f in ('rgb', 'm1', 'm2', 'ray')] for n in ('rest', 'leap')}; F = 8; paper, lit = Image.new('RGBA', (N * F, N)), Image.new('RGBA', (N * F, N)); eyes = []
rest, leap = R['rest'], R['leap']; ra, la = rest[1][..., 0], leap[1][..., 0]; head = {'rest': sat(rest[1][..., 1] * 1.6 + rest[2][..., 0] * 5) * ra, 'leap': sat(leap[1][..., 1] * 1.6 + leap[2][..., 0] * 5) * np.maximum(la, sat(leap[2][..., 0] * 5))}
mouth = sat((leap[2][..., 0] - 0.7) * 6); L = leap[0] @ np.array([0.3, 0.55, 0.15]); tooth = nd.gaussian_filter((np.minimum(leap[0][..., 1], leap[0][..., 2] * 1.5) > 0.50).astype(float), 1.2); hole = nd.gaussian_filter(mouth, 1.5) * (1 - sat(tooth * 1.8)) * sat(1.3 - 0.9 * (L < 0.10)); yy, xx = np.mgrid[0:N, 0:N]; deep = np.exp(-(((xx / N - 0.758) / 0.045) ** 2 + ((yy / N - 0.325) / 0.055) ** 2)); fire = np.dstack([np.ones((N, N)), 0.38 + 0.55 * deep, 0.06 + 0.55 * deep ** 2]); ray = [np.maximum(q[3] - 0.04, 0) for q in (rest, leap)]
for f in range(F):
    m = f / (F - 1); s = inverse(ident + (grid['rest'] - ident) * m); q = inverse(grid['roar0'] + (grid['roar1'] - grid['roar0']) * m); b = sat((m - 0.15) / 0.55); b = b * b * (3 - 2 * b)
    a = np.maximum(np.maximum(warp(head['rest'], s) * (1 if m < 0.6 else 0), warp(head['leap'], q)), ra * (yy > 0.60 * N)); a = sat(nd.gaussian_filter(a, 1.4) * 4 - 1.5)
    kr, kl = warp(light(rest[0]) * head['rest'], s) * (1 - b), warp(light(leap[0]) * head['leap'] * (1 - mouth), q) * b; o = warp(hole, q) * sat(m * 1.5); body = light(rest[0]) * ra * (1 - head['rest']) * (yy > 0.6 * N); k = np.maximum(np.maximum(kr, kl), body); rgb = (warp(rest[0], s) * kr[..., None] + warp(leap[0], q) * kl[..., None] + rest[0] * body[..., None]) / np.maximum(kr + kl + body, 1e-3)[..., None]
    rgb = rgb * (1 - o[..., None]) + warp(fire, q) * o[..., None]; k = np.maximum(k * (1 - warp(mouth, q)), o * 0.95) * a; c = warp(ray[0], s) * (1 - b) + warp(ray[1], q) * b; ck = c.max(2) * (1 - a) * sat(yy / N / 0.13) ** 1.5 * sat((1 - xx / N) / 0.12) ** 1.5; rgb = np.where((ck > k)[..., None], c / np.maximum(c.max(2), 1e-3)[..., None], rgb); k = np.maximum(k, ck)
    J = lambda r_, l_: Image.fromarray((np.dstack([r_, l_]).clip(0, 1) * 255).round().astype('u1'), 'RGBA'); paper.paste(J(np.zeros((N, N, 3)), a), (f * N, 0)); lit.paste(J(rgb, k), (f * N, 0)); g = ident + (grid['rest'] - ident) * m; eyes.append([[round(float(v), 4) for v in cv2.remap(g.astype(np.float32), np.float32([[x / 1024 * G]]), np.float32([[y / 1024 * G]]), cv2.INTER_LINEAR)[0, 0]] for x, y in ((683, 312), (814, 323))])
paper.save(os.path.join(OUT, 'lion-morph.png')); lit.save(os.path.join(OUT, 'lion-morph-light.png')); json.dump(eyes, open(os.path.join(OUT, 'lion-morph.json'), 'w'))
# ---- him, leaded in coloured glass ---------------------------------------------------------------------------------------------------------------------------------------
rgb = leap[0]; ins = nd.binary_opening((la > 0.5) | (mouth > 0.5), iterations=3); sm_ = np.dstack([nd.gaussian_filter(rgb[..., i], 5) for i in range(3)]); lab = slic(sm_, n_segments=210, compactness=7, sigma=2, mask=ins, start_label=1); n = lab.max() + 1; mean = np.stack([nd.mean(rgb[..., i], lab, range(n)) for i in range(3)], -1)
hsv = cv2.cvtColor(np.float32(mean)[None], cv2.COLOR_RGB2HSV)[0]; hsv[:, 1] = np.clip(hsv[:, 1] * 1.05, 0, 0.92); hsv[:, 2] = np.clip(hsv[:, 2] ** 0.75 * 1.12, 0.18, 1); mean = cv2.cvtColor(hsv[None], cv2.COLOR_HSV2RGB)[0]
# (big pieces, their edges drawn smooth; the lead between them; a wider lead all round him)
best, smooth = np.zeros((N, N)), np.zeros((N, N), int)
for i in range(1, n):
    ys, xs = np.nonzero(lab == i)
    if len(ys) < 60: continue
    y0, y1, x0, x1 = max(ys.min() - 24, 0), ys.max() + 24, max(xs.min() - 24, 0), xs.max() + 24; g = nd.gaussian_filter((lab[y0:y1, x0:x1] == i).astype(float), 6); w = g > best[y0:y1, x0:x1]; best[y0:y1, x0:x1][w] = g[w]; smooth[y0:y1, x0:x1][w] = i
smooth[~ins] = 0; edge = find_boundaries(smooth, mode='thick'); d = nd.distance_transform_edt(~edge); lead = sat((d - 3.2) / 2.0); col = mean[smooth] * (0.80 + 0.35 * (rgb @ np.array([0.3, 0.55, 0.15]))[..., None]); al = sat(nd.gaussian_filter(nd.binary_dilation(ins, iterations=7).astype(float), 1.5) * 3 - 1); save(col * lead[..., None] * ins[..., None], al, 'lion-glass')
# ---- the host, and how each burns -----------------------------------------------------------------------------------------------------------------------------------------
rng = np.random.default_rng(3)
for name in ('skeleton', 'orcGrunt', 'boneCaptain', 'hellImp', 'orcWarlord'):
    im = Image.open(os.path.join(DW, f'card-{name}.png')).convert('RGBA'); h = 480; w = round(im.width * h / im.height); a = np.asarray(im.resize((w, h), Image.LANCZOS).getchannel('A'), float) / 255; a = np.pad(a, ((0, 0), ((h - w) // 2, h - w - (h - w) // 2))) if w < h else a[:, :h]; a = sat(nd.gaussian_filter(a, 1.6) * 5 - 2); d = nd.distance_transform_edt(a > 0.5); nz = sum(nd.zoom(rng.random((k, k)), h / k, order=3)[:h, :h] * v for k, v in ((7, 0.5), (16, 0.3), (40, 0.2))); f_ = d / d.max() * 0.75 + nz * 0.55; f_ = (f_ - f_[a > 0.5].min()) / np.ptp(f_[a > 0.5]); P, Q = Image.new('RGBA', (h * 8, h)), Image.new('RGBA', (h * 8, h))
    for i in range(8):
        u = (i / 7) ** 1.15 * 1.03; k = sat((f_ - u) * 40) if i else 1; e = a * sat(1 - np.abs(f_ - u - 0.012) / 0.045) * (i > 0); P.paste(Image.fromarray((np.dstack([np.zeros((h, h, 3)), a * k]) * 255).astype('u1'), 'RGBA'), (i * h, 0)); Q.paste(Image.fromarray((np.dstack([np.ones((h, h)), 0.45 + 0.4 * e, 0.10 + 0.4 * e ** 3, e]) * 255).astype('u1'), 'RGBA'), (i * h, 0))
    P.save(os.path.join(OUT, f'foe-{name}.png')); Q.save(os.path.join(OUT, f'foe-{name}-light.png'))
print('eyes', eyes[0], eyes[-1])
