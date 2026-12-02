"""KING-FIRST 8: every ruler's head, for the camp's king badge and the King page's plate: the head and crown of each ruler's first idle frame,
found from the frame's own pixels (the figure's top, and the middle of what is opaque in the first fifth of it), a square a little under a
third of the figure's height, scaled up pixel for pixel to 128 and kept to a palette of 256 colours (alpha kept), so the ten are small in
game.js. A plain stand-in until each ruler's painted face lands (docs/notes/king-first-art-prompts.md).

    python3 tools/king-first/ruler_heads.py     writes src/art/rulers/<id>-head.png
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RULERS = ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'rose_duchess', 'storm_corsair', 'gilded_necromancer', 'moon_oracle',
          'ember_sovereign', 'starlit_empress']
for rid in RULERS:
    img = Image.open(os.path.join(ROOT, 'src/art/rulers', f'{rid}.png')).convert('RGBA')
    w, h = img.width // 4, img.height // 8
    cell = img.crop((0, 0, w, h))
    a = cell.getchannel('A').point(lambda x: 255 if x > 20 else 0)
    x0, top, x1, bottom = a.getbbox()
    tall = bottom - top
    side = round(tall * 0.3)
    # (the head's middle: the widest run of opaque columns across the figure's shoulders, a fifth to a third of the way down, where a staff
    # or a fan held high is only a thin shaft beside the body; then the head's top, the first row opaque in that run's middle third)
    band = a.crop((0, top + tall // 5, w, top + tall // 3))
    filled = [any(band.getpixel((x, y)) for y in range(band.height)) for x in range(w)]
    runs, s0 = [], None
    for x, f in enumerate(filled + [False]):
        if f and s0 is None: s0 = x
        if not f and s0 is not None: runs.append((s0, x)); s0 = None
    r0, r1 = max(runs, key=lambda r: r[1] - r[0])
    cx = (r0 + r1) // 2
    mid = a.crop((cx - (r1 - r0) // 6, 0, cx + (r1 - r0) // 6 + 1, h))
    head_top = mid.getbbox()[1]
    left = max(0, min(w - side, cx - side // 2))
    up = max(0, head_top - round(side * 0.06))
    head = cell.crop((left, up, left + side, up + side)).resize((128, 128), Image.NEAREST)
    head = head.quantize(256, method=Image.Quantize.FASTOCTREE)
    head.save(os.path.join(ROOT, 'src/art/rulers', f'{rid}-head.png'), optimize=True)
    print(rid, side, os.path.getsize(os.path.join(ROOT, 'src/art/rulers', f'{rid}-head.png')))
