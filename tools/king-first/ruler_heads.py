"""KING-FIRST 8 (the owner's fix: "The king face doesn't show up well in either place on the menu. It's too far to the side and
semi-unreadable"): every ruler's face for the camp's king badge and the King page's plate, cut from the ruler's painting
(`src/art/cine/ruler-<id>.webp`, the painted motion comics' full figure): a square centred on the face (each found by eye, `FACES`), the face
filling most of it with the crown's top, scaled down to 160 pixels and kept as a small webp (a few KB each in game.js).

    python3 tools/king-first/ruler_heads.py     writes src/art/rulers/<id>-head.webp
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# (each face's middle in its 1024 x 1536 painting, and the square's side round it)
SIDE = 190
FACES = {
    'iron_stag': (537, 160), 'ash_empress': (542, 187), 'sun_viper': (537, 200), 'frost_witch': (567, 159), 'rose_duchess': (511, 168),
    'storm_corsair': (560, 172), 'gilded_necromancer': (554, 146), 'moon_oracle': (576, 219), 'ember_sovereign': (548, 179),
    'starlit_empress': (612, 212),
}
for rid, (x, y) in FACES.items():
    img = Image.open(os.path.join(ROOT, 'src/art/cine', f'ruler-{rid}.webp')).convert('RGBA')
    half = SIDE // 2
    face = img.crop((x - half, y - half, x + half, y + half)).resize((160, 160), Image.LANCZOS)
    # (the painting's own dark ground behind the figure: a plain dark backdrop where it is clear, so nothing of the frame shows through)
    back = Image.new('RGBA', face.size, (18, 13, 8, 255))
    back.alpha_composite(face)
    out = os.path.join(ROOT, 'src/art/rulers', f'{rid}-head.webp')
    back.convert('RGB').save(out, 'WEBP', quality=86, method=6)
    print(rid, os.path.getsize(out))
