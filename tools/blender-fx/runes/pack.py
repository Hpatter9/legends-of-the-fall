"""RUNE-FLOAT: pack the rune strips rendered by runes.py into the atlas the game draws (src/art/fx/rune/atlas.webp + atlas.json).

Run: python3 tools/blender-fx/runes/pack.py <rendered dir> [<out dir>]        (default src/art/fx/rune; a WebP, as the strips' soft glow is far smaller so)

Each frame is shrunk from twice its size (a box filter, colours weighted by their alpha so the edges stay clean) to its kept CELL px. One
row a kind, its frames along it. A frame strip of every kind over the bench's dark goes to <rendered dir>/contact.png.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/art/fx/rune'
CELL = 72
MS = 110
KINDS = ['ember', 'bulwark', 'arcana', 'gale', 'hawk', 'wellspring', 'warding', 'keystone']


def shrink(src):
    a = np.asarray(Image.open(src).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((CELL, CELL), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.03, 0, al)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


rows = []
strips = {}
for k in KINDS:
    files = sorted(glob.glob(os.path.join(SRC, k, '[0-9][0-9][0-9].png')))
    if not files:
        sys.exit(f'no frames for {k} in {SRC}')
    rows.append([shrink(f) for f in files])
    strips[k] = [0, len(rows) - 1, len(files)]
n = max(len(r) for r in rows)
atlas = Image.new('RGBA', (CELL * n, CELL * len(rows)), (0, 0, 0, 0))
for y, fs in enumerate(rows):
    for x, f in enumerate(fs):
        atlas.paste(f, (x * CELL, y * CELL))
os.makedirs(OUT, exist_ok=True)
atlas.save(os.path.join(OUT, 'atlas.webp'), 'WEBP', quality=88, method=6)
with open(os.path.join(OUT, 'atlas.json'), 'w') as f:
    json.dump({'cell': CELL, 'ms': MS, 'strips': strips}, f, indent=1)
print(f'atlas {atlas.width} x {atlas.height}, {os.path.getsize(os.path.join(OUT, "atlas.webp"))} bytes')
back = Image.new('RGBA', atlas.size, (30, 24, 20, 255))
back.alpha_composite(atlas)
back.convert('RGB').save(os.path.join(SRC, 'contact.png'))
