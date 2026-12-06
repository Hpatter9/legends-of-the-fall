"""RELIC-FX: pack the strips rendered by relics.py into the two atlases the game draws (src/art/fx/relic/frames.webp, moments.webp and
relic.json).

Run: python3 tools/blender-fx/relics/pack.py <rendered dir> [<out dir>]        (default src/art/fx/relic)

Each frame is shrunk from twice its size (a box filter, colours weighted by their alpha so the edges stay clean) to its kept CELL px. One
row a strip, its frames along it. A strip of each over a dark page goes to <rendered dir>/contact-frames.png and contact-moments.png.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/art/fx/relic'
CELL = 144
FRAMES = ['common', 'rare', 'epic', 'legendary', 'unique']
MOMENTS = ['pulse', 'ring', 'burst', 'crack', 'ripple', 'wisp', 'flare']


def shrink(src):
    a = np.asarray(Image.open(src).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((CELL, CELL), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.03, 0, al)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


os.makedirs(OUT, exist_ok=True)
meta = {'cell': CELL}
for name, kinds, q in (('frames', FRAMES, 86), ('moments', MOMENTS, 82)):
    rows = []
    strips = {}
    for k in kinds:
        files = sorted(glob.glob(os.path.join(SRC, k, '[0-9][0-9][0-9].png')))
        if not files:
            sys.exit(f'no frames for {k} in {SRC}')
        rows.append([shrink(f) for f in files])
        strips[k] = [len(rows) - 1, len(files)]
    n = max(len(r) for r in rows)
    sheet = Image.new('RGBA', (CELL * n, CELL * len(rows)), (0, 0, 0, 0))
    for y, fs in enumerate(rows):
        for x, f in enumerate(fs):
            sheet.paste(f, (x * CELL, y * CELL))
    path = os.path.join(OUT, f'{name}.webp')
    sheet.save(path, 'WEBP', quality=q, method=6)
    meta[name] = {'cols': n, 'strips': strips}
    print(f'{name} {sheet.width} x {sheet.height}, {os.path.getsize(path)} bytes')
    back = Image.new('RGBA', sheet.size, (26, 22, 30, 255))
    back.alpha_composite(sheet)
    back.convert('RGB').save(os.path.join(SRC, f'contact-{name}.png'))
with open(os.path.join(OUT, 'relic.json'), 'w') as f:
    json.dump(meta, f, indent=1)
