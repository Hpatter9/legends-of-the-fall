"""WAR-TABLE-RANKS: pack the legendary flame's two strips rendered by flame.py into the atlas the war table draws
(src/art/war-table/legend-flame.webp, served as ui/war-table/legend-flame.webp and cached for offline play by build.mjs) and its numbers
(src/warTableFlameData.ts).

Run: python3 tools/blender-fx/ranks/pack.py <rendered dir>

Each frame is shrunk from twice its size (colours weighted by their alpha, so the soft edges stay clean). Row 0 the flames behind the
rim, row 1 those before it; the frames along each row.
"""
import glob, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, 'src', 'art', 'war-table', 'legend-flame.webp')
DATA = os.path.join(ROOT, 'src', 'warTableFlameData.ts')
CELL = 192
MS = 150
# (as flame.py stages it, in kept px (its 256 px frame shrunk to CELL): the rim's middle, its half-width and half-depth (24 degrees down: sin 24 of its half-width))
RING = {'x': 96, 'y': 142.5, 'rx': 75, 'ry': 30.5}


def shrink(src):
    a = np.asarray(Image.open(src).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((CELL, CELL), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.02, 0, al)
    # (light as cover: a pale flame's dim pixels are see-through, its bright ones solid and bright, so laid down plainly it reads as light
    #  added, never as a grey film; the game lays it down without the costlier added blend)
    lum = rgb.max(axis=-1, keepdims=True)
    al = al * np.clip(lum * 1.15, 0, 1)
    rgb = np.where(lum > 0.002, rgb / np.maximum(lum, 0.002), 0) * np.clip(0.55 + 0.45 * lum, 0, 1)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


rows = [[shrink(f) for f in sorted(glob.glob(os.path.join(SRC, w, '[0-9][0-9][0-9].png')))] for w in ('back', 'front')]
n = len(rows[0])
assert n and all(len(r) == n for r in rows), 'both strips, the same length'
atlas = Image.new('RGBA', (CELL * n, CELL * 2), (0, 0, 0, 0))
for y, fs in enumerate(rows):
    for x, f in enumerate(fs):
        atlas.paste(f, (x * CELL, y * CELL))
atlas.save(OUT, 'WEBP', quality=72, method=6)
# (each row's painted part, over all its frames: the game copies only that, not the empty rest of each cell)
boxes = []
for y in range(2):
    al = np.asarray(atlas)[y * CELL:(y + 1) * CELL, :, 3].reshape(CELL, n, CELL).max(axis=1)
    ys, xs = np.nonzero(al > 2)
    boxes.append([int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1])
print('legend-flame', atlas.size, os.path.getsize(OUT) // 1024, 'KB')
with open(DATA, 'w') as f:
    f.write('// WAR-TABLE-RANKS: the legendary base\'s ghostly flame, rendered in Blender by tools/blender-fx/ranks/flame.py and packed by pack.py\n')
    f.write('// beside it (written by it; do not edit by hand): ui/war-table/legend-flame.webp, row 0 the flames behind the rim, row 1 those\n')
    f.write('// before it, `frames` square cells of `cell` px along each, one every `ms`; `ring` the rim in a cell (its middle, half-width and\n')
    f.write('// half-depth, px), laid on each plinth\'s own rim (`TablePiece.rim`).\n')
    f.write('// `box` each row\'s painted part in a cell (x0, y0, x1, y1), all that is copied.\n')
    f.write(f"export const FLAME = {{ cell: {CELL}, frames: {n}, ms: {MS}, ring: {{ x: {RING['x']}, y: {RING['y']}, rx: {RING['rx']}, ry: {RING['ry']} }}, box: [{boxes[0]}, {boxes[1]}] }} as const;\n")
