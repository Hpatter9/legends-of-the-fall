"""Every standing piece of a hold's sheet, with its name under it, to choose scenes from:  python3 tools/map-sense/pieces.py <hold|lands> <out.png>"""
import re, sys
from PIL import Image, ImageDraw
hold, out = sys.argv[1:3]
if hold == 'lands': src, img = open('src/render/landPiecesData.ts').read(), Image.open('src/art/land-identity/lands.webp').convert('RGBA')
else: src, img = open(f'src/render/assault{hold.capitalize()}Atlas.ts').read(), Image.open(f'src/art/assault/{hold}/sprites.webp').convert('RGBA')
src = src.split('SPRITES:')[-1].split('\n};')[0]
cells = [(m[1], [int(float(x)) for x in m[2].split(',')]) for m in re.finditer(r"^\s*'?(\w+)'?: \{ r: \[([^\]]+)\]", src, re.M) if not re.match(r'worker|timber|ridge|foundation|rampart|deck|gate|corner|palisadeW', m[1])]
W = 112; H = 118; N = 16; s = Image.new('RGB', (N * W, -(-len(cells) // N) * H), (92, 100, 84)); d = ImageDraw.Draw(s)
for i, (n, (x, y, w, h)) in enumerate(cells):
    p = img.crop((x, y, x + w, y + h)); k = min(1, 104 / w, 100 / h); p = p.resize((max(1, int(w * k)), max(1, int(h * k)))); X, Y = i % N * W, i // N * H
    s.paste(p, (X + (W - p.width) // 2, Y + 102 - p.height), p); d.text((X + 3, Y + 104), f'{n} {h}', fill=(255, 255, 230))
s.save(out); print(len(cells), s.size)
