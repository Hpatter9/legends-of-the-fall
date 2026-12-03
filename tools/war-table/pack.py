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
    # (the legend's flame is packed by tools/blender-fx/ranks/pack.py, the quest notes by tools/hero-field/pack.py: kept)
    if f.endswith('.webp') and not f.startswith('legend-') and not f.startswith('quest-'):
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


def close_bottom(im):
    """A painting whose round base runs off the bottom of its canvas (the keep's plinth, the candle's foot): the base's lowest rows
    are carried on down along its own curve (the half-width of the solid paint fitted as an ellipse, so its square falls as a
    quadratic) with the last row's own paint drawn in to each narrower row, and the soft shadow beyond the base fading out, so no
    flat edge or square corner shows on the map; a base still widening at the edge fades out over its last rows. Nothing else is
    touched."""
    a = np.array(im)
    alpha = a[:, :, 3]
    if not (alpha[-1] > 200).any():
        return im
    ys, ws, cs = [], [], []
    for y in range(im.height - 20, im.height):
        xs = np.nonzero(alpha[y] > 200)[0]
        if len(xs):
            ys.append(y), ws.append(((xs.max() - xs.min()) / 2) ** 2), cs.append((xs.max() + xs.min()) / 2)
    fit = np.polyfit(ys, ws, 2)
    if ws[-1] >= ws[0]:
        # (a base still widening at the edge (the candle's foot) cannot be carried on: its last rows fade out instead)
        a[-14:, :, 3] = (a[-14:, :, 3] * np.linspace(1, 0, 14)[:, None] ** 1.5).astype(np.uint8)
        return Image.fromarray(a, 'RGBA')
    cx = float(np.mean(cs[-10:]))
    last = a[-1].astype(np.float32)
    xs = np.nonzero(alpha[-1] > 200)[0]
    l, r = int(xs.min()), int(xs.max())
    shade = float(np.mean([last[max(0, l - 8), 3], last[min(im.width - 1, r + 8), 3]]))
    rows = []
    for y in range(im.height, im.height + 120):
        w2 = np.polyval(fit, y)
        if w2 <= 4:
            break
        rows.append(np.sqrt(w2))
    out = np.zeros((im.height + len(rows), im.width, 4), np.uint8)
    out[:im.height] = a
    for i, w in enumerate(rows):
        t = (i + 1) / (len(rows) + 1)
        row = np.zeros((im.width, 4), np.float32)
        # (the shadow and haze beyond the base, fading out)
        row[:, :3] = last[:, :3]
        row[:, 3] = last[:, 3] * (1 - t) ** 2
        # (under where the base was, round its narrowing rim: its contact shadow, as dark as the painted shadow beside it)
        row[l:r + 1, :3] = (34, 22, 12)
        row[l:r + 1, 3] = shade * (1 - t) ** 2
        # (the base's own paint, from the last row squeezed into this row's width)
        x0, x1 = int(round(cx - w)), int(round(cx + w))
        if x1 > x0:
            src = np.linspace(l, r, x1 - x0 + 1)
            for c in range(4):
                row[x0:x1 + 1, c] = np.interp(src, np.arange(im.width), last[:, c])
            # (the rim darkens as it turns under)
            row[x0:x1 + 1, :3] *= 1 - 0.25 * t
        out[im.height + i] = np.clip(row, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


PIECES = {}
def piece(name, src=None, foot=None, extra=None):
    painted = Image.open(os.path.join(SRC, (src or name) + '.png')).convert('RGBA')
    # (the base is measured on the painting as painted; a base closed below the canvas only adds rows under it)
    fx, fy, bw = base_of(painted, tuple(int(v) for v in trim(painted)))
    im = close_bottom(painted)
    box = tuple(int(v) for v in trim(im))
    fx, fy = fx + trim(painted)[0] - box[0], fy + trim(painted)[1] - box[1]
    if foot:
        fx, fy = foot[0] - box[0], foot[1] - box[1]
    out = im.crop(box)
    out.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=86, method=6)
    rec = {'w': out.width, 'h': out.height, 'foot': [round(fx, 1), round(fy, 1)], 'base': round(bw, 1)}
    for k, (x, y) in (extra or {}).items():
        rec[k] = [round(x - box[0], 1), round(y - box[1], 1)]
    PIECES[name] = rec
    print(name, rec, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', flush=True)
    return out, rec


# WAR-TABLE-RANKS (docs/notes/war-table-ranks.md): each army's plinth in copper, silver and gold, by its stars. The painting's own
# light is kept: the plinth's side faces (the wood and its brass bands, below where they meet the top face) are graded through a ramp
# of the metal, dark to bright, by the painting's own lightness; copper takes a verdigris green in its darkest recesses. Only those
# side faces are graded, never a figure: each is the band within the plinth's side height of the piece's lowest paint, a column at a
# time, in the columns whose lowest paint is the plinth's own. Each metal is a picture of the side faces alone, laid over the piece.
SIDE = {'orcs': 63, 'undead': 61, 'beasts': 64, 'wildwood': 70, 'labyrinth': 60, 'ogres': 63, 'infernal': 66, 'yokai': 57, 'golems': 64}
METALS = {
    'copper': [(0.0, (40, 14, 6)), (0.32, (136, 54, 22)), (0.62, (212, 112, 52)), (0.88, (248, 180, 120)), (1.0, (255, 228, 192))],
    'silver': [(0.0, (26, 29, 36)), (0.32, (92, 98, 112)), (0.62, (168, 175, 190)), (0.88, (224, 230, 240)), (1.0, (255, 255, 255))],
    'gold': [(0.0, (58, 30, 2)), (0.32, (156, 94, 10)), (0.62, (230, 166, 36)), (0.88, (255, 218, 100)), (1.0, (255, 248, 212))],
}
VERDIGRIS = np.array([58, 122, 100], np.float32)


def ramp_of(stops, v):
    xs = [p for p, _ in stops]
    return np.stack([np.interp(v, xs, [c[i] for _, c in stops]) for i in range(3)], axis=-1)


def metals(army, im, rec):
    a = np.asarray(im, dtype=np.float32)
    solid = a[:, :, 3] > 200
    h = SIDE[army]
    lowest = max(int(np.nonzero(solid[:, x])[0].max()) for x in range(im.width) if solid[:, x].any())
    m = np.zeros(solid.shape, np.float32)
    for x in range(im.width):
        ys = np.nonzero(solid[:, x])[0]
        # (a column whose lowest paint is far above the plinth's bottom is a figure's (an axe, a hand) reaching past the plinth)
        if not len(ys) or ys.max() < lowest - h * 1.5:
            continue
        b = int(ys.max())
        top = b - h
        for y in range(max(0, top - 3), b + 8):
            if y >= im.height:
                break
            # (a soft edge where the side meets the top face)
            m[y, x] = min(1.0, (y - (top - 3)) / 6)
    m *= a[:, :, 3] / 255
    ys, xs = np.nonzero(m > 0.01)
    x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
    rgb = a[y0:y1, x0:x1, :3]
    mm = m[y0:y1, x0:x1]
    lum = (0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]) / 255
    # (the painting's lightness stretched over the ramp: its darkest and brightest few in a hundred set the ends)
    sel = lum[mm > 0.5]
    lo, hi = np.percentile(sel, 2), np.percentile(sel, 99.5)
    v = np.clip((lum - lo) / max(1e-3, hi - lo), 0, 1)
    # (metal is brighter than wood: the middle lifted a little)
    v = v ** 0.8
    offs = {}
    for metal, stops in METALS.items():
        col = ramp_of(stops, v)
        if metal == 'copper':
            g = np.clip((0.26 - v) / 0.26, 0, 1)[..., None] * 0.5
            col = col * (1 - g) + VERDIGRIS * g
        out = np.dstack([np.clip(col, 0, 255), mm * 255]).astype(np.uint8)
        Image.fromarray(out, 'RGBA').save(os.path.join(OUT, f'{army}-{metal}.webp'), 'WEBP', quality=84, method=6)
    rec['metal'] = [x0, y0]
    # (the rim of the plinth's top face, for the legend's flame: the middle and half-width of the plinth where its sides meet its top,
    #  and the middle of that top face, the rim's front edge being at the sides' top)
    # (its widest row near the sides' top: the octagon's side corners)
    spans = [(xs.max() - xs.min(), xs.min(), xs.max()) for xs in (np.nonzero(solid[y])[0] for y in range(lowest - h - 30, lowest - 10)) if len(xs)]
    wide, l, r = max(spans)
    cx, rx = (l + r) / 2, wide / 2
    front = int(np.nonzero(solid[:, int(cx)])[0].max()) - h
    rec['rim'] = [round(float(cx), 1), float(front), round(float(rx), 1)]
    # (the star pips' row: across the middle of the plinth's front, on the wood above its band, following the octagon's front edge;
    #  nine points the game strings the pips along)
    pts = []
    for k in range(9):
        x = int(round(cx + (k / 8 - 0.5) * 2 * 0.5 * rx))
        b = int(np.nonzero(solid[:, x])[0].max())
        pts.append([x, round(b - 0.8 * h, 1)])
    rec['pips'] = pts




for army in ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']:
    metals(army, *piece(f'army-{army}'))
# (WAR-TABLE-RANKS: a defeated army's toppled piece, once the owner's painting lands (art-source/war-table-ranks/<army>-fallen.png,
#  docs/notes/war-table-ranks-art-prompts.md): its foot where the upright piece's base's middle is asked to be)
RANKS_SRC = os.path.join(ROOT, 'art-source', 'war-table-ranks')
for army in SIDE:
    if os.path.exists(os.path.join(RANKS_SRC, f'{army}-fallen.png')):
        piece(f'fallen-{army}', os.path.join('..', 'war-table-ranks', f'{army}-fallen'), foot=(320, 500))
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
    f.write('// and the map (`table.webp`, `map.webp`) are packed at `BASE_RES` times the world\'s px. An army\'s `metal` is where its plinth\'s copper,\n')
    f.write('// silver and gold (`<army>-<metal>.webp`, WAR-TABLE-RANKS) lie over it, px from its top left; its `rim` the middle of its plinth\'s top\n')
    f.write('// face\'s front edge (x, y) and the top\'s half-width, where the legend\'s flame stands; its `pips` the line its star pips follow.\n')
    f.write('export interface TablePiece { w: number; h: number; foot: [number, number]; base: number; top?: [number, number]; tip?: [number, number]; metal?: [number, number]; rim?: [number, number, number]; pips?: [number, number][] }\n')
    f.write(f'export const TABLE_PIECES: Record<string, TablePiece> = {json.dumps(PIECES)};\n')
    f.write(f'export const BASE_RES = {BASE_RES};\n')
print('done', flush=True)
