"""Where Aurelan's eyes are in each frame of his emblem and slam strips (EIDOLON-EPIC 4, docs/notes/eidolon-epic.md), so his burning eyes
are drawn on them frame by frame: `AURELAN_EYES` in src/eidolonEpicRules.ts.

Run: python3 tools/eidolon-epic/eyes.py [strip.webp ...]

His eyes are too small to find by their colour, so his face is found instead: the strips face left, and the tip of his nose is the leftmost
solid pixel in the band of his head (below the top of his mane, above his chest). His eyes sit a set step up and back from it (`EYE`, in
the strip's own px, measured on frames 0 and 12 of the emblem strip and 4 and 16 of the slam strip); the points are smoothed with their
neighbours so the eyes do not jitter.
"""
import sys
import numpy as np
from PIL import Image

EYE = ((7, -8), (13, -10))
paths = sys.argv[1:] or ['src/art/eidolons/fx/motion-aurelan-emblem.webp', 'src/art/eidolons/fx/motion-aurelan-slam.webp']
for path in paths:
    im = np.asarray(Image.open(path).convert('RGBA'))
    fw = im.shape[0]
    n = im.shape[1] // fw
    noses = []
    for i in range(n):
        a = im[:, i * fw:(i + 1) * fw, 3] > 120
        rows = np.nonzero(a.any(axis=1))[0]
        top, bot = rows[0], rows[-1]
        h = bot - top
        best = None
        for y in range(int(top + 0.12 * h), int(top + 0.45 * h)):
            xs = np.nonzero(a[y])[0]
            if len(xs) and (best is None or xs[0] < best[0]):
                best = (int(xs[0]), y)
        noses.append(best)
    sm = [(round((noses[i - 1][0] + 2 * noses[i][0] + noses[(i + 1) % n][0]) / 4), round((noses[i - 1][1] + 2 * noses[i][1] + noses[(i + 1) % n][1]) / 4)) if 0 < i < n - 1 else noses[i] for i in range(n)]
    eyes = [[[x + dx, y + dy] for dx, dy in EYE] for x, y in sm]
    print(f'// {path} ({n} frames of {fw} px): [left eye, right eye] a frame')
    print('[' + ', '.join(f'[[{a[0]}, {a[1]}], [{b[0]}, {b[1]}]]' for a, b in eyes) + ']')
