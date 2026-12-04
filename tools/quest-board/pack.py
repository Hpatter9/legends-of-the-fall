# QUEST-BOARD (docs/notes/quest-board.md): packs the owner's quest board paintings (art-source/quest-board/, PR #816) for the game.
#   python3 tools/quest-board/pack.py
# Each picture to src/art/quest-board/<name>.webp (served as ui/quest-board/<name>.webp and cached for offline by build.mjs), sized to the
# largest it is drawn at three device pixels to a CSS pixel, never above its painted size, never repainted:
#   the board                drawn up to about 380 x 620 CSS px: kept at its painted 1080 x 1560;
#   the twelve papers        read full size up to 440 CSS px across: kept at their painted sizes (the open and sealed of a kind share a
#                            canvas, so they swap in place, and are not trimmed);
#   the seal strip           three cells (whole, cracked, broken) drawn up to 34 CSS px: kept at 128 px a cell;
#   the stamp's frame        drawn up to about 230 CSS px across: kept at 640 x 240;
#   the scraps strip         four cells drawn about 34 CSS px across: brought down to 108 px a cell;
#   the nail and its flag    drawn about 12 and 16 CSS px: trimmed to their paint (about three times that).
# The places the game reads from the paintings (the board's plank panel, each paper's nail hole or painted pin, an open letter's and
# scroll's seal mark, each paper's plain room for its words, the stamp's inside) are written to src/questBoardArtData.ts, as shares of each
# picture's size. The holes are found in the paint (a clear gap enclosed by the paper near its top middle); the rest were measured by eye on
# the paintings and checked drawn over them (docs/samples/quest-board/).
import json, os
import numpy as np
from PIL import Image

SRC = 'art-source/quest-board'
OUT = 'src/art/quest-board'
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.webp'):
        os.remove(f'{OUT}/{f}')

def save(im, name, q=84):
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=q, method=6)
    return {'file': f'ui/quest-board/{name}.webp', 'w': im.width, 'h': im.height}

def trim(im, pad=2):
    x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    box = (max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad))
    return im.crop(box), box

def hole(im):
    """A paper's nail hole: the clear pixels enclosed by the paper in its top band, near the middle (as shares of its size)."""
    a = np.asarray(im)[..., 3]
    H, W = a.shape
    ys, _ = np.nonzero(a > 40)
    top = ys.min()
    pts = []
    for y in range(top, top + int(0.2 * H)):
        row = a[y]
        op = np.nonzero(row > 40)[0]
        if len(op) < 2:
            continue
        for x in range(int(0.38 * W), int(0.62 * W)):
            if row[x] < 40 and op.min() < x < op.max() and (a[top:y, x] > 40).any() and (a[y:y + int(0.1 * H), x] > 40).any():
                pts.append((x, y))
    if not pts:
        return None
    p = np.array(pts)
    return [round(float(p[:, 0].mean()) / W, 4), round(float(p[:, 1].mean()) / H, 4)]

art = {}
board = Image.open(f'{SRC}/board.png').convert('RGBA')
# (the plank panel between the posts, under the carved beam and above the posts' feet)
art['board'] = {**save(board, 'board', 82), 'panel': [0.165, 0.245, 0.83, 0.855]}

# Each kind's room for its words [left, top, right, bottom] as shares of its canvas, open and sealed: clear of the painted fold, ribbon,
# seal, border and rods.
TEXT = {
    'parchment': {'open': [0.13, 0.17, 0.13, 0.1], 'sealed': [0.13, 0.2, 0.2, 0.1]},
    'notice': {'open': [0.11, 0.14, 0.11, 0.12], 'sealed': [0.11, 0.18, 0.2, 0.12]},
    'letter': {'open': [0.1, 0.2, 0.1, 0.2], 'sealed': [0.11, 0.24, 0.11, 0.48]},
    'wanted': {'open': [0.12, 0.1, 0.12, 0.09], 'sealed': [0.11, 0.16, 0.11, 0.09]},
    'scroll': {'open': [0.1, 0.17, 0.1, 0.17], 'sealed': [0.1, 0.16, 0.1, 0.55]},
    'card': {'open': [0.08, 0.2, 0.08, 0.1], 'sealed': [0.08, 0.2, 0.08, 0.12]},
}
# The painted brass pin of the parchment (no nail is driven there: its flag hangs from the pin), the scroll's top rod (no hole: its nail
# goes through the rod's middle), and the seal's mark an open letter and scroll keep (the broken seal is laid on it).
PIN = {'parchment': [0.5, 0.045]}
ROD = {'scroll': [0.5, 0.075]}
MARK = {'letter': [0.45, 0.86], 'scroll': [0.5, 0.48]}
# (and where the sealed letter's and scroll's whole seal is painted: the seal cracks there as the paper is first opened)
SEALED = {'letter': [0.5, 0.6], 'scroll': [0.49, 0.52]}
papers = {}
for kind in TEXT:
    e = {}
    for state in ('open', 'sealed'):
        name = f'paper-{kind}' + ('-sealed' if state == 'sealed' else '')
        im = Image.open(f'{SRC}/{name}.png').convert('RGBA')
        e[state] = {**save(im, name, 84), 'nail': PIN.get(kind) or ROD.get(kind) or hole(im)}
    e['painted pin'] = kind in PIN
    e['text'] = TEXT[kind]
    if kind in MARK:
        e['mark'] = MARK[kind]
        e['sealedSeal'] = SEALED[kind]
    papers[kind] = e
art['papers'] = papers

seal = Image.open(f'{SRC}/seal.png').convert('RGBA')
art['seal'] = {**save(seal, 'seal', 88), 'cells': 3}
stamp = Image.open(f'{SRC}/stamp.png').convert('RGBA')
art['stamp'] = {**save(stamp, 'stamp', 88), 'inside': [0.08, 0.2, 0.08, 0.2]}
scraps = Image.open(f'{SRC}/scraps.png').convert('RGBA')
scraps = scraps.resize((432, 108), Image.LANCZOS)
# (parchment, notice, wanted poster, letter, as painted)
art['scraps'] = {**save(scraps, 'scraps', 86), 'cells': 4, 'order': ['parchment', 'notice', 'wanted', 'letter']}
nail, nb = trim(Image.open(f'{SRC}/nail.png').convert('RGBA'))
art['nail'] = save(nail, 'nail', 90)
flag, fb = trim(Image.open(f'{SRC}/nail-flag.png').convert('RGBA'))
art['flag'] = save(flag, 'nail-flag', 90)

with open('src/questBoardArtData.ts', 'w') as f:
    f.write('// QUEST-BOARD: written by tools/quest-board/pack.py from the owner\'s paintings (art-source/quest-board/, PR #816). Each picture\'s file\n')
    f.write('// (served as ui/quest-board/<name>.webp, cached for offline by build.mjs) and size, and the places the game reads from them as shares of\n')
    f.write('// each picture\'s size: the board\'s plank panel; each paper\'s nail (its hole, its painted pin, or the scroll\'s rod), its seal\'s mark and its\n')
    f.write('// room for words [left, top, right, bottom]; the stamp\'s inside. Do not edit by hand.\n')
    f.write(f'export const QB_ART = {json.dumps(art)} as const;\n')
total = sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))
print(len(os.listdir(OUT)), 'files,', round(total / 1024), 'KB')
print(json.dumps({k: (v['open']['nail'], v['sealed']['nail']) for k, v in papers.items()}))
