"""INTRO-FILM: the paintings the intro is shot on, made ready for Blender once (into out/intro-film/art/): cut-outs trimmed to themselves,
a landscape's sky and horizon cropped from its vista. Each is looked up by name with `art(name)`; a painting delivered later under its
name in `src/art/intro-film/` (docs/notes/intro-film-art-prompts.md) is used in its place."""
import os
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'intro-film', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'intro-film')


def _open(rel, mode='RGBA'):
    return Image.open(os.path.join(ROOT, rel)).convert(mode)


def _trim(im, pad=6):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _hd(key):
    """A cut-out at twice its size, sharpened, for a close shot: the camera so near that the painting's own pixels would show soft."""
    im = SOURCES[key]()
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    rgb = im.convert('RGB').filter(ImageFilter.UnsharpMask(radius=2.2, percent=90, threshold=2))
    rgb.putalpha(im.getchannel('A'))
    return rgb


def _crop(rel, top, bottom):
    im = _open(rel, 'RGB')
    return im.crop((0, int(im.height * top), im.width, int(im.height * bottom)))


SOURCES = {
    # the places
    'keep': lambda: _open('src/art/cine/key-last-keep.webp', 'RGB'),
    'ruins': lambda: _open('src/art/cine/land-ruins.webp', 'RGB'),
    'graveyard': lambda: _open('src/art/cine/land-graveyard.webp', 'RGB'),
    'volcano': lambda: _open('src/art/cine/land-volcano.webp', 'RGB'),
    'warcamp': lambda: _open('src/art/cine/land-warcamp.webp', 'RGB'),
    # (a vista's sky and lands, its battlefield plateau left out)
    'highlands-sky': lambda: _crop('src/art/vista/highlands.webp', 0.0, 0.45),
    'plains-sky': lambda: _crop('src/art/vista/plains.webp', 0.0, 0.42),
    # the war table
    'table': lambda: _open('src/art/war-table/table.webp', 'RGB'),
    'map': lambda: _open('src/art/war-table/map.webp', 'RGB'),
    'keep-piece': lambda: _trim(_open('src/art/war-table/keep-5.webp')),
    'keep-base': lambda: _trim(_open('src/art/war-table/keepbase.webp')),
    'candle': lambda: _trim(_open('src/art/war-table/candle.webp')),
    'letter': lambda: _trim(_open('src/art/quest-board/paper-letter-sealed.webp')),
    # the foes, the heroes
    **{f'foe-{k}': (lambda k=k: _trim(_open(f'src/art/cine/foe-{k}.webp'))) for k in ('lichKing', 'demonLord', 'orcWarlord')},
    **{f'army-{k}': (lambda k=k: _trim(_open(f'src/art/war-table/army-{k}.webp')))
       for k in ('orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems')},
    **{f'hero-{k}': (lambda k=k: _trim(_open(f'src/art/heroes/{k}-portrait.webp')))
       for k in ('knight', 'samurai', 'archer', 'paladin', 'ranger', 'barbarian', 'lightningMage', 'cleric')},
    **{f'hero-{k}-hd': (lambda k=k: _hd(f'hero-{k}')) for k in ('ranger', 'barbarian', 'knight', 'lightningMage', 'cleric')},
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
        SOURCES[name]().save(p)
    return p


def size(name):
    return Image.open(art(name)).size
