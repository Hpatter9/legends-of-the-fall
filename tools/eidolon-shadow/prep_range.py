"""BLACK-SUN: the mountains Vaelkhar stands up under (`blacksun.js`): a real range, its heights made from ridged noise, seen from the plain and lit from the ring
over its middle, so that each spur has a lit side and a side in shadow; snow where it is high and not too steep, mist at its foot. Writes `work/range.png` (its
paper), `work/range-light.png` and `work/range.json` (how high it stands, every 8 px).      python3 tools/eidolon-shadow/prep_range.py   (needs scipy)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work'); W, H, Z = 1760, 940, 900; R = np.random.default_rng(11)
def noise(x, z):
    g = R.random((64, 64)); return nd.map_coordinates(g, [np.mod(z, 63), np.mod(x, 63)], order=3, mode='wrap')
def fractal(px, pz, f, n, ridged=False):
    s, a = 0, 1.0
    for _ in range(n): q = noise(px * f, pz * f); s = s + a * ((1 - np.abs(2 * q - 1)) if ridged else q - 0.5); a *= 0.52; f *= 2.1
    return s
x, z = np.meshgrid(np.arange(W, dtype=float), np.arange(Z, dtype=float)); X, D = x + 70 * fractal(x, z, 0.012, 5), z + 70 * fractal(x + 900, z, 0.012, 5); tall = np.zeros_like(x)
# (each mountain a pyramid with spurs: x, how far back, how high, how broad. The near ones are low)
for k, (px, pz, ph, pr) in enumerate([(150, 760, 500, 420), (330, 690, 400, 330), (-60, 640, 380, 380), (520, 780, 520, 430), (700, 700, 370, 330), (880, 800, 390, 360), (1040, 740, 470, 380), (1230, 690, 390, 330), (1400, 780, 550, 440), (1590, 700, 420, 360), (1790, 760, 500, 420), (250, 440, 230, 300), (610, 400, 250, 320), (960, 440, 210, 300), (1300, 420, 260, 320), (1650, 430, 230, 300), (60, 250, 120, 260), (780, 220, 120, 280), (1130, 240, 110, 260), (1480, 230, 130, 280)]):
    dx, dz = X - px, D - pz; th = np.arctan2(dz, dx) + 0.25 * k; spur = np.abs(np.mod(th * 5 / (2 * np.pi) + 0.6 * np.sin(k * 2.7), 1) - 0.5) * 2; spur2 = np.abs(np.mod(th * 11 / (2 * np.pi) + k * 0.3, 1) - 0.5) * 2; d = np.hypot(dx, dz) / pr * (1 + 0.42 * spur + 0.14 * spur2); tall = np.maximum(tall, ph * (1 - d) ** 1 * (d < 1) * (1 + 0.22 * np.clip(1 - d, 0, 1) ** 3))
tall += np.clip(tall / 160, 0, 1) * 26 * (fractal(x, z, 0.018, 3, True) - 1.1); tall = np.maximum(tall, 0) + 10 * fractal(x, z, 0.02, 3)
sy = (H - 60 - 0.26 * z) - tall; gx, gz = (np.gradient(nd.gaussian_filter(tall, 2.0), axis=q) for q in (1, 0))
n = np.dstack([-gx, np.ones_like(gx), -gz]); n /= np.linalg.norm(n, axis=2, keepdims=True); L = np.dstack([np.clip((878 - x) / 420.0, -1.25, 1.25), np.full_like(x, 0.55), np.full_like(x, -0.35)]); L /= np.linalg.norm(L, axis=2, keepdims=True); lit = np.clip((n * L).sum(2), 0, 1); lit = 0.4 * lit + 0.6 * np.round(lit * 5) / 5
snow = np.clip((tall - 235 + 110 * fractal(x, z, 0.03, 3)) / 40, 0, 1) * np.clip((n[..., 1] - 0.27) / 0.09, 0, 1); rock = np.array([26, 13, 40]) + lit[..., None] ** 1.3 * np.array([74, 52, 104]); white = np.array([58, 42, 104]) + lit[..., None] ** 1.1 * np.array([168, 160, 150]); c = rock * (1 - snow[..., None]) + white * snow[..., None]
low = np.clip(1 - tall / 200, 0, 1)[..., None]; c = c + low * np.array([40, 12, 4]); mist = (np.clip(1 - tall / 150, 0, 1) ** 1.5 * 0.7)[..., None]; c = c * (1 - mist) + np.array([70, 40, 72]) * mist
out = np.zeros((H, W, 3), np.float32); a = np.zeros((H, W), np.float32); top = np.full(W, H)
for k in range(Z):   # (from the nearest back: each step fills what stands above all before it)
    y = np.clip(np.round(sy[k]).astype(int), 0, H - 1)
    for i in np.flatnonzero(y < top): out[y[i]:top[i], i] = c[k, i]; a[y[i]:top[i], i] = 1; top[i] = y[i]
out = nd.gaussian_filter(out, (0.6, 0.6, 0)); a = nd.gaussian_filter(a, 0.7); a[-1] = a[-2]; a8 = (a * 255).astype(np.uint8)
Image.fromarray(np.dstack([np.zeros((H, W, 3), np.uint8), a8]), 'RGBA').save(os.path.join(WORK, 'range.png')); Image.fromarray(np.dstack([out.clip(0, 255).astype(np.uint8), a8]), 'RGBA').save(os.path.join(WORK, 'range-light.png'))
json.dump([int(v) for v in nd.gaussian_filter1d(top.astype(float), 3)[::8]], open(os.path.join(WORK, 'range.json'), 'w')); print('range', top.min(), top.max())
