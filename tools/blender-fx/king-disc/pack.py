"""KING-DISC: pack the discs rendered by disc.py into the sheets the field draws (docs/notes/combat-king-art.md).

Run: python3 tools/blender-fx/king-disc/pack.py <rendered dir> [<out dir>]        (default src/art/fx/king-disc)

Writes <ruler>.webp, the turning loop (one row of `FRAMES` square cells of `CELL` px), and trails.webp, every ruler's shed speck's life (a
row a ruler, `TRAIL` cells of `TRAIL_CELL` px), with discs.json naming the rows. Each frame is shrunk from twice its size (a box filter,
colours weighted by their alpha). The build copies them to ui/king-disc/ and the service worker caches them. A contact sheet of every
loop over the board's brown goes to <rendered dir>/contact.png.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/art/fx/king-disc'
CELL = 144
TRAIL_CELL = 48
QUALITY = 80
# (each disc's glow on the field, the breathing pool of light under it: blue, or the ruler's own as its disc is rendered, disc.py's `core`
# and `glow`)
AURA = {'frost_witch': '#3f9eff', 'moon_oracle': '#3f9eff', 'starlit_empress': '#3f9eff', 'storm_corsair': '#3f9eff', 'ember_sovereign': '#ff7a1f',
        'ash_empress': '#d9341a', 'sun_viper': '#ffc229', 'gilded_necromancer': '#80e038', 'iron_stag': '#ff8028', 'rose_duchess': '#f5337a'}
RULERS = ['ash_empress', 'ember_sovereign', 'frost_witch', 'gilded_necromancer', 'iron_stag', 'moon_oracle', 'rose_duchess', 'starlit_empress', 'storm_corsair', 'sun_viper']


def shrink(path, cell):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((cell, cell), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.02, 0, al)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


os.makedirs(OUT, exist_ok=True)
total = 0
loops = {}
contact = []
for r in RULERS:
    fs = sorted(glob.glob(os.path.join(SRC, r, '[0-9][0-9][0-9].png')))
    if not fs:
        sys.exit(f'no frames for {r} in {SRC}')
    strip = Image.new('RGBA', (CELL * len(fs), CELL), (0, 0, 0, 0))
    for i, f in enumerate(fs):
        strip.paste(shrink(f, CELL), (i * CELL, 0))
    dst = os.path.join(OUT, f'{r}.webp')
    strip.save(dst, 'WEBP', quality=QUALITY, method=6)
    total += os.path.getsize(dst)
    loops[r] = len(fs)
    contact.append(strip)
trails = None
rows = {}
for j, r in enumerate(RULERS):
    fs = sorted(glob.glob(os.path.join(SRC, f'{r}-trail', '[0-9][0-9][0-9].png')))
    if trails is None:
        trails = Image.new('RGBA', (TRAIL_CELL * len(fs), TRAIL_CELL * len(RULERS)), (0, 0, 0, 0))
    for i, f in enumerate(fs):
        trails.paste(shrink(f, TRAIL_CELL), (i * TRAIL_CELL, j * TRAIL_CELL))
    rows[r] = [j, len(fs)]
dst = os.path.join(OUT, 'trails.webp')
trails.save(dst, 'WEBP', quality=QUALITY, method=6)
total += os.path.getsize(dst)
with open(os.path.join(OUT, 'discs.json'), 'w') as f:
    json.dump({'cell': CELL, 'discY': 0.42, 'unitPx': 50, 'frames': loops, 'trailCell': TRAIL_CELL, 'trails': rows, 'aura': AURA}, f, indent=1)
print(f'{len(RULERS)} discs and their trails, {total / 1024:.0f} KB')
w = max(s.width for s in contact)
sheet = Image.new('RGBA', (w, CELL * len(contact)), (58, 46, 32, 255))
for j, s in enumerate(contact):
    sheet.alpha_composite(s, (0, j * CELL))
sheet.convert('RGB').save(os.path.join(SRC, 'contact.png'))
