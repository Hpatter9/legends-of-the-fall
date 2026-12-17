"""INTRO-FILM: the intro's contact sheet: one still from the middle of each of its ten shots (graded, captioned), in two rows of five.
Run: python3 tools/intro-film/sheet.py <work dir> <out dir> <name>      (writes <out dir>/<name>-sheet.jpg from <work dir>/<name>-graded/)"""
import os, sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import FPS, SHOT_FRAMES

work, out, name = sys.argv[1], sys.argv[2], sys.argv[3]
src = os.path.join(work, name + '-graded')
# (the middle of each shot; the title's late, once its name is up)
picks, f = [], 0
for i, n in enumerate(SHOT_FRAMES):
    picks.append(f + (int(n * 0.8) if i == len(SHOT_FRAMES) - 1 else n // 2))
    f += n
tw, th = 240, 427
sheet = Image.new('RGB', (5 * tw + 6 * 8, 2 * th + 3 * 8 + 24), (14, 12, 12))
d = ImageDraw.Draw(sheet)
d.text((8, 6), f'{name}: one still a shot', fill=(240, 220, 170))
for i, p in enumerate(picks):
    im = Image.open(os.path.join(src, f'f{p:04d}.png')).convert('RGB').resize((tw, th), Image.LANCZOS)
    x, y = 8 + (i % 5) * (tw + 8), 24 + (i // 5) * (th + 8)
    sheet.paste(im, (x, y))
    d.text((x + 4, y + th - 14), f'{i + 1}  {p / FPS:.1f} s', fill=(230, 230, 230))
path = os.path.join(out, f'{name}-sheet.jpg')
sheet.save(path, quality=86)
print(path)
