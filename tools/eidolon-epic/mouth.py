"""Where Askel's jaws are in each frame of his blast strip (EIDOLON-EPIC 3, docs/notes/eidolon-epic.md), so his torrent leaves his mouth
frame by frame: `ASKEL_MOUTH` in src/eidolonEpicRules.ts.

Run: python3 tools/eidolon-epic/mouth.py [src/art/eidolons/fx/motion-askel-blast.webp]

The strip is painted facing left. In each frame: the tip of his upper jaw is the leftmost solid pixel of his head; the fire in his throat
is the bright orange behind it; the mouth is a little in from the tip, half way down to the fire. The points are smoothed over the loop
(each with its neighbours) so the torrent does not jitter.
"""
import sys
import numpy as np
from PIL import Image

path = sys.argv[1] if len(sys.argv) > 1 else 'src/art/eidolons/fx/motion-askel-blast.webp'
im = np.asarray(Image.open(path).convert('RGBA')).astype(float)
fw = im.shape[0]
n = im.shape[1] // fw
pts = []
for i in range(n):
    f = im[:, i * fw:(i + 1) * fw]
    a = f[..., 3] > 100
    top, bot = int(fw * 0.13), int(fw * 0.52)
    left = np.array([(np.argmax(a[y]) if a[y].any() else fw) for y in range(top, bot)])
    yu = int(np.argmin(left[: (bot - top) // 2])) + top
    xu = int(left[yu - top])
    win = f[yu:yu + int(fw * 0.14), xu:xu + int(fw * 0.1)]
    hot = (win[..., 0] > 200) & (win[..., 1] > 90) & (win[..., 3] > 100)
    ys, _ = np.nonzero(hot)
    cy = ys.mean() + yu if len(ys) else yu + fw * 0.06
    pts.append((xu + fw * 0.026, (yu + cy) / 2 + fw * 0.01))
sm = [tuple(round((pts[(i - 1) % n][k] + 2 * pts[i][k] + pts[(i + 1) % n][k]) / 4) for k in (0, 1)) for i in range(n)]
print(f'// ({n} frames of {fw} px)')
print('[' + ', '.join(f'[{x}, {y}]' for x, y in sm) + ']')
