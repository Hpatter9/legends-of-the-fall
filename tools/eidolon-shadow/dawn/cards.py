"""EIDOLON-CALLS 4: the men of the dawn's films, from the game's own paintings, and the banners and arms left on the field (drawn). python3 -I tools/eidolon-shadow/dawn/cards.py"""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..')); W = os.path.join(HERE, 'work'); random.seed(4)
for n, p in [(k, f'heroes/{k}-portrait') for k in ('knight', 'wizard', 'archer', 'samurai')] + [(k, f'cine/foe-{k}') for k in ('skeleton', 'boneCaptain', 'orcGrunt', 'hellImp', 'orcWarlord')]:
    a = Image.open(os.path.join(ROOT, 'src/art', p + '.webp')).convert('RGBA'); a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); h = 640; a = a.resize((max(1, round(a.width * h / a.height)), h), Image.LANCZOS); b = Image.new('RGBA', (a.width + 32, h + 32)); b.paste(a, (16, 32)); b.save(os.path.join(W, f'card-{n}.png'))
def rag(name, w, h, lean, cloth):
    s = 3; im = Image.new('RGBA', (w * s, h * s)); d = ImageDraw.Draw(im); x0, y0 = w * s * 0.42, h * s; L = h * s * 0.94; a = math.radians(lean); tx, ty = x0 + math.sin(a) * L, y0 - math.cos(a) * L; d.line([(x0, y0), (tx, ty)], fill=(26, 20, 18, 255), width=6 * s); d.polygon([(tx - 7 * s, ty + 4 * s), (tx + math.sin(a) * 34 * s, ty - 34 * s), (tx + 8 * s, ty + 4 * s)], fill=(60, 52, 48, 255))
    if cloth:
        P, Q = [], []; ux, uy = (x0 - tx) / L, (y0 - ty) / L; n = 26
        for i in range(n + 1): u = i / n; P.append((tx + u * w * s * 0.40, ty + 14 * s + u * u * h * s * 0.10 + math.sin(u * 7) * 6 * s))
        for i in range(n, -1, -1): u = i / n; Q.append((tx + ux * L * 0.55 + u * w * s * 0.36 + random.uniform(-7, 7) * s, ty + uy * L * (0.50 + 0.10 * math.sin(u * 5)) + random.uniform(-44, 26) * s * (0.4 + u)))
        d.polygon(P + Q, fill=(64, 14, 24, 255)); d.line(P, fill=(120, 84, 40, 255), width=3 * s)
        for _ in range(9): u, v = random.uniform(0.25, 0.95), random.uniform(0.3, 1.0); cx, cy = tx + u * w * s * 0.38, ty + 20 * s + v * h * s * 0.42; r = random.uniform(4, 15) * s; d.ellipse([cx - r * 0.5, cy - r, cx + r * 0.5, cy + r], fill=(0, 0, 0, 0))
    im.resize((w, h), Image.LANCZOS).save(os.path.join(W, name))
rag('card-banner1.png', 420, 620, -16, True); rag('card-banner2.png', 420, 560, 24, True); rag('card-spear.png', 260, 560, 18, False)
