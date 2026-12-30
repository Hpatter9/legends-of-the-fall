# HERO-WINDOWS: the chapel's stone, cut from the owner's painting of the throne hall (art-source/castle-remake/throne-hall.png): its great arch with
# the wall behind it taken out, the ledge under it, and a stretch of the wall. A stand-in until a chapel is painted (docs/art-needed.md).
#   python3 tools/hero-windows/stone.py
import cv2, numpy as np
h = cv2.imread('art-source/castle-remake/throne-hall.png', cv2.IMREAD_UNCHANGED)[:, :, :3]
OUT = 'src/art/hero-windows/'
yy, xx = np.mgrid[0:h.shape[0], 0:h.shape[1]].astype('float32'); r, sp = 235.7, 285
inside = np.where(yy > sp, (xx > 594) & (xx < 946), (np.hypot(xx - 829.7, yy - sp) < r) & (np.hypot(xx - 710.3, yy - sp) < r) & (yy > 40)) & (yy < 556)
m = cv2.GaussianBlur(inside.astype('float32'), (0, 0), 1.2)
a = np.dstack([h.astype('float32'), 255 * (1 - m)])[0:592, 563:977]          # 414 x 592: the arch (to 556) and its ledge
g = cv2.cvtColor(a[:, :, :3].astype('uint8'), cv2.COLOR_BGR2GRAY).astype('float32')[:, :, None]
a[:, :, :3] = np.clip(((a[:, :, :3] * .72 + g * .28) * 1.55 + 6), 0, 255)      # lifted, and a little greyer: chapel stone, in window light
b = cv2.resize(a, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_LANCZOS4); s = b + (b - cv2.GaussianBlur(b, (0, 0), 1.6)) * .55; s[:, :, 3] = b[:, :, 3]
cv2.imwrite(OUT + 'arch.webp', np.clip(s, 0, 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 80])
# (the wall, mirrored both ways so it tiles without a seam)
w = h[300:540, 620:920].astype('float32'); w = np.clip(w * 1.05, 0, 255); w = np.vstack([np.hstack([w, w[:, ::-1]]), np.hstack([w[::-1], w[::-1, ::-1]])])
cv2.imwrite(OUT + 'wall.webp', w.astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 72])
