# CINE-PAINTED: the pilot's contact sheet: for each film, a row of its beats as the old pixel player showed them over a row as the
# painted one does, at one phone size (393 x 852 by default):  python3 tools/cine-painted/sheet.py [shots dir] [width]
import glob, sys
from PIL import Image, ImageDraw
d = sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/cine-painted'
w = sys.argv[2] if len(sys.argv) > 2 else '393'
TW, TH = 196, 425
rows = []
for film in ['intro_orcs', 'boss_orcs']:
    for style in ['pixel', 'painted']:
        fs = sorted(glob.glob(f'{d}/{film}-{style}-*-{w}.png'), key=lambda f: int(f.rsplit('-', 2)[1]))
        rows.append((f'{film} {style}', [Image.open(f).convert('RGB').resize((TW, TH)) for f in fs]))
cols = max(len(r[1]) for r in rows)
sheet = Image.new('RGB', (110 + cols * (TW + 6), len(rows) * (TH + 6)), (18, 18, 16))
g = ImageDraw.Draw(sheet)
for i, (label, ims) in enumerate(rows):
    y = i * (TH + 6)
    g.text((8, y + TH // 2 - 10), label.replace(' ', '\n'), fill=(230, 210, 160))
    for k, im in enumerate(ims):
        sheet.paste(im, (110 + k * (TW + 6), y))
sheet.save(f'{d}/contact-{w}.png')
print(f'{d}/contact-{w}.png', sheet.size)
