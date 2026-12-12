"""OVERLOOK-FIRE: packs the campfire's renders (`campfire.py`) for the game: each frame shrunk by SS with a box filter (premultiplied),
its mask cut hard, the colours cut to one palette (the base's own, and one shared by all the flame's frames), both cropped to one box,
and written to src/art/camp/campfire-base.webp (the stones and logs) and campfire-flame.webp (the flame's frames side by side), with
src/render/campfireData.ts (the frame's size, how many frames, and where the ring's middle on the ground is in the frame).

Run: python3 tools/blender-fx/campfire/pack.py out/campfire
"""
import os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[-1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
SS, CELL_W, CELL_H, PX, GROUND_DOWN, FRAMES = 4, 96, 128, 40, 0.85, 16


def shrink(path):
    im = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float64) / 255
    a = im[..., 3:4]
    pm = np.concatenate([im[..., :3] * a, a], axis=2)
    h, w = pm.shape[0] // SS, pm.shape[1] // SS
    return pm[: h * SS, : w * SS].reshape(h, SS, w, SS, 4).mean(axis=(1, 3))


def harden(pm, cut):
    a = pm[..., 3]
    keep = a > cut
    rgb = np.where(a[..., None] > 1e-6, pm[..., :3] / np.maximum(a[..., None], 1e-6), 0)
    out = np.zeros(pm.shape[:2] + (4,), np.uint8)
    out[..., :3] = np.clip(rgb * 255 + 0.5, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(keep, 255, 0)
    return out


def palette(frames, colours):
    """One palette for all the frames: the kept pixels of every frame, cut together, then each frame put to it."""
    strip = Image.fromarray(np.concatenate([f[..., :3] for f in frames], axis=1))
    q = strip.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = []
    for f in frames:
        img = Image.fromarray(f[..., :3]).quantize(palette=q, dither=Image.Dither.NONE).convert('RGB')
        o = np.asarray(img).copy()
        out.append(np.concatenate([o, f[..., 3:4]], axis=2))
    return out


base = harden(shrink(os.path.join(SRC, 'base.png')), 0.5)
flames = [harden(shrink(os.path.join(SRC, 'flame', f'{i:03d}.png')), 0.3) for i in range(FRAMES)]
[base] = palette([base], 20)
flames = palette(flames, 14)
# (one box for the base and every flame frame)
mask = base[..., 3] > 0
for f in flames:
    mask |= f[..., 3] > 0
ys, xs = np.nonzero(mask)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
w, h = x1 - x0, y1 - y0
art = os.path.join(ROOT, 'src', 'art', 'camp')
Image.fromarray(base[y0:y1, x0:x1]).save(os.path.join(art, 'campfire-base.webp'), lossless=True)
sheet = np.concatenate([f[y0:y1, x0:x1] for f in flames], axis=1)
Image.fromarray(sheet).save(os.path.join(art, 'campfire-flame.webp'), lossless=True)
gx = CELL_W / 2 - x0
gy = CELL_H / 2 + GROUND_DOWN * PX - y0
with open(os.path.join(ROOT, 'src', 'render', 'campfireData.ts'), 'w') as fh:
    fh.write('// OVERLOOK-FIRE: written by tools/blender-fx/campfire/pack.py (do not edit): the campfire rendered in Blender, its frame and\n')
    fh.write('// where the middle of its ring of stones is on the ground, in the frame\'s pixels (the scene\'s own: one a css pixel, as the heroes).\n')
    fh.write(f'export const CAMPFIRE = {{ w: {w}, h: {h}, frames: {FRAMES}, groundX: {gx:.1f}, groundY: {gy:.1f}, ringW: {round(2 * 0.66 * PX + 0.3 * PX)} }} as const;\n')
print('packed', w, h, 'ground', gx, gy)
