"""WARLORD-FILMS-1: the owner's paintings the warlords' films are shot on, made ready for Blender once (into out/warlord-films-1/art/): each
cut-out trimmed to itself, each land as it is. Looked up by name with `art(name)`; a painting delivered later under a stand-in's name in
`src/art/warlord-film/` (docs/notes/warlord-films-1-art-prompts.md) is used in its place."""
import os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'warlord-films-1', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'warlord-film')


def _trim(im, pad=6):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _cine(name, cut=True):
    im = Image.open(os.path.join(ROOT, 'src/art/cine', name + '.webp'))
    return _trim(im.convert('RGBA')) if cut else im.convert('RGB')


def _top(name, k):
    im = _cine(name, False)
    return im.crop((0, 0, im.width, int(im.height * k)))


def _red_hand():
    # (the Red Tusk's mark: the red hand on the hide on the Orc Warband's war-table piece (src/art/war-table/army-orcs.webp), lifted as a
    #  mask, spatters and all, to be painted on the banners)
    from PIL import ImageFilter
    import numpy as np
    im = Image.open(os.path.join(ROOT, 'src/art/war-table/army-orcs.webp')).convert('RGBA').crop((90, 55, 160, 175))
    im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = (((r > 90) & (r > g * 1.9) & (r > b * 1.9)) * 255).astype(np.uint8)
    m = Image.fromarray(red).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', m.size, (255, 255, 255, 0))
    out.putalpha(m)
    return out


SOURCES = {
    'redHand': _red_hand,
    # (the lands)
    'warcamp': lambda: _cine('land-warcamp', False),
    'graveyard': lambda: _cine('land-graveyard', False),
    'plains': lambda: _cine('land-plains', False),
    'autumn': lambda: _cine('land-autumn', False),
    # (the plains' and the autumn land's skies: the top of each painting, its far hills and sky, for a backdrop over a field of real grass)
    'plainsSky': lambda: _top('land-plains', 0.32),
    'graveyardTop': lambda: _top('land-graveyard', 0.42),
    'autumnSky': lambda: _top('land-autumn', 0.4),
    # (the Orc Warband)
    'orcWarlord': lambda: _cine('foe-orcWarlord'),
    'orcGrunt': lambda: _cine('foe-orcGrunt'),
    'orcChieftain': lambda: _cine('foe-orcChieftain'),
    'orcGorrak': lambda: _cine('foe-eliteGorrak'),
    # (the Undead Legion)
    'lichKing': lambda: _cine('foe-lichKing'),
    'skeleton': lambda: _cine('foe-skeleton'),
    'boneCaptain': lambda: _cine('foe-boneCaptain'),
    # (the Beast Packs)
    'boarKing': lambda: _cine('foe-boarKing'),
    'alphaWolf': lambda: _cine('foe-alphaWolf'),
    'wolfWhite': lambda: _cine('foe-wolfWhite'),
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
