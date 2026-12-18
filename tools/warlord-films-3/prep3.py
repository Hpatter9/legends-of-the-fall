"""WARLORD-FILMS-3: the paintings the three warlords' films are shot on, made ready for Blender once (into out/warlord-films-3/art/): the
lands' paintings cut to their skies and far country (their painted floors would stand up as walls behind the 3D ground), the bosses and
their hosts trimmed to themselves. Looked up by name with `art(name)`; a painting delivered later under its name in
`src/art/warlord-films/` (docs/notes/warlord-films-3-art-prompts.md) is used in its place.
"""
import os, sys
from PIL import Image, ImageEnhance

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolon-film'))
from prep import _trim  # (EIDOLON-FILM's own trim, used as it is)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'warlord-films-3', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'warlord-films')


def _land(key, top=0.0, bottom=1.0, warm=None):
    im = Image.open(os.path.join(ROOT, f'src/art/cine/land-{key}.webp')).convert('RGB')
    im = im.crop((0, int(im.height * top), im.width, int(im.height * bottom)))
    if warm:
        # (pushed towards a colour: the desert's evening made the Host's red sky)
        r, g, b = im.split()
        r = r.point(lambda v: min(255, int(v * warm[0])))
        g = g.point(lambda v: min(255, int(v * warm[1])))
        b = b.point(lambda v: min(255, int(v * warm[2])))
        im = Image.merge('RGB', (r, g, b))
    return im


def _foe(key, flip=False):
    im = _trim(Image.open(os.path.join(ROOT, f'src/art/cine/foe-{key}.webp')).convert('RGBA'))
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im


SOURCES = {
    # the Infernal Host
    'volcano-sky': lambda: _land('volcano', 0.0, 0.56),
    'desert-sky': lambda: _land('desert', 0.0, 0.5, warm=(1.12, 0.72, 0.62)),
    'demon-lord': lambda: _foe('demonLord'),
    'imp': lambda: _foe('hellImp'),
    'imp-r': lambda: _foe('hellImp', flip=True),
    'devil': lambda: _foe('devilLeader'),
    # the Yokai Night Parade
    'shrine': lambda: _land('shrine', 0.0, 0.74),
    'shrine-sky': lambda: _land('shrine', 0.0, 0.42),
    'shrine-full': lambda: _land('shrine'),
    'oni-king': lambda: _foe('oniKing'),
    'nine-tails': lambda: _foe('nineTails', flip=True),
    'fox': lambda: _foe('yokaiFox', flip=True),
    # the Golem Forge
    'forge': lambda: _land('forge', 0.0, 0.62),
    'crystal-cave': lambda: _land('crystal', 0.0, 0.6),
    'forge-titan': lambda: _foe('forgeTitan'),
    'colossus': lambda: _foe('sapphireColossus'),
    'stone-golem': lambda: _foe('stoneGolem', flip=True),
}


def art(name):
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
