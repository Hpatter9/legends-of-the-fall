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
mouth = sat((leap[2][..., 0] - 0.7) * 6); L = leap[0] @ np.array([0.3, 0.55, 0.15]); T_ = np.zeros((N, N), np.uint8)       # (one clean shape of fire, and his teeth plain black before it)
for t_ in (((756, 268), (778, 270), (766, 303)), ((779, 270), (787, 269), (783, 281)), ((789, 269), (797, 270), (793, 281)), ((799, 271), (823, 279), (811, 312)), ((733, 374), (754, 377), (744, 337)), ((757, 380), (764, 382), (761, 369)), ((767, 383), (774, 383), (771, 371)), ((777, 383), (797, 372), (788, 344))): cv2.fillPoly(T_, [np.int32(np.array(t_) * N / 1024)], 1)
hole = sat(nd.gaussian_filter(nd.binary_closing(mouth > 0.5, iterations=6).astype(float), 9) * 6 - 2.5) * (1 - nd.gaussian_filter(T_.astype(float), 1.2)); yy, xx = np.mgrid[0:N, 0:N]; deep = np.exp(-(((xx / N - 0.758) / 0.045) ** 2 + ((yy / N - 0.325) / 0.055) ** 2)); fire = np.dstack([np.ones((N, N)), 0.38 + 0.55 * deep, 0.06 + 0.55 * deep ** 2]); ray = [np.maximum(q[3] - 0.04, 0) for q in (rest, leap)]
# (the edge of the mane, cut into pointed locks: smooth underneath, and each lock swept back from the brow)
ha = sat(nd.gaussian_filter(nd.binary_opening(nd.binary_closing(head['rest'] > 0.5, iterations=22), iterations=14).astype(float), 5) * 3 - 1); head['leap'] = np.minimum(head['leap'], nd.gaussian_filter(nd.binary_opening(head['leap'] > 0.5, iterations=20).astype(float), 3) * 1.4 + (xx < 0.42 * N)); keep = (xx < 0.36 * N) | (yy > 0.52 * N); head['rest'] = np.where(keep, head['rest'], ha); locks, locklit = np.zeros((N, N), np.uint8), np.zeros((N, N), np.uint8); r_ = np.random.default_rng(11)
cn = max(cv2.findContours((ha > 0.5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float); cs = np.stack([nd.gaussian_filter1d(cn[:, i], 14, mode='wrap') for i in (0, 1)], -1); tg = np.gradient(cs, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None] + 1e-6; nm = np.stack([tg[:, 1], -tg[:, 0]], -1); mid_ = cs.mean(0); nm *= np.sign(((cs - mid_) * nm).sum(1))[:, None]; brow = np.argmin(np.hypot(*(cs - np.array([0.815, 0.185]) * N).T)); i = 0
while i < len(cs):
    p = cs[i]; i += int(r_.integers(20, 34))
    if p[0] < 0.30 * N or p[1] > 0.56 * N: continue
    off = (i - brow + len(cs) // 2) % len(cs) - len(cs) // 2; t_ = tg[min(i, len(cs) - 1)] * (1 if off > 0 else -1); k_ = min(1, abs(off) / 200); ln = r_.uniform(26, 74) * (0.55 + 0.45 * k_); d1 = nm[min(i, len(cs) - 1)] * 0.85 + t_ * (0.25 + 0.35 * k_); d1 /= np.linalg.norm(d1); d2 = d1 * 0.05 + t_ * 1.0; d2 /= np.linalg.norm(d2); w_ = r_.uniform(17, 27); sd = np.array([-d1[1], d1[0]]); b0 = p - d1 * 26; us = np.linspace(0, 1, 9); ax = [b0 + d1 * 26 * u * 2 + d1 * ln * u * (1 - 0.5 * u) + d2 * ln * 0.95 * u * u for u in us]
    for im_, q_ in ((locks, 1.0),) + (((locklit, 0.45),) if r_.random() < 0.0 else ()): cv2.fillPoly(im_, [np.int32([a_ + sd * w_ * q_ * (1 - u) ** 0.8 for a_, u in zip(ax, us)] + [a_ - sd * w_ * q_ * (1 - u) ** 0.8 for a_, u in zip(ax[::-1], us[::-1])])], 1)
locks, locklit = [nd.gaussian_filter(v.astype(float), 1.0) for v in (locks, locklit)]
for f in range(F):
    m = f / (F - 1); s = inverse(ident + (grid['rest'] - ident) * m); q = inverse(grid['roar0'] + (grid['roar1'] - grid['roar0']) * m); b = sat((m - 0.15) / 0.55); b = b * b * (3 - 2 * b)
    a = np.maximum(np.maximum(warp(head['rest'], s) * (1 if m < 0.6 else 0), warp(head['leap'], q)), ra * (yy > 0.60 * N)); a = np.maximum(a, warp(locks, s)); a = np.maximum(a, nd.binary_fill_holes(nd.binary_closing(a > 0.5, iterations=4)) * 1.0); lab_, n_ = nd.label(a > 0.4); a = a * nd.binary_dilation(lab_ == 1 + int(np.argmax(nd.sum(a > 0.4, lab_, range(1, n_ + 1)))), iterations=3); a = sat(nd.gaussian_filter(a, 1.4) * 4 - 1.5)
    kr, kl = warp(light(rest[0]) * head['rest'], s) * (1 - b), warp(light(leap[0]) * head['leap'] * (1 - mouth), q) * b; o = warp(hole, q) * sat(m * 1.5); body = light(rest[0]) * ra * (1 - head['rest']) * (yy > 0.6 * N); k = np.maximum(np.maximum(kr, kl), body); rgb = (warp(rest[0], s) * kr[..., None] + warp(leap[0], q) * kl[..., None] + rest[0] * body[..., None]) / np.maximum(kr + kl + body, 1e-3)[..., None]
    rgb = rgb * (1 - o[..., None]) + warp(fire, q) * o[..., None]; k = np.maximum(k * (1 - warp(mouth, q)), o * 0.98) * a; c = warp(ray[0], s) * (1 - b) + warp(ray[1], q) * b; ck = c.max(2) * (1 - a) * sat(yy / N / 0.13) ** 1.5 * sat((1 - xx / N) / 0.12) ** 1.5; rgb = np.where((ck > k)[..., None], c / np.maximum(c.max(2), 1e-3)[..., None], rgb); k = np.maximum(k, ck); lk = warp(locklit, s) * 0.75; rgb = np.where((lk > k)[..., None], np.array([1.0, 0.80, 0.42]), rgb); k = np.maximum(k, lk)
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
# ---- the host, cut from the dead's own battle sheets (as Vaelkhar's calls cut theirs): seven pictures of the walk, then eight of the burning -------------------------------
rng = np.random.default_rng(3); CW, CH, K = 640, 500, 2.6
for name, w0, h0 in (('skeleton_spearman', 252, 188), ('skeleton_warrior', 216, 156), ('bone_captain', 216, 156)):
    s = Image.open(os.path.join(HERE, '../../src/art/units/hires', name + '.png')).convert('RGBA').getchannel('A'); P, Q = Image.new('RGBA', (CW * 15, CH)), Image.new('RGBA', (CW * 15, CH)); w, h = round(w0 * K), round(h0 * K); first = None
    for i in range(7):
        a = np.asarray(s.crop((i * w0, 0, (i + 1) * w0, h0)).resize((w, h), Image.LANCZOS), float) / 255; a = sat((nd.gaussian_filter(a, 3.0) - 0.44) * 5 + 0.5); ys, xs = np.nonzero(a > 0.5); bot = ys.max(); low = xs[ys > bot - 130]; cx = round((low.min() + low.max()) / 2) if i == 0 else cx; c = np.zeros((CH, CW)); x0 = CW // 2 - cx; sx = max(0, -x0); n = min(w - sx, CW - max(x0, 0)); y0 = CH - 8 - bot; sy = max(0, -y0); m = min(h - sy, CH - max(y0, 0)); c[max(y0, 0):max(y0, 0) + m, max(x0, 0):max(x0, 0) + n] = a[sy:sy + m, sx:sx + n]; P.paste(Image.fromarray((np.dstack([np.zeros((CH, CW, 3)), c]) * 255).astype('u1'), 'RGBA'), (i * CW, 0)); first = c if first is None else first
    a = first; d = nd.distance_transform_edt(a > 0.5); nz = sum(nd.zoom(rng.random((k, k)), (CH / k, CW / k), order=3)[:CH, :CW] * v for k, v in ((7, 0.5), (16, 0.3), (40, 0.2))); f_ = np.minimum(d / 40, 1) * 0.55 + nz * 0.75; f_ = (f_ - f_[a > 0.5].min()) / np.ptp(f_[a > 0.5])
    for i in range(8): u = (i / 7) ** 1.1 * 1.03; k = sat((f_ - u) * 40) if i else 1; e = a * sat(1 - np.abs(f_ - u - 0.012) / 0.045) * (i > 0); P.paste(Image.fromarray((np.dstack([np.zeros((CH, CW, 3)), a * k]) * 255).astype('u1'), 'RGBA'), ((7 + i) * CW, 0)); Q.paste(Image.fromarray((np.dstack([np.ones((CH, CW)), 0.45 + 0.4 * e, 0.10 + 0.4 * e ** 3, e]) * 255).astype('u1'), 'RGBA'), ((7 + i) * CW, 0))
    P.save(os.path.join(OUT, f'foe-{name}.png')); Q.save(os.path.join(OUT, f'foe-{name}-light.png')); print(name, 'tall', int(np.ptp(np.nonzero(first > 0.5)[0])))
print('eyes', eyes[0], eyes[-1])
