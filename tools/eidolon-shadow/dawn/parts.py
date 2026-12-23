"""EIDOLON-CALLS 4: Aurelan's two paintings cut into the parts that move, the paint healed behind every cut; and how the resting face goes over into the roaring one (the two are the same
painting underneath, so eyes go to eyes, lips to lips and locks to locks).
    python3 tools/eidolon-shadow/dawn/parts.py        (after paint.py; writes dawn/work/part-*.png and parts.json)"""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
HERE = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(HERE, 'work'); N = 1536; K = N / 1024; sat = lambda x: np.clip(x, 0, 1)
rd = lambda f: np.asarray(Image.open(os.path.join(W, f)).convert('RGB'), float) / 255
yy, xx = np.mgrid[0:N, 0:N]
def poly(p, blur=2.0): im = Image.new('L', (N, N)); ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in p], fill=255); return nd.gaussian_filter(np.asarray(im, float) / 255, blur * K)
def heal(rgb, own, reach):
    """The paint of `own` carried on past its edge as far as `reach`: each hidden point takes what lies as far inside the edge as it lies outside, so the strokes go on."""
    d, (iy, ix) = nd.distance_transform_edt(~own, return_indices=True); my = np.clip(2 * iy - yy, 0, N - 1); mx = np.clip(2 * ix - xx, 0, N - 1); bad = ~own[my, mx]; my, mx = np.where(bad, iy, my), np.where(bad, ix, mx); h = rgb[my, mx]; soft = np.stack([nd.gaussian_filter(h[..., c], 2.2) for c in range(3)], -1); near = sat(d / (10 * K))[..., None]
    return np.where(own[..., None], rgb, h * (1 - 0.35 * near) + soft * 0.35 * near), d < reach * K
def light(a): L = a @ np.array([0.30, 0.55, 0.15]); return sat(sat((L - nd.gaussian_filter(L, 13 * K)) * 4.2 + (L - 0.60) * 1.15) * 0.85 + sat((L - nd.gaussian_filter(L, 4 * K)) * 7) * 0.5)
PARTS = {
    'leap': dict(core=(770, 300), order=['tail', 'hindFar', 'hindNear', 'foreFar', 'body', 'foreNear', 'paw', 'neck', 'mane3', 'mane2', 'mane1', 'head', 'headopen', 'eyes', 'jaw', 'brow'], eyes=[(737, 209, 21, 13), (829, 222, 15, 11)], polys=dict(
        neck=[(694, 420), (800, 420), (812, 500), (790, 612), (686, 612), (664, 500)], tail=[(60, 440), (222, 450), (222, 545), (118, 612), (232, 616), (244, 672), (150, 690), (66, 620)], hindFar=[(330, 712), (452, 716), (430, 800), (366, 818), (350, 896), (268, 890), (274, 818), (316, 762)],
        hindNear=[(250, 560), (340, 610), (344, 720), (270, 808), (256, 950), (150, 950), (164, 860), (198, 760), (212, 640)], foreFar=[(512, 812), (606, 800), (636, 690), (700, 640), (752, 640), (700, 760), (590, 890), (520, 975), (390, 970), (394, 876), (440, 838)],
        foreNear=[(412, 556), (432, 546), (455, 542), (472, 546), (490, 556), (505, 570), (512, 585), (520, 602), (532, 622), (544, 635), (555, 652), (557, 672), (566, 692), (576, 703), (582, 718), (594, 730), (600, 748), (599, 768), (593, 784), (580, 788), (570, 800), (555, 808), (540, 807), (528, 812), (508, 810), (490, 804), (474, 795), (464, 778), (460, 760), (464, 746), (468, 738), (468, 705), (458, 690), (455, 665), (453, 645), (430, 632), (405, 615), (396, 600), (400, 580)],
        jaw=[(716, 332), (722, 352), (733, 371), (745, 369), (760, 365), (776, 372), (786, 380), (793, 364), (800, 350), (806, 384), (798, 412), (766, 430), (730, 424), (700, 396), (698, 352)], brow=[(690, 196), (722, 180), (756, 182), (782, 176), (816, 186), (838, 204), (836, 214), (818, 208), (790, 204), (762, 206), (744, 197), (722, 199), (704, 206)])),
    'rest': dict(core=(720, 400), order=['body', 'neck', 'mane3', 'mane2', 'mane1', 'head', 'headopen', 'eyes', 'jaw', 'brow'], eyes=[(683, 312, 30, 18), (814, 323, 22, 16)], polys=dict(
        neck=[(668, 580), (836, 570), (850, 690), (812, 890), (640, 890), (614, 690)], jaw=[(676, 492), (700, 495), (718, 499), (738, 490), (762, 474), (786, 464), (802, 463), (813, 472), (819, 486), (821, 502), (838, 526), (828, 560), (800, 584), (758, 600), (712, 580), (682, 548), (660, 520)],
        brow=[(622, 296), (650, 270), (700, 262), (740, 268), (772, 262), (806, 276), (832, 300), (828, 312), (806, 300), (770, 304), (724, 306), (700, 296), (676, 292), (650, 300), (630, 306)])),
}
only = sys.argv[1:]; out = {}
for name, s in PARTS.items():
    rgb, m1, m2 = rd(f'paint-{name}-rgb.png'), rd(f'paint-{name}-m1.png'), rd(f'paint-{name}-m2.png'); al, mane, facem = m1[..., 0], m1[..., 1], sat(m2[..., 0] * 4); mouth = sat((m2[..., 0] - 0.7) * 5); L = rgb @ np.array([0.30, 0.55, 0.15]); inside = al > 0.5
    masks = {k: poly(p) for k, p in s['polys'].items()}; cx, cy = [v * K for v in s['core']]; r = np.hypot(xx - cx, (yy - cy) * 0.94) / K; wob = 34 * (nd.gaussian_filter(L, 5 * K) - nd.gaussian_filter(L, 30 * K)) / 0.12; scale = 0.66 if name == 'leap' else 1.0
    mm = sat(mane * 1.4) * (1 - masks['jaw']); r1, r2 = 235 * scale, 350 * scale; M = {'mane1': mm * (r + wob * scale < r1), 'mane2': mm * (r + wob * scale >= r1) * (r + wob * scale < r2), 'mane3': mm * (r + wob * scale >= r2)}
    M['neck'] = mm * masks['neck']; M.update({q: M[q] * (1 - masks['neck']) for q in ('mane1', 'mane2', 'mane3')}); eye = np.max([sat(2.2 - 1.7 * np.hypot((xx - ex * K) / (ea * K), (yy - ey * K) / (eb * K))) for ex, ey, ea, eb in s['eyes']], 0); M['eyes'] = eye; M['head'] = sat(facem * 1.6) * (1 - masks['jaw']); M['headopen'] = M['head']; limbs = [k for k in s['polys'] if k not in ('jaw', 'brow', 'neck')]; b = (1 - mm) * (1 - sat(facem * 1.6)) * (1 - sat(masks['jaw'] * 2)); M['body'] = b * np.prod([1 - masks[k] for k in limbs], 0) if limbs else b
    for k in limbs: M[k] = masks[k] * (b if k != 'foreFar' else sat(b * 1.2))
    if name == 'leap': M['foreNear'] = masks['foreNear']; M['paw'] = M['foreNear']
    for k in ('jaw', 'brow'): M[k] = masks[k]
    OWN = {}; big = [q for q in s['order'] if q not in ('jaw', 'brow', 'eyes', 'headopen', 'paw')]
    for k in s['order']: own = (M[k] > 0.5) & (inside | (mouth > 0.5)); lab, n = nd.label(own); sz = nd.sum(own, lab, range(1, n + 1)); OWN[k] = np.isin(lab, 1 + np.nonzero(sz > 0.06 * sz.max())[0])
    # (an island of paint cut off from its part goes to the part beside it, so that none is lost)
    who = np.zeros((N, N), int)
    for i, k in enumerate(big): who[OWN[k]] = i + 1
    near_ = nd.distance_transform_edt(who == 0, return_distances=False, return_indices=True); lost = inside & (who == 0) & (masks['jaw'] < 0.5); who = np.where(lost, who[near_[0], near_[1]], who)
    for i, k in enumerate(big): OWN[k] = who == i + 1
    if 'foreNear' in OWN: lab, n = nd.label(OWN['foreNear']); OWN['paw'] = lab == 1 + int(np.argmax(nd.sum(OWN['foreNear'], lab, range(1, n + 1))))      # (the paw alone, with no paint healed round it, for a shot of its own)
    OWN['headopen'] = OWN['head']
    boxes = {}
    for i, k in enumerate(s['order']):
        own = OWN[k]; reach = {'brow': 5, 'jaw': 3, 'paw': 1, 'body': 15, 'eyes': 2, 'head': 34, 'mane1': 46, 'mane2': 52, 'mane3': 60}.get(k, 44); a, ok = heal(rgb, own & ~((M['eyes'] > 0.1) & (k in ('head', 'headopen'))), reach); behind = np.zeros((N, N), bool)
        for j in s['order'][i + 1:]: behind |= M[j] > 0.4
        if k == 'paw': behind[:] = False
        if k == 'headopen': behind &= masks['jaw'] < 0.3
        A = sat(nd.gaussian_filter((own | (ok & behind)).astype(float), 1.6) * 2 - 0.5) * sat(al * 1.2)
        if k == 'eyes': A = sat(eye * 1.3) * al
        if k in ('brow', 'jaw'): A = sat(nd.gaussian_filter(own.astype(float), (6 if k == 'brow' else 2.2) * K) * (1.5 if k == 'brow' else 1.7) - (0.35 if k == 'jaw' else 0.2)) * al
        ys_, xs_ = np.nonzero(A > 0.3); boxes[k] = [round(float(v), 4) for v in ((xs_.min() + xs_.max()) / 2 / N, 1 - (ys_.min() + ys_.max()) / 2 / N, max(np.ptp(xs_), np.ptp(ys_)) / N)]
        st = np.where(own, m2[..., 1], light(a)); em = np.where(own, m2[..., 2] * (1 if k == 'eyes' or 'head' not in k else 1 - sat(eye * 1.6)), 0); sv = lambda f, q: Image.fromarray((sat(q) * 255).round().astype('u1')).save(os.path.join(W, f'part-{name}-{k}-{f}.png')); sv('a', a); sv('m', np.stack([A, st, em], -1))
    out[name] = dict(order=s['order'], box=boxes)
# ---- from rest to the roar ------------------------------------------------------------------------------------------------------------------------------------------------
UP = [((627, 301), (706, 202)), ((681, 314), (738, 209)), ((724, 326), (760, 210)), ((812, 324), (828, 221)), ((715, 283), (757, 192)), ((740, 262), (780, 185)), ((749, 382), (774, 226)), ((785, 378), (800, 226)), ((845, 388), (831, 236)), ((800, 440), (804, 257)), ((858, 425), (843, 262)),
      ((830, 487), (829, 293)), ((640, 440), (700, 268)), ((707, 418), (747, 241)), ((800, 453), (804, 267)), ((760, 466), (765, 272)), ((730, 481), (742, 285)), ((690, 485), (721, 331)), ((818, 476), (822, 285)), ((500, 270), (628, 190)), ((490, 140), (625, 105)), ((825, 190), (850, 160)), ((722, 20), (787, 40)),
      ((258, 250), (480, 158)), ((140, 470), (360, 315)), ((130, 690), (355, 387)), ((918, 480), (897, 345)), ((895, 720), (838, 520)), ((870, 870), (790, 590)), ((600, 620), (672, 410))]
LO = [((690, 486), (721, 334)), ((738, 492), (734, 371)), ((788, 465), (762, 365)), ((817, 482), (785, 380)), ((760, 592), (750, 422)), ((690, 535), (708, 386)), ((836, 530), (796, 392)), ((700, 700), (694, 486))]
R, F = [np.array([p[i] for p in UP], float) for i in (0, 1)]; Rl, Fl = [np.array([p[i] for p in LO], float) for i in (0, 1)]
st = [0, 1, 3, 19, 20, 21, 22, 23, 24, 25, 26, 29]; a_, b_ = F[st], R[st]; ma, mb = a_.mean(0), b_.mean(0); H = (a_ - ma).T @ (b_ - mb); U, _, Vt = np.linalg.svd(H); Rt = Vt.T @ U.T; sc = np.linalg.norm(b_ - mb) / np.linalg.norm(a_ - ma); A = lambda q: (q - ma) @ Rt.T * sc + mb       # (the roaring head laid over the resting one: turned, sized, not bent)
tps = lambda a, b, sm: RBFInterpolator(a, b - a, kernel='thin_plate_spline', smoothing=sm)
G = 96; gu = np.stack(np.meshgrid(np.arange(G + 1) / G * 1024, np.arange(G + 1) / G * 1024), -1).reshape(-1, 2)
far = np.array([(0, 0), (1023, 0), (0, 1023), (1023, 1023), (500, 1000), (0, 500)], float); fR = lambda q, a, b, sm=20: q + tps(np.vstack([a, far]), np.vstack([b, A_inv_far]), sm)(q)
A_inv = lambda q: ((q - mb) / sc) @ Rt + ma; A_inv_far = A(A_inv(far)) * 1.0
r1 = fR(gu, R, A(F)); j1 = fR(gu, np.vstack([Rl, R[[17, 12, 28]]]), np.vstack([A(Fl), A(F)[[17, 12, 28]]])); allF, allR = np.vstack([F, Fl]), np.vstack([R, Rl]); f1 = A(gu); f0 = f1 + RBFInterpolator(np.vstack([allF, A_inv(far)]), np.vstack([allR - A(allF), np.zeros((6, 2))]), kernel='thin_plate_spline', smoothing=6)(gu)
nz = lambda q: [[round(x / 1024, 5), round(1 - y / 1024, 5)] for x, y in q]; out['morph'] = dict(G=G, rest=nz(r1), jaw=nz(j1), roar0=nz(f0), roar1=nz(f1), scale=float(sc)); json.dump(out, open(os.path.join(W, 'parts.json'), 'w')); print('scale', sc, 'turn', np.degrees(np.arctan2(Rt[1, 0], Rt[0, 0])))
