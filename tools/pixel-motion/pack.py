"""PIXEL-MOTION: clean the made cells and pack them for the board (docs/notes/pixel-motion.md).
  python3 tools/pixel-motion/pack.py group1 [group2 ...] [--look contact.png] [--check]
Writes src/art/swings/<sheet>.png (one row of cells) and src/render/swingArt.ts. A cell is cleaned by script: what is not joined to the
figure goes, a colour far from every colour of the sheet's own cels goes where it lies on the edge (a white swipe), and every other pixel
takes the nearest of the sheet's own colours, so nothing flickers."""
import importlib, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
import run
from make import canvas
S, ROOT = run.S, run.S + '/../..'
OUT = ROOT + '/src/art/swings'
FAR = 46   # (how far a colour may lie from the sheet's own, in RGB)
def parts(mask):
    """Each pixel's group of joined pixels (8 ways), and the groups' sizes."""
    lab = np.zeros(mask.shape, int); sizes = [0]; H, W = mask.shape
    for y, x in zip(*np.nonzero(mask)):
        if lab[y, x]: continue
        n = len(sizes); lab[y, x] = n; todo = [(y, x)]; c = 0
        while todo:
            a, b = todo.pop(); c += 1
            for i in range(max(0, a-1), min(H, a+2)):
                for j in range(max(0, b-1), min(W, b+2)):
                    if mask[i, j] and not lab[i, j]: lab[i, j] = n; todo.append((i, j))
        sizes.append(c)
    return lab, sizes
def colours(sheet):
    d = run.L[sheet]; px = []
    for row in ('attack', 'idle', 'walk'):
        for i in range(d['counts'][row]):
            a = np.array(run.cel(sheet, row, i, d['w'], d['h'] + 4)); px.append(a[a[..., 3] > 200][:, :3])
    q = np.concatenate(px); _, i, n = np.unique(q // 6, axis=0, return_index=True, return_counts=True)   # (a shade's own neighbours are one colour)
    return q[i[n > 1]].astype(int)
LOOSE = set()
def clean(im, pal, peel=False, loose=False):
    a = np.array(im.convert('RGBA')); on = a[..., 3] > 110
    rgb = a[..., :3].astype(int); ys, xs = np.nonzero(on); p = rgb[ys, xs]
    near = np.zeros(len(p), int); dist = np.zeros(len(p))
    for i in range(0, len(p), 2000):
        d = ((p[i:i+2000, None] - pal[None]) ** 2).sum(-1); near[i:i+2000] = d.argmin(1); dist[i:i+2000] = np.sqrt(d.min(1))
    # (a strange colour: gone if its patch reaches the figure's edge, else brought to the sheet's)
    strange = np.zeros(on.shape, bool); strange[ys, xs] = (dist > FAR) | ((p.min(1) >= 250))
    lab, sizes = parts(strange); pad = np.pad(~on, 1, constant_values=True)
    edge = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    for n in range(1, len(sizes)):
        m = lab == n
        if sizes[n] >= 6 and (m & edge).any(): on &= ~m
    # (`peel`, for a sheet whose figures are drawn with a dark outline: a white or bright yellow pixel on the bare edge is a swipe, not him)
    if peel:
        glare = (rgb.min(2) >= 215) | ((rgb[..., 0] > 232) & (rgb[..., 1] > 205))
        while True:
            pad = np.pad(~on, 1, constant_values=True); off = on & glare & (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:])
            if not off.any(): break
            on &= ~off
    lab, sizes = parts(on)   # (`loose`: a halo of feathers, crystals or leaves that floats about the figure is his own and stays)
    on = np.isin(lab, [n for n in range(1, len(sizes)) if sizes[n] >= 4]) if loose else lab == int(np.argmax(sizes))
    o = np.zeros_like(a); o[ys, xs, :3] = pal[near]; o[..., 3] = np.where(on, 255, 0); o[~on] = 0
    return Image.fromarray(o)
TURNS = {}  # (a sheet's arm and weapon, for a key turned: its shoulder, and the box it lies in, in the cel's pixels)
def painted(name): return name[0] in 'kj' and name[1:2].isdigit()
def turn(im, deg, at, M):
    """The arm and the weapon of a painted key turned about the shoulder, each pixel taken whole."""
    (px, py), (x0, y0, x1, y1) = at; box = (x0 + M, y0 + M, x1 + M, y1 + M); arm = Image.new('RGBA', im.size); arm.paste(im.crop(box), box[:2])
    out = im.copy(); out.paste((0, 0, 0, 0), box); arm = arm.rotate(-deg, Image.Resampling.NEAREST, center=(px + M, py + M)); under = Image.new('RGBA', im.size); under.alpha_composite(arm); under.alpha_composite(out)
    return under
PADS = {}   # (each sheet's canvas margin, its group's `PAD`)
def cells(sheet, names, pal, peel=False):
    d = run.L[sheet]; w, h = d['w'], d['h']; M = 24; out = []   # (a margin round the cel: an axe swung high leaves it)
    for name in names:
        if painted(name):
            key, _, deg = name.partition('@')   # ('k2' the attack row's key 2, 'j2' the second attack's, 'k3@37' with its arm turned 37 degrees down)
            cel = run.cel(sheet, 'attack' if key[0] == 'k' else 'attack2', int(key[1:]), w + 2*M, h + M + 4).crop((0, 0, w + 2*M, h + M))
            if deg: cel = turn(cel, float(deg), TURNS[sheet], M)
            out.append(cel); continue
        name, _, span = name.partition(':')
        im = Image.open(f'{S}/{name}.png' if '/' in name else f'{S}/raw/{sheet}.{name}.png').convert('RGBA')
        H = im.height; W = {112: 128, 140: 160}[H] if '/' in name else canvas(sheet, PADS.get(sheet, 16))[0]   # (the trial's two canvases, or the maker's)
        n = im.width // W; lo, hi = (int(v) for v in (span.split('-') * 2)[:2]) if span else (1, n - 2)
        for i in range(lo, hi + 1):
            c = Image.new('RGBA', (w + 2*M, h + M)); src = clean(im.crop((i*W, 0, i*W + W, H - 4)), pal, peel, sheet in LOOSE)
            c.paste(src, (M - (W - w)//2, M + h - (H - 4))); out.append(c)
    return out, M
GOLD = np.array([(70, 34, 8), (150, 84, 14), (222, 140, 24), (250, 196, 58), (255, 232, 150)], float)
def lum(rgb): return rgb @ np.array([.3, .59, .11])
def red(rgb): return (rgb[..., 0] > 80) & (rgb[..., 0] > 2.1 * rgb[..., 1])
def mend(cs, m, M, key, sheet=''):
    """A group's mends by hand (`MEND`)."""
    for i, boxes in m.get('wipe', {}).items():
        for a, b, c, d in boxes: cs[i].paste((0, 0, 0, 0), (a + M, b + M, c + M + 1, d + M + 1))
    # `shift`: a cell set forward (a lunge's step), in pixels
    for i, dx in m.get('shift', {}).items():
        o = Image.new('RGBA', cs[i].size); o.paste(cs[i], (dx, 0)); cs[i] = o
    # `under`: a piece of a painted cel laid behind the figure (a shield its contact pose was painted without)
    for i, (row, n, shape, dx, dy, *other) in m.get('under', {}).items():   # (from another sheet, if one is named last)
        w, h = cs[i].size; cel = run.cel(other[0] if other else sheet, row, n, w, h + 4).crop((0, 0, w, h)); on = Image.new('L', (w, h)); ImageDraw.Draw(on).polygon([(x + M, y + M) for x, y in shape], fill=255)
        piece = Image.new('RGBA', (w, h)); piece.paste(Image.composite(cel, Image.new('RGBA', (w, h)), on), (dx, dy)); piece.alpha_composite(cs[i]); cs[i] = piece
    # `unstring`: boxes where a hair-thin painted line (a string still drawn after the shot) is taken off
    for i, boxes in m.get('unstring', {}).items():
        a = np.array(cs[i]); on = a[..., 3] > 0; near = sum(np.roll(np.roll(on, y, 0), x, 1).astype(int) for y in (-1, 0, 1) for x in (-1, 0, 1)); box = np.zeros(on.shape, bool)
        for x0, y0, x1, y1 in boxes: box[y0 + M:y1 + M, x0 + M:x1 + M] = True
        for _ in range(3): a[on & box & (near <= 4)] = 0; on = a[..., 3] > 0; near = sum(np.roll(np.roll(on, y, 0), x, 1).astype(int) for y in (-1, 0, 1) for x in (-1, 0, 1)); near[near > 2] = 9
        cs[i] = Image.fromarray(a)
    # `bow`: a string from tip to tip (through the drawing hand, or straight once loosed) and an arrow on it, where the made cells lost them;
    # behind the figure for one seen from behind
    for i, (top, foot, hand, head) in m.get('bow', {}).items():
        lay = Image.new('RGBA', cs[i].size); g = ImageDraw.Draw(lay); at = lambda q: (q[0] + M, q[1] + M)
        g.line([at(top), at(hand), at(foot)] if hand else [at(top), at(foot)], fill=(196, 178, 142, 255))
        if head:
            (hx, hy), (tx, ty) = at(hand), at(head); g.line([(hx, hy), (tx, ty)], fill=(122, 78, 40, 255)); g.line([(hx, hy + 1), (tx, ty + 1)], fill=(58, 34, 20, 255))
            g.line([(tx, ty), (tx + 3, ty)], fill=(226, 230, 236, 255)); g.line([(tx, ty + 1), (tx + 2, ty + 1)], fill=(150, 156, 168, 255)); g.line([(hx + 1, hy - 1), (hx + 4, hy - 1)], fill=(238, 232, 220, 255))
        if m.get('behind'): lay.alpha_composite(cs[i]); cs[i] = lay
        else: cs[i] = cs[i].copy(); cs[i].alpha_composite(lay)
    for i, shapes in m.get('gild', {}).items():
        a = np.array(cs[i]); on = Image.new('L', cs[i].size); g = ImageDraw.Draw(on)
        for s in shapes: g.polygon([(x + M, y + M) for x, y in s], fill=1)
        rgb = a[..., :3].astype(float); l = lum(rgb)
        grey = (np.array(on) > 0) & (a[..., 3] > 0) & (rgb[..., 2] - rgb[..., 0] < 42) & (l > 55)
        for c in range(3): a[..., c][grey] = np.interp(l[grey], (55, 100, 150, 195, 240), GOLD[:, c])
        cs[i] = Image.fromarray(a)
    if m.get('tone'):   # (every made cell's light and colour brought to the strike key's: a sheet drawn softer or darker than what came back)
        ref = np.array(key); ref = ref[..., :3][ref[..., 3] > 0].astype(float)
        for i in m['tone']:
            a = np.array(cs[i]); on = a[..., 3] > 0; v = a[..., :3][on].astype(float)
            a[..., :3][on] = np.clip((v - v.mean(0)) * (ref.std(0) / v.std(0)) + ref.mean(0), 0, 255); cs[i] = Image.fromarray(a)
    k = np.array(key); kr = k[..., :3].astype(float)[k[..., 3] > 200]; kh = red(kr) & (lum(kr) > 40)
    for i in m.get('match', []):
        a = np.array(cs[i]); on = a[..., 3] > 0; rgb = a[..., :3].astype(float); hair = red(rgb) & on
        # (grey streaks in the hair: a dull pixel most of whose neighbours are hair)
        H = hair[:a.shape[0]].astype(float); near = sum(np.roll(np.roll(H, y, 0), x, 1) for y in range(-3, 4) for x in range(-3, 4)) / 49
        hair |= on & (near > .42)
        for part, ref in ((hair, kr[kh]), (on & ~hair & (lum(rgb) > 60), kr[~kh & (lum(kr) > 60)])):
            v = rgb[part]
            if part is hair:   # (by light alone: the key's hair at the same place in its run from dark to bright)
                order = np.argsort(np.argsort(lum(v))) / max(1, len(v) - 1); r = ref[np.argsort(lum(ref))]; r = np.stack([np.convolve(np.pad(r[:, c], 6, 'edge'), np.ones(13) / 13, 'valid') for c in range(3)], 1)
                rgb[part] = r[(order * (len(r) - 1)).astype(int)]
            else: rgb[part] = (v - v.mean(0)) * (ref.std(0) / v.std(0)) + ref.mean(0)
        a[..., :3] = np.clip(rgb, 0, 255); a[~on] = 0; cs[i] = Image.fromarray(a)
def suspects(sheet, cs):
    """What to look at twice: a cell whose colours, size or ground stand apart from every one of the sheet's own attack and idle cels."""
    d = run.L[sheet]; out = []
    def of(im):
        a = np.array(im); on = a[..., 3] > 0; p = a[..., :3][on].astype(int); mx, mn = p.max(1), p.min(1); s = mx - mn; r, g, b = p.T
        foot = np.nonzero(on.any(1))[0].max()
        return {'size': len(p) / 1000, 'dark': (mx < 60).mean(), 'white': (mn > 190).mean(), 'grey': ((s < 30) & (mx >= 60) & (mn <= 190)).mean(), 'gold': ((r > 150) & (g > 95) & (b < 90) & (r - b > 90)).mean(),
            'red': ((r > 110) & (g < 70) & (b < 80)).mean(), 'green': ((g > r + 12) & (g > b + 12)).mean(), 'blue': ((b > r + 25) & (b > g + 10)).mean(), 'foot': on[foot-2:foot+1].sum() / 300}
    keys = [of(run.cel(sheet, row, i, d['w'], d['h'] + 4)) for row in ('attack', 'idle') for i in range(d['counts'][row])]
    tol = {'size': .9, 'dark': .10, 'white': .06, 'grey': .09, 'gold': .05, 'red': .06, 'green': .05, 'blue': .06, 'foot': .10}
    for i, c in enumerate(cs):
        v = of(c); lo = {k: min(q[k] for q in keys) for k in v}; hi = {k: max(q[k] for q in keys) for k in v}
        bad = [f'{k} {v[k]:.2f} ({lo[k]:.2f}-{hi[k]:.2f})' for k in v if v[k] < lo[k] - tol[k] or v[k] > hi[k] + tol[k]]
        if bad: out.append(f'  {sheet} cell {i + 1}: ' + ', '.join(bad))
    return out
def pack(sheet, names, file, pal, peel=False, m=None, strike=0):
    cs, M = cells(sheet, names, pal, peel)
    if m: mend(cs, m, M, cells(sheet, ['k%d' % min(3, int(strike))], pal)[0][0], sheet)
    b = [c.getbbox() for c in cs]; box = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b))
    w, h = box[2] - box[0], box[3] - box[1]; o = Image.new('RGBA', (w * len(cs), h))
    for i, c in enumerate(cs): o.paste(c.crop(box), (i * w, 0))
    o.quantize(255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{OUT}/{file}.png', optimize=True)
    return {'x': box[0] - M, 'y': box[1] - M, 'w': w, 'h': h}, len(cs), cs
def one(g, sheet):
    """One sheet cleaned and packed (each in a process of its own: the cleaning is slow)."""
    G = importlib.import_module(g); c = G.GROUP[sheet]; PADS[sheet] = getattr(G, 'PAD', 16); TURNS.update(getattr(G, 'TURNS', {})); LOOSE.update(getattr(G, 'LOOSE', ())); pal = colours(sheet)
    count = lambda x: 1 if painted(x) else len(cells(sheet, [x], pal)[0])
    # (`hit`: a contact pose of our own, packed last, where the painted third key does not show the blow landing or the shot leaving)
    names = c['before'] + c['after'] + ([c['hit']] if 'hit' in c else [])
    box, n, cs = pack(sheet, names, sheet, pal, sheet in getattr(G, 'PEEL', ()), getattr(G, 'MEND', {}).get(sheet), c['strike']); before = sum(count(x) for x in c['before'])
    notes = suspects(sheet, cs); hit = [cs.pop()] if 'hit' in c else cells(sheet, ['k%d' % c.get('key', int(c['strike']))], pal)[0]
    return sheet, c, box, len(cs), before, cs[:before] + hit + cs[before:], notes
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); args = [a for a in sys.argv[1:] if a != '--check']; look = None
    if '--look' in args: i = args.index('--look'); look = args[i+1]; del args[i:i+2]
    imp, sw, shown, kb, mb = [], [], [], 0, 0
    jobs = [(g, sheet) for g in args for sheet in importlib.import_module(g).GROUP]
    with ProcessPoolExecutor() as ex: done = list(ex.map(one, *zip(*jobs)))
    for sheet, c, box, n, before, line, notes in done:
        var = ''.join(p.capitalize() for p in sheet.split('_')); imp.append(f"import {var} from '../art/swings/{sheet}.png';")
        sw.append(f"  {sheet}: {{ url: {var}, strike: {c['strike']}, key: {-1 if 'hit' in c else c.get('key', int(c['strike']))}, before: {before}, after: {n - before}, x: {box['x']}, y: {box['y']}, w: {box['w']}, h: {box['h']} }},")
        kb += os.path.getsize(f'{OUT}/{sheet}.png') / 1024; mb += box['w'] * box['h'] * (n + ('hit' in c)) * 4 / 2**20; shown.append((sheet, line))
        if '--check' in sys.argv: print(*notes, sep='\n', end='\n' if notes else '')
    open(ROOT + '/src/render/swingArt.ts', 'w').write('\n'.join([
        '// PIXEL-MOTION: written by `python3 tools/pixel-motion/pack.py`, never by hand (docs/notes/pixel-motion.md).', *imp, '',
        '/** A box in the sheet\'s cel: where the strip\'s cells lie on it (they may reach past its edges, as a high axe does). */',
        'export interface CellBox { url: string; x: number; y: number; w: number; h: number }',
        '/** A sheet\'s fuller attack: the cells before its contact pose and after it. `strike`: the place in the row (of its painted keys) the contact comes up at;\n * `key`: which painted key it is, or -1 for the strip\'s own last cell. */',
        'export interface SwingStrip extends CellBox { strike: number; key: number; before: number; after: number }',
        'export const SWINGS: Record<string, SwingStrip | undefined> = {', *sw, '};', '']))
    print(f'{len(sw)} swings: {kb:.0f} KB, {mb:.1f} MB on the card')
    if look:
        W, H = 200, max(c.height for _, cs in shown for c in cs); N = max(len(c) for _, c in shown); o = Image.new('RGBA', (W*N, H*len(shown)), (110, 120, 110, 255))
        for r, (_, cs) in enumerate(shown):
            for i, c in enumerate(cs): o.alpha_composite(c.crop(((c.width-W)//2, 0, (c.width-W)//2+W, c.height)), (i*W, r*H + H - c.height))
        o.save(look); print(o.size)
