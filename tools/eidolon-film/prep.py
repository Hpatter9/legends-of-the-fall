"""EIDOLON-FILM: the paintings the films are shot on, made ready for Blender once (into out/eidolon-film/art/): a figure cut out of a sheet
and trimmed to itself, and the stand-ins for paintings that do not exist yet (docs/notes/eidolon-film-art-prompts.md). Each is looked up
by name with `art(name)`; a painting delivered later under its stand-in's name in `src/art/eidolon-film/` is used in its place."""
import os
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'eidolon-film', 'art')
DELIVERED = os.path.join(ROOT, 'src', 'art', 'eidolon-film')


def _trim(im, pad=8):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _largest(im, step=4):
    """Keep only the largest connected shape in a cut-out (found on a grid `step` px apart; anything not joined to it, such as a
    neighbouring pose's hand reaching into the crop, is cleared)."""
    a = im.getchannel('A')
    w, h = a.width // step, a.height // step
    small = a.resize((w, h), Image.NEAREST).load()
    seen = [[0] * w for _ in range(h)]
    best, label = (0, 0), 0
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0][x0] or small[x0, y0] <= 8:
                continue
            label += 1
            stack, n = [(x0, y0)], 0
            seen[y0][x0] = label
            while stack:
                x, y = stack.pop()
                n += 1
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and small[nx, ny] > 8:
                        seen[ny][nx] = label
                        stack.append((nx, ny))
            if n > best[0]:
                best = (n, label)
    keep = Image.new('L', (w, h))
    kp = keep.load()
    for y in range(h):
        for x in range(w):
            if seen[y][x] == best[1]:
                kp[x, y] = 255
    keep = keep.resize(im.size, Image.NEAREST).filter(ImageFilter.MaxFilter(2 * step + 1))
    out = im.copy()
    out.putalpha(Image.composite(a, Image.new('L', im.size), keep))
    return out


def _gear(key, scale):
    """One painting of the game's gear atlas (`src/art/gear/gear-128.webp`, the cell its index names), trimmed and enlarged."""
    import json
    index = json.load(open(os.path.join(ROOT, 'src/art/gear/index.json')))
    n, cols = index['items'][key], index['cols']
    sheet = Image.open(os.path.join(ROOT, 'src/art/gear/gear-128.webp')).convert('RGBA')
    cell = sheet.crop(((n % cols) * 128, (n // cols) * 128, (n % cols) * 128 + 128, (n // cols) * 128 + 128))
    cell = _trim(cell, pad=2)
    return cell.resize((cell.width * scale, cell.height * scale), Image.LANCZOS)


def _summoner():
    # (the Summoner's sheet holds three poses side by side: the third, her hand raised, trimmed to her; the middle pose's outstretched hand
    #  reaches into its crop and is cleared)
    im = Image.open(os.path.join(ROOT, 'art-source/rookery-tower/summoner.png')).convert('RGBA')
    w = im.width // 3
    return _trim(_largest(im.crop((2 * w, 0, 3 * w, im.height))))


SOURCES = {
    'sanctum': lambda: Image.open(os.path.join(ROOT, 'src/art/hall/sanctum.png')).convert('RGB'),
    'summoner': _summoner,
    'askel': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/eidolons/askel-figure.webp')).convert('RGBA')),
    'askel-head': lambda: Image.open(os.path.join(ROOT, 'src/art/eidolons/askel-card.webp')).convert('RGB'),
    'autumn': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-autumn.webp')).convert('RGB'),
    'volcano': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-volcano.webp')).convert('RGB'),
    'ashmane': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/cine/foe-alphaWolf.webp')).convert('RGBA')),
    # (the Ember Heart: the piece's own painting in the game's gear atlas, `emberAmulet`, its 128 px cell enlarged)
    'ember-heart': lambda: _gear('emberAmulet', 4),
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
