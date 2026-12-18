"""FILMS-ALIVE (docs/notes/anime-pilot.md): every story film's painted figures and props brought to life by the free video Space, each
film's shots, timing, camera, captions, title and sound kept. A shot's first and last clean frames (rendered again by the film's own tool,
no captions) go to the Space as its start and end images, so the camera move begins and ends where it did; the film's own finish
(its tool's post.py: the grade, dips, fades, captions) is then run over the new frames, and the shipped film's sound laid back on.

  python3 tools/films-alive/alive.py kit <film>              the film's tool from its source commit, into out/films-alive/kits/
  python3 tools/films-alive/alive.py keys <film>             renders each animated shot's first and last frames (raw, as post.py takes them)
  python3 tools/films-alive/alive.py clip <film> <shot> [seed]   one shot on the Space (a shot over 5 s: a 5 s clip, slowed)
  python3 tools/films-alive/alive.py plates <film>           renders the shots left as they were, every frame
  python3 tools/films-alive/alive.py finish <film>           the film made again over src/films/<film>.mp4, its side-by-side and sheet
<film> is the file's name in src/films/ (orcs-warlord ...). Shots count from 1. Needs: pip install bpy numpy pillow fonttools brotli
gradio_client; npm install (the caption faces); ffmpeg; the software Vulkan driver at /opt/lavapipe.
"""
import json, os, shutil, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.join(ROOT, 'out', 'films-alive')
SAMPLES = os.path.join(ROOT, 'docs', 'samples', 'anime-pilot')
FPS = 24
SPACE = 'https://upsampler-wan-2-2-14b-image-to-video.hf.space/'
NEG = ('static, still picture, frozen, blurry, low quality, deformed, extra limbs, distorted face, morphing, text, subtitles, watermark, '
       'flicker, scene cut, cut, transition, new objects, new characters, zoom')
STYLE = 'anime film style, cinematic, '
KEEP = '; one continuous shot, no cuts, no zoom of its own, the designs, clothes and faces unchanged'

W1 = dict(commit='ff846ff6', tool='warlord-films-1', render='film.py')
W2 = dict(commit='47d31768', tool='warlord-films-2', render='films.py')
W3 = dict(commit='817a021c', tool='warlord-films-3', render='film.py')

# Each film: its tool, its name in the tool's script, and the shots that go to the Space with what moves in them (a shot left out
# keeps its own frames: pure camera, title or shots the tool already animates).
FILMS = {
    'orcs-warlord': dict(W1, key='warlord-orcs', shots={
        1: 'a warcamp at dusk under a red sky, orc warriors in silhouette rock and stamp to the beat of a booming war drum, the drum hide '
           'jumping, hide banners painted with a red hand ripple in the heat, bonfires flare, smoke and embers rise',
        2: 'a horde of armoured orc warriors marches forward through the smoke in step with the drums, their shoulders and weapons '
           'swinging, banners rippling over them, fires glowing behind, embers drifting',
        3: 'the orc warlord walks out of the smoke between two roaring pillars of fire, step by heavy step, his cloak and furs swaying, '
           'breathing heavily, gripping his weapon, banners rippling in the heat, embers swirling, then he stands firm'}),
    'beasts-warlord': dict(W1, key='warlord-beasts', shots={
        2: 'moonrise over a grassy ridge, a pack of wolves stands along the crest, the alpha throws back its head and howls at the moon, '
           'the others lift their heads after it, their fur stirring in the wind, the grass swaying, leaves blowing',
        3: 'a wall of golden dust rolls over the autumn plain, the armoured boar king charges out of it through the tall grass, his tusks '
           'and mane tossing, and skids to a halt, breathing hard, dust and leaves bursting round his feet, the grass swaying'}),
    'wildwood-warlord': dict(W2, key='wildwood-warlord', shots={
        2: 'a dark ancient forest floor, knotted roots twitch and creep slowly across the moss as if listening, satyrs peer out from '
           'behind the great trunks and duck back, shafts of light shift, fireflies and leaves drift',
        3: 'a tall armoured forest warlord with a spear steps forward into a shaft of light in the old grove, breathing, his leafy '
           'mantle and antlers stirring in the wind, he grips his spear, fireflies and leaves drift around him'}),
    'labyrinth-warlord': dict(W2, key='labyrinth-warlord', shots={
        1: 'a torchlit stone corridor of a labyrinth, the torch flames flicker, a pale green ghostly figure drifts down the corridor, '
           'its robes trailing, dust motes float',
        3: 'the minotaur champion stands on a round stone dais in the heart of the labyrinth, breathing heavily through his nostrils, '
           'his shoulders rising, he grips his great axe, his cloak stirring, the torch flames along the walls flickering'}),
    'ogres-warlord': dict(W2, key='ogres-warlord', shots={
        1: 'a snowy mountain camp at night, huge ogres stand round a fire, breathing out clouds of frost, shifting their weight, their '
           'furs stirring in the wind, the fire flickering on them, snow falling',
        3: 'the horned ogre warlord steps out of the dark beside a bonfire on the snow, breathing heavily, his furs and hair stirring, '
           'he grips his weapon and stands tall, the fire flickering on him, snow falling'}),
    'infernal-warlord': dict(W3, key='infernal-warlord', shots={
        2: 'a host of demons and imps advances along a road of lava, their wings flexing, tails lashing, weapons raised, flames '
           'flickering round them, embers rising, heat haze',
        3: 'the demon lord stands between roaring walls of fire, his great wings unfold, his flaming sword blazes, he breathes, his '
           'eyes glow, lava glow and embers swirling round him'}),
    'yokai-warlord': dict(W3, key='yokai-warlord', shots={
        2: 'a nine-tailed fox spirit woman in white and red robes turns her head, her tails sway, her robes and long hair stir, paper '
           'lanterns swing gently, blossom petals drift in the night',
        3: 'the armoured oni king steps out under the red torii gates, breathing, his robes and hair stirring, he grips his club and '
           'stands tall, the lanterns swaying and glowing'}),
    'golems-warlord': dict(W3, key='golems-warlord', shots={
        2: 'deep under a forge, great stone golems slowly come awake, their rune cracks glowing, their heavy shoulders shifting, dust '
           'falling from them, glowing crystals pulsing',
        3: 'the colossal forge titan stirs to life, molten light pulsing through the cracks in its armour, its shoulders rising as it '
           'breathes, sparks and smoke drifting, great gears turning behind it'}),
}


def spec(film):
    f = FILMS[film]
    return f, os.path.join(WORK, 'kits', f['commit'])


def kit(film):
    f, d = spec(film)
    if not os.path.isdir(os.path.join(d, 'tools', f['tool'])):
        os.makedirs(d, exist_ok=True)
        tar = subprocess.run(['git', 'archive', f['commit'], 'tools'], cwd=ROOT, capture_output=True, check=True).stdout
        subprocess.run(['tar', '-x', '-C', d], input=tar, check=True)
    for name in ('src', 'node_modules'):
        if not os.path.exists(os.path.join(d, name)):
            os.symlink(os.path.join(ROOT, name), os.path.join(d, name))
    return d


def script(film):
    f, d = spec(film)
    kit(film)
    sys.path.insert(0, os.path.join(d, 'tools', f['tool']))
    from script import FILMS as S
    sys.path.pop(0)
    sys.modules.pop('script', None)
    return S[f['key']]


def count(path):
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                               '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout.strip())


def old_film(film):
    """The film as it shipped, kept once before it is written over."""
    keep = os.path.join(WORK, film, 'old.mp4')
    if not os.path.exists(keep):
        os.makedirs(os.path.dirname(keep), exist_ok=True)
        shutil.copy(os.path.join(ROOT, 'src', 'films', film + '.mp4'), keep)
    return keep


def shots(film):
    """Each shot's (first frame, frame count), from the script's cuts and the shipped film's length."""
    n = count(old_film(film))
    edges = [0] + [round(c * FPS) for c in script(film)['cuts']] + [n]
    return [(a, b - a) for a, b in zip(edges, edges[1:])]


def render(film, frames):
    f, d = spec(film)
    kit(film)
    out = os.path.join(WORK, film, 'raw')
    todo = [i for i in frames if not os.path.exists(os.path.join(out, f['key'], f'f{i:04d}.png'))]
    env = dict(os.environ, VK_ICD_FILENAMES=os.environ.get('VK_ICD_FILENAMES', '/opt/lavapipe/lvp_icd.json'), SAMPLES='4', VTILE='4',
               RESUME='1', CHUNK='60', FRAMES=','.join(map(str, todo)))
    tries = 0
    while todo:
        code = subprocess.run(['python3', os.path.join('tools', f['tool'], f['render']), f['key'], out], cwd=d, env=env,
                              stdout=subprocess.DEVNULL).returncode
        if code == 0:
            break
        tries += 1
        assert tries < 40, f'{film}: the render gave up'
    return os.path.join(out, f['key'])


def keys(film):
    f, _ = spec(film)
    sh = shots(film)
    want = {i: (sh[i - 1][0], sum(sh[i - 1]) - 1) for i in f['shots']}
    raw = render(film, sorted({x for p in want.values() for x in p}))
    kd = os.path.join(SAMPLES, film, 'keys')
    os.makedirs(kd, exist_ok=True)
    for i, (a, b) in want.items():
        shutil.copy(os.path.join(raw, f'f{a:04d}.png'), os.path.join(kd, f's{i}-start.png'))
        shutil.copy(os.path.join(raw, f'f{b:04d}.png'), os.path.join(kd, f's{i}-end.png'))
        print(film, 'shot', i, 'keys', a, b)


def log_path(film):
    return os.path.join(SAMPLES, film, 'log.json')


def clip(film, shot, seed=None):
    from gradio_client import Client, handle_file
    f, _ = spec(film)
    shot = int(shot)
    first, n = shots(film)[shot - 1]
    secs = min(5.0, round(n / FPS, 2))
    prompt = STYLE + f['shots'][shot] + KEEP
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


def plates(film):
    f, _ = spec(film)
    frames = [x for i, (a, n) in enumerate(shots(film), 1) if i not in f['shots'] for x in range(a, a + n)]
    render(film, frames)
    print(film, 'plates', len(frames))


def finish(film):
    f, d = spec(film)
    old = old_film(film)
    raw = render(film, [x for i, (a, n) in enumerate(shots(film), 1) if i not in f['shots'] for x in range(a, a + n)])
    final = os.path.join(WORK, film, 'final', f['key'])
    shutil.rmtree(final, ignore_errors=True)
    os.makedirs(final)
    for i, (a, n) in enumerate(shots(film), 1):
        if i not in f['shots']:
            for x in range(a, a + n):
                shutil.copy(os.path.join(raw, f'f{x:04d}.png'), os.path.join(final, f'f{x:04d}.png'))
            continue
        cp = os.path.join(SAMPLES, film, 'clips', f's{i}.mp4')
        got = count(cp)
        # (the clip stretched so its first frame lands on the shot's first and its last on the shot's last, blended by motion to 24 a
        # second; the tool's frames are 720 x 1280, the Space's a little narrower, so the clip fills the height and is cut to the width)
        speed = (n - 1) / FPS / ((got - 1) / 16)
        vf = (f'setpts={speed:.6f}*PTS,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,'
              f'scale=-2:1280:flags=lanczos,crop=720:1280,tpad=stop_mode=clone:stop_duration=1')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', cp, '-vf', vf, '-frames:v', str(n), '-start_number', str(a),
                        os.path.join(final, 'f%04d.png')], check=True)
    post_out = os.path.join(WORK, film, 'post')
    os.makedirs(post_out, exist_ok=True)
    subprocess.run(['python3', os.path.join('tools', f['tool'], 'post.py'), f['key'], os.path.dirname(final), post_out], cwd=d, check=True,
                   stdout=subprocess.DEVNULL)
    made = os.path.join(post_out, f['key'] + '.mp4')
    dst = os.path.join(ROOT, 'src', 'films', film + '.mp4')
    # (the picture from the finish, the sound as the film shipped)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', made, '-i', old, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart',
                    dst], check=True)
    sd = os.path.join(SAMPLES, film)
    font = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
    label = lambda s: f"drawtext=fontfile={font}:text='{s}':fontsize=40:fontcolor=white:borderw=2:x=20:y=20"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', old, '-i', dst, '-filter_complex',
                    f"[0:v]{label('Before')}[a];[1:v]{label('Alive')}[b];[a][b]hstack=2,scale=1080:960,format=yuv420p[v]",
                    '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-c:a', 'copy', '-movflags', '+faststart',
                    os.path.join(sd, f'{film}-vs-old.mp4')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', dst, '-vf', 'fps=2,scale=144:-1,tile=10x3:padding=2', '-frames:v', '1',
                    os.path.join(sd, f'{film}-sheet.jpg')], check=True)
    print(film, 'written', round(os.path.getsize(dst) / 1e6, 2), 'MB, was', round(os.path.getsize(old) / 1e6, 2), 'MB')


if __name__ == '__main__':
    {'kit': kit, 'keys': keys, 'clip': clip, 'plates': plates, 'finish': finish}[sys.argv[1]](*sys.argv[2:])
