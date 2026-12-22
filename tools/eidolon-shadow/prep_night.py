"""EIDOLON-SHADOW: Vaelkhar's puppets (as `prep.py` cuts Askel's). His light is the violet in the seams of his scales, the gold of his crown and his eyes.
          python3 tools/eidolon-shadow/prep_night.py    # after prep.py and prep_storm.py (Kwame)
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


def night_light(v):
    """Violet where it is brightest, and gold (the crown, the eyes)."""
    r, g, b = v[..., 0], v[..., 1], v[..., 2]
    violet = np.clip((b - 118) / 90, 0, 1) * np.clip((b - g - 60) / 60, 0, 1); gold = np.clip((r - 190) / 50, 0, 1) * np.clip((r - b - 70) / 80, 0, 1)
    return np.clip(violet + gold, 0, 1)


def lit(v, a, name, k=1.25):
    save(Image.fromarray(np.dstack([(v * k).clip(0, 255), night_light(v) * np.asarray(a)]).clip(0, 255).astype('uint8'), 'RGBA'), name + '-light')


D = 'art-source/eidolons/dreamina-clean/vaelkhar-'
# (the head and the neck: the ground behind them is one grey)
im = src(D + 'card.jpg').convert('RGB'); v = np.asarray(im).astype(float); g = np.median(v[900:1500, :80].reshape(-1, 3), 0); soft = np.asarray(im.filter(ImageFilter.GaussianBlur(2))).astype(float); lum = soft.mean(2); sat = soft.max(2) - soft.min(2)
a = Image.fromarray((((lum < g.mean() - 13) | (sat > 26) | (lum > g.mean() + 30)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MedianFilter(7))
a = a.copy(); [ImageDraw.floodfill(a, p, 128) for p in ((4, 900), (900, 4), (1960, 900), (2040, 60)) if a.getpixel(p) == 0]; a = crisp(a.point(lambda p: 0 if p == 128 else 255), 2.2)
save(paper(a), 'dragon'); lit(v, a, 'dragon')

def strip(name, path, frames, size, cell=384):
    s = src(path).convert('RGBA'); big = Image.new('RGBA', (size * len(frames), size)); li = big.copy()
    for i, f in enumerate(frames):
        c = s.crop((f * cell, 0, (f + 1) * cell, cell)).resize((size, size), Image.LANCZOS); v = np.asarray(c.convert('RGB')).astype(float); al = c.getchannel('A').point(lambda q: 0 if q < 110 else 255); ring = (v[..., 2] > 150) & (v[..., 2] - v[..., 1] > 60)
        A = np.asarray(crisp(al, 2.4)).copy(); yy = np.mgrid[0:size, 0:size][0]; A[(yy < size * 0.24) & (ring | (v.mean(2) > 95))] = 0; A = crisp(Image.fromarray(A), 1.6); big.paste(paper(A), (i * size, 0))
        k = night_light(v) * np.asarray(c.getchannel('A')); li.paste(Image.fromarray(np.dstack([(v * 1.25).clip(0, 255), k]).clip(0, 255).astype('uint8'), 'RGBA'), (i * size, 0))
    save(big, name); save(li, name + '-light')


strip('dragon-rise', 'art-source/eidolon-epic/vaelkhar-emerge.png', range(0, 18, 1), 768)
for n in ('temple', 'snow'):
    src(f'src/art/cine/land-{n}.webp').convert('RGB').resize((384, 576), Image.LANCZOS).save(os.path.join(OUT, f'land-{n}.jpg'), quality=90)
