"""VAELKHAR, cut once for all his films: his painted head from the side (skull and jaw apart), and his whole painting from the front (head, arms and body apart),
each as black paper with the light that shines in it. The rest of him (spine, wings, legs, tail) is drawn by `dragon.js`.
    python3 tools/shadow-play/dragon/prep.py          # into tools/shadow-play/dragon/work"""
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(HERE, 'work'); os.makedirs(OUT, exist_ok=True)
SRC = os.path.join(ROOT, 'art-source/eidolons/dreamina-clean/vaelkhar-')
crisp = lambda a, blur, gain=5: a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * gain + 128))))


def paper(a, n): o = Image.new('RGBA', a.size, (0, 0, 0, 0)); o.putalpha(a); o.save(os.path.join(OUT, n + '.png'))


def light(im, a, n):
    """What shines in the painting: its violet and its gold whole, the sheen of its scales faintly."""
    v = np.asarray(im).astype(float); r, g, b = v[..., 0], v[..., 1], v[..., 2]; lum = v.mean(2)
    violet = np.clip((b - 95) / 90, 0, 1) * np.clip((b - g - 45) / 60, 0, 1); gold = np.clip((r - 170) / 60, 0, 1) * np.clip((r - b - 60) / 80, 0, 1); sheen = np.clip((lum - 62) / 95, 0, 1) * 0.6
    c = np.dstack([r * 1.35 + 14 * sheen, g * 1.25, b * 1.5 + 34 * sheen]).clip(0, 255); k = np.maximum(np.maximum(violet, gold), sheen) * np.asarray(a)
    Image.fromarray(np.dstack([c, k]).clip(0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, n + '.png'))


def ground(im, seeds, tol):
    """The one grey ground round a figure, taken away: found from the edges, a little at a time."""
    v = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6))).astype(float); sat = v.max(2) - v.min(2); g = v.mean(2); lo, hi = tol
    m = Image.fromarray((((g > lo) & (g < hi) & (sat < 17)) * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)); m = m.convert('L')
    for p in seeds:
        if m.getpixel(p) == 255: ImageDraw.floodfill(m, p, 128)
    return m.point(lambda q: 0 if q == 128 else 255)


def part(a, poly):
    m = Image.new('L', a.size, 0); ImageDraw.Draw(m).polygon([tuple(p) for p in poly], fill=255); return ImageChops.darker(a, m)


# ---- the head, from the side: points measured on the painting -----------------------------------------------------------------------------
im = Image.open(SRC + 'card.jpg').convert('RGB'); a = Image.open(os.path.join(ROOT, 'tools/eidolon-shadow/work/dragon.png')).getchannel('A'); P = lambda pts: [(420 + x / 0.6, y / 0.6) for x, y in pts]
LIP = [(98, 532), (165, 524), (215, 513), (270, 496), (320, 479), (352, 464)]
skull = part(a, P(LIP + [(400, 498), (430, 530), (480, 527), (522, 502), (562, 462), (622, 442), (672, 398), (700, 374), (985, 374), (985, -5), (0, -5), (0, 532)]))
jaw = part(a, P([(98, 526), (165, 518), (215, 507), (270, 490), (320, 473), (352, 458), (398, 470), (452, 512), (430, 552), (362, 578), (300, 592), (240, 572), (190, 588), (146, 614), (116, 600), (98, 560)]))
for n, m in (('skull', skull), ('jaw', jaw)): m = crisp(m, 1.6); paper(m, n); light(im, m, n + 'L')
# (his painted neck and shoulder, for the close shots: what is left, and a little under the skull so that nothing gapes)
rest = ImageChops.subtract(ImageChops.subtract(a, skull.filter(ImageFilter.MinFilter(41))), jaw.filter(ImageFilter.MinFilter(3))); rest = part(rest, P([(330, 470), (430, 470), (520, 420), (640, 330), (760, 400), (985, 700), (985, 1230), (-260, 1230), (-260, 1000), (150, 720), (300, 566)])); rest = ImageChops.lighter(rest, part(a, P([(372, 478), (470, 500), (480, 610), (326, 606), (346, 560)]))); rest = crisp(rest, 1.6); paper(rest, 'neck'); light(im, rest, 'neckL')
# ---- him whole, from the front --------------------------------------------------------------------------------------------------------------
im = Image.open(SRC + 'figure.jpg').convert('RGB'); W = im.width; k = W / 1400; a = ground(im, [(5, 5), (int(520 * k), int(880 * k)), (W - 5, 5), (int(900 * k), int(30 * k)), (int(430 * k), int(300 * k)), (int(300 * k), int(1100 * k)), (int(1000 * k), int(300 * k)), (int(960 * k), int(930 * k)), (int(1250 * k), int(1150 * k)), (int(1010 * k), int(420 * k)), (int(350 * k), int(560 * k)), (int(1180 * k), int(870 * k)), (int(20 * k), int(1150 * k)), (5, W // 6), (W - 5, W // 3)], (52, 96))
v = np.asarray(im).astype(float); r, g, b = v[..., 0], v[..., 1], v[..., 2]; yy, xx = np.mgrid[0:W, 0:W] / k
# (the sun behind his head, and the ring over it, are the painting's and not his: round the head only what lies in this line, and is neither, is kept)
HEAD = [(524, 150), (552, 148), (584, 128), (606, 84), (690, 78), (652, 150), (650, 186), (678, 196), (680, 160), (742, 150), (806, 178), (812, 212), (838, 206), (846, 176), (822, 130), (876, 160), (882, 262), (846, 308), (806, 318), (800, 350), (772, 410), (714, 404), (716, 448), (806, 500), (866, 530), (470, 560), (470, 520), (566, 500), (540, 380), (590, 288), (528, 232)]
WING = [(-5, -5), (432, -5), (432, 112), (346, 142), (318, 222), (308, 300), (318, 400), (362, 484), (470, 552), (-5, 552)]
def inside(pts): m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in pts], fill=255); return np.asarray(m) > 0
sm = np.asarray(im.filter(ImageFilter.GaussianBlur(1.4))).astype(float); lum = sm.mean(2); sun = (sm[..., 0] - sm[..., 2] > 30) & (sm[..., 0] > 78); grey = (sm.max(2) - sm.min(2) < 22) & (lum > 53) & (lum < 100); eyes = sum(np.hypot(xx - x, yy - y) < q for x, y, q in ((718, 284, 17), (788, 300, 12), (706, 212, 11), (752, 214, 12), (780, 222, 10))) > 0
A = np.asarray(a).copy(); near = (yy < 540) & (xx > 300) & (xx < 930); h = inside(HEAD); A[near & ~h & ~inside(WING) & (yy < 520)] = 0; A[h & (yy < 520)] = 255
haze = (yy < 240) & (((sm[..., 2] - sm[..., 1] > 24) & (sm[..., 2] > 52)) | ((lum > 41) & (lum < 100) & (sm.max(2) - sm.min(2) < 30))); low = (yy > 425) & (sm[..., 0] - sm[..., 2] > 12) & (sm[..., 0] > 40) & (lum > 34)
A[h & (yy < 520) & (sun | (grey & (yy < 470)) | haze | low) & ~eyes] = 0; B = np.asarray(Image.fromarray(A).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))); A[h] = B[h]
SOLID = [[(612, 236), (650, 214), (700, 208), (806, 216), (822, 238), (808, 272), (790, 312), (768, 322), (716, 332), (704, 352), (640, 344), (598, 306), (588, 262)], [(604, 300), (700, 345), (722, 398), (712, 448), (752, 482), (836, 560), (590, 560), (580, 480), (572, 390)]]
for q in SOLID: A[inside(q)] = 255
A[(yy < 280) & (xx > 885) & (xx < 1012)] = 0; A[inside([(478, 490), (562, 490), (562, 512), (478, 546)])] = 0
a = Image.fromarray(A); a = crisp(a.filter(ImageFilter.MedianFilter(7)), 2.4); paper(a, 'front'); dim = np.asarray(im).copy(); dim[(yy < 525) & (xx > 300) & (xx < 930) & (lum > 84) & ~eyes & ~(b - g > 40)] = 0; light(Image.fromarray(dim), a, 'frontL')
print('cut')
