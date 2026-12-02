"""MERGE-FLAIR: pack the merge effects rendered by merge.py into the atlas the game draws (src/art/fx/merge/atlas.png + atlas.json).

Run: python3 tools/blender-fx/merge/pack.py <rendered dir> [<out dir>]        (default src/art/fx/merge)

Each frame is shrunk from twice its size (a box filter, colours weighted by their alpha so the edges stay clean) to its kept CELL px; the
effects keep their soft edges (they are sampled smoothly in the game, as the aura atlas is). One row an effect, its frames along it.
A contact sheet of every strip over the board's brown goes to <rendered dir>/contact.png.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/art/fx/merge'
CELL = 96
MS = 90
FEET = 0.8
HERO = 1.6
PX = 32
EFFECTS = ['sparks', 'glint', 'flex', 'runes', 'skyshot', 'muzzle', 'soul', 'roar', 'ray', 'smoke', 'leaves', 'blood', 'bolt', 'waves',
           'splash', 'stars', 'flame', 'quake', 'shadow']


def shrink(path):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((CELL, CELL), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.03, 0, al)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


strips = {}
rows = []
for name in EFFECTS:
    files = sorted(glob.glob(os.path.join(SRC, name, '[0-9][0-9][0-9].png')))
    if not files:
        sys.exit(f'no frames for {name} in {SRC}')
    rows.append([shrink(f) for f in files])
    strips[name] = [0, len(rows) - 1, len(files)]
n = max(len(r) for r in rows)
atlas = Image.new('RGBA', (CELL * n, CELL * len(rows)), (0, 0, 0, 0))
for y, fs in enumerate(rows):
    for x, f in enumerate(fs):
        atlas.paste(f, (x * CELL, y * CELL))
os.makedirs(OUT, exist_ok=True)
atlas.save(os.path.join(OUT, 'atlas.png'), optimize=True)
with open(os.path.join(OUT, 'atlas.json'), 'w') as f:
    json.dump({'cell': CELL, 'ms': MS, 'feet': FEET, 'hero': HERO * PX / CELL, 'strips': strips}, f, indent=1)
print(f'atlas {atlas.width} x {atlas.height}, {os.path.getsize(os.path.join(OUT, "atlas.png"))} bytes')

back = Image.new('RGBA', atlas.size, (58, 46, 32, 255))
back.alpha_composite(atlas)
back.convert('RGB').save(os.path.join(SRC, 'contact.png'))
