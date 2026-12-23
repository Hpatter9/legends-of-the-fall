"""PIXEL-MOTION: clean the made cells and pack them for the board (docs/notes/pixel-motion.md).
  python3 tools/pixel-motion/pack.py group1 [group2 ...] [--look contact.png]
Writes src/art/swings/<sheet>.png (one row of cells) and src/render/swingArt.ts. A cell is cleaned by script: what is not joined to the
figure goes, a colour far from every colour of the sheet's own cels goes where it lies on the edge (a white swipe), and every other pixel
takes the nearest of the sheet's own colours, so nothing flickers."""
import importlib, os, sys
import numpy as np
from PIL import Image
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
def clean(im, pal, peel=False):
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
    lab, sizes = parts(on); on = lab == int(np.argmax(sizes))
    o = np.zeros_like(a); o[ys, xs, :3] = pal[near]; o[..., 3] = np.where(on, 255, 0); o[~on] = 0
    return Image.fromarray(o)
def cells(sheet, names, pal, peel=False):
    d = run.L[sheet]; w, h = d['w'], d['h']; M = 24; out = []   # (a margin round the cel: an axe swung high leaves it)
    for name in names:
        if name[0] == 'k':
            out.append(run.cel(sheet, 'attack', int(name[1:]), w + 2*M, h + M + 4).crop((0, 0, w + 2*M, h + M))); continue
        name, _, span = name.partition(':')
        im = Image.open(f'{S}/{name}.png' if '/' in name else f'{S}/raw/{sheet}.{name}.png').convert('RGBA')
        H = im.height; W = {112: 128, 140: 160}[H] if '/' in name else canvas(sheet)[0]   # (the trial's two canvases, or the maker's)
        n = im.width // W; lo, hi = (int(v) for v in (span.split('-') * 2)[:2]) if span else (1, n - 2)
        for i in range(lo, hi + 1):
            c = Image.new('RGBA', (w + 2*M, h + M)); src = clean(im.crop((i*W, 0, i*W + W, H - 4)), pal, peel)
            c.paste(src, (M - (W - w)//2, M + h - (H - 4))); out.append(c)
    return out, M
def pack(sheet, names, file, pal, peel=False):
    cs, M = cells(sheet, names, pal, peel)
    b = [c.getbbox() for c in cs]; box = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b))
    w, h = box[2] - box[0], box[3] - box[1]; o = Image.new('RGBA', (w * len(cs), h))
    for i, c in enumerate(cs): o.paste(c.crop(box), (i * w, 0))
    o.quantize(255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{OUT}/{file}.png', optimize=True)
    return {'x': box[0] - M, 'y': box[1] - M, 'w': w, 'h': h}, len(cs), cs
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); args = sys.argv[1:]; look = None
    if '--look' in args: i = args.index('--look'); look = args[i+1]; del args[i:i+2]
    imp, sw, idl, shown, kb, mb = [], [], [], [], 0, 0
    for g in args:
        G = importlib.import_module(g)
        for sheet, c in G.GROUP.items():
            pal = colours(sheet)
            count = lambda x: 1 if x[0] == 'k' else len(cells(sheet, [x], pal)[0])
            box, n, cs = pack(sheet, c['before'] + c['after'], sheet, pal, sheet in G.PEEL); before = sum(count(x) for x in c['before'])
            shown.append((sheet, cs[:before] + cells(sheet, ['k%d' % c['strike']], pal)[0] + cs[before:]))
            var = ''.join(p.capitalize() for p in sheet.split('_')); imp.append(f"import {var} from '../art/swings/{sheet}.png';")
            sw.append(f"  {sheet}: {{ url: {var}, strike: {c['strike']}, before: {before}, after: {n - before}, x: {box['x']}, y: {box['y']}, w: {box['w']}, h: {box['h']} }},")
            kb += os.path.getsize(f'{OUT}/{sheet}.png') / 1024; mb += box['w'] * box['h'] * n * 4 / 2**20
            if sheet in G.IDLES:
                box, n, cs = pack(sheet, G.IDLES[sheet], sheet + '_idle', pal); shown.append((sheet + ' idle', cs))
                imp.append(f"import {var}Idle from '../art/swings/{sheet}_idle.png';")
                idl.append(f"  {sheet}: {{ url: {var}Idle, cells: {n}, x: {box['x']}, y: {box['y']}, w: {box['w']}, h: {box['h']} }},")
                kb += os.path.getsize(f'{OUT}/{sheet}_idle.png') / 1024; mb += box['w'] * box['h'] * n * 4 / 2**20
    open(ROOT + '/src/render/swingArt.ts', 'w').write('\n'.join([
        '// PIXEL-MOTION: written by `python3 tools/pixel-motion/pack.py`, never by hand (docs/notes/pixel-motion.md).', *imp, '',
        '/** A box in the sheet\'s cel: where the strip\'s cells lie on it (they may reach past its edges, as a high axe does). */',
        'export interface CellBox { url: string; x: number; y: number; w: number; h: number }',
        '/** A sheet\'s fuller attack: the cells before its strike key (`strike`, the sheet\'s own cel) and after it. */',
        'export interface SwingStrip extends CellBox { strike: number; before: number; after: number }',
        'export const SWINGS: Record<string, SwingStrip | undefined> = {', *sw, '};',
        '/** A fuller standing loop. */', 'export const IDLE_LOOPS: Record<string, (CellBox & { cells: number }) | undefined> = {', *idl, '};', '']))
    print(f'{len(sw)} swings, {len(idl)} loops: {kb:.0f} KB, {mb:.1f} MB on the card')
    if look:
        W, H = 200, max(c.height for _, cs in shown for c in cs); N = max(len(c) for _, c in shown); o = Image.new('RGBA', (W*N, H*len(shown)), (110, 120, 110, 255))
        for r, (_, cs) in enumerate(shown):
            for i, c in enumerate(cs): o.alpha_composite(c.crop(((c.width-W)//2, 0, (c.width-W)//2+W, c.height)), (i*W, r*H + H - c.height))
        o.save(look); print(o.size)
