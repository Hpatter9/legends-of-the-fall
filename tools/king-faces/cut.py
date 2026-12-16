"""KING-FACES (docs/notes/king-faces.md, the owner: "I want to change the king choice in the beginning. It should show the king's face, not
the painted castle art"): each starting king's face for the king pick's arched frame, cut from the ruler's painting
(`src/art/cine/ruler-<id>.webp`, 1024 x 1536, the painted motion comics' full figure), at the face KING-FIRST 8 found by eye
(`tools/king-first/ruler_heads.py`, `FACES`): a window the shape of the frame's picture (0.94 wide to tall) round the face, the face a little
near its middle with the whole crown under the arch's round top, a little wider than the camp's head (260 painting pixels across, where
the head took 190, so the crown and the shoulders' top show) and kept at 300 x 320, sharp at three device pixels.

    python3 tools/king-faces/cut.py     writes src/art/rulers/<id>-bust.webp
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# (the faces' middles, as `ruler_heads.py` has them)
FACES = {'iron_stag': (537, 160), 'ash_empress': (542, 187), 'sun_viper': (537, 200)}
W, H = 260, 277
OUT = (300, 320)
for rid, (x, y) in FACES.items():
    img = Image.open(os.path.join(ROOT, 'src/art/cine', f'ruler-{rid}.webp')).convert('RGBA')
    top = max(0, y - int(H * 0.55))
    left = x - W // 2
    bust = img.crop((left, top, left + W, top + H)).resize(OUT, Image.LANCZOS)
    back = Image.new('RGBA', bust.size, (18, 13, 8, 255))
    back.alpha_composite(bust)
    out = os.path.join(ROOT, 'src/art/rulers', f'{rid}-bust.webp')
    back.convert('RGB').save(out, 'WEBP', quality=86, method=6)
    print(rid, os.path.getsize(out))
