"""WITCH-SHADOW: the film's sound by its time in seconds, from the game's own music and CC0 cues. A dry music-box waltz while she corrects
the wood (`opening`), drums as its reader comes (`villain`), nothing at all on the shut book but its slam and the ice, then the theme on
the music box (`camp`) with the last bars of `victory` as her sign lights over the keep.    python3 tools/witch-shadow/sound.py in.mp4 out.mp4
"""
import os, subprocess, sys
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
END = 27.6
# (file, from in the file, at in the film, length, volume, fade in, fade out)
MUSIC = [('opening.opus', 0.0, 0.0, 9.6, 0.85, 0.6, 0.9), ('villain.opus', 0.0, 9.9, 5.15, 0.8, 0.5, 0.08), ('camp.opus', 0.0, 19.7, 7.9, 0.8, 1.2, 1.4)]
CUES = [
    # (her quill, frost, breath)
    (0.0, 'windGust-1', 0.22), (0.5, 'ledger-1', 0.4), (1.85, 'ledger-2', 0.4), (3.05, 'ledger-1', 0.35), (2.2, 'frostCrack-1', 0.16), (4.4, 'frostCrack-2', 0.4), (4.75, 'windGust-2', 0.7),
    # (the wood objects)
    (6.4, 'rustle-1', 0.6), (6.8, 'rustle-2', 0.6), (6.9, 'shadowHum-1', 0.35), (7.3, 'steps-1', 0.6), (7.9, 'steps-2', 0.6),
    # (the cast; the ice; it breaks)
    (7.75, 'holyChime-1', 0.22), (8.45, 'cineWhoosh-2', 0.55), (8.62, 'frostCrack-1', 0.8), (8.85, 'frostCrack-2', 0.75), (9.75, 'frostShatter-1', 0.85),
    # (the oldest reader: two strides, the spear)
    (10.6, 'earthRumble-1', 0.5), (11.35, 'slam-1', 0.6), (12.05, 'slam-1', 0.7), (12.15, 'shadowHum-1', 0.5), (12.4, 'windGust-2', 0.4), (13.25, 'bossImpact-1', 0.75),
    # (the covers)
    (13.95, 'gateBreak-1', 0.35), (14.3, 'cineWhoosh-1', 0.6), (15.0, 'slam-1', 1.0), (15.0, 'cineHit-1', 0.8),
    # (ice in the seam; the cracks; the burst)
    (15.45, 'frostCrack-1', 0.3), (16.0, 'frostCrack-2', 0.4), (16.45, 'frostCrack-1', 0.6), (16.8, 'frostCrack-2', 0.8), (17.0, 'frostCrack-1', 0.8), (17.2, 'frostShatter-1', 1.0), (17.2, 'ultImpact-1', 0.6), (17.35, 'windGust-1', 0.5),
    # (he freezes; the page)
    (18.45, 'frostCrack-2', 0.6), (18.8, 'frostCrack-1', 0.6), (19.2, 'frostCrack-2', 0.45), (19.7, 'rustle-3', 0.9), (19.75, 'cineWhoosh-2', 0.75), (20.2, 'rustle-1', 0.7), (21.1, 'ledger-2', 0.6),
    # (the new chapter: snow underfoot, her sign, the windows)
    (21.6, 'windGust-2', 0.28), (22.2, 'steps-1', 0.3), (23.0, 'steps-2', 0.25), (23.8, 'holyChime-1', 0.5), (24.1, 'greatHorn-1', 0.4), (25.0, 'coin-1', 0.12), (25.3, 'holyChime-1', 0.35),
]


def mix(video, out):
    cmd, filters, labels, n = ['ffmpeg', '-v', 'error', '-y', '-i', video], [], [], 1
    for f, src, at, length, vol, fin, fout in MUSIC:
        cmd += ['-i', os.path.join(ROOT, 'src/audio', f)]; ms = round(at * 1000)
        filters.append(f'[{n}:a]aformat=channel_layouts=stereo,atrim={src}:{src + length},asetpts=PTS-STARTPTS,volume={vol},afade=t=in:d={fin},afade=t=out:st={length - fout}:d={fout},adelay={ms}|{ms}[a{n}]'); labels.append(f'[a{n}]'); n += 1
    for at, f, vol in CUES:
        cmd += ['-i', os.path.join(ROOT, 'src/sfx/cues', f + '.opus')]; ms = round(at * 1000)
        filters.append(f'[{n}:a]aformat=channel_layouts=stereo,volume={vol},adelay={ms}|{ms}[a{n}]'); labels.append(f'[a{n}]'); n += 1
    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,apad=whole_dur={END},atrim=0:{END},volume={os.environ.get('GAIN', '0.476')},afade=t=out:st={END - 1.2}:d=1.2,alimiter=limit=0.7[a]")
    subprocess.check_call(cmd + ['-filter_complex', ';'.join(filters), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out])


if __name__ == '__main__':
    mix(*sys.argv[1:3])
