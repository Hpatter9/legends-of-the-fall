# FIRST-STEPS: the walk-through's 393 shots as JPEG (each step's own) and one contact sheet of them all, in order, each captioned with its
# number and title (docs/samples/first-steps/contact-393.jpg). Run by walk.mjs; by hand: python3 tools/first-steps/contact.py docs/samples/first-steps
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
steps = json.load(open(os.path.join(out, 'steps.json')))
thumbs = []
for s in steps:
    shot = os.path.join(out, s['file'])
    jpg = shot[:-4] + '.jpg'
    # (a walk's PNG kept as JPEG; a shot already a JPEG is left as it is)
    if shot.endswith('.png') and os.path.exists(shot):
        Image.open(shot).convert('RGB').save(jpg, quality=82)
        os.remove(shot)
    s['file'] = os.path.basename(jpg)
    thumbs.append((s, Image.open(jpg)))
json.dump(steps, open(os.path.join(out, 'steps.json'), 'w'), indent=2)

COLS = 6
TW = 196
TH = 425
CAP = 30
rows = (len(thumbs) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * (TW + 8) + 8, rows * (TH + CAP + 8) + 8), (18, 20, 16))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
except OSError:
    font = ImageFont.load_default()
for i, (s, im) in enumerate(thumbs):
    x = 8 + (i % COLS) * (TW + 8)
    y = 8 + (i // COLS) * (TH + CAP + 8)
    sheet.paste(im.resize((TW, TH)), (x, y + CAP))
    draw.text((x + 2, y + 6), f"{i + 1}. {s['title']}"[:30], fill=(242, 220, 159), font=font)
sheet.save(os.path.join(out, 'contact-393.jpg'), quality=80)
print(f'contact sheet: {len(thumbs)} steps')
