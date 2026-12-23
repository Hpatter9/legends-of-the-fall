"""DUCHESS-EIDOLON: the owner's paintings of Duchess (art-source/duchess-eidolon/, from docs/notes/duchess-eidolon-art-prompts.md) cut and packed for the game.
  python3 tools/duchess-eidolon/pack.py [--check]      (needs numpy, scipy, Pillow; --check writes nothing, and only says what it finds)

What it mends on the way (docs/notes/duchess-eidolon.md, "Her art"):
- a piece cut off at a cel's edge and left in the next (the crown as the beast lies down, a horn's tip as she lowers her head) is joined back;
- the bowed cels, painted paler and without the dark outline, are brought to the tone and the outline of the walking ones beside them;
- her fight sheet is brought to the tone of her fourth look, which walks and stands for it on the board;
- the collar is found in every cel, so that the garland, the ribbon and the bell hang from it in every look and pose (`src/duchessArtData.ts`).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ND

SRC = 'art-source/duchess-eidolon/'
CHECK = '--check' in sys.argv
total = 0


def load(f):
    return np.array(Image.open(SRC + f).convert('RGBA'))


def save(im, path, **kw):
    global total
    if CHECK:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, **kw)
    n = os.path.getsize(path)
    total += n
    print(f'{path}: {im.size[0]} x {im.size[1]}, {n} bytes')


def cels(f, cols, rows, s):
    """The sheet's cels, each with its own figure whole."""
    a = load(f)
    lab, k = ND.label(a[..., 3] > 24, structure=np.ones((3, 3)))
    out = [a[r * s:(r + 1) * s, c * s:(c + 1) * s].copy() for r in range(rows) for c in range(cols)]
    for i, o in enumerate(ND.find_objects(lab), 1):
        n = int((lab[o] == i).sum())
        y0, x0 = o[0].start, o[1].start
        r, c = y0 // s, x0 // s
        # (a stray at a cel's left edge, its own left side cut straight: the end of the cel before)
        if 40 < n < 3000 and c > 0 and x0 % s < s * 0.1:
            piece = a[o].copy()
            piece[lab[o] != i] = 0
            left = (piece[:, 0, 3] > 24).sum()
            if left < 3:
                continue
            prev = out[r * cols + c - 1]
            edge = int(np.nonzero((prev[..., 3] > 24).any(0))[0].max()) + 1
            # (the cut may be a little way in, where another thing reaches further: where most of its left side meets something)
            ys = np.nonzero(piece[:, 0, 3] > 24)[0] + y0 - r * s
            meets = [int((prev[ys, x - 1, 3] > 24).sum()) for x in range(edge - 16, edge + 1)]
            at = edge - 16 + int(np.argmax(meets))
            h, w = piece.shape[:2]
            w = min(w, s - at)
            here = prev[y0 - r * s:y0 - r * s + h, at:at + w]
            m = piece[:, :w, 3:] > here[..., 3:]
            here[...] = np.where(m, piece[:, :w], here)
            cel = out[r * cols + c]
            sub = cel[y0 - r * s:y0 - r * s + h, x0 - c * s:x0 - c * s + piece.shape[1]]
            sub[lab[o] == i] = 0
            print(f'{f}: cel {r * cols + c}: a piece of {n} px joined back to the cel before it at {at} (meets {max(meets)} of {len(ys)})')
    return out


# ---- colour: a cel brought to the tone of others (their coat's mean and spread, in a plain opponent space) and to their outline
M = np.array([[0.299, 0.587, 0.114], [0.5, 0, -0.5], [0.25, -0.5, 0.25]])
MI = np.linalg.inv(M)


def coat(c):
    """The coat's own pixels: pale, inside the outline."""
    a = c[..., 3] > 200
    inner = ND.binary_erosion(a, iterations=4)
    rgb = c[..., :3].astype(float)
    return inner & (rgb.min(-1) > 70) & (rgb[..., 0] - rgb[..., 2] < 90)


def rim(c):
    a = c[..., 3] > 100
    return a & ~ND.binary_erosion(a, iterations=2)


def tone(cs, refs, outline=True):
    def stats(l):
        p = np.concatenate([c[..., :3][coat(c)] for c in l]).astype(float) @ M.T
        return p.mean(0), p.std(0)
    (m0, s0), (m1, s1) = stats(cs), stats(refs)
    k = np.clip(s1 / np.maximum(s0, 1e-3), 0.6, 1.7)
    dark = np.mean([c[..., :3][rim(c)].mean() for c in refs])
    out = []
    for c in cs:
        d = c.copy()
        p = (c[..., :3].astype(float) @ M.T - m0) * k + m1
        rgb = p @ MI.T
        # (what is not coat, the horns, the leather and the hooves, moves half as far)
        w = np.where(ND.binary_dilation(coat(c), iterations=2), 1.0, 0.5)[..., None]
        rgb = c[..., :3] * (1 - w) + rgb * w
        if outline:
            e = rim(c)
            now = c[..., :3][e].mean()
            rgb[e] *= min(1.0, dark / now)
        d[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
        out.append(d)
    print(f'  tone: coat {m0.round()} to {m1.round()}, spread x{k.round(2)}')
    return out


def drop(c, by):
    """The cel's figure moved down, so its hooves stand on the last row."""
    out = np.zeros_like(c)
    out[by:] = c[:-by] if by else c
    return out


def shrink(c, to):
    im = Image.fromarray(c)
    return im.resize((to, to), Image.LANCZOS)


def sheet(cs, cols, to):
    rows = -(-len(cs) // cols)
    im = Image.new('RGBA', (cols * to, rows * to), (0, 0, 0, 0))
    for i, c in enumerate(cs):
        im.paste(shrink(c, to), ((i % cols) * to, (i // cols) * to))
    return im


# ---- the collar in a cel: its middle, its slope (degrees, down to the front) and its length
def collar(c):
    r, g, b, a = [c[..., i].astype(int) for i in range(4)]
    m = (a > 200) & (r > 45) & (r < 165) & (r - b > 28) & ((r - b) / np.maximum(r, 1) > 0.42) & (r > g)
    m = ND.binary_closing(m, iterations=2)
    lab, _ = ND.label(m, structure=np.ones((3, 3)))
    ys, xs = np.nonzero(a > 100)
    best = None
    for i, o in enumerate(ND.find_objects(lab), 1):
        y, x = np.nonzero(lab == i)
        if len(y) < 60:
            continue
        w, v = np.linalg.eigh(np.cov(np.stack([x, y])))
        ang = float(np.degrees(np.arctan2(v[1, 1], v[0, 1]))) % 180
        fx, fy = (x.mean() - xs.min()) / np.ptp(xs), (y.mean() - ys.min()) / np.ptp(ys)
        if not (35 < ang < 115 and 0.5 < fx < 0.97 and 0.18 < fy < 0.9):
            continue
        near = ND.binary_dilation(lab == i, iterations=3) & (lab != i)
        pale = ((r + g + b > 400) & (a > 200) & near).sum() / near.sum()
        score = len(y) * min(np.sqrt(w[1] / max(w[0], 0.1)), 5) * pale ** 2
        if best is None or score > best[0]:
            best = (score, float(x.mean()), float(y.mean()), ang, float(4 * np.sqrt(w[1])))
    return best and best[1:]


CEL = 144   # a cel of her looks in the game (48 px of the camp's, three times)
DROP = 16   # her hooves stand on row 239 of a painted cel: moved to its foot
looks, anchors = {}, []
for k in (1, 2, 3, 4):
    cs = cels(f'look-{k}.png', 6, 4, 256)
    print(f'look {k}')
    cs[20:24] = tone(cs[20:24], cs[6:12] + cs[18:20])
    looks[k] = cs
    found = [collar(c) for c in cs]
    size = float(np.median([f[3] for f in found[:12] if f]))
    # (a cel whose collar is hidden, or only a part of it found: the mean of those beside it in its row)
    good = [f if f and f[3] > size * 0.7 else None for f in found]
    for i in range(24):
        if good[i]:
            continue
        row = [j for j in range(i // 6 * 6, i // 6 * 6 + 6) if good[j] and (i < 18 or (j >= 20) == (i >= 20))]
        near = sorted(row, key=lambda j: abs(j - i))[:2]
        good[i] = tuple(np.mean([good[j] for j in near], axis=0))
        print(f'  cel {i}: the collar from cels {near}')
    anchors.append({'size': round(size, 1), 'at': [[round(g[0]), round(g[1] + DROP), round(g[2])] for g in good]})
    save(sheet([drop(c, DROP) for c in cs], 6, CEL), f'src/art/duchess/look-{k}.webp', quality=86, alpha_quality=95, method=6)

# ---- what is hung on her: painted to fit her third look, standing, its first cel
ref = anchors[2]['at'][6]
keep = load('keepsakes.png')
things, strip = [], Image.new('RGBA', (3 * 96, 96), (0, 0, 0, 0))
for i in range(3):
    c = drop(keep[:, i * 256:(i + 1) * 256], DROP)
    m = c[..., 3] > 60
    ys, xs = np.nonzero(m)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    top = xs[ys < y0 + 4].mean()
    im = Image.fromarray(c[y0:y1, x0:x1])
    if max(im.size) > 96:
        raise SystemExit(f'keepsake {i} is {im.size}: too big for its cel')
    strip.paste(im, (i * 96, 0))
    # (where it is held, from the collar's middle: the garland by its own middle, for it lies along the collar; the others by their tops, for they hang)
    hold = ((x1 - x0) / 2, (y1 - y0) / 2) if i == 0 else (top - x0, 2)
    things.append({'w': int(x1 - x0), 'h': int(y1 - y0), 'hold': [round(float(h), 1) for h in hold], 'from': [round(float(x0 + hold[0] - ref[0]), 1), round(float(y0 + hold[1] - ref[1]), 1)]})
    print('keepsake', i, things[-1])
save(strip, 'src/art/duchess/keepsakes.webp', lossless=True, method=6)

# ---- the board: the goat (the Old Road: her fourth look walks and stands) and the great beast (the rare visit), at the board's own size and at twice it
print('fight sheets')
fight = tone(cels('fight-goat.png', 6, 4, 256), looks[4][6:12], outline=False)
goat = [drop(c, DROP) for c in looks[4][0:6] + fight[0:6] + looks[4][6:12] + fight[6:12] + fight[12:18] + fight[18:24]]
beast = [drop(c, 16) for c in cels('fight-beast.png', 6, 5, 320)]
beast = beast[0:6] + beast[6:12] + beast[12:18] + beast[18:24] + beast[24:30]
for name, cs, s in (('duchess_grown', goat, 128), ('duchess_beast', beast, 160)):
    save(sheet(cs, 6, s), f'src/art/units/{name}.webp', quality=80, alpha_quality=92, method=6)
    save(sheet(cs, 6, s * 2), f"src/art/duchess/{name.replace('duchess_', 'board-')}.webp", quality=80, alpha_quality=90, method=6)

# ---- her call's three strips, the figure, the card, her face, the place and the five things
for name, n in (('gather', 24), ('lower', 18), ('charge', 24)):
    cs = cels(f'motion-{name}.png', n, 1, 384)
    save(sheet(cs, n, 288), f'src/art/eidolons/fx/motion-duchess-{name}.webp', quality=72, alpha_quality=80, method=6)
    if name == 'charge':  # (and small, four of them: the shape in the dust of her blow, `src/render/blowHeath.ts`)
        save(sheet([cs[i] for i in (1, 4, 7, 10)], 4, 176), 'src/art/eidolons/fx/blow-duchess.webp', quality=70, alpha_quality=80, method=6)
# (the goat who walks on before it, and comes back after: her fourth look's stride, and standing)
save(sheet([drop(c, DROP) for c in looks[4][0:7]], 7, 144), 'src/art/eidolons/fx/motion-duchess-goat.webp', quality=84, alpha_quality=92, method=6)
for f, out, size, q in (('figure.png', 'src/art/eidolons/duchess-figure.webp', (900, 900), 82), ('card.png', 'src/art/eidolons/duchess-card.webp', (256, 256), 84),
                        ('place-bare.png', 'src/art/eidolons/duchess-place-bare.webp', (768, 384), 80), ('place-filled.png', 'src/art/eidolons/duchess-place-filled.webp', (768, 384), 82),
                        ('face.png', 'src/art/duchess/face.webp', (256, 256), 88)):
    im = Image.open(SRC + f)
    im = im.convert('RGB' if f in ('card.png', 'place-bare.png', 'place-filled.png') else 'RGBA').resize(size, Image.LANCZOS)
    save(im, out, quality=q, method=6)
pieces = load('pieces.png')
row = Image.new('RGBA', (5 * 128, 128), (0, 0, 0, 0))
for i in range(5):
    c = pieces[(i // 3) * 512:(i // 3) * 512 + 512, (i % 3) * 512:(i % 3) * 512 + 512]
    ys, xs = np.nonzero(c[..., 3] > 40)
    cx, cy, h = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2, max(np.ptp(xs), np.ptp(ys)) // 2 + 14
    row.paste(Image.fromarray(c).crop((cx - h, cy - h, cx + h, cy + h)).resize((128, 128), Image.LANCZOS), (i * 128, 0))
save(row, 'src/art/eidolons/duchess-pieces.webp', quality=88, method=6)

if not CHECK:
    with open('src/duchessArtData.ts', 'w') as f:
        f.write('// DUCHESS-EIDOLON: written by tools/duchess-eidolon/pack.py. Do not edit by hand. Where her collar is in every cel of her four looks (a cel\'s own 256 px, her\n'
                '// hooves on its last row: across, down, and its slope in degrees), its length in each look, and the three things hung from it (the cels of\n'
                '// `art/duchess/keepsakes.webp`, 96 px each, painted to fit her third look: size, the point held, and that point from the collar\'s middle).\n\n'
                'export const DUCHESS_CEL = %d;\n' % CEL)
        f.write('export const COLLARS: readonly { size: number; at: readonly (readonly [number, number, number])[] }[] = [\n')
        for a in anchors:
            f.write('  { size: %s, at: %s },\n' % (a['size'], json.dumps(a['at'])))
        f.write('];\nexport const HUNG: readonly { w: number; h: number; hold: readonly [number, number]; from: readonly [number, number] }[] = [\n')
        for t in things:
            f.write('  { w: %d, h: %d, hold: %s, from: %s },\n' % (t['w'], t['h'], json.dumps(t['hold']), json.dumps(t['from'])))
        f.write('];\n')
print('total', total)
