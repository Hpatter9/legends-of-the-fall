# WAR-TABLE: the owner's paintings for the war table (art-source/war-table/, docs/notes/war-table-art-prompts.md) cut and packed for the
# game: each piece trimmed to itself, its foot found (where it stands on the map: the middle of its base, a little up from its lowest
# edge), WebP into src/art/war-table/ (served as ui/war-table/<name>.webp, cached for offline play by build.mjs), and each one's size and
# marks in src/warTableArtData.ts. The table and the map are packed at `BASE_RES` times the world's px (1: the canvas the game lays them on).
#   python3 tools/war-table/pack.py
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art-source', 'war-table')
OUT = os.path.join(ROOT, 'src', 'art', 'war-table')
DATA = os.path.join(ROOT, 'src', 'warTableArtData.ts')
# (the world, as src/warTableRules.ts has it: the table, and the map lying on it)
TABLE = (1500, 2300)
MAP = (1160, 1960)
BASE_RES = 1.0

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.webp'):
        os.remove(os.path.join(OUT, f))


def trim(im, pad=4):
    a = np.array(im.getchannel('A'))
    a[a < 12] = 0
    ys, xs = np.nonzero(a)
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
    x1, y1 = min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad)
    return (x0, y0, x1, y1)


def base_of(im, box):
    """A piece's base: the middle of its lowest band of solid paint, and how wide that band is (the plinth's width, by which the game
    sizes the piece)."""
    a = np.array(im.getchannel('A'))[box[1]:box[3], box[0]:box[2]]
    rows = np.nonzero((a > 200).sum(axis=1) > 0)[0]
    bottom = rows.max()
    band = a[max(0, bottom - 70):bottom - 10] > 200
    cols = np.nonzero(band.any(axis=0))[0]
    return (float(cols.min() + cols.max()) / 2, float(bottom - 16), float(cols.max() - cols.min()))


PIECES = {}
def piece(name, src=None, foot=None, extra=None):
    im = Image.open(os.path.join(SRC, (src or name) + '.png')).convert('RGBA')
    box = tuple(int(v) for v in trim(im))
    fx, fy, bw = base_of(im, box)
    if foot:
        fx, fy = foot[0] - box[0], foot[1] - box[1]
    out = im.crop(box)
    out.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=86, method=6)
    rec = {'w': out.width, 'h': out.height, 'foot': [round(fx, 1), round(fy, 1)], 'base': round(bw, 1)}
    for k, (x, y) in (extra or {}).items():
        rec[k] = [round(x - box[0], 1), round(y - box[1], 1)]
    PIECES[name] = rec
    print(name, rec, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', flush=True)


for army in ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']:
    piece(f'army-{army}')
# (the mystery's mist spreads past its plinth: its foot is the plinth's, measured from the painting)
piece('mystery', foot=(330, 572))
# (the keep's plinth: its foot on the map, and the middle of its wooden top, where the keep's miniature stands)
piece('keepbase', foot=(405, 600), extra={'top': (410, 305)})
piece('dagger', foot=(98, 342))
piece('seal', 'seal-beaten', foot=(150, 168))
piece('candle', foot=(120, 386), extra={'tip': (123, 30)})
piece('weight', foot=(121, 228))

# (the table and the map, at the canvas's own scale)
table = Image.open(os.path.join(SRC, 'table.png')).convert('RGB').resize((round(TABLE[0] * BASE_RES), round(TABLE[1] * BASE_RES)), Image.LANCZOS)
table.save(os.path.join(OUT, 'table.webp'), 'WEBP', quality=80, method=6)
mp = Image.open(os.path.join(SRC, 'map.png')).convert('RGBA').resize((round(MAP[0] * BASE_RES), round(MAP[1] * BASE_RES)), Image.LANCZOS)
mp.save(os.path.join(OUT, 'map.webp'), 'WEBP', quality=84, method=6)
for n in ('table', 'map'):
    print(n, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB', flush=True)

with open(DATA, 'w') as f:
    f.write('// WAR-TABLE: the owner\'s paintings for the war table, packed by tools/war-table/pack.py (written by it; do not edit by hand). Each\n')
    f.write('// piece: its size (px), its foot (where it stands on the map, px from its top left), the width of its base (by which the game sizes\n')
    f.write('// it), and for the keep\'s plinth the middle of its top, for the candle its wick\'s tip. Served as ui/war-table/<name>.webp; the table\n')
    f.write('// and the map (`table.webp`, `map.webp`) are packed at `BASE_RES` times the world\'s px.\n')
    f.write('export interface TablePiece { w: number; h: number; foot: [number, number]; base: number; top?: [number, number]; tip?: [number, number] }\n')
    f.write(f'export const TABLE_PIECES: Record<string, TablePiece> = {json.dumps(PIECES)};\n')
    f.write(f'export const BASE_RES = {BASE_RES};\n')
print('done', flush=True)
