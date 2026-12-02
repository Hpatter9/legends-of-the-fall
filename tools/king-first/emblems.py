"""KING-FIRST art (PR #732): the 45 new king's spells' painted emblems, eight sheets in art-source/king-first/ (one a school, 256 x 256 an
emblem, in the order the school unlocks them), cut into one atlas of 64 x 64 cells for the page (`spellIcons.ts`, `KF_EMBLEMS`).

    python3 tools/king-first/emblems.py     writes src/art/fx/kings/emblems-kf.webp and emblems-kf.json
"""
import json
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHEETS = [
    ('steel', ['shieldBash', 'spearThrow', 'pikeWall', 'ironSkin', 'unbroken']),
    ('fire', ['ember', 'hearthfire', 'cinders', 'flameLeap', 'phoenix', 'inferno', 'heatHaze']),
    ('sun', ['sunspark', 'viperStrike', 'radiance', 'dawn']),
    ('ice', ['iceShard', 'frostArmour', 'hail', 'mendingFrost', 'glacier', 'absoluteZero']),
    ('storm', ['spark', 'squall', 'staticShock', 'seaSpray', 'ballLightning', 'eyeOfStorm']),
    ('thorns', ['thornDart', 'rosewater', 'briarLash', 'thornMantle', 'wilt', 'gardensDue']),
    ('stars', ['moonbeam', 'fallingStar', 'gravityWell', 'comet', 'timeSlip', 'eclipse']),
    ('death', ['graveBolt', 'boneSpear', 'deathMark', 'corpseBurst', 'armyOfDead']),
]
CELL = 64
order = [i for _, ids in SHEETS for i in ids]
atlas = Image.new('RGBA', (CELL * len(order), CELL))
n = 0
for school, ids in SHEETS:
    sheet = Image.open(os.path.join(ROOT, 'art-source/king-first', f'emblems-{school}.png')).convert('RGBA')
    assert sheet.width == 256 * len(ids), (school, sheet.size)
    for i, _ in enumerate(ids):
        atlas.paste(sheet.crop((i * 256, 0, i * 256 + 256, 256)).resize((CELL, CELL), Image.LANCZOS), (n * CELL, 0))
        n += 1
out = os.path.join(ROOT, 'src/art/fx/kings')
atlas.save(os.path.join(out, 'emblems-kf.webp'), 'WEBP', quality=90, method=6)
json.dump(order, open(os.path.join(out, 'emblems-kf.json'), 'w'))
print(len(order), 'emblems', os.path.getsize(os.path.join(out, 'emblems-kf.webp')), 'bytes')
