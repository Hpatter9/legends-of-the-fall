#!/usr/bin/env python3
"""ONE-FIGURE: a hint of where a hero's sheet may change figure: each idle and walk cel's size, width and colours against the middle of its rows.
It only points; the sheets are to be looked at by eye.   python3 tools/one-figure/sweep.py [limit]"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
LIMIT = float(sys.argv[1]) if len(sys.argv) > 1 else 1
L = {**json.loads((ROOT / 'src/art/units/sheets.json').read_text()), **json.loads((ROOT / 'src/art/awakened/manifest.json').read_text())['layouts']}
rows = []
for name, e in L.items():
    if not name.startswith(('hero_', 'awakened_', 'mythic_', 'guest_')): continue
    p = next((q for q in (ROOT / 'src/art/units' / f'{name}.png', ROOT / 'src/art/awakened' / f'{name}.png') if q.exists()), None)
    if not p: continue
    a = np.array(Image.open(p).convert('RGBA'))
    stats = []
    for row in ('idle', 'walk'):
        if row not in e['rows']: continue
        for i in range(e['counts'][row]):
            y, x = (e['rows'].index(row) + i // e['perRow']) * e['h'], i % e['perRow'] * e['w']
            c = a[y:y + e['h'], x:x + e['w']]; on = c[..., 3] > 110
            if not on.any(): continue
            q = c[on][:, :3] // 43
            hist = np.bincount(q[:, 0] * 36 + q[:, 1] * 6 + q[:, 2], minlength=216) / on.sum()
            stats.append((f'{row}-{i + 1}', on.sum(), hist))
    mid = np.median([s[1] for s in stats]); h = np.median([s[2] for s in stats], axis=0)
    for n, size, hist in stats:
        score = max(abs(size / mid - 1) / .16, np.abs(hist - h).sum() / .5)
        if score > LIMIT: rows.append((round(float(score), 2), name, n, round(float(size / mid), 2), round(float(np.abs(hist - h).sum()), 2)))
for r in sorted(rows, reverse=True): print(*r)
