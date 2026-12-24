"""BATTLE-FX: take painted parts no longer asked for out of the spell atlases, without the sources (docs/notes/battle-fx.md).

  python3 tools/spell-fx/drop-parts.py eldritch-blast.beam eldritch-blast.impact ... && python3 tools/iphone-memory/half.py

The parts that stay are moved cell by cell, not painted again, closer together, and src/art/fx/spells/index.json is written anew. The brief's
manifest (spell-parts.json) still lists what was once painted.
"""
import json, os, sys
from PIL import Image
AT = 'src/art/fx/spells'
index = json.load(open(f'{AT}/index.json')); gone = set(sys.argv[1:]); known = {k for v in index.values() for k in v['parts']}
if gone - known: sys.exit(f"not in the atlases: {' '.join(sorted(gone - known))}")
for name, v in index.items():
    if not gone & set(v['parts']): continue
    c = v['cell']; wide = v['w'] // c; old = Image.open(f'{AT}/{name}.webp').convert('RGBA'); was = v['h']
    parts = {k: p for k, p in v['parts'].items() if k not in gone}; rows = []; at = {}
    for k, p in sorted(parts.items(), key=lambda o: -o[1][2]):      # (the longest strips first, each in the first row with room)
        r = next((i for i, used in enumerate(rows) if used + p[2] <= wide), None)
        if r is None: rows.append(0); r = len(rows) - 1
        at[k] = (rows[r], r); rows[r] += p[2]
    new = Image.new('RGBA', (v['w'], len(rows) * c))
    for k, p in parts.items():
        new.paste(old.crop((p[0] * c, p[1] * c, (p[0] + p[2]) * c, (p[1] + 1) * c)), (at[k][0] * c, at[k][1] * c)); p[0], p[1] = at[k]
    new.save(f'{AT}/{name}.webp', quality=94, alpha_quality=100, method=6); v['parts'], v['h'], v['bytes'] = parts, new.height, os.path.getsize(f'{AT}/{name}.webp')
    print(name, was, '->', new.height, v['bytes'] // 1024, 'KB', len(parts), 'parts')
json.dump(index, open(f'{AT}/index.json', 'w'), separators=(',', ':'))
