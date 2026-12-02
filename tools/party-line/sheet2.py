# PARTY-LINE 2: the contact sheet of `tools/party-line/shots.mjs ... --poses`: the War Council before and after at the three phone sizes,
# the ready poses (a strip of the bar, a guardian, a fighter, an archer, a mage and a healer), and a drag across the grid.
#   python3 tools/party-line/sheet2.py [dir]   (writes <dir>/contact-sheet.png)
import sys
from PIL import Image, ImageDraw
d = sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/party-line-2'
gold = (255, 226, 150)
def css(im, w):
    # (the pictures are taken at the phone's own density, 2x to 3x: shown here at the screen's CSS width)
    return im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def label(im, text):
    out = Image.new('RGB', (im.width, im.height + 22), (16, 16, 16))
    out.paste(im.convert('RGB'), (0, 22))
    ImageDraw.Draw(out).text((6, 5), text, fill=gold)
    return out
shots = [label(css(Image.open(f'{d}/{t}-full-{w}.png'), w), f'{t} · {w}') for w in (393, 360, 412) for t in ('before', 'after')]
shots += [label(css(Image.open(f'{d}/{f}.png'), 393), n) for f, n in (('after-empty-393', 'after · empty · 393'), ('drag-mid', 'a finger dragging the grid'), ('drag-settled', 'settled on the next page'))]
double = lambda im: im if im.width >= 700 else im.resize((im.width * 2, im.height * 2), Image.NEAREST)
poses = [label(double(Image.open(f'{d}/poses-{i}.png')), f'ready poses {i}: knight (glint), samurai (glint), archer (nock), wizard (charge), cleric (holy light)') for i in (1, 3, 5)]
cols = 2
cw = max(i.width for i in shots) + 8
rh = max(i.height for i in shots) + 8
rows1 = (len(shots) + cols - 1) // cols
W = max(cw * cols, max(p.width for p in poses) + 8)
H = rh * rows1 + sum(p.height + 8 for p in poses) + 10
sheet = Image.new('RGB', (W, H), (10, 10, 10))
for k, im in enumerate(shots):
    sheet.paste(im, ((k % cols) * cw + 4, (k // cols) * rh + 4))
y = rh * rows1 + 6
for p in poses:
    sheet.paste(p, (4, y))
    y += p.height + 8
sheet.save(f'{d}/contact-sheet.png')
print(f'{d}/contact-sheet.png', sheet.size)
