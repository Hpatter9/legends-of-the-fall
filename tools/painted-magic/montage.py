"""PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): the shots of `shots.mjs` joined into one picture a phone size, a row a pick.

    python3 tools/painted-magic/montage.py [OUT=out/painted-magic] [DEST=docs/samples/painted-magic-merge]

Each row is one ultimate (wind-up, strike, hold) or two royal spells (strike, after each), labelled, at half size.
"""
import os
import re
import sys
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out/painted-magic'
DEST = sys.argv[2] if len(sys.argv) > 2 else 'docs/samples/painted-magic-merge'
os.makedirs(DEST, exist_ok=True)
SCALE = 0.5


def tile(path, label):
    im = Image.open(path).convert('RGB')
    im = im.resize((round(im.width * SCALE), round(im.height * SCALE)), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, im.width, 18], fill=(0, 0, 0))
    d.text((4, 3), label, fill=(255, 230, 160))
    return im


files = os.listdir(OUT)
for w in sorted({int(m.group(1)) for f in files if (m := re.search(r'-(\d{3})-', f))}):
    rows = []
    picks = sorted({f.split(f'-{w}-')[0] for f in files if f'-{w}-' in f and not f.startswith('spell-')})
    for p in picks:
        row = [tile(f'{OUT}/{p}-{w}-{b}.png', f'{p} {b}') for b in ('windup', 'strike', 'hold') if os.path.exists(f'{OUT}/{p}-{w}-{b}.png')]
        if row:
            rows.append(row)
    spells = sorted({f[len('spell-'):].split(f'-{w}-')[0] for f in files if f.startswith('spell-') and f'-{w}-' in f})
    pair = []
    for s in spells:
        pair += [tile(f'{OUT}/spell-{s}-{w}-{b}.png', f'{s} {b}') for b in ('strike', 'after') if os.path.exists(f'{OUT}/spell-{s}-{w}-{b}.png')]
        if len(pair) >= 4:
            rows.append(pair)
            pair = []
    if pair:
        rows.append(pair)
    if not rows:
        continue
    tw, th = rows[0][0].width, rows[0][0].height
    cols = max(len(r) for r in rows)
    sheet = Image.new('RGB', (cols * tw, len(rows) * th), (12, 12, 12))
    for y, r in enumerate(rows):
        for x, im in enumerate(r):
            sheet.paste(im, (x * tw, y * th))
    sheet.save(f'{DEST}/montage-{w}.jpg', quality=82)
    print(f'{DEST}/montage-{w}.jpg', sheet.size)
