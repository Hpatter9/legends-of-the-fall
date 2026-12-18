"""EIDOLON-FILM, Voltara: finishes a film from its rendered frames (film.py) in the storm's own manner. The grade: deep indigo darks, cool
white lights, a violet glow round everything bright that swells with each strike, the colours splitting at the frame's edges as the light
hits, a coarse grain. The weather laid over it: rain driven sideways (or a dry storm's grit), lit up by the flashes. Hard cuts on the
strikes, a white pop on each. The captions struck in with the lightning: the title crackling on, the spoken words typed on fast, the
Eidolon's name striking in a letter at a time. Then the sound (the game's music, thunder on the cuts) and one encoding: H.264 in MP4.

Run: python3 tools/eidolon-film/voltara/post.py <film> <frames dir> <out dir>      (pip install numpy pillow fonttools brotli; ffmpeg)
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vscript import FILMS, strikes as film_strikes, timeline

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
spec = FILMS[FILM]
STRIKES = film_strikes(FILM)
_, CUTS, LENGTH = timeline(FILM)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def hash1(i, salt=0):
    v = math.sin(i * 127.1 + salt * 311.7) * 43758.5453
    return v - math.floor(v)


def strike(d):
    """One strike's light `d` seconds after it (the same envelope as storm.py: the first stroke and two return strokes)."""
    if d < 0:
        return 0.0
    v = math.exp(-d / 0.05)
    if d > 0.08:
        v += 0.7 * math.exp(-(d - 0.08) / 0.035)
    if d > 0.19:
        v += 0.45 * math.exp(-(d - 0.19) / 0.07)
    return min(1.0, v)


def flash(t):
    return max([strike(t - s) * k for s, k in STRIKES] + [0.0])


# ---- the game's faces (made TrueType by vprep.fonts) ----------------------------------------------------------------------------------

def face(family, weight, style='normal'):
    return os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{family}-{weight}-{style}.ttf')


sys.path.insert(0, os.path.dirname(HERE))
from vprep import fonts
fonts()
DISPLAY = face('cinzel-decorative', 900)
DISPLAY_LIGHT = face('cinzel-decorative', 700)
BOOK = face('im-fell-english', 400, 'italic')
SANS = face('alegreya-sans', 700)

WHITE = (246, 244, 255)
VIOLET = (150, 120, 255)
ELECTRIC = (120, 170, 255)
COPPER = (236, 160, 108)


# ---- the grade ------------------------------------------------------------------------------------------------------------------------

def grade(im, f, fl, cut_pop):
    a = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = a.shape
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # (the glow: the bright parts blurred wide, tinted violet, swelling with the strike)
    bright = np.clip((luma - 0.58) / 0.42, 0, 1)[..., None] * a
    small = Image.fromarray((np.clip(bright, 0, 1) * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    glow = np.zeros_like(a)
    for r, k in ((2, 0.45), (8, 0.35), (22, 0.3), (48, 0.15 + 0.45 * fl)):
        g = small.filter(ImageFilter.GaussianBlur(r)).resize((w, h), Image.BILINEAR)
        glow += np.asarray(g, dtype=np.float32) / 255.0 * k
    glow *= np.array([0.82, 0.78, 1.0], dtype=np.float32)
    a = a + glow * (0.8 + 0.7 * fl)
    # (the strike's light on the air itself: a cool veil, strongest at the top where the sky is)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    sky = 1.0 - 0.55 * (yy / h)
    a += (fl * 0.16 * sky)[..., None] * np.array([0.75, 0.72, 1.0], dtype=np.float32)
    a += cut_pop * 0.35
    # (a storm's curve: the night opened up (the renders are dark between strikes), a hard shoulder, a little bite in the darks)
    a = a * spec.get('exposure', 1.55) + 0.006
    a = 1 - np.exp(-a * 1.3)
    a = a / (1 - math.exp(-1.3))
    a = np.clip(a, 0, 1)
    s = a * a * (3 - 2 * a)
    a = a * 0.78 + s * 0.22
    # (split tone: the darks sunk into indigo, the lights a cool white; warm colours kept, the copper must stay copper)
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    dark = (1 - luma) ** 3
    a += dark[..., None] * np.array([0.004, 0.0, 0.03], dtype=np.float32)
    a[..., 0] *= 0.97
    a[..., 2] = a[..., 2] * 1.02 + 0.01
    # (the vignette)
    d = ((xx - w / 2) / (w * 0.6)) ** 2 + ((yy - h / 2) / (h * 0.58)) ** 2
    a *= (1 - 0.5 * np.clip(d, 0, 1) ** 1.4)[..., None]
    a = np.clip(a, 0, 1)
    # (the colours parting at the edges, more as the light hits: red pushed out, blue pulled in)
    c = 0.0025 + 0.006 * fl
    out = Image.fromarray((a * 255).astype(np.uint8))
    r, g, b = out.split()
    r = _zoom(r, 1 + c)
    b = _zoom(b, 1 - c * 0.6)
    a = np.asarray(Image.merge('RGB', (r, g, b)), dtype=np.float32) / 255.0
    # (a coarse grain, the same for a frame every time)
    rng = np.random.default_rng(f * 7919 + 101)
    n = rng.standard_normal((h // 2, w // 2)).astype(np.float32)
    n = np.asarray(Image.fromarray(((n * 0.25 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0 - 0.5
    a += n[..., None] * 0.04
    return np.clip(a, 0, 1)


def _zoom(ch, k):
    w, h = ch.size
    nw, nh = int(round(w * k)), int(round(h * k))
    z = ch.resize((nw, nh), Image.BILINEAR)
    if k >= 1:
        x0, y0 = (nw - w) // 2, (nh - h) // 2
        return z.crop((x0, y0, x0 + w, y0 + h))
    out = ch.copy()
    out.paste(z, ((w - nw) // 2, (h - nh) // 2))
    return out


# ---- the weather ----------------------------------------------------------------------------------------------------------------------

def weather_at(t):
    for s, e, kind, amount in spec.get('weather', []):
        if s <= t < e:
            k = min(1.0, (t - s) / 0.3, (e - t) / 0.3) if s > 0 and e < LENGTH else 1.0
            return kind, amount * max(0.3, k)
    return None, 0.0


# (rain in three depths: far (fine, many, slow), middle, near (thick, few, fast, soft))
RAIN = [(900, 1, (26, 44), 1700, 70, 0.0), (300, 2, (60, 100), 2300, 95, 0.0), (40, 4, (150, 230), 3200, 80, 1.6)]
GRIT = [(260, 1, (6, 16), 1300, 80, 0.0), (90, 2, (14, 30), 1800, 95, 0.0), (14, 5, (30, 50), 2400, 70, 2.0)]


def weather_layer(w, h, t, kind, amount, fl):
    layer = Image.new('L', (w, h), 0)
    s = w / 720
    if kind == 'rain':
        ang = math.radians(14)
        layers = RAIN
    else:
        ang = math.radians(78)
        layers = GRIT
    dx, dy = -math.sin(ang), math.cos(ang)
    for li, (n, width, (l0, l1), speed, alpha, blur) in enumerate(layers):
        sub = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(sub)
        span_w, span_h = w + 400 * s, h + 400 * s
        for i in range(int(n * amount)):
            hx, hy, hl = hash1(i, li * 7 + 1), hash1(i, li * 7 + 2), hash1(i, li * 7 + 3)
            sp = speed * s * (0.8 + 0.4 * hash1(i, li * 7 + 4))
            x = (hx * span_w + dx * sp * t) % span_w - 200 * s
            y = (hy * span_h + dy * sp * t) % span_h - 200 * s
            ln = (l0 + (l1 - l0) * hl) * s
            d.line([(x, y), (x - dx * ln, y - dy * ln)], fill=int(alpha * (0.6 + 0.4 * hash1(i, li * 7 + 5))), width=max(1, int(width * s)))
        if blur:
            sub = sub.filter(ImageFilter.GaussianBlur(blur * s))
        layer = ImageChops.add(layer, sub)
    k = (1.0 + 2.2 * fl) * (0.9 if kind == 'rain' else 0.75)
    return np.asarray(layer, dtype=np.float32)[..., None] / 255.0 * k


def lay_weather(a, t, fl):
    kind, amount = weather_at(t)
    if not kind:
        return a
    h, w, _ = a.shape
    lay = weather_layer(w, h, t, kind, amount, fl)
    tint = np.array([0.78, 0.8, 1.0] if kind == 'rain' else [0.62, 0.56, 0.62], dtype=np.float32)
    return 1 - (1 - a) * (1 - lay * tint)


# ---- the captions ---------------------------------------------------------------------------------------------------------------------

def jag(x0, x1, y, seed, amp, steps=18):
    """A small lightning line from x0 to x1 at height y (a fresh shape for each `seed`)."""
    pts = []
    for i in range(steps + 1):
        k = i / steps
        off = (hash1(i, seed) - 0.5) * 2 * amp * math.sin(math.pi * k) ** 0.5
        pts.append((x0 + (x1 - x0) * k, y + off))
    return pts


def glow_text(layer, draw_fn, glow_colour, radius, strength=1.0):
    """Lay text drawn by `draw_fn` on its own layer, with a coloured glow behind it."""
    w, h = layer.size
    core = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(core))
    a = core.getchannel('A')
    for r, k in ((radius, 0.9 * strength), (radius * 2.6, 0.55 * strength)):
        g = a.filter(ImageFilter.GaussianBlur(r)).point(lambda v: int(min(255, v * 2.2 * k)))
        gl = Image.new('RGBA', (w, h), glow_colour + (0,))
        gl.putalpha(g)
        layer.alpha_composite(gl)
    layer.alpha_composite(core)


def split_text(layer, xy, text, font, colour, split, anchor='mm', spacing=0, alpha=255):
    """Text with its colours parted: a red ghost one way, a blue the other, the white over them."""
    def draw(d, x, y, fill):
        if spacing:
            widths = [d.textlength(c, font=font) for c in text]
            total = sum(widths) + spacing * (len(text) - 1)
            cx = x - total / 2
            for c, cw in zip(text, widths):
                d.text((cx, y), c, font=font, fill=fill, anchor='lm')
                cx += cw + spacing
        else:
            d.text((x, y), text, font=font, fill=fill, anchor=anchor)
    d = ImageDraw.Draw(layer)
    if split > 0.3:
        draw(d, xy[0] + split, xy[1], (255, 60, 90, int(alpha * 0.55)))
        draw(d, xy[0] - split, xy[1], (60, 120, 255, int(alpha * 0.55)))
    draw(d, xy[0], xy[1], colour + (alpha,))


def spaced_width(d, text, font, spacing):
    return sum(d.textlength(c, font=font) for c in text) + spacing * (len(text) - 1)


def flicker_on(age, frame, salt):
    """The first quarter second of a struck caption: on and off like a failing light."""
    if age > 0.28:
        return True
    return hash1(frame, salt) > 0.35


def caption_layer(w, h, t, frame, cap, fl):
    s0, e0, kind, text, small = cap
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    s = w / 720
    age, left = t - s0, e0 - t
    if left < 0.3:
        # (out: flickering away)
        if hash1(frame, 77) < (0.3 - left) / 0.3 * 1.2:
            return layer
    if kind == 'title':
        if not flicker_on(age, frame, 11):
            return layer
        y = h * 0.2
        size = 66 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        d0 = ImageDraw.Draw(layer)
        up = text.upper()
        while size > 20 * s and spaced_width(d0, up, f, 5 * s) > w * 0.86:
            size -= 2 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        jx = (hash1(frame, 3) - 0.5) * 2.5 * s * (1 + 2 * fl)
        jy = (hash1(frame, 4) - 0.5) * 1.5 * s
        split = (2.5 + 7 * fl + 6 * max(0, 0.3 - age)) * s
        width = spaced_width(d0, up, f, 5 * s)
        glow_text(layer, lambda d: None, VIOLET, 1)
        glow_text(layer, lambda d: [d.text((w / 2 - width / 2 + sum(d.textlength(c, font=f) + 5 * s for c in up[:i]) + jx, y + jy), c, font=f, fill=WHITE + (255,), anchor='lm') for i, c in enumerate(up)],
                  VIOLET, 10 * s, 1.0 + fl)
        sub = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        split_text(sub, (w / 2 + jx, y + jy), up, f, WHITE, split, spacing=5 * s, alpha=150)
        layer.alpha_composite(sub)
        # (a small crackling bolt under it, a new shape every other frame)
        d = ImageDraw.Draw(layer)
        reach = clamp(age / 0.35)
        x0, x1 = w / 2 - width / 2 * reach, w / 2 + width / 2 * reach
        pts = jag(x0, x1, y + 48 * s, frame // 2, 7 * s, 26)
        arc = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(arc).line(pts, fill=ELECTRIC + (255,), width=max(1, int(2 * s)))
        glow = arc.filter(ImageFilter.GaussianBlur(5 * s))
        layer.alpha_composite(glow)
        layer.alpha_composite(glow)
        layer.alpha_composite(arc)
        if small:
            fs = ImageFont.truetype(SANS, int(22 * s))
            sw = spaced_width(d, small.upper(), fs, 7 * s)
            xx = w / 2 - sw / 2
            for c in small.upper():
                d.text((xx, y - 62 * s), c, font=fs, fill=ELECTRIC + (230,), anchor='lm')
                xx += d.textlength(c, font=fs) + 7 * s
    elif kind in ('quote', 'line'):
        x = w * 0.08
        y = h * 0.775
        f = ImageFont.truetype(BOOK, int(42 * s))
        words = f'\u201c{text}\u201d' if kind == 'quote' else text
        d = ImageDraw.Draw(layer)
        lines, cur = [], ''
        for word in words.split():
            tt = f'{cur} {word}'.strip()
            if d.textlength(tt, font=f) > w * 0.82 and cur:
                lines.append(cur)
                cur = word
            else:
                cur = tt
        lines.append(cur)
        # (a dark wash from the bottom-left, so the words read over a flash)
        band = Image.new('L', (w, h), 0)
        bd = ImageDraw.Draw(band)
        top = y - 90 * s
        bd.rectangle([0, top, w, h], fill=170)
        band = band.filter(ImageFilter.GaussianBlur(40 * s))
        shade = Image.new('RGBA', (w, h), (4, 2, 14, 0))
        shade.putalpha(band.point(lambda v: int(v * clamp(age / 0.15))))
        layer.alpha_composite(shade)
        # (typed on fast, the newest letter white-hot)
        total = sum(len(l) for l in lines)
        shown = int(total * clamp(age / min(0.7, 0.03 * total + 0.1)))
        core = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        cd = ImageDraw.Draw(core)
        n = 0
        for i, line in enumerate(lines):
            yy = y + i * 50 * s
            part = line[:max(0, shown - n)]
            n += len(line)
            if not part:
                continue
            cd.text((x, yy + 3 * s), part, font=f, fill=(0, 0, 0, 180), anchor='lm')
            cd.text((x, yy), part, font=f, fill=WHITE + (255,), anchor='lm')
            if len(part) < len(line):
                hx = x + cd.textlength(part, font=f)
                cd.ellipse([hx - 6 * s, yy - 6 * s, hx + 6 * s, yy + 6 * s], fill=ELECTRIC + (220,))
        glow = core.getchannel('A').filter(ImageFilter.GaussianBlur(8 * s)).point(lambda v: int(v * 0.35))
        gl = Image.new('RGBA', (w, h), VIOLET + (0,))
        gl.putalpha(glow)
        layer.alpha_composite(gl)
        layer.alpha_composite(core)
        if small:
            fs = ImageFont.truetype(SANS, int(22 * s))
            label = small.upper()
            xx = x + 34 * s
            ly = y - 48 * s
            arc = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            ImageDraw.Draw(arc).line(jag(x, x + 24 * s, ly, frame // 2 + 9, 4 * s, 8), fill=ELECTRIC + (255,), width=max(1, int(2 * s)))
            layer.alpha_composite(arc.filter(ImageFilter.GaussianBlur(3 * s)))
            layer.alpha_composite(arc)
            for c in label:
                d.text((xx, ly), c, font=fs, fill=ELECTRIC + (240,), anchor='lm')
                xx += d.textlength(c, font=fs) + 5 * s
    elif kind == 'name':
        y = h * 0.74
        up = text.upper()
        size = 112 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        d0 = ImageDraw.Draw(layer)
        while size > 30 * s and spaced_width(d0, up, f, 8 * s) > w * 0.88:
            size -= 4 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        width = spaced_width(d0, up, f, 8 * s)
        # (a soft dark band behind the name and its epithet, so the copper reads over a lit altar or a flash)
        band = Image.new('L', (w, h), 0)
        ImageDraw.Draw(band).rectangle([0, y - 70 * s, w, y + 120 * s], fill=165)
        band = band.filter(ImageFilter.GaussianBlur(36 * s))
        shade = Image.new('RGBA', (w, h), (4, 2, 14, 0))
        shade.putalpha(band.point(lambda v: int(v * clamp(age / 0.2))))
        layer.alpha_composite(shade)
        # (each letter strikes in on its own, 0.07 s apart, white-hot on its frame, then settling)
        x = w / 2 - width / 2
        core = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        hot = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        cd, hd = ImageDraw.Draw(core), ImageDraw.Draw(hot)
        jx = (hash1(frame, 5) - 0.5) * 2 * s * (1 + 3 * fl)
        for i, c in enumerate(up):
            la = age - i * 0.07
            cw = cd.textlength(c, font=f)
            if la >= 0 and (la > 0.12 or hash1(frame + i * 13, 21) > 0.3):
                heat = clamp(1 - la / 0.25)
                cd.text((x + jx, y), c, font=f, fill=WHITE + (255,), anchor='lm')
                if heat > 0:
                    hd.text((x + jx, y), c, font=f, fill=(255, 255, 255, int(255 * heat)), anchor='lm')
            x += cw + 8 * s
        a = core.getchannel('A')
        for r, k, col in ((10 * s, 0.9 + fl, VIOLET), (30 * s, 0.5 + fl, (90, 70, 220))):
            g = a.filter(ImageFilter.GaussianBlur(r)).point(lambda v, k=k: int(min(255, v * 2.0 * k)))
            gl = Image.new('RGBA', (w, h), col + (0,))
            gl.putalpha(g)
            layer.alpha_composite(gl)
        ha = hot.getchannel('A').filter(ImageFilter.GaussianBlur(18 * s)).point(lambda v: int(min(255, v * 2.5)))
        hg = Image.new('RGBA', (w, h), (200, 210, 255, 0))
        hg.putalpha(ha)
        layer.alpha_composite(hg)
        split = (2 + 6 * fl) * s
        if split > 0.3:
            for dx, col in ((split, (255, 70, 100)), (-split, (70, 130, 255))):
                ghost = Image.new('RGBA', (w, h), col + (0,))
                ghost.putalpha(a.point(lambda v: int(v * 0.45)))
                layer.alpha_composite(ghost, (int(dx), 0))
        layer.alpha_composite(core)
        layer.alpha_composite(hot)
        if small:
            sa = clamp((age - len(up) * 0.07) / 0.3)
            if sa > 0:
                size2 = 30 * s
                fs = ImageFont.truetype(DISPLAY_LIGHT, int(size2))
                while size2 > 14 * s and spaced_width(d0, small.upper(), fs, 6 * s) > w * 0.86:
                    size2 -= 2 * s
                    fs = ImageFont.truetype(DISPLAY_LIGHT, int(size2))
                sub = Image.new('RGBA', (w, h), (0, 0, 0, 0))
                sd = ImageDraw.Draw(sub)
                sw = spaced_width(sd, small.upper(), fs, 6 * s)
                xx = w / 2 - sw / 2
                for c in small.upper():
                    sd.text((xx, y + 90 * s + 2 * s), c, font=fs, fill=(0, 0, 0, 170), anchor='lm')
                    sd.text((xx, y + 90 * s), c, font=fs, fill=COPPER + (255,), anchor='lm')
                    xx += sd.textlength(c, font=fs) + 6 * s
                sub.putalpha(sub.getchannel('A').point(lambda v: int(v * sa)))
                layer.alpha_composite(sub)
    return layer


# ---- the film -------------------------------------------------------------------------------------------------------------------------

def main():
    src = os.path.join(FRAMES, FILM)
    frames = sorted(f for f in os.listdir(src) if f.startswith('f') and f.endswith('.png'))
    n = len(frames)
    total = LENGTH
    dst = os.path.join(OUT, FILM + '-graded')
    os.makedirs(dst, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    for i, name in enumerate(frames):
        fi = int(name[1:5])
        if only and fi not in only:
            continue
        t = fi / FPS
        fl = flash(t)
        cut_pop = max([clamp(1 - abs(t - c) * FPS / 1.5) for c in CUTS if t >= c - 1e-6] + [0.0])
        im = Image.open(os.path.join(src, name)).convert('RGB')
        a = grade(im, fi, fl, cut_pop)
        a = lay_weather(a, t, fl)
        a *= min(clamp(t / 0.35), clamp((total - t) / 0.7))
        out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
        for cap in spec['captions']:
            if cap[0] <= t <= cap[1]:
                out.alpha_composite(caption_layer(out.width, out.height, t, fi, cap, fl))
        out.convert('RGB').save(os.path.join(dst, name))
        if i % 48 == 0:
            print('graded', i, '/', n, flush=True)
    if only:
        return
    sound = mix(total)
    encode(dst, sound)


def mix(total):
    """The sound: the music from its start, faded in and out, the cues (thunder on the cuts) laid at their times."""
    music, start, vol = spec['music']
    inputs = ['-ss', str(start), '-t', f'{total:.3f}', '-i', os.path.join(ROOT, 'src/audio', music)]
    filters = [f'[0:a]volume={vol},afade=t=in:d=0.6,afade=t=out:st={max(0, total - 1.4):.2f}:d=1.4[m]']
    labels = ['[m]']
    for i, (at, cue, v) in enumerate(spec['sounds'], start=1):
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        filters.append(f'[{i}:a]volume={v},adelay={ms}|{ms}[s{i}]')
        labels.append(f'[s{i}]')
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,atrim=0:{total:.3f},alimiter=limit=0.9[a]")
    out = os.path.join(OUT, FILM + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


def encode(frames, sound):
    """One encoding (the one that will ship): H.264 in MP4, kept under about three megabytes (a second pass at a lower ceiling if the
    rain's detail pushes it over)."""
    pattern = os.path.join(frames, 'f%04d.png')
    mp4 = os.path.join(OUT, FILM + '.mp4')
    for rate in (1450, 1250, 1050):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', pattern, '-i', sound, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24',
                        '-maxrate', f'{rate}k', '-bufsize', f'{rate * 2}k', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
                        '-c:a', 'aac', '-b:a', '96k', '-shortest', mp4], check=True)
        mb = os.path.getsize(mp4) / 1e6
        print(mp4, round(mb, 2), 'MB', f'(ceiling {rate}k)')
        if mb <= 3.0:
            break


main()
