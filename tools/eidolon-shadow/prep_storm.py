"""EIDOLON-SHADOW: Voltara's puppets (as `prep.py` cuts Askel's): her paper, and as her light only what is lit in the paintings: the lightning, the
glass tubes, the clock's face, the gold rim of her halo and the mask.          python3 tools/eidolon-shadow/prep_storm.py    # after prep.py
"""
import os, runpy, sys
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


def off_ground(im, near=17, solid=()):
    """The painting off its plain grey ground, through the halo's wires too: what is as grey as the ground beside it is ground, wherever it is."""
    v = np.asarray(im).astype(float)
    ground = np.asarray(im.resize((8, 8), Image.BOX).resize(im.size, Image.BICUBIC)).astype(float)
    edge = np.concatenate([v[:60].reshape(-1, 3), v[60:900, :60].reshape(-1, 3)]); g = np.median(edge, 0)
    d = np.abs(v - g).max(2); sat = v.max(2) - v.min(2)
    on = (d > near) & ((sat > 16) | (d > 34))
    a = Image.fromarray((on * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MedianFilter(5))
    dr = ImageDraw.Draw(a)
    for p in solid: dr.polygon(p, fill=255)
    return a


def fill(a, most=9000):
    """Close the pinholes of the paper: any hole smaller than `most` pixels."""
    from collections import deque
    s = a.resize((a.width // 4, a.height // 4)); v = np.asarray(s) > 128; seen = v.copy(); h, w = v.shape; out = v.copy()
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0, x0]: continue
            q = deque([(y0, x0)]); seen[y0, x0] = True; hole = []
            while q:
                y, x = q.popleft(); hole.append((y, x))
                for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= yy < h and 0 <= xx < w and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
            if len(hole) * 16 < most:
                for y, x in hole: out[y, x] = True
    big = Image.fromarray((out * 255).astype('uint8')).resize(a.size, Image.NEAREST)
    return Image.fromarray(np.maximum(np.asarray(a), np.asarray(big)))


def off(a, *polys):
    """The painted bolts out of the paper (the film draws its own)."""
    for p in polys: ImageDraw.Draw(a).polygon(p, fill=0)
    return a


def light(im, a, clock, mask):
    v = np.asarray(im).astype(float); r, g, b = v[..., 0], v[..., 1], v[..., 2]
    k = np.clip((b - r - 55) / 90, 0, 1) * np.clip((b - 120) / 90, 0, 1)
    k = np.maximum(k, np.clip((r - 226) / 26, 0, 1) * np.clip((g - 178) / 50, 0, 1) * np.clip((r - b - 30) / 60, 0, 1) * 0.9)      # (the halo's lit rim)
    only = Image.new('L', im.size, 0); x, y, rx, ry, t = clock
    e = Image.new('L', (int(rx * 2), int(ry * 2)), 0); ImageDraw.Draw(e).ellipse((2, 2, rx * 2 - 2, ry * 2 - 2), fill=255); e = e.rotate(t, expand=True); only.paste(e, (int(x - e.width / 2), int(y - e.height / 2)))
    lum = (r + g + b) / 3; k = np.maximum(k, np.asarray(only) / 255 * np.clip((lum - 70) / 110, 0, 1))
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(mask, fill=255); mk = np.asarray(m.filter(ImageFilter.GaussianBlur(2))) / 255
    k = np.maximum(k, mk * np.clip((b - r + 14) / 34, 0, 1) * np.clip((lum - 20) / 40, 0, 1))
    v = np.where(mk[..., None] > 0.5, v * 1.9 + 12, v)
    k *= np.asarray(a).astype(float) / 255
    return Image.fromarray(np.dstack([v * 1.05, k * 255]).clip(0, 255).astype('uint8'), 'RGBA')


D = 'art-source/eidolons/dreamina-clean/'
im = src(D + 'voltara-figure.jpg').convert('RGB')
a = fill(off_ground(im), 2600)
off(a, [(388, 170), (700, 200), (690, 330), (640, 400), (700, 470), (800, 600), (850, 640), (780, 690), (640, 560), (590, 440), (500, 420), (440, 330), (360, 330), (372, 230)], [(1130, 840), (1330, 760), (1480, 600), (1500, 500), (1720, 480), (1745, 560), (1790, 640), (1762, 690), (1700, 660), (1600, 740), (1440, 790), (1300, 850), (1230, 885)])
save(paper(crisp(a, 1.5)), 'voltara'); save(light(im, a, (1209, 980, 92, 104, 14), [(905, 520), (985, 505), (1140, 560), (1158, 610), (1120, 640), (1080, 625), (1000, 610), (925, 570)]), 'voltara-light')
im = src(D + 'voltara-card.jpg').convert('RGB')
a = fill(off_ground(im), 9000)
off(a, [(0, 0), (2048, 0), (2048, 20), (1240, 20), (1150, 0), (560, 0), (300, 180), (240, 330), (420, 380), (470, 520), (600, 660), (700, 800), (640, 860), (440, 720), (330, 470), (90, 420), (0, 700)], [(1300, 1420), (1500, 1240), (1640, 1090), (1900, 1000), (2048, 860), (2048, 1290), (1700, 1300), (1560, 1440), (1420, 1460)], [(1990, 0), (2048, 0), (2048, 860), (1990, 860)], [(1700, 0), (2048, 0), (2048, 330), (1780, 330)])
save(paper(crisp(a, 1.8)), 'voltara-mask'); save(light(im, a, (1432, 1655, 205, 215, 8), [(890, 620), (880, 530), (930, 515), (1130, 600), (1290, 660), (1400, 640), (1410, 700), (1360, 800), (1310, 800), (1230, 770), (1130, 800), (990, 760)]), 'voltara-mask-light')


def strip(name, path, frames, k, cell=256):
    s = src(path).convert('RGBA'); big = Image.new('RGBA', (cell * k * len(frames), cell * k)); lit = big.copy()
    for i, f in enumerate(frames):
        c = s.crop((f * cell, 0, (f + 1) * cell, cell)).resize((cell * k, cell * k), Image.LANCZOS)
        al = crisp(c.getchannel('A').point(lambda v: 0 if v < 140 else v), 1.1 * k); big.paste(paper(al), (i * cell * k, 0))
        v = np.asarray(c.convert('RGB')).astype(float); r, g, b = v[..., 0], v[..., 1], v[..., 2]; q = np.clip((b - r - 14) / 40, 0, 1) * np.clip((b - 100) / 70, 0, 1)
        lit.paste(Image.fromarray(np.dstack([v, np.clip(q, 0, 1) * np.asarray(al)]).clip(0, 255).astype('uint8'), 'RGBA'), (i * cell * k, 0))
    save(big, name); save(lit, name + '-light')


E = 'art-source/eidolon-epic/voltara-'
strip('voltara-walk', E + 'walk-off.png', range(0, 18, 1), 4)
strip('voltara-plant', E + 'plant.png', range(0, 18, 1), 4)

# ---- the cast ----
s = src('src/art/units/knight_1.png').convert('RGBA'); w, h, k = 180, 76, 8
def knight(name, cells):
    out = Image.new('RGBA', (w * k * len(cells), h * k))
    for i, (cx, cy) in enumerate(cells):
        c = s.crop((cx * w, cy * h, (cx + 1) * w, (cy + 1) * h)).getchannel('A').resize((w * k, h * k), Image.LANCZOS); out.paste(paper(crisp(c, 6)), (i * w * k, 0))
    save(out, name)
knight('kwame-walk', [(i, 0) for i in range(8)])
knight('kwame', [(0, 2), (0, 3), (1, 3), (0, 4), (1, 4), (0, 1), (1, 1), (2, 1), (0, 5), (1, 5)])      # (stands; guards, 2; hurt; kneels; strikes, 3; blade raised, 2)
c = src('src/art/cine/foe-sapphireColossus.webp').convert('RGBA'); al = crisp(c.getchannel('A'), 2.2); save(paper(al), 'golem')
v = np.asarray(c.convert('RGB')).astype(float); q = np.clip((v[..., 2] - v[..., 0] - 90) / 70, 0, 1) * np.clip((v[..., 2] - 170) / 60, 0, 1); save(Image.fromarray(np.dstack([v, q * np.asarray(al)]).clip(0, 255).astype('uint8'), 'RGBA'), 'golem-light')
