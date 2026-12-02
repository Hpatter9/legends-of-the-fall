"""KING-FIRST 7: stand-in faces for the five kings who tell their own quests: the head and shoulders of each ruler's first idle frame,
cut from its sheet as `rulerPortraitTexture` cuts it (the top of the figure found from its own pixels), scaled up pixel for pixel to 256.
The painted portraits asked for in docs/notes/king-first-art-prompts.md replace them.

    python3 tools/king-first/ruler_faces.py     writes src/art/rulers/<id>-face.png
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for rid in ['gilded_necromancer', 'frost_witch', 'rose_duchess', 'storm_corsair', 'moon_oracle']:
    img = Image.open(os.path.join(ROOT, 'src/art/rulers', f'{rid}.png')).convert('RGBA')
    w, h = img.width // 4, img.height // 8
    cell = img.crop((0, 0, w, h))
    px = cell.load()
    top, left, right = -1, w, 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 20:
                if top < 0:
                    top = y
                left, right = min(left, x), max(right, x)
    top = max(top, 0)
    side = min(w, max(right - left + 1, 1), h - top)
    cx = (left + right) // 2
    x0 = max(0, min(w - side, cx - side // 2))
    face = cell.crop((x0, top, x0 + side, top + min(round(side * 0.95), h - top)))
    face = face.resize((256, round(256 * face.height / face.width)), Image.NEAREST)
    face.save(os.path.join(ROOT, 'src/art/rulers', f'{rid}-face.png'), optimize=True)
    print(rid, face.size)
