"""EIDOLON-RESTAGE: the slabs a film's last picture breaks into, cut along the picture's own dark cracks, as corners in shares of the picture.
  python3 tools/eidolon-restage/slabs.py src/callFilms/nivra.mp4 > src/render/iceSlabs.ts
"""
import subprocess
import sys

W, H = 180, 320
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
g = raw[-W * H:]
mean = sum(g) / len(g)
open_ = [v > mean * 0.72 for v in g]
seen = [False] * (W * H)
slabs = []
for s in range(W * H):
    if seen[s] or not open_[s]:
        continue
    seen[s] = True
    todo, pts = [s], []
    while todo:
        i = todo.pop()
        pts.append((i % W, i // W))
        x, y = i % W, i // W
        for a, b in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            j = b * W + a
            if 0 <= a < W and 0 <= b < H and not seen[j] and open_[j]:
                seen[j] = True
                todo.append(j)
    if len(pts) < 90:
        continue
    # (its outline: the hull of it, then only the corners that matter)
    pts = sorted(set((x + dx, y + dy) for x, y in pts for dx in (0, 1) for dy in (0, 1)))
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    half = lambda ps: [p for p in __import__('functools').reduce(lambda h, p: (lambda k: k + [p])(next(h[:n] for n in range(len(h), 0, -1) if n < 2 or cross(h[n - 2], h[n - 1], p) > 0) if h else []), ps, [])]
    hull = half(pts)[:-1] + half(pts[::-1])[:-1]
    while len(hull) > 5:
        area = [abs(cross(hull[i - 1], hull[i], hull[(i + 1) % len(hull)])) for i in range(len(hull))]
        k = min(range(len(hull)), key=lambda i: area[i])
        if area[k] > 60:
            break
        hull.pop(k)
    slabs.append([(round(x / W, 3), round(y / H, 3)) for x, y in hull])
print('// EIDOLON-RESTAGE: the slabs Nivra\'s film breaks into, cut along the cracks of its last picture by tools/eidolon-restage/slabs.py: each a list of')
print('// corners, in shares of the picture. Made by the tool; not written by hand.')
print('export const ICE_SLABS: readonly (readonly (readonly [number, number])[])[] = [')
for s in slabs:
    print('  [' + ', '.join(f'[{x}, {y}]' for x, y in s) + '],')
print('];')
