# INTRO-ROLLCALL: a contact sheet of rendered frames, each marked with its number.
#   python3 tools/intro-rollcall/sheet.py <frames dir> <out.jpg> [--from A] [--to B] [--step N] [--cols N] [--w N]
import sys, os, glob
from PIL import Image, ImageDraw
a = sys.argv
opt = lambda n, d: int(a[a.index(n) + 1]) if n in a else d
files = sorted(glob.glob(os.path.join(a[1], 'f*.png')))
num = lambda f: int(os.path.basename(f)[1:5])
files = [f for f in files if opt('--from', 0) <= num(f) < opt('--to', 10 ** 6)][::opt('--step', 1)]
cols, w = opt('--cols', 12), opt('--w', 180)
h = w * 16 // 9
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    x, y = (i % cols) * w, (i // cols) * h
    sheet.paste(im, (x, y))
    d.rectangle((x, y, x + 40, y + 13), fill=(0, 0, 0))
    d.text((x + 3, y + 1), str(num(f)), fill=(255, 255, 0))
sheet.save(a[2], quality=88)
print(a[2], sheet.size, len(files), 'frames')
