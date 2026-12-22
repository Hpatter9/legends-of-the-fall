# FIX-UI: a contact sheet of pictures, each under its name.  python3 tools/fix-ui/sheet.py out.png [--cols 6] [--scale 0.5] a.png b.png ...
import sys
from PIL import Image, ImageDraw
args = sys.argv[1:]
out = args.pop(0)
cols, scale = 6, 1.0
while args and args[0].startswith('--'):
    k = args.pop(0)
    v = args.pop(0)
    if k == '--cols': cols = int(v)
    if k == '--scale': scale = float(v)
ims = [(f, Image.open(f).convert('RGB')) for f in args]
ims = [(f, im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)) for f, im in ims]
cw = max(im.width for _, im in ims)
ch = max(im.height for _, im in ims) + 14
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cw * min(cols, len(ims)) , ch * rows), (24, 24, 24))
d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(ims):
    x, y = (i % cols) * cw, (i // cols) * ch
    sheet.paste(im, (x, y + 14))
    d.text((x + 2, y + 1), f.split('/')[-1][:-4][: cw // 6], fill=(255, 220, 120))
sheet.save(out)
print(out, sheet.size)
