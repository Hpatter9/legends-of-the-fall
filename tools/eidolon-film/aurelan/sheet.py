"""EIDOLON-FILM, Aurelan: a contact sheet of each film: six stills from its finished frames (graded, captioned), side by side on cream.
Run: python3 tools/eidolon-film/aurelan/sheet.py <work dir> <out dir> <film> ...      (writes <out dir>/<film>-sheet.jpg)"""
import os, sys
from PIL import Image, ImageDraw

work, out, films = sys.argv[1], sys.argv[2], sys.argv[3:]
for film in films:
    src = os.path.join(work, film + '-graded')
    frames = sorted(f for f in os.listdir(src) if f.endswith('.png'))
    picks = [frames[int(len(frames) * k)] for k in (0.1, 0.26, 0.42, 0.58, 0.74, 0.9)]
    ims = [Image.open(os.path.join(src, f)).convert('RGB') for f in picks]
    w, h = ims[0].size
    tw, th = w // 3, h // 3
    sheet = Image.new('RGB', (tw * 6 + 7 * 8, th + 16 + 28), (238, 226, 200))
    d = ImageDraw.Draw(sheet)
    d.text((8, 6), film, fill=(90, 60, 20))
    for i, (im, f) in enumerate(zip(ims, picks)):
        x = 8 + i * (tw + 8)
        sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, 28))
        d.text((x + 4, 28 + th - 14), f'{int(f[1:5]) / 24:.1f} s', fill=(255, 245, 225))
    sheet.save(os.path.join(out, f'{film}-sheet.jpg'), quality=86)
    print(os.path.join(out, f'{film}-sheet.jpg'))
