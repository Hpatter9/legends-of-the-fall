"""Join a call's photographs (shots.mjs) into a strip: every frame named, its time written under it, rows of N.

Run: python3 tools/eidolon-epic/strip.py <shots dir> <pick>[<tag>] <out.png> [--every 300] [--cols 8] [--scale 0.5] [--from 0] [--to 9000]
"""
import glob, os, sys
from PIL import Image, ImageDraw

a = sys.argv[1:]
src, pick, out = a[0], a[1], a[2]
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
every, cols, scale = int(opt('--every', '300')), int(opt('--cols', '8')), float(opt('--scale', '0.5'))
lo, hi = int(opt('--from', '0')), int(opt('--to', '99999'))
tag = pick.split('-', 1)[1] if '-' in pick else ''
name = pick.split('-', 1)[0]
files = []
import re
# (four digits, or five past ten seconds: EIDOLON-EPIC 3's calls run longer)
pat = re.compile(re.escape(name) + r'-(\d{4,5})' + (re.escape('-' + tag) if tag else '') + r'\.png$')
for f in glob.glob(os.path.join(src, f'{name}-*.png')):
    m = pat.match(os.path.basename(f))
    if not m:
        continue
    t = int(m.group(1))
    if lo <= t <= hi and t % every == 0:
        files.append((t, f))
files.sort()
ims = [(t, Image.open(f).convert('RGB')) for t, f in files]
w, h = int(ims[0][1].width * scale), int(ims[0][1].height * scale)
rows = -(-len(ims) // cols)
sheet = Image.new('RGB', (cols * (w + 4), rows * (h + 22)), (20, 18, 24))
d = ImageDraw.Draw(sheet)
for i, (t, im) in enumerate(ims):
    x, y = (i % cols) * (w + 4), (i // cols) * (h + 22)
    sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y))
    d.text((x + 4, y + h + 4), f'{t / 1000:.2f} s', fill=(235, 225, 200))
sheet.save(out)
print(out, sheet.size, len(ims), 'frames')
