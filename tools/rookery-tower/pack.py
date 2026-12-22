# ROOKERY-TOWER (docs/notes/rookery-tower-art-prompts.md): the owner's paintings of the raven tower's room (art-source/rookery-tower/)
# packed into the files the game loads (src/art/rookery-tower/): the sky and, apart, its heavens that drift; the wall with its window cut
# out; the desk; the hung cage. Resized and converted to WebP, never repainted. (The raven lifting off is cut with the other ravens, by
# tools/ravens/cut.py, so every bird is one size.) It then checks the layers against the room's plan (src/rookeryTowerRules.ts), as
# test/rookery-tower.test.ts does: the window open, the wall solid round it, the desk under the letter.
#   python3 tools/rookery-tower/pack.py [--src art-source/rookery-tower]
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
SRC = os.path.join(ROOT, arg('--src', 'art-source/rookery-tower'))
ROOM = os.path.join(ROOT, 'src/art/rookery-tower')
# (the desk's painting starts here, and the cage's box, px of the 1024 x 1536 canvas; the heavens' foot, a share of the sky's height)
FORE_Y, CAGE, HEAVENS = 1036, (788, 0, 1012, 312), 0.6

wrong = []
def load(name, canvas):
    p = os.path.join(SRC, name)
    if not os.path.exists(p):
        print(f'{name}: not painted yet, skipped')
        return None
    im = Image.open(p).convert('RGBA')
    if abs(im.size[0] / im.size[1] - canvas[0] / canvas[1]) > 0.02:
        wrong.append(f'{name}: {im.size[0]}x{im.size[1]} is not the shape asked for ({canvas[0]}x{canvas[1]})')
        return None
    return im if im.size == canvas else im.resize(canvas, Image.LANCZOS)

def save(im, to):
    im.save(os.path.join(ROOM, to), quality=88, method=6)
    print(f'{to} {im.size[0]}x{im.size[1]}, {os.path.getsize(os.path.join(ROOM, to)) // 1024} KB')

# (the letters waiting on the desk, px of the desk's own picture)
NOTES = (100, 292, 362, 412)

def letters_apart(desk):
    """The desk without its letters, and the letters alone: the page lays them where its own buttons leave them whole. The letters are
    what is bright paper or red wax in their box; the bare wood under them is the desk's own from just beside them."""
    x0, y0, x1, y1 = NOTES
    box = desk.crop(NOTES)
    px = box.convert('RGB').load()
    m = Image.new('L', box.size)
    for y in range(box.height):
        for x in range(box.width):
            r, g, b = px[x, y]
            m.putpixel((x, y), 255 if r > 120 and g > 78 else 0)
    # (whole: its holes, the seal and the shaded folds, filled; its edge a little soft)
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MedianFilter(5))
    flood = m.copy()
    ImageDraw.floodfill(flood, (0, 0), 128)
    m = flood.point(lambda v: 0 if v == 128 else 255)
    notes = box.copy()
    notes.putalpha(m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))
    # (their own soft shadow on the wood)
    shade = Image.new('RGBA', box.size, (10, 4, 2, 0))
    shade.putalpha(ImageChops.offset(m, 2, 5).filter(ImageFilter.GaussianBlur(4)).point(lambda v: v * 3 // 5))
    shade.alpha_composite(notes)
    notes = shade
    w = x1 - x0
    wood = desk.crop((x1 + 8, y0, x1 + 8 + w, y1)).transpose(Image.FLIP_LEFT_RIGHT)
    cover = m.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(7))
    bare = desk.copy()
    bare.paste(wood, (x0, y0), cover)
    return bare, notes

os.makedirs(ROOM, exist_ok=True)
sky = load('sky.png', (1024, 1024))
if sky:
    sky = sky.resize((768, 768), Image.LANCZOS)
    save(sky.convert('RGB'), 'sky.webp')
    # (the heavens alone, the moon, stars and clouds down to just over the far hills, thinning out there: it drifts over the still sky,
    #  so the sky moves behind the arch and the lands do not)
    fade = Image.new('L', (1, 768))
    for y in range(768):
        fade.putpixel((0, y), max(0, min(255, round(255 * (0.60 - y / 768) / 0.10))))
    heavens = sky.copy()
    heavens.putalpha(fade.resize((768, 768)))
    save(heavens.crop((0, 0, 768, round(768 * HEAVENS))), 'heavens.webp')
wall = load('wall.png', (1024, 1536))
if wall:
    save(wall, 'wall.webp')
    # (the results screen's backdrop: the wall under its dark wash, small: a blur of stone behind the reports, not a second full painting
    #  for the phone to scale as a draw begins)
    dim = Image.new('RGBA', wall.size, (12, 11, 18, 255))
    dim.alpha_composite(wall)
    save(dim.convert('RGB').resize((320, 480), Image.LANCZOS), 'backdrop.webp')
fore = load('fore.png', (1024, 1536))
if fore:
    # (the desk and the hung cage apart: the page hangs the cage where its own buttons leave it room)
    desk, notes = letters_apart(fore.crop((0, FORE_Y, 1024, 1536)))
    save(desk, 'fore.webp')
    save(notes, 'notes.webp')
    save(fore.crop(CAGE), 'cage.webp')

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
    if alpha('fore.webp', 0.5, (0.79 * 1536 - FORE_Y) / (1536 - FORE_Y)) < 240:
        wrong.append('fore: no desk under the letter (x 50%, y 79%)')
if wrong:
    print('\n'.join(wrong))
    sys.exit(1)
print('the room\'s layers match the plan')
