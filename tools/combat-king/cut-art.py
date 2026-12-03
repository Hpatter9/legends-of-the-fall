"""COMBAT-KING-ART: the owner's painted king sheets (art-source/king-field/<ruler>-<sheet>.png, PR #768) cut into the field's sheets
(src/art/king-field/<ruler>-<sheet>.webp), which the build serves as ui/king-field/ and `render/kingField.ts` plays (docs/notes/combat-king-art.md).

Run: python3 tools/combat-king/cut-art.py [--quality 70] [--cell 192]

Each sheet is a strip of 224 px square frames. The paintings stand their rulers at slightly different sizes and places from sheet to sheet
(one ruler's idle 147 px tall, another's 200; a cast's feet 37 px left of the middle), so each sheet is lined up with the rest, never
repainted: scaled (LANCZOS) so its standing height comes to `TARGET` (an idle's by its median frame, a moment's by its first frame, which
is the ruler still standing before the pose; within `CLAMP`), and moved so its feet stand at the middle of the frame's foot, `FEET_Y` down,
one offset for the whole sheet so it does not jitter. A sheet scaled up can carry its glow past the frame's edge, which would cut it off in a
hard square, so every frame's alpha fades out over its last `EDGE` px. Written as WebP (alpha kept) at `--quality`; prints the bytes it wrote.
"""
import argparse, glob, json, os
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--quality', type=int, default=70)
ap.add_argument('--cell', type=int, default=192)
ap.add_argument('--src', default='art-source/king-field')
ap.add_argument('--out', default='src/art/king-field')
args = ap.parse_args()

CELL = 224          # the paintings' frames
FEET_Y = 212        # where their feet stand (px down a frame), as painted
TARGET = 196        # a standing ruler's height (px), as most are painted
CLAMP = (0.9, 1.36)
EDGE = 14           # px (at the out cell) over which a frame's alpha fades to nothing at its edges
os.makedirs(args.out, exist_ok=True)


def frames(im):
    return [im.crop((i * CELL, 0, (i + 1) * CELL, CELL)) for i in range(im.width // CELL)]


def measure(fr):
    a = np.asarray(fr)[..., 3] > 40
    ys, xs = np.nonzero(a)
    if not len(ys):
        return None
    low = xs[ys >= ys.max() - 8]
    return ys.max() - ys.min(), (low.min() + low.max()) / 2


# (ART-WIRE-5: a west idle whose east twin is a fuller sheet (more frames than `FULLER`, 8) is never drawn: the game mirrors the east one
#  (`sheetFrame` in src/kingRigRules.ts), so it is not cut, and an old cut of it is taken away, so the app does not carry it)
FULLER = 9
def width_of(path):
    return Image.open(path).width if os.path.exists(path) else 0


total = 0
written = 0
# (ART-WIRE-5: each ruler's casting hand at the cast's release, where its spell leaves (KING-CASTS): the tip of the painted reach in the
#  release frame (the arm and its light thrust furthest that way, above the waist), as shares of the frame from its bottom edge's middle)
HANDS = {}


def release_hand(strip, n, cell):
    r = max(1, -(-n * 42 // 100) - 1)          # the release frame, as `frameAt` in src/kingRigRules.ts plays it
    a = np.asarray(strip.crop((r * cell, 0, (r + 1) * cell, cell)))[..., 3] > 110
    feet = FEET_Y * cell / CELL
    rows = [(int(np.nonzero(a[y])[0].max()), y) for y in range(int(feet - 0.57 * cell)) if a[y].any()]
    x = max(rows)[0]
    y = float(np.mean([yy for xx, yy in rows if xx >= x - 4]))
    return [round((x - 8) / cell - 0.5, 3), round(y / cell - 1, 3)]

for path in sorted(glob.glob(f'{args.src}/*.png')):
    name = os.path.basename(path)[:-4]
    sheet = name.split('-', 1)[1]
    if sheet in ('idle-nw', 'idle-sw'):
        twin = path.replace(f'-{sheet}.png', f'-idle-{sheet[5]}e.png')
        if width_of(twin) // CELL >= FULLER:
            old = f'{args.out}/{name}.webp'
            if os.path.exists(old):
                os.remove(old)
            print(f'{name:28s} mirrored from its fuller twin: not cut')
            continue
    written += 1
    fs = frames(Image.open(path).convert('RGBA'))
    m = [measure(f) for f in fs]
    hs = [x[0] for x in m if x]
    feet = float(np.median([x[1] for x in m if x]))
    ref = float(np.median(hs)) if sheet.startswith('idle') else (m[0] or (max(hs), 0))[0]
    k = min(CLAMP[1], max(CLAMP[0], TARGET / max(1, ref)))
    out_cell = args.cell
    s = k * out_cell / CELL
    strip = Image.new('RGBA', (out_cell * len(fs), out_cell), (0, 0, 0, 0))
    for i, f in enumerate(fs):
        big = f.resize((round(CELL * s), round(CELL * s)), Image.LANCZOS)
        # (the feet, scaled about the frame's corner, put at the middle of the foot)
        dx = round(out_cell / 2 - feet * s)
        dy = round(FEET_Y * out_cell / CELL - FEET_Y * s)
        cell = Image.new('RGBA', (out_cell, out_cell), (0, 0, 0, 0))
        cell.alpha_composite(big, (max(0, dx), max(0, dy)), (max(0, -dx), max(0, -dy)))
        # (the edges faded: a glow carried past the frame ends softly, never in a hard square; the feet, `FEET_Y` down, are clear of it)
        a = np.asarray(cell, dtype=np.float32).copy()
        ramp = np.clip(np.minimum(np.arange(out_cell), np.arange(out_cell)[::-1]) / EDGE, 0, 1)
        ramp_y = ramp.copy()
        ramp_y[out_cell // 2:] = 1.0
        a[..., 3] *= ramp[None, :] * ramp_y[:, None]
        cell = Image.fromarray(a.astype(np.uint8), 'RGBA')
        strip.paste(cell, (i * out_cell, 0))
    if sheet == 'cast':
        HANDS[name.split('-')[0]] = release_hand(strip, len(fs), out_cell)
    dst = f'{args.out}/{name}.webp'
    strip.save(dst, 'WEBP', quality=args.quality, method=6, exact=False)
    total += os.path.getsize(dst)
    print(f'{name:28s} x{k:.2f} feet {feet:5.1f} -> {os.path.getsize(dst) // 1024} KB')
print(f'{written} sheets, {total / 1024 / 1024:.2f} MB')
with open('src/kingHandData.ts', 'w') as f:
    f.write('// ART-WIRE-5: each ruler\'s casting hand at the cast\'s release, measured from its painted cast sheet by tools/combat-king/cut-art.py\n')
    f.write('// (written by it; do not edit by hand): [across, down] as shares of the king\'s frame from the middle of its bottom edge, where the field\n')
    f.write('// anchors it (facing east; mirrored to face west). KING-CASTS\' spell leaves from here (`render/kingField.ts`).\n')
    f.write(f'export const CAST_HAND: Readonly<Record<string, readonly [number, number]>> = {json.dumps(HANDS)};\n')
