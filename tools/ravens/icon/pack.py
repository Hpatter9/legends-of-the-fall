# RAVENS 4: the ravens' currency icon packed from its render (tools/ravens/icon/build.py, out/ravens/icon/raven.png) in the ART-SWEEP
# icons' look: cut to the bird, a dark outline round it, a little more contrast, then written at the icon's two sizes under the old
# stone's file names, so every place that showed the stone shows the raven with no change of code:
#   src/art/ui/sweep/stone.webp     64 x 64, the small icon in lines and prices (ICONS.stones, sweepImg('stone'))
#   src/art/ui/buttons/stones.webp  96 x 96, the top bar's medallion: its painted gold ring kept, the gem inside it replaced by the raven
# and the render itself kept as art-source/ravens/raven-icon.png.
#   python3 tools/ravens/icon/pack.py
import os, shutil, subprocess
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
RAW = os.path.join(ROOT, 'out', 'ravens', 'icon', 'raven.png')
SRC = os.path.join(ROOT, 'art-source', 'ravens')
os.makedirs(SRC, exist_ok=True)
shutil.copy(RAW, os.path.join(SRC, 'raven-icon.png'))

def outlined(im, size, line):
    """The bird cut to its box, squared with a margin, at `size`, with a dark outline `line` px wide (the icon set's ink)."""
    a = im.getchannel('A').point(lambda v: 0 if v < 8 else v)
    im.putalpha(a)
    im = im.crop(a.getbbox())
    side = int(max(im.size) * 1.08)
    sq = Image.new('RGBA', (side, side))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2), im)
    sq = sq.resize((size, size), Image.LANCZOS)
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(sq.convert('RGB')).enhance(1.15)).enhance(1.12)
    sq = Image.merge('RGBA', (*rgb.split(), sq.getchannel('A')))
    ink = sq.getchannel('A').point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(line * 2 + 1))
    out = Image.new('RGBA', sq.size, (16, 10, 22, 0))
    out.putalpha(ink)
    out.alpha_composite(sq)
    return out

raven = Image.open(RAW).convert('RGBA')
# (the small icon: drawn at four times and brought down, so the outline stays clean)
small = outlined(raven.copy(), 256, 7).resize((64, 64), Image.LANCZOS)
small.save(os.path.join(ROOT, 'src', 'art', 'ui', 'sweep', 'stone.webp'), quality=92, method=6)

# (the medallion: the painted ring kept from the old picture, its inside a deep violet night, the raven over it)
old = subprocess.run(['git', 'show', 'origin/main:src/art/ui/buttons/stones.webp'], cwd=ROOT, capture_output=True).stdout
ring = Image.open(__import__('io').BytesIO(old)).convert('RGBA').resize((384, 384), Image.LANCZOS)
S = 384
inner = Image.new('L', (S, S))
ImageDraw.Draw(inner).ellipse((S * 0.145, S * 0.145, S * 0.855, S * 0.855), fill=255)
inner = inner.filter(ImageFilter.GaussianBlur(2))
night = Image.new('RGBA', (S, S))
d = ImageDraw.Draw(night)
for k in range(60, 0, -1):
    t = k / 60
    c = (int(22 + 48 * (1 - t)), int(16 + 26 * (1 - t)), int(40 + 60 * (1 - t)), 255)
    r = S * 0.36 * t
    d.ellipse((S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r), fill=c)
med = ring.copy()
med.paste(night, (0, 0), inner)
bird = outlined(raven.copy(), int(S * 0.62), 6)
med.alpha_composite(bird, ((S - bird.width) // 2 + 4, (S - bird.height) // 2))
# (the ring drawn again over the bird's edge where they meet)
ringonly = ring.copy()
ringonly.putalpha(ImageChops.multiply(ring.getchannel('A'), inner.point(lambda v: 255 - v)))
med.alpha_composite(ringonly)
med.resize((96, 96), Image.LANCZOS).save(os.path.join(ROOT, 'src', 'art', 'ui', 'buttons', 'stones.webp'), quality=92, method=6)
print('wrote stone.webp (64), stones.webp (96)')
