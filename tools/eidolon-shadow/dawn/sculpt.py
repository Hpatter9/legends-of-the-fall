"""EIDOLON-CALLS 4: Aurelan sculpted in depth (docs/notes/eidolon-calls-4.md): a lion's body as solids run together, cut into a mesh, with its bones' hold on every point,
the lie of its fur, and the roots of its mane and coat. One unit is his height at the shoulder; x is forward, y up, z to his right.
    python3 tools/eidolon-shadow/dawn/sculpt.py        (writes work/lion.bin and work/lion.json; needs numpy and scikit-image)"""
import json, os
import numpy as np
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'work'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
V = lambda *a: np.array(a, dtype=np.float64)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k): return -smin(-a, -b, k)


def cone(p, a, b, r1, r2):
    """A round cone from a to b."""
    ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1); return np.linalg.norm(p - a - h[..., None] * ba, axis=-1) - (r1 + (r2 - r1) * h)


def ell(p, c, r, rot=0.0, yaw=0.0):
    """An ellipsoid, pitched by `rot` (in the x-y plane, nose up above 0) and turned by `yaw`."""
    q = p - c; cy, sy = np.cos(yaw), np.sin(yaw); x, z = q[..., 0] * cy + q[..., 2] * sy, q[..., 2] * cy - q[..., 0] * sy; cr, sr = np.cos(rot), np.sin(rot); x, y = x * cr + q[..., 1] * sr, q[..., 1] * cr - x * sr
    s = np.stack([x / r[0], y / r[1], z / r[2]], -1); k0 = np.linalg.norm(s, axis=-1); k1 = np.linalg.norm(np.stack([x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2], -1), axis=-1); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -min(r))


def side(p): return np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)


# ---- his joints, standing -------------------------------------------------------------------------------------------------------------------------------------------
J = dict(pelvis=V(-0.60, 0.88, 0), spine=V(-0.22, 0.90, 0), chest=V(0.14, 0.88, 0), neck=V(0.42, 0.94, 0), head=V(0.72, 1.13, 0), jaw=V(0.735, 1.068, 0),
         f0=V(0.44, 0.74, 0.150), f1=V(0.26, 0.50, 0.165), f2=V(0.345, 0.215, 0.150), f3=V(0.370, 0.065, 0.150), f4=V(0.50, 0.03, 0.150),
         h0=V(-0.62, 0.80, 0.115), h1=V(-0.43, 0.505, 0.155), h2=V(-0.745, 0.285, 0.140), h3=V(-0.690, 0.065, 0.140), h4=V(-0.56, 0.03, 0.140), tail=V(-0.80, 0.92, 0))


def body(p0):
    p = side(p0)
    d = ell(p, V(0.14, 0.775, 0), V(0.50, 0.298, 0.205), 0.03)                                # ribs
    d = smin(d, ell(p, V(0.43, 0.745, 0), V(0.205, 0.272, 0.185), 0.30), 0.08)                  # breast
    d = smin(d, cone(p, V(-0.10, 0.80, 0), V(-0.54, 0.84, 0), 0.215, 0.180), 0.10)            # loins
    d = smin(d, ell(p, V(-0.61, 0.835, 0), V(0.225, 0.200, 0.158), -0.30), 0.08)              # rump
    d = smin(d, cone(p, V(-0.58, 0.985, 0), V(0.28, 1.020, 0), 0.050, 0.060), 0.10)           # back, and the withers
    d = smin(d, cone(p, V(0.34, 0.90, 0), V(0.70, 1.11, 0), 0.215, 0.150), 0.10)              # neck
    d = smin(d, ell(p, V(0.330, 0.850, 0.146), V(0.125, 0.250, 0.078), -0.34), 0.026)         # shoulder blade
    d = smin(d, ell(p, V(0.462, 0.715, 0.158), V(0.105, 0.135, 0.088), 0.2), 0.026)           # point of the shoulder
    d = smin(d, cone(p, V(0.440, 0.70, 0.160), V(0.265, 0.510, 0.168), 0.122, 0.092), 0.030)  # upper arm
    d = smin(d, ell(p, V(0.235, 0.610, 0.178), V(0.115, 0.150, 0.066), -0.55), 0.022)         # the back of it
    d = smin(d, cone(p, V(0.262, 0.505, 0.165), V(0.335, 0.300, 0.153), 0.100, 0.068), 0.030)
    d = smin(d, cone(p, V(0.335, 0.300, 0.153), V(0.350, 0.205, 0.150), 0.068, 0.061), 0.045)
    d = smin(d, cone(p, V(0.350, 0.205, 0.150), V(0.380, 0.075, 0.150), 0.060, 0.064), 0.045)
    d = smin(d, ell(p, V(-0.560, 0.690, 0.130), V(0.195, 0.255, 0.104), 0.50), 0.034)         # thigh
    d = smin(d, cone(p, V(-0.580, 0.700, 0.125), V(-0.440, 0.505, 0.152), 0.135, 0.088), 0.05)
    d = smin(d, cone(p, V(-0.440, 0.500, 0.153), V(-0.700, 0.310, 0.142), 0.088, 0.050), 0.040)
    d = smin(d, ell(p, V(-0.560, 0.440, 0.150), V(0.130, 0.078, 0.056), 0.55), 0.020)         # calf
    d = smin(d, cone(p, V(-0.745, 0.300, 0.140), V(-0.700, 0.080, 0.140), 0.046, 0.050), 0.025)
    for c, n in ((V(0.425, 0.056, 0.150), 1.26), (V(-0.635, 0.050, 0.140), 1.06)):
        w = ell(p, c, V(0.098, 0.050, 0.066) * n)
        for i, z in enumerate((-0.050, -0.018, 0.018, 0.050)):
            f = 0.060 - (0.018 if i in (0, 3) else 0.0); w = smin(w, ell(p, c + V(f, -0.010, z) * n, V(0.044, 0.036, 0.021) * n), 0.010)
        d = smin(d, w, 0.030)
    return smax(d, 0.002 - p[..., 1], 0.012)


H = J['head']


def lipline(x, z):
    """The line his lips meet on: high under the nose, down to each side of it, and up a little to the corner far back."""
    f = np.clip((x - 0.105) / 0.17, 0, 1); return -0.052 - 0.026 * np.sin(np.clip(z / 0.050, 0, 1) * np.pi / 2) * f ** 1.5 + 0.006 * (1 - f)


def skull(p0):
    q0 = p0 - H; q = side(q0); x, y, z = q[..., 0], q[..., 1], q[..., 2]; sl = lambda k, z0: np.stack([x, y - k * (z - z0), z], -1)        # (a slant: the outer end of the brow and of the eye higher than the inner)
    d = ell(q, V(-0.005, 0.035, 0), V(0.140, 0.108, 0.116), 0.0)
    d = smin(d, cone(q, V(-0.14, -0.06, 0), V(-0.02, -0.01, 0), 0.145, 0.125), 0.05)                   # nape
    d = smin(d, ell(q, V(0.080, 0.082, 0), V(0.095, 0.050, 0.088), -0.20), 0.035)                      # forehead, flat, running straight into the bridge
    d = smin(d, ell(q, V(0.070, -0.012, 0.086), V(0.092, 0.062, 0.040), -0.05, 0.28), 0.045)           # cheekbone
    d = smin(d, ell(q, V(0.045, -0.068, 0.080), V(0.088, 0.078, 0.052), 0.15), 0.050)                  # the heavy cheek
    bx = np.clip((x - 0.09) / 0.20, 0, 1); hw = 0.048 - 0.004 * bx; top = 0.122 - 0.056 * bx           # the bridge: broad, flat, straight from the brow to the nose
    rr = 0.020; a = np.stack([np.maximum(z - hw + rr, 0), np.maximum(np.abs(y - (top - 0.070)) - 0.070 + rr, 0), np.maximum(np.abs(x - 0.190) - 0.102 + rr, 0)], -1); d = smin(d, np.linalg.norm(a, axis=-1) - rr, 0.024)
    a = np.stack([np.maximum(z - 0.066 + 0.036, 0), np.maximum(np.abs(y + 0.018) - 0.060 + 0.036, 0), np.maximum(np.abs(x - 0.205) - 0.085 + 0.036, 0)], -1); d = smin(d, np.linalg.norm(a, axis=-1) - 0.036, 0.026)      # the muzzle, short and square
    d = smin(d, ell(q, V(0.128, -0.004, 0.064), V(0.066, 0.048, 0.032), -0.10, 0.45), 0.040)            # (no hollow between cheek and muzzle)
    d = smin(d, ell(q, V(0.250, -0.030, 0.037), V(0.050, 0.052, 0.044), -0.05, 0.20), 0.012)           # the lip's two pads
    d = smin(d, ell(sl(0.30, 0.056), V(0.112, 0.107, 0.056), V(0.062, 0.0170, 0.044), -0.34, 0.50), 0.040)      # the heavy brow
    d = smin(d, ell(q, V(0.135, 0.030, 0.078), V(0.048, 0.015, 0.020), -0.30, 0.55), 0.022)            # under the eye
    d = smax(d, -ell(sl(0.36, 0.074), V(0.150, 0.0690, 0.080), V(0.047, 0.0125, 0.034), -0.42, 0.72), 0.005)   # the eye's own slit, its inner corner low
    nz = ell(q, V(0.286, 0.050, 0), V(0.020, 0.019, 0.044), -0.35); nz = smin(nz, ell(q, V(0.291, 0.040, 0.027), V(0.015, 0.016, 0.018)), 0.010); nz = smin(nz, ell(q, V(0.294, 0.020, 0), V(0.012, 0.026, 0.013)), 0.010); d = smin(d, nz, 0.005)      # the nose: a wide flat T
    d = smax(d, -ell(q, V(0.305, 0.036, 0.024), V(0.012, 0.0055, 0.0120), 0, 0.4), 0.004); d = smax(d, 0.0014 - z - 0.7 * np.clip(np.abs(y + 0.028) - 0.030, 0, 1) - 0.7 * np.clip(0.262 - x, 0, 1), 0.005)      # nostrils; the lip split under them
    e = ell(q, V(-0.050, 0.118, 0.104), V(0.024, 0.044, 0.044), 0.25, 0.55); e = smax(e, -ell(q, V(-0.026, 0.123, 0.113), V(0.026, 0.032, 0.032), 0.25, 0.55), 0.010); d = smin(d, e, 0.026)
    d = smax(d, -smax(y - lipline(x, z), 0.105 + 0.075 * np.clip((z - 0.052) / 0.026, 0, 1) - x, 0.012), 0.006)        # (the mouth is cut between the cheeks: their skin stays whole over the jaw's root)
    return smax(d, -ell(q, V(0.180, -0.050, 0), V(0.095, 0.030, 0.040)), 0.008)


JW = J['jaw']


def jaw(p0):
    q0 = p0 - H; q = side(q0); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = cone(q, V(0.020, -0.098, 0.068), V(0.180, -0.106, 0.036), 0.046, 0.036)
    a = np.stack([np.maximum(z - 0.050 + 0.030, 0), np.maximum(np.abs(y + 0.104) - 0.046 + 0.030, 0), np.maximum(np.abs(x - 0.205) - 0.068 + 0.030, 0)], -1); d = smin(d, np.linalg.norm(a, axis=-1) - 0.030, 0.022)      # the strong square chin
    d = smin(d, ell(q, V(0.10, -0.118, 0), V(0.150, 0.034, 0.060)), 0.030)
    d = smin(d, ell(q, V(0.105, -0.098, 0.074), V(0.062, 0.050, 0.034), 0, 0.25), 0.020); d = smax(d, y - lipline(x, z) - 0.007, 0.005)
    return smax(d, -ell(q, V(0.165, -0.074, 0), V(0.090, 0.026, 0.033)), 0.006)


def tongue(p0): return ell(p0 - H, V(0.150, -0.086, 0), V(0.092, 0.013, 0.029), -0.02)


def gum(p0, up):
    """The gums the teeth stand in: an arch above and one below."""
    q = side(p0 - H); y0, x0, z0 = (-0.056, 0.262, 0.036) if up else (-0.078, 0.246, 0.031); d = smin(cone(q, V(x0, y0, z0), V(0.125, y0 + 0.006, 0.050), 0.0135, 0.0110), cone(q, V(x0 + 0.004, y0, 0), V(x0, y0, z0), 0.0110, 0.0135), 0.008); return d


def mesh(f, lo, hi, h):
    lo, hi = np.array(lo), np.array(hi); n = np.ceil((hi - lo) / h).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij'), -1); d = f(g); v, t, _, _ = marching_cubes(d, 0.0, spacing=(h, h, h)); v = v + lo; e = h * 0.5
    nr = np.stack([f(v + V(*(e * np.eye(3)[i]))) - f(v - V(*(e * np.eye(3)[i]))) for i in range(3)], -1); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-12
    a = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); flip = (a * nr[t[:, 0]]).sum(1) < 0; t = t.copy(); t[flip] = t[flip][:, ::-1]; return v, nr, t


def spike(a, b, r, bend, n=9, m=9):
    """A tooth or a claw: from a to b, bent."""
    a, b = np.array(a, float), np.array(b, float); ax = (b - a) / np.linalg.norm(b - a); u = np.cross(ax, V(0.13, 0.2, 1)); u /= np.linalg.norm(u); w = np.cross(ax, u); P, N, T = [], [], []
    for i in range(n + 1):
        s = i / n; c = a + (b - a) * s + np.array(bend) * np.sin(s * np.pi) ; rr = r * (1 - s) ** 0.72 + 0.0002
        for j in range(m): q = 2 * np.pi * j / m; o = u * np.cos(q) + w * np.sin(q); P.append(c + o * rr); N.append(o * 0.95 + ax * 0.3)
    for i in range(n):
        for j in range(m): k, l = i * m + j, i * m + (j + 1) % m; T += [[k, l, k + m], [l, l + m, k + m]]
    P, N, T = np.array(P), np.array(N), np.array(T); a = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = (a * N[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; return P, N / np.linalg.norm(N, axis=1, keepdims=True), T


def ball(c, r, sc=(1, 1, 1), n=18):
    P, T = [], []
    for i in range(n + 1):
        for j in range(n * 2): a, b = np.pi * i / n, np.pi * j / n; P.append([np.cos(a), np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)])
    for i in range(n):
        for j in range(n * 2): k, l = i * n * 2 + j, i * n * 2 + (j + 1) % (n * 2); T += [[k, k + n * 2, l], [l, k + n * 2, l + n * 2]]
    P = np.array(P); T = np.array(T); X = np.array(c) + P * r * np.array(sc); a = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); f = (a * P[T[:, 0]]).sum(1) < 0; T[f] = T[f][:, ::-1]; return X, P, T


# ---- his bones' hold ------------------------------------------------------------------------------------------------------------------------------------------------
BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'jaw'] + [f'{l}{s}{i}' for l in 'fh' for s in 'lr' for i in range(4)]        # (l: z below 0)
PARENT = [-1, 0, 1, 2, 3, 4] + [2, 6, 7, 8, 2, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20]
def mz(v, s): return v * V(1, 1, s)
SEG = [(V(-0.80, 0.88, 0), V(-0.42, 0.89, 0), 0.17), (V(-0.40, 0.88, 0), V(-0.05, 0.86, 0), 0.20), (V(-0.02, 0.84, 0), V(0.40, 0.86, 0), 0.23), (V(0.46, 0.96, 0), V(0.64, 1.07, 0), 0.18), (V(0.75, 1.13, 0), V(1.0, 1.10, 0), 0.12), None]
for l in 'fh':
    for s in (-1, 1):
        R = (0.105, 0.065, 0.048, 0.05) if l == 'f' else (0.125, 0.065, 0.042, 0.05)
        for i in range(4): SEG.append((mz(J[f'{l}{i}'], s), mz(J[f'{l}{i + 1}'], s), R[i]))


def hold(v):
    D = np.full((len(v), len(BONES)), 9.0)
    for i, s in enumerate(SEG):
        if s: D[:, i] = cone(v, s[0], s[1], s[2], s[2])
    m = D.min(1, keepdims=True); W = np.exp(-np.clip(D - m, 0, 1) * 34); 
    for i in range(6, 22):       # (a limb's hold ends at the middle of him, and well up his side)
        sg = -1 if BONES[i][1] == 'l' else 1; W[:, i] *= np.clip(0.5 + v[:, 2] * sg / 0.09, 0, 1)
        if BONES[i][2] == '0': top = 0.90 if BONES[i][0] == 'f' else 0.86; W[:, i] *= np.clip((top - v[:, 1]) / 0.22, 0, 1)
    k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); return k, w / w.sum(1, keepdims=True)


# ---- the lie of his coat --------------------------------------------------------------------------------------------------------------------------------------------
def lie(v, n):
    x, y = v[:, 0], v[:, 1]; f = np.tile(V(-1, -0.30, 0), (len(v), 1)); leg = np.clip((0.66 - y) / 0.16, 0, 1)[:, None]; f = f * (1 - leg) + V(-0.12, -1, 0) * leg; hd = np.clip((x - 0.66) / 0.12, 0, 1)[:, None] * (y > 0.75)[:, None]; q = v - H - V(0.29, 0.045, 0)
    q = q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-6); f = f * (1 - hd) + (q + V(-0.4, 0, 0)) * hd; paw = np.clip((0.09 - y) / 0.05, 0, 1)[:, None]; f = f * (1 - paw) + V(0.8, -0.5, 0) * paw; f -= n * (f * n).sum(1, keepdims=True); return f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-6)


def sat(x): return np.clip(x, 0, 1)
def mane(v):
    """How much of the mane roots at a point, and how long it is there."""
    q = v - H; x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); ang = np.arctan2(y - 0.0, z + 1e-6)
    line = 0.086 + 0.014 * sat(ang / 1.57) - 0.036 * sat(-ang / 1.2 - 0.35)            # (the hairline round his face: forward on the brow, back at the cheek)
    front = sat((line - x) / 0.03); X, Y = v[:, 0], v[:, 1]; back = sat((X - (0.17 + 0.20 * sat((0.98 - Y) / 0.3))) / 0.12); under = sat((Y - 0.54 - 0.16 * sat(np.abs(v[:, 2]) / 0.16 - 0.55)) / 0.10); m = front * back * under; ear = np.linalg.norm(np.stack([x + 0.030, y - 0.138, z - 0.122], 1), axis=1); m *= sat((ear - 0.044) / 0.02)
    ln = 0.22 + 0.17 * sat((0.10 - y) / 0.25) + 0.20 * sat((-0.02 - x) / 0.16) * sat((y + 0.25) / 0.2) - 0.05 * sat((0.40 - X) / 0.2) - 0.08 * sat((0.74 - Y) / 0.15) + 0.06 * sat((0.98 - Y) / 0.1) * sat((X - 0.40) / 0.1); ln *= 0.42 + 0.58 * sat((line - x) / 0.13); return m, ln


parts = []; add = lambda m, mat, bone=None: parts.append((*m, np.full(len(m[0]), mat, float), bone))
B = mesh(body, (-0.90, -0.02, -0.30), (0.86, 1.32, 0.30), 0.0105); add(B, 0)
S = mesh(skull, (0.42, 0.86, -0.20), (1.12, 1.36, 0.20), 0.0044); add(S, 0, 4)
K = mesh(jaw, (0.62, 0.90, -0.16), (1.10, 1.12, 0.16), 0.0044); add(K, 0, 5); add(mesh(tongue, (0.74, 0.99, -0.05), (1.04, 1.09, 0.05), 0.004), 4, 5); add(mesh(lambda p: gum(p, True), (0.80, 1.03, -0.08), (1.02, 1.11, 0.08), 0.004), 4, 4); add(mesh(lambda p: gum(p, False), (0.80, 1.01, -0.08), (1.00, 1.09, 0.08), 0.004), 4, 5)
for s in (-1, 1):
    add(ball(H + V(0.131, 0.0695, 0.0600 * s), 0.0290, (1, 1, 1)), 3, 4)
    add(spike(H + V(0.264, -0.050, 0.036 * s), H + V(0.268, -0.146, 0.041 * s), 0.0165, (0.008, 0, 0.003 * s)), 2, 4); add(spike(H + V(0.247, -0.084, 0.030 * s), H + V(0.254, -0.014, 0.036 * s), 0.0145, (0.005, 0, 0.002 * s)), 2, 5)
    for i in range(3): z = 0.0050 + 0.0088 * i; add(spike(H + V(0.268, -0.058, z * s), H + V(0.270, -0.080, z * s), 0.0056, (0, 0, 0)), 2, 4); add(spike(H + V(0.250, -0.080, z * s * 0.8), H + V(0.253, -0.062, z * s * 0.8), 0.0048, (0, 0, 0)), 2, 5)
    for xx, l, rr_ in ((0.196, 0.034, 0.0135), (0.160, 0.046, 0.0165)): add(spike(H + V(xx, -0.054, 0.046 * s), H + V(xx - 0.004, -0.054 - l, 0.047 * s), rr_, (0, 0, 0)), 2, 4); add(spike(H + V(xx - 0.018, -0.080, 0.043 * s), H + V(xx - 0.018, -0.080 + l * 0.8, 0.045 * s), rr_ * 0.9, (0, 0, 0)), 2, 5)
    for c, n, b in ((V(0.425, 0.054, 0.150), 1.18, 9 if s < 0 else 13), (V(-0.635, 0.050, 0.140), 1.06, 17 if s < 0 else 21)):
        for i, z in enumerate((-0.050, -0.018, 0.018, 0.050)): f = 0.095 - (0.018 if i in (0, 3) else 0.0); o = (c + V(f, -0.004, z) * n) * V(1, 1, s); add(spike(o, o + V(0.040, -0.030, 0), 0.0095, (0.008, 0.006, 0)), 2, b)
P, N, T, M, BI, BW, n0 = [], [], [], [], [], [], 0
for v, n, t, mat, bone in parts:
    if bone is None: bi, bw = hold(v)
    else:
        bi = np.zeros((len(v), 4), int); bw = np.zeros((len(v), 4)); bi[:, 0] = bone; bw[:, 0] = 1
        if bone == 4 and len(v) > 5000: q = sat((v[:, 0] - 0.60) / 0.12); bi[:, 1] = 3; bw[:, 0] = q; bw[:, 1] = 1 - q
    P.append(v); N.append(n); T.append(t + n0); M.append(mat); BI.append(bi); BW.append(bw); n0 += len(v)
P, N, T, M, BI, BW = map(np.concatenate, (P, N, T, M, BI, BW)); F = lie(P, N)
q = P - H; nose = (M == 0) * np.maximum(sat(3 - 3 * np.linalg.norm((q - V(0.292, 0.047, 0)) / V(0.026, 0.026, 0.051), axis=1)), sat(3 - 3 * np.linalg.norm((q - V(0.298, 0.020, 0)) / V(0.022, 0.034, 0.018), axis=1))) * (np.arange(len(P)) >= len(B[0])); lip = (M == 0) * (np.arange(len(P)) >= len(B[0])) * sat(1 - np.abs(q[:, 1] - lipline(q[:, 0], np.abs(q[:, 2]))) / 0.009) * sat((q[:, 0] - 0.10) / 0.03); M = np.where(M == 0, np.maximum(nose, 0.8 * lip) * 0.999, M)
sk0 = len(B[0]); sk1 = sk0 + len(S[0]); jw1 = sk1 + len(K[0]); ix = np.arange(len(P)); ll = lipline(q[:, 0], np.abs(q[:, 2])); inside = (((ix >= sk0) & (ix < sk1) & (N[:, 1] < -0.35) & (q[:, 1] < ll + 0.030) & (np.abs(q[:, 2]) < 0.050)) | ((ix >= sk1) & (ix < jw1) & (N[:, 1] > 0.25) & (q[:, 1] > ll - 0.032) & (np.abs(q[:, 2]) < 0.046))) & (q[:, 0] > 0.108) & (q[:, 0] < 0.266); M = np.where((inside & (M < 1)) | (M == 4), -1.0, M)
mm, ml = mane(P)
# ---- the roots: his mane's locks, and his coat's hairs ----------------------------------------------------------------------------------------------------------------
fur = T[(np.abs(M[T]) < 0.5).all(1)]; area = np.linalg.norm(np.cross(P[fur[:, 1]] - P[fur[:, 0]], P[fur[:, 2]] - P[fur[:, 0]]), axis=1) / 2
def roots(n, w):
    c = np.cumsum(area * w); i = np.searchsorted(c, rng.random(n) * c[-1]); a, b = rng.random(n), rng.random(n); s = a + b > 1; a[s], b[s] = 1 - a[s], 1 - b[s]; t = fur[i]; mix = lambda A: A[t[:, 0]] * (1 - a - b)[:, None] + A[t[:, 1]] * a[:, None] + A[t[:, 2]] * b[:, None]; g = t[np.arange(n), rng.integers(0, 3, n)]; nr = mix(N); fl = mix(F); return mix(P), nr / np.linalg.norm(nr, axis=1, keepdims=True), fl, BI[g], BW[g]
tri = lambda A: A[fur].mean(1)
G = 1500; gp, gn, gf, gbi, gbw = roots(G * 4, tri(mm) ** 1.5); keep, cell = [], []       # (thinned until none stands on another)
for i in range(len(gp)):
    if len(keep) >= G: break
    if not keep or np.min(np.linalg.norm(gp[keep] - gp[i], axis=1)) > 0.0165: keep.append(i)
gp, gn, gf, gbi, gbw = gp[keep], gn[keep], gf[keep], gbi[keep], gbw[keep]; gl = mane(gp)[1]
hq = P - H; face = (P[:, 0] > 0.62) & (P[:, 1] > 0.85); C = 150000; cp, cn, cf, cbi, cbw = roots(C, (1 - 0.85 * tri(mm)) * np.where(face[fur].all(1), 9.0, 1.0) * (np.abs(tri(M)) < 0.3))
hid = cp - H; cl = np.where((cp[:, 0] > 0.62) & (cp[:, 1] > 0.85), 0.0085 + 0.022 * sat((0.07 - hid[:, 0]) / 0.14) + 0.034 * sat((-0.108 - hid[:, 1]) / 0.03) * sat((hid[:, 0] - 0.13) / 0.06), 0.021 + 0.018 * sat((0.62 - np.abs(cp[:, 1] - 0.55) * 8 - 0.0) / 1) * (cp[:, 0] < 0.3)) * (0.65 + 0.7 * rng.random(C)); cl *= np.where(cp[:, 1] < 0.12, 0.7, 1)
meta, blob, off = {}, [], 0
def put(name, a, ty):
    global off
    a = np.ascontiguousarray(a, dtype=ty); b = a.tobytes(); b += b'\0' * (-len(b) % 4); meta[name] = dict(off=off, n=int(a.size), t=np.dtype(ty).name); blob.append(b); off += len(b)
for name, a, ty in (('pos', P, 'f4'), ('nor', N, 'f4'), ('lie', F, 'f4'), ('mat', np.stack([M, mm], 1), 'f4'), ('bi', BI, 'u1'), ('bw', BW, 'f4'), ('idx', T, 'u4'), ('gp', gp, 'f4'), ('gn', gn, 'f4'), ('gf', gf, 'f4'), ('gl', gl, 'f4'), ('gbi', gbi, 'u1'), ('gbw', gbw, 'f4'), ('cp', cp, 'f4'), ('cn', cn, 'f4'), ('cf', cf, 'f4'), ('cl', cl, 'f4'), ('cbi', cbi, 'u1'), ('cbw', cbw, 'f4')): put(name, a, ty)
json.dump(dict(arrays=meta, bones=BONES, parent=PARENT, joints={k: v.tolist() for k, v in J.items()}), open(os.path.join(OUT, 'lion.json'), 'w')); open(os.path.join(OUT, 'lion.bin'), 'wb').write(b''.join(blob)); print(len(P), 'points', len(T), 'triangles', len(gp), 'locks', C, 'hairs', off // 1024, 'KB')

# ---- his head and his paw as solid things for the cloud to gather on (a distance at every point) ----------------------------------------------------------------------
def solid(f, lo, hi, n):
    g = np.stack(np.meshgrid(*[np.linspace(lo[i], hi[i], n) for i in (2, 1, 0)], indexing='ij')[::-1], -1)
    return np.ascontiguousarray(f(g), dtype='f4')
def jawed(p, a=0.42):
    q = p - JW; c, sn = np.cos(a), np.sin(a); r = np.stack([q[..., 0] * c - q[..., 1] * sn, q[..., 0] * sn + q[..., 1] * c, q[..., 2]], -1) + JW; return jaw(r)
def eyed(p): return smin(np.minimum(skull(p), jawed(p)), cone(p, V(0.30, 0.86, 0), V(0.66, 1.08, 0), 0.26, 0.15), 0.05)
def paw(p0):
    p = p0 * 1.0; d = cone(p, V(-0.05, 1.10, 0), V(0.0, 0.62, 0), 0.115, 0.082); d = smin(d, cone(p, V(0.0, 0.62, 0), V(0.03, 0.17, 0), 0.080, 0.070), 0.05); c = V(0.075, 0.075, 0); w = ell(p, c, V(0.135, 0.078, 0.098))
    for i, z in enumerate((-0.074, -0.026, 0.026, 0.074)): w = smin(w, ell(p, c + V(0.095 - (0.026 if i in (0, 3) else 0), -0.018, z), V(0.062, 0.054, 0.031)), 0.012)
    return smin(d, w, 0.045)
VB = ((0.22, 0.66, -0.42), (1.16, 1.60, 0.42)); PB = ((-0.35, -0.10, -0.35), (0.35, 0.90, 0.35)); solid(eyed, *VB, 112).tofile(os.path.join(OUT, 'head.vol')); solid(paw, *PB, 96).tofile(os.path.join(OUT, 'paw.vol'))
