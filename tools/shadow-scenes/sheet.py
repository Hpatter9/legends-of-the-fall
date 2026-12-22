# SHADOW-SCENES: a film's stills side by side: python3 tools/shadow-scenes/sheet.py <shots dir> <film> <out.png> [width of each]
import glob, sys
from PIL import Image
fs = sorted(glob.glob(f'{sys.argv[1]}/{sys.argv[2]}-*.png'))
w = int(sys.argv[4]) if len(sys.argv) > 4 else 300
ims = [Image.open(f).convert('RGB') for f in fs]
ims = [i.resize((w, i.height * w // i.width), Image.LANCZOS) for i in ims]
cols = min(8, len(ims)); rows = -(-len(ims) // cols)
s = Image.new('RGB', (cols * (w + 4), rows * (ims[0].height + 4)), 'white')
for k, i in enumerate(ims): s.paste(i, ((k % cols) * (w + 4), (k // cols) * (i.height + 4)))
s.save(sys.argv[3])
