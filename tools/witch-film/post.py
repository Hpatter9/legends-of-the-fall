"""WITCH-FILM (docs/notes/witch-film.md): finishes one of the Frost Witch's films from its rendered frames (film.py beside this), with
Nivra's cold finish (`../eidolon-film/nivra/post.py`, copied here so the two can change apart; her films and the Witch's share winter):
- the grade is cold: the colour drawn towards grey, the shadows lifted to a deep blue, a blue halation round everything bright, a
  vignette that sinks to midnight blue, a fine grain;
- frost creeps in from the frame's edges as the script's `frost` rises;
- each cut passes through a pale breath of haze, with a hit in the sound; the one hard moment a film (`crack`) is a white flash;
- the titles are thin and ice-white, swept in by frost; names frost in letter by letter; a spoken line has its speaker's face in a ring
  of frost beside it;
- the music thinned to its high strings with a long, cold echo, drawn down just before the hard moment;
- H.264 in MP4 with faststart. Frames rendered smaller than 720 x 1280 (a quick pass) are scaled up first.

Run: python3 tools/witch-film/post.py <film> <frames dir> <out dir>      (pip install numpy pillow fonttools brotli; ffmpeg)
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from script import FACES, FILMS

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
spec = FILMS[FILM]

# (the words kept inside what a narrow phone shows: the films fill the screen, so a 360 x 780 phone loses about a tenth of the width at
# each side; everything is laid within the middle three quarters)
SAFE_W = 0.66
SAFE_X = 70
ICE = (232, 242, 255)
PALE = (166, 204, 240)
GLOW = (110, 170, 255)
HAZE = np.array([0.80, 0.88, 0.97], dtype=np.float32)
MIDNIGHT = np.array([0.012, 0.024, 0.05], dtype=np.float32)


# ---- the game's faces, made into TrueType once (the game ships them as WOFF2; the same files the shared kit makes) -------------------

def face(family, weight, style='normal'):
    src = os.path.join(ROOT, f'node_modules/@fontsource/{family}/files/{family}-latin-{weight}-{style}.woff2')
    dst = os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{family}-{weight}-{style}.ttf')
    if not os.path.exists(dst):
        from fontTools.ttLib import TTFont
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        f = TTFont(src)
        f.flavor = None
        f.save(dst)
    return dst


DISPLAY = face('cinzel-decorative', 900)
DISPLAY_LIGHT = face('cinzel-decorative', 700)
BOOK = face('im-fell-english', 400, 'italic') if os.path.exists(os.path.join(ROOT, 'node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2')) else face('alegreya-sans', 400, 'italic')
SANS = face('alegreya-sans', 700)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def track(points, t):
    """A value along (time, value) points, eased between them."""
    if t <= points[0][0]:
        return points[0][1]
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        if t <= t1:
            k = clamp((t - t0) / max(1e-6, t1 - t0))
            k = k * k * (3 - 2 * k)
            return v0 + (v1 - v0) * k
    return points[-1][1]


# ---- the frost at the frame's edges ---------------------------------------------------------------------------------------------------

_frost = {}


def frost_tex(w, h):
    """Frost as it grows on a cold pane: feathered stems from the frame's edges inwards, each branching at sixty degrees, the branches
    shorter as they go; a fine haze of rime under them. Made once a size, the same every run. Returns (feathers, haze, depth), each
    0 to 1: depth is how far in from the nearest edge (0 at the edge, 1 at the middle)."""
    if (w, h) in _frost:
        return _frost[(w, h)]
    rng = np.random.default_rng(1207)
    img = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(img)
    s = w / 720

    def feather(x, y, ang, length, width, depth):
        steps = int(length / (5 * s))
        for i in range(steps):
            nx = x + math.cos(ang) * 5 * s
            ny = y + math.sin(ang) * 5 * s
            fade = int(255 * (1 - i / max(1, steps)) ** 0.6)
            d.line([(x, y), (nx, ny)], fill=fade, width=max(1, int(width)))
            if depth < 2 and i % 2 == 1:
                for side in (-1, 1):
                    if rng.random() < 0.8:
                        feather(nx, ny, ang + side * math.radians(60 + rng.normal(0, 6)), length * (1 - i / steps) * 0.42, max(1, width - 1), depth + 1)
            ang += rng.normal(0, 0.05)
            x, y = nx, ny

    for _ in range(int(150 * (w + h) / 2000)):
        side = rng.integers(4)
        if side == 0:
            x, y, ang = rng.random() * w, 0.0, math.pi / 2
        elif side == 1:
            x, y, ang = rng.random() * w, float(h), -math.pi / 2
        elif side == 2:
            x, y, ang = 0.0, rng.random() * h, 0.0
        else:
            x, y, ang = float(w), rng.random() * h, math.pi
        feather(x, y, ang + rng.normal(0, 0.45), (60 + rng.random() * 220) * s, 2 if rng.random() < 0.3 else 1, 0)
    feathers = np.asarray(img.filter(ImageFilter.GaussianBlur(0.5 * s)), dtype=np.float32) / 255.0
    noise = rng.random((h // 8 + 1, w // 8 + 1)).astype(np.float32)
    haze = np.asarray(Image.fromarray((noise * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(10 * s)), dtype=np.float32) / 255.0
    speck = (rng.random((h, w)) > 0.985).astype(np.float32) * 0.7
    haze = np.clip(haze * 0.8 + speck, 0, 1)
    # (how far in from the nearest edge; and a broad, slow noise that makes the frost's inner edge ragged: far in here, hardly at all there)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    depth = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (w / 2)
    broad = rng.random((h // 90 + 2, w // 90 + 2)).astype(np.float32)
    broad = np.asarray(Image.fromarray((broad * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(20 * s)), dtype=np.float32) / 255.0
    depth = depth / (0.25 + 1.5 * broad)
    _frost[(w, h)] = (feathers, haze, np.clip(depth, 0, 1))
    return _frost[(w, h)]


def lay_frost(a, amount):
    if amount <= 0:
        return a
    h, w, _ = a.shape
    feathers, haze, depth = frost_tex(w, h)
    reach = amount * 0.36
    # (its inner edge ragged: some places it has crept far in, others hardly at all)
    shown = np.clip((reach - depth) / (0.35 * reach + 0.01), 0, 1) ** 1.5
    rim = np.clip(1 - depth / max(1e-3, reach * 0.6), 0, 1) ** 2.5
    alpha = shown * np.clip(feathers * 0.85 + haze * 0.2 * rim + rim * 0.06, 0, 0.92)
    col = np.array([0.86, 0.94, 1.0], dtype=np.float32)
    return a * (1 - alpha[..., None]) + col * alpha[..., None]


# ---- the grade ------------------------------------------------------------------------------------------------------------------------

_vig = {}


def grade(im, f):
    a = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = a.shape
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # (a blue halation: the bright parts, blurred wide, tinted blue, laid back)
    bright = np.clip((luma - 0.45) / 0.55, 0, 1)[..., None] * a
    small = Image.fromarray((bright * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    glow = np.zeros_like(a)
    for r, k in ((2, 0.5), (8, 0.45), (22, 0.4)):
        g = small.filter(ImageFilter.GaussianBlur(r)).resize((w, h), Image.BILINEAR)
        glow += np.asarray(g, dtype=np.float32) / 255.0 * k
    a = a + glow * np.array([0.62, 0.82, 1.15], dtype=np.float32) * 0.85
    # (a soft shoulder)
    a = (1 - np.exp(-a * 1.1)) / (1 - math.exp(-1.1))
    # (the cold: a quarter of the colour drawn out, the shadows lifted to deep blue, the lights to blue-white)
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    a = a * 0.75 + luma[..., None] * 0.25
    lo = np.clip(1 - luma / 0.35, 0, 1)[..., None]
    hi = np.clip((luma - 0.55) / 0.45, 0, 1)[..., None]
    a = a + lo * np.array([0.010, 0.022, 0.048], dtype=np.float32)
    a = a * (1 - hi * 0.18) + hi * 0.18 * np.array([0.9, 0.96, 1.0], dtype=np.float32) * luma[..., None]
    a[..., 0] *= 0.94
    a[..., 2] = a[..., 2] * 1.04 + 0.01
    # (the vignette sinking to midnight blue, not black)
    if (w, h) not in _vig:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = ((xx - w / 2) / (w * 0.66)) ** 2 + ((yy - h / 2) / (h * 0.62)) ** 2
        _vig[(w, h)] = (0.5 * np.clip(d, 0, 1) ** 1.5)[..., None]
    v = _vig[(w, h)]
    a = a * (1 - v) + MIDNIGHT * v
    # (a fine grain, slighter than the fire's)
    rng = np.random.default_rng(f * 7919 + 29)
    a += rng.standard_normal((h, w, 1)).astype(np.float32) * 0.008
    return np.clip(a, 0, 1)


# ---- the captions ---------------------------------------------------------------------------------------------------------------------

def spaced_width(d, text, font, spacing):
    return sum(d.textlength(c, font=font) for c in text) + spacing * (len(text) - 1)


def spaced(draw, xy, text, font, fill, spacing):
    x = xy[0] - spaced_width(draw, text, font, spacing) / 2
    spots = []
    for c in text:
        draw.text((x, xy[1]), c, font=font, fill=fill, anchor='lm')
        cw = draw.textlength(c, font=font)
        spots.append((x, cw))
        x += cw + spacing
    return spots


def iced(layer, blur, colour, strength):
    """A blue glow behind a layer of words: the words' own shape, blurred and tinted."""
    a = layer.getchannel('A').filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(min(255, v * strength)))
    g = Image.new('RGBA', layer.size, colour + (0,))
    g.putalpha(a)
    g.alpha_composite(layer)
    return g


def band(w, h, top, bottom, s, strength=170):
    """A soft band of deep blue night behind words, so they read over the ice's whites."""
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rectangle([0, top, w, bottom], fill=strength)
    m = m.filter(ImageFilter.GaussianBlur(30 * s))
    b = Image.new('RGBA', (w, h), (4, 10, 24, 0))
    b.putalpha(m)
    return b


_faces = {}


def medallion(key, size):
    """A speaker's face in a ring of frost: the face cut round, a pale ring, a few glints of ice on it."""
    if (key, size) in _faces:
        return _faces[(key, size)]
    path, box = FACES[key]
    im = Image.open(os.path.join(ROOT, path)).convert('RGBA').crop(box).resize((size, size), Image.LANCZOS)
    # (the face cooled a little, to sit in the film)
    r, g, b, al = im.split()
    im = Image.merge('RGBA', (r.point(lambda v: int(v * 0.9)), g.point(lambda v: int(v * 0.96)), b.point(lambda v: min(255, int(v * 1.06 + 8))), al))
    pad = size // 4
    out = Image.new('RGBA', (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
    bg = Image.new('RGBA', (size, size), (10, 20, 38, 255))
    bg.alpha_composite(im)
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    out.paste(bg, (pad, pad), mask)
    ring = Image.new('RGBA', out.size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    c = out.size[0] / 2
    r0 = size / 2
    rd.ellipse([c - r0 - 2, c - r0 - 2, c + r0 + 2, c + r0 + 2], outline=ICE + (255,), width=max(2, size // 40))
    for i in range(9):
        ang = i * 2 * math.pi / 9 + 0.3
        x, y = c + math.cos(ang) * (r0 + 2), c + math.sin(ang) * (r0 + 2)
        ln = size * (0.05 + 0.04 * (i % 3))
        for k in range(3):
            a2 = ang + (k - 1) * math.radians(35)
            rd.line([(x, y), (x + math.cos(a2) * ln, y + math.sin(a2) * ln)], fill=ICE + (230,), width=1)
    ring = iced(ring, size / 18, GLOW, 2.2)
    out.alpha_composite(ring)
    _faces[(key, size)] = out
    return out


def wrap(d, text, font, width):
    lines, cur = [], ''
    for word in text.split():
        t = f'{cur} {word}'.strip()
        if d.textlength(t, font=font) > width and cur:
            lines.append(cur)
            cur = word
        else:
            cur = t
    lines.append(cur)
    return lines


def caption_layer(w, h, cap, t):
    s0, e0, kind, text, small, who = cap
    k = clamp(min((t - s0) / 0.9, (e0 - t) / 0.7))
    age = t - s0
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    s = w / 720
    sink = age * 3.0 * s
    if kind == 'title':
        y = h * 0.40 + sink
        size = 46 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        # (fitted with a margin inside what the narrowest phone shows, and centred)
        while size > 20 * s and spaced_width(d, text.upper(), f, 10 * s) > w * (SAFE_W - 0.06):
            size -= 2 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        layer.alpha_composite(band(w, h, y - 110 * s, y + 80 * s, s, 150))
        words = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        wd = ImageDraw.Draw(words)
        spots = spaced(wd, (w / 2, y), text.upper(), f, (250, 252, 255, 255), 10 * s)
        fs = ImageFont.truetype(SANS, int(20 * s))
        spaced(wd, (w / 2, y - 62 * s), small.upper(), fs, PALE + (220,), 9 * s)
        # (thin rules each side of the small line, like a crack in a pane)
        left, right = spots[0][0], spots[-1][0] + spots[-1][1]
        wd.line([(left, y + 44 * s), (right, y + 44 * s)], fill=PALE + (150,), width=1)
        words = iced(words, 8 * s, GLOW, 2.2)
        # (swept in from the left by a bright edge of frost)
        sweep = clamp(age / 0.8)
        sweep = 1 - (1 - sweep) ** 2
        edge = left - 40 * s + (right - left + 80 * s) * sweep
        mask = Image.new('L', (w, h), 0)
        md = ImageDraw.Draw(mask)
        md.rectangle([0, 0, max(0, edge - 30 * s), h], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(14 * s))
        words.putalpha(Image.fromarray((np.asarray(words.getchannel('A'), dtype=np.float32) * np.asarray(mask, dtype=np.float32) / 255).astype(np.uint8)))
        layer.alpha_composite(words)
        if sweep < 1:
            glint = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            gd = ImageDraw.Draw(glint)
            gd.line([(edge - 30 * s, y - 80 * s), (edge - 30 * s, y + 56 * s)], fill=(255, 255, 255, int(230 * (1 - sweep))), width=max(1, int(2 * s)))
            layer.alpha_composite(iced(glint, 10 * s, GLOW, 2.5))
    elif kind == 'name':
        y = h * 0.76 + sink
        size = 112 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        while size > 30 * s and spaced_width(d, text.upper(), f, 22 * s) > w * SAFE_W:
            size -= 4 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        words = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        wd = ImageDraw.Draw(words)
        # (each letter frosts in on its own, one after another, from a white bloom to its settled ice)
        x = w / 2 - spaced_width(wd, text.upper(), f, 22 * s) / 2
        for i, c in enumerate(text.upper()):
            ki = clamp((age - i * 0.13) / 0.5)
            if ki > 0:
                bloom = 1 - ki
                col = tuple(int(ICE[j] + (255 - ICE[j]) * bloom) for j in range(3))
                wd.text((x, y), c, font=f, fill=col + (int(255 * ki),), anchor='lm')
            x += wd.textlength(c, font=f) + 22 * s
        # (cooler at its foot: a gradient down the letters)
        grad = np.linspace(1.0, 0.72, h, dtype=np.float32)[:, None]
        arr = np.asarray(words, dtype=np.float32)
        arr[..., 0] *= np.clip(grad + (1 - grad) * 0.0, 0, 1)
        arr[..., 1] *= np.clip(grad + (1 - grad) * 0.55, 0, 1)
        words = Image.fromarray(arr.astype(np.uint8), 'RGBA')
        small_size = 26 * s
        fs = ImageFont.truetype(DISPLAY_LIGHT, int(small_size))
        while small_size > 14 * s and spaced_width(wd, small.upper(), fs, 8 * s) > w * SAFE_W:
            small_size -= 2 * s
            fs = ImageFont.truetype(DISPLAY_LIGHT, int(small_size))
        ks = clamp((age - 0.5) / 0.8)
        spaced(ImageDraw.Draw(words), (w / 2, y + 80 * s), small.upper(), fs, PALE + (int(235 * ks),), 8 * s)
        layer.alpha_composite(band(w, h, y - 70 * s, y + 110 * s, s, 120))
        layer.alpha_composite(iced(words, 14 * s, GLOW, 1.8))
    elif kind == 'quote':
        y = h * 0.80 + sink
        f = ImageFont.truetype(BOOK, int(34 * s))
        size = int(104 * s)
        md = medallion(who, size)
        textx = SAFE_X * s + 40 * s + md.size[0] - size * 0.15
        lines = wrap(d, f'\u201c{text}\u201d', f, w - textx - SAFE_X * s - 30 * s)
        lh = 44 * s
        top = y - len(lines) * lh / 2
        layer.alpha_composite(band(w, h, top - 70 * s, top + len(lines) * lh + 70 * s, s))
        words = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        wd = ImageDraw.Draw(words)
        for i, line in enumerate(lines):
            wd.text((textx, top + i * lh + lh / 2), line, font=f, fill=ICE + (255,), anchor='lm')
        fs = ImageFont.truetype(SANS, int(19 * s))
        wd.text((textx, top + len(lines) * lh + 18 * s), small.upper(), font=fs, fill=PALE + (220,), anchor='lm')
        layer.alpha_composite(iced(words, 6 * s, GLOW, 1.0))
        my = int(top + len(lines) * lh / 2 + 8 * s - md.size[1] / 2)
        layer.alpha_composite(md, (int(SAFE_X * s + 28 * s - size * 0.25 + 12 * s), my))
    else:
        y = h * 0.80 + sink
        f = ImageFont.truetype(BOOK, int(40 * s))
        lines = wrap(d, text, f, w * SAFE_W)
        lh = 50 * s
        top = y - len(lines) * lh / 2
        layer.alpha_composite(band(w, h, top - 60 * s, top + len(lines) * lh + 60 * s, s))
        words = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        wd = ImageDraw.Draw(words)
        for i, line in enumerate(lines):
            wd.text((w / 2, top + i * lh + lh / 2), line, font=f, fill=ICE + (255,), anchor='mm')
        layer.alpha_composite(iced(words, 7 * s, GLOW, 1.1))
    alpha = layer.getchannel('A').point(lambda v: int(v * k))
    layer.putalpha(alpha)
    return layer


# ---- the film -------------------------------------------------------------------------------------------------------------------------

def main():
    src = os.path.join(FRAMES, FILM)
    frames = sorted(f for f in os.listdir(src) if f.startswith('f') and f.endswith('.png'))
    n = len(frames)
    total = n / FPS
    dst = os.path.join(OUT, FILM + '-graded')
    os.makedirs(dst, exist_ok=True)
    # (first the render's own noise smoothed over neighbouring frames: the cheap shots take few samples, and the camera moves slowly)
    clean = os.path.join(OUT, FILM + '-clean')
    os.makedirs(clean, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(src, 'f%04d.png'), '-vf', 'hqdn3d=2.5:2:5:4,scale=720:1280:flags=lanczos',
                    '-start_number', '0', os.path.join(clean, 'f%04d.png')], check=True)
    crack = spec['crack']
    for i, name in enumerate(frames):
        t = i / FPS
        im = Image.open(os.path.join(clean, name)).convert('RGB')
        a = grade(im, i)
        a = lay_frost(a, track(spec['frost'], t))
        # (each cut passes through a pale breath of haze, four frames each side)
        for c in spec['cuts']:
            k = clamp(1 - abs(t - c) / (4 / FPS))
            if k > 0:
                soft = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6 * k * a.shape[1] / 720)), dtype=np.float32) / 255
                a = soft * (1 - 0.72 * k) + HAZE * 0.72 * k
        # (the one crack: a white flash, gone in a breath)
        if t >= crack:
            fl = math.exp(-(t - crack) / 0.09) * 0.85
            a = a + (1 - a) * fl
        # (in from the dark and out to it: midnight blue, not black)
        fade = min(clamp(t / 0.9), clamp((total - t) / 1.1))
        a = a * fade + MIDNIGHT * (1 - fade)
        out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
        for cap in spec['captions']:
            if cap[0] <= t <= cap[1]:
                out.alpha_composite(caption_layer(out.width, out.height, cap, t))
        out.convert('RGB').save(os.path.join(dst, name))
        if i % 48 == 0:
            print('graded', i, '/', n, flush=True)
    sound = mix(total)
    encode(dst, sound)


# (the music, cold: its body and bass cut away so the high strings are left, a long echo as in a frozen hall)
MUSIC_COLD = 'highpass=f=420:poles=2,highpass=f=420:poles=2,lowpass=f=8000,aecho=0.8:0.82:110|230|410|700:0.32|0.24|0.17|0.1,treble=g=2:f=5000'


def mix(total):
    """The sound: the music, cold and low, drawn down to nothing in the breath before the crack and let back in slowly after; the cues
    laid at their times."""
    music, start, vol = spec['music']
    c = spec['crack']
    duck = f"if(lt(t\\,{c - 0.05:.2f})\\,1-0.94*clip((t-{c - 1.9:.2f})/1.5\\,0\\,1)\\,0.06+0.94*clip((t-{c + 0.9:.2f})/2.2\\,0\\,1))"
    inputs = ['-ss', str(start), '-t', f'{total:.3f}', '-i', os.path.join(ROOT, 'src/audio', music)]
    filters = [f"[0:a]{MUSIC_COLD},volume={vol},volume='{duck}':eval=frame,afade=t=in:d=1.6,afade=t=out:st={max(0, total - 1.8):.2f}:d=1.8[m]"]
    labels = ['[m]']
    for i, (at, cue, v) in enumerate(spec['sounds'], start=1):
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        # (every cue but the crack itself a little far off: its own short cold echo)
        tail = '' if 'Crack' in cue else ',aecho=0.8:0.6:90|200:0.25|0.15'
        filters.append(f'[{i}:a]volume={v}{tail},adelay={ms}|{ms}[s{i}]')
        labels.append(f'[s{i}]')
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,atrim=0:{total:.3f},alimiter=limit=0.9[a]")
    out = os.path.join(OUT, FILM + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


def encode(frames, sound):
    pattern = os.path.join(frames, 'f%04d.png')
    mp4 = os.path.join(OUT, FILM + '.mp4')
    # (one encoding, H.264: a constant quality with a ceiling on the rate, so a film of about sixteen seconds stays under three megabytes)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', pattern, '-i', sound, '-c:v', 'libx264', '-preset', 'slow',
                    '-crf', '25', '-maxrate', '1350k', '-bufsize', '2700k', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'grain',
                    '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', '-shortest', mp4], check=True)
    print(mp4, round(os.path.getsize(mp4) / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
