"""PORTRAIT-STRAYS: takes the slivers of a neighbouring figure out of five heroes' portraits (`src/art/heroes/<kind>-portrait.webp`).

The portraits were cut from sheets of several heroes, and these five kept a strip of the hero beside them at one side: a robot's leg by the
Shambler, a spear by the Werewolf, a line of specks by the Karasu and the Wanderer, a sliver by the Mummy. Each strip is cleared by hand-set
edges: a list of (row, column) points, everything outside the line they draw is made transparent, with one pixel of softness at the line.

    python3 -I tools/portrait-strays/clean.py [--out <folder>]     (without --out the portraits are written over)

It is safe to run twice: a cleared strip is already clear.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'heroes')

# side: 'L' clears everything left of the line, 'R' everything right of it; points: (row, column), the line runs straight between them.
STRIPS = {
    'shambler': [
        ('R', [(268, 438), (455, 438), (460, 446), (480, 443), (493, 441), (507, 443), (520, 448), (531, 449)]),
        ('R', [(546, 439), (784, 439)]),
    ],
    'werewolf': [
        ('L', [(216, 34), (446, 34), (452, 31), (463, 30), (530, 30), (547, 29), (563, 30), (580, 28), (604, 24)]),
        ('L', [(766, 23), (793, 23)]),
    ],
    'karasu': [('L', [(420, 23), (498, 23), (506, 21), (560, 21), (566, 23), (768, 23)])],
    'mummy': [('R', [(268, 456), (290, 456)]), ('R', [(425, 456), (468, 456), (471, 459), (491, 459), (494, 456), (506, 456)])],
    'wanderer': [('R', [(158, 433), (198, 433)]), ('R', [(214, 458), (236, 458)]), ('R', [(446, 457), (562, 457)])],
}


def clean(kind: str, out: str) -> None:
    im = Image.open(os.path.join(ROOT, f'{kind}-portrait.webp')).convert('RGBA')
    px = np.array(im)
    h, w = px.shape[:2]
    keep = np.ones((h, w), dtype=np.uint8) * 255
    for side, pts in STRIPS[kind]:
        rows = np.arange(pts[0][0], pts[-1][0] + 1)
        cols = np.interp(rows, [p[0] for p in pts], [p[1] for p in pts])
        for y, x in zip(rows, cols):
            if side == 'L':
                keep[y, : int(round(x))] = 0
            else:
                keep[y, int(round(x)):] = 0
    soft = np.array(Image.fromarray(keep).filter(ImageFilter.GaussianBlur(0.7)), dtype=np.float32) / 255
    soft[keep == 0] = 0
    before = int((px[:, :, 3] > 24).sum())
    px[:, :, 3] = np.round(px[:, :, 3] * soft).astype(np.uint8)
    after = int((px[:, :, 3] > 24).sum())
    Image.fromarray(px).save(os.path.join(out, f'{kind}-portrait.webp'), quality=93, method=6)
    print(kind, 'pixels cleared', before - after)


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else ROOT
    os.makedirs(out, exist_ok=True)
    for k in STRIPS:
        clean(k, out)
