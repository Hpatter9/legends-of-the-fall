"""EIDOLON-FILM: finishes a film from its rendered frames (film.py): a grade (a glow round everything bright, a filmic curve, a vignette,
a fine grain), a short dip through black at each cut, a fade in and out, the captions laid in the game's own faces, then the sound (the
game's music with fire, wind and bell cues under it) and the two encodings: VP9 in WebM and H.264 in MP4.

Run: python3 tools/eidolon-film/post.py <film> <frames dir> <out dir> [<name>]   (pip install numpy pillow fonttools brotli; ffmpeg)
  <name>          the files' name (<name>.mp4, <name>-graded/), the film's by default
  FILM_SCRIPT=    another film's script.py (its FILMS) in place of this folder's, as the first intro's kit did
  ENCODINGS=mp4   only the MP4 (the one encoding the game ships); both by default
From INTRO-FILM (docs/notes/intro-film.md): the 'logo' caption (the game's name), music in several crossfaded pieces, and the MP4's rate
ceiling following the frame's size (unchanged at 720 x 1280). From its second cut (intro-film-v2.md), three things a film's script may
ask for, each left out by default: `hard` (cuts made with no dip through black), `flashes` ((at, length, (r, g, b)): the picture blown
to a colour and falling back) and `shimmer` ((from, to, x0, y0, x1, y1, px): the air over a fire wavering, the box in fractions of the
frame, `px` the most it bends at 720 wide). And `glow` ((from, to, amount): the grade's glow scaled by `amount` over that stretch,
0 for none, as the intro's close shots of its heroes ask, sharp and unwashed).
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if os.environ.get('FILM_SCRIPT'):
    import importlib.util
    _spec = importlib.util.spec_from_file_location('film_script', os.environ['FILM_SCRIPT'])
    _mod = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_mod)
    FILMS = _mod.FILMS
else:
    from script import FILMS

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAME = sys.argv[4] if len(sys.argv) > 4 else FILM
spec = FILMS[FILM]


# ---- the game's faces, made into TrueType once (the game ships them as WOFF2) ---------------------------------------------------------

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
# EIDOLON-FILM-WIRE: the width every caption keeps inside, as a share of the frame's. The game shows a film filling an upright phone's
# screen (`object-fit: cover`), and a phone taller than 16:9 crops its sides: 412 x 915, the tallest checked, shows the middle 80%.
SAFE = 0.74
BOOK = face('im-fell-english', 400, 'italic') if os.path.exists(os.path.join(ROOT, 'node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2')) else face('alegreya-sans', 400, 'italic')
SANS = face('alegreya-sans', 700)


# ---- the grade ------------------------------------------------------------------------------------------------------------------------

def grade(im, f, glow_k=1.0):
    a = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = a.shape
    # (the glow: the bright parts, blurred wide and laid back over the picture)
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    bright = np.clip((luma - 0.55) / 0.45, 0, 1)[..., None] * a
    small = Image.fromarray((bright * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    glow = np.zeros_like(a)
    for r, k in ((3, 0.55), (10, 0.45), (24, 0.35)):
        g = small.filter(ImageFilter.GaussianBlur(r)).resize((w, h), Image.BILINEAR)
        glow += np.asarray(g, dtype=np.float32) / 255.0 * k
    a = a + glow * 0.9 * glow_k
    # (a gentle filmic shoulder, the darks a touch cool and the lights warm)
    a = 1 - np.exp(-a * 1.15)
    a = a / (1 - math.exp(-1.15))
    a[..., 2] = a[..., 2] * 0.97 + 0.012 * (1 - luma)
    # (the vignette)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = ((xx - w / 2) / (w * 0.62)) ** 2 + ((yy - h / 2) / (h * 0.6)) ** 2
    a *= (1 - 0.55 * np.clip(d, 0, 1) ** 1.4)[..., None]
    # (a fine grain, the same for a frame every time)
    rng = np.random.default_rng(f * 7919 + 13)
    a += (rng.standard_normal((h, w, 1)).astype(np.float32) * 0.012)
    return np.clip(a, 0, 1)


# ---- the captions ---------------------------------------------------------------------------------------------------------------------

def spaced(draw, xy, text, font, fill, spacing, anchor_mid=True, shadow=None):
    """Text with its letters spaced (`spacing` px between), centred on `xy`."""
    widths = [draw.textlength(c, font=font) for c in text]
    total = sum(widths) + spacing * (len(text) - 1)
    x = xy[0] - total / 2 if anchor_mid else xy[0]
    for c, w in zip(text, widths):
        if shadow:
            draw.text((x + shadow[0], xy[1] + shadow[1]), c, font=font, fill=shadow[2], anchor='lm')
        draw.text((x, xy[1]), c, font=font, fill=fill, anchor='lm')
        x += w + spacing
    return total


def caption_layer(w, h, kind, text, small, k):
    """One caption as a see-through layer, at its opacity `k` (0 to 1), drifting a little as it shows (a trailer's slow push)."""
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    s = w / 720
    lift = (1 - k) * 10 * s
    gold = (242, 220, 159)
    ink = (255, 244, 222)
    if kind == 'title':
        y = h * 0.43 + lift
        size = 64 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        # (shrunk until it fits four fifths of the frame's width, its spacing with it)
        while size > 20 * s and sum(d.textlength(c, font=f) for c in text.upper()) + 4 * s * (len(text) - 1) > w * SAFE:
            size -= 2 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        fs = ImageFont.truetype(SANS, int(22 * s))
        if small:
            spaced(d, (w / 2, y - 66 * s), small.upper(), fs, gold + (210,), 6 * s)
        width = spaced(d, (w / 2, y), text.upper(), f, ink + (255,), 4 * s, shadow=(0, 3 * s, (0, 0, 0, 150)))
        # (a thin rule under it, drawn from its middle outwards as it shows)
        half = width / 2 * min(1, k * 1.4)
        d.line([(w / 2 - half, y + 50 * s), (w / 2 + half, y + 50 * s)], fill=gold + (200,), width=max(1, int(2 * s)))
    elif kind == 'logo':
        # (the game's name: LEGENDS OF THE small and spaced over LAST KEEP, the biggest type in the film, a rule either side of the small
        #  line drawn outwards as it shows, and a warm glow behind the letters)
        y = h * 0.74 + lift
        big = 116 * s
        f = ImageFont.truetype(DISPLAY, int(big))
        while big > 40 * s and sum(d.textlength(c, font=f) for c in small.upper()) + 8 * s * (len(small) - 1) > w * SAFE:
            big -= 4 * s
            f = ImageFont.truetype(DISPLAY, int(big))
        fs = ImageFont.truetype(DISPLAY_LIGHT, int(34 * s))
        glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        spaced(gd, (w / 2, y), small.upper(), f, (255, 170, 70, 200), 8 * s)
        glow = glow.filter(ImageFilter.GaussianBlur(18 * s))
        layer.alpha_composite(glow)
        top = spaced(d, (w / 2, y - 92 * s), text.upper(), fs, gold + (240,), 10 * s, shadow=(0, 2 * s, (0, 0, 0, 170)))
        half = min(1, k * 1.3)
        for sign in (-1, 1):
            x0 = w / 2 + sign * (top / 2 + 16 * s)
            d.line([(x0, y - 92 * s), (x0 + sign * 70 * s * half, y - 92 * s)], fill=gold + (210,), width=max(1, int(2 * s)))
        spaced(d, (w / 2, y), small.upper(), f, ink + (255,), 8 * s, shadow=(0, 5 * s, (0, 0, 0, 190)))
        width = sum(d.textlength(c, font=f) for c in small.upper()) + 8 * s * (len(small) - 1)
        d.line([(w / 2 - width / 2 * half, y + 76 * s), (w / 2 + width / 2 * half, y + 76 * s)], fill=gold + (220,), width=max(1, int(3 * s)))
    elif kind == 'name':
        y = h * 0.78 + lift
        size = 104 * s
        f = ImageFont.truetype(DISPLAY, int(size))
        while size > 30 * s and sum(d.textlength(c, font=f) for c in text.upper()) + 10 * s * (len(text) - 1) > w * SAFE:
            size -= 4 * s
            f = ImageFont.truetype(DISPLAY, int(size))
        small_size = 30 * s
        fs = ImageFont.truetype(DISPLAY_LIGHT, int(small_size))
        # (the line under the name shrunk to fit too, its spacing with it)
        while small_size > 14 * s and sum(d.textlength(c, font=fs) for c in small.upper()) + 8 * s * (len(small) - 1) > w * SAFE:
            small_size -= 2 * s
            fs = ImageFont.truetype(DISPLAY_LIGHT, int(small_size))
        spaced(d, (w / 2, y), text.upper(), f, ink + (255,), 10 * s, shadow=(0, 4 * s, (0, 0, 0, 170)))
        spaced(d, (w / 2, y + 74 * s), small.upper(), fs, gold + (235,), 8 * s, shadow=(0, 2 * s, (0, 0, 0, 160)))
    else:
        y = h * 0.82 + lift
        f = ImageFont.truetype(BOOK, int(40 * s))
        words = f'\u201c{text}\u201d' if kind == 'quote' else text
        # (wrapped to the safe width)
        lines, cur = [], ''
        for word in words.split():
            t = f'{cur} {word}'.strip()
            if d.textlength(t, font=f) > w * SAFE and cur:
                lines.append(cur)
                cur = word
            else:
                cur = t
        lines.append(cur)
        # (a soft dark band behind the words, so they read over a bright robe or a fire)
        band = Image.new('L', (w, h), 0)
        bd = ImageDraw.Draw(band)
        top = y - (len(lines) / 2 + 0.9) * 50 * s
        bottom = y + (len(lines) / 2 + (1.6 if small else 0.9)) * 50 * s
        bd.rectangle([0, top, w, bottom], fill=150)
        band = band.filter(ImageFilter.GaussianBlur(28 * s))
        shade = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        shade.putalpha(band)
        layer.alpha_composite(shade)
        for i, line in enumerate(lines):
            yy = y + (i - (len(lines) - 1) / 2) * 50 * s
            d.text((w / 2, yy + 3 * s), line, font=f, fill=(0, 0, 0, 170), anchor='mm')
            d.text((w / 2, yy), line, font=f, fill=ink + (255,), anchor='mm')
        if small:
            fs = ImageFont.truetype(SANS, int(22 * s))
            spaced(d, (w / 2, y + (len(lines) / 2 + 0.6) * 50 * s), ('\u2014 ' + small).upper(), fs, gold + (220,), 4 * s)
    # (soft: a whisper of blur keeps the edges from looking stuck on)
    layer = layer.filter(ImageFilter.GaussianBlur(0.4 * s))
    alpha = layer.getchannel('A').point(lambda v: int(v * k))
    layer.putalpha(alpha)
    return layer


def shimmer(a, t, boxes):
    """Heat in the air: the pixels in each box bent sideways and a little up and down by slow waves that rise, strongest in the box's
    middle and nothing at its edges (so no seam shows), the picture taken from where the bend points."""
    h, w, _ = a.shape
    for (s, e, x0, y0, x1, y1, px) in boxes:
        k = opacity(t, s, e, 0.3)
        if k <= 0:
            continue
        X0, X1, Y0, Y1 = int(x0 * w), int(x1 * w), int(y0 * h), int(y1 * h)
        bw, bh = X1 - X0, Y1 - Y0
        if bw < 4 or bh < 4:
            continue
        yy, xx = np.mgrid[0:bh, 0:bw].astype(np.float32)
        fx, fy = xx / bw, yy / bh
        env = (np.sin(np.pi * fx) * np.sin(np.pi * fy)) ** 0.8 * k
        amp = px * w / 720.0
        dx = amp * env * (np.sin(yy * 0.11 + t * 9.0 + np.sin(xx * 0.05 + t * 3.1) * 1.5) * 0.7 + np.sin(yy * 0.23 - t * 13.0 + xx * 0.03) * 0.3)
        dy = amp * 0.5 * env * np.sin(xx * 0.09 + t * 7.0 + yy * 0.06)
        sx = np.clip((xx + X0 + dx).round().astype(np.int32), 0, w - 1)
        sy = np.clip((yy + Y0 + dy).round().astype(np.int32), 0, h - 1)
        a[Y0:Y1, X0:X1] = a[sy, sx]
    return a


def glow_at(t, glows):
    """How much of the grade's glow is laid at `t`: 1 unless a stretch of `glows` covers it."""
    for (t0, t1, k) in glows:
        if t0 <= t < t1:
            return k
    return 1.0


def flash(a, t, flashes):
    """A flash: the picture blown towards a colour at `at`, falling back over `length`."""
    for (at, length, colour) in flashes:
        if at - 1.5 / FPS <= t <= at + length:
            k = clamp((t - at + 1.5 / FPS) / (1.5 / FPS)) if t < at else (1 - (t - at) / length) ** 2
            a = a + (np.array(colour, dtype=np.float32) - a) * k
    return a


def opacity(t, a, b, fade=0.45):
    if t < a or t > b:
        return 0.0
    return min(1.0, (t - a) / fade, (b - t) / fade)


# ---- the film -------------------------------------------------------------------------------------------------------------------------

def main():
    src = os.path.join(FRAMES, FILM)
    frames = sorted(f for f in os.listdir(src) if f.startswith('f') and f.endswith('.png'))
    n = len(frames)
    total = n / FPS
    dst = os.path.join(OUT, NAME + '-graded')
    os.makedirs(dst, exist_ok=True)
    for i, name in enumerate(frames):
        t = i / FPS
        im = Image.open(os.path.join(src, name)).convert('RGB')
        if spec.get('shimmer'):
            im = Image.fromarray(shimmer(np.asarray(im).copy(), t, spec['shimmer']))
        a = grade(im, i, glow_at(t, spec.get('glow', ())))
        if spec.get('flashes'):
            a = np.clip(flash(a, t, spec['flashes']), 0, 1)
        # (a dip through black at each cut, three frames each side, but for a hard cut; a fade in and out)
        dip = 1.0
        hard = spec.get('hard', ())
        for c in spec['cuts']:
            if any(abs(c - x) < 0.5 / FPS for x in hard):
                continue
            dip = min(dip, clamp(abs(t - c) / (3 / FPS)))
        dip = min(dip, clamp(t / 0.6), clamp((total - t) / 0.8))
        a *= dip
        out = Image.fromarray((a * 255).astype(np.uint8)).convert('RGBA')
        for (s, e, kind, text, small) in spec['captions']:
            k = opacity(t, s, e)
            if k > 0:
                out.alpha_composite(caption_layer(out.width, out.height, kind, text, small, k))
        out.convert('RGB').save(os.path.join(dst, name))
        if i % 48 == 0:
            print('graded', i, '/', n, flush=True)
    sound = mix(total)
    encode(dst, sound, total)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def mix(total):
    """The sound (`music` one track, or a list of pieces: `mix_pieces`): the music from its start, faded in and out, with the cues laid at their times; written as Opus in a WAV-free stream."""
    if isinstance(spec['music'], list):
        return mix_pieces(total)
    music, start, vol = spec['music']
    inputs = ['-ss', str(start), '-t', f'{total:.3f}', '-i', os.path.join(ROOT, 'src/audio', music)]
    filters = [f'[0:a]volume={vol},afade=t=in:d=1.2,afade=t=out:st={max(0, total - 1.6):.2f}:d=1.6[m]']
    labels = ['[m]']
    for i, (at, cue, v) in enumerate(spec['sounds'], start=1):
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        filters.append(f'[{i}:a]volume={v},adelay={ms}|{ms}[s{i}]')
        labels.append(f'[s{i}]')
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,apad=whole_dur={total:.3f},atrim=0:{total:.3f},alimiter=limit=0.9[a]")
    out = os.path.join(OUT, NAME + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


def mix_pieces(total):
    """The sound: the music's pieces, each faded in and out over its own ends so they crossfade where they meet, with the cues laid at
    their times; the whole faded in and out with the picture and held under a limiter, and padded with silence to the picture's length
    (a piece that ends early would otherwise cut the film short)."""
    inputs, filters, labels = [], [], []
    n = 0
    for (music, start, at, length, vol) in spec['music']:
        inputs += ['-ss', str(start), '-t', f'{length:.3f}', '-i', os.path.join(ROOT, 'src/audio', music)]
        ms = int(at * 1000)
        fade_in = 1.2 if at == 0 else 0.5
        filters.append(f'[{n}:a]volume={vol},afade=t=in:d={fade_in},afade=t=out:st={max(0, length - 0.6):.2f}:d=0.6,adelay={ms}|{ms}[m{n}]')
        labels.append(f'[m{n}]')
        n += 1
    for (at, cue, v) in spec['sounds']:
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        filters.append(f'[{n}:a]volume={v},adelay={ms}|{ms}[s{n}]')
        labels.append(f'[s{n}]')
        n += 1
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,apad=whole_dur={total:.3f},atrim=0:{total:.3f},afade=t=out:st={max(0, total - 1.4):.2f}:d=1.4,"
                   "alimiter=limit=0.9[a]")
    out = os.path.join(OUT, NAME + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


def encode(frames, sound, total):
    pattern = os.path.join(frames, 'f%04d.png')
    webm = os.path.join(OUT, NAME + '.webm')
    mp4 = os.path.join(OUT, NAME + '.mp4')
    which = os.environ.get('ENCODINGS', 'webm,mp4').split(',')
    common = ['-framerate', str(FPS), '-i', pattern]
    made = []
    if 'webm' in which:
        # (VP9, two passes at a constant quality with a ceiling on the rate, so a film of about fifteen seconds stays near three megabytes)
        log = os.path.join(OUT, NAME + '.vp9log')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-c:v', 'libvpx-vp9', '-b:v', '1300k', '-maxrate', '1800k', '-crf', '34', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-pass', '1', '-passlogfile', log, '-an', '-f', 'null', '/dev/null'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-i', sound, '-c:v', 'libvpx-vp9', '-b:v', '1300k', '-maxrate', '1800k', '-crf', '34', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-pass', '2', '-passlogfile', log, '-c:a', 'libopus', '-b:a', '96k', '-shortest', webm], check=True)
        made.append(webm)
    if 'mp4' in which:
        # (the rate ceiling follows the frame's size: 1.5 Mbit/s at 720 x 1280, about 2.5 MB for fifteen seconds; 3.4 at 1080 x 1920)
        w = Image.open(os.path.join(frames, sorted(os.listdir(frames))[0])).width
        rate = int(1500 * (w / 720) ** 2)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-i', sound, '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', f'{rate}k', '-bufsize', f'{2 * rate}k', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '112k', '-shortest', mp4], check=True)
        made.append(mp4)
    for p in made:
        print(p, round(os.path.getsize(p) / 1e6, 2), 'MB')
    for p in os.listdir(OUT):
        if p.startswith(NAME + '.vp9log'):
            os.remove(os.path.join(OUT, p))


main()
