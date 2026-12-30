"""EIDOLON-SHADOW (docs/notes/eidolon-shadow.md): cuts the game's own paintings into the Eidolon films' puppets. Each creature becomes two
pictures: its paper (the outline, black) and its light (what burns or shines in the painting, kept in its own colours and let through the
paper as through a slit).          python3 tools/eidolon-shadow/prep.py    # writes tools/eidolon-shadow/work/
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(HERE, 'work')
os.makedirs(OUT, exist_ok=True)
src = lambda p: Image.open(os.path.join(ROOT, p))
save = lambda im, n: im.save(os.path.join(OUT, n + '.png'))


def crisp(a, blur, gain=5):
    """An alpha smoothed until it reads as cut paper."""
    return a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * gain + 128))))


def paper(a):
    out = Image.new('RGBA', a.size, (0, 0, 0, 0))
    out.putalpha(a)
    return out


def up(im, k):
    return im if k == 1 else im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def light(im, mask, kind):
    """The light in a painting: `fire` keeps what is red and bright, `ice` what is pale or strongly blue."""
    v = np.asarray(im.convert('RGB')).astype(float)
    r, g, b = v[..., 0], v[..., 1], v[..., 2]
    if kind == 'fire':
        k = np.clip((r - b - 70) / 110, 0, 1) * np.clip((r - 90) / 90, 0, 1)
        k = np.maximum(k, np.clip((r - 205) / 30, 0, 1) * np.clip((g - 130) / 50, 0, 1))
    else:
        lum = 0.3 * r + 0.59 * g + 0.11 * b
        k = np.clip((lum - 188) / 55, 0, 1) * 0.6 + np.clip((np.minimum(g, b) - r - 95) / 80, 0, 1) * 0.7
        k = np.clip(k, 0, 1)
    k *= np.asarray(mask).astype(float) / 255
    out = np.dstack([v, k * 255]).clip(0, 255).astype('uint8')
    return Image.fromarray(out, 'RGBA')


def from_ground(im, tol=26, soft=2.0):
    """A figure painted on a plain ground: the ground flooded from the frame's edges."""
    small = im.convert('RGB').filter(ImageFilter.GaussianBlur(1.6))
    f = small.copy()
    key = (255, 0, 255)
    w, h = f.size
    for x in list(range(0, w, 24)):
        for y in (0, h - 1):
            if f.getpixel((x, y)) != key and y == 0:
                ImageDraw.floodfill(f, (x, y), key, thresh=tol)
    for y in range(0, h, 24):
        for x in (0, w - 1):
            p = small.getpixel((x, y))
            if f.getpixel((x, y)) != key and max(p) - min(p) < 14 and 48 < sum(p) / 3 < 95:
                ImageDraw.floodfill(f, (x, y), key, thresh=tol)
    a = np.asarray(f)
    ground = (a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255)
    return crisp(Image.fromarray(np.where(ground, 0, 255).astype('uint8')), soft)


def creature(name, im, a, kind, k=1, blur=2.0):
    im, a = up(im, k), up(a, k)
    save(paper(crisp(a, blur)), name)
    save(light(im, crisp(a, blur, 2), kind), name + '-light')


def strip(name, path, frames, k, kind='fire', cell=256):
    """The clean frames of a motion strip (the ghosted in-betweens left out), enlarged."""
    im = src(path).convert('RGBA')
    big = Image.new('RGBA', (cell * k * len(frames), cell * k))
    lit = big.copy()
    for i, f in enumerate(frames):
        c = up(im.crop((f * cell, 0, (f + 1) * cell, cell)), k)
        a = crisp(c.getchannel('A').point(lambda v: 0 if v < 150 else v), 1.1 * k)
        big.paste(paper(a), (i * cell * k, 0))
        lit.paste(light(c, a, kind), (i * cell * k, 0))
    save(big, name)
    save(lit, name + '-light')


def walk(name, path, w, h, row, n, k):
    im = src(path).convert('RGBA')
    out = Image.new('RGBA', (w * k * n, h * k))
    for i in range(n):
        out.paste(paper(crisp(up(im.crop((i * w, row * h, (i + 1) * w, (row + 1) * h)).getchannel('A'), k), 0.8 * k)), (i * w * k, 0))
    save(out, name)


# ---- Askel ----
c = src('art-source/eidolons/dreamina-clean/askel-card.jpg').convert('RGB')
c = c.resize((1600, 1600), Image.LANCZOS)
a = from_ground(c)
ImageDraw.Draw(a).rectangle((1180, 900, 1600, 1600), fill=0)
ImageDraw.Draw(a).rectangle((1450, 300, 1600, 520), fill=0)
creature('askel-head', c, a, 'fire')
E = 'art-source/eidolon-epic/askel-'
strip('askel-run', E + 'sprint.png', [0, 2, 4, 6, 8, 10], 3)
strip('askel-howl', E + 'howl.png', [0, 1, 2, 3, 4, 5, 8, 10, 12], 4)

# ---- Nivra: her head alone (her body is drawn, a coil that can be any length); the mouth cut open, the breath left out ----
c = src('art-source/eidolons/dreamina-clean/nivra-figure.jpg').convert('RGB').crop((700, 100, 1850, 1250))
v = np.asarray(c.filter(ImageFilter.GaussianBlur(1.5))).astype(float)
a = Image.fromarray((((v.max(2) > 118) | (v.max(2) - v.min(2) > 66)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
only = Image.new('L', a.size, 0)
ImageDraw.Draw(only).polygon([(70, 160), (70, 0), (1150, 0), (1150, 862), (800, 862), (812, 1060), (640, 1060), (380, 880), (270, 640), (70, 600)], fill=255)
a = Image.composite(a, Image.new('L', a.size, 0), only)
f = a.copy()
ImageDraw.floodfill(f, (1149, 0), 128)
a = f.point(lambda p: 0 if p == 128 else 255)      # (whole: no pinholes in the paper)
a = Image.composite(a, Image.new('L', a.size, 0), only)
ImageDraw.Draw(a).polygon([(648, 690), (760, 716), (812, 742), (870, 775), (806, 800), (778, 830), (764, 862), (772, 905), (735, 895), (706, 850), (684, 800), (660, 755)], fill=0)
ImageDraw.Draw(a).polygon([(764, 850), (850, 850), (850, 1070), (770, 1070), (776, 1000), (800, 940), (780, 908)], fill=0)
creature('nivra-head', c, a, 'ice', 1, 1.6)

# ---- Gorm: his head and shoulders (the hill itself), his whole figure, his hammer; the fire in his seams, and the stone of him faintly ----
def flooded(im, tol, pts):
    f = im.convert('RGB').filter(ImageFilter.GaussianBlur(2.2))
    for p in pts:
        if f.getpixel(p) != (255, 0, 255):
            ImageDraw.floodfill(f, p, (255, 0, 255), thresh=tol)
    a = np.asarray(f).astype(int)
    return Image.fromarray(np.where((a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255), 0, 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))


def stone(im, mask):
    v = np.asarray(im.convert('RGB')).astype(float)
    r, g, b = v[..., 0], v[..., 1], v[..., 2]
    k = np.clip((r - b - 95) / 80, 0, 1) * np.clip((r - 150) / 60, 0, 1) * np.clip((r - g - 25) / 40, 0, 1)
    k = np.maximum(k, np.clip((r - 225) / 20, 0, 1) * np.clip((r - b - 70) / 60, 0, 1))
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    dim = np.clip((lum - 82) / 120, 0, 1) * 0.30
    m = np.asarray(mask).astype(float) / 255
    fire = np.dstack([v, k * m * 255]).clip(0, 255).astype('uint8')
    grey = np.dstack([v * [0.8, 0.95, 0.72], dim * (1 - k) * m * 255]).clip(0, 255).astype('uint8')
    return Image.fromarray(fire, 'RGBA'), Image.fromarray(grey, 'RGBA')


def whole(a):
    """The one largest shape in a mask, with no holes in it but the ones open to the outside."""
    m = np.asarray(a) > 127
    img = Image.fromarray((m * 255).astype('uint8')).copy()
    big, best = 0, None
    for y in range(20, m.shape[0], 40):
        for x in range(20, m.shape[1], 40):
            if img.getpixel((x, y)) == 255:
                ImageDraw.floodfill(img, (x, y), 100)
                got = np.asarray(img) == 100
                if got.sum() > big:
                    big, best = got.sum(), got
                img = Image.fromarray(np.where(got, 0, np.asarray(img)).astype('uint8')).copy()
    out = Image.fromarray((best * 255).astype('uint8'))
    pad = Image.new('L', (out.width + 2, out.height + 2), 0)
    pad.paste(out, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 60)
    return pad.crop((1, 1, out.width + 1, out.height + 1)).point(lambda v: 0 if v == 60 else 255)


def titan(name, im, a, eyes):
    a = crisp(whole(a), 1.6)
    save(paper(a), name)
    fire, grey = stone(im, a.filter(ImageFilter.MinFilter(5)))
    e = Image.new('L', im.size, 0)
    for box in eyes:
        ImageDraw.Draw(e).ellipse(box, fill=255)
    e = e.filter(ImageFilter.GaussianBlur(5))
    al = fire.getchannel('A')
    eye = fire.copy()
    eye.putalpha(Image.composite(al, Image.new('L', im.size, 0), e))
    fire.putalpha(Image.composite(Image.new('L', im.size, 0), al, e))
    save(fire, name + '-light')
    save(grey, name + 'grey-light')
    save(eye, name + 'eyes-light')


D = 'art-source/eidolons/dreamina-clean/gorm-'
c = src(D + 'card.jpg').convert('RGB').resize((1600, 1600), Image.LANCZOS)
titan('gorm-head', c, flooded(c, 24, [(4, 4), (800, 4), (1590, 4), (1590, 300), (4, 700), (1250, 200)]), [(500, 370, 625, 480), (715, 340, 850, 455)])
c = src(D + 'figure.jpg').convert('RGB').resize((1600, 1600), Image.LANCZOS)
a = flooded(c, 20, [(4, 4), (1590, 4), (4, 1590), (1590, 1590), (800, 1300), (800, 30)])
for shape in ([(78, 95), (130, 45), (310, 55), (340, 120), (305, 215), (145, 225), (105, 205)], [(178, 768), (215, 735), (300, 725), (385, 740), (386, 785), (180, 797)]):  # (his hammer's end and his heel, too dark in the painting to find)
    ImageDraw.Draw(a).polygon([(x * 16 / 9, y * 16 / 9) for x, y in shape], fill=255)
titan('gorm-figure', c, a, [(775, 250, 835, 300), (840, 250, 905, 300)])
strip('gorm-build', 'art-source/eidolon-epic/gorm-build.png', [0, 2, 4, 6, 8, 10, 12, 14, 18, 20, 22], 4)
h = Image.open(os.path.join(OUT, 'gorm-build.png'))      # (the heap at rest: no stones hanging over it)
keep = whole(h.crop((0, 0, 1024, 1024)).getchannel('A'))
for n in ('gorm-build', 'gorm-build-light'):
    h = Image.open(os.path.join(OUT, n + '.png'))
    cell = h.crop((0, 0, 1024, 1024))
    cell.putalpha(Image.composite(cell.getchannel('A'), Image.new('L', cell.size, 0), keep))
    h.paste(cell, (0, 0))
    save(h, n)
save(paper(crisp(up(src('src/art/crown-terrace/hero-knight.webp').convert('RGBA').getchannel('A'), 2), 1.8)), 'knight')

# ---- Askel's breath (docs/notes/askel-shadow-call.md): the leaping painting, for its open jaws; and his breath drawn, from the motion strip ----
c = src('art-source/eidolons/dreamina-clean/askel-figure.jpg').convert('RGB').resize((1600, 1600), Image.LANCZOS)
a = whole(flooded(c, 22, [(4, 4), (1590, 4), (4, 1590), (1590, 700), (900, 1590), (600, 20), (1100, 1590)]))
a = crisp(a, 1.6)
save(paper(a), 'askel-jaws')
lit, grey = light(c, crisp(a, 2, 2), 'fire'), stone(c, a.filter(ImageFilter.MinFilter(5)))[1]
save(Image.alpha_composite(grey, lit), 'askel-jaws-light')
strip('askel-inhale', E + 'inhale.png', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], 4)

# ---- the cast ----
s = src('art-source/rookery-tower/summoner.png').convert('RGBA')
for i, n in enumerate(('rest', 'reach', 'shield')):
    c = s.crop((i * 512, 0, (i + 1) * 512, 1024))
    a = c.getchannel('A')
    if i == 2:  # (the middle pose's hand reaches into the third's cell)
        ImageDraw.Draw(a).rectangle((0, 200, 22, 320), fill=0)
        ImageDraw.Draw(a).rectangle((0, 180, 40, 330), fill=0)
    if i == 1:
        wide = s.crop((512, 0, 1064, 1024)).getchannel('A')
        ImageDraw.Draw(wide).polygon([(500, 0), (552, 0), (552, 212), (505, 212)], fill=0)
        ImageDraw.Draw(wide).rectangle((522, 285, 552, 1024), fill=0)
        a = wide
    save(paper(crisp(up(a, 1.5), 2.4)), 'summoner-' + n)
save(paper(crisp(src('src/art/cine/foe-alphaWolf.webp').convert('RGBA').getchannel('A'), 2.2)), 'ashmane')
save(paper(crisp(up(src('src/art/war-table/keep-5.webp').convert('RGBA').getchannel('A'), 3), 3)), 'keep')
walk('wolf', 'src/art/units/hires/werewolf_red.png', 228, 180, 0, 11, 2)

# (Ayame, from her battle sheet: her stance (3), her walk (8), her blades raised (1))
im = src('src/art/units/hero_res_kunoichi.png').convert('RGBA')
out = Image.new('RGBA', (148 * 5 * 12, 101 * 5))
for i, n in enumerate([0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]):
    cx, cy = (n % 4) * 148, (n // 4) * 101
    out.paste(paper(crisp(up(im.crop((cx, cy, cx + 148, cy + 101)).getchannel('A'), 5), 4)), (i * 148 * 5, 0))
save(out, 'ayame')

for land in ['volcano', 'forge', 'autumn', 'temple', 'snow', 'crystal', 'graveyard']:
    src('src/art/cine/land-%s.webp' % land).convert('RGB').resize((384, 576), Image.LANCZOS).save(os.path.join(OUT, 'land-%s.jpg' % land), quality=90)
