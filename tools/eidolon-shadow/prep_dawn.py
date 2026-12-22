"""EIDOLON-SHADOW: Aurelan's puppets (as `prep.py` cuts Askel's). His light is what is brightest in the paintings: the gold and rose locks of the mane,
the crown and its rays, the eyes.          python3 tools/eidolon-shadow/prep_dawn.py    # after prep.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(HERE, 'work')
src = lambda p: Image.open(os.path.join(ROOT, p))
save = lambda im, n: im.save(os.path.join(OUT, n + '.png'))
crisp = lambda a, blur, gain=5: a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * gain + 128))))


def paper(a):
    out = Image.new('RGBA', a.size, (0, 0, 0, 0)); out.putalpha(a); return out


def lion_light(v, lum0=150, lum1=215):
    """Gold where it is brightest, rose wherever it is, white for the eyes and the crown."""
    r, g, b = v[..., 0], v[..., 1], v[..., 2]; lum = 0.3 * r + 0.59 * g + 0.11 * b
    gold = np.clip((lum - lum0) / (lum1 - lum0), 0, 1) * np.clip((r - b - 20) / 80, 0, 1)
    rose = np.clip((r - g - 95) / 60, 0, 1) * np.clip((b - 70) / 60, 0, 1) * np.clip((r - 170) / 50, 0, 1)
    white = np.clip((lum - 225) / 22, 0, 1)
    return np.clip(np.maximum(np.maximum(gold ** 1.3, rose), white), 0, 1)


def painted(name, path, cutoff, rays, more=()):
    im = src(path).convert('RGB'); v = np.asarray(im).astype(float)
    sat = v.max(2) - v.min(2); g = np.median(v[1000:1700, :60].reshape(-1, 3), 0); d = np.abs(v - g).max(2)
    a = Image.fromarray((((sat > 44) | (d > 74)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MedianFilter(7))
    # (the rays and the crown are light, not paper)
    [ImageDraw.Draw(a).polygon(q, fill=0) for q in (rays, *more)]
    f = a.copy(); ImageDraw.floodfill(f, (4, 1000), 128); a = f.point(lambda p: 0 if p == 128 else 255)
    [ImageDraw.Draw(a).polygon(q, fill=0) for q in (rays, *more)]
    if cutoff: ImageDraw.Draw(a).polygon(cutoff, fill=0)
    # (only the lion: the biggest piece)
    s = a.resize((256, 256)); ImageDraw.floodfill(s, (128, 128) if name == 'lion' else (150, 90), 77); keep = s.point(lambda p: 255 if p == 77 else 0).filter(ImageFilter.MaxFilter(5)).resize(a.size, Image.BILINEAR).point(lambda p: 255 if p > 90 else 0)
    a = Image.composite(a, Image.new('L', a.size, 0), keep); a = crisp(a, 2.2)
    save(paper(a), name); k = lion_light(v) * np.asarray(a) / 255
    crown = Image.new('L', im.size, 0); ImageDraw.Draw(crown).polygon(rays, fill=255); crown = crown.filter(ImageFilter.GaussianBlur(6)); lum = v.mean(2)
    # (the mane's light alone; and the crown's and its rays' alone, faded before the canvas cuts them)
    save(Image.fromarray(np.dstack([v, k * (1 - np.asarray(crown) / 255) * 255]).clip(0, 255).astype('uint8'), 'RGBA'), name + '-fur-light')
    yy = np.clip(np.arange(im.height) / 230, 0, 1)[:, None] ** 1.5; xx = np.clip((im.width - np.arange(im.width)) / 200, 0, 1)[None, :]; c = np.asarray(crown) / 255 * np.clip((lum - 90) / 130, 0, 1) * yy * xx; save(Image.fromarray(np.dstack([v, c * 255]).clip(0, 255).astype('uint8'), 'RGBA'), name + '-crown')
    k = np.maximum(k * (1 - np.asarray(crown) / 255), c); save(Image.fromarray(np.dstack([v, k * 255]).clip(0, 255).astype('uint8'), 'RGBA'), name + '-light')


D = 'art-source/eidolons/dreamina-clean/'
painted('lion', D + 'aurelan-card.jpg', [(1545, 1860), (1420, 1880), (1330, 2048), (2048, 2048), (2048, 1700)], [(560, 0), (2048, 0), (2048, 760), (1800, 640), (1740, 470), (1660, 400), (1560, 330), (1430, 262), (1290, 232), (1130, 262), (960, 330), (880, 330)], [[(740, 200), (780, 380), (900, 360), (1000, 330), (900, 180)], [(1670, 390), (1738, 500), (1762, 640), (1784, 790), (1960, 790), (1960, 390)]])
painted('lion-roar', D + 'aurelan-figure.jpg', None, [(1000, 0), (2048, 0), (2048, 640), (1800, 560), (1750, 440), (1720, 330), (1620, 240), (1500, 205), (1380, 215), (1260, 270), (1190, 290)], [[(980, 60), (1100, 60), (1290, 250), (1160, 300), (1030, 170)], [(1735, 470), (1772, 610), (1900, 640), (1900, 470)]])

# (his roaring face, more of it than the mane's light shows, for the calls: every plane of it, none of the mouth, which is lit from inside)
im = src(D + 'aurelan-figure.jpg').convert('RGB'); v = np.asarray(im).astype(float); lum = 0.3 * v[..., 0] + 0.59 * v[..., 1] + 0.11 * v[..., 2]; m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m); q.ellipse((1395, 340, 1700, 800), fill=255); m = m.filter(ImageFilter.GaussianBlur(26))
save(Image.fromarray(np.dstack([v, np.clip((lum - 92) / 120, 0, 1) ** 1.25 * np.asarray(m) * 0.9]).clip(0, 255).astype('uint8'), 'RGBA'), 'lion-roar-face')


def strip(name, path, frames, k, cell=256):
    s = src(path).convert('RGBA'); big = Image.new('RGBA', (cell * k * len(frames), cell * k)); lit = big.copy()
    for i, f in enumerate(frames):
        c = s.crop((f * cell, 0, (f + 1) * cell, cell)).resize((cell * k, cell * k), Image.LANCZOS); al = crisp(c.getchannel('A').point(lambda v: 0 if v < 150 else v), 1.1 * k)
        big.paste(paper(al), (i * cell * k, 0)); v = np.asarray(c.convert('RGB')).astype(float); lit.paste(Image.fromarray(np.dstack([v, lion_light(v, 165, 225) * np.asarray(al)]).clip(0, 255).astype('uint8'), 'RGBA'), (i * cell * k, 0))
    save(big, name); save(lit, name + '-light')


E = 'art-source/eidolon-epic/aurelan-'
strip('lion-walk', E + 'walk.png', range(24), 3)
strip('lion-turn', E + 'turn.png', range(18), 4)
strip('lion-leap', E + 'leap.png', [6, 8, 10, 12, 14, 16, 18, 20, 21, 22], 4)      # (his bound, for the calls)
strip('lion-land', E + 'land.png', range(18), 4)

g = src('art-source/tavern/living/gwen-tables.png').convert('RGBA').crop((250, 0, 640, 887)); a = g.getchannel('A')
# (the mug out of her hand: a lamp goes there)
ImageDraw.Draw(a).polygon([(268, 240), (390, 235), (390, 360), (300, 360), (292, 300)], fill=0)
save(paper(crisp(a.resize((780, 1774), Image.LANCZOS), 2.6)), 'gwen')
m = src('src/art/crown-terrace/hero-peasant.webp').convert('RGBA').getchannel('A').resize((876, 1920), Image.LANCZOS)
save(paper(crisp(m, 5)), 'minh')
save(paper(crisp(src('src/art/cine/foe-groveSatyr1.webp').convert('RGBA').getchannel('A'), 2.2)), 'satyr')
src('src/art/cine/land-plains.webp').convert('RGB').resize((384, 576), Image.LANCZOS).save(os.path.join(OUT, 'land-plains.jpg'), quality=90)
