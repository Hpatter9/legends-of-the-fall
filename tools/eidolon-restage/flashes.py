"""EIDOLON-RESTAGE: how bright a clip is, frame by frame, and its flashes: a rise and a fall of a tenth of full brightness or more over the
whole picture. No more than three in any one second.   python3 tools/eidolon-restage/flashes.py <clip.mp4>...
"""
import subprocess
import sys

for clip in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, '-vf', 'fps=30,scale=48:104', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    n = 48 * 104 * 3
    lin = [((v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in range(256)]
    lum = []
    for i in range(0, len(raw) - n + 1, n):
        f = raw[i:i + n]
        lum.append(sum(0.2126 * lin[f[k]] + 0.7152 * lin[f[k + 1]] + 0.0722 * lin[f[k + 2]] for k in range(0, n, 3)) / (n / 3))
    # (the turns of the brightness, each a tenth or more from the last)
    turns, low, high, way = [], (lum[0], 0), (lum[0], 0), 0
    for i, v in enumerate(lum):
        low = min(low, (v, i))
        high = max(high, (v, i))
        if way >= 0 and high[0] - v >= 0.1:
            turns.append(('fall', high[1]))
            way, low = -1, (v, i)
            high = (v, i)
        elif way <= 0 and v - low[0] >= 0.1:
            turns.append(('rise', low[1]))
            way, high = 1, (v, i)
            low = (v, i)
    falls = [i for w, i in turns if w == 'fall']
    worst = max((sum(1 for q in falls if p <= q < p + 30) for p in falls), default=0)
    print(f'{clip}: {len(lum)} frames, brightness {min(lum):.3f} to {max(lum):.3f}, turns {[(w, round(i / 30, 2)) for w, i in turns]}, most flashes in a second: {worst}')
