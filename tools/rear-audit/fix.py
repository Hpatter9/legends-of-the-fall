"""REAR-AUDIT's fixes in code (docs/notes/rear-audit.md): cels whose only fault is their size or place in the cel, set right in the sheet,
never repainted.

  Werewolf Brute, rear idle 4: the front's idle 4 is a deliberate crouch (knees bent, shoulders down, the same width), and the rear's
  echoes it, but the whole figure was drawn about 5% smaller as well, so he shrank each breath from behind. It is scaled (nearest
  neighbour: pixel art) to the width of the rear's idle 1 to 3, on their baseline and their foot's middle, keeping its crouch.

    python3 tools/rear-audit/fix.py        (idempotent: a cel already the others' width is left alone)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ART = Path('src/art/units')
UNITS = json.loads((ART / 'sheets.json').read_text())
# (sheet, row, the cel to fix (0 first), the cels to match)
FIXES = [('hero_res_werewolf_brute_back', 'idle', 3, [0, 1, 2])]


def box(cel):
    a = np.asarray(cel)[..., 3] >= 128
    ys, xs = np.nonzero(a)
    bottom = int(ys.max())
    foot = xs[ys >= bottom - 4]
    return int(xs.min()), int(xs.max()) + 1, bottom, (foot.min() + foot.max()) / 2


for sheet, row, fix, like in FIXES:
    lay = UNITS[sheet]
    w, h, per = lay['w'], lay['h'], lay['perRow']
    path = ART / f'{sheet}.png'
    im = Image.open(path).convert('RGBA')
    top = lay['rows'].index(row)
    def at(i):
        return ((i % per) * w, (top + i // per) * h)
    def cel(i):
        x, y = at(i)
        return im.crop((x, y, x + w, y + h))
    ref = [box(cel(i)) for i in like]
    want_w = float(np.median([r[1] - r[0] for r in ref]))
    base = int(np.median([r[2] for r in ref]))
    foot = float(np.median([r[3] for r in ref]))
    c = cel(fix)
    x0, x1, bottom, fx = box(c)
    k = want_w / (x1 - x0)
    if abs(k - 1) < 0.01:
        print(sheet, row, fix + 1, 'already matches')
        continue
    fig = c.crop(c.getbbox())
    bb = c.getbbox()
    big = fig.resize((round(fig.width * k), round(fig.height * k)), Image.NEAREST)
    # (the foot's middle and the baseline where the others' are)
    out = Image.new('RGBA', (w, h))
    ox = round(foot - (fx - bb[0]) * k)
    oy = round(base + 1 - (bottom + 1 - bb[1]) * k)
    out.alpha_composite(big, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy)))
    x, y = at(fix)
    im.paste(Image.new('RGBA', (w, h)), (x, y))
    im.paste(out, (x, y))
    im.save(path, optimize=True)
    print(sheet, row, fix + 1, f'scaled x{k:.3f}')
