"""EIDOLON-RIDERS: the blind's stand-in parts (docs/notes/eidolon-riders.md), until its painted sheet lands (import-status-art.py with
blind.png, the prompt in docs/notes/eidolon-riders-art-prompts.md). The silence's ring (`silence.halo`) and the curse's eye
(`curse.icon`) are recoloured gold-white, their light kept, and laid in a new last row of src/art/fx/status/atlas.png as `blind.halo`
and `blind.icon` (atlas.json). Run again, it lays the same row.

Run: python3 tools/status-fx/blind-standin.py
"""
import json
import numpy as np
from PIL import Image

ATLAS = 'src/art/fx/status/atlas.png'
JSON = 'src/art/fx/status/atlas.json'
d = json.load(open(JSON))
cell = d['cell']
parts = d['parts']
im = Image.open(ATLAS).convert('RGBA')
rows = max(r for k, (c, r, n) in parts.items() if not k.startswith('blind.')) + 1
row = rows  # (the row after every other ailment's)
if im.height < (row + 1) * cell:
    grown = Image.new('RGBA', (im.width, (row + 1) * cell), (0, 0, 0, 0))
    grown.paste(im.crop((0, 0, im.width, rows * cell)), (0, 0))
    im = grown
else:
    im.paste(Image.new('RGBA', (im.width, cell), (0, 0, 0, 0)), (0, row * cell))

DEEP = np.array([0.85, 0.55, 0.12])
GOLD = np.array([1.0, 0.86, 0.42])
WHITE = np.array([1.0, 0.99, 0.92])


def gild(tile: Image.Image, glare: float) -> Image.Image:
    """A cell recoloured by its light: dark parts deep gold, the middle gold, the brightest white; `glare` lifts it all."""
    a = np.asarray(tile, dtype=np.float32) / 255
    lum = a[..., :3] @ np.array([0.3, 0.59, 0.11])
    lo, hi = np.percentile(lum[a[..., 3] > 0.1], [5, 98]) if (a[..., 3] > 0.1).any() else (0, 1)
    n = np.clip((lum - lo) / max(hi - lo, 1e-3) + glare, 0, 1)[..., None]
    rgb = np.where(n < 0.5, DEEP + (GOLD - DEEP) * (n / 0.5), GOLD + (WHITE - GOLD) * ((n - 0.5) / 0.5))
    out = np.concatenate([rgb, a[..., 3:4]], axis=-1)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA')


def take(key: str, i: int) -> Image.Image:
    c, r, _ = parts[key]
    return im.crop(((c + i) * cell, r * cell, (c + i + 1) * cell, (r + 1) * cell))


sc, sr, sn = parts['silence.halo']
for i in range(sn):
    im.paste(gild(take('silence.halo', i), 0.15), (i * cell, row * cell))
im.paste(gild(take('curse.icon', 0), 0.1), (sn * cell, row * cell))
parts['blind.halo'] = [0, row, sn]
parts['blind.icon'] = [sn, row, 1]
im.save(ATLAS, optimize=True)
json.dump({**d, 'parts': dict(sorted(parts.items()))}, open(JSON, 'w'), separators=(',', ':'))
print('blind row', row, im.size)
