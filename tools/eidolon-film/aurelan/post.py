"""EIDOLON-FILM, Aurelan: finishes a film from its rendered frames (film.py), in Aurelan's own hand rather than the shared post.py's:

- the grade: warm and lifted, never black (the darks held at a warm brown), a soft diffusion over everything and a gold halation round
  the bright parts, highlights rolling off to cream, a light warm vignette, a fine grain;
- the cuts: a bloom of warm light (the picture brightening to cream and back over five frames), where Askel's dip through black; the
  film opens out of a warm dark and closes into cream;
- the captions: the title in IM Fell English, gold-leafed (a vertical gold gradient) with a glint sweeping across it as it shows and a small
  sun above; spoken lines in the italic book face with a warm glow behind them; the name over a faint halo of rays;
- the sound: the game's music, its cues, and a choir swelling with the light (voices synthesised here on the film's chord: each voice a
  sum of harmonics shaped by the vowel "ah", a slow vibrato, a long warm reverb);
- one encoding: H.264 in MP4 (`faststart`), under about 3 MB.

Run: python3 tools/eidolon-film/aurelan/post.py <film> <frames dir> <out dir>      (pip install numpy pillow fonttools brotli; ffmpeg)
"""
import math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from script import FILMS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FPS = 24
FILM, FRAMES, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
spec = FILMS[FILM]


def face(family, weight, style='normal'):
    """One of the game's faces as TrueType (the game ships WOFF2), made once."""
    src = os.path.join(ROOT, f'node_modules/@fontsource/{family}/files/{family}-latin-{weight}-{style}.woff2')
    dst = os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{family}-{weight}-{style}.ttf')
    if not os.path.exists(dst):
        from fontTools.ttLib import TTFont
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        f = TTFont(src)
        f.flavor = None
        f.save(dst)
    return dst


TITLE = face('im-fell-english', 400, 'normal')
BOOK = face('im-fell-english', 400, 'italic')
NAME = face('cinzel-decorative', 700)
SANS = face('alegreya-sans', 700)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


# ---- the grade ------------------------------------------------------------------------------------------------------------------------

def grade(im, f):
    a = np.asarray(im, dtype=np.float32) / 255.0
    h, w, _ = a.shape
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    small = Image.fromarray((a * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    # (a soft diffusion over everything: the picture's own light, blurred, laid back thinly, as through a fine veil)
    soft = np.asarray(small.filter(ImageFilter.GaussianBlur(6)).resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0
    a = a * 0.92 + np.maximum(a, soft) * 0.08
    # (a gold halation round the bright parts, wide)
    bright = np.clip((luma - 0.5) / 0.5, 0, 1)[..., None] * a
    bs = Image.fromarray((bright * 255).astype(np.uint8)).resize((w // 4, h // 4), Image.BILINEAR)
    halo = np.zeros_like(a)
    for r, k in ((4, 0.5), (14, 0.45), (36, 0.35)):
        halo += np.asarray(bs.filter(ImageFilter.GaussianBlur(r)).resize((w, h), Image.BILINEAR), dtype=np.float32) / 255.0 * k
    a = a + halo * np.array([1.0, 0.82, 0.55], dtype=np.float32) * 0.8
    # (highlights rolling off to cream; the darks lifted and held at a warm brown: never black)
    # (depth first: the haze lifts everything, so the middle tones are pressed apart round a warm middle grey)
    a = np.clip(0.5 + (a - 0.46) * 1.32, 0, None)
    a = 1 - np.exp(-a * 1.25)
    a = a / (1 - math.exp(-1.25))
    floor = np.array([0.05, 0.032, 0.02], dtype=np.float32)
    a = floor + a * (1 - floor)
    a = a * np.array([1.03, 1.0, 0.92], dtype=np.float32)
    # (a light vignette, warm: the edges sink towards amber, not black)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = ((xx - w / 2) / (w * 0.7)) ** 2 + ((yy - h / 2) / (h * 0.65)) ** 2
    v = (0.3 * np.clip(d, 0, 1) ** 1.6)[..., None]
    a = a * (1 - v) + v * np.array([0.16, 0.09, 0.04], dtype=np.float32) * a * 2
    rng = np.random.default_rng(f * 4241 + 7)
    a += rng.standard_normal((h, w, 1)).astype(np.float32) * 0.009
    return np.clip(a, 0, 1)


def bloom(a, k):
    """The cut's bloom of light: the picture brightened towards cream by `k` (0 to 1)."""
    cream = np.array([1.0, 0.95, 0.84], dtype=np.float32)
    return a * (1 - k) + (1 - (1 - a) * (1 - cream * 0.9)) * k * 0.4 + cream * k * 0.6


# ---- the captions ---------------------------------------------------------------------------------------------------------------------

GOLD_TOP, GOLD_BOTTOM = np.array([255, 243, 205]), np.array([214, 150, 58])
CREAM = (255, 246, 226)


def gold_text(size_wh, draw_fn, glint=None):
    """Text drawn by `draw_fn` on a mask, filled with gold leaf (pale at its top, deep at its foot) and a glint band at `glint` (0 to 1
    across the width, or None)."""
    w, h = size_wh
    mask = Image.new('L', (w, h), 0)
    draw_fn(ImageDraw.Draw(mask))
    box = mask.getbbox()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    if not box:
        return out
    y0, y1 = box[1], box[3]
    yy = np.clip((np.arange(h, dtype=np.float32) - y0) / max(1, y1 - y0), 0, 1)[:, None, None]
    col = GOLD_TOP[None, None] * (1 - yy) + GOLD_BOTTOM[None, None] * yy
    col = np.broadcast_to(col, (h, w, 3)).copy()
    if glint is not None:
        xx = np.arange(w, dtype=np.float32)[None, :, None]
        gx = box[0] + (box[2] - box[0]) * glint + (yy - 0.5) * 30
        g = np.exp(-((xx - gx) / 26.0) ** 2)
        col = col + (255 - col) * g * 0.9
    out = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert('RGBA')
    out.putalpha(mask)
    return out


def shadow_of(layer, radius, colour=(60, 30, 8), strength=170):
    """A soft warm glow behind text, from its own shape (to read over a bright window)."""
    a = layer.getchannel('A').filter(ImageFilter.GaussianBlur(radius)).point(lambda v: min(255, int(v * strength / 100)))
    sh = Image.new('RGBA', layer.size, (*colour, 0))
    sh.putalpha(a)
    return sh


def sun_emblem(d, cx, cy, r, alpha):
    """A small sun: a ring and twelve rays, gold."""
    c = (240, 205, 130, int(alpha))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=c, width=max(1, int(r / 5)))
    d.ellipse((cx - r * 0.35, cy - r * 0.35, cx + r * 0.35, cy + r * 0.35), fill=c)
    for i in range(12):
        a = i / 12 * math.tau
        l = r * (1.9 if i % 2 == 0 else 1.55)
        d.line([(cx + math.cos(a) * r * 1.25, cy + math.sin(a) * r * 1.25), (cx + math.cos(a) * l, cy + math.sin(a) * l)], fill=c, width=max(1, int(r / 6)))


def fit(text, path, size, max_w, d):
    f = ImageFont.truetype(path, int(size))
    while size > 16 and d.textlength(text, font=f) > max_w:
        size -= 2
        f = ImageFont.truetype(path, int(size))
    return f


def wrap(text, f, max_w, d):
    lines, cur = [], ''
    for word in text.split():
        t = f'{cur} {word}'.strip()
        if d.textlength(t, font=f) > max_w and cur:
            lines.append(cur)
            cur = word
        else:
            cur = t
    lines.append(cur)
    return lines


def caption_layer(w, h, kind, text, small, k, t_in):
    """One caption as a see-through layer at opacity `k`; `t_in` its seconds since it began (for the glint and the slow rise)."""
    s = w / 720
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    probe = ImageDraw.Draw(layer)
    lift = (1 - k) * 14 * s
    if kind == 'title':
        y = h * 0.2 - lift
        f = fit(text, TITLE, 76 * s, w * 0.84, probe)
        glint = clamp((t_in - 0.3) / 1.6) if t_in < 2.0 else None
        g = gold_text((w, h), lambda d: d.text((w / 2, y), text, font=f, fill=255, anchor='mm'), glint)
        layer.alpha_composite(shadow_of(g, 12 * s, strength=230))
        layer.alpha_composite(g)
        d = ImageDraw.Draw(layer)
        sun = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        sun_emblem(ImageDraw.Draw(sun), w / 2, y - 84 * s, 13 * s, 255)
        layer.alpha_composite(shadow_of(sun, 6 * s, strength=160))
        layer.alpha_composite(sun)
        sub = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        fs = ImageFont.truetype(BOOK, int(34 * s))
        ImageDraw.Draw(sub).text((w / 2, y + 66 * s), small, font=fs, fill=(255, 236, 190, 255), anchor='mm')
        layer.alpha_composite(shadow_of(sub, 8 * s, strength=220))
        layer.alpha_composite(sub)
    elif kind == 'name':
        y = h * 0.76 - lift
        f = fit(text, NAME, 96 * s, w * 0.84, probe)
        # (a faint halo of rays behind the name, turning slowly)
        rays = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        rd = ImageDraw.Draw(rays)
        for i in range(24):
            a = i / 24 * math.tau + t_in * 0.12
            l = (150 if i % 2 == 0 else 105) * s
            rd.line([(w / 2 + math.cos(a) * 40 * s, y + math.sin(a) * 40 * s), (w / 2 + math.cos(a) * l * 1.6, y + math.sin(a) * l)],
                    fill=(255, 226, 160, 70), width=max(1, int(3 * s)))
        rays = rays.filter(ImageFilter.GaussianBlur(2.5 * s))
        layer.alpha_composite(rays)
        glint = clamp((t_in - 0.2) / 1.4) if t_in < 1.8 else None
        g = gold_text((w, h), lambda d: d.text((w / 2, y), text, font=f, fill=255, anchor='mm'), glint)
        layer.alpha_composite(shadow_of(g, 12 * s, strength=160))
        layer.alpha_composite(g)
        d = ImageDraw.Draw(layer)
        fs = fit(small, BOOK, 38 * s, w * 0.86, probe)
        d.text((w / 2, y + 78 * s + 2 * s), small, font=fs, fill=(60, 30, 8, 170), anchor='mm')
        d.text((w / 2, y + 78 * s), small, font=fs, fill=CREAM + (245,), anchor='mm')
    else:
        y = h * 0.16 - lift
        f = ImageFont.truetype(BOOK, int(40 * s))
        words = f'\u201c{text}\u201d' if kind == 'quote' else text
        lines = wrap(words, f, w * 0.8, probe)
        txt = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        td = ImageDraw.Draw(txt)
        for i, line in enumerate(lines):
            td.text((w / 2, y + i * 52 * s), line, font=f, fill=CREAM + (255,), anchor='mm')
        if small:
            fs = ImageFont.truetype(SANS, int(22 * s))
            td.text((w / 2, y + len(lines) * 52 * s + 6 * s), small.upper(), font=fs, fill=(244, 205, 128, 235), anchor='mm')
        # (a deep warm glow behind the words, twice: they must read over a bright window or a sunrise)
        layer.alpha_composite(shadow_of(txt, 22 * s, colour=(46, 20, 4), strength=260))
        layer.alpha_composite(shadow_of(txt, 7 * s, colour=(40, 16, 2), strength=230))
        layer.alpha_composite(txt)
    layer = layer.filter(ImageFilter.GaussianBlur(0.35 * s))
    layer.putalpha(layer.getchannel('A').point(lambda v: int(v * k)))
    return layer


def opacity(t, a, b, fade=0.55):
    if t < a or t > b:
        return 0.0
    return min(1.0, (t - a) / fade, (b - t) / fade)


# ---- the choir ------------------------------------------------------------------------------------------------------------------------

def choir(total, c, rate=48000):
    """Voices singing "ah" on a chord, swelling with the light: each note six voices a little out of tune with each other, each voice a
    sum of harmonics weighted by the vowel's formants (about 800, 1150 and 2900 Hz) and by 1/n, with a slow vibrato; the swell rising
    from `start` to `peak`, held, gone by `end`; then a long, warm reverb."""
    n = int(total * rate)
    t = np.arange(n, dtype=np.float64) / rate
    env = np.clip((t - c['start']) / max(0.1, c['peak'] - c['start']), 0, 1) ** 1.6
    env *= np.clip((c['end'] - t) / 1.6, 0, 1)
    out = np.zeros(n)

    def formant(fr):
        return (np.exp(-((fr - 800) / 220) ** 2) * 1.0 + np.exp(-((fr - 1150) / 260) ** 2) * 0.6 + np.exp(-((fr - 2900) / 400) ** 2) * 0.25 + 0.06)

    def voices(chord, gate):
        acc = np.zeros(n)
        for ni, f0 in enumerate(chord):
            for v in range(6):
                det = 2 ** ((v - 2.5) * 6 / 1200)
                vib = 1 + 0.004 * np.sin(2 * np.pi * (4.6 + 0.3 * v) * t + v * 1.7)
                phase = 2 * np.pi * np.cumsum(f0 * det * vib) / rate
                for hn in range(1, 14):
                    fr = f0 * hn
                    if fr > 6000:
                        break
                    acc += np.sin(hn * phase + v * hn) * formant(fr) / hn
        return acc * gate

    if 'then' in c:
        turn = np.clip((t - c['turn']) / 0.8, 0, 1)
        out = voices(c['chord'], 1 - turn) + voices(c['then'], turn)
    else:
        out = voices(c['chord'], 1.0)
    out *= env
    out /= max(1e-6, np.abs(out).max())
    # (the reverb: the voices convolved with a long, darkening tail of noise, a stone hall's)
    rng = np.random.default_rng(5)
    L = int(3.2 * rate)
    tail = rng.standard_normal(L) * np.exp(-np.arange(L) / rate * 2.1)
    kern = np.ones(32) / 32
    tail = np.convolve(tail, kern, mode='same')
    wet = np.fft.irfft(np.fft.rfft(out, n + L) * np.fft.rfft(tail, n + L), n + L)[:n]
    wet /= max(1e-6, np.abs(wet).max())
    mix = (out * 0.45 + wet * 0.75) * c['level']
    stereo = np.stack([mix, np.roll(mix, int(0.011 * rate))], -1)
    path = os.path.join(OUT, FILM + '.choir.wav')
    with wave.open(path, 'wb') as wv:
        wv.setnchannels(2)
        wv.setsampwidth(2)
        wv.setframerate(rate)
        wv.writeframes((np.clip(stereo, -1, 1) * 32000).astype(np.int16).tobytes())
    return path


def mix(total):
    music, start, vol = spec['music']
    inputs = ['-ss', str(start), '-t', f'{total:.3f}', '-i', os.path.join(ROOT, 'src/audio', music), '-i', choir(total, spec['choir'])]
    filters = [f'[0:a]volume={vol},afade=t=in:d=1.5,afade=t=out:st={max(0, total - 2.0):.2f}:d=2.0[m]', '[1:a]volume=1.0[c]']
    labels = ['[m]', '[c]']
    for i, (at, cue, v) in enumerate(spec['sounds'], start=2):
        inputs += ['-i', os.path.join(ROOT, 'src/sfx/cues', cue)]
        ms = int(at * 1000)
        filters.append(f'[{i}:a]volume={v},adelay={ms}|{ms}[s{i}]')
        labels.append(f'[s{i}]')
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,atrim=0:{total:.3f},alimiter=limit=0.9[a]")
    out = os.path.join(OUT, FILM + '.sound.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)
    return out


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
        a = grade(Image.open(os.path.join(src, name)).convert('RGB'), i)
        # (the cuts: a bloom of light over five frames, peaking on the cut; the film opening out of a warm dark, closing into cream)
        k = 0.0
        for c in spec['cuts']:
            k = max(k, clamp(1 - abs(t - c) / (2.5 / FPS)))
        a = bloom(a, k)
        a = a * clamp(t / 0.7) + np.array([0.05, 0.032, 0.02], dtype=np.float32) * (1 - clamp(t / 0.7))
        a = bloom(a, clamp((t - (total - 0.9)) / 0.9) ** 1.5)
        out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
        for (s0, e, kind, text, small) in spec['captions']:
            ok = opacity(t, s0, e)
            if ok > 0:
                out.alpha_composite(caption_layer(out.width, out.height, kind, text, small, ok, t - s0))
        out.convert('RGB').save(os.path.join(dst, name))
        if i % 48 == 0:
            print('graded', i, '/', n, flush=True)
    sound = mix(total)
    mp4 = os.path.join(OUT, FILM + '.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(dst, 'f%04d.png'), '-i', sound,
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '1400k', '-bufsize', '2800k', '-pix_fmt', 'yuv420p',
                    '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '112k', '-shortest', mp4], check=True)
    print(mp4, round(os.path.getsize(mp4) / 1e6, 2), 'MB')


main()
