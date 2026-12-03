"""KING-CASTS: pack the pieces rendered by casts.py into the sheets the field draws (docs/notes/king-casts.md).

Run: python3 tools/blender-fx/king-casts/pack.py <rendered dir> [<out dir>]        (default src/art/fx/king-casts)

Writes, as WebP:
  elements.webp   a row a piece (`ELEMENTS`, in order), `FRAMES` square cells of `CELL` px
  beams.webp      the four bolts and the pillar, cells of `BEAM_W` x `BEAM_H`
  sigils.webp     the ten rulers' sigils, cells of `SIGIL` px
and casts.json naming the rows. Each frame is shrunk from twice its size (a box filter, colours weighted by their alpha). The build copies
them to ui/king-casts/ and the service worker caches them. A contact sheet of every piece over the board's brown goes to
<rendered dir>/contact.png.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/art/fx/king-casts'
CELL = 64
FRAMES = 8
BEAM_W, BEAM_H = 48, 192
SIGIL = 96
QUALITY = 78
ELEMENTS = ['fireball', 'burst', 'shard', 'ring', 'vine', 'glint', 'wisp', 'flare', 'dome', 'vortex', 'spear', 'gust', 'orb']
SIGILS = ['iron_stag', 'sun_viper', 'frost_witch', 'ash_empress', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress']


def shrink(path, w, h):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)
    p = np.asarray(im, dtype=np.float32) / 255
    al = p[..., 3:]
    rgb = np.where(al > 0.002, p[..., :3] / np.maximum(al, 0.002), 0)
    al = np.where(al < 0.02, 0, al)
    return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')


def frames(name):
    fs = sorted(glob.glob(os.path.join(SRC, name, '[0-9][0-9][0-9].png')))
    if not fs:
        sys.exit(f'no frames for {name} in {SRC}')
    return fs


os.makedirs(OUT, exist_ok=True)
el = Image.new('RGBA', (CELL * FRAMES, CELL * len(ELEMENTS)), (0, 0, 0, 0))
for j, name in enumerate(ELEMENTS):
    for i, f in enumerate(frames(name)[:FRAMES]):
        el.paste(shrink(f, CELL, CELL), (i * CELL, j * CELL))
beams = frames('beam')
bm = Image.new('RGBA', (BEAM_W * len(beams), BEAM_H), (0, 0, 0, 0))
for i, f in enumerate(beams):
    bm.paste(shrink(f, BEAM_W, BEAM_H), (i * BEAM_W, 0))
sg = Image.new('RGBA', (SIGIL * len(SIGILS), SIGIL), (0, 0, 0, 0))
for i, f in enumerate(frames('sigil')):
    sg.paste(shrink(f, SIGIL, SIGIL), (i * SIGIL, 0))
total = 0
for name, im in (('elements', el), ('beams', bm), ('sigils', sg)):
    dst = os.path.join(OUT, f'{name}.webp')
    im.save(dst, 'WEBP', quality=QUALITY, method=6)
    total += os.path.getsize(dst)
with open(os.path.join(OUT, 'casts.json'), 'w') as f:
    json.dump({'cell': CELL, 'frames': FRAMES, 'elements': ELEMENTS, 'beam': [BEAM_W, BEAM_H], 'bolts': 4, 'sigil': SIGIL, 'sigils': SIGILS}, f, indent=1)
print(f'king casts: {total / 1024:.0f} KB')
# (the contact sheet: each piece at twice its kept size over the board's brown)
k = 2
W = max(el.width, bm.width, sg.width) * k
sheet = Image.new('RGBA', (W, (el.height + bm.height + sg.height) * k), (58, 46, 32, 255))
y = 0
for im in (el, bm, sg):
    sheet.alpha_composite(im.resize((im.width * k, im.height * k), Image.NEAREST), (0, y))
    y += im.height * k
sheet.convert('RGB').save(os.path.join(SRC, 'contact.png'))
