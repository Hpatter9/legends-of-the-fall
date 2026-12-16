# THUMB-HUD's contact sheet (docs/notes/thumb-hud.md): the shots of `tools/thumb-hud/shots.mjs`, before (main) and after, at the three
# upright sizes, in two bands a size: the spells, then merging. Writes docs/samples/thumb-hud/contact-sheet.png.
#   python3 tools/thumb-hud/sheet.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

DIR = Path('docs/samples/thumb-hud')
SIZES = [393, 360, 412]
BANDS = [
    ('Spells', [('before', 'fight-closed', 'Before: orbs up top'), ('after', 'fight-closed', 'After: the button, shut'), ('after', 'fight-open', 'Tapped: the fan'),
                ('before', 'aiming', 'Before: aiming'), ('after', 'aiming', 'After: aiming (✕ to cancel)'), ('after', 'dragcast', 'Drag out and cast')]),
    ('Merging', [('before', 'merge-held', 'Before: held'), ('after', 'merge-held', 'After: lifted, match lit'), ('before', 'merge-snap', 'Before: a finger off'),
                 ('after', 'merge-snap', 'After: snapped, preview'), ('after', 'merge-tap', 'Tap: match lit'), ('after', 'merge-button', 'The Merge button')]),
]
W = 250
GAP = 10
HEAD = 22

try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except OSError:
    font = big = ImageFont.load_default()

rows = []
for size in SIZES:
    for band, cells in BANDS:
        ims = []
        for tag, name, words in cells:
            p = DIR / f'{tag}-{name}-{size}.png'
            im = Image.open(p).convert('RGB') if p.exists() else None
            if im:
                im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
            ims.append((im, words))
        rows.append((f'{band} · {size} px', ims))

cell_h = max((im.height for _, ims in rows for im, _ in ims if im), default=500)
width = GAP + len(BANDS[0][1]) * (W + GAP)
height = sum(HEAD + 20 + cell_h + GAP for _ in rows) + GAP
sheet = Image.new('RGB', (width, height), (24, 20, 16))
d = ImageDraw.Draw(sheet)
y = GAP
for title, ims in rows:
    d.text((GAP, y), title, font=big, fill=(245, 220, 160))
    y += HEAD
    for i, (im, words) in enumerate(ims):
        x = GAP + i * (W + GAP)
        d.text((x, y), words, font=font, fill=(230, 225, 210))
        if im:
            sheet.paste(im, (x, y + 20))
        else:
            d.rectangle((x, y + 20, x + W, y + 20 + cell_h), outline=(90, 80, 60))
            d.text((x + 8, y + 40), '(no shot)', font=font, fill=(150, 140, 120))
    y += 20 + cell_h + GAP
sheet.save(DIR / 'contact-sheet.png', optimize=True)
print(f'wrote {DIR / "contact-sheet.png"} ({width}x{height})')
