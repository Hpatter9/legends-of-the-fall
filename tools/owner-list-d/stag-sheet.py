"""OWNER-LIST D (docs/notes/owner-list-d-2.md): "Is the stag king black or white?" Every picture of the Iron Stag the game shows, side by
side on one sheet, each with its file and where the game shows it, so the owner can choose which is right.

    python3 tools/owner-list-d/stag-sheet.py   ->  docs/samples/owner-list-d/iron-stag-contact-sheet.png
"""
from PIL import Image, ImageDraw, ImageFont

A = 'src/art/'
CELL = 300
# (file, the box to show (x, y, w, h) or None for all of it, where the game shows it)
PICS = [
    (A + 'rulers/iron_stag-head.webp', None, "The king's badge (top bar), the King's moment"),
    (A + 'rulers/iron_stag-bust.webp', None, "The king's pick (a new save's first choice)"),
    (A + 'cine/ruler-iron_stag.webp', None, 'The painted story films (the ruler speaking)'),
    (A + 'crown-terrace/iron_stag.webp', None, 'The Crown Terrace (Spells tab), full figure'),
    (A + 'crown-terrace/ruler-iron_stag.webp', None, 'The Crown Terrace, the ruler alone'),
    (A + 'rulers/iron_stag.png', (0, 0, 224, 224), 'The pixel ruler sheet (old films, the throne), first frame'),
    (A + 'rulers/thrones.png', (224, 224, 224, 224), 'The throne sheet, his cell'),
    (A + 'king-field/iron_stag-idle-se.webp', (0, 0, 192, 192), 'On the battlefield: idle, facing us'),
    (A + 'king-field/iron_stag-idle-ne.webp', (0, 0, 192, 192), 'On the battlefield: idle, from behind'),
    (A + 'king-field/iron_stag-cast.webp', (192 * 6, 0, 192, 192), 'On the battlefield: casting'),
    (A + 'king-field/iron_stag-kneel.webp', (192 * 9, 0, 192, 192), 'On the battlefield: kneeling (a loss)'),
    (A + 'king-field/iron_stag-revive.webp', (192 * 6, 0, 192, 192), 'On the battlefield: raising a hero'),
]

try:
    FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
except OSError:
    FONT = ImageFont.load_default()

def wrap(text, n=40):
    out, line = [], ''
    for w in text.split():
        if len(line) + len(w) + 1 > n:
            out.append(line)
            line = w
        else:
            line = (line + ' ' + w).strip()
    return out + [line]

cols = 4
rows = -(-len(PICS) // cols)
sheet = Image.new('RGB', (cols * CELL, rows * (CELL + 70)), (58, 60, 66))
d = ImageDraw.Draw(sheet)
for i, (f, box, where) in enumerate(PICS):
    im = Image.open(f).convert('RGBA')
    if box:
        im = im.crop((box[0], box[1], box[0] + box[2], box[1] + box[3]))
    k = min((CELL - 12) / im.width, (CELL - 12) / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.NEAREST if im.width < 260 else Image.LANCZOS)
    x, y = (i % cols) * CELL, (i // cols) * (CELL + 70)
    sheet.paste(im, (x + (CELL - im.width) // 2, y + (CELL - im.height) // 2), im)
    lines = [f'{i + 1}. ' + f.replace(A, '')] + wrap(where)
    for j, ln in enumerate(lines[:4]):
        d.text((x + 8, y + CELL + 2 + j * 16), ln, fill=(255, 230, 170) if j == 0 else (230, 230, 230), font=FONT)
out = 'docs/samples/owner-list-d/iron-stag-contact-sheet.png'
sheet.save(out)
print(out, sheet.size)
