"""THE CATHEDRAL IS HIM: the storyboard's stills.     /opt/bvenv/bin/python board.py 1 [--w 360] [--spp 48]"""
import sys, time
import nave as N
from nave import *
from nave import _drawn
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
W = arg('--w', 720); SPP = arg('--spp', 96)


def march(n, y0, y1, seed=4, wide=1.7, x=0.0, face=0.0):
    r = np.random.default_rng(seed); return [(x + r.normal(0, wide), y0 + (y1 - y0) * (i / n) ** 1.2 + r.random(), face + 0.3 * (r.random() - 0.5), 0.96 + 0.1 * r.random()) for i in range(n)]


def one():  # the nave: a host creeps in by torchlight, and we are behind them
    nave(glow=2.3); at = host(march(190, 9, 88, wide=2.0), 5); [lamp(p + Vector((0, 0, 0.2)), w=130) for p in at[:14:2]]; [lamp(p, w=420) for p in at[14::4]]
    [lamp((s * 6, y, 33), (0.42, 0.14, 1.0), 2600, 2) for y in (22, 52, 82) for s in (-1, 1)]; sun((-1.0, 0.25, -1.0), k=60); haze(0.0008); camera((-6.4, -7, 0.7), (1.8, 40, 21.5), 82)


def two():  # a torch is lifted to a pillar: scales; and its foot is a claw
    nave(glow=1.15, bays=4); put(leg_core(3.2), (-HALF, 15, 0)); M = (-HALF + 0.5, 14.2, 0); lay(claw(1.3), M, -0.95)
    host([(-5.2, 8.2, 1.35, 1.0)], 1, seed=6, flame=False); hand = (-5.55, 8.5, 2.45); put(flame_mesh(), hand, s=(1.0, 1.0, 1.3)); lamp((-5.9, 8.9, 3.2), w=1700, r=0.15); lamp((-7.0, 9.4, 9.0), (1.0, 0.40, 0.10), 5200, 1.2); lamp((-6.0, 10, 19), (0.42, 0.12, 1.0), 2600, 1.5)
    at = host([(-1.4, 8.9, 1.7, 1.0), (-0.6, 10.3, 1.8, 1.0), (-2.0, 10.6, 1.8, 1.0), (0.3, 9.4, 1.9, 1.0)] + march(46, 17, 52, x=2.4, wide=1.6), 6, seed=8); [lamp(p, w=170) for p in at]; sun((-1.0, 0.25, -1.0), k=30); haze(0.0006); camera((-3.0, 1.6, 0.55), (-10.2, 15, 9.4), 84)


def three():  # the vaults draw in; every torch leans one way; and in the dark at the altar, his eyes
    nave(glow=0.75, bays=4, close=0.9); r = np.random.default_rng(8); at = host(march(120, 9, 47, wide=2.4), 4, flame=False); y = 4 * BAY - 4.5
    for b in range(0, 4):   # (what the ribs were hung with: his spine's own spikes, now down among us)
        for t in np.linspace(0.16, 0.84, 11): p = _drawn(t, 0.9); put(spike(2.6, 0.42, 0.2, 'fang'), (p[0] * 0.98, b * BAY, p[2] - 0.5), (0, PI + (t - 0.5) * 2.4, 0))
    for p in at: put(flame_mesh(20.0), p, (-1.15 + 0.2 * r.random(), 0, 0), (1, 1, 1.8))
    [lamp(p + Vector((0, 0.5, 0.2)), w=150) for p in at[::3]]; w = 23.5; z0 = 8.5; card('front-9', (0, y - 1.5, z0), w, 0.62, crop=(0.10, 0.04, 0.90, 0.95)); h = w * 0.91 / 0.80; card('ring', (0, y - 1.2, z0 + h * 0.80), 9.6, 3.4)
    for x in (0.462 * 0 + 0.4495, 0.5905): p = ((((x - 0.10) / 0.80) - 0.5) * w, y - 2.0, z0 + ((0.478 - 0.04) / 0.91) * h); put(tube(lambda t: np.array([0.55 * (t - 0.5) * 2, 0, 0]), lambda t: 0.24 * math.sin(PI * t) + 0.01, n=10, seg=12, name='eye', m=emit_mat('eye', (1.0, 0.46, 0.03), 30)), p, (0, 0.38 if x < 0.5 else -0.38, 0))
    lamp((0, y - 7, 30), (0.45, 0.10, 1.0), 7000, 2.0); lamp((0, y - 9, 20), (1.0, 0.55, 0.10), 1800, 1.0); [lamp((0, b * BAY + 7, 37), (0.40, 0.10, 1.0), 1500, 2.0) for b in range(0, 3)]; sun((-1.0, 0.25, -1.0), k=12); haze(0.0010)
    n = 1100; v = np.c_[r.uniform(-9, 9, n), r.uniform(4, 50, n), r.uniform(0, 32, n)]; q = 0.028; dust = np.concatenate([v + d for d in np.array([(q, 0, 0), (-q, 0, 0), (0, 0, q * 2)])]); put(mesh('dust', dust, [(i, i + n, i + 2 * n) for i in range(n)], emit_mat('dust', (0.8, 0.6, 0.5), 0.7))); camera((0.7, -5.5, 0.9), (0, 40, 17.5), 74)


def four():  # he stands up, and the cathedral stands up with him
    y = 74; sky((2, 190, 62), 1500, 0.85); r = np.random.default_rng(5); put(mesh('floor', np.array([(-120, -40, 0), (120, -40, 0), (120, 70, 0), (-120, 70, 0)], float), [(0, 1, 2, 3)], floor_mat())); card('body', (3.5, y, -13), 112, 1.45); card('ring', (3.4, y + 1, 87), 29, 3.2)
    for s in (-1, 1): wing(s, (3 + s * 8, y + 5, 52), 1.9, 1.0, 1.0, seed=2 + s)
    legs = [leg(i + 1) for i in range(3)]
    for i, (x, yy, t) in enumerate(((-21, 26, 0.16), (22, 30, -0.20), (-30, 44, 0.30), (32, 50, -0.34))): put(legs[i % 3], (x, yy, -1), (t * 0.3, t, i))
    def out(i, r): a = r.uniform(0, TAU); d = 12 + 62 * r.random() ** 0.7; return (math.cos(a) * d * 0.8, y - 10 - 62 * r.random(), 46 + math.sin(a) * d)
    shards(760, 21, out, (0.35, 1.7), 2.2); shards(46, 22, lambda i, r: (r.normal(0, 9), 5 + 14 * r.random(), 6 + 24 * r.random()), (0.35, 0.8), 1.8)
    host(march(170, 13, 52, wide=6.5, seed=9), 6); sun((0.05, -1.0, -0.45), (1.0, 0.60, 0.26), 8); [lamp((x, 60, 40), (0.5, 0.15, 1.0), 50000, 6) for x in (-45, 50)]; camera((-1.0, -4, 0.8), (1.5, 60, 43), 80)


def flung(M, r):
    """One of the host, off his feet and hauled by the middle: arms and legs thrown out behind him."""
    dark = mat('flung', lambda N, L, out: L(N('BsdfDiffuse', i_Color=(0.012, 0.008, 0.016, 1)).outputs[0], out.inputs[0])); q = lambda s: np.array([r.normal(0, s), r.normal(0, s), r.normal(0, s)])
    def limb_(a, b_, c, w0, w1): a, b_, c = (np.array(v, float) for v in (a, b_, c)); put(tube(lambda t: a * (1 - t) ** 2 + 2 * b_ * t * (1 - t) + c * t * t, lambda t: w0 + (w1 - w0) * t, n=8, seg=8, name='fl', m=dark), M=M)
    limb_((0, 0, 0.0), (0.12, 0, 0.35), (0, 0, 0.72), 0.17, 0.21); limb_((0, 0, 0.72), (0, 0, 0.8), (0.06, 0, 1.02), 0.13, 0.12)      # (his back, bent, and his head)
    for s in (-1, 1): limb_((0, s * 0.17, 0.66), np.array((0.18, s * 0.5, 0.82)) + q(0.1), np.array((0.34, s * 0.66, 1.16)) + q(0.16), 0.075, 0.045); limb_((0, s * 0.09, 0.05), np.array((0.34, s * 0.2, -0.28)) + q(0.08), np.array((0.42, s * 0.34, -0.80)) + q(0.14), 0.105, 0.06)
    limb_((-0.10, 0, 0.7), np.array((-0.42, 0.1, 0.5)) + q(0.1), np.array((-0.95, 0.2, 0.75)) + q(0.2), 0.22, 0.03)      # (his cloak)


def five():  # chains burst up out of the floor and hook the host; he hauls, and the floor folds in and goes down with them
    legs = [leg(i + 1) for i in range(3)]; r = np.random.default_rng(12); C = np.array([0.0, 25.0]); wall = wall_mesh(); wins = [window_mesh(i, 1.5) for i in range(4)]; RAD, DEEP = 15.0, 15.0
    def sink(x, y): d = math.hypot((x - C[0]) * 1.12, y - C[1]); return -DEEP * max(0, 1 - d / RAD) ** 1.25 * 1.6
    for i in range(-8, 9):
        for j in range(-6, 30):
            x, y = i * 1.95 + 0.95 * (j % 2), j * 1.5 + 2; d = math.hypot((x - C[0]) * 1.12, y - C[1])
            if d < 6.2: continue
            e = 0.3; g = Vector((-(sink(x + e, y) - sink(x - e, y)) / 2 / e, -(sink(x, y + e) - sink(x, y - e)) / 2 / e, 1)).normalized(); loose = max(0, 1 - d / 15.5); q = Vector((0, 0, 1)).rotation_difference(g).to_matrix().to_4x4() @ Matrix.Rotation(loose * r.normal(0, 0.7), 4, 'X') @ Matrix.Rotation(loose * r.normal(0, 0.7), 4, 'Y')
            put(slab(int(r.integers(0, 6))), M=Matrix.Translation((x + loose * r.normal(0, .5), y + loose * r.normal(0, .5), sink(x, y) + loose * r.normal(0, 1.0) - 0.2)) @ q)
    for i in range(16): a = r.random() * TAU; d = 6.0 * r.random() ** 0.5; s = 0.45 + 0.5 * r.random(); put(slab(int(r.integers(0, 6))), (C[0] + math.cos(a) * d, C[1] + math.sin(a) * d, -14 + 9 * r.random()), tuple(r.random(3) * 6), (s, s, s))
    for b in range(0, 4):   # (the walls and the pillars go in after it)
        for s in (-1, 1): y = b * BAY; k = math.exp(-((y - C[1]) / 20) ** 2); put(legs[(b + (s > 0)) % 3], (s * (HALF + 1.6 - 1.0 * k), y, -2.5 * k), (0, -s * 0.34 * k, b)); put(wall, (s * (HALF + 3.0), y + BAY / 2, -1.5 * k), (-0.16 * k, 0, PI / 2 * s)); put(wins[(b + (s > 0) * 2) % 4], (s * (HALF + 3.0), y + BAY / 2, -1.5 * k), (-0.16 * k, 0, PI / 2 * s))
    host([(0, -90, 0, 1.0)] * 5, 99, flame=False); kinds = [bpy.data.meshes[f'man{k}'] for k in range(5)]; man = []
    for i in range(260):   # (the host: a few still running from the lip, most of them dragged)
        a = r.random() * TAU; d = 3.0 + 13.5 * r.random() ** 0.8; x, y = C[0] + math.cos(a) * d / 1.12, C[1] + math.sin(a) * d
        if abs(x) > HALF - 0.5: continue
        z = sink(x, y); down = min(1, max(0, (15.5 - d) / 5)); s = 1.5; put(kinds[i % 5], M=Matrix.Translation((x, y, max(z, -11) + 0.3 + down * r.random() * 3.0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(down * (0.9 + 0.7 * r.random()), 4, 'Y') @ Matrix.Rotation(r.random() * 6, 4, 'Z') @ Matrix.Scale(s, 4)); man.append((x, y, max(z, -11) + 1.6, a, d))
        if i % 5 == 0: put(flame_mesh(), (x + r.normal(0, .6), y + r.normal(0, .6), max(z, -11) + 2.6 + 2.4 * down), tuple(r.random(3)), (1.3, 1.3, 1.5))
    for i, (x, y, z, a, d) in enumerate(m for m in man if m[4] > 7): e = np.array([C[0] + math.cos(a) * 2.2, C[1] + math.sin(a) * 2.2, -15.0]); p0 = np.array([x, y, z]); i % 3 == 0 and chain(lambda t, p0=p0, e=e, i=i: p0 + (e - p0) * t + np.array([0, 0, 1.6 * math.sin(PI * t)]), 0.74)
    for i, (x, y, z) in enumerate(((-13, 8, 24), (13, 12, 27), (-14, 34, 30), (14, 38, 32), (-12.5, 22, 34), (12.6, 25, 21))): e = np.array([C[0] + 0.15 * x, C[1] + 0.1 * (y - 25), -16.0]); p0 = np.array([x, y, z], float); chain(lambda t, p0=p0, e=e: p0 + (e - p0) * t, 2.1)
    for i, (x, y, z) in enumerate(((-5.2, 15, 6.5), (4.6, 14, 5.2), (-2.0, 18, 3.2), (2.4, 20, 7.0), (-6.4, 21, 10), (6.6, 20, 10.5), (0.4, 15.5, 0.6), (-3.8, 24, 9.0), (4.4, 25, 12.0), (-0.6, 23, 12.5), (3.0, 16.0, -1.5), (-4.4, 13.5, 0.4))):   # (the ones already in the air, hooked and hauled)
        flung(Matrix.Translation((x, y, z)) @ Matrix.Rotation(r.random() * 6, 4, 'Z') @ Matrix.Rotation(r.normal(0, 0.9), 4, 'Y') @ Matrix.Scale(2.0, 4), r); e = np.array([C[0] + 0.25 * x, C[1] + 0.2 * (y - 25), -14.0]); p0 = np.array([x, y, z + 0.4]); chain(lambda t, p0=p0, e=e: p0 + (e - p0) * t, 0.9); i % 2 or put(flame_mesh(), (x + 1.4, y, z + 1.8), tuple(r.random(3)), (1.3, 1.3, 1.6))
    pit((C[0], C[1], -13.5), 8.5); lamp((C[0], C[1], -11), (0.60, 0.14, 1.0), 22000, 2.5); lamp((C[0], C[1], -5), (1.0, 0.36, 0.08), 3200, 1.5); lamp((C[0], C[1], 4), (0.45, 0.10, 1.0), 2600, 2.0); sky((0, 150, 60), 420, 0.24, 'sky5'); [put(mesh('dark', np.array([(0, -30, -30), (0, 140, -30), (0, 140, 90), (0, -30, 90)], float), [(0, 1, 2, 3)], mat('dark', lambda N, L, out: L(N('BsdfDiffuse', i_Color=(0.004, 0.002, 0.008, 1)).outputs[0], out.inputs[0]))), (s * (HALF + 6.5), 0, 0)) for s in (-1, 1)]; card('roar-8', (0, 42, -4), 29, 1.30, crop=(0.06, 0.02, 0.94, 0.95)); [lamp((s * 12, 46, 20), (0.45, 0.10, 1.0), 9000, 3) for s in (-1, 1)]
    lamp((-3, 9, 18), (1.0, 0.40, 0.10), 1500, 4.0); sun((-1.0, 0.3, -1.0), k=4); haze(0.0016, (60, 120, 110), (0, 40, 5)); glow((0, 27, -3), 13, 17, (0.42, 0.07, 1.0), 1.1); glow((0, 26.5, -7), 6.5, 9, (1.0, 0.36, 0.08), 1.6); camera((1.0, -1.0, 25), (0.0, 30, 2.5), 88)


def six():  # his claw comes down on the hole, at us: we look up out of it
    s = sky((0, 0, 0), 190, 0.55); s.location = (0, 32, 80); s.rotation_euler = (PI / 2, 0, 0); r = np.random.default_rng(3); cd = card('front-14', (-5, 5, 46), 34, 1.0, crop=(0.08, 0.02, 0.92, 0.90)); cd.rotation_euler = (-PI / 2, 0, 0)
    for i, (a, reach, k) in enumerate(((-2.75, 4.4, 0.86), (-2.05, 5.3, 1.0), (-1.42, 5.6, 1.04), (-0.72, 5.1, 0.98), (0.75, 4.2, 0.95))):   # (five fingers, out from the palm, over, and in upon us)
        o = np.array([math.cos(a), math.sin(a), 0]); up = np.array([0, 0, 1.0]); P = [o * 0.9 + up * 9.6, o * reach * 0.72 + up * 10.2, o * reach * 1.02 + up * 7.6, o * reach * 0.86 + up * 5.0]; Q = [P[0] * 2 - P[1]] + P + [P[3] * 2 - P[2]]
        def path(t, Q=Q): q = min(2, int(t * 3)); u = t * 3 - q; A, B, D, E = Q[q:q + 4]; return 0.5 * (2 * B + (D - A) * u + (2 * A - 5 * B + 4 * D - E) * u * u + (3 * B - A - 3 * D + E) * u ** 3)
        rad = lambda t, k=k: k * (0.98 - 0.36 * t + 0.20 * math.exp(-((t - 0.36) / 0.08) ** 2) + 0.16 * math.exp(-((t - 0.68) / 0.07) ** 2)); put(limb(lambda t, p=path: p(1 - t), lambda t, f=rad: f(1 - t), size=0.46, seed=30 + i, name=f'finger{i}')); put(tube(path, lambda t, f=rad: f(t) * 0.95, n=14, seg=30, name='fcore', m=seam_mat(2.4)))
        tip = path(1.0); d = path(1.0) - path(0.93); d /= np.linalg.norm(d); end = tip + d * 1.0 + np.array([-o[0] * reach * 0.42, -o[1] * reach * 0.42, -2.9]); mid = tip + d * 1.9; put(tube(lambda t, a_=tip - d * 0.3, m_=mid, e_=end: a_ * (1 - t) ** 2 + 2 * m_ * t * (1 - t) + e_ * t * t, lambda t, k=k: 0.60 * k * (1 - t) ** 0.62 + 0.004, n=16, seg=44, name='nail', m=horn_mat(), squash=0.75))
    put(ball(1.9, 0.5), (0, 0.2, 10.3)); put(tube(lambda t: np.array([0, 0.02 * t, 10.4 + 1.2 * t]), lambda t: 1.9, n=20, seg=6, name='pcore', m=seam_mat(3.0))); put(limb(lambda t: np.array([9.0 * t, 16.0 * t, 11.0 + 26 * t]), lambda t: 2.0 + 0.9 * t, size=0.9, seed=4, name='forearm'))
    put(limb(lambda t: np.array([-5.0 - 1.0 * t, 11.0 - 26.0 * t, 48.5 + 6 * t]), lambda t: 4.2 + 6.5 * t ** 0.8, size=1.7, seed=8, name='breast')); put(limb(lambda t: np.array([9.0 - 13 * t, 16.0 - 19 * t, 37.0 + 17 * t]), lambda t: 2.9 + 2.2 * t, size=1.2, seed=9, name='shoulder')); lamp((-16, 2, 36), (0.5, 0.12, 1.0), 16000, 3)
    shards(420, 31, lambda i, r: (r.normal(0, 7), r.normal(0, 9), r.uniform(3, 30)), (0.08, 0.5), 2.2)
    for i in range(30): a = r.random() * TAU; d = 5.5 + 5 * r.random(); put(slab(int(r.integers(0, 6))), (math.cos(a) * d * 0.8, math.sin(a) * d * 1.5, 5 + 9 * r.random()), tuple(r.random(3) * 6), (0.7, 0.7, 0.9))
    lamp((-3.6, -4.5, 2.6), (0.50, 0.12, 1.0), 1500, 1.0); lamp((4.6, 2.5, 3.0), (1.0, 0.42, 0.09), 3600, 1.0); lamp((0, 0, 5.0), (0.55, 0.12, 1.0), 420, 0.6); lamp((-9, 9, 15), (1.0, 0.50, 0.13), 9000, 2.0); lamp((9, -8, 15), (0.6, 0.2, 1.0), 9000, 2.0); camera((0, 1.0, -3.6), (0, 1.6, 10), 82, roll=PI)


SHOTS = {'1': one, '2': two, '3': three, '4': four, '5': five, '6': six}
if __name__ == '__main__':
    t = time.time(); reset(W, W * 16 // 9, SPP); SHOTS[sys.argv[1]](); print('built', round(time.time() - t)); t = time.time(); render(os.path.join(WORK, f'board-{sys.argv[1]}.exr')); print('drawn', round(time.time() - t))
