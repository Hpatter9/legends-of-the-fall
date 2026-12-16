# KEEP-MAP 5: every castle building's levels side by side, at one scale (so a level's growth shows as well as its new pieces), from the
# packed pictures in src/art/keep-map/ (or another copy of them, to compare with an older castle).
#   python3 tools/keep-map/montage.py <art dir> <out.jpg> [--dusk] [--title "words"] [--painted heroes-hall]
# A row a building, its levels left to right; the three buildings that stand alone (the Hall of Heroes, the Summoning Sanctum and the
# Eidolon Shrine) have one look each, and a building without a render of its own is left blank in its row.
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont

ART, OUT = sys.argv[1], sys.argv[2]
DUSK = '-dusk' if '--dusk' in sys.argv else ''
# (--painted a,b: pieces the map drew as flat paintings at the time, left blank in their rows though a render was packed)
PAINTED = sys.argv[sys.argv.index('--painted') + 1].split(',') if '--painted' in sys.argv else []
TITLE = sys.argv[sys.argv.index('--title') + 1] if '--title' in sys.argv else ''
ROWS = [('Treasury', 'b-treasury-'), ('Barracks', 'b-barracks-'), ('Reliquary', 'b-armoury-'), ('Stable', 'b-stable-'),
        ('Library', 'b-library-'), ('Mage Tower', 'b-mageTower-'), ('Chapel', 'b-chapel-'), ('Watchtower', 'b-watchtower-'),
        ("Mentors' Lodge", 'b-hall-'), ('Hall of Heroes', 'heroes-hall'), ('Summoning Sanctum', 'sanctum'), ('Eidolon Shrine', 'b-shrine-')]
SCALE = 0.62           # (one scale for every picture: the pictures are 2.25 px a world px)
CELL_W, LABEL = 250, 150

def pics(key):
    if key in PAINTED:
        return []
    if not key.endswith('-'):
        p = os.path.join(ART, f'{key}{DUSK}.webp')
        return [p] if os.path.exists(p) else []
    out = []
    for k in range(10):
        p = os.path.join(ART, f'{key}{k}{DUSK}.webp')
        if os.path.exists(p):
            out.append(p)
    return out

rows = [(name, [Image.open(p).convert('RGBA') for p in pics(key)]) for name, key in ROWS]
heights = [max([int(im.height * SCALE) for im in ims] + [60]) + 34 for _, ims in rows]
top = 44 if TITLE else 8
W, H = LABEL + CELL_W * 7, top + sum(heights)
M = Image.new('RGB', (W, H), (52, 62, 46))
d = ImageDraw.Draw(M)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
    small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except OSError:
    font = small = ImageFont.load_default()
if TITLE:
    d.text((12, 10), TITLE, fill=(250, 236, 200), font=font)
y = top
for (name, ims), h in zip(rows, heights):
    d.line([(0, y), (W, y)], fill=(80, 92, 70))
    d.text((10, y + h // 2 - 10), name, fill=(255, 255, 255), font=font)
    for c, im in enumerate(ims):
        t = im.resize((max(1, int(im.width * SCALE)), max(1, int(im.height * SCALE))), Image.LANCZOS)
        if t.width > CELL_W - 8:
            f = (CELL_W - 8) / t.width
            t = t.resize((CELL_W - 8, max(1, int(t.height * f))), Image.LANCZOS)
        x = LABEL + c * CELL_W + (CELL_W - t.width) // 2
        M.paste(t, (x, y + h - 6 - t.height), t)
        d.text((LABEL + c * CELL_W + 6, y + 6), f'Level {c + 1}' if len(ims) > 1 else 'Its one level', fill=(255, 226, 150), font=small)
    if not ims:
        d.text((LABEL + 6, y + 6), '(no render of its own: drawn as a flat painting)', fill=(255, 180, 150), font=small)
    y += h
M.save(OUT, quality=84)
print('wrote', OUT, M.size)
