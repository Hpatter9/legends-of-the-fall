# HERO-HIRES-WIRE (docs/notes/hero-hires.md): the awakened face boxes (`src/heroFaceRules.ts`) moved with the figure for the repainted
# pictures, and a sheet to check them by eye. For each repainted hero (art-source/hero-hires/awakened/<id>.png) it reads, at git `ref`, the
# old picture and its awakened face box, finds the figure's box (alpha) in the old picture and in the one now in src/art/heroes, and moves
# the face box with the figure (the same place in the figure, scaled with it). Prints the moved boxes as JSON and writes a sheet of each
# face as it was (left) and as it is cut now with the moved box (right).
#   python3 tools/hero-hires/faces.py <ref> [sheet.webp]        (ref: the commit before the wiring, e.g. origin/main)
import io
import json
import math
import os
import re
import subprocess
import sys

from PIL import Image, ImageDraw

ref = sys.argv[1]
sheet_path = sys.argv[2] if len(sys.argv) > 2 else None
show = lambda path: subprocess.run(['git', 'show', f'{ref}:{path}'], capture_output=True, check=True).stdout
rules = show('src/heroFaceRules.ts').decode()
boxes = {m.group(1): [float(x) for x in m.group(2).split(',')] for m in re.finditer(r"^  (\w+): \{ art: \[[^\]]*\], awakened: \[([^\]]*)\] \}", rules, re.M)}


def figure(im):
    """The figure's box in a picture, as shares of it."""
    b = im.getchannel('A').point(lambda a: 255 if a > 32 else 0).getbbox()
    return [b[0] / im.width, b[1] / im.height, b[2] / im.width, b[3] / im.height]


def crop(im, b, px=120):
    W, H = im.size
    side = max(1, min(b[2] * W, W, H))
    x = min(max(0, b[0] * W - side / 2), W - side)
    y = min(max(0, b[1] * H - side / 2), H - side)
    flat = Image.alpha_composite(Image.new('RGBA', im.size, (60, 50, 45, 255)), im)
    return flat.crop((round(x), round(y), round(x + side), round(y + side))).resize((px, px), Image.LANCZOS)


moved = {}
tiles = []
for f in sorted(os.listdir('art-source/hero-hires/awakened')):
    kind = f[:-4]
    old = Image.open(io.BytesIO(show(f'src/art/heroes/awakened-{kind}.webp'))).convert('RGBA')
    new = Image.open(f'src/art/heroes/awakened-{kind}.webp').convert('RGBA')
    b = boxes[kind]
    o, n = figure(old), figure(new)
    # (the face's place inside the old figure, carried to the new figure; its side scaled with the figure's width)
    fx, fy = (b[0] - o[0]) / (o[2] - o[0]), (b[1] - o[1]) / (o[3] - o[1])
    m = [round(n[0] + fx * (n[2] - n[0]), 3), round(n[1] + fy * (n[3] - n[1]), 3), round(b[2] * (n[2] - n[0]) / (o[2] - o[0]), 3)]
    # (kept wholly inside the picture, as test/hud-faces.test.ts asks: a box past an edge is slid back in by the least step)
    half = m[2] * new.width / 2
    for i, size in ((0, new.width), (1, new.height)):
        lo, hi = math.ceil((half + 0.5) / size * 1000) / 1000, math.floor((size - half - 0.5) / size * 1000) / 1000
        m[i] = min(max(m[i], lo), hi)
    moved[kind] = m
    tiles.append((kind, crop(old, b), crop(new, m)))
print(json.dumps(moved))
if sheet_path:
    cols, cw, ch = 5, 250, 140
    sheet = Image.new('RGB', (cols * cw, -(-len(tiles) // cols) * ch), (18, 18, 22))
    d = ImageDraw.Draw(sheet)
    for i, (k, a, b) in enumerate(tiles):
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.paste(a, (x + 2, y + 16))
        sheet.paste(b, (x + 126, y + 16))
        d.text((x + 4, y + 2), k, fill=(240, 230, 200))
    sheet.save(sheet_path, quality=88)
