"""WITCH-FILM (docs/notes/witch-film.md): the paintings the Frost Witch's films are shot on, added to the shared prep (`../eidolon-film/prep.py`,
imported, not edited). All are the game's own: the Wildwood's land painting cooled to a winter night, the Witch's ruler painting, the
Wildwood's great spirit (`foe-forestBoss3`, the Last Reader's own foe) and her frozen terrace (the crown terrace). The frost's handwriting is
written here in the game's book face. A painting delivered later under one of these names in `src/art/eidolon-film/` is used in its place,
as the shared prep does (docs/notes/witch-film-art-prompts.md asks for them)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
import numpy as np
import prep
from prep import ROOT, _trim


def _ttf(family, weight, style='normal'):
    """One of the game's faces as TrueType (the game ships them as WOFF2), made once, as the films' finish does."""
    src = os.path.join(ROOT, f'node_modules/@fontsource/{family}/files/{family}-latin-{weight}-{style}.woff2')
    dst = os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{family}-{weight}-{style}.ttf')
    if not os.path.exists(dst):
        from fontTools.ttLib import TTFont
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        f = TTFont(src)
        f.flavor = None
        f.save(dst)
    return dst


def _winter(path, crop=None, cold=0.55, dark=0.62):
    """A painting taken to a winter night: drawn towards a cold blue-grey, darkened, its lights kept (the lanterns stay warm points)."""
    im = Image.open(os.path.join(ROOT, path)).convert('RGB')
    if crop:
        im = im.crop(crop)
    a = np.asarray(im, dtype=np.float32) / 255
    lum = (a @ np.array([0.3, 0.55, 0.15], dtype=np.float32))[..., None]
    blue = lum * np.array([0.78, 0.9, 1.12], dtype=np.float32)
    warm = np.clip((lum - 0.62) * 3.0, 0, 1)  # (the brightest, the lanterns and the low sun, keep a little of their colour)
    b = blue * (1 - cold) + a * cold
    b = b * (1 - warm * 0.5) + a * warm * 0.5
    # (rime on everything that faces up: the bright tops of the moss and roots lifted towards white)
    up = np.clip(np.asarray(im.convert('L').filter(ImageFilter.FIND_EDGES), dtype=np.float32) / 255 * 1.6, 0, 1)[..., None]
    b = b * dark + up * np.array([0.55, 0.65, 0.8], dtype=np.float32) * 0.35
    return Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8))


# (the annotations the frost has written on the wood: in the Witch's own voice, from her quest)
NOTES = [
    ['Too green.', 'cf. Winter, ch. III', 'sic'],
    ['This oak: overstated.', 'See margin', 'Cut this passage.'],
    ['Needs frost.', 'p. 40, out of context', 'Rewrite in white.'],
    ['Overgrown. Prune.', 'Who wrote this wood?', 'ibid.'],
]


def _notes(i):
    """A sheet of the frost's handwriting: a few neat lines with an underline, thin pale-blue ink-frost on nothing, slightly slanted,
    written small on a large sheet so the strokes stay fine and crisp (no glow of its own: it would read as a blur)."""
    font = ImageFont.truetype(_ttf('im-fell-english', 400, 'italic'), 52)
    w, h = 1100, 330
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y = 24
    for k, line in enumerate(NOTES[i % len(NOTES)]):
        x = 30 + k * 34
        d.text((x, y), line, font=font, fill=(214, 232, 255, 255))
        if k == 0:
            tw = d.textlength(line, font=font)
            d.line((x, y + 64, x + tw, y + 61), fill=(214, 232, 255, 220), width=2)
        y += 88
    return im.rotate(-4, resample=Image.BICUBIC, expand=False)


def _book_page():
    """A page of the Witch's book: ruled lines of her hand, a frost-blue drawing of a flake, old paper."""
    font = ImageFont.truetype(_ttf('im-fell-english', 400, 'italic'), 30)
    im = Image.new('RGB', (512, 680), (222, 208, 178))
    d = ImageDraw.Draw(im)
    words = 'Of the Wildwood in winter, with corrections. The oak is overstated; the moss is too green; the spirits are cited below.'
    y = 40
    for k in range(14):
        d.text((40, y), words[(k * 17) % 60:(k * 17) % 60 + 34], font=font, fill=(60, 70, 110))
        y += 44
    d.ellipse((300, 420, 460, 580), outline=(70, 110, 190), width=3)
    for a in range(6):
        import math
        c = (380, 500)
        d.line((c[0], c[1], c[0] + 70 * math.cos(a * math.pi / 3), c[1] + 70 * math.sin(a * math.pi / 3)), fill=(70, 110, 190), width=3)
    return im.filter(ImageFilter.GaussianBlur(0.6))


prep.SOURCES.update({
    # (the Wildwood at night under frost: the land painting cooled; its far sky and hills cut from its top third for the deep layer)
    'witch-wood': lambda: _winter('src/art/cine/land-forest.webp'),
    'witch-wood-far': lambda: _winter('src/art/cine/land-forest.webp', crop=(0, 0, 1024, 600), cold=0.4, dark=0.7),
    'witch': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/cine/ruler-frost_witch.webp')).convert('RGBA')),
    'reader': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/cine/foe-forestBoss3.webp')).convert('RGBA')),
    # (the cold room she asks for: her own frozen terrace with the snowflake banner)
    'witch-hall': lambda: Image.open(os.path.join(ROOT, 'src/art/crown-terrace/frost_witch.webp')).convert('RGB'),
    'notes-0': lambda: _notes(0), 'notes-1': lambda: _notes(1), 'notes-2': lambda: _notes(2), 'notes-3': lambda: _notes(3),
    'book-page': _book_page,
})

art, size = prep.art, prep.size
