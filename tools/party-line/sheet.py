# PARTY-LINE: the contact sheet of tools/party-line/shots.mjs's pictures: before and after at the three phone sizes, then the frame strip.
#   python3 tools/party-line/sheet.py [dir]   (writes <dir>/contact-sheet.png)
import sys
from PIL import Image, ImageDraw
d = sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/party-line'
gold = (255, 226, 150)
def label(im, text):
    out = Image.new('RGB', (im.width, im.height + 22), (16, 16, 16))
    out.paste(im.convert('RGB'), (0, 22))
    ImageDraw.Draw(out).text((6, 5), text, fill=gold)
    return out
shots = [label(Image.open(f'{d}/{t}-{s}-{w}.png'), f'{t} · {s} · {w}') for w in (393, 360, 412) for t in ('before', 'after') for s in ('full',)]
shots += [label(Image.open(f'{d}/after-empty-{w}.png'), f'after · empty · {w}') for w in (393, 360, 412)]
strip = [('march', 6), ('link', 1), ('weak', 1), ('remove', 6), ('ready', 5)]
frames = [label(Image.open(f'{d}/strip-{n}-{i}.png'), f'{n} {i}') for n, c in strip for i in range(1, c + 1)]
cols = 3
cw = max(i.width for i in shots) + 8
rows1 = (len(shots) + cols - 1) // cols
rh = max(i.height for i in shots) + 8
fw, fh = frames[0].width + 8, frames[0].height + 8
rows2 = (len(frames) + cols - 1) // cols
W = max(cw, fw) * cols
sheet = Image.new('RGB', (W, rh * rows1 + fh * rows2 + 40), (10, 10, 10))
for k, im in enumerate(shots):
    sheet.paste(im, ((k % cols) * cw + 4, (k // cols) * rh + 4))
y0 = rh * rows1 + 10
ImageDraw.Draw(sheet).text((6, y0 + 6), 'The line on the bar (393 x 852): march in, trait link, weak-to glow, a removal, the five-strong Ready!', fill=gold)
for k, im in enumerate(frames):
    sheet.paste(im, ((k % cols) * fw + 4, y0 + 30 + (k // cols) * fh))
sheet.save(f'{d}/contact-sheet.png')
print(f'{d}/contact-sheet.png', sheet.size)
