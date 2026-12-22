"""DUCHESS-EIDOLON: stand-ins for her four looks until the owner's sheets land (docs/notes/duchess-eidolon-art-prompts.md, look-1.png to look-4.png). The first is
the goat of today; the others are her walking strip with a longer coat, then longer horns, then small lights, drawn on a pixel at a time.
  python3 tools/duchess-eidolon/looks.py   writes src/art/duchess/goat-look-2.png to goat-look-4.png (288 x 48: goat.png's layout)
"""
from PIL import Image

F = 48
goat = Image.open('src/art/duchess/goat.png').convert('RGBA')
INK, COAT, SHADE = (24, 18, 20, 255), (244, 230, 218, 255), (205, 188, 186, 255)
LIGHT, GLOW = (232, 255, 240, 255), (150, 214, 186, 255)


def solid(p):
    return p[3] > 100


def horn(p):
    r, g, b, a = p
    return a > 100 and r > g > b and r - b > 45 and r < 235


def coat(im, x0):
    """The belly, chest and beard in long locks: under each run of coat with nothing below, a few pixels more."""
    src = im.copy()
    for x in range(x0 + 6, x0 + F - 6):
        for y in range(28, 43):
            p, below = src.getpixel((x, y)), src.getpixel((x, y + 1))
            if solid(p) and sum(p[:3]) > 560 and sum(below[:3]) < 200 and solid(below):
                n = 2 + (x * 7) % 3
                for i in range(1, n + 1):
                    if y + i < 46:
                        im.putpixel((x, y + i), COAT if i < n else SHADE)
                if y + n + 1 < 47 and not solid(src.getpixel((x, y + n + 1))):
                    im.putpixel((x, y + n + 1), INK)
                break


def horns(im, x0, left):
    """The horns grown: each horn pixel drawn again up and back, twice, over its own outline."""
    src = im.copy()
    pts = [(x, y, src.getpixel((x, y))) for x in range(x0, x0 + F) for y in range(12, 20) if horn(src.getpixel((x, y)))]
    back = 1 if left else -1
    for step in (2, 1):
        for ink in (True, False):
            for x, y, p in pts:
                nx, ny = x + back * 3 * step, y - 2 * step
                if ink:
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        if x0 <= nx + dx < x0 + F and not solid(im.getpixel((nx + dx, ny + dy))):
                            im.putpixel((nx + dx, ny + dy), INK)
                elif x0 <= nx < x0 + F:
                    im.putpixel((nx, ny), p)
    for x, y, p in pts:
        im.putpixel((x, y), p)


def lights(im, x0, left):
    for dx, y in ((17, 34), (22, 37), (27, 33), (31, 36), (14, 29), (24, 41)):
        x = x0 + (dx if left else F - 1 - dx)
        if solid(im.getpixel((x, y))):
            im.putpixel((x, y), LIGHT)
            for ox in (-1, 1):
                if solid(im.getpixel((x + ox, y))):
                    im.putpixel((x + ox, y), GLOW)


for look in (2, 3, 4):
    im = goat.copy()
    for i in range(6):
        coat(im, i * F)
        if look > 2:
            horns(im, i * F, i < 3)
        if look > 3:
            lights(im, i * F, i < 3)
    im.save(f'src/art/duchess/goat-look-{look}.png', optimize=True)
