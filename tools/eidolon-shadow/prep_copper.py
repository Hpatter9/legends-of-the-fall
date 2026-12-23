"""EIDOLON-SHADOW: Voltara whole, for her three new films (docs/notes/eidolon-calls.md): the painting off its ground with its halo and its loose wires taken away
(the films draw rings that turn), and her copper kept as her light, so she is seen as copper and not only as a black shape.
          python3 tools/eidolon-shadow/prep_copper.py    # after prep.py and prep_storm.py
"""
import os, runpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
P = runpy.run_path(os.path.join(HERE, 'prep_storm.py')); src, save, crisp, paper, off_ground, fill = (P[k] for k in ('src', 'save', 'crisp', 'paper', 'off_ground', 'fill'))
im = src('art-source/eidolons/dreamina-clean/voltara-figure.jpg').convert('RGB')
a = fill(off_ground(im), 9000)
# what is kept: her arms, her head, her body; each inside its own line
keep = Image.new('L', im.size, 0); d = ImageDraw.Draw(keep)
ARM_L = [(236, 330), (228, 200), (250, 80), (330, 50), (440, 80), (440, 215), (385, 225), (365, 330), (385, 400), (420, 560), (440, 640), (560, 720), (650, 790), (700, 770), (860, 800), (880, 960), (760, 1100), (640, 1100), (560, 1050), (420, 1060), (240, 1000), (190, 860), (200, 660), (170, 590), (190, 480), (170, 390), (190, 320)]
HEAD = [(790, 600), (800, 520), (830, 470), (880, 430), (960, 405), (1060, 405), (1130, 450), (1150, 520), (1160, 600), (1180, 650), (1150, 720), (1130, 780), (1140, 850), (900, 850), (780, 790), (760, 700), (800, 660)]
BODY = [(640, 780), (740, 740), (900, 800), (930, 740), (1100, 740), (1130, 830), (1260, 860), (1330, 890), (1450, 930), (1440, 1180), (1400, 1230), (1390, 1500), (1450, 1500), (1545, 1690), (1660, 1850), (1650, 2048), (380, 2048), (390, 1900), (350, 1830), (420, 1770), (600, 1690), (680, 1620), (670, 1560), (820, 1470), (900, 1370), (880, 1290), (760, 1160), (640, 1100)]
ARM_R = [(1380, 960), (1450, 960), (1560, 990), (1600, 920), (1660, 850), (1690, 760), (1720, 690), (1735, 600), (1790, 620), (1800, 530), (1850, 530), (1890, 610), (1870, 700), (1850, 760), (1870, 860), (1830, 930), (1800, 1010), (1760, 1130), (1680, 1200), (1500, 1190), (1400, 1180)]
for p in (ARM_L, HEAD, BODY, ARM_R): d.polygon(p, fill=255)
a = Image.fromarray(np.minimum(np.asarray(a), np.asarray(keep)))
# the painted bolts, out of the paper beside her
dr = ImageDraw.Draw(a)
for p in ([(1390, 1230), (1600, 1230), (1600, 1420), (1390, 1420)], [(380, 215), (470, 215), (470, 300), (372, 300)], [(1560, 560), (1732, 560), (1740, 625), (1716, 650), (1560, 700)]): dr.polygon(p, fill=0)
# below the waist she is the storm: the painting is torn away there, along no line (the films lay cloud behind the tear and over it)
rs = np.random.RandomState(4); tear = sum(np.asarray(Image.fromarray((rs.rand(n, n) * 255).astype('uint8')).resize(im.size, Image.BICUBIC)).astype(float) / 255 * w for n, w in ((7, 0.42), (18, 0.28), (46, 0.18), (120, 0.12)))
yy, xx = np.mgrid[0:2048, 0:2048]; edge = 1610 - 190 * np.clip(np.abs(xx - 1130) / 380, 0, 1.6) ** 1.7; torn = np.clip((edge - yy + (tear - 0.5) * 620) / 34, 0, 1); torn = np.where(yy < 1260, 1, torn)
al = crisp(a, 1.6); al = Image.fromarray((np.asarray(al) * torn).astype('uint8')); save(paper(al), 'volt')
v = np.asarray(im).astype(float); lum = v @ [0.3, 0.59, 0.11]; r, b = v[..., 0], v[..., 2]
warm = np.clip((r - b - 8) / 50, 0, 1); blue = np.clip((b - r - 30) / 80, 0, 1)
k = np.clip((lum - 40) / 105, 0, 1) ** 1.25 * np.maximum(np.maximum(warm, blue), np.clip((lum - 120) / 60, 0, 1))
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(905, 520), (985, 500), (1140, 530), (1150, 610), (1120, 640), (1080, 620), (1000, 612), (925, 600)], fill=255); mk = np.asarray(m.filter(ImageFilter.GaussianBlur(3))) / 255
k = np.maximum(k, mk * np.clip((lum - 22) / 55, 0, 1)); v = np.where(mk[..., None] > 0.5, v * 1.7, v) * [1.12, 1.0, 1.0]
k *= np.asarray(al.filter(ImageFilter.MinFilter(3))) / 255
lit = Image.fromarray(np.dstack([v, k * 255]).clip(0, 255).astype('uint8'), 'RGBA'); save(lit, 'volt-light')
