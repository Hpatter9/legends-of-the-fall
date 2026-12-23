"""SHADOW-PLAY (README.md): everything done to a film but drawing it. A film is a folder in `films/` with `film.js` (the play) and `film.json` (its
figures, lands, music, cues, length).

    python3 tools/shadow-play/make.py cut <film>                      cut its paper: figures, walks, the glass's colours (into its work/)
    python3 tools/shadow-play/make.py look <film> 1,2.5,4 [cols] [px]  stills at those times on a sheet: work/stills/sheet.jpg
    python3 tools/shadow-play/make.py run <film>                      a quick look at the whole film, six frames a second: work/run.jpg
    python3 tools/shadow-play/make.py film <film>                     the whole film, finished: src/films/<out>.mp4 (or "sample" in film.json), and
                                                                     its contact sheet in docs/samples/shadow-play/
    python3 tools/shadow-play/make.py mend <film> 3.5 5              only those seconds drawn again, set into the finished film
    python3 tools/shadow-play/make.py pack <film>                    the picture already drawn, encoded again (another `kbps`), and the sound
    python3 tools/shadow-play/make.py cuts <film> [names]             a film's other cuts (`cuts` in film.json): only the seconds that differ are drawn
    python3 tools/shadow-play/make.py sound <film>                    the sound again under the picture already drawn
"""
import json, os, re, shutil, subprocess, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

KIT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(KIT, '..', '..'))
LUFS = -23.0
WORKERS = 3
FPS = 30   # (a film's own `fps` in film.json takes its place)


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
    """figures: name: [file, scale, blur]; strips: name: [sheet, frame w, frame h, row, frames, scale, blur, first column?]; lights: name: [file, scale]; lands: names in src/art/cine."""
    w = os.path.join(d, 'work'); os.makedirs(w, exist_ok=True); src = lambda p: Image.open(os.path.join(ROOT, p)).convert('RGBA')
    for n, (f, scale, blur) in c.get('figures', {}).items(): paper(src(f).split()[3], blur, scale).save(os.path.join(w, n + '.png'))
    for n, (f, fw, fh, row, count, scale, blur, *first) in c.get('strips', {}).items():
        im, x0 = src(f), first[0] if first else 0; sw, sh = round(fw * scale), round(fh * scale); out = Image.new('RGBA', (sw * count, sh), (0, 0, 0, 0))
        for i in range(count): out.paste(paper(body(im.crop(((x0 + i) * fw, row * fh, (x0 + i + 1) * fw, (row + 1) * fh)).split()[3]), blur, scale), (i * sw, 0))
        out.save(os.path.join(w, n + '.png'))
    # (`lights`: name: [file, scale]: the lit windows of a painting, and nothing else, for the glow plane)
    for n, (f, scale) in c.get('lights', {}).items():
        im = src(f); r, g, b, al = im.split(); m = al.point(lambda v: 255 if v > 180 else 0)
        for k in (r.point(lambda v: 255 if v > 165 else 0), g.point(lambda v: 255 if v > 88 else 0), ImageChops.subtract(r, b).point(lambda v: 255 if v > 88 else 0), ImageChops.subtract(g, b).point(lambda v: 255 if v > 26 else 0)): m = ImageChops.darker(m, k)
        im = Image.merge('RGB', (r, g, b)).resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS); im.putalpha(m.resize(im.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(scale * 0.8))); im.save(os.path.join(w, n + '.png'))
    # (`borrow`: name: a puppet another kit has cut already (`tools/eidolon-shadow/work`, by its prep scripts))
    for n, f in c.get('borrow', {}).items(): shutil.copyfile(os.path.join(ROOT, f), os.path.join(w, n + '.png'))
    # (`pierced`: name: [sheet, frame w, frame h, row, frames, scale, how bright a pixel must be, the light's colour?]: what shines in a figure's sheet (its gold, its white), cut through the paper, for the glow plane)
    for n, (f, fw, fh, row, count, scale, lo, *tint) in c.get('pierced', {}).items():
        im = src(f).crop((0, row * fh, count * fw, (row + 1) * fh)); im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS); v = im.convert('RGB').convert('L').filter(ImageFilter.GaussianBlur(scale * 0.35)); hard = im.split()[3].filter(ImageFilter.MinFilter(5)); rgb = Image.merge('RGB', [b.point(lambda q, k=k: round(q * k)) for b, k in zip(im.split(), tint[0] if tint else (1, 0.93, 0.8))])
        rgb.putalpha(ImageChops.darker(hard, v.point(lambda q, lo=lo: max(0, min(255, round((q - lo) * 5)))))); rgb.save(os.path.join(w, n + '.png'))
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
    w = os.path.join(d, 'work'); f = round(length * FPS / WORKERS / step) * step; cuts = [i * f / FPS for i in range(WORKERS)] + [length]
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
    # (the mix starts where its first input does, so a silence from the very start goes in first: music that comes in late must not cut the beginning off)
    fl.append(f'anullsrc=r=48000:cl=stereo,atrim=0:{L}[z]'); lab.insert(0, '[z]'); n += 1
    fl.append(f"{''.join(lab)}amix=inputs={n}:normalize=0,apad=whole_dur={L},atrim=0:{L},afade=t=out:st={L - 0.6}:d=0.6[a]")
    wav = os.path.join(d, 'work/mix.wav'); subprocess.check_call(cmd + ['-filter_complex', ';'.join(fl), '-map', '[a]', '-c:a', 'pcm_f32le', wav]); g = LUFS - loudness(wav)
    for _ in range(3):   # (the limiter takes a little off; made good)
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-af', f'volume={g:.2f}dB,alimiter=limit=0.7:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out])
        e = LUFS - loudness(out)
        if abs(e) < 0.25: break
        g += e


def stem(d, c):
    """The film's music alone (`music`, as `sound` lays it, with none of the cues), as loud as it is in the finished film: `music.opus` beside the film, for a page that plays the cues itself."""
    sound(d, c, os.path.join(d, 'work/small.mp4'), os.path.join(d, 'work/whole.mp4')); wav = os.path.join(d, 'work/mix.wav'); g = LUFS - loudness(wav)
    sound(d, {**c, 'cues': []}, os.path.join(d, 'work/small.mp4'), os.path.join(d, 'work/music.mp4')); out = os.path.join(d, 'music.opus')
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', f'volume={g:.2f}dB,alimiter=limit=0.7:level=false', '-c:a', 'libopus', '-b:a', '96k', out]); print(out, os.path.getsize(out), 'bytes,', loudness(out), 'LUFS')


def finish(d, c, name):
    w = os.path.join(d, 'work'); v = os.path.join(w, 'video.mp4'); small = os.path.join(w, 'small.mp4')
    for p in ('1', '2'): subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', v, '-c:v', 'libx264', '-preset', 'slower', '-b:v', '%dk' % c.get('kbps', 1150), '-pass', p, '-passlogfile', os.path.join(w, 'x264'), '-pix_fmt', 'yuv420p', '-an', '-f', 'mp4', small])
    seal(d, c, name, small)


def seal(d, c, name, small):
    s = os.path.join(ROOT, 'docs/samples/shadow-play'); os.makedirs(s, exist_ok=True); out = os.path.join(ROOT, c['sample'] if 'sample' in c else 'src/films/%s.mp4' % c.get('out', name)); os.makedirs(os.path.dirname(out), exist_ok=True)
    sound(d, c, small, out); sheet(out, os.path.join(s, name + '-sheet.jpg'), 4, 12); print(out, os.path.getsize(out), 'bytes,', loudness(out), 'LUFS')


def splice(d, a, b, v):
    """Seconds a to b of a finished film drawn again and set into it: `video.mp4` and the new stretch, joined as `v`."""
    w, k = os.path.join(d, 'work'), WORKERS; n0, n1 = round(a * FPS), round(b * FPS); at = [n0 + (n1 - n0) * i // k for i in range(k + 1)]
    ps = [node(d, '--from', at[i] / FPS, '--to', at[i + 1] / FPS, '--out', os.path.join(w, f'c{i}.mp4'), stdout=subprocess.DEVNULL) for i in range(k)]
    if any([p.wait() for p in ps]): sys.exit(1)
    base = os.path.join(w, 'video.mp4'); total = int(subprocess.check_output(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', base]).decode().strip().strip(',')); new = [f'[{i + 1}:v]' for i in range(k)]
    f, order = [], []
    if n0 > 0: f.append(f'[0:v]trim=end_frame={n0},setpts=PTS-STARTPTS[h]'); order.append('[h]')
    order += new
    if n1 < total: f.append(f'[0:v]trim=start_frame={n1},setpts=PTS-STARTPTS[t]'); order.append('[t]')
    f.append(''.join(order) + f'concat=n={len(order)}:v=1,fps={FPS}[v]')
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', base, *sum((['-i', os.path.join(w, f'c{i}.mp4')] for i in range(k)), []), '-filter_complex', ';'.join(f), '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '9', '-pix_fmt', 'yuv420p', v])


def cuts(d, c, name, only):
    """A film with cuts (`cuts`: {"file": work file that names the cut, "each": [...], "from", "to", "out", "kbps"}): each is the finished film with only those
    seconds drawn again, so `film` must have been made first."""
    q, w = c['cuts'], os.path.join(d, 'work'); tell = os.path.join(w, q['file'])
    try:
        for r in only or q['each']:
            json.dump(r, open(tell, 'w')); v = os.path.join(w, 'cut.mp4'); splice(d, q['from'], q['to'], v); small, out = os.path.join(w, 'cutsmall.mp4'), os.path.join(ROOT, q['out'] % r)
            for p in ('1', '2'): subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', v, '-c:v', 'libx264', '-preset', 'slower', '-b:v', '%dk' % q['kbps'], '-pass', p, '-passlogfile', os.path.join(w, 'x264c'), '-pix_fmt', 'yuv420p', '-an', '-f', 'mp4', small])
            sound(d, c, small, out); print(out, os.path.getsize(out), 'bytes,', loudness(out), 'LUFS', flush=True)
    finally:
        if os.path.exists(tell): os.remove(tell)


if __name__ == '__main__':
    do, name = sys.argv[1:3]; d = os.path.join(KIT, 'films', name); c = json.load(open(os.path.join(d, 'film.json'))); FPS = c.get('fps', 30)
    lost = [f for f in ['src/audio/%s.opus' % m[0] for m in c.get('music', [])] + ['src/sfx/cues/%s.opus' % q[1] for q in c.get('cues', [])] if not os.path.exists(os.path.join(ROOT, f))]
    if lost: sys.exit('no such sound: ' + ', '.join(sorted(set(lost))))
    if do == 'cut' or not os.path.isdir(os.path.join(d, 'work')): cut(d, c)
    if do == 'look': look(d, sys.argv[3], *map(int, sys.argv[4:6]))
    if do == 'run': parts(d, c['length'], 5); sheet(os.path.join(d, 'work/run.mp4'), os.path.join(d, 'work/run.jpg'), 6, 15, 128)
    if do == 'film': cut(d, c); parts(d, c['length'], 1); finish(d, c, name)
    if do == 'pack': finish(d, c, name)
    if do == 'mend': v = os.path.join(d, 'work/video.mp4'); splice(d, float(sys.argv[3]), float(sys.argv[4]), v + '.new.mp4'); os.replace(v + '.new.mp4', v); finish(d, c, name)
    if do == 'cuts': cuts(d, c, name, sys.argv[3:])
    if do == 'sound': seal(d, c, name, os.path.join(d, 'work/small.mp4'))
    if do == 'stem': stem(d, c)
