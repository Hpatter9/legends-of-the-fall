"""KING-FIRST art (PR #732): the King page's and the king pick's painted frames from art-source/king-first/, scaled to the page's size and
saved as webp for src/art/king/ (bundled into game.js, so they play offline): the tree's band, the node frames (4 states x 5 kinds), the king's
plate and the king card.

    python3 tools/king-first/ui_art.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art-source/king-first')
OUT = os.path.join(ROOT, 'src/art/king')
os.makedirs(OUT, exist_ok=True)
for name, scale in [('tree-band', 0.5), ('king-plate', 0.5), ('king-card', 0.5)]:  # (the card is cut to its arch below, and only the arch is kept)
    im = Image.open(os.path.join(SRC, f'{name}.png')).convert('RGBA')
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    path = os.path.join(OUT, f'{name}.webp')
    im.save(path, 'WEBP', quality=88, method=6)
    print(name, im.size, os.path.getsize(path))

# (the node frames: the painted sheet's frames do not sit on its 256-pixel grid (the Key Passive's star reaches up into the passives' row), so
# each is found by its solid pixels and laid centred in a clean 128-pixel cell; a row's four states share one size, so a frame does not grow
# or shrink as it is learnt)
import numpy as np
frames = Image.open(os.path.join(SRC, 'node-frames.png')).convert('RGBA')
solid = np.array(frames)[:, :, 3] > 200
def runs(v):
    out, s0 = [], None
    for i, x in enumerate(v):
        if x and s0 is None: s0 = i
        if not x and s0 is not None: out.append((s0, i)); s0 = None
    if s0 is not None: out.append((s0, len(v)))
    return out
CELL, MARGIN = 128, 12
sheet = Image.new('RGBA', (CELL * 4, CELL * 5))
bands = runs(solid.any(1))
assert len(bands) == 5, bands
for row, (r0, r1) in enumerate(bands):
    cols = runs(solid[r0:r1].any(0))
    assert len(cols) == 4, cols
    boxes = []
    for c0, c1 in cols:
        rr = runs(solid[r0:r1, c0:c1].any(1))
        boxes.append((c0, r0 + rr[0][0], c1, r0 + rr[-1][1]))
    side = max(max(b[2] - b[0], b[3] - b[1]) for b in boxes) + MARGIN * 2
    for col, (x0, y0, x1, y1) in enumerate(boxes):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        # (only this frame: its neighbours' edges, and the rows above and below, cleared halfway to them)
        left = 0 if col == 0 else (boxes[col - 1][2] + x0) // 2
        right = frames.width if col == 3 else (x1 + boxes[col + 1][0]) // 2
        top = 0 if row == 0 else (bands[row - 1][1] + r0) // 2
        bottom = frames.height if row == 4 else (r1 + bands[row + 1][0]) // 2
        own = Image.new('RGBA', frames.size)
        own.paste(frames.crop((left, top, right, bottom)), (left, top))
        piece = own.crop((round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))).resize((CELL, CELL), Image.LANCZOS)
        sheet.alpha_composite(piece, (col * CELL, row * CELL))
sheet.save(os.path.join(OUT, 'node-frames.webp'), 'WEBP', quality=88, method=6)
print('node-frames', sheet.size, os.path.getsize(os.path.join(OUT, 'node-frames.webp')))

# (the king card's arched window and crown alone, the top of the card, to frame each king's picture in the pick's rows)
card = Image.open(os.path.join(OUT, 'king-card.webp')).convert('RGBA')
arch = card.crop((0, 0, card.width, 345))
arch.save(os.path.join(OUT, 'king-arch.webp'), 'WEBP', quality=88, method=6)
print('king-arch', arch.size)
os.remove(os.path.join(OUT, 'king-card.webp'))
