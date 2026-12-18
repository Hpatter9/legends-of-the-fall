"""ANIME-PILOT 2: the Undead Legion's warlord film (src/films/undead-warlord.mp4) with its painted figures brought to life by the video
Space, its shots, timing, captions, title and sound kept. The film's own finish (WARLORD-FILMS-1's post.py, on the branch
claude/warlord-films-1) is borrowed for the grade, the dips, the fades and the captions, so they are the shipped film's own.

  python3 tools/anime-pilot/alive.py keys <kit> <frames dir> <out dir>
      grades the rendered key frames (film.py's FRAMES=0,107,108,215,216,359, no captions) into the clips' start and end frames
  python3 tools/anime-pilot/alive.py finish <kit> <clips dir> <out mp4>
      each shot's generated clip timed to the shot's length (24 frames a second), then the film's dips, fades and captions laid on,
      and the shipped film's own sound track
  python3 tools/anime-pilot/alive.py clip <shot> "<prompt>" <seconds> [seed]
      one shot's clip on the video Space, from its graded start frame to its end frame (keys/<shot>-start.png, -end.png)
<kit> is the folder holding tools/warlord-films-1 and tools/eidolon-film from that branch.
"""
import os, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILM = 'warlord-undead'
# (the shots: name, first frame, frame count; the cuts at 4.5 and 9 s; the Lich King's 6 s from a 5 s clip, slowed)
SHOTS = [('bell', 0, 108), ('rising', 108, 108), ('lich', 216, 144)]


def load_post(kit):
    """The film's finish as a module, without running it."""
    path = os.path.join(kit, 'tools', 'warlord-films-1', 'post.py')
    src = open(path).read().rstrip()
    assert src.endswith('main()')
    sys.argv = [path, FILM, '-', '-']
    g = {'__file__': path, '__name__': 'post'}
    exec(compile(src[:-len('main()')], path, 'exec'), g)
    return g


def keys(kit, frames, out):
    from PIL import Image
    import numpy as np
    post = load_post(kit)
    os.makedirs(out, exist_ok=True)
    for name, first, n in SHOTS:
        for which, f in (('start', first), ('end', first + n - 1)):
            im = Image.open(os.path.join(frames, FILM, f'f{f:04d}.png')).convert('RGB')
            a = post['grade'](im, f)
            Image.fromarray((a * 255).astype(np.uint8)).save(os.path.join(out, f'{name}-{which}.png'))
            print(name, which, f)


def finish(kit, clips, out):
    from PIL import Image
    import numpy as np
    post = load_post(kit)
    spec, FPS, clamp, opacity, layer = post['spec'], post['FPS'], post['clamp'], post['opacity'], post['caption_layer']
    work = tempfile.mkdtemp()
    frames = []
    for name, first, n in SHOTS:
        d = os.path.join(work, name)
        os.makedirs(d)
        clip = os.path.join(clips, f'{name}.mp4')
        got = int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                                  '-of', 'csv=p=0', clip], capture_output=True, text=True).stdout.strip())
        # (the clip stretched so its first frame lands on the shot's first and its last on the shot's last, then blended in between
        # by motion to 24 frames a second)
        speed = (n - 1) / FPS / ((got - 1) / 16)
        vf = (f'setpts={speed:.6f}*PTS,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,'
              f'scale=-2:1280:flags=lanczos,crop=720:1280,tpad=stop_mode=clone:stop_duration=1')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', clip, '-vf', vf, '-frames:v', str(n), os.path.join(d, 'g%04d.png')], check=True)
        frames += [os.path.join(d, f'g{i:04d}.png') for i in range(1, n + 1)]
    total = len(frames) / FPS
    dst = os.path.join(work, 'out')
    os.makedirs(dst)
    for i, path in enumerate(frames):
        t = i / FPS
        a = np.asarray(Image.open(path).convert('RGB'), dtype=np.float32) / 255.0
        dip = 1.0
        for c in spec['cuts']:
            dip = min(dip, clamp(abs(t - c) / (3 / FPS)))
        dip = min(dip, clamp(t / 0.6), clamp((total - t) / 0.8))
        im = Image.fromarray((a * dip * 255).astype(np.uint8)).convert('RGBA')
        for (s, e, kind, text, small) in spec['captions']:
            k = opacity(t, s, e)
            if k > 0:
                im.alpha_composite(layer(im.width, im.height, kind, text, small, k))
        im.convert('RGB').save(os.path.join(dst, f'f{i:04d}.png'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(dst, 'f%04d.png'),
                    '-i', os.path.join(ROOT, 'src', 'films', 'undead-warlord.mp4'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264',
                    '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'copy', '-movflags', '+faststart',
                    '-t', f'{total:.3f}', out], check=True)
    print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')


NEG = ('static, still picture, frozen, blurry, low quality, deformed, extra limbs, distorted face, morphing, text, subtitles, watermark, '
       'flicker, scene cut, cut, transition, new objects, zoom')
ALIVE = os.path.join(ROOT, 'docs', 'samples', 'anime-pilot', 'alive')


def clip(shot, prompt, seconds, seed=None):
    import shutil, time
    from gradio_client import Client, handle_file
    # (the stand-in token goes in Authorization, which the network proxy fills with the owner's; see gen.py)
    c = Client('https://upsampler-wan-2-2-14b-image-to-video.hf.space/', headers={'Authorization': 'Bearer hf_placeholder'}, verbose=False)
    k = os.path.join(ALIVE, 'keys')
    t = time.time()
    v, used = c.predict(handle_file(os.path.join(k, f'{shot}-start.png')), prompt, 6, NEG, float(seconds), 1, 1, int(seed or 42), seed is None,
                        handle_file(os.path.join(k, f'{shot}-end.png')), api_name='/generate_video')
    out = os.path.join(ALIVE, 'clips')
    os.makedirs(out, exist_ok=True)
    shutil.copy(v['video'] if isinstance(v, dict) else v, os.path.join(out, f'{shot}.mp4'))
    print(shot, 'done', round(time.time() - t), 's, seed', int(used))


if __name__ == '__main__':
    {'keys': keys, 'finish': finish, 'clip': clip}[sys.argv[1]](*sys.argv[2:])
