"""INTRO-FILM v2 (docs/notes/intro-film-v2.md): paintings of figures that move. A warlord or a hero is a cut-out painting on a finely
divided card; the parts that would move in a wind (a cloak, a banner, a robe's hem, a cape, hair) are found by a mask, and the card's
points there are moved each frame by smooth waves running down the cloth, so the cloth sways while the rest of the figure stands still.
The figure also breathes (its upper body rising a little and settling).

A mask is made of hues (`hues`: the cloth's colours in the painting, found once with PIL and blurred so the cloth bends as one piece)
and of hand-drawn ellipses (`areas`), and it fades in down the figure from `pin` (a cloak hangs still at the shoulders and swings at the
hem). Everything is a function of `t`, as on the stage.

`Glint` is a star of light that catches an eye or runs along a blade.
"""
import math, os
import bpy
from mathutils import Vector
from PIL import Image, ImageFilter, ImageDraw
from stage import card_mat, link, plane, set_emit
from prep import art, size, CACHE


def _smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def cloth_mask(key, hues=(), areas=(), blur=0.03):
    """The cloth's weight over the painting (an L image the painting's size, 0 still to 1 swaying): the pixels whose hue, saturation
    and value lie in one of `hues` ((h0, h1, s_min, v_min), PIL's 0-255 scale, h0 > h1 wrapping through red), and the ellipses in
    `areas` ((cx, cy, rx, ry), fractions of the painting), blurred."""
    im = Image.open(art(key)).convert('RGBA')
    w, h = im.size
    alpha = im.getchannel('A')
    mask = Image.new('L', (w, h), 0)
    if hues:
        import numpy as np
        hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(np.int16)
        hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
        m = np.zeros((h, w), bool)
        for h0, h1, smin, vmin in hues:
            inside = ((hh >= h0) & (hh <= h1)) if h0 <= h1 else ((hh >= h0) | (hh <= h1))
            m |= inside & (ss >= smin) & (vv >= vmin)
        mask = Image.fromarray((m * 255).astype(np.uint8), 'L')
    if areas:
        d = ImageDraw.Draw(mask)
        for cx, cy, rx, ry in areas:
            d.ellipse([(cx - rx) * w, (cy - ry) * h, (cx + rx) * w, (cy + ry) * h], fill=255)
    mask = Image.composite(mask, Image.new('L', (w, h), 0), alpha)
    return mask.filter(ImageFilter.GaussianBlur(blur * h))


class Figure:
    """A cut-out painting `h` tall standing with its feet at `loc`, its cloth swaying. `amp` is how far the hem swings (metres); `wind`
    the side the wind blows to (+1 to the right); `rate` its gusts a second; `breath` the rise of the chest (a fraction of its height)."""

    def __init__(self, name, key, h, loc, emit=0.35, tint=(1, 1, 1), mask=None, pin=0.3, amp=0.08, wind=1.0, rate=0.35, breath=0.004,
                 res=(48, 72), seed=0.0, tex=None):
        iw, ih = size(key)
        w = h * iw / ih
        nx, ny = res
        self.w, self.h, self.nx, self.ny = w, h, nx, ny
        verts, uvs = [], []
        for j in range(ny + 1):
            v = j / ny
            for i in range(nx + 1):
                u = i / nx
                verts.append(((u - 0.5) * w, 0.0, v * h))
                uvs.append((u, v))
        faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], faces)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = uvs[me.loops[li].vertex_index]
        # (`tex`: another painting of the same figure to show, its own size; a close shot's sharper copy)
        self.mat, _ = card_mat(name, art(tex or key), emit=emit, alpha=True, rough=0.7, tint=tint)
        me.materials.append(self.mat)
        self.ob = link(bpy.data.objects.new(name, me))
        self.ob.location = loc
        self.base = [Vector(c) for c in verts]
        # (each point's weight: the cloth's mask there, fading in from `pin` down the figure (v counted from the feet up here))
        self.weight = []
        mp = mask.load() if mask else None
        mw, mh = mask.size if mask else (1, 1)
        for (u, v) in uvs:
            m = mp[min(mw - 1, int(u * mw)), min(mh - 1, int((1 - v) * mh))] / 255.0 if mp else 0.0
            self.weight.append(m * _smooth(((1 - v) - pin) / max(0.05, 1 - pin)))
        self.amp, self.wind, self.rate, self.breath, self.seed = amp, wind, rate, breath, seed

    def update(self, t, gust=1.0):
        """The cloth at time `t` (`gust` scales the wind for a moment)."""
        me = self.ob.data
        co = []
        sd = self.seed
        b = self.breath * math.sin(t * 2 * math.pi / 3.6 + sd) * self.h
        for p, wt in zip(self.base, self.weight):
            v = p.z / self.h
            # (the figure's chest rising: the upper body lifted, the feet still)
            z = p.z + b * _smooth((v - 0.35) / 0.4)
            if wt > 0.001:
                down = 1 - v
                a = self.amp * gust * wt
                ph = t * self.rate * 2 * math.pi - down * 5.0 + sd
                sway = math.sin(ph) + 0.45 * math.sin(2.3 * ph + 1.7 + p.x) + 0.25 * math.sin(5.1 * t + 3.0 * p.x + sd)
                x = p.x + a * (0.5 * self.wind + 0.6 * sway)
                y = p.y + a * 0.7 * math.cos(ph * 1.3 + p.x * 2)
                z = z + a * 0.15 * math.sin(ph + 0.5)
                co.extend((x, y, z))
            else:
                co.extend((p.x, p.y, z))
        me.vertices.foreach_set('co', co)
        me.update()

    def at(self, u, v):
        """A point on the painting (u across from the left, v down from the top) in the world, a little in front of it."""
        # (from the card's own place, not its world matrix: that is only worked out when the scene is next evaluated)
        return Vector(self.ob.location) + Vector(((u - 0.5) * self.w, -0.04, (1 - v) * self.h))


def _star():
    """A four-pointed star of light with a soft glow, made once (out/intro-film/art/glint.png)."""
    p = os.path.join(CACHE, 'glint.png')
    if os.path.exists(p):
        return p
    os.makedirs(CACHE, exist_ok=True)
    n = 256
    im = Image.new('RGBA', (n, n))
    px = im.load()
    for y in range(n):
        for x in range(n):
            dx, dy = (x - n / 2) / (n / 2), (y - n / 2) / (n / 2)
            r = math.hypot(dx, dy)
            core = math.exp(-(r / 0.08) ** 2)
            glow = 0.35 * math.exp(-(r / 0.3) ** 2)
            rays = math.exp(-abs(dx) / 0.025) * math.exp(-abs(dy) / 0.6) + math.exp(-abs(dy) / 0.025) * math.exp(-abs(dx) / 0.6)
            a = min(1.0, core + glow + 0.8 * rays)
            px[x, y] = (255, 255, 255, int(255 * a))
    im.save(p)
    return p


class Glint:
    """A star of light `size` across, coloured `colour`, turned to the camera; `update(loc, k)` puts it at `loc` at strength k (0 gone)."""

    def __init__(self, name, size=0.4, colour=(1.0, 0.9, 0.7), strength=12.0):
        self.mat, _ = card_mat(name, _star(), emit=strength, alpha=True, tint=colour, spec=0.0)
        self.ob = plane(name, size, size, self.mat)
        self.ob.visible_shadow = False
        self.strength = strength

    def update(self, loc, k, cam):
        self.ob.location = loc
        d = cam.location - Vector(loc)
        self.ob.rotation_euler = d.to_track_quat('-Y', 'Z').to_euler()
        s = max(0.0, k)
        self.ob.scale = (s, s, s) if s > 0.01 else (0, 0, 0)
        set_emit(self.mat, self.strength * min(1.0, s))
