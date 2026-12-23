#!/usr/bin/env python3
# KF-SPELLS: the casts of casts.mjs laid on sheets, a row a spell: python3 tools/kf-spells/sheet.py <dir> <out prefix> [rows to a sheet] [width of a picture]
import glob, os, sys
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]
rows = int(sys.argv[3]) if len(sys.argv) > 3 else 6
w = int(sys.argv[4]) if len(sys.argv) > 4 else 270
names = [d for d in os.listdir(src) if os.path.isdir(f'{src}/{d}')]
order = open('tools/kf-spells/casts.mjs').read().split('ALL = [')[1].split(']')[0].replace("'", '').replace(' ', '').split(',')
names.sort(key=order.index)
for n in range(0, len(names), rows):
    some = names[n:n + rows]
    pics = [[(os.path.basename(p)[:-4], Image.open(p).convert('RGB')) for p in sorted(glob.glob(f'{src}/{d}/0*.png'))] for d in some]
    h = max(im.height * w // im.width for r in pics for _, im in r)
    sheet = Image.new('RGB', (w * max(map(len, pics)), (h + 14) * len(some)), 'black')
    draw = ImageDraw.Draw(sheet)
    for y, (d, r) in enumerate(zip(some, pics)):
        for x, (t, im) in enumerate(r):
            sheet.paste(im.resize((w, im.height * w // im.width), Image.LANCZOS), (x * w, y * (h + 14) + 14))
            draw.text((x * w + 3, y * (h + 14) + 1), f'{d} {int(t)}', fill='white')
    sheet.save(f'{out}-{n // rows}.png')
    print(f'{out}-{n // rows}.png', sheet.size)
