"""WITCH-SHADOW: cuts the game's own paintings into the film's paper puppets, as `tools/intro-shadow/prep.py` does for the intro (its
`paper`, `body` and `strip` are the same): the Frost Witch, the Last Reader (the Grove Spearlord's painting), the satyrs' walks, the keep,
and the land paintings the glass takes its colours from.          python3 tools/witch-shadow/prep.py    # writes tools/witch-shadow/work/
"""
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(HERE, 'work')
os.makedirs(OUT, exist_ok=True)


def paper(alpha, blur, scale=1.0):
    if scale != 1.0:
        alpha = alpha.resize((round(alpha.width * scale), round(alpha.height * scale)), Image.LANCZOS)
    a = alpha.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * 5 + 128))))
    out = Image.new('RGBA', a.size, (0, 0, 0, 0))
    out.putalpha(a)
    return out


def body(alpha):
    hard = alpha.point(lambda v: 255 if v > 100 else 0)
    w, h = hard.size
    for y in range(h * 2 // 3, 0, -1):
        if hard.getpixel((w // 2, y)):
            ImageDraw.floodfill(hard, (w // 2, y), 128)
            break
    return Image.composite(alpha, Image.new('L', alpha.size, 0), hard.point(lambda v: 255 if v == 128 else 0))


for name, (src, scale, blur) in {
    'witch': ('art-source/cine/ruler-frost_witch.png', 1.0, 2.2),
    'reader': ('src/art/cine/foe-forestBoss3.webp', 1.0, 2.4),
    'keep': ('src/art/war-table/keep-5.webp', 3.0, 3.0),
}.items():
    paper(Image.open(os.path.join(ROOT, src)).convert('RGBA').split()[3], blur, scale).save(os.path.join(OUT, name + '.png'))

for k, (fw, fh, n) in {1: (144, 136, 8), 2: (160, 142, 8), 3: (176, 134, 8)}.items():
    im = Image.open(os.path.join(ROOT, 'src/art/units/hires/satyr_%d.png' % k)).convert('RGBA')
    out = Image.new('RGBA', (fw * 2 * n, fh * 2), (0, 0, 0, 0))
    for i in range(n):
        out.paste(paper(body(im.crop((i * fw, 0, (i + 1) * fw, fh)).split()[3]), 1.6, 2.0), (i * fw * 2, 0))
    out.save(os.path.join(OUT, 'satyr%d.png' % k))

for land in ['snow', 'crystal', 'graveyard', 'forest']:
    Image.open(os.path.join(ROOT, 'src/art/cine/land-%s.webp' % land)).convert('RGB').resize((384, 576), Image.LANCZOS).save(
        os.path.join(OUT, 'land-%s.jpg' % land), quality=90)
