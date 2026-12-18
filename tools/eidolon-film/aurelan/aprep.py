"""EIDOLON-FILM, Aurelan (docs/notes/eidolon-film-aurelan.md): the paintings Aurelan's films are shot on, made ready for Blender once (into
out/eidolon-film/aurelan-art/). The shared kit's `prep.py` is read for its trimming, never changed. A painting delivered later under a
stand-in's name in `src/art/eidolon-film/aurelan/` (docs/notes/eidolon-film-aurelan-art-prompts.md) is used in its place.

The game has no painting of the Rookery at dawn or of the Dawn Hill, so the nearest ones are re-lit here: the Rookery's hall (its green
glass and banners turned to dawn gold and rose, its shadows lifted) and the moonlit plains (the night turned to the grey-blue hour before
sunrise, warm along the eastern hills). The petals and feathers that drift through the light are small painted cards made here.
"""
import colorsys, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from prep import _trim  # (the shared kit's trim, read only)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'eidolon-film', 'aurelan-art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'eidolon-film', 'aurelan')


def _rgba(path):
    return Image.open(os.path.join(ROOT, path)).convert('RGBA')


def _hall_dawn():
    """The Rookery's hall (src/art/hall/sanctum.png) at dawn: its greens turned to gold and its teal to rose, its shadows lifted warm."""
    im = Image.open(os.path.join(ROOT, 'src/art/hall/sanctum.png')).convert('RGB')
    a = np.asarray(im, dtype=np.float32) / 255.0
    hsv = np.asarray(im.convert('HSV'), dtype=np.float32) / 255.0
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    # (its glass and banners are teal-green, about 0.38 to 0.66 of the wheel: swung to gold, about 0.1, the deepest to rose; the shift
    #  fades out at the band's edges so nothing tears)
    band = np.clip((0.21 - np.abs(h - 0.46)) / 0.06, 0, 1)
    target = 0.1 - 0.12 * np.clip((h - 0.5) / 0.15, 0, 1)
    h2 = (h * (1 - band) + (target % 1.0) * band) % 1.0
    s2 = s * (1 - 0.2 * band)
    v2 = np.clip(v * (1 + 0.3 * band), 0, 1)
    hsv2 = np.stack([h2, s2, v2], -1)
    out = np.asarray(Image.fromarray((hsv2 * 255).astype(np.uint8), 'HSV').convert('RGB'), dtype=np.float32) / 255.0
    # (the shadows lifted and warmed: never dark)
    lum = out @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    lift = (1 - lum)[..., None] * np.array([0.10, 0.065, 0.035], dtype=np.float32)
    out = np.clip(out * np.array([1.06, 1.0, 0.9], dtype=np.float32) + lift, 0, 1)
    return Image.fromarray((out * 255).astype(np.uint8))


def _hill(dawn=False):
    """The plains (src/art/cine/land-plains.webp), a moonlit hill, as the Dawn Hill: the moon healed over with the sky beside it; then
    either the hour before sunrise (blue-grey, the grass cool, a warm band low along the eastern hills) or the sun up (`dawn`: everything
    washed in gold, the sky's clouds lit rose from below)."""
    im = Image.open(os.path.join(ROOT, 'src/art/cine/land-plains.webp')).convert('RGB')
    w, h = im.size
    a = np.asarray(im, dtype=np.float32) / 255.0
    yy = (np.arange(h, dtype=np.float32) / h)[:, None, None]
    xx = (np.arange(w, dtype=np.float32) / w)[None, :, None]
    m = Image.new('L', (w, h))
    ImageDraw.Draw(m).ellipse((int(w * 0.57), int(h * 0.095), int(w * 0.71), int(h * 0.19)), fill=255)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(22)), dtype=np.float32)[..., None] / 255.0
    sky = np.roll(np.asarray(im.filter(ImageFilter.GaussianBlur(30)), dtype=np.float32) / 255.0, -int(w * 0.2), axis=1)
    a = a * (1 - m) + sky * m
    horizon = np.exp(-((yy - 0.27) / 0.07) ** 2) * np.exp(-((xx - 0.55) / 0.5) ** 2)
    if not dawn:
        out = a * np.array([0.8, 0.9, 1.12], dtype=np.float32) + horizon * np.array([0.5, 0.28, 0.1], dtype=np.float32)
        out = out * 1.1 + np.array([0.04, 0.045, 0.06], dtype=np.float32)
    else:
        lum = a @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        gold = np.stack([lum * 1.25 + 0.08, lum * 0.98 + 0.04, lum * 0.6], -1)
        sky_k = np.clip((0.33 - yy) / 0.2, 0, 1)
        rose = np.stack([lum * 1.15 + 0.12, lum * 0.78 + 0.06, lum * 0.72 + 0.05], -1)
        out = gold * (1 - sky_k) + rose * sky_k + horizon * np.array([0.9, 0.6, 0.25], dtype=np.float32)
        out = out * 0.85 + a * 0.25
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def _petal(seed=0):
    """A rose-gold petal, painted small: a soft teardrop, darker at its foot, a pale vein, a gold flush at its tip."""
    S = 128
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    a = np.zeros((S, S, 4), dtype=np.float32)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S
    u = (xx - 0.5) * 2
    v = yy
    half = 0.55 * np.sin(np.clip(v, 0, 1) * math.pi) ** 0.8 * (0.6 + 0.4 * v)
    inside = np.clip((half - np.abs(u)) * 12, 0, 1) * (v > 0.04) * (v < 0.98)
    base = np.array([0.94, 0.55, 0.52]) if seed % 2 == 0 else np.array([0.98, 0.78, 0.48])
    tip = np.array([1.0, 0.88, 0.62])
    col = base[None, None] * (1 - v[..., None]) + tip[None, None] * v[..., None]
    col *= (0.82 + 0.18 * (1 - np.abs(u))[..., None])
    vein = np.exp(-(u / 0.04) ** 2) * 0.15
    col = np.clip(col + vein[..., None], 0, 1)
    a[..., :3] = col
    a[..., 3] = inside
    return Image.fromarray((a * 255).astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(0.6))


def _feather():
    """A small gold-white feather, painted: a curved shaft, soft vanes of fine barbs either side, the tip lifted."""
    W, H = 96, 256
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(140):
        t = i / 139
        y = H * 0.94 - t * H * 0.88
        x = W / 2 + math.sin(t * 2.2) * 6
        half = (W * 0.42) * math.sin(min(1, t * 1.15) * math.pi) ** 0.7 * (0.35 if t < 0.12 else 1)
        shade = int(215 + 40 * t)
        for side in (-1, 1):
            # (each barb a fine line curving towards the tip)
            x2 = x + side * half
            y2 = y - half * 0.45
            c = (255, int(236 + 14 * t), int(196 + 30 * t), int(110 + 80 * (1 - abs(0.5 - t))))
            d.line([(x, y), (x2, y2)], fill=c, width=2)
    for i in range(120):
        t = i / 119
        d.ellipse((W / 2 + math.sin(t * 2.2) * 6 - 1.3, H * 0.97 - t * H * 0.9 - 1.3, W / 2 + math.sin(t * 2.2) * 6 + 1.3, H * 0.97 - t * H * 0.9 + 1.3), fill=(255, 238, 200, 255))
    return im.filter(ImageFilter.GaussianBlur(0.5))


SOURCES = {
    'hall': _hall_dawn,
    'hill': _hill,
    'hill-dawn': lambda: _hill(True),
    'aurelan': lambda: _trim(_rgba('src/art/eidolons/aurelan-figure.webp')),
    'gwen': lambda: _trim(_rgba('art-source/eidolons/givers/gwen-tallow.png')),
    'kwame': lambda: _trim(_rgba('src/art/heroes/knight-portrait.webp')),
    'petal0': lambda: _petal(0),
    'petal1': lambda: _petal(1),
    'feather': _feather,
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


if __name__ == '__main__':
    for k in SOURCES:
        print(art(k), size(k))
