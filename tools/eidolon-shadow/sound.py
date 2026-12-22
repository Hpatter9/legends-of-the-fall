"""EIDOLON-SHADOW: each film's sound by its time in seconds, from the game's own music and CC0 cues, brought to -23 LUFS.
    python3 tools/eidolon-shadow/sound.py askel-prologue in.mp4 out.mp4
MUSIC: (file, from in the file, at in the film, length, volume, fade in, fade out). CUES: (at, cue, volume[, pitch]); a pitch below 1 plays it lower and
slower, which is what makes a dog's growl a hearth's."""
import json, os, re, subprocess, sys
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
}


def cue(f):
    p = os.path.join(ROOT, 'src/sfx/cues', f + '.opus')
    if not os.path.exists(p):
        raise SystemExit('no cue ' + f)
    return p


def mix(name, out, gain, video=None):
    end, music, cues = FILMS[name]
    cmd, fl, lb, n = ['ffmpeg', '-hide_banner', '-nostats', '-y'] + (['-i', video] if video else ['-f', 'lavfi', '-i', 'anullsrc']), [], [], 1
    for f, src, at, length, vol, fin, fout in music:
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f)]
        fl.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={src}:{src + length},asetpts=PTS-STARTPTS,volume={vol},afade=t=in:d={fin},afade=t=out:st={length - fout}:d={fout},adelay={round(at * 1000)}:all=1[a{n}]'); lb.append(f'[a{n}]'); n += 1
    for c in cues:
        at, f, vol, pitch = (*c, 1.0)[:4]
        cmd += ['-i', cue(f)]
        fl.append(f'[{n}:a]aresample=48000,asetrate={round(48000 * pitch)},aresample=48000,aformat=channel_layouts=stereo,volume={vol},adelay={round(at * 1000)}:all=1[a{n}]'); lb.append(f'[a{n}]'); n += 1
    fl.append(f"{''.join(lb)}amix=inputs={len(lb)}:normalize=0,apad=whole_dur={end},atrim=0:{end},volume={gain:.4f},afade=t=out:st={end - 0.9}:d=0.9,alimiter=limit=0.7:level=false{'' if video else ',ebur128'}[a]")
    cmd += ['-filter_complex', ';'.join(fl)] + (['-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-t', str(end), out] if video else ['-map', '[a]', '-f', 'null', '-'])
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-2000:])
    return r.stderr


def loud(err):
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])


name, video, out = sys.argv[1:4]
gain = 0.5
for _ in range(3):
    gain *= 10 ** ((TARGET - loud(mix(name, None, gain))) / 20)
mix(name, out, gain, video)
print(name, 'mixed at', round(loud(mix(name, None, gain)), 1), 'LUFS')
