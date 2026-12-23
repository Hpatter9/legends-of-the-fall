"""THE CATHEDRAL IS HIM (docs/notes/vaelkhar-cathedral.md): the windows' glass, painted from code: tall lancets of leaded panes, deep violet and black, with
medallions, borders and tracery in molten gold and ember orange. Each is a picture (its colour the light that comes through) into work/.
    python3 glass.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
VIOLET = np.array([[0.20, 0.03, 0.50], [0.33, 0.05, 0.72], [0.12, 0.02, 0.36], [0.46, 0.08, 0.80], [0.25, 0.02, 0.40], [0.08, 0.03, 0.30], [0.55, 0.14, 0.78]])
GOLD = np.array([[1.0, 0.56, 0.10], [1.0, 0.70, 0.22], [0.95, 0.42, 0.05], [1.0, 0.80, 0.36]])
EMBER = np.array([[0.95, 0.20, 0.03], [0.80, 0.10, 0.04], [1.0, 0.33, 0.05]])


def lancet(seed, w=384, h=1536):
    """One lancet, `w` by `h`: x in -1..1, y in 0 (the sill) up to its height in half-widths."""
    r = np.random.default_rng(seed)
    X, Y = np.meshgrid((np.arange(w) + 0.5) / w * 2 - 1, (h - np.arange(h) - 0.5) / w * 2)
    top = 2 * h / w
    # (what each point belongs to: a number for its pane, and which glass it is cut from; the lead runs where the number changes)
    ax = np.abs(X); pane = np.zeros(X.shape); kind = np.zeros(X.shape, int)      # 0 violet, 1 gold, 2 ember
    # the ground: a lattice of lozenges, drawn out upwards
    u, v = (X * 2.6 + Y * 1.15), (X * 2.6 - Y * 1.15); pane = np.floor(u) * 37 + np.floor(v) * 101
    # scales, for a dragon's church: overlapping rounds up the middle light
    row = np.floor(Y * 2.2); fx = X * 3 + 0.5 * (row % 2); cx = np.floor(fx + 0.5); d = np.hypot((fx - cx) * 1.0, (Y * 2.2 - row) - 0.0); low = d < 0.62
    mid = (ax < 0.62); pane = np.where(mid, 5000 + (row + np.where(low, 0, 1)) * 61 + np.floor(X * 3 + 0.5 * ((row + np.where(low, 0, 1)) % 2) + 0.5) * 7, pane)
    # the medallions: a round every so often, a star of blades in it, a ring of gold about it
    step = top / (4 if seed % 2 else 5)
    for k in range(6):
        cy = step * (k + 0.55); q = np.hypot(X, Y - cy); a = np.arctan2(Y - cy, X); n = 8 if k % 2 else 12; blade = np.floor((a / (2 * np.pi) + 0.5) * n)
        ring = (q < 0.74) & (q >= 0.60); core = q < 0.60; star = q < 0.24 + 0.28 * (0.5 + 0.5 * np.cos(a * n / 2))
        pane = np.where(ring, 9000 + k * 100 + np.floor((a / (2 * np.pi) + 0.5) * n * 1.5), pane); kind = np.where(ring, 1, kind)
        pane = np.where(core, 12000 + k * 100 + blade, pane); kind = np.where(core, 0, kind)
        pane = np.where(star, 15000 + k * 100 + blade, pane); kind = np.where(star, 2 if k % 2 else 1, kind)
        pane = np.where(q < 0.13, 18000 + k, pane); kind = np.where(q < 0.13, 1, kind)
    # the border: a rope of small gold and ember lights
    edge = ax > 0.82; pane = np.where(edge, 21000 + np.floor(Y * 3) * 2 + (X > 0), pane); kind = np.where(edge, np.where(np.floor(Y * 3) % 3 == 0, 2, np.where(np.floor(Y * 3) % 3 == 1, 1, 0)), kind)
    # the colours: each pane its own, uneven as blown glass is
    ids, inv = np.unique(pane, return_inverse=True); inv = inv.reshape(pane.shape); pick = r.integers(0, 1000, len(ids)); lum = r.uniform(0.45, 1.25, len(ids)); lum = np.where(r.random(len(ids)) < 0.10, 0.12, lum)
    V, G, E = VIOLET[pick % len(VIOLET)], GOLD[pick % len(GOLD)], EMBER[pick % len(EMBER)]; c = np.where((kind == 0)[..., None], V[inv], np.where((kind == 1)[..., None], G[inv], E[inv])) * lum[inv][..., None]
    noise = np.asarray(Image.fromarray((r.random((h // 12, w // 12)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float) / 255; fine = np.asarray(Image.fromarray((r.random((h // 3, w // 3)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float) / 255
    c *= (0.62 + 0.60 * noise + 0.22 * (fine - 0.5))[..., None]
    # (the lead: where one pane meets the next, thicker round the medallions; and the iron bars across)
    lead = np.zeros(pane.shape); lead[:, 1:] = pane[:, 1:] != pane[:, :-1]; lead[1:] = np.maximum(lead[1:], pane[1:] != pane[:-1]); lead = np.asarray(Image.fromarray((lead * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255
    bar = np.abs((Y / step * 2) % 1 - 0.5) > 0.485; mull = np.abs(ax - 0.80) < 0.018; c *= (1 - np.clip(lead * 1.25, 0, 1))[..., None]; c[bar | mull] = 0
    # (brighter to the head, where the day is; grimed at the foot)
    c *= (0.55 + 0.75 * np.clip(Y / top, 0, 1) ** 0.8)[..., None]
    return np.clip(c, 0, 1)


def storm(w=1024, h=1536, seed=11):
    """The sky over the broken roof: violet cloud, black at its edges, and a wound of molten gold behind where his head will be."""
    r = np.random.default_rng(seed)
    def fb(sx, sy, o=7, g=0.56):
        a = np.zeros((h, w)); k = 1.0; t = 0
        for i in range(o): q = Image.fromarray(r.random((max(2, int(sy * 2 ** i)) + 1, max(2, int(sx * 2 ** i)) + 1)).astype(np.float32), 'F').resize((w, h), Image.BICUBIC); a += np.asarray(q) * k; t += k; k *= g
        return a / t
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1.5, 1.5, h)); n = fb(3, 4); n2 = fb(5, 7); d = np.hypot(X + 0.35 * (n - 0.5), (Y + 0.34) * 0.95 + 0.35 * (n2 - 0.5)); a = np.arctan2(Y + 0.34, X); ray = np.asarray(Image.fromarray(np.tile(np.interp(np.linspace(0, 1, 720), np.linspace(0, 1, 60), r.random(60)), (2, 1)).astype(np.float32), 'F')); ray = np.interp((a / (2 * np.pi) + 0.5), np.linspace(0, 1, 720), ray[0])
    cloud = np.clip((n * 0.62 + n2 * 0.38 - 0.36) * 2.6, 0, 1); c = cloud[..., None] * np.array([0.22, 0.05, 0.46]) + (cloud ** 3)[..., None] * np.array([0.25, 0.09, 0.42]); heart = np.exp(-(d / 0.20) ** 2); near = np.exp(-(d / 0.42) ** 2) * (0.45 + 0.8 * cloud) * (0.55 + 0.7 * ray); far = np.exp(-(d / 0.85) ** 2) * cloud * (0.4 + 0.8 * ray)
    c = c * (1 - 0.6 * heart)[..., None] + heart[..., None] * np.array([1.0, 0.52, 0.13]) * 1.35 + near[..., None] * np.array([1.0, 0.27, 0.035]) * 1.15 + far[..., None] * np.array([0.75, 0.16, 0.10]) * 0.65; c *= (1.12 - 0.62 * np.clip(np.hypot(X * 0.8, Y * 0.62) - 0.25, 0, 1))[..., None]; return np.clip(c / 1.0, 0, 1)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for s in range(4):
        Image.fromarray((lancet(s + 3) ** (1 / 2.2) * 255).astype('uint8')).save(os.path.join(OUT, f'lancet-{s}.png'))
    Image.fromarray((storm() ** (1 / 2.2) * 255).astype('uint8')).save(os.path.join(OUT, 'sky.png'))
