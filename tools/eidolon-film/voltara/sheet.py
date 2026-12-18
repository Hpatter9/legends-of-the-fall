"""EIDOLON-FILM, Voltara: a contact sheet of each film: one still from every shot (where its own picture has settled, past the strike it
cut on), and one on the name if the shots leave room, from the finished frames (graded, captioned), side by side. The shared sheet.py
takes stills at fixed shares of the film, which in a film of flashes can land on the dark between two strikes.
Run: python3 tools/eidolon-film/voltara/sheet.py <work dir> <out dir> <film> ...      (writes <out dir>/<film>-sheet.jpg)"""
import os, sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vscript import FILMS, timeline

FPS = 24
work, out, films = sys.argv[1], sys.argv[2], sys.argv[3:]
for film in films:
    src = os.path.join(work, film + '-graded')
    shots, _, length = timeline(film)
    # (each shot's still where its light has settled: the moment between 45% and 80% of it furthest from any strike)
    def lit(t, strikes):
        return max([max(0.0, 1 - (t - s) / 0.4) * k for s, k in strikes if t >= s] + [0.0])
    times = [min((start + secs * (0.45 + 0.05 * i) for i in range(8)), key=lambda t: lit(t, ss)) for _, start, secs, ss in shots]
    names = [c for c in FILMS[film]['captions'] if c[2] == 'name']
    while len(times) < 6 and names:
        s, e = names.pop(0)[:2]
        at = s + (e - s) * 0.6
        # (not a second still of a moment a shot's still already shows)
        if all(abs(at - x) > 1.0 for x in times):
            times.append(at)
    times = sorted(times)[:6]
    picks = [f'f{min(int(t * FPS), int(length * FPS) - 1):04d}.png' for t in times]
    ims = [Image.open(os.path.join(src, f)).convert('RGB') for f in picks]
    w, h = ims[0].size
    tw, th = w // 3, h // 3
    sheet = Image.new('RGB', (tw * len(ims) + (len(ims) + 1) * 8, th + 16 + 28), (10, 9, 16))
    d = ImageDraw.Draw(sheet)
    d.text((8, 6), film, fill=(190, 180, 255))
    for i, (im, f) in enumerate(zip(ims, picks)):
        x = 8 + i * (tw + 8)
        sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, 28))
        d.text((x + 4, 28 + th - 14), f'{int(f[1:5]) / FPS:.1f} s', fill=(230, 230, 230))
    sheet.save(os.path.join(out, f'{film}-sheet.jpg'), quality=86)
    print(os.path.join(out, f'{film}-sheet.jpg'))
