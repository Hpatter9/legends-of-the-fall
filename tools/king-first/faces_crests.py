"""KING-FIRST art, the second sheet (the owner's PR #767, art-source/king-first/): the five quest kings' painted faces (faces/<id>-face.png,
512 x 512) sized to 256 x 256 for the quest cards, the stories' dialogue box and the Quest complete card, and the three starting groups'
crests (group-crests-2.png, 768 x 256: the Holy, the Frontier and the Knightly, left to right) cut apart at 128 x 128 for the group pick.
Saved as webp in src/art/king/ (bundled into game.js, so they play offline). Resized and cut only, never repainted.

    python3 tools/king-first/faces_crests.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'art-source/king-first')
OUT = os.path.join(ROOT, 'src/art/king')
os.makedirs(OUT, exist_ok=True)

for rid in ['frost_witch', 'gilded_necromancer', 'moon_oracle', 'rose_duchess', 'storm_corsair']:
    im = Image.open(os.path.join(SRC, 'faces', f'{rid}-face.png')).convert('RGBA').resize((256, 256), Image.LANCZOS)
    path = os.path.join(OUT, f'{rid}-face.webp')
    im.save(path, 'WEBP', quality=86, method=6)
    print(rid, os.path.getsize(path))

sheet = Image.open(os.path.join(SRC, 'group-crests-2.png')).convert('RGBA')
assert sheet.size == (768, 256), sheet.size
for i, gid in enumerate(['holy', 'frontier', 'knightly']):
    cell = sheet.crop((i * 256, 0, (i + 1) * 256, 256))
    # (trimmed to the crest's own pixels and centred again, so each stands the same size in its card)
    box = cell.getbbox()
    crest = cell.crop(box)
    side = max(crest.size)
    sq = Image.new('RGBA', (side, side))
    sq.alpha_composite(crest, ((side - crest.width) // 2, (side - crest.height) // 2))
    sq = sq.resize((128, 128), Image.LANCZOS)
    path = os.path.join(OUT, f'crest-{gid}.webp')
    sq.save(path, 'WEBP', quality=88, method=6)
    print(gid, box, os.path.getsize(path))
