# TAVERN-FIT: the contact sheet of docs/samples/tavern-fit/ (before and after, both tabs, the three phone sizes side by side).
# Run after `node tools/tavern-fit/check.mjs --shots docs/samples/tavern-fit/before` (on the old build) and `... /after`.
from PIL import Image, ImageDraw, ImageFont
import os
d = 'docs/samples/tavern-fit'
H, pad, top = 820, 14, 40
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
except OSError:
    font = ImageFont.load_default()
cells = []
for tab in ('heroes', 'services'):
    row = []
    for w in (360, 393, 412):
        for when in ('before', 'after'):
            im = Image.open(f'{d}/{when}/{tab}-{w}.png').convert('RGB')
            row.append((f'{tab} {w} {when}', im.resize((round(im.width * H / im.height), H), Image.LANCZOS)))
    cells.append(row)
width = pad + sum(im.width + pad for _, im in cells[0])
sheet = Image.new('RGB', (width, pad + len(cells) * (H + top + pad)), '#14110d')
draw = ImageDraw.Draw(sheet)
for r, row in enumerate(cells):
    x, y = pad, pad + r * (H + top + pad)
    for label, im in row:
        draw.text((x, y + 6), label, fill='#7ee08a' if label.endswith('after') else '#e8c27a', font=font)
        sheet.paste(im, (x, y + top))
        x += im.width + pad
sheet.save(f'{d}/contact-sheet.png')
print(f'{d}/contact-sheet.png', sheet.size)
