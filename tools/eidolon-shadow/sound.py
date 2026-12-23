"""EIDOLON-SHADOW: each film's sound by its time in seconds, from the game's own music and CC0 cues, brought to -23 LUFS.
    python3 tools/eidolon-shadow/sound.py askel-prologue in.mp4 out.mp4
MUSIC: (file, from in the file, at in the film, length, volume, fade in, fade out). CUES: (at, cue, volume[, pitch]); a pitch below 1 plays it lower and
slower, which is what makes a dog's growl a hearth's."""
import json, os, re, runpy, subprocess, sys
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TARGET = -23.0
FILMS = {
    'askel-prologue': (16.5, [('solemn.opus', 0.0, 0.0, 10.2, 0.75, 0.8, 0.5), ('villain.opus', 0.0, 10.3, 6.2, 0.9, 0.05, 1.0)], [
        (0.0, 'crackle-1', 0.5), (1.4, 'earthRumble-1', 0.45, 0.7), (4.8, 'earthRumble-1', 0.6, 0.6), (5.6, 'crackle-1', 0.6, 0.7), (7.3, 'rustle-1', 0.4, 0.7), (8.05, 'rustle-2', 0.45, 0.7), (8.35, 'earthRumble-1', 0.9, 0.8),
        (8.9, 'fireWhoosh-1', 0.7, 0.7), (9.3, 'bossImpact-1', 0.6, 0.8), (9.65, 'earthRumble-1', 0.9), (10.05, 'fireBoom-1', 1.0), (10.3, 'cineWhoosh-1', 0.8), (10.6, 'fireWhoosh-1', 0.7), (11.5, 'windGust-1', 0.5), (11.9, 'cineWhoosh-2', 0.5), (12.5, 'fireWhoosh-1', 0.5),
        *[(10.6 + i * 0.46, 'drumHit-1', 0.5) for i in range(6)], (13.4, 'cineWhoosh-1', 0.6), (13.75, 'slam-1', 0.9), (14.35, 'wolfHowl-1', 1.0, 0.72), (14.4, 'cineHit-1', 0.6)]),
    'askel-part': (14.5, [('villain.opus', 8.0, 0.0, 8.8, 0.7, 0.5, 0.15), ('solemn.opus', 0.0, 9.3, 5.2, 0.8, 0.6, 1.0)], [
        (0.0, 'crackle-1', 0.7), (0.3, 'windGust-1', 0.5), (0.8, 'steps-1', 0.5), (1.6, 'steps-2', 0.5), (1.2, 'wolfHowl-1', 0.35, 1.15), (2.4, 'steps-1', 0.45), (3.4, 'crackle-1', 0.6), (4.6, 'slam-1', 0.4, 1.2), (4.95, 'slam-1', 0.45, 1.2), (5.3, 'slam-1', 0.55, 1.2),
        (6.05, 'gateHit-1', 0.4, 1.3), (6.3, 'cineWhoosh-2', 0.45), (6.75, 'wolfHowl-1', 0.9), (6.8, 'cineHit-1', 0.6), (8.3, 'cineWhoosh-2', 0.5, 1.3), (8.72, 'gateHit-1', 1.0), (8.74, 'slam-1', 0.8), (9.0, 'gateHit-1', 0.35, 1.4), (9.25, 'gateHit-1', 0.2, 1.6),
        (9.4, 'earthRumble-1', 0.9, 0.7), (10.0, 'fireWhoosh-1', 0.8, 0.6), (10.1, 'bossImpact-1', 0.6, 0.7), (11.2, 'crackle-1', 0.6, 0.8), (12.4, 'fireWhoosh-1', 0.35, 0.7)]),
    'askel-binding': (16.5, [('solemn.opus', 0.0, 0.0, 5.0, 0.7, 0.6, 0.25), ('villain.opus', 0.0, 6.2, 3.6, 0.75, 0.6, 0.1), ('triumph.opus', 0.0, 11.4, 5.1, 0.85, 0.9, 1.3)], [
        (0.0, 'crackle-1', 0.45), *[(0.8 + i * 0.75, 'drumHit-1', 0.22, 0.7) for i in range(5)], (1.7, 'gateHit-1', 0.18, 1.5), (2.5, 'coin-1', 0.3), (4.2, 'rustle-1', 0.4),
        (5.1, 'holyChime-1', 1.0), (5.12, 'coin-1', 0.5, 0.7), (5.5, 'fireWhoosh-1', 0.8), (6.0, 'crackle-1', 0.6), *[(6.3 + i * 0.2, 'drumHit-1', 0.12 + 0.02 * i) for i in range(6)], *[(7.85 + i * 0.19, 'drumHit-1', 0.3 + 0.05 * i) for i in range(6)], (7.9, 'fireWhoosh-1', 0.45), (7.4, 'wolfHowl-1', 0.35),
        (9.1, 'cineWhoosh-1', 0.9), (9.6, 'fireBoom-1', 1.0), (9.62, 'slam-1', 0.9), (10.4, 'earthRumble-1', 0.5, 0.8), (11.5, 'windGust-2', 0.3, 0.8), (12.05, 'cineWhoosh-2', 0.4), (12.35, 'gateHit-1', 0.7, 1.15), (12.4, 'holyChime-1', 0.4), (13.1, 'windGust-2', 0.35, 0.7), (14.2, 'crackle-1', 0.5)]),
    'gorm-prologue': (17.5, [('solemn.opus', 0.0, 0.0, 11.0, 0.8, 1.0, 0.8), ('villain.opus', 0.0, 12.4, 5.1, 0.85, 0.9, 1.2)], [
        (0.0, 'windGust-1', 0.4, 0.8), (0.3, 'steps-1', 0.35, 1.25), (1.2, 'steps-2', 0.35, 1.25), (2.1, 'coin-1', 0.10, 0.6), *[(b, 'wallHit-1', 0.6, 1.1) for b in (3.15, 4.35, 5.35, 6.2)], *[(b + 0.02, 'hitHeavy-1', 0.4, 0.8) for b in (3.15, 4.35, 5.35, 6.2)],
        *[(b, 'wallHit-2', 0.4, 1.25) for b in (7.35, 7.75, 8.15)], *[(k, 'ramHit-1', 0.85, 0.7) for k in (9.0, 9.42, 9.84)], (9.0, 'earthRumble-1', 0.45, 0.6), (10.8, 'windGust-2', 0.5, 0.7), (11.6, 'windGust-1', 0.45, 0.6), (12.6, 'earthRumble-1', 0.7, 0.55),
        (13.35, 'fireWhoosh-1', 0.45, 0.6), (13.65, 'wallBreak-1', 0.8, 0.7), (13.7, 'bossImpact-1', 0.7, 0.6), (14.3, 'earthRumble-2', 0.9, 0.7), (14.4, 'cineHit-1', 0.6, 0.8), (14.9, 'deathStone-1', 0.4, 0.7)]),
    'gorm-trial': (16.0, [('solemn.opus', 12.0, 0.0, 4.2, 0.55, 0.8, 0.3), ('villain.opus', 0.0, 4.2, 6.75, 0.75, 0.8, 0.05), ('solemn.opus', 0.0, 12.0, 4.0, 0.75, 0.9, 1.0)], [
        (0.0, 'windGust-1', 0.5, 0.8), *[(0.4 + i * 0.95, 'steps-%d' % (1 + i % 2), 0.4) for i in range(4)], (1.5, 'deathStone-2', 0.15, 1.1), (3.3, 'deathStone-2', 0.2, 1.0), (3.9, 'earthRumble-1', 1.0, 0.6),
        *[(a, c, v, p) for a, c, v, p in ((4.05, 'slam-1', 0.7, 0.8), (4.55, 'wallHit-1', 0.7, 0.6), (5.0, 'slam-2', 0.7, 0.8), (5.5, 'wallHit-2', 0.7, 0.6), (5.95, 'slam-1', 0.75, 0.75), (6.35, 'wallHit-3', 0.7, 0.6), (6.75, 'slam-2', 0.75, 0.75), (7.05, 'wallHit-1', 0.7, 0.55), (7.3, 'bossImpact-1', 0.8, 0.7))],
        (7.5, 'earthRumble-2', 0.6, 0.6), (9.3, 'earthRumble-1', 0.5, 0.7), (10.3, 'swingHeavy-1', 0.9, 0.5), (10.45, 'cineWhoosh-1', 0.8, 0.8), (11.0, 'slam-1', 1.0, 0.8), (11.0, 'gateHit-1', 1.0, 0.7), (11.02, 'wallBreak-1', 0.8, 0.8), (11.3, 'deathStone-1', 0.5, 0.8), (12.0, 'deathStone-2', 0.2, 1.2), (13.5, 'earthRumble-1', 0.6, 0.7), (14.4, 'windGust-2', 0.35, 0.7)]),
    'gorm-binding': (17.0, [('solemn.opus', 0.0, 0.0, 8.5, 0.75, 0.8, 0.1), ('triumph.opus', 0.0, 11.4, 5.6, 0.8, 1.2, 1.3)], [
        (0.0, 'crackle-1', 0.35, 0.8), (0.9, 'fireWhoosh-1', 0.2, 0.7), (1.7, 'runeSlide-1', 0.4, 0.8), (2.5, 'shadowHum-1', 0.5, 0.7), (3.7, 'rustle-1', 0.35), (5.0, 'earthRumble-1', 0.8, 0.6), (5.9, 'wallHit-1', 0.3, 0.6), (6.6, 'earthRumble-2', 0.9, 0.65), (7.1, 'wallHit-2', 0.4, 0.6), (7.7, 'wallHit-3', 0.5, 0.6),
        (8.5, 'wallBreak-1', 1.0, 0.8), (8.5, 'slam-1', 1.0, 0.8), (8.6, 'keepFall-1', 0.5, 0.9), (9.0, 'cineWhoosh-1', 0.6, 0.6), (9.6, 'earthRumble-1', 1.0, 0.6), (10.6, 'windGust-1', 0.4, 0.7), (11.8, 'bossImpact-1', 0.6, 0.6), (13.1, 'holyChime-1', 0.35, 0.7), (13.3, 'windGust-2', 0.3, 0.6)]),
    # (Nivra's music is thinned to its high strings and given a long cold echo: `COLD`)
    'nivra-prologue': (16.5, [('spire.opus', 0.0, 0.0, 8.7, 0.8, 1.2, 0.7), ('solemn.opus', 0.0, 9.6, 6.9, 0.75, 1.0, 1.2)], [
        (0.0, 'windGust-1', 0.7), (1.0, 'wolfHowl-1', 0.18), (1.3, 'steps-1', 0.6), (2.0, 'steps-2', 0.65), (2.7, 'steps-1', 0.6), (3.4, 'steps-2', 0.4), (3.6, 'windGust-2', 0.4), (4.7, 'steps-1', 0.2), (5.7, 'frostCrack-1', 0.18), (6.9, 'rustle-1', 0.3), (7.3, 'shadowHum-1', 0.5, 0.7),
        (8.5, 'cineWhoosh-1', 0.45, 0.6), (8.8, 'earthRumble-1', 0.8, 0.55), (10.6, 'shadowHum-1', 0.6, 0.6), (11.4, 'windGust-2', 0.35, 0.5), (12.1, 'holyChime-1', 0.3, 0.6), (12.4, 'earthRumble-1', 0.5, 0.6), (13.4, 'frostShatter-1', 1.0), (13.4, 'cineHit-1', 0.5, 0.8), (13.6, 'frostCrack-2', 0.8), (13.95, 'frostCrack-1', 0.6), (14.5, 'frostCrack-2', 0.35, 0.8)]),
    'nivra-trial': (15.5, [('spire.opus', 24.0, 0.0, 7.2, 0.75, 0.8, 0.8), ('villain.opus', 0.0, 7.6, 5.4, 0.5, 0.9, 0.5)], [
        (0.0, 'windGust-1', 0.6), (0.4, 'steps-1', 0.35), (1.2, 'steps-2', 0.35), (2.0, 'steps-1', 0.3), (2.7, 'frostCrack-1', 0.4), (2.4, 'shadowHum-1', 0.45, 0.6), (3.2, 'windGust-2', 0.35, 0.6), (4.4, 'earthRumble-1', 1.0, 0.6), (4.7, 'frostShatter-1', 0.7, 0.8), (5.3, 'cineWhoosh-1', 0.6, 0.5), (6.3, 'windGust-1', 0.4, 0.6),
        (7.4, 'bossImpact-1', 0.5, 0.6), (8.8, 'windGust-2', 0.5, 0.6), (10.1, 'shadowHum-1', 0.4, 0.8), (11.1, 'swingSword-1', 0.8), (11.15, 'holyChime-1', 0.25, 1.3), (12.7, 'cineWhoosh-2', 0.6, 0.5), (13.0, 'windGust-1', 0.5, 0.5), (13.75, 'frostShatter-1', 1.0, 0.8), (13.8, 'cineHit-1', 0.7, 0.8), (13.8, 'windGust-1', 0.9), (14.2, 'frostCrack-1', 0.7), (14.6, 'frostCrack-2', 0.5)]),
    'nivra-binding': (16.5, [('spire.opus', 0.0, 0.0, 5.0, 0.7, 0.8, 0.4), ('solemn.opus', 0.0, 5.2, 3.0, 0.5, 0.8, 0.15), ('triumph.opus', 0.0, 11.6, 4.9, 0.8, 1.2, 1.3)], [
        (0.0, 'windGust-2', 0.35, 0.8), (0.9, 'frostCrack-1', 0.2, 1.3), (1.7, 'holyChime-1', 0.2, 0.7), (2.5, 'coin-1', 0.25, 1.4), (3.8, 'rustle-1', 0.35), (4.8, 'coin-1', 0.4), (4.85, 'windGust-1', 0.7), (5.2, 'fireWhoosh-1', 0.45, 1.4), (5.8, 'frostCrack-2', 0.45), (6.3, 'frostCrack-1', 0.35, 0.8), (6.6, 'shadowHum-1', 0.6, 0.6),
        (7.9, 'frostShatter-1', 1.0), (7.92, 'slam-1', 0.7, 0.8), (8.3, 'frostCrack-2', 0.8), (8.6, 'earthRumble-1', 1.0, 0.7), (9.1, 'gateBreak-1', 0.4), (9.4, 'cineWhoosh-1', 0.6, 0.6), (10.2, 'bossImpact-1', 0.55, 0.6), (11.3, 'windGust-2', 0.4, 0.6), (12.8, 'holyChime-1', 0.45, 0.8), (13.6, 'windGust-2', 0.25, 0.5), (14.6, 'frostCrack-1', 0.15, 1.2)]),
}
HEAVY = 'asetrate=40300,aresample=48000,'      # (Gorm's music, slower and lower)
TONES, HUSH = {}, {}      # (HUSH: a film's silences, from and until: everything still ringing is stopped)
# (an Eidolon with a file of its own adds its films there: `sound_storm.py`)
for f in sorted(os.listdir(os.path.dirname(os.path.abspath(__file__)))):
    if re.match(r'sound_\w+\.py$', f):
        more = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); FILMS.update(more['FILMS']); TONES.update(more.get('TONES', {})); HUSH.update(more.get('HUSH', {}))
COLD = 'highpass=f=240,treble=g=2,aecho=0.8:0.75:390|870|1420:0.38|0.26|0.15,'


def cue(f):
    p = os.path.join(ROOT, 'src/sfx/cues', f + '.opus')
    if not os.path.exists(p):
        raise SystemExit('no cue ' + f)
    return p


def mix(name, out, gain, video=None, alone=False):
    end, music, cues = FILMS[name]
    tail = 0.2 if 'call' in name or 'gormnew' in name or name.startswith(('voltstorm', 'aurelan3', 'aurelanglass')) else 0.9      # (an attack is cut back to the board on its blow: no long fade)
    cmd, fl, lb, n = ['ffmpeg', '-hide_banner', '-nostats', '-y'] + (['-i', video] if video else ['-f', 'lavfi', '-i', 'anullsrc']), [], [], 1
    for f, src, at, length, vol, fin, fout in music:
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f)]
        fl.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,{HEAVY if name.startswith('gorm') else ''}atrim={src}:{src + length},asetpts=PTS-STARTPTS,{COLD if name.startswith('nivra') else TONES.get(name, '')}volume={vol},afade=t=in:d={fin},afade=t=out:st={length - fout}:d={fout},adelay={round(at * 1000)}:all=1[a{n}]'); lb.append(f'[a{n}]'); n += 1
    for c in cues:
        at, f, vol, pitch = (*c, 1.0)[:4]
        cmd += ['-i', cue(f)]
        fl.append(f'[{n}:a]aresample=48000,asetrate={round(48000 * pitch)},aresample=48000,aformat=channel_layouts=stereo,volume={vol},adelay={round(at * 1000)}:all=1[a{n}]'); lb.append(f'[a{n}]'); n += 1
    fl.append(f"{''.join(lb)}amix=inputs={len(lb)}:normalize=0,apad=whole_dur={end},atrim=0:{end},{''.join(f"volume=enable='between(t,{a},{b})':volume={0 if name.startswith('voltstorm') else 0.012}," for a, b in HUSH.get(name, []))}volume={gain:.4f},afade=t=out:st={end - tail}:d={tail},alimiter=limit=0.7:level=false{'' if video else ',ebur128'}[a]")
    if alone:
        cmd += ['-filter_complex', ';'.join(fl).replace(',ebur128[a]', '[a]'), '-map', '[a]', '-c:a', 'libopus', '-b:a', '96k', '-t', str(end), out]
    else: cmd += ['-filter_complex', ';'.join(fl)] + (['-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-t', str(end), out] if video else ['-map', '[a]', '-f', 'null', '-'])
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-2000:])
    return r.stderr


def loud(err):
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])


if __name__ == '__main__':
    name, video, out = sys.argv[1:4]
    MUSIC = video == '--music'      # (`sound.py gormnew-hammer --music x.opus`: its music alone, its silences in it, as a file of its own)
    if MUSIC:
        FILMS[name] = (*FILMS[name][:2], [])
        video = None
    gain = 0.5
    for _ in range(3):
        gain *= 10 ** ((TARGET - loud(mix(name, None, gain))) / 20)
    mix(name, out, gain, video, MUSIC)
    print(name, 'mixed at', round(loud(mix(name, None, gain)), 1), 'LUFS')
