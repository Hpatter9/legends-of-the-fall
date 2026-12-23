"""EIDOLON-CALLS: the music of the films an Eidolon's call plays in the fight, alone, with none of the film's other sounds: the page plays those itself,
as cues (`src/eidolonShadowRules.ts`), so nothing is heard twice. Each a small file in src/audio/call/, named as its film, cut from the same table the film's own
sound was (`sound_calls.py`, `sound_gormnew.py`; Duchess's, `tools/shadow-play/films/call-duchess*/film.json`). The first cuts of Askel's and Nivra's short calls were silent, so theirs are cut here, from the last of the long ones' music.
    node tools/eidolon-shadow/stems.mjs; python3 tools/eidolon-shadow/score.py [gorm]"""
import json, os, re, subprocess, sys
import sound
from sound import COLD, FILMS, HEAVY, HUSH, ROOT, TONES

OUT = os.path.join(ROOT, 'src/audio/call')
LOUD = -18.0          # (every music file of the game's: tools/epic-music/level.mjs)
MOST = -15.5          # (and no moment of it louder than this: Voltara's drums fall with her thunder, and the two together ran past full)
# (the file, the film whose music it is, its length in the game)
def kit(film):
    """A film's music from the other kit's own table."""
    with open(os.path.join(ROOT, 'tools/shadow-play/films', film, 'film.json')) as f:
        return [(m[0] + '.opus', *m[1:]) for m in json.load(f)['music']]


FILMS['call-duchess'] = (8.9, kit('call-duchess'), [])
# (Vaelkhar's, the Black Sun: his own theme, over the slow piano his films begin on; nothing at all while there is one point of light)
FILMS['blacksun-call'] = (9.8, [('solemn.opus', 0, 0, 1.8, 0.6, 0.05, 0.5), ('villain.opus', 5, 1.4, 4.2, 0.7, 0.5, 0.2), ('villain.opus', 10.2, 5.45, 2.2, 0.95, 0.1, 0.05), ('villain.opus', 14, 8.2, 1.6, 0.85, 0.25, 0.05)], [])
HUSH['blacksun-call'] = [(7.62, 8.14)]
WHOLE = (('askel', 'askel-calllong', 8.6), ('nivra', 'nivracall-a', 8.55), ('voltara', 'voltstorm-walk', 9.0), ('gorm', 'gormnew-hammer', 7.58), ('duchess', 'call-duchess', 8.85), ('aurelan', 'aurelanglass-a', 8.58),
         ('vaelkhar', 'blacksun-call', 9.8))
SHORT = (
    ('askel-short', [('boss.opus', 8.0, 0.42, 1.18, 0.75, 0.03, 0.2)], '', 1.6, 'askel'),
    ('nivra-short', [('spire.opus', 24.0, 0.33, 1.22, 0.45, 0.05, 0.2)], COLD, 1.55, 'nivra'),
    ('voltara-short', FILMS['voltstorm-walkshort'][1], TONES.get('voltstorm-walkshort', ''), 1.58, 'voltara'),
    ('gorm-short', FILMS['gormnew-hammershort'][1], HEAVY, 1.58, 'gorm'),
    ('aurelan-short', FILMS['aurelanglass-short'][1], '', 1.58, 'aurelan'),
    ('vaelkhar-short', [('villain.opus', 12.0, 0.28, 1.3, 0.8, 0.05, 0.1)], '', 1.58, 'vaelkhar'),
    ('duchess-short', kit('call-duchess-short'), '', 1.6, 'duchess'),
)


def mix(music, tone, end, hush, gain, out=None):
    cmd, fl = ['ffmpeg', '-hide_banner', '-nostats', '-y'], []
    for n, (f, src, at, length, vol, fin, fout) in enumerate(music):
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f)]
        fl.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={src}:{src + length},asetpts=PTS-STARTPTS,{tone}volume={vol},afade=t=in:d={fin},afade=t=out:st={length - fout}:d={fout},adelay={round(at * 1000)}:all=1[a{n}]')
    # (a silence is let down over a twentieth of a second, so an echo stopped in it does not click)
    quiet = ''.join(f"volume=eval=frame:volume='1-min(1,max(0,(t-{a - 0.05})/0.05))*lt(t,{b})'," for a, b in hush)
    fl.append(f"{''.join(f'[a{n}]' for n in range(len(music)))}amix=inputs={len(music)}:normalize=0,apad=whole_dur={end},atrim=0:{end},{quiet}volume={gain:.4f},afade=t=out:st={end - 0.12}:d=0.12,alimiter=limit=0.8:level=false,ebur128=peak=sample[a]")
    cmd += ['-filter_complex', ';'.join(fl), '-map', '[a]'] + (['-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-map_metadata', '-1', '-fflags', '+bitexact', out] if out else ['-f', 'null', '-'])
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-2000:])
    most = max(float(x) for x in re.findall(r' M:\s*(-?[\d.]+)', r.stderr))
    return sound.loud(r.stderr), most, float(re.findall(r'Peak:\s+(-?[\d.]+)', r.stderr)[-1])


def write(name, music, tone, end, hush, by, to):
    gain = 1.0
    for _ in range(4):
        gain *= 10 ** ((to - mix(music, tone, end, hush, gain)[by]) / 20)
    gain *= 10 ** (min(0, MOST - mix(music, tone, end, hush, gain)[1]) / 20)
    got = mix(music, tone, end, hush, gain, os.path.join(OUT, name + '.opus'))
    print(f'{name}: {got[0]:.1f} LUFS, at most {got[1]:.1f}, peak {got[2]:.1f} dB, {os.path.getsize(os.path.join(OUT, name + ".opus")) / 1024:.0f} KB')
    return got


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only, top = sys.argv[1:], {}      # (named: only those Eidolons', the others' files left as they are)
    for name, film, end in WHOLE:
        if only and name not in only:
            continue
        top[name] = write(name, FILMS[film][1], COLD if film.startswith('nivra') else HEAVY if film.startswith('gorm') else TONES.get(film, ''), end, HUSH.get(film, []), 0, LOUD)[1]
    # (a short call is as loud as the loudest of its own long one: a loudness over the whole of a second and a half says little)
    for name, music, tone, end, of in SHORT:
        if only and of not in only:
            continue
        write(name, music, tone, end, [], 1, top[of])
