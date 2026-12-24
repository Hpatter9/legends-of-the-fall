"""THE CATHEDRAL IS HIM: Vaelkhar, cut from his own paintings: his body without its wings (the arches and the glass are his wings here), his ring of violet fire, and his head
from the front as it comes out of the dark, its eyes gold.      python3 cut.py"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); OUT = os.path.join(HERE, 'work'); os.makedirs(OUT, exist_ok=True)
fig = Image.open(os.path.join(ROOT, 'art-source/eidolons/dreamina-clean/vaelkhar-figure.jpg')).convert('RGB'); v = np.asarray(fig).astype(float); K = 2048 / 1500
soft = np.asarray(fig.filter(ImageFilter.GaussianBlur(2.2))).astype(float); lum = soft.mean(2); sat = soft.max(2) - soft.min(2)
# (his outline by hand, a little wide where only the sky is beside him; close where his wing is)
BODY = [(570, 60), (950, 60), (945, 300), (905, 335), (860, 420), (835, 480), (800, 480), (850, 510), (880, 545), (905, 550), (945, 590), (1000, 630), (1003, 690), (1026, 735), (1028, 800), (1050, 890), (1105, 915), (1175, 1010), (1245, 1090), (1310, 1160), (1312, 1290), (1180, 1290), (1130, 1220), (1140, 1125), (1015, 1050), (950, 965), (945, 1060), (1040, 1115), (1125, 1300), (1060, 1370), (850, 1500), (380, 1500), (420, 1380), (225, 1400), (225, 1380), (330, 1300), (270, 1330), (270, 1315), (400, 1260), (335, 1255), (340, 1240), (430, 1235), (390, 1200), (400, 1185), (500, 1130), (465, 1120), (470, 1110), (590, 1030), (640, 985), (702, 930), (690, 885), (662, 895), (655, 990), (610, 1025), (580, 1055), (530, 1070), (465, 1020), (455, 950), (345, 850), (350, 800), (362, 725), (400, 730), (455, 700), (478, 640), (520, 592), (495, 565), (560, 540), (640, 548), (580, 490), (585, 400), (640, 290), (570, 280)]
HOLE = [(548, 885), (530, 850), (560, 803), (612, 780), (645, 830), (690, 880), (700, 925), (662, 895), (640, 882), (600, 880)]
big = 2; m = Image.new('L', (2048 * big, 2048 * big)); d = ImageDraw.Draw(m); S = lambda P: [(x * K * big, y * K * big) for x, y in P]; d.polygon(S(BODY), fill=255); d.polygon(S(HOLE), fill=0); m = np.asarray(m.resize((2048, 2048), Image.LANCZOS)).astype(float) / 255
grey = np.median(v[80:200, 1500:1900].reshape(-1, 3), 0).mean(); sky = (np.abs(lum - grey) < 17) & (sat < 16); sun = (soft[..., 0] > 165) & (soft[..., 0] - soft[..., 2] > 45); yy, xx = np.mgrid[0:2048, 0:2048]; eyes = ((np.hypot(xx - 768 * K, yy - 300 * K) < 30) | (np.hypot(xx - 845 * K, yy - 322 * K) < 18) | ((yy < 262 * K) & (yy > 212 * K) & (xx > 735 * K) & (xx < 865 * K) & (lum < 200)))
halo = (yy < 226 * K) & (soft[..., 2] - soft[..., 1] > 34) & (lum > 60); warm = (yy < 560 * K) & (soft[..., 0] - soft[..., 2] > 26) & (lum > 72)
key = ~(sky | ((sun | halo | warm) & ~eyes)); 
# (round the crown and the horns the sky is cloud and fire: there only what is nearly black is his, and the crown's own lights)
up = (yy < 345) | ((yy < 460) & (xx > 1225)); crown = (yy > 268) & (yy < 345) & (xx > 1010) & (xx < 1150) & (soft[..., 0] > 105) & (soft[..., 2] < 95); key = np.where(up, (lum < 50) | crown, key)
# (only the sky that comes in from outside is taken away: a pale scale within him is his)
air = Image.fromarray(np.where(key & (m > 0.5), 0, 255).astype('uint8')).copy(); ImageDraw.floodfill(air, (2, 2), 128); [ImageDraw.floodfill(air, (int(x * K), int(y * K)), 128) for x, y in ((600, 850), (780, 150), (612, 238), (640, 900), (875, 262), (962, 1000), (850, 200), (700, 140), (735, 200)) if air.getpixel((int(x * K), int(y * K))) == 255]; key = np.asarray(air) != 128
me = Image.fromarray((key * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).copy(); ImageDraw.floodfill(me, (int(850 * K), int(900 * K)), 128); key = np.asarray(Image.fromarray(((np.asarray(me) == 128) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
a = Image.fromarray((key * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.4)); a = np.clip((np.asarray(a).astype(float) / 255 - 0.35) * 2.2, 0, 1) * m
Image.fromarray(np.dstack([v, a * 255]).clip(0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, 'body.png'))
# his ring: what is violet and bright up there, by how bright it is
r = v[:int(232 * K), int(490 * K):int(1025 * K)]; k = np.clip((r[..., 2] - r[..., 1] - 38) / 70, 0, 1); Image.fromarray(np.dstack([r, k * 255]).astype('uint8'), 'RGBA').save(os.path.join(OUT, 'ring.png'))
# his head from the front, out of the dark
for name, src, frames in (('front', 'emerge', range(18)), ('roar', 'roar', range(18))):
    s = Image.open(os.path.join(ROOT, f'art-source/eidolon-epic/vaelkhar-{src}.png')).convert('RGBA')
    for i in frames:
        c = s.crop((i * 384, 0, i * 384 + 384, 384)).resize((1152, 1152), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 2)); q = np.asarray(c).astype(float).copy(); y, x = np.mgrid[0:1152, 0:1152]; b = (q[..., 2] > 135) & (q[..., 2] - q[..., 1] > 55) & (y > (470 if name == 'front' else 290)) & (y < (640 if name == 'front' else 378)) & (np.abs(x - 576) > 45) & (np.abs(x - 576) < (200 if name == 'front' else 150)) & (q[..., 3] > 120)
        haze = (q[..., 3] < 190) & (q[..., 2] - q[..., 1] < 45) & (y < 360) & (np.abs(x - 576) < 230); q[..., 3] = np.where(haze & (name == 'front'), 0, q[..., 3])      # (the pale fill painted inside his ring)
        scrap = (q[..., :3].max(2) - q[..., :3].min(2) < 42) & (q[..., :3].mean(2) > 92) & (y < 415) & (np.abs(x - 576) < 150); scrap = Image.fromarray((scrap * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(13)); keep = 1 - np.asarray(scrap.filter(ImageFilter.GaussianBlur(1.5))).astype(float) / 255; bright = q[..., :3].mean(2) > 62; q[..., 3] = np.where(bright & (name == 'front') & (q[..., 2] - q[..., 1] < 60), q[..., 3] * keep, q[..., 3])      # (and what of it is solid, between the crown and the horns)
        w = np.asarray(Image.fromarray((b * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255; l = q[..., :3].max(2, keepdims=True); q[..., :3] = q[..., :3] * (1 - w) + w * l * np.array([1.0, 0.72, 0.12]) * 1.15
        Image.fromarray(q.clip(0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, f'{name}-{i}.png'))
