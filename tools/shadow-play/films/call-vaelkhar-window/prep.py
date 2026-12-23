#!/usr/bin/env python3
"""CALL-VAELKHAR-WINDOW: the Dragon King's parts, cut from his own paintings into work/ (python3 -I tools/shadow-play/films/call-vaelkhar-window/prep.py): his heads (the roar's cels, his closed face), larger and
sharpened, their eyes in his own yellow; his wings and forearms from the great figure; and the host's outlines."""
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..')); W = os.path.join(HERE, 'work'); os.makedirs(W, exist_ok=True)
src = lambda p: Image.open(os.path.join(ROOT, p))
save = lambda im, n: im.save(os.path.join(W, n + '.png'))


def larger(im, k, edge=1.0):
    """k times larger: grown in steps, sharpened at each, so that a scale's edge stays an edge; the outline pulled hard again."""
    im = im.convert('RGBA'); left = k
    while left > 1.01:
        s = min(2.0, left); left /= s
        a = np.asarray(im, float); al = a[..., 3:] / 255; pre = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3]]).clip(0, 255).astype('uint8'), 'RGBA').resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        p = np.asarray(pre, float); al = np.maximum(p[..., 3:] / 255, 1e-3); rgb = Image.fromarray((p[..., :3] / al).clip(0, 255).astype('uint8')); rgb = rgb.filter(ImageFilter.UnsharpMask(1.6 * s, 120, 2)).filter(ImageFilter.UnsharpMask(5 * s, 40, 0))
        alpha = pre.split()[3].point(lambda v: max(0, min(255, round((v - 128) * 1.9 * edge + 128)))); im = rgb.convert('RGBA'); im.putalpha(alpha)
    return im


def yellow(im, eyes):
    """The violet of his eyes made his own yellow, softly, round each (x, y, r)."""
    a = np.asarray(im, float).copy(); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; l = a[..., :3].max(2); m = np.zeros(l.shape)
    for x, y, r in eyes: m = np.maximum(m, np.clip(1.6 - np.hypot(xx - x, (yy - y) * 1.5) / r, 0, 1))
    vio = np.clip((a[..., 2] - a[..., 1]) / 70, 0, 1) * m + (l > 200) * m; vio = np.clip(vio, 0, 1)[..., None]; gold = np.dstack([l * 1.15, l * 0.78, l * 0.16]); hot = np.clip((l - 215) / 40, 0, 1)[..., None]; gold = gold * (1 - hot) + np.array([255, 216, 84]) * hot
    a[..., :3] = a[..., :3] * (1 - vio) + gold * vio; return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')


def unringed(im, y0, veil=0):
    """Without the ring of fire over him (it is drawn as fire): what is violet and bright above row y0 goes."""
    a = np.asarray(im, float).copy(); l = a[..., :3].max(2); v = np.clip(((a[..., 2] - a[..., 1]) - 18) / 24, 0, 1) * (a[..., 2] > 50); v = np.maximum(v, (l > 70) * (l - a[..., :3].min(2) < 34) * (np.abs(np.mgrid[0:l.shape[0], 0:l.shape[1]][1] - 192) < 74) * veil); v[y0:] = 0; v = nd.maximum_filter(v, 3); a[..., 3] *= 1 - v
    lab, n = nd.label(a[..., 3] > 40); big = np.argmax(nd.sum(np.ones(lab.shape), lab, range(1, n + 1))) + 1; keep = nd.binary_dilation(lab == big, iterations=2); a[..., 3] *= keep; return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')


E = 'art-source/eidolon-epic/vaelkhar-'
cel = lambda s, i: src(E + s + '.png').convert('RGBA').crop((i * 384, 0, i * 384 + 384, 384))
for n, s, i, eyes, y0, veil in (('roar0', 'roar', 4, [(168, 124, 12), (229, 124, 12)], 104, 0), ('roar1', 'roar', 7, [(172, 108, 12), (234, 107, 12)], 96, 0), ('roar', 'roar', 9, [(169, 107, 17), (238, 106, 16)], 96, 0), ('face', 'emerge', 17, [(163, 170, 15), (231, 168, 15)], 97, 1)):
    im = unringed(yellow(cel(s, i), eyes), y0, veil); save(larger(im, 4), n); print(n)
# (and once more for the end, where his jaws are the whole picture: larger, and more softly)
big = larger(unringed(yellow(cel('roar', 9), [(169, 107, 17), (238, 106, 16)]), 96, 0), 4).filter(ImageFilter.GaussianBlur(1.3)); big = big.resize((3072, 3072), Image.LANCZOS); al = big.split()[3]; big = big.convert('RGB').filter(ImageFilter.UnsharpMask(4, 90, 2)); big.putalpha(al); save(big, 'jaw')
# (the great figure at its full size, its own outline from the game's cut of it; the smoke at its edges left out)
fig = src('art-source/eidolons/dreamina-clean/vaelkhar-figure.jpg').convert('RGB'); al = src('src/art/eidolons/vaelkhar-figure.webp').convert('RGBA').split()[3].resize((2048, 2048), Image.BICUBIC)
f = np.asarray(fig, float); l = f.max(2); sat = l - f.min(2); grey = np.clip((l - 58) / 16, 0, 1) * np.clip(1 - (sat - 10) / 16, 0, 1); lab, n = nd.label(grey > 0.5); size = nd.sum(np.ones(lab.shape), lab, range(n + 1)); grey *= np.isin(lab, np.nonzero(size > 9000)[0]) & (lab > 0); a = np.asarray(al, float) * (1 - nd.gaussian_filter(grey, 1.2)); a = np.clip((a - 90) * 1.7, 0, 255)
def part(name, poly, box):
    m = Image.new('L', (2048, 2048), 0); ImageDraw.Draw(m).polygon([(round(x * 2.56), round(y * 2.56)) for x, y in poly], fill=255); m = m.filter(ImageFilter.GaussianBlur(3)); im = fig.convert('RGBA'); im.putalpha(ImageChops.multiply(Image.fromarray(a.astype('uint8')), m)); save(im.crop([round(v * 2.56) for v in box]), name); print(name, im.crop([round(v * 2.56) for v in box]).size)
part('wingL', [(0, 150), (110, 20), (246, 20), (246, 60), (205, 90), (190, 200), (200, 260), (300, 318), (240, 340), (190, 420), (205, 450), (160, 460), (150, 605), (90, 480), (118, 745), (60, 700), (0, 560)], (0, 0, 310, 760))
part('wingR', [(545, 385), (600, 300), (620, 215), (585, 180), (600, 165), (700, 195), (800, 330), (800, 760), (740, 600), (735, 510), (660, 520), (640, 540), (610, 480), (560, 430)], (530, 150, 800, 770))
part('armR', [(515, 345), (545, 392), (556, 445), (600, 515), (652, 570), (694, 615), (694, 690), (600, 662), (603, 592), (545, 548), (508, 455)], (490, 320, 710, 700))
part('armL', [(238, 335), (300, 322), (345, 378), (332, 425), (318, 468), (354, 515), (352, 562), (290, 577), (236, 502), (186, 455), (204, 392)], (170, 290, 390, 590))
# (the host: whole men, black)
for n, p in (('orc', 'orcGrunt'), ('bone', 'skeleton'), ('chief', 'orcChieftain'), ('lord', 'orcWarlord'), ('gor', 'eliteGorrak')):
    al = src(f'art-source/cine/foe-{p}.png').convert('RGBA').split()[3].resize((256, 384), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)).point(lambda v: max(0, min(255, (v - 128) * 4 + 128))); im = Image.new('RGBA', al.size, (0, 0, 0, 0)); im.putalpha(al); save(im, n)
# (him flying, for the shadow behind the glass: outlines alone, off the magenta his battle sheet was painted on)
sh = np.asarray(src('art-source/eidolons/gemini/vaelkhar-sheet.jpg').convert('RGB'), float); cw, ch = sh.shape[1] / 6, sh.shape[0] / 4
for n, r, c in (('fly0', 1, 2), ('fly1', 1, 3), ('fly2', 1, 1), ('fly3', 2, 3)):
    q = sh[round(r * ch) + 6:round((r + 1) * ch) - 6, round(c * cw) + 6:round((c + 1) * cw) - 6]; m = 1 - np.clip((np.minimum(q[..., 0], q[..., 2]) - q[..., 1] - 60) / 60, 0, 1); al = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)); al = al.resize((al.width * 2, al.height * 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: max(0, min(255, (v - 128) * 4 + 128)))
    im = Image.new('RGBA', al.size, (0, 0, 0, 0)); im.putalpha(al); save(im, n)
