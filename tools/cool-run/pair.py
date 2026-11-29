"""COOL-RUN (docs/notes/cool-run.md): a before and an after screenshot side by side, each with a close-up of the board's middle (the
fighters' names, their bars and the damage numbers) at twice the size, so a softer picture would show. Usage:
    python3 tools/cool-run/pair.py <shots dir> <out dir>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
GAP = 24

for before in sorted(src.glob('*-before.png')):
    after = before.with_name(before.name.replace('-before', '-after'))
    if not after.exists():
        continue
    a, b = Image.open(before).convert('RGB'), Image.open(after).convert('RGB')
    w, h = a.size
    # (the close-up: a quarter of the width round the middle of the screen, a little above it, doubled with no smoothing)
    cw, ch = w // 2, h // 5
    box = (w // 4, int(h * 0.36), w // 4 + cw, int(h * 0.36) + ch)
    zoom = lambda im: im.crop(box).resize((cw * 2, ch * 2), Image.NEAREST)
    label = 60
    sheet = Image.new('RGB', (w * 2 + GAP, label + h + GAP + ch * 2), (16, 16, 16))
    d = ImageDraw.Draw(sheet)
    for i, (im, name) in enumerate(((a, 'before: canvas at 3x, uncapped'), (b, 'after: canvas at 2x, 60 a second'))):
        x = i * (w + GAP)
        d.text((x + 16, 18), name, fill=(240, 220, 170), font_size=36)
        sheet.paste(im, (x, label))
        z = zoom(im)
        sheet.paste(z, (x + (w - z.width) // 2, label + h + GAP))
        d.rectangle((x + box[0], label + box[1], x + box[2], label + box[3]), outline=(240, 200, 90), width=3)
    sheet.save(out / before.name.replace('-before', ''), optimize=True)
    print(out / before.name.replace('-before', ''))
