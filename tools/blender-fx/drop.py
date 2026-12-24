"""BATTLE-FX: take clips no longer asked for out of the Blender effect atlases, without rendering anything again (docs/notes/battle-fx.md).

  python3 tools/blender-fx/drop.py swing-blade swing-claw ...

Each atlas a dropped clip lay in is laid again without it (its other clips' pixels moved, not touched), its file and its size in
src/render/blenderFxData.ts written anew. An atlas left with no clip keeps a file of one pixel, so the others keep their numbers.
"""
import json, re, sys
from PIL import Image
DATA, ART = 'src/render/blenderFxData.ts', 'src/art/fx/blender'
src = open(DATA).read()
clips = {m[1]: json.loads(m[2]) for m in re.finditer(r"^  '([\w-]+)': (\{.*\}),$", src, re.M)}
gone = [k for k in sys.argv[1:] if k in clips]
missing = [k for k in sys.argv[1:] if k not in clips]
if missing: print('not in the atlases:', *missing)
def lay(kind, items, size):
    """`items`: the placed boxes (dicts with x, y, w, h, n, cols), moved in place; returns the new atlas."""
    old = Image.open(f"{ART}/{kind}.webp").convert("RGBA"); wide = size[0]; x = y = row = 0; put = []
    for c in sorted(items, key=lambda c: (-(-(-c['n'] // c['cols'])) * c['h'], -c['cols'] * c['w'])):
        w, h = c['w'] * c['cols'], -(-c['n'] // c['cols']) * c['h']
        if x + w > wide: x, y, row = 0, y + row + 1, 0
        put.append((old.crop((c['x'], c['y'], c['x'] + w, c['y'] + h)), x, y)); c['x'], c['y'] = x, y; x += w + 1; row = max(row, h)
        if 'of' in c: c['of']['g']['x'], c['of']['g']['y'] = c['x'], c['y']
    new = Image.new('RGBA', (wide, y + row) if put else (1, 1))
    for im, a, b in put: new.paste(im, (a, b))
    return new
touched = {clips[k]['a'] for k in gone}; soft = {clips[k]['g']['a'] for k in gone if clips[k].get('g')}
for k in gone: del clips[k]
sizes = {n: [list(map(int, p)) for p in re.findall(r'\[(\d+), (\d+)\]', re.search(rf'export const {n}[^=]*= (\[.*\]);', src)[1])] for n in ('BFX_PX', 'BFX_SOFT')}
for name, kind, on, boxes in (('BFX_PX', 'px', touched, lambda a: [c for c in clips.values() if c['a'] == a]), ('BFX_SOFT', 'soft', soft, lambda a: [c['g'] | {'n': c['n'], 'of': c} for c in clips.values() if c.get('g') and c['g']['a'] == a])):
    for a in sorted(on):
        im = lay(f'{kind}-{a}', boxes(a), sizes[name][a]); was = sizes[name][a]; sizes[name][a] = list(im.size)
        im.save(f'{ART}/{kind}-{a}.webp', **(dict(lossless=True, quality=100, method=6, exact=False) if kind == 'px' else dict(quality=90, alpha_quality=92, method=6))); print(kind, a, was, '->', im.size)
for n in sizes: src = re.sub(rf'(export const {n}[^=]*= )\[.*\];', lambda m: m[1] + json.dumps(sizes[n]) + ';', src)
src = re.sub(r"^  '([\w-]+)': (\{.*\}),\n", lambda m: f"  '{m[1]}': {json.dumps(clips[m[1]])},\n" if m[1] in clips else '', src, flags=re.M)
open(DATA, 'w').write(src); print('dropped', len(gone), 'clips;', len(clips), 'left')
