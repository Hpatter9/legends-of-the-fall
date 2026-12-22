"""DUCHESS-EIDOLON: the stand-in for the great beast's figure and card, until the owner's paintings land (docs/notes/duchess-eidolon-art-prompts.md,
figure.png and card.png). Made from the Crown Terrace's painted goat: cooled, greyed and drawn large, with branching horns, small lights and mist.
  python3 tools/duchess-eidolon/stand_in.py   writes src/art/eidolons/duchess-figure.webp and duchess-card.webp
"""
import math
import random
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

S = 900
rnd = random.Random(7)
goat = Image.open('src/art/crown-terrace/duchess-4.webp').convert('RGBA')
goat = goat.crop(goat.getbbox())
k = 560 / goat.height
goat = goat.resize((round(goat.width * k), 560), Image.LANCZOS)
a = goat.getchannel('A')
rgb = ImageEnhance.Contrast(ImageEnhance.Color(goat.convert('RGB')).enhance(0.35)).enhance(1.25)
rgb = Image.blend(rgb, Image.new('RGB', goat.size, (38, 52, 48)), 0.72)
goat = Image.merge('RGBA', (*rgb.split(), a))
fig = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gx, gy = (S - goat.width) // 2 - 40, S - 560 - 20
# (the brow: where the painted goat's horns rise, a share of its box)
bx, by = gx + goat.width * 0.72, gy + goat.height * 0.17
horns = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(horns)
tips = []


def root(x, y, ang, length, w, depth):
    """A horn grown like a root: a tapering, bending limb that forks."""
    n = 26
    for i in range(n):
        f = i / n
        r = max(1.5, w * (1 - f * 0.7))
        d.ellipse((x - r - 3, y - r - 3, x + r + 3, y + r + 3), fill=(30, 26, 24, 255))
        ang += rnd.uniform(-0.06, 0.08) * (1 if depth % 2 else -1)
        x += math.cos(ang) * length / n
        y += math.sin(ang) * length / n
        segs.append((x, y, r, f))
        if depth < 3 and i in (9, 17):
            root(x, y, ang + rnd.choice((-1, 1)) * rnd.uniform(0.5, 0.9), length * 0.55, r * 0.6, depth + 1)
    tips.append((x, y))


segs = []
root(bx, by, math.radians(-150), 330, 15, 0)
root(bx + 26, by + 4, math.radians(-72), 330, 14, 1)
for x, y, r, f in segs:
    d.ellipse((x - r, y - r, x + r, y + r), fill=(74, 70, 62, 255))
for x, y, r, f in segs:
    d.ellipse((x - r * 0.7, y - r * 0.8, x + r * 0.1, y), fill=(104, 102, 90, 255))
fig.alpha_composite(horns)
fig.alpha_composite(goat, (gx, gy))
# (small lights hung on the horns and in the coat)
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
g = ImageDraw.Draw(glow)
spots = tips + [(gx + goat.width * rnd.uniform(0.2, 0.6), gy + 560 * rnd.uniform(0.35, 0.6)) for _ in range(9)]
for x, y in spots:
    g.ellipse((x - 15, y - 15, x + 15, y + 15), fill=(190, 245, 215, 150))
glow = glow.filter(ImageFilter.GaussianBlur(8))
g = ImageDraw.Draw(glow)
for x, y in spots:
    g.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(240, 255, 246, 255))
fig.alpha_composite(glow)
# (mist round the legs, the feet fading into it)
fade = Image.new('L', (S, S), 255)
f = ImageDraw.Draw(fade)
for y in range(S - 190, S):
    f.line((0, y, S, y), fill=round(255 * (1 - (y - (S - 190)) / 190) ** 0.8))
fig.putalpha(Image.composite(fig.getchannel('A'), Image.new('L', (S, S), 0), fade))
mist = Image.new('RGBA', (S, S), (0, 0, 0, 0))
m = ImageDraw.Draw(mist)
for _ in range(38):
    x, y, r = rnd.uniform(120, S - 120), rnd.uniform(S - 190, S - 60), rnd.uniform(30, 85)
    m.ellipse((x - r * 1.5, y - r * 0.55, x + r * 1.5, y + r * 0.55), fill=(214, 228, 220, 60))
fig.alpha_composite(mist.filter(ImageFilter.GaussianBlur(20)))
fig.save('src/art/eidolons/duchess-figure.webp', quality=80, method=6, alpha_quality=85)
# (the card: head and shoulders on a near-black ground)
c = 430
cx, cy = int(bx - 20), int(by + 10)
card = Image.new('RGBA', (S, S), (16, 21, 20, 255))
halo = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(halo).ellipse((cx - 170, cy - 170, cx + 170, cy + 170), fill=(84, 110, 99, 150))
card.alpha_composite(halo.filter(ImageFilter.GaussianBlur(70)))
card.alpha_composite(fig)
x0, y0 = min(S - c, max(0, cx - c // 2)), max(0, cy - c // 2)
card.crop((x0, y0, x0 + c, y0 + c)).resize((256, 256), Image.LANCZOS).convert('RGB').save('src/art/eidolons/duchess-card.webp', quality=84, method=6)

# ---- the seventh place on the Eidolons page, bare and filled (place-bare.png, place-filled.png until painted)
W, H = 768, 384
r2 = random.Random(11)


def place(filled):
    im = Image.new('RGB', (W, H), (15, 15, 14))
    d = ImageDraw.Draw(im)
    # (the wall in rough courses, darker to the edges)
    for row in range(7):
        x = -r2.randint(0, 60)
        while x < W:
            w = r2.randint(70, 120)
            v = r2.randint(30, 42)
            d.rectangle((x, row * 40, x + w - 3, row * 40 + 37), fill=(v, v, v - 3))
            x += w
    d.rectangle((0, 280, W, H), fill=(40, 39, 36))
    # (the arch: a ring of stones round a dark recess)
    cx, cy, rx, ry = W // 2, 285, 200, 215
    for i in range(17):
        a = math.pi * (1 + i / 16)
        x, y = cx + math.cos(a) * (rx + 18), cy + math.sin(a) * (ry + 16)
        v = r2.randint(62, 78)
        d.ellipse((x - 27, y - 24, x + 27, y + 24), fill=(v, v, v - 5), outline=(18, 18, 17), width=3)
    d.pieslice((cx - rx, cy - ry, cx + rx, cy + ry), 180, 360, fill=(9, 10, 10))
    for _ in range(90):
        x, y = r2.gauss(585, 45), r2.gauss(300, 9)
        d.line((x, y, x + r2.randint(-22, 22), y + r2.randint(-7, 7)), fill=(96, 84, 52), width=2)
    for i in range(9):
        a = i / 9 * math.pi * 2
        x, y = 130 + math.cos(a) * 48, 318 + math.sin(a) * 18
        d.ellipse((x - 14, y - 10, x + 14, y + 10), fill=(66, 64, 60), outline=(20, 20, 19), width=2)
    im = im.convert('RGBA')
    if filled:
        light = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(light).ellipse((-110, 120, 470, 420), fill=(255, 150, 60, 120))
        im.alpha_composite(light.filter(ImageFilter.GaussianBlur(70)))
        fire = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        fd = ImageDraw.Draw(fire)
        for dx, h, col in ((-14, 44, (226, 92, 30, 255)), (12, 56, (240, 128, 40, 255)), (0, 34, (255, 222, 130, 255))):
            fd.polygon([(130 + dx - 15, 316), (130 + dx, 316 - h), (130 + dx + 15, 316)], fill=col)
        im.alpha_composite(fire.filter(ImageFilter.GaussianBlur(3)))
        g = Image.open('src/art/crown-terrace/duchess-7.webp').convert('RGBA')
        g = g.crop(g.getbbox())
        g = g.resize((round(g.width * 205 / g.height), 205), Image.LANCZOS).transpose(Image.FLIP_LEFT_RIGHT)
        c = Image.blend(ImageEnhance.Color(g.convert('RGB')).enhance(0.5), Image.new('RGB', g.size, (60, 58, 50)), 0.45)
        g = Image.merge('RGBA', (*c.split(), g.getchannel('A')))
        im.alpha_composite(g, (cx - g.width // 2, 330 - g.height))
        for _ in range(12):
            x, y = cx + r2.randint(-70, 70), 330 - r2.randint(40, 120)
            ImageDraw.Draw(im).ellipse((x - 2, y - 2, x + 2, y + 2), fill=(222, 255, 236, 255))
    else:
        pd = ImageDraw.Draw(im)
        for i in range(7):
            x, y = cx - 60 + i * 9 + (18 if i % 2 else 0), H - 12 - i * 12
            for s in (-1, 1):
                pd.ellipse((x + s * 5 - 4, y - 7, x + s * 5 + 4, y + 6), fill=(12, 12, 11, 255))
    edge = Image.new('L', (W, H), 0)
    ImageDraw.Draw(edge).ellipse((-60, -90, W + 60, H + 90), fill=255)
    return Image.composite(im.convert('RGB'), Image.new('RGB', (W, H), (8, 8, 7)), edge.filter(ImageFilter.GaussianBlur(60)))


for name, on in (('bare', False), ('filled', True)):
    r2 = random.Random(11)
    place(on).save(f'src/art/eidolons/duchess-place-{name}.webp', quality=82, method=6)
