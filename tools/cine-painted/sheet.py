# CINE-PAINTED: a contact sheet: for each film, a row of its beats in each player it was shot in (pixel, painted), at one phone size:
#   python3 tools/cine-painted/sheet.py [shots dir] [width] [films, comma-separated, as the shots' file names have them] [sheet name]
import glob, sys
from PIL import Image, ImageDraw
d = sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/cine-painted'
w = sys.argv[2] if len(sys.argv) > 2 else '393'
TW, TH = 196, 425
films = (sys.argv[3] if len(sys.argv) > 3 else 'intro_orcs,boss_orcs').split(',')
name = sys.argv[4] if len(sys.argv) > 4 else 'contact'
rows = []
for film in films:
    for style in ['pixel', 'painted']:
        fs = sorted(glob.glob(f'{d}/{film}-{style}-*-{w}.png'), key=lambda f: int(f.rsplit('-', 2)[1]))
        if fs:
            rows.append((f'{film} {style}', [Image.open(f).convert('RGB').resize((TW, TH)) for f in fs]))
cols = max(len(r[1]) for r in rows)
sheet = Image.new('RGB', (110 + cols * (TW + 6), len(rows) * (TH + 6)), (18, 18, 16))
g = ImageDraw.Draw(sheet)
for i, (label, ims) in enumerate(rows):
    y = i * (TH + 6)
    g.text((8, y + TH // 2 - 10), label.replace(' ', '\n'), fill=(230, 210, 160))
    for k, im in enumerate(ims):
        sheet.paste(im, (110 + k * (TW + 6), y))
sheet.save(f'{d}/{name}-{w}.png')
print(f'{d}/{name}-{w}.png', sheet.size)
