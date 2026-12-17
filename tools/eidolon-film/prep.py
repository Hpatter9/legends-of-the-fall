"""EIDOLON-FILM: the paintings the films are shot on, made ready for Blender once (into out/eidolon-film/art/): a figure cut out of a sheet
and trimmed to itself, and the stand-ins for paintings that do not exist yet (docs/notes/eidolon-film-art-prompts.md). Each is looked up
by name with `art(name)`; a painting delivered later under its stand-in's name in `src/art/eidolon-film/` is used in its place."""
import os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'eidolon-film', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'eidolon-film')


def _trim(im, pad=8):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _summoner():
    # (the Summoner's sheet holds three poses side by side: the third, her hand raised, trimmed to her)
    im = Image.open(os.path.join(ROOT, 'src/art/hall/summoner-active.png')).convert('RGBA')
    w = im.width // 3
    return _trim(im.crop((2 * w, 0, 3 * w, im.height)))


SOURCES = {
    'sanctum': lambda: Image.open(os.path.join(ROOT, 'src/art/hall/sanctum.png')).convert('RGB'),
    'summoner': _summoner,
    'askel': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/eidolons/askel-figure.webp')).convert('RGBA')),
    'askel-head': lambda: Image.open(os.path.join(ROOT, 'src/art/eidolons/askel-card.webp')).convert('RGB'),
    'autumn': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-autumn.webp')).convert('RGB'),
    'volcano': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-volcano.webp')).convert('RGB'),
    'ashmane': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/cine/foe-alphaWolf.webp')).convert('RGBA')),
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
