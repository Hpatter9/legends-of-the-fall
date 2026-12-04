#!/usr/bin/env python3
"""REAR-ART: a close look at the rears laid by pack.py: one row a sheet, its front's idle 1 then the rear's idle 1 and walk 1, 3, 5 and 7,
each cel at twice its size on a plain ground, with the sheet's name. For the eye: the facing and the build against the front.

    python3 tools/rear-audit/cels.py [out.jpg]      (default docs/samples/rear-audit/rear-art-cels.jpg)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack import SETS, layout, place, sheet_path  # noqa: E402

SHEETS = ['hero_res_nightstalker_back', *SETS.values()]
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/rear-audit/rear-art-cels.jpg')
CELL, LABEL = 2, 230


def cel(sheet, action, n):
    lay = layout(sheet)
    x, y = place(lay, action, n)
    return Image.open(sheet_path(sheet)).convert('RGBA').crop((x, y, x + lay['w'], y + lay['h']))


def main():
    rows = []
    for sheet in SHEETS:
        front = sheet.removesuffix('_back')
        picks = [cel(front, 'idle', 1)] if (Path('src/art/units') / f'{front}.png').exists() or (Path('src/art/awakened') / f'{front}.png').exists() else []
        picks += [cel(sheet, 'idle', 1)] + [cel(sheet, 'walk', n) for n in (1, 3, 5, 7)]
        w, h = picks[0].size
        row = Image.new('RGBA', (LABEL + len(picks) * w * CELL, h * CELL), (58, 66, 58, 255))
        for i, c in enumerate(picks):
            row.alpha_composite(c.resize((w * CELL, h * CELL), Image.NEAREST), (LABEL + i * w * CELL, 0))
        ImageDraw.Draw(row).text((8, 8), f'{sheet}\n(front, rear idle, walk 1 3 5 7)', fill=(235, 225, 200, 255))
        rows.append(row)
    width = max(r.width for r in rows)
    sheet = Image.new('RGB', (width, sum(r.height for r in rows)), (30, 30, 34))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y), r)
        y += r.height
    # (wide enough to read, small enough to send: half size)
    sheet = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT, quality=84)
    print(OUT, sheet.size)


if __name__ == '__main__':
    main()
