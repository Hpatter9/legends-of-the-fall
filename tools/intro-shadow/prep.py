"""INTRO-SHADOW: cuts the game's own paintings into the film's paper puppets (pure Pillow, no Blender).

Every figure is only its outline: the painting's alpha, smoothed until it reads as cut paper, saved black. The battle sheets'
frames (the king's kneel, rise and cast; the skeleton spearman's and the orc grunt's walks) are cut the same way, larger, as
strips. The land paintings are saved small: the glass shader takes one colour a pane from them.

    python3 tools/intro-shadow/prep.py            # writes tools/intro-shadow/work/
"""
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(HERE, 'work')
os.makedirs(OUT, exist_ok=True)


def paper(alpha, blur, scale=1.0):
    """An alpha as cut paper: larger if asked, blurred, then pulled hard to black or clear with a soft pixel of edge."""
    if scale != 1.0:
        alpha = alpha.resize((round(alpha.width * scale), round(alpha.height * scale)), Image.LANCZOS)
    a = alpha.filter(ImageFilter.GaussianBlur(blur))
    a = a.point(lambda v: max(0, min(255, round((v - 128) * 5 + 128))))
    out = Image.new('RGBA', a.size, (0, 0, 0, 0))
    out.putalpha(a)
    return out


# (the painted cut-outs: the three warlords, the five heroes, the old king (only his outline is taken), the keep)
FIGURES = {
    'lich': ('src/art/cine/foe-lichKing.webp', 1.0, 4.0),
    'demon': ('src/art/cine/foe-demonLord.webp', 1.0, 4.0),
    'mino': ('src/art/cine/foe-minotaurChampion.webp', 1.0, 4.0),
    'archer': ('src/art/heroes/archer-portrait.webp', 1.0, 2.2),
    'wizard': ('src/art/heroes/wizard-portrait.webp', 1.0, 2.2),
    'harpooner': ('src/art/heroes/harpooner-portrait.webp', 1.0, 2.2),
    'reaver': ('src/art/heroes/seaReaver-portrait.webp', 1.0, 2.2),
    'banneret': ('src/art/heroes/banneret-portrait.webp', 1.0, 2.2),
    'king': ('src/art/cine/ruler-iron_stag.webp', 1.0, 3.0),
    'keep': ('src/art/war-table/keep-5.webp', 3.0, 3.0),
    'ship': ('art-source/ult-showcase/dread-pirate-ghost-ship.png', 1.5, 2.0),
}
for name, (src, scale, blur) in FIGURES.items():
    im = Image.open(os.path.join(ROOT, src)).convert('RGBA')
    paper(im.split()[3], blur, scale).save(os.path.join(OUT, name + '.png'))
    print(name, im.size)


def body(alpha):
    """A frame's alpha without what floats free of the body (a spell's sparks): the largest piece only, found by flooding from
    the frame's middle column."""
    hard = alpha.point(lambda v: 255 if v > 100 else 0)
    w, h = hard.size
    for y in range(h * 2 // 3, 0, -1):
        if hard.getpixel((w // 2, y)):
            ImageDraw.floodfill(hard, (w // 2, y), 128)
            break
    keep = hard.point(lambda v: 255 if v == 128 else 0)
    return Image.composite(alpha, Image.new('L', alpha.size, 0), keep)


def strip(name, src, fw, fh, row, count, scale, blur):
    """One row of a battle sheet as a strip of paper frames."""
    im = Image.open(os.path.join(ROOT, src)).convert('RGBA')
    w, h = round(fw * scale), round(fh * scale)
    out = Image.new('RGBA', (w * count, h), (0, 0, 0, 0))
    for i in range(count):
        cel = body(im.crop((i * fw, row * fh, (i + 1) * fw, (row + 1) * fh)).split()[3])
        out.paste(paper(cel, blur, scale), (i * w, 0))
    out.save(os.path.join(OUT, name + '.png'))
    print(name, out.size)


strip('skeleton-walk', 'src/art/units/hires/skeleton_spearman.png', 252, 188, 0, 7, 2.0, 2.0)
strip('orc-walk', 'src/art/units/hires/hk_orc_grunt.png', 144, 136, 0, 5, 2.0, 2.0)
# (other armies for the ranks: the orc brute, the werewolf, the stone golem, the minotaur)
strip('brute-walk', 'src/art/units/hires/hk_orc_brute.png', 196, 190, 0, 5, 2.0, 2.0)
strip('wolf-walk', 'src/art/units/hires/werewolf_black.png', 228, 180, 0, 11, 2.0, 2.0)
strip('golem-walk', 'src/art/units/hires/golem_stone.png', 264, 254, 0, 8, 2.0, 2.0)
strip('mino-walk', 'src/art/units/hires/minotaur_champion.png', 288, 190, 0, 12, 2.0, 2.0)

# (the glass's colours)
for land in ['plains', 'volcano', 'snow', 'desert', 'forest', 'oasis', 'graveyard', 'warcamp', 'autumn', 'ruins']:
    im = Image.open(os.path.join(ROOT, 'src/art/cine/land-%s.webp' % land)).convert('RGB')
    im.resize((384, 576), Image.LANCZOS).save(os.path.join(OUT, 'land-%s.jpg' % land), quality=90)
Image.open(os.path.join(ROOT, 'src/art/cine/key-last-keep.webp')).convert('RGB').resize((384, 576), Image.LANCZOS).save(
    os.path.join(OUT, 'land-keep.jpg'), quality=90)
