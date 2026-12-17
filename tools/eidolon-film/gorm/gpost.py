"""EIDOLON-FILM-Gorm: finishes one of Gorm's films from its rendered frames (gfilm.py), in its own look, not Askel's:
- the grade: earth (umber in the shadows, amber in the lights, the greens and blues let down a little), a firmer curve, a warm glow round
  what is bright, a vignette heavier above and below, a coarse grain and the odd fleck of film dust; at each cut a hard drop to black for two
  frames (a door shutting, not a dip);
- the titles carved in stone: the game's display face filled with a grained grey stone, bevelled (lit from above-left), and stamped in with a
  jolt and a puff of dust rather than drifting up; Gorm's name the same, its epithet glowing ember under it; the lines in the book face on a
  rough slab of shadow;
- the sound: the game's music in segments, the deeper ones under a low-pass, slow heavy drums from the cues, and the quakes' and stones'
  cues at their moments;
- one encoding: H.264 in MP4 (`faststart`), held under about three megabytes.

Run: python3 tools/eidolon-film/gorm/gpost.py <film> <frames dir> <out dir>
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gscript import FILMS

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
spec = FILMS[FILM]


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
BOOK = face('im-fell-english', 400, 'italic')
SANS = face('alegreya-sans', 700)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


# ---- the grade: earth --------------------------------------------------------------------------------------------------------------

def grade(im, f):
    a = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = a.shape
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # (a warm glow round the bright: the torches, the seams, the eyes)
    bright = np.clip((luma - 0.5) / 0.5, 0, 1)[..., None] * a * np.array([1.0, 0.8, 0.55], dtype=np.float32)
    small = Image.fromarray((np.clip(bright, 0, 1) * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    glow = np.zeros_like(a)
    for r, k in ((4, 0.6), (14, 0.45), (30, 0.3)):
        glow += np.asarray(small.filter(ImageFilter.GaussianBlur(r)).resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0 * k
    a = a + glow * 0.85
    # (the greens and blues let down a little: an earthen world)
    grey = (a @ np.array([0.3, 0.59, 0.11], dtype=np.float32))[..., None]
    a = grey + (a - grey) * np.array([0.92, 0.82, 0.74], dtype=np.float32)
    # (a firmer curve: shadows held down, a soft shoulder)
    a = np.clip(a, 0, None)
    a = a ** 1.08
    a = 1 - np.exp(-a * 1.35)
    a = a / (1 - math.exp(-1.35))
    # (split: umber in the shadows, amber in the lights)
    l = (a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    shadow = np.array([0.055, 0.035, 0.02], dtype=np.float32)
    light = np.array([1.0, 0.94, 0.82], dtype=np.float32)
    a = a * (light * l + (1 - l)) + shadow * (1 - l) ** 3
    # (the vignette, heavier above and below, as if seen from under a ledge)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = ((xx - w / 2) / (w * 0.7)) ** 2 + ((yy - h * 0.52) / (h * 0.5)) ** 2
    a *= (1 - 0.62 * np.clip(d, 0, 1) ** 1.25)[..., None]
    # (a coarse grain, the same for a frame every time, and now and then a fleck of film dust)
    rng = np.random.default_rng(f * 7919 + 101)
    g = rng.standard_normal((h // 2, w // 2)).astype(np.float32)
    g = np.asarray(Image.fromarray(((g * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0 - 0.5
    a += g[..., None] * 0.05
    out = np.clip(a, 0, 1)
    if rng.random() < 0.35:
        im2 = Image.fromarray((out * 255).astype(np.uint8))
        d2 = ImageDraw.Draw(im2)
        for _ in range(rng.integers(1, 4)):
            x, y, r = rng.integers(0, w), rng.integers(0, h), rng.uniform(0.6, 2.2) * w / 720
            d2.ellipse([x - r, y - r, x + r, y + r], fill=(236, 222, 196))
        out = np.asarray(im2, dtype=np.float32) / 255.0
    return out


# ---- the carved letters ----------------------------------------------------------------------------------------------------------------

def _stone_texture(w, h, seed):
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((h // 6 + 1, w // 6 + 1)).astype(np.float32)
    big = np.asarray(Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0
    fine = rng.standard_normal((h, w)).astype(np.float32) * 0.08
    v = np.clip(0.55 + (big - 0.5) * 0.5 + fine, 0, 1)
    base = np.array([150, 141, 126], dtype=np.float32)
    return np.clip(v[..., None] * base * 1.35, 0, 255).astype(np.uint8)


def carved(text, font, spacing, seed=1, colour=None):
    """`text` cut out of grey stone: the letters filled with a grained stone, a bevel lit from above-left (a pale edge up and left, a dark
    one down and right) and a hard shadow under them. Returns an RGBA picture just big enough."""
    tmp = ImageDraw.Draw(Image.new('L', (1, 1)))
    widths = [tmp.textlength(c, font=font) for c in text]
    tw = int(sum(widths) + spacing * (len(text) - 1)) + 40
    asc, desc = font.getmetrics()
    th = asc + desc + 40
    mask = Image.new('L', (tw, th), 0)
    d = ImageDraw.Draw(mask)
    x = 20
    for c, wc in zip(text, widths):
        d.text((x, 20), c, font=font, fill=255)
        x += wc + spacing
    e = max(1, font.size // 28)
    up = ImageChops.subtract(mask, ImageChops.offset(mask, e, e))
    down = ImageChops.subtract(mask, ImageChops.offset(mask, -e, -e))
    fill = Image.fromarray(_stone_texture(tw, th, seed)) if colour is None else Image.new('RGB', (tw, th), colour)
    out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    shadow = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    shadow.putalpha(ImageChops.offset(mask, 0, max(2, e * 2)).filter(ImageFilter.GaussianBlur(e * 1.5)).point(lambda v: int(v * 0.85)))
    out.alpha_composite(shadow)
    body = fill.convert('RGBA')
    body.putalpha(mask)
    out.alpha_composite(body)
    hi = Image.new('RGBA', (tw, th), (255, 246, 226, 0))
    hi.putalpha(up.point(lambda v: int(v * 0.8)))
    out.alpha_composite(hi)
    lo = Image.new('RGBA', (tw, th), (24, 16, 10, 0))
    lo.putalpha(down.point(lambda v: int(v * 0.9)))
    out.alpha_composite(lo)
    return out


def ember_text(text, font, spacing):
    """An epithet glowing like Gorm's seams: ember orange, a hot core, a soft glow round it."""
    tmp = ImageDraw.Draw(Image.new('L', (1, 1)))
    widths = [tmp.textlength(c, font=font) for c in text]
    tw = int(sum(widths) + spacing * (len(text) - 1)) + 60
    asc, desc = font.getmetrics()
    th = asc + desc + 60
    mask = Image.new('L', (tw, th), 0)
    d = ImageDraw.Draw(mask)
    x = 30
    for c, wc in zip(text, widths):
        d.text((x, 30), c, font=font, fill=255)
        x += wc + spacing
    out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    for r, col, k in ((12, (255, 110, 20), 0.7), (4, (255, 150, 50), 0.8)):
        g = Image.new('RGBA', (tw, th), col + (0,))
        g.putalpha(mask.filter(ImageFilter.GaussianBlur(r)).point(lambda v: int(min(255, v * k * 1.6))))
        out.alpha_composite(g)
    core = Image.new('RGBA', (tw, th), (255, 214, 140, 0))
    core.putalpha(mask)
    out.alpha_composite(core)
    return out


def fit(text, family, size, width, spacing_k):
    while True:
        f = ImageFont.truetype(family, int(size))
        tmp = ImageDraw.Draw(Image.new('L', (1, 1)))
        tot = sum(tmp.textlength(c, font=f) for c in text) + size * spacing_k * (len(text) - 1)
        if tot <= width or size < 16:
            return f, size * spacing_k
        size -= 2


def stamp(age, life):
    """How a carved caption shows: stamped in (a jolt that rings out over a third of a second, a touch large at first), then held, then
    gone in a short fade with a slight drop."""
    if age < 0 or age > life:
        return None
    shown = 1.0 if age < life - 0.4 else max(0.0, (life - age) / 0.4)
    jolt = math.exp(-age * 12) * math.sin(age * 60) * 10
    scale = 1 + 0.06 * math.exp(-age * 18)
    drop = (1 - shown) * 8
    return shown, jolt + drop, scale


def dust_puff(layer, cx, cy, width, age, seed):
    """A puff of grey stone dust bursting out from under a stamped caption, settling in half a second."""
    if age > 0.7:
        return
    rng = np.random.default_rng(seed)
    d = ImageDraw.Draw(layer)
    k = age / 0.7
    for _ in range(70):
        x0 = cx + rng.uniform(-0.5, 0.5) * width
        ang = rng.uniform(math.pi * 0.95, math.pi * 2.05)
        sp = rng.uniform(30, 140) * width / 500
        x = x0 + math.cos(ang) * sp * k
        y = cy + math.sin(ang) * sp * k * 0.5 + 40 * k * k
        r = rng.uniform(1.5, 5) * (1 + k)
        a = int(140 * (1 - k))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(190, 176, 154, a))


def caption_layer(w, h, kind, text, small, age, life, idx):
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    s = w / 720
    if kind in ('title', 'name'):
        st = stamp(age, life)
        if st is None:
            return layer
        shown, dy, scale = st
        big = kind == 'name'
        y = h * (0.74 if big else 0.42)
        # (a long title is cut on two lines rather than shrunk thin: its words split where the two halves are nearest even)
        words = text.upper().split()
        rows = [text.upper()]
        if not big and len(words) >= 3:
            best = min(range(1, len(words)), key=lambda i: abs(len(' '.join(words[:i])) - len(' '.join(words[i:]))))
            rows = [' '.join(words[:best]), ' '.join(words[best:])]
        size = (118 if big else 76) * s * scale
        f, spacing = fit(max(rows, key=len), DISPLAY, size, w * 0.86, 0.1)
        pics = [carved(r, f, spacing, seed=idx + 3 + i) for i, r in enumerate(rows)]
        word = pics[0]
        gap = int(f.size * 0.9)
        block_h = gap * (len(pics) - 1) + word.height
        if not big:
            # (a band of shadow behind a title, so stone letters read over stone)
            band = Image.new('L', (w, h), 0)
            ImageDraw.Draw(band).rectangle([0, y - block_h / 2 - 30 * s, w, y + block_h / 2 + 18 * s], fill=150)
            shade = Image.new('RGBA', (w, h), (8, 5, 3, 0))
            shade.putalpha(band.filter(ImageFilter.GaussianBlur(26 * s)))
            layer.alpha_composite(shade)
        for i, pic in enumerate(pics):
            yy = y - block_h / 2 + i * gap + pic.height / 2
            layer.alpha_composite(pic, (int(w / 2 - pic.width / 2), int(yy - pic.height / 2 + dy * s)))
        if small:
            if big:
                fs, sp2 = fit(small.upper(), DISPLAY_LIGHT, 28 * s, w * 0.82, 0.25)
                sub = ember_text(small.upper(), fs, sp2)
                layer.alpha_composite(sub, (int(w / 2 - sub.width / 2), int(y + word.height * 0.42 + dy * s * 0.5)))
            else:
                fs, sp2 = fit(small.upper(), SANS, 22 * s, w * 0.7, 0.3)
                sub = carved(small.upper(), fs, sp2, seed=idx + 9, colour=(214, 190, 140))
                layer.alpha_composite(sub, (int(w / 2 - sub.width / 2), int(y - block_h / 2 - sub.height + dy * s)))
        y = y + block_h / 2 - word.height / 2
        dust_puff(layer, w / 2, y + word.height * 0.35, word.width, age, idx * 7)
        alpha = layer.getchannel('A').point(lambda v: int(v * shown))
        layer.putalpha(alpha)
        return layer
    # (a line or a quote: the book face, on a rough slab of shadow, faded in and out)
    k = 0.0 if age < 0 or age > life else min(1.0, age / 0.35, (life - age) / 0.45)
    if k <= 0:
        return layer
    d = ImageDraw.Draw(layer)
    y = h * 0.8
    f = ImageFont.truetype(BOOK, int(40 * s))
    words = f'\u201c{text}\u201d' if kind == 'quote' else text
    lines, cur = [], ''
    for word in words.split():
        t = f'{cur} {word}'.strip()
        if d.textlength(t, font=f) > w * 0.8 and cur:
            lines.append(cur)
            cur = word
        else:
            cur = t
    lines.append(cur)
    lh = 50 * s
    top = y - (len(lines) / 2 + 0.8) * lh
    bottom = y + (len(lines) / 2 + (1.4 if small else 0.8)) * lh
    # (the slab: a dark band whose edges are broken like split stone)
    slab = Image.new('L', (w, h), 0)
    sd = ImageDraw.Draw(slab)
    rng = np.random.default_rng(idx * 13 + 1)
    pts_top = [(x, top + rng.uniform(-10, 10) * s) for x in np.linspace(-20, w + 20, 18)]
    pts_bot = [(x, bottom + rng.uniform(-10, 10) * s) for x in np.linspace(w + 20, -20, 18)]
    sd.polygon(pts_top + pts_bot, fill=190)
    slab = slab.filter(ImageFilter.GaussianBlur(6 * s))
    shade = Image.new('RGBA', (w, h), (10, 6, 3, 0))
    shade.putalpha(slab)
    layer.alpha_composite(shade)
    ink = (246, 230, 200)
    for i, line in enumerate(lines):
        yy = y + (i - (len(lines) - 1) / 2) * lh
        d.text((w / 2, yy + 3 * s), line, font=f, fill=(0, 0, 0, 190), anchor='mm')
        d.text((w / 2, yy), line, font=f, fill=ink + (255,), anchor='mm')
    if small:
        fs = ImageFont.truetype(SANS, int(21 * s))
        d.text((w / 2, y + (len(lines) / 2 + 0.55) * lh), small.upper(), font=fs, fill=(232, 150, 70, 235), anchor='mm')
    layer = layer.filter(ImageFilter.GaussianBlur(0.35 * s))
    layer.putalpha(layer.getchannel('A').point(lambda v: int(v * k)))
    return layer


# ---- the film ---------------------------------------------------------------------------------------------------------------------------

def main():
    src = os.path.join(FRAMES, FILM)
    frames = sorted(f for f in os.listdir(src) if f.startswith('f') and f.endswith('.png'))
    n = len(frames)
    total = n / FPS
    dst = os.path.join(OUT, FILM + '-graded')
    os.makedirs(dst, exist_ok=True)
    for i, name in enumerate(frames):
        t = i / FPS
        im = Image.open(os.path.join(src, name)).convert('RGB')
        a = grade(im, i)
        # (a hard drop to black at each cut, two frames before it; a fade in, and a slow fade out)
        k = 1.0
        for c in spec['cuts']:
            if c - 2 / FPS <= t < c:
                k = 0.0
        k = min(k, clamp(t / 0.5), clamp((total - t) / 0.9))
        a *= k
        out = Image.fromarray((a * 255).astype(np.uint8)).convert('RGBA')
        for j, (s, e, kind, text, small) in enumerate(spec['captions']):
            if s <= t <= e:
                out.alpha_composite(caption_layer(out.width, out.height, kind, text, small, t - s, e - s, j))
        out.convert('RGB').save(os.path.join(dst, name))
        if i % 48 == 0:
            print('graded', i, '/', n, flush=True)
    sound = mix(total)
    encode(dst, sound)


def mix(total):
    inputs, filters, labels = [], [], []
    n = 0
    for (file, frm, at, length, vol, lowpass) in spec['music']:
        inputs += ['-ss', str(frm), '-t', f'{length:.3f}', '-i', os.path.join(ROOT, 'src/audio', file)]
        chain = f'[{n}:a]volume={vol}'
        if lowpass:
            chain += f',lowpass=f={lowpass},lowpass=f={lowpass}'
        ms = int(at * 1000)
        chain += f',afade=t=in:d=0.8,afade=t=out:st={max(0, length - 1.0):.2f}:d=1.0,adelay={ms}|{ms}[m{n}]'
        filters.append(chain)
        labels.append(f'[m{n}]')
        n += 1
    for (at, cue, v) in spec['sounds']:
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        filters.append(f'[{n}:a]volume={v},adelay={ms}|{ms}[s{n}]')
        labels.append(f'[s{n}]')
        n += 1
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,atrim=0:{total:.3f},afade=t=out:st={max(0, total - 1.2):.2f}:d=1.2,alimiter=limit=0.9[a]")
    out = os.path.join(OUT, FILM + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


def encode(frames, sound):
    mp4 = os.path.join(OUT, FILM + '.mp4')
    rate = os.environ.get('RATE', '1250k')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(frames, 'f%04d.png'), '-i', sound,
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', rate, '-bufsize', '2500k', '-pix_fmt', 'yuv420p',
                    '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', '-shortest', mp4], check=True)
    print(mp4, round(os.path.getsize(mp4) / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
