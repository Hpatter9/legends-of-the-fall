#!/usr/bin/env python3
"""ART-SWEEP: cut the owner's seven icon sheets (art-source/art-sweep/, PR #724) into the small files the game draws.

    python3 tools/art-sweep/cut.py

Each sheet is a fixed grid of square cells (docs/notes/art-sweep-art-prompts.md names every cell). Each cell is trimmed to its paint,
squared (centred, a clear margin kept), and shrunk with Lanczos to the size it is drawn at, times about three for a phone's pixels:
64 px for the inline icons and badges (shown at 10 to 20 px), 96 px for the coin's pile and purse, 128 px for the chests (shown at
42 to 64 px), 96 px for the tomes (28 to 40 px). Everything is WebP with alpha in src/art/ui/sweep/<name>.webp, which the code imports
(small, so bundled inline) and build.mjs also serves as ui/sweep/<name>.webp for the stylesheets (cached for offline).
Prints the total bytes written.
"""
import os
from PIL import Image
import numpy as np

SRC = 'art-source/art-sweep'
OUT = 'src/art/ui/sweep'

# (sheet, cell size, names left to right and top to bottom, the size each is written at). A name of None skips that cell.
SHEETS = [
    ('coin', 128, ['coin', 'coin-stack', 'coin-pile', 'coin-purse', 'spin-1', 'spin-2', 'spin-3', 'spin-4'], {'coin-pile': 96, 'coin-purse': 96}),
    ('arrows', 128, ['weak', 'resist', 'upgrade', 'high-ground', 'up', 'down', 'pick', 'merge'], {}),
    ('currency', 128, ['crown', 'stone', 'shard', 'xp', 'star-army', 'trophy', 'gem', 'key'], {}),
    ('ranks', 128, ['star', 'star-empty', 'awaken', 'awaken-empty', 'pip', 'pip-empty', 'mark', 'mvp'], {}),
    ('marks', 128, ['lock', 'tick', 'skull', 'scar', 'swords', 'rested', 'cross', 'unlock'], {}),
    ('chests', 256, ['chest-bronze', 'chest-silver', 'chest-gold', 'chest-daily', 'chest-bronze-open', 'chest-silver-open', 'chest-gold-open', 'chest-daily-open'], {}),
    ('tomes', 128, ['tome-small', 'tome-medium', 'tome-large'], {}),
]
SIZE = {'coin': 64, 'arrows': 64, 'currency': 64, 'ranks': 64, 'marks': 64, 'chests': 128, 'tomes': 96}


def cut(cell: Image.Image, size: int) -> Image.Image:
    a = np.asarray(cell)[:, :, 3]
    ys, xs = np.nonzero(a > 8)
    if not len(xs):
        raise SystemExit('an empty cell')
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    paint = cell.crop(box)
    side = int(max(paint.size) * 1.06)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(paint, ((side - paint.width) // 2, (side - paint.height) // 2))
    return sq.resize((size, size), Image.LANCZOS)


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for sheet, cell, names, sizes in SHEETS:
        im = Image.open(f'{SRC}/{sheet}.png').convert('RGBA')
        cols = im.width // cell
        for i, name in enumerate(names):
            if name is None:
                continue
            x, y = (i % cols) * cell, (i // cols) * cell
            out = cut(im.crop((x, y, x + cell, y + cell)), sizes.get(name, SIZE[sheet]))
            path = f'{OUT}/{name}.webp'
            out.save(path, 'WEBP', quality=90, method=6)
            total += os.path.getsize(path)
    print(f'{total} bytes in {OUT}')


if __name__ == '__main__':
    main()
