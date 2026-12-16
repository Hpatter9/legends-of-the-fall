"""OWNER-LIST D (docs/notes/owner-list-d.md): a contact sheet of every War Council tile cut by `cut.py`, each hero's plain tile beside its
awakened one, its name under each, for checking by eye that every face is in its tile.

    python3 tools/owner-list-d/sheet.py [OUT]      default docs/samples/owner-list-d/all-tiles.webp
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, 'src/art/party-faces')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'docs/samples/owner-list-d/all-tiles.webp')
kinds = sorted(f[:-5] for f in os.listdir(DIR) if f.endswith('.webp') and not f.startswith('awakened-'))
W, H, LABEL, COLS = 136, 104, 16, 10
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
except OSError:
    font = ImageFont.load_default()
names = [n for k in kinds for n in (k, f'awakened-{k}')]
rows = (len(names) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * (W + 4) + 4, rows * (H + LABEL + 4) + 4), (12, 14, 10))
d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    x = 4 + (i % COLS) * (W + 4)
    y = 4 + (i // COLS) * (H + LABEL + 4)
    sheet.paste(Image.open(os.path.join(DIR, f'{n}.webp')), (x, y))
    label = n.replace('awakened-', 'aw. ')
    d.text((x + 2, y + H + 2), label, fill=(235, 225, 195), font=font)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sheet.save(OUT, 'WEBP', quality=80, method=6)
print(OUT, sheet.size)
