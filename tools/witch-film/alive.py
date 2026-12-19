"""WITCH-FILM, the animation pass (docs/notes/witch-film.md; the way of FILMS-ALIVE, docs/notes/anime-pilot.md): the Frost Witch's
painted shots brought to life by the free Wan 2.2 video Space, each film's shots, timing, camera, captions and sound kept. A shot's first
and last clean frames (the render's own, before the finish) go to the Space as its start and end images, so the camera move begins and
ends where it did; the film's own finish (post.py beside this: the grade, frost, cuts, captions, sound) is then run over the new frames.

  python3 tools/witch-film/alive.py keys <film>              copies each animated shot's first and last rendered frames
  python3 tools/witch-film/alive.py clip <film> <shot> [seed]   one shot on the Space (a shot over 5 s: a 5 s clip, slowed to fit)
  python3 tools/witch-film/alive.py finish <film>            the film made again: src/films/<film>.mp4, a side-by-side and a sheet
<film> is witch-winter or witch-joins; shots count from 1. The rendered frames are make.sh's (out/witch-film/frames/<film>/).
Needs: pip install gradio_client; ffmpeg; what post.py needs. The free quota is about five clips a day, shared with the other films.
"""
import json, os, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FRAMES = os.path.join(ROOT, 'out', 'witch-film', 'frames')
WORK = os.path.join(ROOT, 'out', 'witch-film', 'alive')
SAMPLES = os.path.join(ROOT, 'docs', 'samples', 'witch-film', 'alive')
FPS = 24
SPACE = 'https://upsampler-wan-2-2-14b-image-to-video.hf.space/'
NEG = ('static, still picture, frozen, blurry, low quality, deformed, extra limbs, distorted face, morphing, text, subtitles, watermark, '
       'flicker, scene cut, cut, transition, new objects, new characters, zoom')
STYLE = 'anime film style, cinematic, '
KEEP = '; one continuous shot, no cuts, no zoom of its own, the designs, clothes and faces unchanged'

sys.path.insert(0, HERE)
from script import FILMS as SCRIPT  # noqa: E402

# (the shots that go to the Space, with what moves in them; a shot left out keeps its render: the wood's and the book's frost writing
# is the shot, and the model would smear the letters)
SHOTS = {
    'witch-winter': {
        2: 'a winter forest at night, the Frost Witch stands in the snow holding her open book, she breathes, her lace cape and long '
           'sleeves stir in a cold wind, her raised hand moves slowly, the book glows ice-blue and motes of frost rise from its pages, '
           'snow falls, mist drifts between the great trunks; slow gentle camera ease in',
        3: 'a dark winter forest at night, a gust tears through the trees, leaves and snow whirl, the antlered forest spirit rises out '
           'of the mist to his full height, breathing heavily, his leaf cloak blowing, the lamp on his staff flares amber, his eyes glow, '
           'green light rises on him; low camera pushing in',
    },
    'witch-joins': {
        2: 'the Frost Witch at dawn in a snowy forest, close, she breathes and turns her head a little, thinking, her silver hair and lace '
           'cape stir in the wind, her spectacles catch the light, frost motes rise from her glowing book, snow drifts past; slow gentle '
           'camera ease in on her face',
        3: 'a frozen palace terrace of ice and silver, the Frost Witch stands on the long blue carpet with her book, her lace cape and '
           'sleeves stirring, snow drifts through the air and blows across the floor, the blue velvet banner sways; slow camera rising '
           'and drawing back',
    },
}


# (a clip that goes wrong late in its shot ends early: from `at` seconds into the shot its last clean frame is held and eased slowly in
# on (to `zoom`, about `centre`, fractions of the frame), so the shot still moves. The banner's pull-back: as the camera drew back, the
# steps at the top of the terrace came in and their small snowflake borders turned to garbled letters)
HOLD = {('witch-joins', 3): dict(at=2.0, zoom=1.07, centre=(0.5, 0.58))}


def shots(film):
    """Each shot's (first frame, frame count), from the script's cuts and the rendered frames."""
    n = len([f for f in os.listdir(os.path.join(FRAMES, film)) if f.startswith('f') and f.endswith('.png')])
    edges = [0] + [round(c * FPS) for c in SCRIPT[film]['cuts']] + [n]
    return [(a, b - a) for a, b in zip(edges, edges[1:])]


def keys(film):
    kd = os.path.join(SAMPLES, film, 'keys')
    os.makedirs(kd, exist_ok=True)
    sh = shots(film)
    for i in SHOTS[film]:
        a, n = sh[i - 1]
        shutil.copy(os.path.join(FRAMES, film, f'f{a:04d}.png'), os.path.join(kd, f's{i}-start.png'))
        shutil.copy(os.path.join(FRAMES, film, f'f{a + n - 1:04d}.png'), os.path.join(kd, f's{i}-end.png'))
        print(film, 'shot', i, 'keys', a, a + n - 1)


def log_path(film):
    return os.path.join(SAMPLES, film, 'log.json')


def clip(film, shot, seed=None):
    from gradio_client import Client, handle_file
    shot = int(shot)
    _, n = shots(film)[shot - 1]
    secs = min(5.0, round(n / FPS, 2))
    prompt = STYLE + SHOTS[film][shot] + KEEP
    # (the stand-in token goes in Authorization, which the network proxy fills with the owner's: the client would move a token it is
    # given to x-hf-authorization, which the proxy leaves alone)
    c = Client(SPACE, headers={'Authorization': 'Bearer hf_placeholder'}, verbose=False)
    kd = os.path.join(SAMPLES, film, 'keys')
    t = time.time()
    v, used = c.predict(handle_file(os.path.join(kd, f's{shot}-start.png')), prompt, 6, NEG, secs, 1, 1, int(seed or 42), seed is None,
                        handle_file(os.path.join(kd, f's{shot}-end.png')), api_name='/generate_video')
    cd = os.path.join(SAMPLES, film, 'clips')
    os.makedirs(cd, exist_ok=True)
    shutil.copy(v['video'] if isinstance(v, dict) else v, os.path.join(cd, f's{shot}.mp4'))
    took = round(time.time() - t)
    log = json.load(open(log_path(film))) if os.path.exists(log_path(film)) else {}
    log[str(shot)] = dict(seed=int(used), seconds=secs, took=took, prompt=prompt)
    json.dump(log, open(log_path(film), 'w'), indent=1)
    print(film, 'shot', shot, 'done', took, 's, seed', int(used))


def count(path):
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                               '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout.strip())


def finish(film):
    """The rendered frames, with each shot that has a clip replaced by the clip stretched to the shot's length (its ends on the shot's
    ends, blended to 24 a second by motion, filling the height and cut to the width), then the film's own finish over all of it."""
    final = os.path.join(WORK, 'frames', film)
    shutil.rmtree(final, ignore_errors=True)
    os.makedirs(final)
    for i, (a, n) in enumerate(shots(film), 1):
        cp = os.path.join(SAMPLES, film, 'clips', f's{i}.mp4')
        if not os.path.exists(cp):
            for x in range(a, a + n):
                shutil.copy(os.path.join(FRAMES, film, f'f{x:04d}.png'), os.path.join(final, f'f{x:04d}.png'))
            continue
        got = count(cp)
        speed = (n - 1) / FPS / ((got - 1) / 16)
        vf = (f'setpts={speed:.6f}*PTS,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,'
              f'scale=-2:1280:flags=lanczos,crop=720:1280,tpad=stop_mode=clone:stop_duration=1')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', cp, '-vf', vf, '-frames:v', str(n), '-start_number', str(a),
                        os.path.join(final, 'f%04d.png')], check=True)
        hold = HOLD.get((film, i))
        if hold:
            from PIL import Image
            h0 = a + round(hold['at'] * FPS)
            still = Image.open(os.path.join(final, f'f{h0:04d}.png')).convert('RGB')
            W, H = still.size
            cx, cy = hold['centre']
            for x in range(h0 + 1, a + n):
                k = (x - h0) / max(1, a + n - 1 - h0)
                z = 1 + (hold['zoom'] - 1) * k * k * (3 - 2 * k)
                w, h = W / z, H / z
                l, t = min(max(0, cx * W - w / 2), W - w), min(max(0, cy * H - h / 2), H - h)
                still.resize((W, H), Image.LANCZOS, box=(l, t, l + w, t + h)).save(os.path.join(final, f'f{x:04d}.png'))
    post_out = os.path.join(WORK, 'post')
    subprocess.run(['python3', os.path.join(HERE, 'post.py'), film, os.path.dirname(final), post_out], check=True, stdout=subprocess.DEVNULL)
    made = os.path.join(post_out, film + '.mp4')
    still = os.path.join(ROOT, 'docs', 'samples', 'witch-film', film + '.mp4')
    shutil.copy(made, os.path.join(ROOT, 'src', 'films', film + '.mp4'))
    sd = os.path.join(SAMPLES, film)
    shutil.copy(made, os.path.join(sd, f'{film}-alive.mp4'))
    font = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
    label = lambda s: f"drawtext=fontfile={font}:text='{s}':fontsize=40:fontcolor=white:borderw=2:x=20:y=20"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', still, '-i', made, '-filter_complex',
                    f"[0:v]{label('Painted')}[a];[1:v]{label('Alive')}[b];[a][b]hstack=2,scale=1080:960,format=yuv420p[v]",
                    '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-c:a', 'copy', '-movflags', '+faststart',
                    os.path.join(sd, f'{film}-alive-vs-painted.mp4')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', made, '-vf', 'fps=2,scale=144:-1,tile=9x4:padding=2', '-frames:v', '1',
                    os.path.join(sd, f'{film}-alive-sheet.jpg')], check=True)
    print(film, 'written', round(os.path.getsize(made) / 1e6, 2), 'MB')


if __name__ == '__main__':
    {'keys': keys, 'clip': clip, 'finish': finish}[sys.argv[1]](*sys.argv[2:])
