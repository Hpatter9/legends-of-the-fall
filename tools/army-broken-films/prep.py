"""ARMY-BROKEN-FILMS: the pictures the films are shot on, made ready once (into out/army-broken-films/art/), each looked up by name with
`art(name)`; a painting delivered later under the same name in `src/art/army-broken-films/` is used in its place
(docs/notes/army-broken-films-art-prompts.md asks for them).

  land-<land>, vista-highlands   the land behind the warlord (the cine paintings; the highlands' vista for the Ogre Clans)
  foe-<boss>                     the warlord, trimmed to himself
  piece-<army>, fallen-<army>    the army's war-table piece, standing and toppled (the owner's paintings, as the War Room shows them)
  banner-<army>                  the army's banner: its cloth, trim and shape, with its crest cut from the shield on its piece
  table, map, candle             the war table, its parchment map and a candle (the War Room's own paintings)
"""
import math, os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'army-broken-films', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'army-broken-films')

import sys
sys.path.insert(0, HERE)
from armies import ARMIES


def _trim(im, pad=6):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _noise(w, h, scale, seed, octaves=4):
    """A smooth value noise 0 to 1 (fixed by its seed: the same picture every time)."""
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gw, gh = max(2, int(w / scale * 2 ** o) + 2), max(2, int(h / scale * 2 ** o) + 2)
        g = rng.random((gh, gw)).astype(np.float32)
        out += np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255 * amp
        tot += amp
        amp *= 0.5
    return out / tot


# ---- the banners ----------------------------------------------------------------------------------------------------------------------

BW, BH = 512, 1024
# (each shape's width to height: the nobori is the yokai's tall narrow standard)
ASPECT = {'nobori': 0.36, 'plate': 0.62}


def aspect(army):
    return ASPECT.get(ARMIES[army]['shape'], 0.5)


def _outline(shape, w, h, seed):
    """The banner's cut: a mask of the cloth (its foot torn, pointed or straight by its shape)."""
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    rng = np.random.default_rng(seed)
    if shape in ('ragged', 'tattered'):
        # (a swallowtail, its foot torn into tongues; the tattered one deeper, with holes)
        deep = 0.22 if shape == 'tattered' else 0.12
        pts = [(0, 0), (w, 0)]
        n = 14 if shape == 'tattered' else 9
        for i in range(n + 1):
            x = w * (1 - i / n)
            fork = 1 - abs(x / w - 0.5) * 2
            y = h * (1 - 0.16 * fork) - rng.random() * h * deep * (i % 2)
            pts.append((x, y))
        d.polygon(pts, fill=255)
        if shape == 'tattered':
            for _ in range(7):
                cx, cy, r = rng.random() * w, h * (0.45 + rng.random() * 0.45), 10 + rng.random() * 26
                d.ellipse((cx - r, cy - r * 1.6, cx + r, cy + r * 1.6), fill=0)
    elif shape == 'hide':
        # (a stretched hide: its sides bowed, its corners pulled out to the cords)
        pts = []
        for i in range(60):
            a = i / 60 * 2 * math.pi
            r = 1 + 0.06 * math.sin(a * 5 + 1) + 0.04 * math.sin(a * 9)
            pts.append((w / 2 + math.cos(a) * w * 0.47 * r, h / 2 + math.sin(a) * h * 0.47 * r))
        d.polygon(pts, fill=255)
        d.rectangle((0, 0, w, h * 0.12), fill=255)
    elif shape == 'leaf':
        d.polygon([(0, 0), (w, 0), (w, h * 0.72), (w / 2, h), (0, h * 0.72)], fill=255)
    elif shape == 'plate':
        d.polygon([(0, 0), (w, 0), (w, h * 0.8), (w / 2, h), (0, h * 0.8)], fill=255)
    else:
        d.rectangle((0, 0, w, h), fill=255)
    return m


def _crest(army, size):
    """The army's crest, cut from the shield on its war-table piece, in a soft round medallion `size` px across."""
    a = ARMIES[army]
    im = Image.open(os.path.join(ROOT, f'src/art/war-table/army-{army}.webp')).convert('RGBA')
    x0, y0, x1, y1 = a['crest']
    c = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
    s = size / max(c.size)
    c = c.resize((max(1, int(c.width * s * 1.0)), max(1, int(c.height * s))), Image.LANCZOS)
    return c


def _banner(army):
    a = ARMIES[army]
    asp = aspect(army)
    w, h = (int(BH * asp), BH)
    cloth = np.array(a['cloth'], np.float32)
    trim = np.array(a['trim'], np.float32)
    # (the weave: a fine cross-grain and a slow mottling; a plate is beaten iron instead)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    mott = _noise(w, h, 90, sum(map(ord, army)))
    if a['shape'] == 'plate':
        grain = _noise(w, h, 12, 7) * 0.5 + _noise(w, h, 40, 8) * 0.5
        base = cloth[None, None] * (0.6 + 0.8 * grain[..., None])
    else:
        weave = 0.92 + 0.08 * (np.sin(xx * 1.9) * np.sin(yy * 1.9))
        base = cloth[None, None] * (0.7 + 0.55 * mott[..., None]) * weave[..., None]
    # (darker at its edges, worn and dirtied)
    ex = np.minimum(xx, w - 1 - xx) / w
    edge = np.clip(ex * 6, 0, 1) ** 0.5
    base *= (0.65 + 0.35 * edge)[..., None]
    img = np.clip(base, 0, 1)
    pic = Image.fromarray((img * 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(pic)
    # (the trim: a band down each side and across the head, a gold stitch inside it; the labyrinth's a key pattern, the plate's rivets)
    tb = int(w * 0.07)
    tc = tuple(int(v * 255) for v in trim) + (255,)
    gold = (196, 156, 72, 255)
    d.rectangle((0, 0, w, tb * 1.6), fill=tc)
    d.rectangle((0, 0, tb, h), fill=tc)
    d.rectangle((w - tb, 0, w, h), fill=tc)
    if a['shape'] == 'plate':
        for y in range(int(tb * 2), h - 40, 46):
            for x in (tb // 2, w - tb // 2):
                d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(150, 120, 70, 255), outline=(40, 30, 20, 255))
    elif a['shape'] == 'square':
        step = tb
        for y in range(int(tb * 1.8), h, step):
            for x in (tb // 2, w - tb // 2):
                d.line([(x - step * 0.3, y), (x + step * 0.3, y), (x + step * 0.3, y + step * 0.5), (x - step * 0.1, y + step * 0.5)], fill=gold, width=3)
    else:
        d.line([(tb + 6, tb * 1.6 + 6), (tb + 6, h)], fill=gold, width=2)
        d.line([(w - tb - 6, tb * 1.6 + 6), (w - tb - 6, h)], fill=gold, width=2)
        d.line([(tb + 6, tb * 1.6 + 6), (w - tb - 6, tb * 1.6 + 6)], fill=gold, width=2)
    # (the crest in a ring of gold, a little dark round it so it reads)
    size = int(w * 0.74)
    cx, cy = w // 2, int(h * (0.3 if a['shape'] != 'nobori' else 0.24))
    shade = Image.new('L', (w, h), 0)
    ImageDraw.Draw(shade).ellipse((cx - size * 0.62, cy - size * 0.62, cx + size * 0.62, cy + size * 0.62), fill=120)
    shade = shade.filter(ImageFilter.GaussianBlur(18))
    dark = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    dark.putalpha(shade)
    pic.alpha_composite(dark)
    crest = _crest(army, size)
    ring = Image.new('L', crest.size, 0)
    rd = ImageDraw.Draw(ring)
    rd.ellipse((crest.width * 0.03, crest.height * 0.03, crest.width * 0.97, crest.height * 0.97), fill=255)
    ring = ring.filter(ImageFilter.GaussianBlur(6))
    crest.putalpha(ImageChops.multiply(crest.getchannel('A'), ring))
    pic.alpha_composite(crest, (cx - crest.width // 2, cy - crest.height // 2))
    if a['shape'] == 'nobori':
        # (the parade's standard: a red sun-disc under the crest)
        r = w * 0.3
        d2 = ImageDraw.Draw(pic)
        d2.ellipse((cx - r, h * 0.62 - r, cx + r, h * 0.62 + r), fill=(150, 18, 12, 255))
    pic.putalpha(_outline(a['shape'], w, h, 11 + len(army)))
    return pic


# ---- the sources ----------------------------------------------------------------------------------------------------------------------

def _src(rel, mode='RGBA'):
    return Image.open(os.path.join(ROOT, rel)).convert(mode)


def _source(name):
    if name.startswith('land-'):
        return _src(f'src/art/cine/{name}.webp', 'RGB')
    if name == 'vista-highlands':
        # (the highlands have no cine painting: their vista stands in until art-source/army-broken-films/land-highlands.png is painted)
        p = os.path.join(ROOT, 'art-source/army-broken-films/land-highlands.png')
        return Image.open(p).convert('RGB') if os.path.exists(p) else _src('src/art/vista/highlands.webp', 'RGB')
    if name.startswith('foe-'):
        return _trim(_src(f'src/art/cine/{name}.webp'))
    if name.startswith('piece-'):
        return _src(f'src/art/war-table/army-{name[6:]}.webp')
    if name.startswith('fallen-'):
        return _src(f'src/art/war-table/{name}.webp')
    if name.startswith('banner-'):
        # (the painted banners, once delivered: three sheets of three, 512 x 1024 cells in the armies' order, docs/notes/army-broken-films-art-prompts.md)
        from armies import ORDER
        k = ORDER.index(name[7:])
        sheet = os.path.join(ROOT, f'art-source/army-broken-films/banners-{k // 3 + 1}.png')
        if os.path.exists(sheet):
            im = Image.open(sheet).convert('RGBA')
            cw = im.width // 3
            return im.crop(((k % 3) * cw, 0, (k % 3 + 1) * cw, im.height))
        return _banner(name[7:])
    if name == 'table':
        im = _src('art-source/war-table/table.png', 'RGB')
        return im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    if name == 'map':
        return _src('src/art/war-table/map.webp')
    if name == 'candle':
        return _src('src/art/war-table/candle.webp')
    if name.startswith('keep'):
        return _src(f'src/art/war-table/{name}.webp')
    raise KeyError(name)


def art(name):
    """The path of a picture ready for Blender: the delivered painting if there is one, else made from the game's own art."""
    for ext in ('png', 'webp'):
        p = os.path.join(DELIVERED, f'{name}.{ext}')
        if os.path.exists(p):
            return p
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'{name}.png')
    if not os.path.exists(p):
        _source(name).save(p)
    return p


def size(name):
    return Image.open(art(name)).size


if __name__ == '__main__':
    # (a look at the nine banners side by side: python3 tools/army-broken-films/prep.py <out.jpg>)
    from armies import ORDER
    ims = [Image.open(art(f'banner-{a}')) for a in ORDER]
    H = 480
    ims = [i.resize((int(i.width * H / i.height), H)) for i in ims]
    out = Image.new('RGB', (sum(i.width for i in ims) + 10 * len(ims), H), (90, 90, 90))
    x = 0
    for i in ims:
        out.paste(i, (x, 0), i)
        x += i.width + 10
    out.save(sys.argv[1])
