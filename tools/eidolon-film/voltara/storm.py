"""EIDOLON-FILM, Voltara (docs/notes/eidolon-film-voltara.md): the storm's own kit, on top of the shared stage (`../stage.py`, imported,
never changed). Lightning as real geometry (a jagged path split again and again, with branches, drawn as a glowing curve that can be grown
down from the sky and flickered to a new shape), the strike's light and the sky's flash on one envelope (`flash`), a restless handheld
camera (`handheld`), storm clouds lit from inside, and the story's objects modelled and textured: the copper coil, the stopped clock-face
and the storm-glass. Like the stage, everything is a function of the shot's time: any frame renders alone.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector
from stage import (clamp, ease, glow_mat, hash1, lerp, light, link, mesh_op, metal_mat, new_mat, volume_box, volume_mat, wobble)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))

# The storm's colours: a violet-blue night, white-hot bolts with a violet edge, copper for the Goddess's own things.
BOLT = (0.78, 0.74, 1.0)
VIOLET = (0.42, 0.3, 1.0)
ELECTRIC = (0.35, 0.55, 1.0)
COPPER = (0.95, 0.48, 0.26)


# ---- the strike's envelope ------------------------------------------------------------------------------------------------------------

def strike(d):
    """One lightning strike's light, `d` seconds after it: a blinding first stroke, then the return strokes that make lightning flicker
    (two more pulses inside a quarter of a second), then dark."""
    if d < 0:
        return 0.0
    v = math.exp(-d / 0.05)
    if d > 0.08:
        v += 0.7 * math.exp(-(d - 0.08) / 0.035)
    if d > 0.19:
        v += 0.45 * math.exp(-(d - 0.19) / 0.07)
    return min(1.0, v)


def flash(t, times):
    """The light of every strike in `times` (each a time, or (time, strength)), at `t`: the brightest wins."""
    best = 0.0
    for s in times:
        at, k = (s, 1.0) if isinstance(s, (int, float)) else s
        best = max(best, strike(t - at) * k)
    return best


# ---- the handheld camera --------------------------------------------------------------------------------------------------------------

def handheld(t, amount=1.0, seed=0.0, jolt=0.0):
    """A restless operator's hands: a slow drift, a nervous tremor on top, and a jolt (a thunderclap's flinch) added by `jolt` 0 to 1.
    Returns (dx, dy, dz) for the camera, (lx, ly, lz) for where it looks, and a roll in radians."""
    a = amount
    pos = (wobble(t, seed + 1.0, 0.55) * 0.05 * a + wobble(t, seed + 4.0, 2.6) * 0.012 * a,
           wobble(t, seed + 2.0, 0.4) * 0.04 * a,
           wobble(t, seed + 3.0, 0.6) * 0.035 * a + wobble(t, seed + 5.0, 3.1) * 0.01 * a)
    j = jolt * (0.5 + 0.5 * math.sin(t * 61.0 + seed))
    look = (wobble(t, seed + 6.0, 0.7) * 0.09 * a + wobble(t, seed + 9.0, 4.0) * 0.02 * a + j * 0.25 * wobble(t, seed + 12.0, 9.0),
            0.0,
            wobble(t, seed + 7.0, 0.65) * 0.07 * a + wobble(t, seed + 10.0, 3.7) * 0.018 * a + j * 0.3 * wobble(t, seed + 13.0, 8.0))
    roll = wobble(t, seed + 8.0, 0.5) * 0.02 * a + j * 0.03 * wobble(t, seed + 14.0, 7.0)
    return pos, look, roll


def held(cam, t, loc, look, amount=1.0, seed=0.0, jolt=0.0):
    """Aim the camera from `loc` at `look`, in hands that are not quite steady."""
    from stage import aim
    p, l, r = handheld(t, amount, seed, jolt)
    aim(cam, tuple(a + b for a, b in zip(loc, p)), tuple(a + b for a, b in zip(look, l)), roll=r)


# ---- lightning ------------------------------------------------------------------------------------------------------------------------

def _perps(d):
    d = d.normalized()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    p1 = d.cross(up).normalized()
    return p1, d.cross(p1).normalized()


def bolt_path(a, b, seed, depth=6, jag=0.24):
    """A lightning path from `a` to `b`: the line split at its middle `depth` times over, each new point pushed sideways by a fixed hash
    (so a seed is always the same bolt), less at each level."""
    pts = [Vector(a), Vector(b)]
    for lvl in range(depth):
        out = [pts[0]]
        for i in range(len(pts) - 1):
            p, q = pts[i], pts[i + 1]
            d = q - p
            p1, p2 = _perps(d)
            k = jag * d.length
            m = (p + q) / 2 + p1 * (hash1(i * 31 + lvl * 7, seed) - 0.5) * 2 * k + p2 * (hash1(i * 17 + lvl * 13, seed + 5.1) - 0.5) * 2 * k
            out += [m, q]
        pts = out
    return pts


class Bolt:
    """A lightning bolt from `a` to `b`, with `branches` forks off it; a glowing curve (white-hot, its edge violet in the grade's glow).
    `set(t, k, reach, seed)`: its brightness `k`, how far down it has grown (`reach` 0 to 1, the stepped leader), and its shape (a new
    `seed` re-draws it: lightning never holds one shape for long). A light rides at its middle and lights the scene with it."""

    def __init__(self, name, a, b, seed=1.0, branches=4, depth=6, width=0.035, jag=0.24, colour=BOLT, energy=60000, strength=60.0, light_at=0.55):
        self.a, self.b, self.depth, self.jag, self.nb = Vector(a), Vector(b), depth, jag, branches
        self.cu = bpy.data.curves.new(name, 'CURVE')
        self.cu.dimensions = '3D'
        self.cu.bevel_depth = width
        self.cu.bevel_resolution = 2
        self.cu.use_fill_caps = True
        self.mat = glow_mat(name + '_m', colour, strength)
        self.mat['base'] = strength
        self.cu.materials.append(self.mat)
        self.ob = link(bpy.data.objects.new(name, self.cu))
        self.ob.visible_shadow = False
        n = 2 ** depth + 1
        self.main = self.cu.splines.new('POLY')
        self.main.points.add(n - 1)
        self.forks = []
        for _ in range(branches):
            s = self.cu.splines.new('POLY')
            s.points.add(2 ** (depth - 2))
            self.forks.append(s)
        # (its light lights the scene but not the air: a strike's glow in the air is the finish's (post.py); a light this strong in the
        #  froxels of EEVEE's fog shows as blocks)
        self.light = light(name + '_light', loc=tuple(self.a.lerp(self.b, light_at)), energy=0, colour=colour, radius=1.5, shadow=energy >= 50000, volume=0.0)
        self.energy, self.light_at = energy, light_at
        self.seed = None
        self.shape(seed)

    def shape(self, seed):
        if seed == self.seed:
            return
        self.seed = seed
        pts = bolt_path(self.a, self.b, seed, self.depth, self.jag)
        for i, p in enumerate(pts):
            self.main.points[i].co = (p.x, p.y, p.z, 1)
            # (thick at the cloud, thinning to the ground, and ragged)
            self.main.points[i].radius = lerp(1.25, 0.6, i / (len(pts) - 1)) * (0.75 + 0.5 * hash1(i, seed + 2))
        length = (self.b - self.a).length
        for j, s in enumerate(self.forks):
            # (a fork leaves the main path a quarter to three quarters down, slanting off and downwards)
            at = int(len(pts) * (0.18 + 0.6 * hash1(j, seed + 7)))
            p = pts[at]
            d = (self.b - self.a).normalized()
            p1, p2 = _perps(d)
            side = (hash1(j, seed + 9) - 0.5) * 2.6
            spin = (hash1(j, seed + 11) - 0.5) * 2.0
            dirn = (d + p1 * side + p2 * spin).normalized()
            end = p + dirn * length * (0.16 + 0.26 * hash1(j, seed + 13))
            fp = bolt_path(p, end, seed + j * 3.7, self.depth - 2, self.jag * 1.1)
            for i, q in enumerate(fp):
                s.points[i].co = (q.x, q.y, q.z, 1)
                s.points[i].radius = lerp(0.55, 0.12, i / (len(fp) - 1))

    def set(self, k, reach=1.0, seed=None, energy=None):
        if seed is not None:
            self.shape(seed)
        on = k > 0.06 and reach > 0.002
        self.ob.hide_render = not on
        self.cu.bevel_factor_end = clamp(reach)
        self.mat.node_tree.nodes['Emission'].inputs['Strength'].default_value = self.mat['base'] * k
        self.light.data.energy = (self.energy if energy is None else energy) * k * clamp(reach * 1.5)
        self.light.location = tuple(self.a.lerp(self.b, self.light_at * clamp(reach)))


def bolt_seed(t, rate=14.0, salt=0.0):
    """A bolt's shape at time `t`: a new shape `rate` times a second (the crawl of a live arc)."""
    return salt + math.floor(t * rate) * 1.37


# ---- the storm's sky ------------------------------------------------------------------------------------------------------------------

def cloud_mat(name, density=0.5, colour=(0.2, 0.19, 0.27), scale=1.0, seed=0.0):
    """Storm cloud for a box: billows of noise, soft on every side of the box (the shared smoke is densest at its foot, which shows a hard
    edge under a cloud bank), dark violet-grey, scattering forwards so a light inside it blooms through."""
    m = new_mat(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    nt.links.new(vol.outputs[0], nt.nodes['Material Output'].inputs['Volume'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'flow'
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.name = 'churn'
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 7.0
    noise.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])

    def math(op, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    def edge(axis, soft=0.7):
        c = math('ABSOLUTE', math('SUBTRACT', math('MULTIPLY', sep.outputs[axis], 2.0), 1.0))
        return math('POWER', math('SUBTRACT', 1.0, c, True), soft)

    shape = math('MULTIPLY', math('MULTIPLY', edge('X', 0.5), edge('Y', 0.6)), edge('Z', 0.9))
    puff = math('SUBTRACT', math('ADD', noise.outputs['Fac'], math('MULTIPLY', shape, 0.7)), 0.82, True)
    dens = math('MULTIPLY', math('POWER', puff, 1.3), density * 4.0)
    dens.node.name = 'thick'
    nt.links.new(dens, vol.inputs['Density'])
    vol.inputs['Color'].default_value = (*colour, 1)
    vol.inputs['Anisotropy'].default_value = 0.45
    return m


class Clouds:
    """A bank of storm cloud (a volume, dark violet-grey, rolling with the wind) with lights buried in it that flash with the strikes, so
    the cloud lights up from inside; a dim glow kept in them between strikes (`idle`)."""

    def __init__(self, name, size, loc, density=0.45, colour=(0.2, 0.19, 0.27), scale=1.1, lamps=3, energy=20000, seed=0.0, idle=0.03):
        self.mat = cloud_mat(name, density=density, colour=colour, scale=scale, seed=seed)
        self.ob = volume_box(name, size, loc, self.mat)
        sx, sy, sz = size
        x, y, z = loc
        self.lamps = []
        for i in range(lamps):
            p = (x + (hash1(i, seed + 1) - 0.5) * sx * 0.7, y + (hash1(i, seed + 2) - 0.5) * sy * 0.4, z + (hash1(i, seed + 3) - 0.4) * sz * 0.3)
            self.lamps.append(light(f'{name}_lamp{i}', loc=p, energy=0, colour=(0.68, 0.6, 1.0), radius=sx * 0.08, shadow=False))
        self.energy, self.idle, self.seed = energy, idle, seed

    def update(self, t, lit, wind=(0.25, 0.0)):
        from stage import tick_volume
        tick_volume(self.mat, t, rise=0.02, churn=0.22, drift=wind)
        for i, l in enumerate(self.lamps):
            # (each lamp flashes on its own: one part of the cloud lights, then another)
            share = 0.35 + 0.65 * hash1(int(t * 7) + i * 13, self.seed)
            l.data.energy = self.energy * (self.idle + lit * share)


def world_flash(k, base=1.0, lift=6.0):
    """The sky itself brightening with a strike (the world's light)."""
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs['Strength'].default_value = base + lift * k


# ---- materials ------------------------------------------------------------------------------------------------------------------------

def copper_mat(name, rough=0.28, tarnish=0.35, glow=0.0):
    """Bright copper with a green-brown tarnish in its hollows (a noise), its surface faintly hammered."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Metallic'].default_value = 1.0
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 26.0
    n.inputs['Detail'].default_value = 6.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0.3 * tarnish + 0.55 * (1 - tarnish), 0.32 * tarnish + 0.24 * (1 - tarnish), 0.22 * tarnish + 0.12 * (1 - tarnish), 1)
    ramp.color_ramp.elements[1].position = 0.6
    ramp.color_ramp.elements[1].color = (*COPPER, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    r = nt.nodes.new('ShaderNodeMapRange')
    r.inputs['To Min'].default_value = rough * 0.6
    r.inputs['To Max'].default_value = rough * 1.8
    nt.links.new(n.outputs['Fac'], r.inputs['Value'])
    nt.links.new(r.outputs['Result'], p.inputs['Roughness'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.12
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    if glow:
        p.inputs['Emission Color'].default_value = (*ELECTRIC, 1)
        p.inputs['Emission Strength'].default_value = glow
    return m


def crystal_mat(name, colour=(0.45, 0.25, 1.0), glow=1.2, seed=0.0):
    """A storm crystal: dark glassy violet, glossy, with thin veins of light running through it (the ridges of a noise) that brighten
    with a strike."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (colour[0] * 0.08, colour[1] * 0.06, colour[2] * 0.14, 1)
    p.inputs['Roughness'].default_value = 0.06
    p.inputs['Specular IOR Level'].default_value = 1.0
    p.inputs['Coat Weight'].default_value = 1.0
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.noise_dimensions = '4D'
    n.inputs['Scale'].default_value = 1.8
    n.inputs['Detail'].default_value = 3.0
    n.inputs['W'].default_value = seed
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    # (a vein where the noise crosses its middle: 1 - |2n - 1|, sharpened)
    sub = nt.nodes.new('ShaderNodeMath')
    sub.operation = 'SUBTRACT'
    sub.inputs[1].default_value = 0.5
    nt.links.new(n.outputs['Fac'], sub.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath')
    ab.operation = 'ABSOLUTE'
    nt.links.new(sub.outputs[0], ab.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*colour, 1)
    ramp.color_ramp.elements[1].position = 0.009
    ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
    nt.links.new(ab.outputs[0], ramp.inputs['Fac'])
    # (and a glow at the crystal's edges, where it is seen through the most: the light inside it)
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.4
    rim = nt.nodes.new('ShaderNodeMix')
    rim.data_type = 'RGBA'
    rim.blend_type = 'ADD'
    rim.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], rim.inputs['A'])
    tint = nt.nodes.new('ShaderNodeMix')
    tint.data_type = 'RGBA'
    tint.blend_type = 'MULTIPLY'
    tint.inputs['Factor'].default_value = 1.0
    nt.links.new(lw.outputs['Facing'], tint.inputs['A'])
    tint.inputs['B'].default_value = (colour[0] * 0.35, colour[1] * 0.35, colour[2] * 0.45, 1)
    nt.links.new(tint.outputs['Result'], rim.inputs['B'])
    nt.links.new(rim.outputs['Result'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = glow
    m['glow'] = glow
    return m


def wet_rock_mat(name, colour=(0.035, 0.033, 0.045), seed=0.0):
    """Dark rock running with rain: rough in its grain, mirror-wet in its puddles and seams (a noise), so the flashes shine off it."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 7.0
    grain.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], grain.inputs['Vector'])
    pud = nt.nodes.new('ShaderNodeTexNoise')
    pud.inputs['Scale'].default_value = 2.4
    pud.inputs['Detail'].default_value = 3.0
    pud.noise_dimensions = '4D'
    pud.inputs['W'].default_value = seed
    nt.links.new(tc.outputs['Object'], pud.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.5, colour[1] * 0.5, colour[2] * 0.5, 1)
    ramp.color_ramp.elements[1].color = (colour[0] * 1.8, colour[1] * 1.7, colour[2] * 1.7, 1)
    nt.links.new(grain.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    wet = nt.nodes.new('ShaderNodeMapRange')
    wet.inputs['From Min'].default_value = 0.6
    wet.inputs['From Max'].default_value = 0.66
    wet.inputs['To Min'].default_value = 0.42
    wet.inputs['To Max'].default_value = 0.2
    nt.links.new(pud.outputs['Fac'], wet.inputs['Value'])
    nt.links.new(wet.outputs['Result'], p.inputs['Roughness'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.5
    nt.links.new(grain.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    # (a softer sheen than the default, so the rock at a grazing angle is not a sheet of reflected sky)
    p.inputs['Specular IOR Level'].default_value = 0.28
    return m


# ---- modelled things ------------------------------------------------------------------------------------------------------------------

def crystal(name, loc, h, r, mat, tilt=(0.0, 0.0), spin=0.0, sides=6):
    """A crystal: a six-sided prism with a pointed, faceted tip, tilted out of the rock."""
    vs, fs = [], []
    tip = h * 0.22
    for i in range(sides):
        a = i / sides * math.tau
        wob = 0.85 + 0.3 * hash1(i, h * 10 + r)
        vs.append((math.cos(a) * r * wob, math.sin(a) * r * wob, 0.0))
        vs.append((math.cos(a) * r * wob * 0.92, math.sin(a) * r * wob * 0.92, h - tip))
    vs.append((r * 0.1, 0.0, h))
    top = len(vs) - 1
    for i in range(sides):
        j = (i + 1) % sides
        fs.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
        fs.append((2 * i + 1, 2 * j + 1, top))
    fs.append(tuple(2 * i for i in reversed(range(sides))))
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = (tilt[0], tilt[1], spin)
    return ob


def coil(name, loc, turns=7, r=0.16, pitch=0.035, wire=0.012, mat=None, lean=0.0):
    """The Copper Coil: bright wire wound round and round like a wedding band, its two ends left loose and curling away."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = wire
    cu.bevel_resolution = 3
    sp = cu.splines.new('POLY')
    n = turns * 36
    pts = []
    # (a loose end trailing in, the winding, a loose end curling out)
    for i in range(14):
        k = i / 13
        pts.append((r * 2.4 - k * r * 1.4, -r * 0.6 + k * r * 0.6, 0.0))
    for i in range(n + 1):
        a = i / 36 * math.tau
        rr = r * (1 + 0.04 * math.sin(i * 0.7))
        pts.append((math.cos(a) * rr, math.sin(a) * rr, pitch * i / 36))
    zt = pitch * turns
    for i in range(1, 20):
        k = i / 19
        a = k * math.pi * 1.5
        pts.append((r + k * r * 1.2 * math.cos(a), k * r * 1.1 * math.sin(a), zt + k * 0.05))
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
    cu.materials.append(mat or copper_mat(name + '_cu'))
    ob = link(bpy.data.objects.new(name, cu))
    ob.location = loc
    ob.rotation_euler = (lean, 0, 0)
    return ob


def _clock_texture(path, size=1024):
    """The stopped clock's face, painted once: white enamel gone ivory and crazed with fine cracks, a ring of Roman hours in black, the
    minute marks, and a maker's line, all in the game's own display face."""
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    import numpy as np
    if os.path.exists(path):
        return path
    im = Image.new('RGB', (size, size), (236, 228, 208))
    rng = np.random.default_rng(7)
    a = np.asarray(im, dtype=np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    d = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    # (age: a warm stain towards the rim, a soft mottle)
    mott = np.asarray(Image.fromarray((rng.random((64, 64)) * 255).astype(np.uint8)).resize((size, size), Image.BICUBIC), dtype=np.float32) / 255
    a *= (1 - 0.16 * np.clip(d, 0, 1) ** 2 - 0.06 * mott)[..., None]
    a[..., 2] *= 0.95
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(im)
    # (the crazing: thin dark cracks wandering across the enamel)
    for i in range(70):
        x, y = rng.random() * size, rng.random() * size
        ang = rng.random() * math.tau
        pts = [(x, y)]
        for _ in range(int(6 + rng.random() * 14)):
            ang += (rng.random() - 0.5) * 1.2
            x += math.cos(ang) * 9
            y += math.sin(ang) * 9
            pts.append((x, y))
        dr.line(pts, fill=(150, 138, 118), width=1)
    c = size / 2
    font = ImageFont.truetype(os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', 'cinzel-decorative-700-normal.ttf'), int(size * 0.085))
    hours = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for i, hname in enumerate(hours):
        a_ = i / 12 * math.tau
        x, y = c + math.sin(a_) * size * 0.36, c - math.cos(a_) * size * 0.36
        dr.text((x, y), hname, font=font, fill=(22, 18, 16), anchor='mm')
    for i in range(60):
        a_ = i / 60 * math.tau
        r0, r1 = size * (0.455 if i % 5 else 0.44), size * 0.47
        dr.line([(c + math.sin(a_) * r0, c - math.cos(a_) * r0), (c + math.sin(a_) * r1, c - math.cos(a_) * r1)], fill=(30, 26, 22), width=3 if i % 5 == 0 else 2)
    dr.ellipse([c - size * 0.475, c - size * 0.475, c + size * 0.475, c + size * 0.475], outline=(30, 26, 22), width=4)
    small = ImageFont.truetype(os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', 'cinzel-decorative-700-normal.ttf'), int(size * 0.03))
    dr.text((c, c + size * 0.17), 'THE COPPER WORKS', font=small, fill=(60, 50, 42), anchor='mm')
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path)
    return path


def clock_face(name, loc, r=0.34, rot=(0, 0, 0), hand_at=0.62):
    """The Stopped Clock-Face: a round face of white enamel (painted once, `_clock_texture`) in a copper bezel, one copper hand stopped at
    the minute the pacts broke, a domed boss at its middle; lying where it is put. Returns its parts' root (an empty) and the hand."""
    root = link(bpy.data.objects.new(name, None))
    root.location = loc
    root.rotation_euler = rot
    tex = _clock_texture(os.path.join(ROOT, 'out', 'eidolon-film', 'art', 'voltara-clock-face.png'))
    face = new_mat(name + '_enamel')
    nt = face.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(tex, check_existing=True)
    nt.links.new(img.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.18
    p.inputs['Coat Weight'].default_value = 0.6
    disc = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_face', face, vertices=96, radius=r, depth=0.03, location=(0, 0, 0))
    # (the face's UVs laid flat from above, so the painting sits on its top)
    me = disc.data
    uv = me.uv_layers.active
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (0.5 + v.x / (2 * r), 0.5 + v.y / (2 * r))
    disc.parent = root
    cu = copper_mat(name + '_copper', rough=0.22, tarnish=0.45)
    bez = mesh_op(bpy.ops.mesh.primitive_torus_add, name + '_bezel', cu, major_radius=r, minor_radius=r * 0.075, major_segments=96, minor_segments=16, location=(0, 0, 0.012))
    bpy.ops.object.shade_smooth()
    bez.parent = root
    # (the hand: a long tapering blade with a pierced spade near its tip, cut from a shape and given a little thickness)
    L = r * 0.8
    outline = [(-0.012, -0.08 * r), (0.012, -0.08 * r), (0.01, L * 0.7), (0.03, L * 0.76), (0.012, L * 0.84), (0.0, L), (-0.012, L * 0.84), (-0.03, L * 0.76), (-0.01, L * 0.7)]
    vs = [(x, y, 0.0) for x, y in outline] + [(x, y, 0.006) for x, y in outline]
    k = len(outline)
    fs = [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    hm = bpy.data.meshes.new(name + '_hand')
    hm.from_pydata(vs, [], fs)
    hm.materials.append(cu)
    hand = link(bpy.data.objects.new(name + '_hand', hm))
    hand.location = (0, 0, 0.018)
    hand.rotation_euler = (0, 0, -hand_at * math.tau)
    hand.parent = root
    boss = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + '_boss', cu, radius=r * 0.06, location=(0, 0, 0.02))
    boss.scale = (1, 1, 0.5)
    bpy.ops.object.shade_smooth()
    boss.parent = root
    return root, hand


def _lathe(name, profile, segments=48, mat=None):
    """A round thing turned on a lathe: `profile` (r, z) pairs swept round the z axis."""
    vs, fs = [], []
    n = len(profile)
    for s in range(segments):
        a = s / segments * math.tau
        for r, z in profile:
            vs.append((math.cos(a) * r, math.sin(a) * r, z))
    for s in range(segments):
        t = (s + 1) % segments
        for i in range(n - 1):
            fs.append((s * n + i, t * n + i, t * n + i + 1, s * n + i + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    for p in me.polygons:
        p.use_smooth = True
    if mat:
        me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


def glass_mat(name, tint=(0.75, 0.82, 1.0)):
    """Blown glass, faintly blue: nearly clear face-on, catching the light along its curving edges (a fresnel for its opacity), glossy."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    # (dark in itself, so the glass shows as its highlights and its edges, not as a milky body)
    p.inputs['Base Color'].default_value = (tint[0] * 0.08, tint[1] * 0.08, tint[2] * 0.1, 1)
    p.inputs['Roughness'].default_value = 0.03
    p.inputs['Specular IOR Level'].default_value = 1.0
    p.inputs['IOR'].default_value = 1.5
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.25
    r = nt.nodes.new('ShaderNodeMapRange')
    r.inputs['To Min'].default_value = 0.03
    r.inputs['To Max'].default_value = 0.55
    nt.links.new(lw.outputs['Facing'], r.inputs['Value'])
    nt.links.new(r.outputs['Result'], p.inputs['Alpha'])
    m.use_backface_culling = True
    return m


def storm_mat(name, seed=0.0):
    """The storm inside the glass: swirling cloud, dark blue-violet, lit through by its own electric glow where the noise runs thin,
    half see-through; turned over and over by `tick_storm`."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'spin'
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.name = 'churn'
    n.noise_dimensions = '4D'
    n.inputs['Scale'].default_value = 9.0
    n.inputs['Detail'].default_value = 6.0
    n.inputs['Distortion'].default_value = 1.2
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.45
    ramp.color_ramp.elements[0].color = (0.005, 0.006, 0.03, 1)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.08, 0.18, 0.9, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    v = nt.nodes.new('ShaderNodeValue')
    v.name = 'fury'
    v.outputs[0].default_value = 3.0
    nt.links.new(v.outputs[0], p.inputs['Emission Strength'])
    p.inputs['Alpha'].default_value = 0.8
    p.inputs['Roughness'].default_value = 0.6
    m['seed'] = seed
    return m


def tick_storm(m, t, fury):
    nt = m.node_tree
    nt.nodes['spin'].inputs['Rotation'].default_value = (0, 0, t * 2.4)
    nt.nodes['churn'].inputs['W'].default_value = m['seed'] + t * 1.3
    nt.nodes['fury'].outputs[0].default_value = 0.6 + 2.4 * fury


def marble_mat(name, colour=(0.018, 0.019, 0.026), vein=(0.13, 0.13, 0.16), rough=0.18):
    """Dark polished marble for the altar: near-black, pale veins wandering through it (a Voronoi's edges, warped by a noise), a gloss
    that catches the flashes."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    warp = nt.nodes.new('ShaderNodeTexNoise')
    warp.inputs['Scale'].default_value = 2.0
    warp.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], warp.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'VECTOR'
    mix.inputs['Factor'].default_value = 0.35
    nt.links.new(tc.outputs['Object'], mix.inputs['A'])
    nt.links.new(warp.outputs['Color'], mix.inputs['B'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = 3.6
    nt.links.new(mix.outputs['Result'], vo.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*vein, 1)
    ramp.color_ramp.elements[1].position = 0.014
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(vo.outputs['Distance'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = 0.5 if rough < 0.3 else 0.0
    return m


def slab(name, size, loc, mat, bevel=0.03):
    """A dressed block: a box with its edges bevelled, so it catches a line of light along each."""
    from stage import box
    ob = box(name, size, loc, mat)
    md = ob.modifiers.new('bevel', 'BEVEL')
    md.width = bevel
    md.segments = 3
    for poly in ob.data.polygons:
        poly.use_smooth = False
    return ob


def cork_mat(name):
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 60.0
    n.inputs['Detail'].default_value = 4.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.16, 0.09, 0.04, 1)
    ramp.color_ramp.elements[1].color = (0.42, 0.27, 0.14, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.8
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.9
    return m


class StormGlass:
    """The Storm-Glass: a flask of blown glass, round-bellied with a long neck, corked and sealed in red wax; inside it a small blue storm
    turning over and over (a shell of swirling cloud lit by its own glow) with tiny bolts crawling through it. `update(t, k)`: the storm's
    fury `k`; `uncork(c)` lifts the cork away (0 to 1)."""

    def __init__(self, name, loc, h=0.7, seed=3.0):
        x, y, z = loc
        self.loc, self.h = Vector(loc), h
        prof = [(0.0, 0.0), (0.16, 0.005), (0.24, 0.04), (0.29, 0.12), (0.3, 0.22), (0.27, 0.32), (0.18, 0.4), (0.08, 0.46), (0.065, 0.52),
                (0.062, 0.68), (0.075, 0.7), (0.078, 0.73), (0.064, 0.74)]
        self.glass = _lathe(name + '_glass', [(r * h, zz * h) for r, zz in prof], 48, glass_mat(name + '_gm'))
        self.glass.location = loc
        inner = [(0.0, 0.03), (0.2, 0.04), (0.255, 0.12), (0.262, 0.22), (0.235, 0.31), (0.15, 0.38), (0.0, 0.4)]
        self.storm_m = storm_mat(name + '_storm', seed)
        self.storm = _lathe(name + '_storm', [(r * h, zz * h) for r, zz in inner], 32, self.storm_m)
        self.storm.location = loc
        self.cork = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_cork', cork_mat(name + '_cork'), vertices=24, radius=0.058 * h, depth=0.1 * h, location=(x, y, z + 0.76 * h))
        self.cork_home = Vector(self.cork.location)
        wax = new_mat(name + '_wax')
        wp = wax.node_tree.nodes['Principled BSDF']
        wp.inputs['Base Color'].default_value = (0.35, 0.02, 0.02, 1)
        wp.inputs['Roughness'].default_value = 0.35
        self.wax = _lathe(name + '_waxdrip', [(0.0, 0.0), (0.085 * h, 0.0), (0.09 * h, -0.02 * h), (0.081 * h, -0.05 * h), (0.07 * h, -0.03 * h)], 32, wax)
        self.wax.location = (x, y, z + 0.715 * h)
        self.arcs = [Bolt(f'{name}_arc{i}', (x + (hash1(i, seed) - 0.5) * 0.25 * h, y + (hash1(i, seed + 1) - 0.5) * 0.25 * h, z + 0.33 * h),
                          (x + (hash1(i, seed + 2) - 0.5) * 0.3 * h, y + (hash1(i, seed + 3) - 0.5) * 0.3 * h, z + 0.08 * h),
                          seed=seed + i, branches=1, depth=4, width=0.0016 * h / 0.7, energy=40, strength=30.0) for i in range(3)]
        self.inner = light(name + '_inner', loc=(x, y, z + 0.22 * h), energy=0, colour=(0.45, 0.6, 1.0), radius=0.1 * h, volume=0.0, shadow=False)
        self.seed = seed

    def update(self, t, k=1.0):
        tick_storm(self.storm_m, t, k)
        for i, b in enumerate(self.arcs):
            on = (hash1(int(t * 9) + i * 5, self.seed) > 0.55 - 0.3 * k)
            b.set((0.6 + 0.4 * k) if on else 0.0, seed=bolt_seed(t, 18, i * 7))
        self.inner.data.energy = (4 + 14 * k) * (0.8 + 0.4 * wobble(t, self.seed, 3))

    def uncork(self, c, spin=0.0):
        self.cork.location = self.cork_home + Vector((0.05 * c, -0.02 * c, 1.6 * self.h * c))
        self.cork.rotation_euler = (2.6 * c + spin, 1.4 * c, 0)


class Rain3D:
    """Rain near the lens as real streaks (one mesh of thin quads, each drop's quad laid along its fall), driven by wind, catching the
    flashes; the dense far rain is laid in the finish (post.py)."""

    def __init__(self, name, n, lo, hi, length=0.35, width=0.004, speed=14.0, wind=(-5.0, 0.0), seed=0.0, colour=(0.75, 0.78, 1.0)):
        self.lo, self.hi, self.n, self.len, self.wid, self.speed, self.wind, self.seed = Vector(lo), Vector(hi), n, length, width, speed, wind, seed
        me = bpy.data.meshes.new(name)
        vs = [(0, 0, 0)] * (4 * n)
        fs = [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)]
        me.from_pydata(vs, [], fs)
        m = new_mat(name + '_m', blended=True)
        nt = m.node_tree
        for nn in list(nt.nodes):
            if nn.type == 'BSDF_PRINCIPLED':
                nt.nodes.remove(nn)
        e = nt.nodes.new('ShaderNodeEmission')
        e.inputs['Color'].default_value = (*colour, 1)
        e.inputs['Strength'].default_value = 0.3
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mix = nt.nodes.new('ShaderNodeMixShader')
        mix.inputs['Fac'].default_value = 0.5
        mix.name = 'mix'
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(e.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
        self.emit = e
        me.materials.append(m)
        self.me = me
        self.ob = link(bpy.data.objects.new(name, me))
        self.ob.visible_shadow = False

    def update(self, t, lit=0.0, amount=1.0, cam=None):
        span = self.hi - self.lo
        vx, vy = self.wind
        vz = -self.speed
        v = Vector((vx, vy, vz))
        d = v.normalized()
        side = Vector((1, 0, 0)) if cam is None else (cam.matrix_world.to_3x3() @ Vector((1, 0, 0)))
        side = (side - d * side.dot(d)).normalized() * self.wid
        co = []
        for i in range(self.n):
            h = lambda k: hash1(i, self.seed * 11 + k)
            if h(9) > amount:
                co += [(0, 0, -999)] * 4
                continue
            life = (h(1) + t * self.speed * (0.85 + 0.3 * h(2)) / span.z) % 1.0
            x = self.lo.x + ((h(3) * span.x - vx / self.speed * life * span.z) % span.x)
            y = self.lo.y + span.y * h(4)
            z = self.hi.z - life * span.z
            p = Vector((x, y, z))
            tail = p - d * self.len * (0.7 + 0.6 * h(5))
            co += [tuple(p - side), tuple(p + side), tuple(tail + side), tuple(tail - side)]
        flat = [c for v3 in co for c in v3]
        self.me.vertices.foreach_set('co', flat)
        self.me.update()
        self.emit.inputs['Strength'].default_value = 0.18 + 3.0 * lit


class Sparks:
    """A burst of sparks from a strike: `n` white-hot specks thrown out of `at` (up and out in a cone), falling under their weight, each
    fading as it cools; `update(t, t0)` shows the burst `t - t0` seconds after it went off (none before)."""

    def __init__(self, name, n, at, speed=6.0, size=0.03, colour=(0.75, 0.8, 1.0), strength=40.0, seed=0.0, up=0.6, gravity=9.0, life=0.9):
        self.at, self.n, self.speed, self.size, self.seed, self.up, self.g, self.life = Vector(at), n, speed, size, seed, up, gravity, life
        mat = glow_mat(name + '_m', colour, strength)
        me = bpy.data.meshes.new(name)
        me.from_pydata([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], [], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        me.materials.append(mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            ob.scale = (0, 0, 0)
            self.obs.append(ob)

    def update(self, t, t0, at=None):
        base = Vector(at) if at is not None else self.at
        d = t - t0
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 7 + k)
            life = self.life * (0.4 + 0.8 * h(1))
            if d < 0 or d > life:
                ob.scale = (0, 0, 0)
                continue
            a = h(2) * math.tau
            el = self.up * (0.2 + 0.8 * h(3))
            sp = self.speed * (0.35 + h(4))
            v = Vector((math.cos(a) * (1 - el), math.sin(a) * (1 - el) * 0.6, el)) * sp
            p = base + v * d + Vector((0, 0, -0.5 * self.g * d * d))
            ob.location = p
            # (each spark drawn out along its flight a little, so it reads as a streak)
            r = self.size * (0.5 + h(5)) * (1 - d / life) ** 0.6
            ob.scale = (r, r, r * 3.0)
            vel = v + Vector((0, 0, -self.g * d))
            ob.rotation_euler = vel.to_track_quat('Z', 'Y').to_euler()


class StormFire:
    """A brazier's fire gone strange in the storm: the shared flame cards (`stage.flame_mat`) in violet and electric blue, stretched up on
    end by the charge in the air (`stand` 0 to 1), with its own flickering light."""

    def __init__(self, name, loc, w=0.8, h=1.4, cards=3, energy=300, seed=0.0):
        from stage import flame_mat, plane
        self.mats, self.obs, self.h = [], [], h
        x, y, z = loc
        self.loc = loc
        for i in range(cards):
            m = flame_mat(f'{name}{i}', seed=seed + i * 7.3, hot=(0.85, 0.9, 1.0), mid=(0.35, 0.42, 1.0), cool=(0.3, 0.06, 0.7), strength=2.4)
            ob = plane(f'{name}{i}', w * (1.0 - 0.18 * i), h * (1.0 - 0.12 * i), m)
            ob.location = (x + (i - (cards - 1) / 2) * w * 0.12, y + i * 0.02, z + h * (1.0 - 0.12 * i) / 2)
            ob.rotation_euler = (0, 0, math.radians((i - (cards - 1) / 2) * 28))
            ob.visible_shadow = False
            self.mats.append(m)
            self.obs.append(ob)
        self.light = light(name + '_light', loc=(x, y - 0.2, z + h * 0.5), energy=energy, colour=(0.5, 0.5, 1.0), radius=w * 0.4, shadow=False)
        self.seed = seed

    def update(self, t, scale=1.0, stand=0.0):
        from stage import tick_flame, flicker
        for i, m in enumerate(self.mats):
            tick_flame(m, t * (1 + 0.07 * i), rise=1.6 + 3.0 * stand)
        for i, ob in enumerate(self.obs):
            hh = self.h * (1.0 - 0.12 * i)
            sz = scale * (1 + 1.6 * stand)
            ob.scale = (scale * (1 - 0.35 * stand), scale, sz) if scale > 0.001 else (0, 0, 0)
            ob.location.z = self.loc[2] + hh * sz / 2
        flicker(self.light, t, 0.35, 1.4, self.seed + 1, scale * (1 + stand))


class CloudCard:
    """A layer of storm cloud as a card: billows of noise (see-through between them, fading out at the card's edges), dark violet-grey,
    lit from inside at a strike around a point that moves from flash to flash (`update(t, lit)`), rolling with the wind. Several at
    different depths give the sky its depth; unlike a volume it has no tiles and no hard edges at any size."""

    def __init__(self, name, w, h, loc, scale=3.0, cover=0.5, opacity=0.95, colour=(0.035, 0.032, 0.06), glow=(0.62, 0.56, 1.0), idle=0.04,
                 bright=4.0, seed=0.0, tilt=0.0):
        from stage import plane
        m = new_mat(name, blended=True)
        nt = m.node_tree
        p = nt.nodes['Principled BSDF']
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.name = 'flow'
        mp.inputs['Scale'].default_value = (w / h, 1.0, 1.0)
        nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.name = 'churn'
        n.noise_dimensions = '4D'
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 9.0
        n.inputs['Roughness'].default_value = 0.62
        n.inputs['W'].default_value = seed
        nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])

        def math(op, a, b=None, clamp_=False):
            nn = nt.nodes.new('ShaderNodeMath')
            nn.operation = op
            nn.use_clamp = clamp_
            for i, v in enumerate([a, b]):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    nn.inputs[i].default_value = v
                else:
                    nt.links.new(v, nn.inputs[i])
            return nn.outputs[0]

        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])

        def edge(axis, k=5.0):
            c = math('ABSOLUTE', math('SUBTRACT', sep.outputs[axis], 0.5))
            return math('MINIMUM', math('MULTIPLY', math('SUBTRACT', 0.5, c), k), 1.0, True)

        fade = math('MULTIPLY', edge('X', 4.0), edge('Y', 3.0))
        sm = nt.nodes.new('ShaderNodeMapRange')
        sm.interpolation_type = 'SMOOTHSTEP'
        sm.inputs['From Min'].default_value = 1.0 - cover - 0.05
        sm.inputs['From Max'].default_value = 1.0 - cover + 0.25
        nt.links.new(n.outputs['Fac'], sm.inputs['Value'])
        dens = math('MULTIPLY', math('MULTIPLY', sm.outputs['Result'], fade), opacity)
        nt.links.new(dens, p.inputs['Alpha'])
        # (the colour: darker in the billows' hearts, lighter at their thin rims)
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (colour[0] * 2.2, colour[1] * 2.2, colour[2] * 2.2, 1)
        ramp.color_ramp.elements[1].color = (colour[0] * 0.6, colour[1] * 0.6, colour[2] * 0.6, 1)
        nt.links.new(sm.outputs['Result'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = 1.0
        p.inputs['Specular IOR Level'].default_value = 0.0
        # (the light inside: a soft pool round a point on the card, brightest where the cloud is thinnest, the billows' hearts dark)
        pt = nt.nodes.new('ShaderNodeCombineXYZ')
        pt.name = 'spot'
        vm = nt.nodes.new('ShaderNodeVectorMath')
        vm.operation = 'DISTANCE'
        nt.links.new(tc.outputs['UV'], vm.inputs[0])
        nt.links.new(pt.outputs[0], vm.inputs[1])
        pool = math('POWER', math('SUBTRACT', 1.0, math('MULTIPLY', vm.outputs['Value'], 1.7), True), 2.0)
        thin = math('SUBTRACT', 1.15, sm.outputs['Result'], True)
        lit = nt.nodes.new('ShaderNodeValue')
        lit.name = 'lit'
        em = math('MULTIPLY', math('MULTIPLY', math('ADD', math('MULTIPLY', pool, lit.outputs[0]), idle), thin), bright)
        p.inputs['Emission Color'].default_value = (*glow, 1)
        nt.links.new(em, p.inputs['Emission Strength'])
        self.mat, self.seed = m, seed
        self.ob = plane(name, w, h, m)
        self.ob.location = loc
        self.ob.rotation_euler = (tilt, 0, 0)
        self.ob.visible_shadow = False

    def update(self, t, lit, wind=(0.03, 0.0), churn=0.08):
        nt = self.mat.node_tree
        nt.nodes['flow'].inputs['Location'].default_value = (-wind[0] * t, -wind[1] * t, 0)
        nt.nodes['churn'].inputs['W'].default_value = self.seed + t * churn
        # (each flash lights a new part of the cloud)
        i = int(t * 3.0)
        sp = nt.nodes['spot']
        sp.inputs[0].default_value = 0.2 + 0.6 * hash1(i, self.seed + 3)
        sp.inputs[1].default_value = 0.3 + 0.5 * hash1(i, self.seed + 4)
        nt.nodes['lit'].outputs[0].default_value = lit


class Sky:
    """A storm sky of cloud cards at a few depths (each its own billows, drifting at its own pace), lit from inside together."""

    def __init__(self, name, w, h, loc, layers=3, depth=6.0, scale=3.0, cover=0.55, bright=4.0, seed=0.0, idle=0.04):
        x, y, z = loc
        self.cards = [CloudCard(f'{name}{i}', w * (1 + 0.25 * i), h * (1 + 0.2 * i), (x, y + depth * i, z + 0.08 * h * i), scale=scale * (1 + 0.3 * i),
                                cover=cover - 0.06 * i, opacity=0.92 - 0.12 * i, bright=bright * (1 - 0.2 * i), seed=seed + i * 9.1, idle=idle)
                      for i in range(layers)]

    def update(self, t, lit, wind=(0.03, 0.0)):
        for i, c in enumerate(self.cards):
            c.update(t + i * 0.37, lit * (1 - 0.15 * i), wind=(wind[0] * (1 - 0.3 * i), wind[1]))
