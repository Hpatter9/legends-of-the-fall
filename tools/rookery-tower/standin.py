# ROOKERY-TOWER (docs/notes/rookery-tower.md): the stand-in room, composed from paintings the game already has, until the owner's three
# layers land (docs/notes/rookery-tower-art-prompts.md). It writes the same three files the paintings are packed to (pack.py), to the
# same plan (src/rookeryTowerRules.ts: the window, the perches, the desk), so the paintings replace them with no code change:
#   sky.webp   the night sky and the lands beyond (the overlook's valley, turned to night; a moon and stars drawn here)
#   wall.webp  the loft's wall of the overlook's own stone, the arched window cut out, the perches and the beam
#   fore.webp  the letter desk (the war table's wood, its inkwell and quill), its candles (the war table's), a cage
#   python3 tools/rookery-tower/standin.py [--out src/art/rookery-tower]
# It never writes over a layer whose painting has landed (art-source/rookery-tower/<name>.png): that one is pack.py's.
import math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
OUT = os.path.join(ROOT, arg('--out', 'src/art/rookery-tower'))
ART = os.path.join(ROOT, 'src/art')
W, H = 768, 1152
rnd = random.Random(1187)

# The plan, as src/rookeryTowerRules.ts has it (shares of the room).
WIN = (0.27, 0.14, 0.73, 0.47)
SKY = (0.19, 0.09, 0.81, 0.52)
PERCHES = [(0.185, 0.27), (0.185, 0.38), (0.185, 0.49), (0.815, 0.27), (0.815, 0.38), (0.815, 0.49), (0.29, 0.56), (0.43, 0.56), (0.57, 0.56), (0.71, 0.56)]
px = lambda x: int(round(x * W))
py = lambda y: int(round(y * H))


def night(im, tint=(0.34, 0.42, 0.78), keep=0.75):
    """A painting turned to night: its colours cooled and darkened, its own lights (fires, lit windows) kept."""
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    lum = a @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    warm = np.clip((a[..., 0] - a[..., 2]) * 2.2, 0, 1) * np.clip((lum - 0.5) * 3.2, 0, 1)
    out = a * np.array(tint, dtype=np.float32)
    out = out + (a * warm[..., None]) * keep
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def glow(size, at, r, colour, power):
    """A soft round light, to be added over a picture."""
    g = Image.new('RGB', size, (0, 0, 0))
    d = ImageDraw.Draw(g)
    d.ellipse([at[0] - r, at[1] - r, at[0] + r, at[1] + r], fill=tuple(int(c * power) for c in colour))
    return g.filter(ImageFilter.GaussianBlur(r * 0.45))


def sky():
    x0, y0, x1, y1 = SKY
    w, h = px(x1 - x0), py(y1 - y0)
    # (a deep night falling to a paler band at the horizon)
    top, low = np.array([10, 12, 34.0]), np.array([58, 62, 118.0])
    k = np.linspace(0, 1, h)[:, None, None] ** 1.5
    im = Image.fromarray((top + (low - top) * k + np.zeros((h, w, 3))).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for _ in range(170):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h * 0.62) ** 1.0
        b = rnd.choice([120, 150, 190, 235])
        r = rnd.choice([0.6, 0.6, 0.9, 1.3])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(b, b, min(255, b + 20)))
    moon = (w * 0.27, h * 0.2)
    im = ImageChops.add(im, glow((w, h), moon, 110, (90, 100, 160), 1.0))
    d = ImageDraw.Draw(im)
    d.ellipse([moon[0] - 25, moon[1] - 25, moon[0] + 25, moon[1] + 25], fill=(236, 232, 212))
    d.ellipse([moon[0] - 4, moon[1] - 12, moon[0] + 8, moon[1] - 2], fill=(214, 210, 192))
    d.ellipse([moon[0] - 14, moon[1] + 2, moon[0] - 6, moon[1] + 9], fill=(218, 214, 196))
    # (the lands beyond: the overlook's mountains and valley, cooled to night, their camp fires kept)
    over = Image.open(os.path.join(ART, 'camp/overlook.png')).convert('RGB')
    lands = night(over.crop((90, 168, 1024, 640)).resize((w, int(w * 472 / 934)), Image.LANCZOS))
    lh = lands.size[1]
    top_y = h - lh
    mask = Image.new('L', (w, lh), 255)
    md = ImageDraw.Draw(mask)
    for i in range(46):
        md.line([0, i, w, i], fill=int(255 * (i / 46) ** 1.6))
    im.paste(lands, (0, top_y), mask)
    return im.filter(ImageFilter.GaussianBlur(0.4))


def stone():
    """The wall: the overlook's own stone ledge and cliff, laid in courses and cooled to a night indoors."""
    over = Image.open(os.path.join(ART, 'camp/overlook.png')).convert('RGB')
    face = over.crop((620, 1080, 940, 1400))
    im = Image.new('RGB', (W, H))
    y, row = 0, 0
    while y < H:
        bh = rnd.choice([66, 74, 82])
        x = -rnd.randint(0, 90)
        while x < W:
            bw = rnd.randint(104, 178)
            sx, sy = rnd.randint(0, 320 - 150), rnd.randint(0, 320 - 90)
            b = face.crop((sx, sy, sx + 150, sy + 90)).resize((bw, bh), Image.BILINEAR)
            if rnd.random() < 0.5:
                b = b.transpose(Image.FLIP_LEFT_RIGHT)
            shade = rnd.uniform(0.8, 1.1)
            b = b.point(lambda v, s=shade: int(min(255, v * s)))
            im.paste(b, (x, y))
            d = ImageDraw.Draw(im)
            d.rectangle([x, y, x + bw, y + bh], outline=(16, 14, 16), width=2)
            d.line([x + 2, y + 2, x + bw - 2, y + 2], fill=(132, 124, 112), width=1)
            x += bw
        y += bh
        row += 1
    im = night(im.filter(ImageFilter.GaussianBlur(0.7)), tint=(0.46, 0.46, 0.62), keep=0)
    return im


def timber(w, h, dark=1.0):
    """A length of dark timber with its grain."""
    a = np.zeros((h, w, 3), dtype=np.float32)
    base = np.array([74, 46, 26.0]) * dark
    for yy in range(h):
        k = 1.12 - 0.5 * abs(yy / max(1, h - 1) - 0.35)
        a[yy, :, :] = base * k
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for _ in range(max(2, h // 4)):
        yy = rnd.randint(1, h - 2)
        x = rnd.randint(0, w)
        d.line([x, yy, x + rnd.randint(30, 160), yy + rnd.choice([-1, 0, 0, 1])], fill=tuple(int(c * dark) for c in (48, 28, 16)), width=1)
    d.line([0, 0, w, 0], fill=tuple(int(c * dark) for c in (128, 88, 50)), width=1)
    d.line([0, h - 1, w, h - 1], fill=(14, 8, 6), width=2)
    return im


def arch_mask(grow=0):
    """The window's opening: a tall pointed arch (white inside)."""
    x0, y0, x1, y1 = px(WIN[0]) - grow, py(WIN[1]) - grow, px(WIN[2]) + grow, py(WIN[3]) + (grow if grow < 0 else 0)
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    w = x1 - x0
    spring = y0 + int(w * 0.62)
    d.rectangle([x0, spring, x1, y1], fill=255)
    # (two arcs struck from the far jambs meet in a point)
    a = Image.new('L', (W, H), 0)
    b = Image.new('L', (W, H), 0)
    r = int(w * 0.86)
    ImageDraw.Draw(a).ellipse([x0, spring - r, x0 + 2 * r, spring + r], fill=255)
    ImageDraw.Draw(b).ellipse([x1 - 2 * r, spring - r, x1, spring + r], fill=255)
    top = ImageChops.multiply(a, b)
    box = Image.new('L', (W, H), 0)
    ImageDraw.Draw(box).rectangle([x0, 0, x1, spring], fill=255)
    return ImageChops.lighter(m, ImageChops.multiply(top, box))


def wall():
    im = stone()
    # (the window's dressed frame: a paler band of stone round the opening, a dark reveal inside it)
    hole = arch_mask()
    frame = ImageChops.subtract(arch_mask(22), hole)
    pale = im.point(lambda v: int(min(255, v * 1.7 + 26)))
    im.paste(pale, (0, 0), frame.filter(ImageFilter.GaussianBlur(0.8)))
    edge = ImageChops.subtract(arch_mask(5), hole)
    im.paste((10, 9, 14), (0, 0), edge)
    d = ImageDraw.Draw(im)
    # (the sill)
    sx0, sx1, sy = px(WIN[0]) - 34, px(WIN[2]) + 34, py(WIN[3])
    d.rectangle([sx0, sy, sx1, sy + 20], fill=(70, 70, 92))
    d.line([sx0, sy, sx1, sy], fill=(128, 130, 160), width=2)
    d.rectangle([sx0 + 8, sy + 20, sx1 - 8, sy + 27], fill=(18, 17, 26))
    # (rafters across the top, and their braces)
    im.paste(timber(W, 40, 0.8), (0, py(0.075)))
    im.paste(timber(W, 22, 0.6), (0, py(0.02)))
    for x in (px(0.2), px(0.8)):
        post = timber(py(0.075), 24, 0.7).rotate(90, expand=True)
        im.paste(post, (x - 12, 0))
    # (nesting holes in the stone, straw at their lips)
    for hx, hy in [(0.07, 0.625), (0.93, 0.625)]:
        x, y = px(hx), py(hy)
        d.pieslice([x - 26, y - 30, x + 26, y + 30], 180, 360, fill=(8, 7, 11))
        d.rectangle([x - 26, y, x + 26, y + 16], fill=(8, 7, 11))
        for _ in range(16):
            sxx = x + rnd.randint(-24, 24)
            d.line([sxx, y + 16, sxx + rnd.randint(-7, 7), y + 16 - rnd.randint(4, 11)], fill=(150, 120, 60), width=1)
    # (the beam under the window on its two iron brackets, and a peg a perch up each side)
    by = py(0.56)
    im.paste(timber(px(0.62), 19), (px(0.19), by))
    for x in (px(0.22), px(0.78)):
        d.polygon([(x - 4, by + 15), (x + 4, by + 15), (x + 4, by + 46), (x - 4, by + 40)], fill=(22, 20, 26))
    for (x, y) in PERCHES[:6]:
        left = x < 0.5
        x0 = px(x) - 62
        im.paste(timber(124, 15), (x0, py(y)))
        # (its iron bracket at the wall's side of it, and its sawn end towards the window)
        bx = x0 + 6 if left else x0 + 118
        d.polygon([(bx - 5, py(y) + 15), (bx + 5, py(y) + 15), (bx + 5, py(y) + 44), (bx - 5, py(y) + 36)], fill=(22, 20, 26))
        ex = x0 + 124 if left else x0
        d.ellipse([ex - 7, py(y) - 2, ex + 7, py(y) + 17], fill=(104, 68, 38))
    # (the light in the room: warm from the sconces and the desk below, the moon's cold spill round the window)
    lit = Image.new('RGB', (W, H), (0, 0, 0))
    for at, r, col, p in [((px(0.5), py(0.86)), 420, (255, 150, 70), 0.42), ((px(0.1), py(0.75)), 200, (255, 150, 70), 0.3), ((px(0.9), py(0.75)), 200, (255, 150, 70), 0.3),
                          ((px(0.5), py(0.3)), 330, (70, 84, 150), 0.34)]:
        lit = ImageChops.add(lit, glow((W, H), at, r, col, p))
    base = np.asarray(im).astype(np.float32)
    add = np.asarray(lit).astype(np.float32) / 255
    im = Image.fromarray(np.clip(base * (1.0 + add * 2.6), 0, 255).astype(np.uint8))
    # (darker to the corners and the foot)
    vig = np.ones((H, W), dtype=np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    vig *= 1 - 0.45 * np.clip(np.hypot((xx - W / 2) / (W * 0.62), (yy - H * 0.45) / (H * 0.7)) - 0.55, 0, 1)
    im = Image.fromarray((np.asarray(im) * vig[..., None]).astype(np.uint8))
    out = im.convert('RGBA')
    out.putalpha(ImageChops.invert(hole.filter(ImageFilter.GaussianBlur(0.6))))
    return out


def desk():
    """The letter desk: the war table's wood with its inkwell, quill and scroll, laid away from us."""
    table = Image.open(os.path.join(ART, 'war-table/table.webp')).convert('RGBA')
    top = table.crop((40, 40, 1460, 900)).resize((W + 160, 500), Image.LANCZOS)
    tw, th = top.size
    dh = py(0.32)
    # (a perspective: the far edge narrower than the near one)
    inset = 96
    far_w, near_w = W - 2 * inset + 160, W + 160
    out = Image.new('RGBA', (W, dh), (0, 0, 0, 0))
    for y in range(dh):
        k = y / (dh - 1)
        rw = int(far_w + (near_w - far_w) * k)
        sy = int((k ** 0.8) * (th - 1))
        row = top.crop((0, sy, tw, sy + 1)).resize((rw, 1), Image.BILINEAR)
        out.paste(row, ((W - rw) // 2, y))
    return out


def cage(w, h):
    """A raven's cage of dark iron, standing on the desk's end."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    iron, hi = (20, 18, 24, 255), (172, 132, 62, 255)
    dome = int(h * 0.42)
    d.ellipse([w * 0.44, 0, w * 0.56, h * 0.07], outline=hi, width=3)
    d.arc([4, h * 0.06, w - 4, h * 0.06 + dome * 2], 180, 360, fill=iron, width=5)
    for i in range(7):
        k = i / 6
        x = 6 + k * (w - 12)
        bend = (0.5 - k) * w * 0.5
        top_y = h * 0.06 + dome * (1 - math.sqrt(max(0, 1 - (2 * k - 1) ** 2)))
        d.line([x, h * 0.92, x, top_y], fill=iron, width=4)
        d.line([x + 1, h * 0.9, x + 1, top_y + 6], fill=(70, 62, 66, 255), width=1)
    for yy in (0.5, 0.74):
        d.line([4, h * yy, w - 4, h * yy], fill=iron, width=4)
    d.rectangle([0, h * 0.9, w, h], fill=iron)
    d.line([0, h * 0.9, w, h * 0.9], fill=hi, width=2)
    return im


def fore():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d0 = py(0.68)
    dk = desk()
    # (the desk dims to its near edge, as the screen's buttons lie over it)
    a = np.asarray(dk).astype(np.float32)
    k = np.linspace(1.0, 0.42, dk.size[1])[:, None]
    a[..., :3] *= k[..., None]
    dk = Image.fromarray(a.astype(np.uint8))
    im.alpha_composite(dk, (0, d0))
    d = ImageDraw.Draw(im)
    d.line([96 - 80, d0, W - 96 + 80, d0], fill=(150, 104, 56, 255), width=2)
    # (the candles, the war table's own, either end of the desk; their flames are the page's, so they can gutter)
    candle = Image.open(os.path.join(ART, 'war-table/candle.webp')).convert('RGBA')
    for cx, cy, s in [(0.14, 0.775, 132), (0.86, 0.79, 112)]:
        c = candle.resize((s, int(s * 380 / 318)), Image.LANCZOS)
        if cx > 0.5:
            c = c.transpose(Image.FLIP_LEFT_RIGHT)
        im.alpha_composite(c, (px(cx) - s // 2, py(cy) - c.size[1] + 14))
    # (letters waiting, sealed, at the desk's left; the quest board's own letter)
    letter = Image.open(os.path.join(ART, 'quest-board/paper-letter-sealed.webp')).convert('RGBA')
    for lx, ly, s, rot in [(0.27, 0.9, 150, 14), (0.3, 0.915, 150, -6)]:
        l = letter.resize((s, int(s * 0.55)), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(l, (px(lx) - l.size[0] // 2, py(ly) - l.size[1] // 2))
    # (a cage hung nearest to us from the rafters, on its chain)
    c = cage(140, 200)
    cx = px(0.875)
    for yy in range(0, py(0.035), 9):
        d.ellipse([cx - 3, yy, cx + 3, yy + 10], outline=(26, 24, 30, 255), width=2)
    im.alpha_composite(c, (cx - 70, py(0.03)))
    # (a warm wash over the desk from its candles)
    warm = ImageChops.add(glow((W, H), (px(0.14), py(0.72)), 190, (255, 170, 80), 0.5), glow((W, H), (px(0.865), py(0.74)), 170, (255, 170, 80), 0.45))
    rgb = ImageChops.add(im.convert('RGB'), ImageChops.multiply(warm, im.convert('RGB')))
    out = rgb.convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


os.makedirs(OUT, exist_ok=True)
for name, make in [('sky', sky), ('wall', wall), ('fore', fore)]:
    if os.path.exists(os.path.join(ROOT, 'art-source/rookery-tower', f'{name}.png')):
        print(f'{name}: the painting is in, left alone')
        continue
    im = make()
    im.save(os.path.join(OUT, f'{name}.webp'), quality=86, method=6)
    print(f'{name}.webp {im.size[0]}x{im.size[1]}')
