"""KEEP-GROWS-FILMS: finishes a film from its rendered frames, a copy of tools/eidolon-film/post.py with three changes for the keep's films:
- over the settle into the map's view (script.py's `settle`) the film's grade is eased into the Castle map's own finish (the warm grade and
  the painterly smoothing of tools/keep-map/blender/post.py, laid on every piece of the map), so the last frame looks as the map does;
- no fade out at the end: the film hands over to the map on its last frame (it still fades in);
- a glint (a four-pointed star of light) where film.py says the highest finial is on the screen as the lights come on.

As the kit's: a grade (a glow round everything bright, a filmic curve, a vignette,
a fine grain), a short dip through black at each cut, a fade in and out, the captions laid in the game's own faces, then the sound (the
game's music with fire, wind and bell cues under it) and the two encodings: VP9 in WebM and H.264 in MP4.

Run: python3 tools/eidolon-film/post.py <film> <frames dir> <out dir>       (pip install numpy pillow fonttools brotli; ffmpeg)
"""
import importlib.util, json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import FILMS

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
spec = FILMS[FILM]
# (the map's own finish, loaded from its file: grade() and paint())
_mp = importlib.util.spec_from_file_location('keep_map_post', os.path.join(ROOT, 'tools/keep-map/blender/post.py'))
MAP_POST = importlib.util.module_from_spec(_mp)
_mp.loader.exec_module(MAP_POST)


def map_finish(im):
    return np.asarray(MAP_POST.paint(MAP_POST.grade(im)), dtype=np.float32) / 255.0


def glint(w, h, g):
    """A star of light: two long thin rays and two short ones round a soft bright core, at (x, y) on the screen (0 to 1), its strength k."""
    layer = Image.new('RGB', (w, h), (0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y, k = g['x'] * w, g['y'] * h, g['k']
    s = w / 720
    for ang, length in ((0, 120), (90, 120), (45, 40), (135, 40)):
        a = math.radians(ang)
        L = length * s * (0.6 + 0.4 * k)
        for width, col in ((7, (120, 90, 40)), (3, (255, 235, 180))):
            d.line([(x - math.cos(a) * L, y - math.sin(a) * L), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=col, width=max(1, int(width * s)))
    d.ellipse([x - 9 * s, y - 9 * s, x + 9 * s, y + 9 * s], fill=(255, 245, 210))
    layer = layer.filter(ImageFilter.GaussianBlur(2.2 * s))
    return np.asarray(layer, dtype=np.float32) / 255.0 * k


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

def grade(im, f):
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
    a = a + glow * 0.9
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
    dst = os.path.join(OUT, FILM + '-graded')
    os.makedirs(dst, exist_ok=True)
    for i, name in enumerate(frames):
        t = i / FPS
        im = Image.open(os.path.join(src, name)).convert('RGB')
        a = grade(im, i)
        side = os.path.join(src, name[:-4] + '.json')
        g = json.load(open(side)) if os.path.exists(side) else None
        if g:
            a = np.clip(a + glint(im.width, im.height, g) * 1.4, 0, 1)
        # (the settle: the film's grade eased into the map's own finish)
        sa, sb = spec['settle']
        k = clamp((t - sa) / (sb - sa))
        k = k * k * (3 - 2 * k)
        if k > 0:
            a = a * (1 - k) + map_finish(im) * k
        # (a dip through black at each cut, three frames each side; a fade in and out)
        dip = 1.0
        for c in spec['cuts']:
            dip = min(dip, clamp(abs(t - c) / (3 / FPS)))
        dip = min(dip, clamp(t / 0.6))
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
    """The sound: the music from its start, faded in and out, with the cues laid at their times; written as Opus in a WAV-free stream."""
    music, start, vol = spec['music']
    inputs = ['-ss', str(start), '-t', f'{total:.3f}', '-i', os.path.join(ROOT, 'src/audio', music)]
    filters = [f'[0:a]volume={vol},afade=t=in:d=1.2,afade=t=out:st={max(0, total - 1.6):.2f}:d=1.6[m]']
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


def encode(frames, sound, total):
    pattern = os.path.join(frames, 'f%04d.png')
    webm = os.path.join(OUT, FILM + '.webm')
    mp4 = os.path.join(OUT, FILM + '.mp4')
    # (VP9, two passes at a constant quality with a ceiling on the rate, so a film of about fifteen seconds stays near three megabytes)
    common = ['-framerate', str(FPS), '-i', pattern]
    log = os.path.join(OUT, FILM + '.vp9log')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-c:v', 'libvpx-vp9', '-b:v', '1300k', '-maxrate', '1800k', '-crf', '34', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-pass', '1', '-passlogfile', log, '-an', '-f', 'null', '/dev/null'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-i', sound, '-c:v', 'libvpx-vp9', '-b:v', '1300k', '-maxrate', '1800k', '-crf', '34', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-pass', '2', '-passlogfile', log, '-c:a', 'libopus', '-b:a', '96k', '-shortest', webm], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *common, '-i', sound, '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', '1500k', '-bufsize', '3000k', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '112k', '-shortest', mp4], check=True)
    for p in (webm, mp4):
        print(p, round(os.path.getsize(p) / 1e6, 2), 'MB')
    for p in os.listdir(OUT):
        if p.startswith(FILM + '.vp9log'):
            os.remove(os.path.join(OUT, p))


main()
