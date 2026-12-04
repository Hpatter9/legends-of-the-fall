"""REAR-AUDIT: the live-board film's sheet (tools/rear-audit/film.mjs writes the frames): one row a hero, its walk away up the board
through one step (eight crops, each following the hero), then one whole-board frame of each batch beneath.

    python3 tools/rear-audit/film-sheet.py out/rear-film docs/samples/rear-audit
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(sys.argv[1])
DST = Path(sys.argv[2]) if len(sys.argv) > 2 else OUT.parent
NAME = sys.argv[3] if len(sys.argv) > 3 else 'live'
ROWS = 12   # (a sheet a dozen heroes)
shots = json.loads((OUT / 'frames.json').read_text())
DPR = 2
CW, CH, FOOT = 92, 112, 96          # the crop, CSS px; the feet this far down it
S = 1.5                              # the crops drawn half as large again on the sheet
font = ImageFont.load_default()
heroes = []
for b in sorted({s['batch'] for s in shots}):
    for j, bx in enumerate(shots[[s['batch'] for s in shots].index(b)]['boxes']):
        heroes.append((b, j, bx['label'], bx['sheet']))
cw, ch = int(CW * S), int(CH * S)
LAB = 150
pages = [heroes[k:k + ROWS] for k in range(0, len(heroes), ROWS)]
for n, page in enumerate(pages):
    sheet = Image.new('RGB', (LAB + 8 * cw + 8, len(page) * (ch + 4) + 4), (24, 22, 28))
    d = ImageDraw.Draw(sheet)
    for r, (b, j, label, name) in enumerate(page):
        y0 = 4 + r * (ch + 4)
        d.text((8, y0 + 8), label, fill=(240, 230, 200), font=font)
        d.text((8, y0 + 24), name, fill=(160, 160, 170), font=font)
        for f in range(8):
            s = next(s for s in shots if s['batch'] == b and s['k'] == 1 and s['f'] == f)
            bx = s['boxes'][j]
            im = Image.open(s['file'])
            x, y = bx['x'] * DPR, bx['y'] * DPR
            c = im.crop((int(x - CW * DPR / 2), int(y - FOOT * DPR), int(x + CW * DPR / 2), int(y + (CH - FOOT) * DPR))).convert('RGB')
            sheet.paste(c.resize((cw, ch), Image.LANCZOS), (LAB + f * cw, y0))
    sheet.save(DST / (f'{NAME}-sheet.jpg' if len(pages) == 1 else f'{NAME}-sheet-{n + 1}.jpg'), quality=86)
# (each batch's whole board, mid-walk, six to a row)
boards = [Image.open(next(s['file'] for s in shots if s['batch'] == b and s['k'] == 1 and s['f'] == 4)).convert('RGB') for b in sorted({s['batch'] for s in shots})]
w, h = boards[0].width // 3, boards[0].height // 3
per = min(6, len(boards))
grid = Image.new('RGB', (w * per, h * -(-len(boards) // per)), (0, 0, 0))
for i, im in enumerate(boards):
    grid.paste(im.resize((w, h), Image.LANCZOS), ((i % per) * w, (i // per) * h))
grid.save(DST / f'{NAME}-boards.jpg', quality=82)
print(f'{len(heroes)} heroes -> {DST}/{NAME}-sheet*.jpg, {NAME}-boards.jpg')
