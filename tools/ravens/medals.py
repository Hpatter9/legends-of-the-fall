# ROOKERY-TOWER: the medallions that still wore the old summoning crystal, given the owner's painted ravens: the Rookery's tab at the foot
# of every page (plain and lit) and the results page's "Send 1 raven" and "Send 10 ravens". Each keeps its own painted brass ring; inside
# it, the tower's night and its moon (art-source/rookery-tower/sky.png) with the ravens (art-source/ravens/) dark against it, so a black
# bird reads at 30 px on a dark tab. The rings come from the pictures as they were before this tool (RINGS), so it can be run again.
#   python3 tools/ravens/medals.py
import io, os, subprocess
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'src/art/ui/buttons')
RINGS = '117ad342'
S = 384

def frame(sheet, i, cell=256):
    im = Image.open(os.path.join(ROOT, 'art-source/ravens', sheet)).convert('RGBA').crop((i * cell, 0, (i + 1) * cell, cell))
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())

def bird(im, w):
    """A raven `w` px wide, a little brighter than it is painted, with a dark ink line round it (the icon set's)."""
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    pad = Image.new('RGBA', (im.width + 24, im.height + 24))
    pad.paste(im, (12, 12))
    rgb = ImageEnhance.Brightness(ImageEnhance.Contrast(pad.convert('RGB')).enhance(1.1)).enhance(1.25)
    pad = Image.merge('RGBA', (*rgb.split(), pad.getchannel('A')))
    out = Image.new('RGBA', pad.size, (8, 6, 16, 0))
    out.putalpha(pad.getchannel('A').filter(ImageFilter.MaxFilter(7)))
    out.alpha_composite(pad)
    return out

def medal(name, birds, moon, lit=False):
    old = subprocess.run(['git', 'show', f'{RINGS}:src/art/ui/buttons/{name}.webp'], cwd=ROOT, capture_output=True, check=True).stdout
    ring = Image.open(io.BytesIO(old)).convert('RGBA').resize((S, S), Image.LANCZOS)
    r = 0.345
    hole = Image.new('L', (S, S))
    ImageDraw.Draw(hole).ellipse((S * (.5 - r), S * (.5 - r), S * (.5 + r), S * (.5 + r)), fill=255)
    hole = hole.filter(ImageFilter.GaussianBlur(2))
    # (the painted moon, at the middle of the painted sky: 340, 257 of 1024, 44 px across its half)
    mx, my, mr, at = moon
    half = 44 / (mr / (S / 2))
    sky = Image.open(os.path.join(ROOT, 'art-source/rookery-tower/sky.png')).convert('RGB')
    x0, y0 = 340 - half * (1 + (mx - .5) * 2), 257 - half * (1 + (my - .5) * 2)
    big = Image.new('RGB', (1500, 1500), (18, 16, 52))
    big.paste(sky, (238, 238))
    night = big.crop((round(x0 + 238), round(y0 + 238), round(x0 + 238 + 2 * half), round(y0 + 238 + 2 * half))).resize((S, S), Image.LANCZOS)
    night = ImageEnhance.Brightness(night).enhance(at * (1.12 if lit else .8)).convert('RGBA')
    inside = night
    for im, w, x, y, flip in birds:
        b = bird(im, round(S * w))
        if flip:
            b = b.transpose(Image.FLIP_LEFT_RIGHT)
        inside.alpha_composite(b, (max(0, round(S * x - b.width / 2)), max(0, round(S * y - b.height / 2))))
    med = ring.copy()
    med.paste(inside, (0, 0), hole)
    med.putalpha(ring.getchannel('A'))
    med.resize((96, 96), Image.LANCZOS).save(os.path.join(OUT, f'{name}.webp'), quality=92, method=6)

perch, high, low, wide = frame('raven-perch.png', 0), frame('raven-letter.png', 0), frame('raven-letter.png', 4), frame('raven-letter.png', 7)
for lit in (False, True):
    medal('tab-recruit-lit' if lit else 'tab-recruit', [(perch, .60, .5, .56, False)], (.5, .47, S * .29, 1), lit)
medal('pull-1', [(high, .60, .5, .5, False)], (.5, .5, S * .29, 1), True)
medal('pull-10', [(high, .44, .64, .37, False), (low, .42, .35, .44, False), (wide, .46, .57, .68, False)], (.5, .5, S * .31, 1.1), True)
print('wrote tab-recruit, tab-recruit-lit, pull-1, pull-10')
