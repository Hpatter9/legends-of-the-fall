"""ENDING-ROAD-FILMS (docs/notes/ending-road-films.md): the paintings the two films are shot on, made ready for Blender once (into
out/ending-road-films/art/): figures trimmed to themselves, a sky cut from a vista, and the cloths painted here from the game's own art (the
nine armies' banners, each with its emblem cut from its war-table piece; the king's flag with the ruler's crest). Looked up by name with
`art(name)`; a painting delivered later under its stand-in's name in `src/art/ending-road-films/` is used in its place
(docs/notes/ending-road-films-art-prompts.md)."""
import math, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from emblems import ARMY_ORDER, emblem

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'ending-road-films', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'ending-road-films')


def _open(rel, mode='RGBA'):
    return Image.open(os.path.join(ROOT, rel)).convert(mode)


def _trim(im, pad=6):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _weave(w, h, colour, seed):
    """A cloth's field: its colour, a fine weave and slow blotches of wear (fixed: a film is the same every time)."""
    import random
    r = random.Random(seed)
    base = Image.new('RGB', (w, h), colour)
    noise = Image.effect_noise((w // 8, h // 8), 40).resize((w, h), Image.BICUBIC)
    fine = Image.effect_noise((w, h), 18)
    lines = Image.new('L', (w, h), 128)
    d = ImageDraw.Draw(lines)
    for y in range(0, h, 3):
        d.line([(0, y), (w, y)], fill=118 + r.randint(0, 14))
    shade = ImageChops.add(ImageChops.multiply(noise, lines), Image.new('L', (w, h), 0), scale=0.5)
    shade = Image.blend(shade, fine, 0.12)
    # (kept gentle: a cloth seen across a courtyard, not static)
    shade = Image.blend(shade, Image.new('L', (w, h), 128), 0.6)
    lit = Image.merge('RGB', [shade] * 3)
    return ImageChops.overlay(base, lit)


FIELD = {'orcs': (120, 28, 20), 'undead': (26, 38, 32), 'beasts': (92, 54, 26), 'wildwood': (34, 70, 32), 'labyrinth': (118, 82, 36),
         'ogres': (96, 74, 52), 'infernal': (130, 20, 18), 'yokai': (70, 16, 22), 'golems': (34, 46, 70)}


def _banner(army):
    """An army's war banner: a long cloth with a swallow-tailed foot, its colour, a gold hem, its emblem in the middle; torn and soiled."""
    w, h = 512, 1024
    cloth = _weave(w, h, FIELD[army], ARMY_ORDER.index(army) + 1).convert('RGBA')
    d = ImageDraw.Draw(cloth)
    gold = (196, 150, 66, 255)
    for k, inset in enumerate((18, 30)):
        d.rectangle([inset, inset, w - inset, h - 150 - inset], outline=gold, width=6 - 2 * k)
    e = emblem(ROOT, army, 400)
    cloth.alpha_composite(e, ((w - 400) // 2, 230))
    # (the swallow tail and a ragged edge: the cloth's own outline as its alpha)
    m = Image.new('L', (w, h), 0)
    md = ImageDraw.Draw(m)
    pts = [(0, 0), (w, 0), (w, h)]
    pts += [(w / 2, h - 190), (0, h)]
    md.polygon(pts, fill=255)
    rag = Image.effect_noise((w // 4, h // 4), 90).resize((w, h), Image.BICUBIC).point(lambda v: 255 if v > 70 else 0)
    edge = m.filter(ImageFilter.MinFilter(25))
    m = ImageChops.lighter(edge, ImageChops.multiply(m, rag))
    m = m.filter(ImageFilter.GaussianBlur(1.2))
    # (soot and mud towards the foot)
    grime = Image.linear_gradient('L').resize((w, h)).point(lambda v: int(v * 0.55))
    dark = Image.new('RGBA', (w, h), (20, 14, 10, 255))
    dark.putalpha(ImageChops.multiply(grime, Image.effect_noise((w // 6, h // 6), 60).resize((w, h), Image.BICUBIC)))
    cloth.alpha_composite(dark)
    cloth.putalpha(m)
    return cloth


def _king_flag():
    """The king's flag: a deep blue field, a gold hem, the crest of the king's house (src/art/king/crest-knightly.webp) in the middle."""
    w, h = 768, 512
    cloth = _weave(w, h, (28, 40, 110), 77).convert('RGBA')
    d = ImageDraw.Draw(cloth)
    d.rectangle([14, 14, w - 14, h - 14], outline=(214, 172, 80, 255), width=10)
    crest = _open('src/art/king/crest-knightly.webp').resize((380, 380), Image.LANCZOS)
    cloth.alpha_composite(crest, ((w - 380) // 2, (h - 380) // 2))
    return cloth


def _king_banner():
    """The king's banner hung down the wall: the flag's blue field and crest, long, with a swallow tail."""
    w, h = 512, 1024
    cloth = _weave(w, h, (28, 40, 110), 78).convert('RGBA')
    d = ImageDraw.Draw(cloth)
    d.rectangle([16, 16, w - 16, h - 166], outline=(214, 172, 80, 255), width=8)
    crest = _open('src/art/king/crest-knightly.webp').resize((380, 380), Image.LANCZOS)
    cloth.alpha_composite(crest, ((w - 380) // 2, 250))
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).polygon([(0, 0), (w, 0), (w, h), (w / 2, h - 190), (0, h)], fill=255)
    cloth.putalpha(m.filter(ImageFilter.GaussianBlur(1.0)))
    return cloth


def _sky():
    # (the dawn sky over the land: the top of the plains vista, above its battlefield)
    im = _open('src/art/vista/plains.webp', 'RGB')
    return im.crop((0, 0, im.width, int(im.height * 0.42)))


SOURCES = {
    'keep': lambda: _open('src/art/cine/key-last-keep.webp', 'RGB'),
    'gate': lambda: _open('src/art/first-hour/opening-backdrop.webp', 'RGB'),
    'sky': _sky,
    'king': lambda: _trim(_open('src/art/cine/ruler-iron_stag.webp')),
    'king-flag': _king_flag,
    'king-banner': _king_banner,
    # (the ogres' highlands has no land painting of the cinematic kind: the ruins stand in, art-prompts asks for one)
    'land-highlands': lambda: _open('src/art/cine/land-ruins.webp', 'RGB'),
}


def art(name):
    """The path of a painting ready for Blender: the delivered painting if there is one, else made from the game's own art."""
    for ext in ('png', 'webp'):
        p = os.path.join(DELIVERED, f'{name}.{ext}')
        if os.path.exists(p):
            return p
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'{name}.png')
    if not os.path.exists(p):
        if name in SOURCES:
            im = SOURCES[name]()
        elif name.startswith('king-') and name not in ('king-flag', 'king-banner'):
            # (a ruler standing, a hand raised: every ruler's film painting is in this pose)
            im = _trim(_open(f'src/art/cine/ruler-{name[5:]}.webp'))
        elif name.startswith('hero-'):
            im = _trim(_open(f'src/art/crown-terrace/{name}.webp'))
        elif name.startswith('banner-'):
            im = _banner(name[7:])
        elif name.startswith('land-'):
            im = _open(f'src/art/cine/{name}.webp', 'RGB')
        else:
            raise KeyError(name)
        im.save(p)
    return p


def size(name):
    return Image.open(art(name)).size
