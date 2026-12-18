"""EIDOLON-FILM-Gorm (docs/notes/eidolon-film-gorm.md): the paintings Gorm's films are shot on, made ready for Blender once (into
out/eidolon-film/art/gorm-*.png), each looked up by name with `art(name)`. A painting delivered later under its name in
`src/art/eidolon-film/` is used in its place (docs/notes/eidolon-film-gorm-art-prompts.md asks for them).

Besides the paintings themselves: a glow mask for each of Gorm's paintings (`<name>-glow`), the molten seams in his stone found by their
colour, so a shot can kindle his cracks alone while the rest of him stays stone."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from prep import _trim  # (the shared kit's trim, read only)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'eidolon-film', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'eidolon-film')


def _open(p, mode='RGBA'):
    return Image.open(os.path.join(ROOT, p)).convert(mode)


def _duchess(cell):
    """One pose of the owner's painted Duchess (the crown terrace's sheet: four across, two down, each 384 x 512): 0-3 walking, 4 standing,
    5 head down (the butt), 6 leaping, 7 lying."""
    im = _open('art-source/crown-terrace/duchess.png')
    w, h = im.width // 4, im.height // 2
    x, y = (cell % 4) * w, (cell // 4) * h
    return _trim(im.crop((x, y, x + w, y + h)))


def _face():
    # (Gorm's face, the card's painting at its full size: the camera comes very close to it)
    im = _open('art-source/eidolons/dreamina-clean/gorm-card.jpg', 'RGB')
    return im.resize((1400, 1400), Image.LANCZOS)


def _glow_of(src):
    """The molten seams of a painting of Gorm: bright, orange-to-yellow pixels, softened a little, as a grey mask."""
    im = SOURCES[src]().convert('RGBA')
    a = np.asarray(im, dtype=np.float32) / 255.0
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    hot = np.clip((r - b - 0.35) * 3.0, 0, 1) * np.clip((r - 0.55) * 3.0, 0, 1) * np.clip((g - 0.18) * 3.0, 0, 1) * al
    mask = Image.fromarray((hot * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(1.2))
    return Image.merge('RGBA', (mask, mask, mask, Image.new('L', im.size, 255)))


SOURCES = {
    'gorm-figure': lambda: _trim(_open('src/art/eidolons/gorm-figure.webp')),
    'gorm-face': _face,
    'gorm-duchess-stand': lambda: _duchess(4),
    'gorm-duchess-butt': lambda: _duchess(5),
    'gorm-duchess-walk': lambda: _duchess(1),
    'gorm-duchess-lie': lambda: _duchess(7),
    'gorm-cavern': lambda: _open('src/art/cine/land-forge.webp', 'RGB'),
    'gorm-crypt': lambda: _open('src/art/cine/land-dungeon.webp', 'RGB'),
    'gorm-ruins': lambda: _open('src/art/cine/land-ruins.webp', 'RGB'),
    'gorm-sanctum': lambda: _open('src/art/hall/sanctum.png', 'RGB'),
    'gorm-golem': lambda: _trim(_open('src/art/cine/foe-stoneGolem.webp')),
}
SOURCES['gorm-figure-glow'] = lambda: _glow_of('gorm-figure')
SOURCES['gorm-face-glow'] = lambda: _glow_of('gorm-face')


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


if __name__ == '__main__':
    for k in SOURCES:
        print(k, art(k), size(k))
