"""BLACK-SUN: Vaelkhar cut out of his own painting at its full size for `blacksun.js` (his sun and his ring are left behind: the window has its own), as three
pictures: his paper (black), what of the painting shines in it (his violet seams, his eyes and crown, and the scales low), and his edge where light from above
catches it.   python3 tools/eidolon-shadow/prep_sun.py   (needs opencv-python-headless and scipy)
"""
import json
import os
import cv2
import numpy as np
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..')); WORK = os.path.join(HERE, 'work'); N = 2048
Y, X = np.mgrid[0:N, 0:N]
box = lambda x0, y0, x1, y1: (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
def inside(*pts): m = np.zeros((N, N), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 1); return m > 0

def matte(im, sure, warm_in, eyes, ring, solid):
    f = im.astype(np.float32); b, g, r = f[..., 0], f[..., 1], f[..., 2]; lum = .3 * r + .59 * g + .11 * b
    std = np.sqrt(np.maximum(nd.uniform_filter(lum ** 2, 9) - nd.uniform_filter(lum, 9) ** 2, 0)); flat = nd.binary_opening((f.max(2) - f.min(2) < 14) & (lum > 46) & (lum < 100) & (std < 4), iterations=2)
    m = np.full((N, N), cv2.GC_PR_BGD, np.uint8); m[sure] = cv2.GC_PR_FGD; m[lum < 42] = cv2.GC_PR_FGD; m[nd.binary_erosion(lum < 34, iterations=3)] = cv2.GC_FGD
    m[flat | (warm_in & (r > 95) & (r - b > 45) & (lum > 70) & ~eyes) | (ring & (b > 95) & (b - g > 45))] = cv2.GC_BGD
    m[nd.binary_erosion((b - g > 28) & sure & ~ring, iterations=2) & (m != cv2.GC_BGD)] = cv2.GC_FGD; m[solid] = cv2.GC_FGD
    cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); a = (m == 1) | (m == 3)
    lab, n = nd.label(a); size = nd.sum(a, lab, range(1, n + 1)); a = lab == 1 + int(np.argmax(size)); hole, n = nd.label(~a); size = nd.sum(~a, hole, range(1, n + 1)); a |= np.isin(hole, 1 + np.flatnonzero(size < 420)); return a, lum

def save(im, a, lum, name, eyes, crown):
    al = np.clip((cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.3) - 0.38) / 0.3, 0, 1); f = im.astype(np.float32); b, g, r = f[..., 0], f[..., 1], f[..., 2]
    # (his seams: how violet a place is. The scales: the painting's own, low, with their darks pressed down to black)
    vio = np.clip((b - g - 34) / 90, 0, 1); gold = np.clip((r - b - 70) / 60, 0, 1) * (eyes | crown); hide = np.clip((lum - 16) / 150, 0, 1)
    scale = hide[..., None] ** 1.15 * np.array([190, 128, 150], np.float32) * 0.9
    lit = scale * (1 - vio[..., None]) + f * (0.35 + 1.0 * vio[..., None]) * vio[..., None]; lit = lit * (1 - gold[..., None]) + np.minimum(255, f * 1.25) * gold[..., None]
    put = lambda c, q, n: cv2.imwrite(os.path.join(WORK, n + '.png'), np.dstack([np.clip(c, 0, 255), np.clip(q, 0, 1) * 255]).astype(np.uint8))
    put(np.zeros_like(f), al, name); put(lit, al, name + '-light')
    # (his edge: what the light above him finds before anything else of him does)
    up = al - np.maximum(np.roll(al, 7, 0) * 0.5 + np.roll(cv2.GaussianBlur(al, (0, 0), 5), 5, 0) * 0.5, 0); e = np.clip(up, 0, 1) * al; grain = 0.55 + 0.45 * np.clip(lum / 60, 0, 1.4); e = cv2.GaussianBlur(e * grain, (0, 0), 0.9) * 1.7
    put(np.full_like(f, 255), e, name + 'rim-light'); print(name, a.mean())

src = os.path.join(ROOT, 'art-source/eidolons/dreamina-clean/')
im = cv2.imread(src + 'vaelkhar-figure.jpg'); old = cv2.resize(cv2.imread(os.path.join(ROOT, 'src/art/eidolons/vaelkhar-figure.webp'), -1)[..., 3], (N, N), interpolation=cv2.INTER_CUBIC) > 200
eyes = box(1000, 385, 1085, 435) | inside((1136, 440), (1146, 416), (1160, 412), (1156, 440), (1144, 454)); crown = box(1000, 236, 1184, 346)
horns = inside((960, 120), (1000, 120), (930, 260), (1000, 300), (1100, 225), (1170, 300), (1235, 195), (1290, 260), (1280, 400), (1180, 470), (780, 420), (770, 220), (820, 220), (840, 300))
a, lum = matte(im, old, box(440, 150, 1340, 760), eyes | crown, (Y < 330) & (X > 680) & (X < 1390) & ~horns, box(955, 740, 1090, 960)); f = im.astype(np.float32); a &= ~((Y < 330) & (X > 640) & (X < 1420) & ((f[..., 0] - f[..., 1] > 24) & ~crown | ~horns))
fine = box(780, 120, 1290, 420); a = np.where(fine, a, nd.binary_opening(a, iterations=1)) | eyes; r, b = f[..., 2], f[..., 0]; a |= box(1012, 285, 1180, 350) & (r > 150) & (r - b > 90) & (b < 70)
save(im, a, lum, 'sunbeast', eyes, crown)
im = cv2.imread(src + 'vaelkhar-card.jpg'); no = np.zeros((N, N), bool); eyes = box(840, 600, 1050, 730) | box(600, 640, 660, 740); crown = box(700, 330, 1130, 540)
solid = eyes | inside((1130, 1100), (1420, 1150), (1560, 1650), (2040, 1720), (2040, 2047), (420, 2047), (560, 1790), (800, 1500), (960, 1300)) | inside((640, 700), (760, 560), (960, 480), (1300, 470), (1420, 680), (1300, 860), (900, 880), (640, 860))
a, lum = matte(im, no, no, no, no, solid); mark = cv2.GaussianBlur(inside((1370, 1810), (1720, 1790), (1740, 2000), (1370, 2000)).astype(np.float32), (0, 0), 14); im = (im * (1 - 0.8 * mark[..., None])).astype(np.uint8); lum = lum * (1 - 0.8 * mark); save(im, a, lum, 'sunhead', eyes, crown)

# ---- his claw, for the blow: the painted hand and forearm three times the size, cut from the wing behind it by hand ----
im = cv2.imread(src + 'vaelkhar-figure.jpg'); K, X0, Y0, X1, Y1 = 3, 460, 960, 930, 1490
ARM = [(700, 1040), (598, 1028), (575, 1036), (567, 1020), (574, 1004), (560, 1018), (549, 1045), (548, 1067), (530, 1060), (513, 1030), (514, 1000), (500, 1030), (497, 1075), (502, 1108), (520, 1130), (536, 1150), (520, 1152), (490, 1138), (477, 1113), (480, 1132), (495, 1160), (520, 1192), (505, 1193), (485, 1180), (500, 1206), (525, 1222), (548, 1231), (528, 1230), (546, 1244), (580, 1263), (615, 1280), (624, 1290), (634, 1306), (680, 1306), (704, 1290), (748, 1284), (772, 1290), (800, 1296), (842, 1284), (842, 1262), (822, 1240), (812, 1240), (780, 1220), (752, 1224), (735, 1218), (727, 1204), (727, 1192), (735, 1175), (739, 1155), (738, 1135), (731, 1112), (722, 1090)]
FINGERS = {'f1': [(628, 1308), (625, 1325), (632, 1345), (646, 1366), (641, 1385), (648, 1401), (668, 1416), (690, 1436), (712, 1450), (737, 1447), (718, 1438), (705, 1421), (702, 1405), (703, 1390), (695, 1370), (688, 1350), (683, 1330), (682, 1305), (690, 1280), (660, 1262), (634, 1280)],
           'f2': [(704, 1284), (712, 1300), (716, 1330), (720, 1350), (724, 1368), (735, 1379), (748, 1388), (765, 1409), (785, 1429), (793, 1431), (782, 1402), (772, 1375), (766, 1350), (767, 1335), (756, 1318), (749, 1300), (742, 1284), (742, 1262), (722, 1252), (702, 1260)],
           'f3': [(750, 1240), (756, 1222), (762, 1212), (775, 1204), (788, 1204), (802, 1212), (810, 1230), (815, 1247), (826, 1260), (837, 1275), (843, 1290), (849, 1312), (852, 1340), (848, 1366), (841, 1385), (836, 1365), (830, 1345), (822, 1333), (812, 1333), (800, 1313), (790, 1294), (768, 1272)],
           'f4': [(812, 1250), (822, 1240), (836, 1235), (860, 1233), (877, 1237), (885, 1252), (894, 1270), (901, 1290), (900, 1315), (891, 1333), (883, 1340), (886, 1320), (882, 1300), (873, 1286), (860, 1290), (845, 1291), (838, 1274)]}
big = cv2.resize(im[Y0:Y1, X0:X1], None, fx=K, fy=K, interpolation=cv2.INTER_LANCZOS4).astype(np.float32); soft = cv2.GaussianBlur(big, (0, 0), 3); big = np.clip(big + 0.8 * (big - soft), 0, 255); noise = cv2.GaussianBlur(np.random.default_rng(4).normal(0, 1, big.shape[:2]).astype(np.float32), (0, 0), 1.1); big *= (1 + 0.10 * noise)[..., None]
def curved(P):
    # (a line drawn by hand made to flow, but for its points: where it turns sharply it stays sharp)
    out, n = [], len(P)
    for i in range(n):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]; turn = lambda u, v, w: np.dot(v - u, w - v) / (np.linalg.norm(v - u) * np.linalg.norm(w - v) + 1e-6); tb = (c - a) / 2 if turn(a, b, c) > 0.2 else c - b; tc = (d - b) / 2 if turn(b, c, d) > 0.2 else c - b; L = np.linalg.norm(c - b); tb, tc = (t * L / (np.linalg.norm(t) + 1e-6) for t in (tb, tc))
        for u in np.linspace(0, 1, 9)[:-1]: out.append((2 * u ** 3 - 3 * u ** 2 + 1) * b + (u ** 3 - 2 * u ** 2 + u) * tb + (3 * u ** 2 - 2 * u ** 3) * c + (u ** 3 - u ** 2) * tc)
    return np.array(out)
def piece(name, pts):
    m = np.zeros(big.shape[:2], np.uint8); P = curved((np.array(pts, np.float32) - (X0, Y0)) * K); cv2.fillPoly(m, [np.round(P * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); al = np.clip((cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 4) - 0.42) / 0.16, 0, 1)
    b, g, r = big[..., 0], big[..., 1], big[..., 2]; lum = .3 * r + .59 * g + .11 * b; vio = np.clip((b - g - 40) / 80, 0, 1); hide = np.clip((lum - 14) / 130, 0, 1) ** 1.1
    lit = hide[..., None] * np.array([225, 190, 200], np.float32) * (1 - vio[..., None]) + big * 1.2 * vio[..., None]; e = np.clip(al - cv2.GaussianBlur(al, (0, 0), 7) * 0.98, 0, 1) * 2.4 * al
    put = lambda c, q, n: cv2.imwrite(os.path.join(WORK, n + '.png'), np.dstack([np.clip(c, 0, 255), np.clip(q, 0, 1) * 255]).astype(np.uint8)); put(np.zeros_like(big), al, name); put(lit, al, name + '-light'); put(np.full_like(big, 255), np.clip(e, 0, 1), name + 'rim-light')
    # (the seams between his scales: the thin darks of the painting, which burn violet as they do on his breast)
    sl = cv2.GaussianBlur(lum, (0, 0), 1.6); seam = cv2.morphologyEx(sl, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))); seam = np.clip((seam - 24) / 34, 0, 1) * np.clip((cv2.GaussianBlur(lum, (0, 0), 16) - 14) / 26, 0, 1) * al; wide = cv2.GaussianBlur(seam, (0, 0), 7); put(np.array([255, 74, 150], np.float32) * np.clip(seam * 0.9 + wide * 0.3, 0, 1)[..., None] + 0, al, name + 'seam-light')
piece('claw', ARM)
for n, pts in FINGERS.items(): piece('claw' + n, pts)
# (their outlines, for the blow, when the claw is too near for its picture's own edge)
json.dump({n: [[round(float(v), 1) for v in q] for q in curved((np.array(p, np.float32) - (X0, Y0)) * K)] for n, p in [('', ARM), *FINGERS.items()]}, open(os.path.join(WORK, 'claw.json'), 'w'))
