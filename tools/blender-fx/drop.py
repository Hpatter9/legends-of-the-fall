"""BATTLE-FX: take clips no longer asked for out of the Blender effect atlases, without rendering anything again (docs/notes/battle-fx.md).

  python3 tools/blender-fx/drop.py swing-blade swing-claw ... [px-0 soft-0: atlases to lay again tighter, whatever goes]

Each atlas a dropped clip lay in is laid again without it (its other clips' pixels moved, not touched), its file and its size in
src/render/blenderFxData.ts written anew. An atlas left with no clip keeps a file of one pixel, so the others keep their numbers.
"""
import json, re, sys
import numpy as np
from PIL import Image
DATA, ART = 'src/render/blenderFxData.ts', 'src/art/fx/blender'
src = open(DATA).read()
clips = {m[1]: json.loads(m[2]) for m in re.finditer(r"^  '([\w-]+)': (\{.*\}),$", src, re.M)}
again = {a for a in sys.argv[1:] if re.fullmatch(r'(px|soft)-\d+', a)}
gone = [k for k in sys.argv[1:] if k in clips]
missing = [k for k in sys.argv[1:] if k not in clips and k not in again]
if missing: print('not in the atlases:', *missing)
def place(boxes, wide):
    """Where each box goes: along the lowest line of what is laid already, wasting least under it."""
    top = np.zeros(wide, int); at = {}
    for k, w, h in boxes:
        win = np.lib.stride_tricks.sliding_window_view(top, min(wide, w + 1)); lie = win.max(1); x = int(np.argmin(lie + (lie - win.mean(1)) * .5)); y = int(lie[x]); top[x:x + w + 1] = y + h + 1; at[k] = (x, y)
    return int(top.max()) - 1, at
def lay(kind, items, size):
    """`items`: the placed boxes (dicts with x, y, w, h, n, cols), moved in place; returns the new atlas."""
    old = Image.open(f"{ART}/{kind}.webp").convert("RGBA"); wide = size[0]
    if not items: return Image.new('RGBA', (1, 1))
    boxes = [(k, c['w'] * c['cols'], -(-c['n'] // c['cols']) * c['h']) for k, c in enumerate(items)]
    orders = (lambda b: -b[2], lambda b: -b[1], lambda b: -max(b[1:]), lambda b: -b[1] * b[2], lambda b: -b[1] - b[2])
    wides = sorted({w for w in (*range(max(b[1] for b in boxes) + 2, wide, 97), wide)})     # (the sheet as wide as holds them in the least)
    _, (tall, at), wide = min(((lambda got: (got[0] * w, got, w))(place(sorted(boxes, key=f), w)) for w in wides for f in orders), key=lambda a: a[0])
    new = Image.new('RGBA', (wide, tall))
    for k, w, h in boxes:
        c = items[k]; new.paste(old.crop((c['x'], c['y'], c['x'] + w, c['y'] + h)), at[k]); c['x'], c['y'] = at[k]
        if 'of' in c: c['of']['g']['x'], c['of']['g']['y'] = c['x'], c['y']
    return new
touched = {clips[k]['a'] for k in gone}; soft = {clips[k]['g']['a'] for k in gone if clips[k].get('g')}
for a in again: (touched if a[:2] == 'px' else soft).add(int(a.split('-')[1]))
for k in gone: del clips[k]
sizes = {n: [list(map(int, p)) for p in re.findall(r'\[(\d+), (\d+)\]', re.search(rf'export const {n}[^=]*= (\[.*\]);', src)[1])] for n in ('BFX_PX', 'BFX_SOFT')}
for name, kind, on, boxes in (('BFX_PX', 'px', touched, lambda a: [c for c in clips.values() if c['a'] == a]), ('BFX_SOFT', 'soft', soft, lambda a: [c['g'] | {'n': c['n'], 'of': c} for c in clips.values() if c.get('g') and c['g']['a'] == a])):
    for a in sorted(on):
        im = lay(f'{kind}-{a}', boxes(a), sizes[name][a]); was = sizes[name][a]; sizes[name][a] = list(im.size)
        im.save(f'{ART}/{kind}-{a}.webp', **(dict(lossless=True, quality=100, method=6, exact=False) if kind == 'px' else dict(quality=97, alpha_quality=100, method=6))); print(kind, a, was, '->', im.size)
for n in sizes: src = re.sub(rf'(export const {n}[^=]*= )\[.*\];', lambda m: m[1] + json.dumps(sizes[n]) + ';', src)
src = re.sub(r"^  '([\w-]+)': (\{.*\}),\n", lambda m: f"  '{m[1]}': {json.dumps(clips[m[1]])},\n" if m[1] in clips else '', src, flags=re.M)
open(DATA, 'w').write(src); print('dropped', len(gone), 'clips;', len(clips), 'left')
