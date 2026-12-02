# NO-SCROLL: the contact sheet of the shots (docs/notes/no-scroll.md). After `node tools/no-scroll/shots.mjs before spells roster` and
# `node tools/no-scroll/shots.mjs after`:
#   python3 tools/no-scroll/sheet.py
# Writes docs/samples/no-scroll/contact.png: each page before and after at 360, 393 and 412 side by side, then the new screens.
from PIL import Image, ImageDraw, ImageFont
import os
D = 'docs/samples/no-scroll'
W = (360, 393, 412)
SCALE = 0.6
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except OSError:
    font = small = ImageFont.load_default()

def img(name):
    p = f'{D}/{name}.png'
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGB')
    return im.resize((round(im.width * SCALE), round(im.height * SCALE)))

rows = []
for page, title in (('spells', 'The Spells tab'), ('roster', 'Your company')):
    rows.append((f'{title}: before (left three) and after (right three), at 360, 393 and 412', [(f'before {w}', img(f'before-{page}-{w}')) for w in W] + [(f'after {w}', img(f'after-{page}-{w}')) for w in W]))
for scene, title in (('spell-card', "A spell's card"), ('spells-page2', 'Page 2 of the Spells grid (Locked)'), ('roster-page2', 'Page 2 of Your company (25 heroes)'),
                     ('roster-secrets', 'The heroes still to find'), ('roster-secrets2', 'Their page 2'), ('roster-search', 'A search ("sa")')):
    rows.append((title, [(f'{w}', img(f'after-{scene}-{w}')) for w in W]))
# (the new screens two rows to a line: three shots each)
lines = rows[:2] + [rows[i] + rows[i + 1] if i + 1 < len(rows) else rows[i] for i in range(2, len(rows), 2)]
pad, head = 14, 50
def line_parts(line):
    return [line] if len(line) == 2 else [(line[0], line[1]), (line[2], line[3])]
widths, heights = [], []
for line in lines:
    parts = line_parts(line)
    widths.append(sum(sum(i.width + pad for _, i in p[1] if i) + pad * 2 for p in parts))
    heights.append(head + max((i.height for p in parts for _, i in p[1] if i), default=0) + 26 + pad)
sheet = Image.new('RGB', (max(widths), sum(heights) + pad), (20, 24, 19))
d = ImageDraw.Draw(sheet)
y = pad
for line, h in zip(lines, heights):
    x = pad
    for title, shots in line_parts(line):
        d.text((x, y + 8), title, fill=(242, 220, 159), font=font)
        for label, i in shots:
            if not i:
                continue
            d.text((x, y + head - 20), label, fill=(200, 190, 160), font=small)
            sheet.paste(i, (x, y + head))
            x += i.width + pad
        x += pad * 2
    y += h
sheet.save(f'{D}/contact.png', optimize=True)
print(f'{D}/contact.png', sheet.size)
