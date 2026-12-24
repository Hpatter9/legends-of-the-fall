# A hero's painted cut-out told as leaded glass, in the manner of the Eidolons' films: black ink where the painting is dark, its own colours lit from
# behind, panes of the class's colour round it. python glass.py WORK W H zoom list|dark|big kinds...
import cv2, json, sys, numpy as np
W, w, h, zoom, how = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; kinds = sys.argv[6:]
faces = json.load(open(W + '/faces.json')); info = json.load(open(W + '/data.json'))['info']
# (each class's glass: the heart of the light, the middle panes, the rim)
PAL = dict(guardian=('ffd98a', '2f6fd0', '123a86'), bulwark=('ffd9a0', 'b0682c', '4c2a16'), blade=('ffc98a', 'c0302c', '571222'), marksman=('f3e2a0', '2e8456', '0e3f38'),
           gunner=('ffe6a0', 'c98a22', '5a3812'), caster=('ffc08a', '8a3cc0', '36145e'), arcanist=('d8f0ff', '3f8fd8', '1c2f7c'), support=('fff0b8', 'd0a044', '6a3d1c'),
           beast=('ffd08a', 'd0661e', '5e2010'), assassin=('e0c8ff', '6a45b8', '1e1440'), trickster=('ffd0d8', 'c0407e', '4c1248'), warden=('eaffb0', '3aa07a', '10484a'), vanguard=('ffe0a0', '2f86b8', '143a66'))
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (4, 2, 0)], 'float32') / 255
def noise(shape, cell, r):
    a = r.random((shape[0] // cell + 3, shape[1] // cell + 3)).astype('float32'); return cv2.resize(a, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)
def panes(H, V, pts):  # (each point's pane, and how far each pixel is from the lead between it and the next)
    yy, xx = np.mgrid[0:H, 0:V].astype('float32'); P = np.array(pts, 'float32'); D = np.stack([np.hypot(xx - x, yy - y) for x, y in P]); idx = D.argmin(0); d1 = D.min(0); gap = np.full((H, V), 1e9, 'float32')
    for j in range(len(P)): e = np.hypot(P[idx, 0] - P[j, 0], P[idx, 1] - P[j, 1]); gap = np.where(idx == j, gap, np.minimum(gap, (D[j] ** 2 - d1 ** 2) / (2 * e + 1e-3)))
    return idx, gap
for k in kinds:
    r = np.random.default_rng(sum(map(ord, k)) * 7 + 3); SS = 2 if how != 'big' else 1; H, V = h * SS, w * SS
    p = cv2.imread(f'src/art/heroes/{k}-portrait.webp', cv2.IMREAD_UNCHANGED).astype('float32') / 255; v, fx, fy, fs = faces[k]['portrait']
    fs = min(max(fs, 188), 230); sc = V * zoom / fs; cy = .40 if how != 'big' else .27
    M = np.float32([[sc, 0, V * .5 - fx * sc], [0, sc, H * cy - fy * sc]]); f = cv2.warpAffine(p, M, (V, H), flags=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0)); f = np.clip(f, 0, 1)
    a = np.clip((f[:, :, 3] - .35) * 3, 0, 1); rgb = f[:, :, :3]
    # (the glass behind: rings of panes opening out from the head)
    cx0, cy0 = V * .5, H * (cy - .02); pts = [(cx0, cy0)]; R = V * .2; n = 7
    while R < H * 1.1:
        off = r.random() * 6.3
        for i in range(n):
            t = off + 6.283 * (i + r.uniform(-.22, .22)) / n; rr = R * r.uniform(.9, 1.1); pts.append((cx0 + np.cos(t) * rr, cy0 + np.sin(t) * rr))
        R *= 1.38; n = int(n * 1.18) + 1
    idx, gap = panes(H, V, pts); c0, c1, c2 = map(hexc, PAL[info[k]['cls']])
    d = np.array([np.hypot(x - cx0, y - cy0) / (H * .62) for x, y in pts]); jit = r.uniform(-.14, .14, len(pts)); shade = r.uniform(.74, 1.2, len(pts))
    col = np.array([(c0 * (1 - min(1, t * 2)) + c1 * min(1, t * 2)) if t < .5 else (c1 * (1 - min(1, (t - .5) * 2)) + c2 * min(1, (t - .5) * 2)) for t in np.clip(d + jit, 0, 1)]) * shade[:, None]
    alt = r.random(len(pts)) < .16; col[alt] = col[alt] * .45 + np.array([c0 * .9 if i % 2 else hexc('d06a3a') for i in range(alt.sum())]) * .5 if alt.any() else col[alt]
    bg = col[idx].astype('float32'); tex = .8 + .28 * noise((H, V), max(6, V // 26), r) + .14 * noise((H, V), max(3, V // 90), r); bg *= tex[:, :, None]
    # (the figure: smoothed to broad pieces of colour, its darks gone to ink, its lights the brightest glass)
    sm = (rgb * 255).astype('uint8')
    for _ in range(3 if how == 'big' else 2): sm = cv2.bilateralFilter(sm, 9, 38, 7)
    sm = sm.astype('float32') / 255; hsv = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV); hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.12, 0, 1); lum = hsv[:, :, 2]
    q = np.clip((lum - .13) / .72, 0, 1); steps = 5; q2 = (np.floor(q * steps) + np.clip((q * steps % 1 - .5) * 3 + .5, 0, 1)) / steps; hsv[:, :, 2] = np.clip(.65 * q2 + .35 * q, 0, 1) ** .8 * 1.12
    mean = float((hsv[:, :, 2] * a).sum() / max(1, a.sum())); hsv[:, :, 2] = np.clip(hsv[:, :, 2] * min(1, .62 / mean) ** .8, 0, 1); fig = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    # (leads through the figure too, but none across the face)
    m = int(26 if how != 'big' else 44); fp = [(r.random() * V, r.random() * H) for _ in range(m)]; fi, fg = panes(H, V, fp); yy, xx = np.mgrid[0:H, 0:V]; face = np.clip(1.5 - np.hypot((xx - V * .5) / (fs * sc * .42), (yy - H * (cy - .03)) / (fs * sc * .5)), 0, 1)
    fig *= (r.uniform(.86, 1.16, m)[fi] * (1 - face) + face)[:, :, None].astype('float32'); lw = V / (62 if how != 'big' else 150)
    line = lambda g, wd: np.clip((wd - g) / (SS * 1.1) + .5, 0, 1)
    edge = cv2.morphologyEx((a > .5).astype('uint8'), cv2.MORPH_GRADIENT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(lw * 1.7) | 1,) * 2)).astype('float32'); edge = cv2.GaussianBlur(edge, (0, 0), SS * .5)
    lead = np.maximum(line(gap, lw * .72) * (1 - a), np.maximum(line(fg, lw * .46) * a * (1 - np.clip(face * 1.6, 0, 1)), edge))
    if how == 'dark': lead = line(gap, lw * .62); a = a * 0
    if how == 'dark':  # (not yet won: night in the panes, and the leads alone, with the moon along them)
        grey = bg.mean(2, keepdims=True); night = np.array([.17, .115, .075], 'float32'); im = night * (.55 + .9 * grey) * (1.25 - .5 * (yy / H))[:, :, None]; im = im * (1 - a[:, :, None] * .42)
        soft = cv2.GaussianBlur(lead.astype('float32'), (0, 0), SS * .6); hi = np.clip(soft - np.roll(soft, (SS, SS), (0, 1)), 0, 1); im = im * (1 - lead[:, :, None]) + lead[:, :, None] * np.array([.30, .24, .20]) * (1.2 - .5 * yy / H)[:, :, None] + hi[:, :, None] * np.array([.62, .55, .46])
    else:
        im = bg * (1 - a[:, :, None]) + fig * a[:, :, None]; glow = np.clip(1.35 - np.hypot((xx - cx0) / (V * .75), (yy - cy0) / (H * .72)), .45, 1.25)[:, :, None]; im = im * glow
        lit = cv2.GaussianBlur(np.clip(im - .5, 0, 1).astype('float32'), (0, 0), V / 26); im = im * (1 - lead[:, :, None] * .95) + lit * .75
    im = np.clip(im, 0, 1); out = (im * 255).astype('uint8'); out = cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA) if SS > 1 else out
    cv2.imwrite(f'{W}/glass-{how}-{k}.png', out)
