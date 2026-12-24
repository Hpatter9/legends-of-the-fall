"""The war table's own brass-banded plinth, its "?" taken off and its band in each rank's metal. plinths.py WORK"""
import sys, cv2, numpy as np
W = sys.argv[1]; im = cv2.imread('art-source/war-table/mystery.png', -1).astype('float32'); c = 326
L = im[:, c - 160:c].copy()  # (the left half, clear of smoke, stands for both)
x0 = c - 160
wood = L[404:452, 214 - x0:266 - x0, :3]
tile = np.vstack([wood, wood[::-1]] * 3)[:130]; tile = np.hstack([tile, tile[:, ::-1]])[:, :104]
m = np.zeros(L.shape[:2], 'float32'); cv2.fillPoly(m, [np.array([[262, 356], [326, 356], [326, 456], [262, 450], [236, 396]]) - [x0, 0]], 1.)
m = cv2.GaussianBlur(m, (0, 0), 5); m[:354] = 0
fill = np.zeros_like(L[:, :, :3]); fill[340:470, 226 - x0 - 0:226 - x0 + 100] = tile[:, :100]
L[:, :, :3] = L[:, :, :3] * (1 - m[..., None]) + fill * m[..., None]
full = np.hstack([L, L[:, ::-1]])
# (the light comes from the left, as on the table)
full[:, :, :3] *= np.linspace(1.18, .72, full.shape[1])[None, :, None]
P = np.array([(326, 356), (275, 356), (199, 404), (192, 460), (193, 480), (180, 521), (257, 585), (326, 585)]) - [x0, 0]; Q = np.array([(320 - x, y) for x, y in P[::-1]])
big = np.zeros((im.shape[0] * 4, 320 * 4), 'uint8'); cv2.fillPoly(big, [np.vstack([P, Q]) * 4], 255); full[:, :, 3] = cv2.resize(big, (320, im.shape[0]), interpolation=cv2.INTER_AREA)
B = np.array([(191, 474), (264, 527), (326, 527), (326, 550), (263, 550), (191, 498)]) - [x0, 0]; Q = np.array([(320 - x, y) for x, y in B[::-1]])
band = np.zeros((im.shape[0], 320), 'float32'); cv2.fillPoly(band, [B], 1.); cv2.fillPoly(band, [Q], 1.); band = cv2.GaussianBlur(band, (0, 0), .8)[..., None]
# (and a thin metal lip round the top, cut from the wood's own lit edge)
lip = np.zeros((im.shape[0], 320), 'float32'); T = np.array([(326, 499), (274, 499), (211, 451), (217, 403), (281, 364), (326, 364)]) - [x0, 0]; Q = np.array([(320 - x, y) for x, y in T[::-1]]); cv2.polylines(lip, [np.vstack([T, Q])], True, 1., 6, cv2.LINE_AA); lip = lip[..., None]
# (the smoke on the skirt goes back to dark wood)
sk = np.zeros((im.shape[0], 320), 'float32'); R = np.array([(191, 498), (263, 550), (326, 550), (326, 590), (250, 590), (170, 524), (185, 498)]) - [x0, 0]; cv2.fillPoly(sk, [R], 1.); cv2.fillPoly(sk, [np.array([(320 - x, y) for x, y in R[::-1]])], 1.); sk = cv2.GaussianBlur(sk, (0, 0), 1.2)[..., None] * (1 - band)
g = full[:, :, :3] @ np.array([.114, .587, .299], 'float32'); lo = cv2.GaussianBlur(g, (0, 0), 7); w = (np.clip(g - lo * .75, -10, 60) * 1.5 + 22)[..., None] * np.array([.42, .62, 1.35], 'float32'); full[:, :, :3] = full[:, :, :3] * (1 - sk) + w * sk
Y = full[:, :, :3] @ np.array([.114, .587, .299], 'float32'); Y = (Y / 150)[..., None]
metal = dict(iron=(74, 70, 66), copper=(62, 104, 196), silver=(222, 212, 200), gold=(60, 178, 250))
for n, bgr in metal.items():
    g = np.array(bgr, 'float32'); t = np.clip(Y * g * 1.25 + np.clip(Y - .8, 0, 1) * 170, 0, 255); o = full.copy(); o[:, :, :3] = o[:, :, :3] * (1 - band) + t * band
    t2 = np.clip((Y * 1.6 + .35) * g * .8, 0, 255); o[:, :, :3] = o[:, :, :3] * (1 - lip * .85) + t2 * lip * .85
    cv2.imwrite(f'{W}/plinth-{n}.png', np.clip(o[350:592], 0, 255).astype('uint8'))
v = cv2.imread('art-source/hero-row/veiled.png', -1); ys, xs = np.where(v[:, :, 3] > 30); print(v.shape, xs.min(), xs.max(), ys.min(), ys.max())
