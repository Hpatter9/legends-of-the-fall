"""EIDOLON-SHADOW: does a film flash too often? A flash is a rise and a fall of the whole picture's brightness, each by a tenth of full or more; no second
may hold more than three (the common safety limit: these play full screen to everyone). Fails on a film that has more.
    python3 tools/eidolon-shadow/flashes.py [src/films/voltara-trial.mp4 ...]     (every film of this kit, when none is named)"""
import glob, os, subprocess, sys
import numpy as np
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FPS, STEP, MOST = 30, 0.10, 3


def swings(v):
    """The times of each swing of STEP or more, up or down by turns."""
    out, lo, hi, way = [], v[0], v[0], 0
    for i, x in enumerate(v):
        lo, hi = min(lo, x), max(hi, x)
        if way <= 0 and x - lo >= STEP: out.append(i / FPS); way, lo, hi = 1, x, x
        elif way >= 0 and hi - x >= STEP: out.append(i / FPS); way, lo, hi = -1, x, x
    return out


def worst(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'fps={FPS},scale=36:64:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 64 * 36).mean(1) / 255; s = swings(list(v))
    return max(((sum(1 for q in s if a <= q < a + 1) + 1) // 2, -a) for a in s) if s else (0, 0)


if __name__ == '__main__':
    films = sys.argv[1:] or [f for e in ('askel', 'nivra', 'voltara', 'aurelan', 'gorm', 'vaelkhar') for f in sorted(glob.glob(f'{ROOT}/src/films/{e}-*.mp4'))]; bad = 0
    for f in films:
        n, at = worst(f); bad += n > MOST; print(f'{os.path.basename(f):28} {n} in the worst second (from {-at:.2f} s){"   TOO MANY" if n > MOST else ""}')
    sys.exit(1 if bad else 0)
