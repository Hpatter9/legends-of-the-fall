"""SHADOW-PLAY (README.md): everything done to a film but drawing it. A film is a folder in `films/` with `film.js` (the play) and `film.json` (its
figures, lands, music, cues, length).

    python3 tools/shadow-play/make.py cut <film>                      cut its paper: figures, walks, the glass's colours (into its work/)
    python3 tools/shadow-play/make.py look <film> 1,2.5,4 [cols] [px]  stills at those times on a sheet: work/stills/sheet.jpg
    python3 tools/shadow-play/make.py run <film>                      a quick look at the whole film, six frames a second: work/run.jpg
    python3 tools/shadow-play/make.py film <film>                     the whole film, finished: src/films/<out>.mp4 (or "sample" in film.json), and
                                                                     its contact sheet in docs/samples/shadow-play/
    python3 tools/shadow-play/make.py sound <film>                    the sound again under the picture already drawn
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

KIT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(KIT, '..', '..'))
LUFS = -23.0
WORKERS = 3


def paper(alpha, blur, scale=1.0):
    """An alpha as cut paper: larger if asked, blurred, then pulled hard to black or clear with a soft pixel of edge."""
    if scale != 1.0:
        alpha = alpha.resize((round(alpha.width * scale), round(alpha.height * scale)), Image.LANCZOS)
    a = alpha.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * 5 + 128))))
    out = Image.new('RGBA', a.size, (0, 0, 0, 0)); out.putalpha(a)
    return out


def body(alpha):
    """A battle frame without what floats free of the body (a spell's sparks): the piece found from the frame's middle column."""
    hard = alpha.point(lambda v: 255 if v > 100 else 0); w, h = hard.size
    for y in range(h * 2 // 3, 0, -1):
        if hard.getpixel((w // 2, y)):
            ImageDraw.floodfill(hard, (w // 2, y), 128); break
    return Image.composite(alpha, Image.new('L', alpha.size, 0), hard.point(lambda v: 255 if v == 128 else 0))


def cut(d, c):
    """figures: name: [file, scale, blur]; strips: name: [sheet, frame w, frame h, row, frames, scale, blur, first column?]; lands: names in src/art/cine."""
    w = os.path.join(d, 'work'); os.makedirs(w, exist_ok=True); src = lambda p: Image.open(os.path.join(ROOT, p)).convert('RGBA')
    for n, (f, scale, blur) in c.get('figures', {}).items(): paper(src(f).split()[3], blur, scale).save(os.path.join(w, n + '.png'))
    for n, (f, fw, fh, row, count, scale, blur, *first) in c.get('strips', {}).items():
        im, x0 = src(f), first[0] if first else 0; sw, sh = round(fw * scale), round(fh * scale); out = Image.new('RGBA', (sw * count, sh), (0, 0, 0, 0))
        for i in range(count): out.paste(paper(body(im.crop(((x0 + i) * fw, row * fh, (x0 + i + 1) * fw, (row + 1) * fh)).split()[3]), blur, scale), (i * sw, 0))
        out.save(os.path.join(w, n + '.png'))
    for l in c.get('lands', []): src('src/art/cine/land-%s.webp' % l).convert('RGB').resize((384, 576), Image.LANCZOS).save(os.path.join(w, 'land-%s.jpg' % l), quality=90)


def node(d, *a, **k): return subprocess.Popen(['node', os.path.join(KIT, 'render.mjs'), d, *map(str, a)], **k)


def look(d, times, cols=6, cw=300):
    ts = [float(x) for x in times.split(',')]; k = min(WORKERS, len(ts)); ps = [node(d, '--still', ','.join(map(str, ts[i::k]))) for i in range(k)]
    if any([p.wait() for p in ps]): sys.exit(1)
    ch = cw * 16 // 9; sh = Image.new('RGB', (cols * cw, -(-len(ts) // cols) * ch))
    for i, t in enumerate(ts): sh.paste(Image.open(os.path.join(d, 'work/stills/t%.2f.png' % t)).convert('RGB').resize((cw, ch), Image.LANCZOS), (i % cols * cw, i // cols * ch))
    sh.save(os.path.join(d, 'work/stills/sheet.jpg'), quality=90)


def parts(d, length, step):
    """The frames, drawn by several browsers side by side, each a stretch of the film; joined."""
    w = os.path.join(d, 'work'); f = round(length * 30 / WORKERS / step) * step; cuts = [i * f / 30 for i in range(WORKERS)] + [length]
    ps = [node(d, '--from', cuts[i], '--to', cuts[i + 1], '--step', step, '--out', os.path.join(w, 'p%d.mp4' % i), stdout=open(os.path.join(w, 'p%d.log' % i), 'w'), stderr=subprocess.STDOUT) for i in range(WORKERS)]
    if any([p.wait() for p in ps]): sys.exit('a render failed: see ' + w + '/p*.log')
    open(os.path.join(w, 'parts.txt'), 'w').write(''.join("file 'p%d.mp4'\n" % i for i in range(WORKERS)))
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(w, 'parts.txt'), '-c', 'copy', os.path.join(w, 'run.mp4' if step > 1 else 'video.mp4')])


def sheet(video, out, fps, cols, cw=180):
    n = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video])) * fps
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', f'fps={fps},scale={cw}:-1,tile={cols}x{-(-round(n) // cols)}', '-frames:v', '1', '-q:v', '3', out])


def loudness(f):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-vn', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


def sound(d, c, video, out):
    """music: [file, from in the file, at, length, volume, fade in, fade out]; cues: [at, cue, volume, speed?]. Mixed, then set to the films' one loudness."""
    L, cmd, fl, lab, n = c['length'], ['ffmpeg', '-v', 'error', '-y'], [], [], 0
    for f, src, at, ln, vol, fi, fo in c['music']:
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f + '.opus')]; ms = round(at * 1000)
        fl.append(f'[{n}:a]aformat=channel_layouts=stereo:sample_rates=48000,atrim={src}:{src + ln},asetpts=PTS-STARTPTS,volume={vol},afade=t=in:d={fi},afade=t=out:st={ln - fo}:d={fo},adelay={ms}|{ms}[a{n}]'); lab.append(f'[a{n}]'); n += 1
    for at, f, vol, *sp in c['cues']:
        cmd += ['-i', os.path.join(ROOT, 'src/sfx/cues', f + '.opus')]; ms = round(at * 1000); r = f'asetrate={round(48000 * sp[0])},aresample=48000,' if sp else ''
        fl.append(f'[{n}:a]aformat=channel_layouts=stereo:sample_rates=48000,{r}volume={vol},adelay={ms}|{ms}[a{n}]'); lab.append(f'[a{n}]'); n += 1
    fl.append(f"{''.join(lab)}amix=inputs={n}:normalize=0,apad=whole_dur={L},atrim=0:{L},afade=t=out:st={L - 0.6}:d=0.6[a]")
    wav = os.path.join(d, 'work/mix.wav'); subprocess.check_call(cmd + ['-filter_complex', ';'.join(fl), '-map', '[a]', '-c:a', 'pcm_f32le', wav]); g = LUFS - loudness(wav)
    for _ in range(3):   # (the limiter takes a little off; made good)
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-af', f'volume={g:.2f}dB,alimiter=limit=0.7:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out])
        e = LUFS - loudness(out)
        if abs(e) < 0.25: break
        g += e


def finish(d, c, name):
    w = os.path.join(d, 'work'); v = os.path.join(w, 'video.mp4'); small = os.path.join(w, 'small.mp4')
    for p in ('1', '2'): subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', v, '-c:v', 'libx264', '-preset', 'slower', '-b:v', '%dk' % c.get('kbps', 1150), '-pass', p, '-passlogfile', os.path.join(w, 'x264'), '-pix_fmt', 'yuv420p', '-an', '-f', 'mp4', small])
    seal(d, c, name, small)


def seal(d, c, name, small):
    s = os.path.join(ROOT, 'docs/samples/shadow-play'); os.makedirs(s, exist_ok=True); out = os.path.join(ROOT, c['sample'] if 'sample' in c else 'src/films/%s.mp4' % c.get('out', name)); os.makedirs(os.path.dirname(out), exist_ok=True)
    sound(d, c, small, out); sheet(out, os.path.join(s, name + '-sheet.jpg'), 4, 12); print(out, os.path.getsize(out), 'bytes,', loudness(out), 'LUFS')


if __name__ == '__main__':
    do, name = sys.argv[1:3]; d = os.path.join(KIT, 'films', name); c = json.load(open(os.path.join(d, 'film.json')))
    if do == 'cut' or not os.path.isdir(os.path.join(d, 'work')): cut(d, c)
    if do == 'look': look(d, sys.argv[3], *map(int, sys.argv[4:6]))
    if do == 'run': parts(d, c['length'], 5); sheet(os.path.join(d, 'work/run.mp4'), os.path.join(d, 'work/run.jpg'), 6, 15, 128)
    if do == 'film': cut(d, c); parts(d, c['length'], 1); finish(d, c, name)
    if do == 'sound': seal(d, c, name, os.path.join(d, 'work/small.mp4'))
