"""EIDOLON-CALLS 4: Aurelan from his own two paintings (art-source/eidolons/dreamina-clean): cut out, and taken apart into what the film lights by: his mane, his face, the mouth, the brightest
strokes of the paint, what burns by itself (eyes, crown, the white fire on him), his outline, and the sun's rays; and where strands of light grow from the painted mane, along its own strokes.
    python3 tools/eidolon-shadow/dawn/paint.py        (writes dawn/work/paint-*.png and paint.json, and the leaping silhouettes from his motion sheet)"""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..')); W = os.path.join(HERE, 'work'); N = 1536; rng = np.random.default_rng(5)
SETS = {
    'leap': dict(file='aurelan-figure.jpg', face=[(686, 206), (735, 178), (800, 178), (846, 212), (853, 262), (842, 325), (806, 392), (764, 424), (716, 398), (704, 340), (668, 300), (660, 246)],
                 body=[(60, 440), (395, 430), (468, 404), (548, 462), (585, 560), (640, 640), (742, 580), (770, 610), (640, 1010), (60, 1010)], mouth=[(722, 330), (744, 282), (800, 264), (824, 288), (806, 346), (780, 386), (738, 366)],
                 eyes=[(737, 209, 17), (829, 222, 13)], core=(770, 300), sky=[(440, 0), (1023, 0), (1023, 450), (912, 440), (899, 388), (897, 362), (901, 347), (889, 322), (885, 299), (873, 274), (871, 240), (874, 213), (866, 187), (853, 153), (829, 121), (790, 104), (752, 100), (630, 126), (560, 140)]),
    'rest': dict(file='aurelan-card.jpg', face=[(598, 262), (650, 236), (730, 226), (800, 242), (850, 280), (862, 330), (852, 400), (842, 470), (836, 548), (800, 584), (752, 588), (700, 556), (676, 500), (616, 462), (588, 400), (580, 330)],
                 body=[(60, 1023), (212, 770), (300, 682), (380, 660), (452, 730), (524, 800), (560, 900), (640, 960), (800, 880), (830, 1023)], mouth=[], eyes=[(683, 312, 25), (814, 323, 19)], core=(720, 400), crop=930,
                 sky=[(200, 0), (1023, 0), (1023, 540), (934, 536), (913, 498), (926, 473), (913, 447), (898, 407), (886, 380), (871, 353), (862, 313), (863, 267), (850, 233), (830, 206), (808, 190), (780, 170), (744, 146), (694, 134), (566, 146), (470, 168), (270, 70)]),
}
sat = lambda x: np.clip(x, 0, 1)
def poly(p, blur=5):
    im = Image.new('L', (N, N)); k = N / 1024
    if p: ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in p], fill=255)
    return nd.gaussian_filter(np.asarray(im, float) / 255, blur * k)
out = {}
for name, s in SETS.items():
    a = np.asarray(Image.open(os.path.join(ROOT, 'art-source/eidolons/dreamina-clean', s['file'])).convert('RGB').resize((N, N), Image.LANCZOS), float) / 255; hi, lo = a.max(2), a.min(2); L = a @ np.array([0.30, 0.55, 0.15]); chroma = hi - lo; k = N / 1024
    bg = nd.gaussian_filter(np.where(chroma < 0.06, L, np.nan_to_num(np.nanmedian(np.where(chroma < 0.06, L, np.nan)))), 40)
    m = (chroma > 0.17) | (L > bg + 0.24) | (L < bg - 0.13); sk = poly(s['sky'], 2) > 0.5; sm_ = nd.gaussian_filter(L, 2.2 * k); inn = nd.distance_transform_edt(sk) / k; outn = nd.distance_transform_edt(~sk) / k; sk = (sk & ~((inn < 20) & (sm_ < 0.60) & (chroma > 0.40) & (sm_ > 0.10))) | ((outn < 16) & (sm_ > 0.80)); sk = nd.binary_opening(nd.binary_closing(sk, iterations=2), iterations=2)        # (the cut runs along the painted locks, not straight)
    # (the outline left by the cut is given the locks' own shape: the gaps between them go in, up to a finger's width; and chips too small to be a lock go)
    osk = nd.distance_transform_edt(~sk) / k; tex = sm_ - nd.gaussian_filter(L, 9 * k); sk |= (osk < 22) & (tex < 0.030 - osk / 22 * 0.13) & (np.mgrid[0:N, 0:N][1] < s['core'][0] * k); m &= ~sk; m = nd.binary_closing(m, iterations=2); r_ = int(6 * k); disc = np.hypot(*np.mgrid[-r_:r_ + 1, -r_:r_ + 1]) <= r_; near = nd.distance_transform_edt(~sk) < 46 * k; m &= ~(near & (nd.gaussian_filter(chroma, 2 * k) < 0.36 + 0.16 * (nd.gaussian_filter(a[..., 1], 2 * k) > 0.56 * nd.gaussian_filter(a[..., 0], 2 * k)) * (sm_ < 0.5)) & (poly(s['face'], 2) < 0.5)); m = np.where(near, nd.binary_opening(m, disc), m)
    m = nd.binary_closing(m, iterations=5) & ~(nd.binary_erosion(sk, iterations=3)); fill = nd.binary_fill_holes(m); m = fill; m = nd.binary_opening(m, iterations=2); lab, n = nd.label(m); sz = nd.sum(m, lab, range(1, n + 1)); m = lab == 1 + int(np.argmax(sz))
    if s.get('crop'): m[int(s['crop'] * k):] = False
    al = sat(nd.gaussian_filter(m.astype(float), 1.3) * 2 - 0.55); cut = sat(1 - nd.distance_transform_edt(~sk) / (20 * k)); a = a * (1 - 0.28 * cut * m)[..., None]; face, body = poly(s['face'], 7), poly(s['body'], 9); mane = al * (1 - face) * (1 - body); mouth = poly(s['mouth'], 2)
    loc = nd.gaussian_filter(L, 13 * k); strokes = sat((L - loc) * 4.2 + (L - 0.60) * 1.15); fine = sat((L - nd.gaussian_filter(L, 4 * k)) * 7); strokes = sat(strokes * 0.85 + fine * 0.5) * (1 - 0.75 * sat((lo - 0.40) / 0.2) * (1 - face) * (nd.distance_transform_edt(~sk) < 46 * k))
    yy, xx = np.mgrid[0:N, 0:N]; emit = np.zeros((N, N))
    for ex, ey, r in s['eyes']: q = np.hypot((xx - ex * k), (yy - ey * k) * 1.35) / (r * k); emit = np.maximum(emit, sat(1.35 - q) * sat((L - 0.70) / 0.22) * (q < 1.5))
    white = sat((lo - 0.62) / 0.25) * (body > 0.25) * al; emit = np.maximum(emit, white * 0.55)
    dist = nd.distance_transform_edt(al > 0.5); edge = np.exp(-dist / (9 * k)) * al * sat((nd.distance_transform_edt(~sk) / k - 3) / 20); ray = np.maximum(a - (bg * 1.06)[..., None], 0) * (sk | (al < 0.05))[..., None] * poly(s['sky'], 26)[..., None]; ray *= (1 - al)[..., None]
    sv = lambda f, A: Image.fromarray((sat(A) * 255).round().astype('u1')).save(os.path.join(W, f'paint-{name}-{f}.png')); sv('rgb', a); sv('m1', np.stack([al, mane, edge], -1)); sv('m2', np.stack([face * al * 0.5 * (1 - mouth) + mouth, strokes * al, emit], -1)); sv('ray', ray)
    # (the way each painted lock runs: along the paint's own strokes, and outwards from his face)
    g = nd.gaussian_filter(L, 1.5); gx, gy = nd.sobel(g, 1), nd.sobel(g, 0); J = [nd.gaussian_filter(q, 9 * k) for q in (gx * gx, gy * gy, gx * gy)]; th = 0.5 * np.arctan2(2 * J[2], J[0] - J[1]) + np.pi / 2; dx, dy = np.cos(th), np.sin(th); rx, ry = xx - s['core'][0] * k, yy - s['core'][1] * k; rl = np.hypot(rx, ry) + 1; rx, ry = rx / rl - 0.35, ry / rl + 0.12; f = np.sign(dx * rx + dy * ry); dx, dy = dx * f * 0.6 + rx * 0.6, dy * f * 0.6 + ry * 0.6
    P = []; crown = nd.distance_transform_edt(~(poly(s['sky'], 1) > 0.5)) < 74 * k
    for over, cnt, sel in ((0, 760, (mane > 0.6) & ~crown & (yy < (s.get('crop', 2000) - 90) * k) & (dist > 10 * k) & (dist < 70 * k)), (1, 420, (mane > 0.8) & (dist > 58 * k) & (nd.distance_transform_edt(face < 0.3) > 34 * k))):
        ys, xs = np.nonzero(sel); i = rng.choice(len(xs), cnt, replace=False)
        for x, y in zip(xs[i], ys[i]): d = np.hypot(dx[y, x], dy[y, x]) + 1e-6; P.append([round(x / N, 4), round(1 - y / N, 4), round(dx[y, x] / d, 3), round(-dy[y, x] / d, 3), over])
    out[name] = dict(strands=P, core=[s['core'][0] / 1024, 1 - s['core'][1] / 1024])
# ---- the pride: his own leap, as outlines (a cell of the motion sheet each) ---------------------------------------------------------------------------------------------
sh = Image.open(os.path.join(ROOT, 'art-source/eidolon-epic/aurelan-leap.png')).convert('RGBA')
for j, i in enumerate((4, 7, 9, 11, 14, 17, 19, 21)): c = sh.crop((i * 256, 0, i * 256 + 256, 256)); c.resize((768, 768), Image.LANCZOS).save(os.path.join(W, f'card-pride{j}.png'))
json.dump(out, open(os.path.join(W, 'paint.json'), 'w')); print({k: len(v['strands']) for k, v in out.items()})
