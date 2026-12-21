# ROOKERY-TOWER (docs/notes/rookery-tower-art-prompts.md): the owner's paintings of the raven tower's room packed into the files the game
# loads, in place of their stand-ins (standin.py). Each painting under art-source/rookery-tower/ is resized to its asked canvas if it is
# not that already, converted to WebP and written to src/art/rookery-tower/ (the room's three layers) or src/art/ravens/ (the raven
# lifting off), never repainted. A painting not there yet is skipped, so it can be run as each lands (standin.py never writes over a
# layer whose painting is in art-source/). It then checks the layers against the room's plan
# (src/rookeryTowerRules.ts), as test/rookery-tower.test.ts does: the window open, the wall solid round it, the desk under the letter.
#   python3 tools/rookery-tower/pack.py [--src art-source/rookery-tower]
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
SRC = os.path.join(ROOT, arg('--src', 'art-source/rookery-tower'))
ROOM = os.path.join(ROOT, 'src/art/rookery-tower')
RAVENS = os.path.join(ROOT, 'src/art/ravens')

# (painting, its asked canvas, where it goes, the size it is served at, whether it is opaque)
PLAN = [
    ('sky.png', (1024, 1024), ROOM, 'sky.webp', (768, 768), True),
    ('wall.png', (1024, 1536), ROOM, 'wall.webp', (1024, 1536), False),
    ('fore.png', (1024, 1536), ROOM, 'fore.webp', (1024, 1536), False),
    ('raven-lift.png', (1536, 256), RAVENS, 'raven-lift.webp', (768, 128), False),
]

wrong = []
for name, canvas, out, to, size, opaque in PLAN:
    p = os.path.join(SRC, name)
    if not os.path.exists(p):
        print(f'{name}: not painted yet, skipped')
        continue
    im = Image.open(p).convert('RGBA')
    if abs(im.size[0] / im.size[1] - canvas[0] / canvas[1]) > 0.02:
        wrong.append(f'{name}: {im.size[0]}x{im.size[1]} is not the shape asked for ({canvas[0]}x{canvas[1]})')
        continue
    im = im.resize(size, Image.LANCZOS)
    if opaque:
        im = im.convert('RGB')
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, to), quality=88, method=6)
    print(f'{name} -> {os.path.relpath(os.path.join(out, to), ROOT)} {size[0]}x{size[1]}')

# The plan (src/rookeryTowerRules.ts): the window's middle, places on the wall round it, the desk's letter.
def alpha(name, x, y):
    im = Image.open(os.path.join(ROOM, name)).convert('RGBA')
    return im.getpixel((round(x * (im.size[0] - 1)), round(y * (im.size[1] - 1))))[3]

if os.path.exists(os.path.join(ROOM, 'wall.webp')):
    if alpha('wall.webp', 0.5, 0.33) > 16:
        wrong.append('wall: the window is not transparent at its middle (x 50%, y 33%)')
    for x, y in [(0.3, 0.4), (0.7, 0.4), (0.5, 0.2)]:
        if alpha('wall.webp', x, y) > 16:
            wrong.append(f'wall: the window is not open at x {x:.0%}, y {y:.0%}')
    for x, y in [(0.05, 0.3), (0.95, 0.3), (0.5, 0.6), (0.5, 0.05)]:
        if alpha('wall.webp', x, y) < 240:
            wrong.append(f'wall: not solid at x {x:.0%}, y {y:.0%}')
if os.path.exists(os.path.join(ROOM, 'fore.webp')):
    if alpha('fore.webp', 0.5, 0.79) < 240:
        wrong.append('fore: no desk under the letter (x 50%, y 79%)')
    if alpha('fore.webp', 0.5, 0.33) > 16:
        wrong.append('fore: something is painted over the window')
if wrong:
    print('\n'.join(wrong))
    sys.exit(1)
print('the room\'s layers match the plan')
