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
    [lamp((s * 6, y, 33), (0.42, 0.14, 1.0), 2600, 2) for y in (22, 52, 82) for s in (-1, 1)]; sun((-1.0, 0.25, -1.0), k=60); haze(0.0008); camera((-6.4, -7, 0.7), (1.8, 40, 18.5), 80)


def two():  # a torch is lifted to a pillar: scales; and its foot is a claw
    nave(glow=1.7, bays=4); put(leg_core(2.6), (-HALF, 15, 0)); M = (-HALF + 0.5, 14.4, 0); lay(claw(1.25), M, -0.80)
    at = host([(-3.3, 11.6, 2.2, 1.0), (-2.3, 10.8, 2.0, 1.0), (-1.7, 12.0, 1.9, 1.0), (-2.6, 13.2, 1.9, 1.0), (-0.9, 11.2, 1.9, 1.0), (-0.6, 12.9, 2.0, 1.0)] + march(40, 18, 50, x=2.2, wide=1.6), 6, seed=6, flame=False)
    hand = (-4.0, 11.9, 2.75); lamp((hand[0], hand[1], hand[2] + 0.5), w=2100, r=0.15); put(flame_mesh(), hand, s=(1.1, 1.1, 1.3)); [(lamp(p, w=200), put(flame_mesh(), p)) for p in at[1:]]; sun((-1.0, 0.25, -1.0), k=34); haze(0.0007); camera((2.6, 0.6, 0.6), (-8.0, 15, 9.6), 78)


def three():  # the vaults draw in; every torch leans one way; and in the dark at the altar, his eyes
    nave(glow=0.75, bays=4, close=0.9); r = np.random.default_rng(8); at = host(march(120, 9, 47, wide=2.4), 4, flame=False); y = 4 * BAY - 4.5
    for b in range(0, 4):   # (what the ribs were hung with: his spine's own spikes, now down among us)
        for t in np.linspace(0.16, 0.84, 11): p = _drawn(t, 0.9); put(spike(2.6, 0.42, 0.2, 'fang'), (p[0] * 0.98, b * BAY, p[2] - 0.5), (0, PI + (t - 0.5) * 2.4, 0))
    for p in at: put(flame_mesh(20.0), p, (-1.15 + 0.2 * r.random(), 0, 0), (1, 1, 1.8))
    [lamp(p + Vector((0, 0.5, 0.2)), w=150) for p in at[::3]]; w = 23.5; z0 = 8.5; card('front-9', (0, y - 1.5, z0), w, 0.62, crop=(0.10, 0.04, 0.90, 0.95)); h = w * 0.91 / 0.80
    for x in (0.462 * 0 + 0.4495, 0.5905): p = ((((x - 0.10) / 0.80) - 0.5) * w, y - 2.0, z0 + ((0.478 - 0.04) / 0.91) * h); put(tube(lambda t: np.array([0.55 * (t - 0.5) * 2, 0, 0]), lambda t: 0.24 * math.sin(PI * t) + 0.01, n=10, seg=12, name='eye', m=emit_mat('eye', (1.0, 0.62, 0.08), 38)), p, (0, 0.38 if x < 0.5 else -0.38, 0))
    lamp((0, y - 7, 30), (0.45, 0.10, 1.0), 7000, 2.0); lamp((0, y - 9, 20), (1.0, 0.55, 0.10), 1800, 1.0); [lamp((0, b * BAY + 7, 37), (0.40, 0.10, 1.0), 1500, 2.0) for b in range(0, 3)]; sun((-1.0, 0.25, -1.0), k=12); haze(0.0010)
    n = 1100; v = np.c_[r.uniform(-9, 9, n), r.uniform(4, 50, n), r.uniform(0, 32, n)]; q = 0.028; dust = np.concatenate([v + d for d in np.array([(q, 0, 0), (-q, 0, 0), (0, 0, q * 2)])]); put(mesh('dust', dust, [(i, i + n, i + 2 * n) for i in range(n)], emit_mat('dust', (0.8, 0.6, 0.5), 0.7))); camera((0.7, -5.5, 0.9), (0, 40, 17.5), 74)


def four():  # he stands up, and the cathedral stands up with him
    y = 74; sky((2, 190, 34), 660, 1.0); r = np.random.default_rng(5); put(mesh('floor', np.array([(-120, -40, 0), (120, -40, 0), (120, 70, 0), (-120, 70, 0)], float), [(0, 1, 2, 3)], floor_mat())); card('body', (3.5, y, -13), 112, 1.45); card('ring', (3.4, y + 1, 87), 29, 3.2)
    for s in (-1, 1): wing(s, (3 + s * 8, y + 5, 52), 1.9, 1.0, 1.0, seed=2 + s)
    legs = [leg(i + 1) for i in range(3)]
    for i, (x, yy, t) in enumerate(((-21, 26, 0.16), (22, 30, -0.20), (-30, 44, 0.30), (32, 50, -0.34))): put(legs[i % 3], (x, yy, -1), (t * 0.3, t, i))
    def out(i, r): a = r.uniform(0, TAU); d = 12 + 62 * r.random() ** 0.7; return (math.cos(a) * d * 0.8, y - 10 - 62 * r.random(), 46 + math.sin(a) * d)
    shards(760, 21, out, (0.35, 1.7), 2.2); shards(46, 22, lambda i, r: (r.normal(0, 9), 5 + 14 * r.random(), 6 + 24 * r.random()), (0.35, 0.8), 1.8)
    host(march(170, 13, 52, wide=6.5, seed=9), 6); sun((0.05, -1.0, -0.45), (1.0, 0.60, 0.26), 8); [lamp((x, 60, 40), (0.5, 0.15, 1.0), 50000, 6) for x in (-45, 50)]; camera((-1.0, -4, 0.8), (1.5, 60, 43), 80)


def five():  # chains burst up out of the floor and hook the host; he hauls, and the floor folds in and goes down with them
    legs = [leg(i + 1) for i in range(3)]; r = np.random.default_rng(12); C = np.array([0.0, 26.0]); fm = floor_mat(); black = black_mat(); wall = wall_mesh(); wins = [window_mesh(i, 1.8) for i in range(4)]
    def sink(x, y):   # (how far the floor has gone down there: a throat, its lip a dozen metres out)
        d = math.hypot(x - C[0], y - C[1]); return -34 * max(0, 1 - d / 15.5) ** 1.5
    for i in range(-9, 10):
        for j in range(-12, 26):
            x, y = i * 1.9 + 0.95 * (j % 2), j * 1.5 + 4; d = math.hypot(x - C[0], y - C[1]); z = sink(x, y)
            if d < 4.6: continue
            e = 0.3; gx, gy = (sink(x + e, y) - sink(x - e, y)) / 2 / e, (sink(x, y + e) - sink(x, y - e)) / 2 / e; loose = max(0, 1 - d / 17); u = Vector((-gx, -gy, 1)).normalized(); q = u.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(-(q0 := u.to_track_quat('Z', 'Y').to_euler().z), 4, 'Z'); q = q @ Matrix.Rotation(loose * r.normal(0, 0.45), 4, 'X') @ Matrix.Rotation(loose * r.normal(0, 0.45), 4, 'Y')
            put(slab(int(r.integers(0, 6))), M=Matrix.Translation((x + loose * r.normal(0, .5), y + loose * r.normal(0, .5), z + loose * r.normal(0, 1.1) - 0.2)) @ q)
    for i in range(170): a = r.random() * TAU; d = 3 + 11 * r.random(); put(slab(int(r.integers(0, 6))), (C[0] + math.cos(a) * d, C[1] + math.sin(a) * d, -26 + 24 * r.random() ** 0.6), tuple(r.random(3) * 6), (0.5, 0.5, 0.8))
    for b in range(0, 5):   # (the walls and the pillars go in after it)
        for s in (-1, 1):
            y = b * BAY; k = math.exp(-((y - C[1]) / 22) ** 2); put(legs[(b + (s > 0)) % 3], (s * (HALF + 1.0 - 1.5 * k), y, -3 * k), (0, -s * 0.30 * k, b)); put(wall, (s * (HALF + 2.4), y + BAY / 2, -2 * k), (-0.20 * k, 0, PI / 2 * s)); put(wins[(b + (s > 0) * 2) % 4], (s * (HALF + 2.4), y + BAY / 2, -2 * k), (-0.20 * k, 0, PI / 2 * s))
    man = []; bm = host([(0, -90, 0, 1.0)] * 5, 99, flame=False); kinds = [bpy.data.meshes[f'man{k}'] for k in range(5)]
    for i in range(120):   # (the host: some still on the lip and running, most of them dragged)
        a = r.random() * TAU; d = 5.5 + 11.5 * r.random() ** 0.8; x, y = C[0] + math.cos(a) * d, C[1] + math.sin(a) * d
        if abs(x) > HALF - 1: continue
        z = sink(x, y); down = min(1, max(0, (17 - d) / 8)); put(kinds[i % 5], M=Matrix.Translation((x, y, z + 0.2 + down * r.random() * 1.6)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(down * (0.7 + 0.8 * r.random()), 4, 'Y') @ Matrix.Rotation(r.random() * 6, 4, 'Z')); man.append((x, y, z + 1.2, a, d))
    for i, (x, y, z, a, d) in enumerate(man[::3]): e = np.array([C[0] + math.cos(a) * 1.5, C[1] + math.sin(a) * 1.5, -40.0]); p0 = np.array([x, y, z]); chain(lambda t, p0=p0, e=e, i=i: p0 + (e - p0) * t + np.array([0, 0, 2.0 * math.sin(PI * t) * (1 if i % 2 else 0.2)]), 0.62)
    for i in range(9): a = i / 9 * TAU + 0.3; e = np.array([C[0], C[1], -44.0]); p0 = np.array([C[0] + math.cos(a) * 26, C[1] + math.sin(a) * 26, 20 + 16 * r.random()]); chain(lambda t, p0=p0, e=e: p0 + (e - p0) * t, 1.9)
    lamp((C[0], C[1], -16), (0.42, 0.08, 1.0), 42000, 3.0); lamp((C[0], C[1], -7), (0.5, 0.12, 1.0), 9000, 2.0); lamp((C[0], C[1], -30), (1.0, 0.45, 0.08), 30000, 2.0); card('roar-9', (0, 66, 6), 34, 1.25, crop=(0.08, 0.02, 0.92, 0.95)); lamp((0, 58, 30), (0.45, 0.10, 1.0), 12000, 3)
    for i in range(60): a = r.random() * TAU; d = 5 + 9 * r.random(); put(flame_mesh(), (C[0] + math.cos(a) * d, C[1] + math.sin(a) * d, sink(C[0] + math.cos(a) * d, C[1]) + 1 + 4 * r.random()), tuple(r.random(3)), (0.8, 0.8, 0.8)) if i % 3 == 0 else None
    sun((-1.0, 0.3, -1.0), k=26); haze(0.0010, (60, 120, 110), (0, 40, 5)); camera((2.0, -1.5, 15.5), (0.2, 27, 0.5), 78)


def six():  # his claw comes down on the hole, at us
    sky((0, 60, 0), 90, 0.75); M = Matrix.Translation((0, 6.2, 1.2)) @ Matrix.Rotation(-PI / 2, 4, 'Z') @ Matrix.Rotation(-0.10, 4, 'Y')
    lay(claw(1.0, spread=(-1.05, -0.36, 0.34, 1.0), arch_=1.5, hook=0.9), None, M=M); put(limb(lambda t: np.array([0.0, 7.0 + 26 * t, 2.2 + 20 * t]), lambda t: 1.9 + 0.9 * t, size=1.0, seed=4, name='forearm')); shards(260, 31, lambda i, r: (r.normal(0, 6), r.uniform(-1, 20), r.normal(1, 9)), (0.08, 0.45), 2.4)
    lamp((-7, 1, 6), (0.42, 0.10, 1.0), 2600, 1.0); lamp((7, 3, -4), (1.0, 0.45, 0.10), 2400, 1.0); lamp((0, 14, 12), (0.6, 0.25, 1.0), 6000, 2.0); lamp((0, -2.5, -5), (0.42, 0.08, 1.0), 700, 1.0); camera((0, -4.2, -1.6), (0, 6, 1.6), 74)


SHOTS = {'1': one, '2': two, '3': three, '4': four, '5': five, '6': six}
if __name__ == '__main__':
    t = time.time(); reset(W, W * 16 // 9, SPP); SHOTS[sys.argv[1]](); print('built', round(time.time() - t)); t = time.time(); render(os.path.join(WORK, f'board-{sys.argv[1]}.exr')); print('drawn', round(time.time() - t))
