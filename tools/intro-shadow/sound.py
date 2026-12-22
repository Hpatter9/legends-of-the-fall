"""INTRO-SHADOW: the film's sound, by its time in seconds, and the mix. One arc from the game's own music and cues: quiet
(`solemn`), dread (`villain`), one held breath at the letter (the theme as a music box, `camp`, nearly nothing), then the rise
(`victory`, the theme's hook, laid so its beats fall on the lands' panes and its last chord on the title).

    python3 tools/intro-shadow/sound.py video.mp4 out.mp4 [from to]     # muxes the mix under the picture (a window of it, for a test)
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
# (the scenes' starts, as film.js has them)
T = {'flame': 0, 'armies': 4.6, 'lords': 10.4, 'king': 16.4, 'lands': 22.5, 'ridge': 29.17, 'title': 32.5, 'end': 36.5}
BEAT = 60 / 108
# (file, from in the file, at in the film, length, volume, fade in, fade out)
MUSIC = [
    ('solemn.opus', 0.0, 0.0, 5.4, 0.5, 1.0, 1.4),
    ('villain.opus', 0.0, 4.3, 12.3, 0.72, 1.2, 0.5),
    ('camp.opus', 0.0, 16.7, 5.2, 0.42, 0.6, 0.7),
    ('victory.opus', 0.0, T['lands'], 14.0, 0.95, 0.02, 0.6),
]
L, K, N = T['lords'], T['king'], T['lands']
SOUNDS = [
    # (a flame is lit)
    (0.25, 'fuse-1.opus', 0.3), (0.9, 'fireWhoosh-1.opus', 0.4), (1.0, 'crackle-1.opus', 0.45), (2.2, 'holyChime-1.opus', 0.28),
    # (the realm burns, the armies come)
    (4.5, 'fireBoom-1.opus', 0.5), (4.7, 'crackle-2.opus', 0.5), (5.6, 'windGust-1.opus', 0.4), (6.3, 'horn-1.opus', 0.5),
    (6.6, 'steps-1.opus', 0.6), (7.3, 'drumHit-1.opus', 0.5), (7.5, 'steps-2.opus', 0.6), (8.4, 'drumHit-2.opus', 0.5), (8.5, 'steps-1.opus', 0.6),
    (9.4, 'steps-2.opus', 0.55), (8.0, 'frostCrack-2.opus', 0.3), (9.0, 'frostCrack-1.opus', 0.3), (9.5, 'drumHit-1.opus', 0.5),
    # (the three rise; an eye-light and a blow for each)
    (L + 0.3, 'earthRumble-1.opus', 0.6), (L + 2.05, 'cineHit-1.opus', 0.7), (L + 2.1, 'fireWhoosh-2.opus', 0.45),
    (L + 1.3, 'earthRumble-2.opus', 0.5), (L + 3.0, 'bossImpact-1.opus', 0.7), (L + 2.5, 'earthRumble-1.opus', 0.55),
    (L + 4.5, 'frostCrack-1.opus', 0.45), (L + 4.55, 'cineHit-1.opus', 0.8), (L + 4.6, 'shadowHum-1.opus', 0.5),
    # (the cloak falls: the night)
    (K - 0.75, 'cineWhoosh-1.opus', 0.75), (K - 0.6, 'windGust-2.opus', 0.5),
    # (the held breath: a candle, a quill, the seal)
    (K + 0.2, 'crackle-1.opus', 0.18), (K + 2.7, 'ledger-1.opus', 0.4), (K + 3.2, 'ledger-2.opus', 0.35), (K + 3.93, 'hitFist-1.opus', 0.3), (K + 3.97, 'coin-1.opus', 0.25),
    # (the ravens)
    (K + 4.9, 'rustle-1.opus', 0.75), (K + 5.0, 'rustle-2.opus', 0.7), (K + 5.1, 'windGust-1.opus', 0.5), (K + 5.15, 'rustle-3.opus', 0.6),
    (K + 5.05, 'greatHorn-1.opus', 0.55), (K + 5.6, 'cineWhoosh-2.opus', 0.6),
    # (a wing between the lands, each hero's own sound)
    (N + 0.15, 'windGust-2.opus', 0.3), (N + 3 * BEAT - 0.2, 'cineWhoosh-1.opus', 0.35), (N + 6 * BEAT - 0.2, 'cineWhoosh-2.opus', 0.35),
    (N + 9 * BEAT - 0.2, 'cineWhoosh-1.opus', 0.35), (N + 12 * BEAT - 0.25, 'cineWhoosh-2.opus', 0.4),
    (N + 1.0, 'frostCrack-2.opus', 0.25), (N + 3 * BEAT + 1.0, 'fireWhoosh-3.opus', 0.3), (N + 6 * BEAT + 1.0, 'arrowFly-1.opus', 0.35),
    (N + 9 * BEAT + 1.0, 'swingHeavy-1.opus', 0.35),
    # (the five on the ridge, the title)
    (T['ridge'] + 1.3, 'swingSword-1.opus', 0.35), (T['ridge'] + 1.6, 'crowdCheer-1.opus', 0.3), (T['title'] - 0.1, 'holyChime-1.opus', 0.5),
    (T['title'], 'cineHit-1.opus', 0.6),
]


def mix(video, out, start=0.0, end=None):
    end = T['end'] if end is None else end
    total = end - start
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', video]
    filters, labels, n = [], [], 1
    for f, src, at, length, vol, fin, fout in MUSIC:
        if at >= end or at + length <= start: continue
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f)]
        ms = max(0, round(at * 1000))
        filters.append(f'[{n}:a]atrim={src}:{src + length},asetpts=PTS-STARTPTS,volume={vol},afade=t=in:d={fin},afade=t=out:st={length - fout}:d={fout},adelay={ms}|{ms}[a{n}]')
        labels.append(f'[a{n}]'); n += 1
    for at, f, vol in SOUNDS:
        if at >= end or at < start - 3: continue
        cmd += ['-i', os.path.join(ROOT, 'src/sfx/cues', f)]
        ms = max(0, round(at * 1000))
        filters.append(f'[{n}:a]aformat=channel_layouts=stereo,volume={vol},adelay={ms}|{ms}[a{n}]')
        labels.append(f'[a{n}]'); n += 1
    # (levelled at -23 LUFS, near the camp's music that follows it (about -25), a limiter under the peaks; in the file and not by the
    #  player's volume, which Safari on an iPhone ignores)
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,apad=whole_dur={end},atrim={start}:{end},asetpts=PTS-STARTPTS,volume=0.547,"
                   f"afade=t=in:d={0.05 if start == 0 else 0.4},afade=t=out:st={total - (1.6 if end >= T['end'] else 0.5)}:d={1.6 if end >= T['end'] else 0.5},alimiter=limit=0.89[a]")
    cmd += ['-filter_complex', ';'.join(filters), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
            '-movflags', '+faststart', '-shortest', out]
    subprocess.check_call(cmd)


if __name__ == '__main__':
    a = sys.argv
    mix(a[1], a[2], float(a[3]) if len(a) > 3 else 0.0, float(a[4]) if len(a) > 4 else None)
