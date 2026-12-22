"""EIDOLON-SHADOW: the stones of Gorm's attack told as a film (`gormcall.js`): his hammer whole, in its own colours, and faces of rock cut from it and from his shins
for the courses of the wall.          python3 tools/eidolon-shadow/prep_stone.py    # after prep.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..')); OUT = os.path.join(HERE, 'work')
im = Image.open(os.path.join(ROOT, 'art-source/eidolons/dreamina-clean/gorm-figure.jpg')).convert('RGB')
HAMMER = [(92, 122), (110, 78), (146, 52), (212, 47), (318, 56), (360, 68), (374, 96), (389, 176), (378, 206), (352, 240), (300, 262), (240, 264), (190, 260), (150, 250), (118, 224), (100, 180)]
def grey(v, mean):
    """Rock in the greys and mosses of his glass: no sun on it, nothing bright."""
    g = v.mean(2); g = g * (mean / g.mean()); g = np.where(g > mean * 1.35, mean * 1.35 + (g - mean * 1.35) * 0.25, g); warm = np.clip((v[..., 1] - v[..., 2]) / 60, 0, 1); return np.dstack([g * (0.94 + 0.02 * warm), g * (0.98 + 0.06 * warm), g * (0.82 - 0.22 * warm)])


m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in HAMMER], fill=255); m = m.filter(ImageFilter.GaussianBlur(2)); box = (160, 80, 800, 530); h = Image.fromarray(grey(np.asarray(im.crop(box)).astype(float), 96).clip(0, 255).astype('uint8')); fst = Image.new('L', h.size, 0); ImageDraw.Draw(fst).ellipse((300, 196, 560, 520), fill=255); h.paste(h.crop((40, 60, 300, 384)).transpose(Image.FLIP_LEFT_RIGHT), (300, 126 + 0), fst.filter(ImageFilter.GaussianBlur(16)).crop((300, 126, 560, 450))); h.putalpha(m.crop(box)); h.resize((1280, 900), Image.LANCZOS).save(os.path.join(OUT, 'hammer-light.png'))
p = Image.new('RGBA', h.size, (0, 0, 0, 0)); p.putalpha(m.crop(box)); p.resize((1280, 900), Image.LANCZOS).save(os.path.join(OUT, 'hammer.png'))
# (six faces of rock, each to about the same grey, so a course is one wall)
for i, b in enumerate([(410, 150, 700, 320), (220, 190, 400, 440), (1240, 1270, 1420, 1450), (960, 610, 1180, 730), (900, 880, 1080, 960), (640, 1420, 800, 1540)]):
    v = grey(np.asarray(im.crop(b).resize((420, 240), Image.LANCZOS)).astype(float), 78)
    Image.fromarray(v.clip(0, 255).astype('uint8')).save(os.path.join(OUT, f'rock-{i}.png'))
# (his figure's paper a little smaller, so that no black rim shows round the stone that is lit)
f = Image.open(os.path.join(OUT, 'gorm-figure.png')).getchannel('A').filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(1)); t = Image.new('RGBA', f.size, (0, 0, 0, 0)); t.putalpha(f); t.save(os.path.join(OUT, 'gorm-trim.png'))
