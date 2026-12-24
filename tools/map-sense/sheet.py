"""Pictures side by side, before over after:  python3 tools/map-sense/sheet.py <out.jpg> <columns> [--crop x0,y0,x1,y1 (shares)] <png>..."""
import sys
from PIL import Image
a = sys.argv[1:]; crop = (0, 0, 1, 1)
if '--crop' in a: k = a.index('--crop'); crop = tuple(float(x) for x in a[k + 1].split(',')); del a[k:k + 2]
out, n = a[0], int(a[1]); im = []
for p in a[2:]: i = Image.open(p).convert('RGB'); im.append(i.crop((int(crop[0] * i.width), int(crop[1] * i.height), int(crop[2] * i.width), int(crop[3] * i.height))))
w, h = im[0].size; s = Image.new('RGB', (n * w + (n - 1) * 8, -(-len(im) // n) * (h + 8) - 8), (12, 10, 16))
for k, i in enumerate(im): s.paste(i, (k % n * (w + 8), k // n * (h + 8)))
s.save(out, quality=90); print(s.size)
