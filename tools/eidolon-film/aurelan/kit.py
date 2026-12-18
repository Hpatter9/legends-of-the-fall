"""EIDOLON-FILM, Aurelan (docs/notes/eidolon-film-aurelan.md): Aurelan's own pieces, on top of the shared stage (`../stage.py`, read only).
Where Askel's films are fire in the dark, Aurelan's are light: shafts of dawn through a high hall, a sun with a halo of turning rays, a
ring of gold and rose running out across a floor, petals and feathers drifting down through the beams, dust motes hanging in them, and
the three pieces of his chain made as real objects (a crown of beaten gold, Gwen's tavern lantern, a thread of his mane), shaded and lit.

As in the shared stage, everything moves by functions of the shot's time: any frame renders alone, the same every time.
"""
import math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
from stage import (Embers, box, clamp, ease, glow_mat, hash1, lerp, light, link, mesh_op, new_mat, plane, wobble)  # noqa: E402
from aprep import art, size  # noqa: E402

GOLD = (1.0, 0.78, 0.42)
ROSE = (1.0, 0.55, 0.48)
CREAM = (1.0, 0.93, 0.8)


def _math(nt, op, a, b=None, clamp_=False):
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


def _value(nt, name, v):
    n = nt.nodes.new('ShaderNodeValue')
    n.name = name
    n.outputs[0].default_value = v
    return n.outputs[0]


def set_value(mat, name, v):
    mat.node_tree.nodes[name].outputs[0].default_value = v


# ---- paintings as cards, with their own opacity --------------------------------------------------------------------------------------

def pic_mat(name, key, emit=0.5, rough=0.8, alpha=True, tint=(1, 1, 1), crop=None):
    """A painting on a card, lit by the scene and glowing a little of its own, with an `opacity` value (set_value) to fade it in or out;
    `crop` (u0, v0, u1, v1) shows only that part of the painting, softened at its edges (a painting cut into depth layers)."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.abspath(art(key)), check_existing=True)
    img.extension = 'CLIP'
    tc = nt.nodes.new('ShaderNodeTexCoord')
    edge = None
    if crop:
        u0, v0, u1, v1 = crop
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Location'].default_value = (u0, v0, 0)
        mp.inputs['Scale'].default_value = (u1 - u0, v1 - v0, 1)
        nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
        # (soft at the top edge, where the layer behind shows through)
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
        edge = _math(nt, 'MINIMUM', _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 1.0, sep.outputs['Y']), 6.0), 1.0)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs['B'].default_value = (*tint, 1)
    nt.links.new(img.outputs['Color'], mix.inputs['A'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(mix.outputs['Result'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = emit
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.1
    op = _value(nt, 'opacity', 1.0)
    a = img.outputs['Alpha'] if alpha else 1.0
    a = _math(nt, 'MULTIPLY', a, op)
    if edge is not None:
        a = _math(nt, 'MULTIPLY', a, edge)
    nt.links.new(a, p.inputs['Alpha'])
    return m


def card(name, key, h, loc, emit=0.5, face=0.0, tint=(1, 1, 1), alpha=True, crop=None, rough=0.8):
    """A painting standing in the scene, `h` tall, its middle at `loc` (a figure's feet are at loc.z - h / 2)."""
    iw, ih = size(key)
    if crop:
        iw, ih = iw * (crop[2] - crop[0]), ih * (crop[3] - crop[1])
    m = pic_mat(name, key, emit, rough, alpha, tint, crop)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = loc
    ob.rotation_euler = (0, 0, face)
    return ob, m


def emit_glow(mat, v):
    mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v


# ---- light: shafts, a sun, a halo of rays --------------------------------------------------------------------------------------------

def shaft_mat(name, colour=GOLD, strength=3.0, streaks=9.0, seed=0.0):
    """A shaft of light on a card: bright down its middle, soft at its sides, fading at both ends, broken into fine streaks of dust that
    drift (`drift`), its brightness `opacity` (set_value)."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    u, v = sep.outputs['X'], sep.outputs['Y']
    across = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'ABSOLUTE', _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', u, 0.5), 2.0)), True), 2.2)
    along = _math(nt, 'MULTIPLY', _math(nt, 'MINIMUM', _math(nt, 'MULTIPLY', v, 3.0), 1.0), _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, v, True), 0.6))
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'drift'
    mp.inputs['Scale'].default_value = (streaks, 0.6, 1)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 2.0
    noise.noise_dimensions = '4D'
    noise.inputs['W'].default_value = seed
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    streak = _math(nt, 'ADD', 0.45, _math(nt, 'MULTIPLY', noise.outputs['Fac'], 0.9))
    op = _value(nt, 'opacity', 1.0)
    a = _math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', across, along), streak), op)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1)
    em.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    add = nt.nodes.new('ShaderNodeAddShader')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(_math(nt, 'MINIMUM', a, 1.0), mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    # (added over what is behind it, not laid over it: light adds)
    nt.links.new(tr.outputs[0], add.inputs[0])
    nt.links.new(mix.outputs[0], add.inputs[1])
    nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    m['seed'] = seed
    return m


class Shaft:
    """A shaft of light from a high point (`top`) slanting down to `foot`, `w` wide: a card turned to face the camera about its own long
    axis each frame (so it never shows its edge), and a spotlight along it lighting the fog, the floor and what it falls on."""

    def __init__(self, name, top, foot, w=1.6, colour=GOLD, strength=3.0, energy=4000, seed=0.0, spot=8.0):
        self.top, self.foot, self.w = Vector(top), Vector(foot), w
        self.mat = shaft_mat(name, colour, strength, seed=seed)
        L = (self.foot - self.top).length
        self.ob = plane(name, w, L, self.mat)
        self.ob.visible_shadow = False
        self.spot = light(name + '_spot', kind='SPOT', loc=tuple(self.top), energy=energy, colour=colour, radius=w * 0.3, spot=spot,
                          look=tuple(self.foot), volume=3.0)
        self.L = L

    def update(self, t, cam, k=1.0):
        mid = (self.top + self.foot) / 2
        axis = (self.top - self.foot).normalized()
        to_cam = (cam.location - mid)
        to_cam -= axis * to_cam.dot(axis)
        side = axis.cross(to_cam).normalized() if to_cam.length > 1e-4 else Vector((1, 0, 0))
        normal = side.cross(axis).normalized()
        # (the plane's own x is its width, z its length, -y its face)
        from mathutils import Matrix
        rot = Matrix((side, -normal, axis)).transposed()
        self.ob.matrix_world = Matrix.Translation(mid) @ rot.to_4x4()
        set_value(self.mat, 'opacity', k)
        self.mat.node_tree.nodes['drift'].inputs['Location'].default_value = (t * 0.05, t * 0.08, 0)
        self.spot.data.energy = self.spot['base'] * k


def halo_mat(name, colour=GOLD, rays=16, strength=4.0, core=0.25):
    """A sun's halo on a card: a soft disc of light and rays turning round it (`spin`), its brightness `opacity`."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    centre = nt.nodes.new('ShaderNodeVectorMath')
    centre.operation = 'SUBTRACT'
    centre.inputs[1].default_value = (0.5, 0.5, 0)
    nt.links.new(tc.outputs['UV'], centre.inputs[0])
    length = nt.nodes.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    nt.links.new(centre.outputs[0], length.inputs[0])
    r = _math(nt, 'MULTIPLY', length.outputs['Value'], 2.0)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(centre.outputs[0], sep.inputs['Vector'])
    ang = _math(nt, 'ARCTAN2', sep.outputs['Y'], sep.outputs['X'])
    spin = _value(nt, 'spin', 0.0)
    ray = _math(nt, 'POWER', _math(nt, 'ABSOLUTE', _math(nt, 'SINE', _math(nt, 'ADD', _math(nt, 'MULTIPLY', ang, rays / 2), spin))), 6.0)
    ray2 = _math(nt, 'POWER', _math(nt, 'ABSOLUTE', _math(nt, 'SINE', _math(nt, 'SUBTRACT', _math(nt, 'MULTIPLY', ang, rays * 0.75), _math(nt, 'MULTIPLY', spin, 0.6)))), 10.0)
    fall = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, r, True), 2.0)
    disc = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', r, core), True), 0.7)
    a = _math(nt, 'ADD', disc, _math(nt, 'MULTIPLY', fall, _math(nt, 'ADD', 0.35, _math(nt, 'MULTIPLY', _math(nt, 'ADD', ray, _math(nt, 'MULTIPLY', ray2, 0.6)), 0.9))))
    op = _value(nt, 'opacity', 1.0)
    a = _math(nt, 'MINIMUM', _math(nt, 'MULTIPLY', a, op), 1.0)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1)
    em.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(a, mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


def halo(name, d, loc, colour=GOLD, rays=16, strength=4.0, core=0.25, face=0.0):
    m = halo_mat(name, colour, rays, strength, core)
    ob = plane(name, d, d, m)
    ob.location = loc
    ob.rotation_euler = (0, 0, face)
    ob.visible_shadow = False
    return ob, m


# ---- drifting things: petals and feathers, dust motes ----------------------------------------------------------------------------------

class Drift:
    """Petals and feathers falling slowly through a box (`lo` to `hi`), each a small painted card on its own fixed path: down at its own
    speed, swaying, turning over and over, wrapping round to the top again; lit by the scene (they flash as they turn into a beam)."""

    def __init__(self, name, n, lo, hi, size=0.12, speed=0.35, seed=0, keys=('petal0', 'petal1', 'feather'), emit=0.6):
        self.lo, self.hi, self.n, self.speed, self.seed, self.size = Vector(lo), Vector(hi), n, speed, seed, size
        mats = []
        for k in keys:
            mats.append((k, pic_mat(f'{name}_{k}', k, emit=emit, rough=0.6)))
        self.obs = []
        for i in range(n):
            k, m = mats[i % len(mats)]
            iw, ih = size_k = size_of(k)
            h = self.size * (1.6 if k == 'feather' else 1.0) * (0.7 + 0.6 * hash1(i, seed + 5))
            ob = plane(f'{name}{i}', h * iw / ih, h, m)
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, density=1.0, wind=(0.0, 0.0), speed=1.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            ob.scale = (1, 1, 1)
            sp = self.speed * speed * (0.6 + 0.8 * h(1))
            life = (h(2) + t * sp / max(0.01, span.z)) % 1.0
            sway = math.sin(t * (0.7 + h(4)) + h(5) * 6.28)
            x = self.lo.x + span.x * h(3) + sway * 0.4 + wind[0] * life * span.z
            y = self.lo.y + span.y * h(6) + math.cos(t * 0.6 + h(7) * 6) * 0.3 + wind[1] * life * span.z
            z = self.hi.z - span.z * life
            ob.location = (x, y, z)
            ob.rotation_euler = (t * (0.6 + 1.4 * h(10)) + h(11) * 6, t * (0.3 + h(12)) + h(13) * 6, sway * 0.8 + h(14) * 6)


def size_of(key):
    return size(key)


def motes(name, n, lo, hi, seed=0, strength=5.0, size=0.018, speed=0.08, colour=(1.0, 0.86, 0.6)):
    """Dust hanging in the light: tiny glowing motes rising very slowly (the shared stage's embers, slowed and turned gold)."""
    return Embers(name, n, lo, hi, size=size, colour=colour, strength=strength, speed=speed, seed=seed)


# ---- the ring of dawn on the floor -----------------------------------------------------------------------------------------------------

def ring_floor_mat(name, base=(0.32, 0.26, 0.2), rough=0.35):
    """A polished floor of warm stone, with a ring of light that runs out across it from its middle (`radius`, `width`, `bright`): gold at
    its leading edge, rose behind it, a soft wash of light left inside."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.2
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = 0.6
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (base[0] * 0.7, base[1] * 0.7, base[2] * 0.7, 1)
    ramp.color_ramp.elements[1].color = (base[0] * 1.25, base[1] * 1.2, base[2] * 1.15, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    # (the joints between the flagstones, darker)
    joint = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'MINIMUM', _math(nt, 'MULTIPLY', vo.outputs['Distance'], 30.0), 1.0))
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    nt.links.new(joint, mixc.inputs['Factor'])
    nt.links.new(ramp.outputs['Color'], mixc.inputs['A'])
    mixc.inputs['B'].default_value = (base[0] * 0.3, base[1] * 0.28, base[2] * 0.25, 1)
    nt.links.new(mixc.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    # (the ring)
    xy = nt.nodes.new('ShaderNodeVectorMath')
    xy.operation = 'MULTIPLY'
    xy.inputs[1].default_value = (1, 0, 1)  # (the floor is a standing plane laid flat: its own x and z are the ground's)
    nt.links.new(tc.outputs['Object'], xy.inputs[0])
    dist = nt.nodes.new('ShaderNodeVectorMath')
    dist.operation = 'LENGTH'
    nt.links.new(xy.outputs[0], dist.inputs[0])
    d = dist.outputs['Value']
    radius = _value(nt, 'radius', 0.0)
    width = _value(nt, 'width', 0.5)
    bright = _value(nt, 'bright', 0.0)
    wobble_n = nt.nodes.new('ShaderNodeTexNoise')
    wobble_n.inputs['Scale'].default_value = 2.5
    nt.links.new(tc.outputs['Object'], wobble_n.inputs['Vector'])
    dd = _math(nt, 'ADD', d, _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', wobble_n.outputs['Fac'], 0.5), 0.5))
    edge = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', dd, radius)), width), True), 2.0)
    inside = _math(nt, 'MULTIPLY', _math(nt, 'LESS_THAN', dd, radius), 0.07)
    glow = _math(nt, 'MULTIPLY', _math(nt, 'ADD', edge, inside), bright)
    col = nt.nodes.new('ShaderNodeMix')
    col.data_type = 'RGBA'
    nt.links.new(_math(nt, 'SUBTRACT', 1.0, edge, True), col.inputs['Factor'])
    # (deep gold at the leading edge, rose behind it: saturated, so the light keeps its colour as it brightens)
    col.inputs['A'].default_value = (1.0, 0.55, 0.12, 1)
    col.inputs['B'].default_value = (1.0, 0.3, 0.32, 1)
    nt.links.new(col.outputs['Result'], p.inputs['Emission Color'])
    nt.links.new(glow, p.inputs['Emission Strength'])
    return m


def floor(name, mat, w=40, d=60, z=-4.5, y=10, x=0):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (x, y, z)
    return ob


# ---- made things: marble, gold, the altar, the pillars, the three pieces -------------------------------------------------------------

def marble_mat(name, colour=(0.78, 0.7, 0.6), rough=0.3, veins=0.25):
    """Warm marble: a soft cloud of tone, fine darker veins, polished."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.0
    n.inputs['Detail'].default_value = 10.0
    n.inputs['Distortion'].default_value = 2.5
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    vein = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'MULTIPLY', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', n.outputs['Fac'], 0.5)), 14.0), True), 3.0)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.92, colour[1] * 0.9, colour[2] * 0.88, 1)
    ramp.color_ramp.elements[1].color = (colour[0] * 0.45, colour[1] * 0.38, colour[2] * 0.32, 1)
    nt.links.new(_math(nt, 'MULTIPLY', vein, veins * 3), ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Subsurface Weight'].default_value = 0.05
    return m


def gold_mat(name, rough=0.24, colour=(1.0, 0.6, 0.16), hammered=0.35, glow=0.0):
    """Beaten gold: metal, its surface dimpled by the hammer (a fine Voronoi bump), a warm glow of its own if `glow`."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 40.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = hammered
    nt.links.new(vo.outputs['Distance'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    if glow:
        p.inputs['Emission Color'].default_value = (*colour, 1)
        p.inputs['Emission Strength'].default_value = glow
    return m


def bevelled(ob, width=0.04, segments=3):
    mod = ob.modifiers.new('bevel', 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    return ob


def smooth(ob):
    for f in ob.data.polygons:
        f.use_smooth = True
    return ob


def altar(name, loc, scale=1.0, runner=True):
    """The Rookery's altar: a block of warm marble with a moulded plinth and a heavy top, a sunk panel in its front, gilt bands, and a
    runner of red velvet laid over it hanging down the front. Returns the height of its top."""
    x, y, z = loc
    s = scale
    mar = marble_mat(name + '_marble', (0.6, 0.48, 0.38), rough=0.3, veins=0.12)
    gilt = gold_mat(name + '_gilt', rough=0.3, hammered=0.1)
    bevelled(box(name + '_plinth', (3.6 * s, 2.0 * s, 0.35 * s), (x, y, z + 0.175 * s), mar), 0.05 * s)
    bevelled(box(name + '_body', (3.1 * s, 1.6 * s, 1.15 * s), (x, y, z + 0.35 * s + 0.575 * s), mar), 0.03 * s)
    bevelled(box(name + '_panel', (2.3 * s, 0.06 * s, 0.7 * s), (x, y - 0.81 * s, z + 0.93 * s), mar), 0.02 * s)
    top = z + 1.5 * s
    bevelled(box(name + '_top', (3.6 * s, 2.0 * s, 0.22 * s), (x, y, top - 0.11 * s), mar), 0.06 * s)
    for zz in (z + 0.36 * s, top - 0.23 * s):
        bevelled(box(name + f'_band{zz:.2f}', (3.14 * s, 1.64 * s, 0.06 * s), (x, y, zz), gilt), 0.01 * s)
    # (the top's carving, seen from above: a gilt border inlaid a hand's width in from its edge, a second fine line inside it, gilt
    #  rosettes at its corners, and a sun of gold inlaid in the middle, its rays running out towards the border)
    for k, inset in enumerate((0.14, 0.22)):
        wd, dp, th = 3.6 * s - 2 * inset * s, 2.0 * s - 2 * inset * s, (0.035 if k == 0 else 0.015) * s
        for bx, by, bw, bd in [(0, dp / 2, wd, th), (0, -dp / 2, wd, th), (wd / 2, 0, th, dp), (-wd / 2, 0, th, dp)]:
            box(name + f'_inlay{k}{bx:.2f}{by:.2f}', (bw, bd, 0.006 * s), (x + bx, y + by, top + 0.003 * s), gilt)
    for cx in (-1, 1):
        for cy in (-1, 1):
            ro = mesh_op(bpy.ops.mesh.primitive_torus_add, name + f'_rose{cx}{cy}', gilt, major_radius=0.06 * s, minor_radius=0.014 * s,
                         location=(x + cx * (1.8 - 0.14) * s, y + cy * (1.0 - 0.14) * s, top + 0.004 * s))
            smooth(ro)
    sunr = mesh_op(bpy.ops.mesh.primitive_torus_add, name + '_sunring', gilt, major_radius=0.55 * s, minor_radius=0.012 * s, location=(x, y, top + 0.003 * s))
    sunr.scale = (1, 1, 0.3)
    for i in range(24):
        a = i / 24 * math.tau
        L = (0.38 if i % 2 == 0 else 0.22) * s
        ray = box(name + f'_sunray{i}', (L, 0.012 * s, 0.005 * s), (x + math.cos(a) * (0.6 * s + L / 2), y + math.sin(a) * (0.6 * s + L / 2) * 0.62, top + 0.003 * s), gilt)
        ray.rotation_euler = (0, 0, math.atan2(math.sin(a) * 0.62, math.cos(a)))
    linen = new_mat(name + '_cloth')
    lp = linen.node_tree.nodes['Principled BSDF']
    # (a cloth of deep red velvet, its sheen catching the light, hemmed in gold)
    lp.inputs['Base Color'].default_value = (0.16, 0.008, 0.015, 1)
    lp.inputs['Roughness'].default_value = 0.85
    lp.inputs['Sheen Weight'].default_value = 0.35
    lp.inputs['Sheen Tint'].default_value = (1.0, 0.55, 0.5, 1)
    if not runner:
        return top
    box(name + '_runner', (1.1 * s, 2.06 * s, 0.02 * s), (x, y, top + 0.01 * s), linen)
    box(name + '_drop', (1.1 * s, 0.02 * s, 0.9 * s), (x, y - 1.03 * s, top - 0.45 * s), linen)
    bevelled(box(name + '_hem', (1.12 * s, 0.03 * s, 0.07 * s), (x, y - 1.04 * s, top - 0.88 * s), gilt), 0.005)
    return top


def column(name, loc, h=12.0, r=0.62, mat=None):
    """A pillar of warm marble: a stepped base, a shaft with shallow flutes, a moulded capital."""
    x, y, z = loc
    mat = mat or marble_mat(name + '_m', (0.74, 0.64, 0.52), rough=0.35)
    bevelled(box(name + '_base', (r * 2.8, r * 2.8, 0.5), (x, y, z + 0.25), mat), 0.05)
    bevelled(box(name + '_base2', (r * 2.4, r * 2.4, 0.3), (x, y, z + 0.65), mat), 0.05)
    sh = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_shaft', mat, vertices=24, radius=r, depth=h, location=(x, y, z + 0.8 + h / 2))
    smooth(sh)
    # (the flutes: every other face of the shaft pressed in a little)
    me = sh.data
    for i, v in enumerate(me.vertices):
        a = math.atan2(v.co.y, v.co.x)
        f = 1 - 0.06 * (0.5 + 0.5 * math.cos(a * 12))
        v.co.x *= f
        v.co.y *= f
    bevelled(box(name + '_cap', (r * 2.5, r * 2.5, 0.45), (x, y, z + 0.8 + h + 0.22), mat), 0.06)
    bevelled(box(name + '_abacus', (r * 2.9, r * 2.9, 0.25), (x, y, z + 0.8 + h + 0.57), mat), 0.03)
    return sh


def engraved_gold_mat(name, colour=(1.0, 0.6, 0.16), rough=0.24, glow=0.0):
    """Gold worked by an engraver: fine scrolls cut into it (a twisted wave pattern), the cuts darker and rougher so they read, the raised
    gold bright; with a faint glow of its own if `glow`."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'RINGS'
    wave.inputs['Scale'].default_value = 26.0
    wave.inputs['Distortion'].default_value = 7.0
    wave.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    cut = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, wave.outputs['Fac'], True), 6.0)
    col = nt.nodes.new('ShaderNodeMix')
    col.data_type = 'RGBA'
    nt.links.new(cut, col.inputs['Factor'])
    col.inputs['A'].default_value = (*colour, 1)
    col.inputs['B'].default_value = (colour[0] * 0.35, colour[1] * 0.25, colour[2] * 0.1, 1)
    nt.links.new(col.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(_math(nt, 'ADD', rough, _math(nt, 'MULTIPLY', cut, 0.35)), p.inputs['Roughness'])
    p.inputs['Metallic'].default_value = 1.0
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.6
    b.inputs['Distance'].default_value = 0.002
    nt.links.new(_math(nt, 'SUBTRACT', 1.0, cut), b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    if glow:
        p.inputs['Emission Color'].default_value = (*colour, 1)
        p.inputs['Emission Strength'].default_value = glow
    return m


def ruby_mat(name):
    """A cut ruby: deep red, clear and glassy, a clear coat for its sharp highlights, a little of its own glow so it burns in the light."""
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.6, 0.01, 0.04, 1)
    p.inputs['Roughness'].default_value = 0.02
    p.inputs['IOR'].default_value = 1.77
    p.inputs['Transmission Weight'].default_value = 0.45
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Emission Color'].default_value = (1.0, 0.05, 0.1, 1)
    p.inputs['Emission Strength'].default_value = 0.25
    return m


def blade(name, mat, w, h, th=0.012, bevel=0.004):
    """A ray of the crown: a blade of gold tapering to a point, a raised ridge down its middle, its edges bevelled so they catch the light."""
    me = bpy.data.meshes.new(name)
    vs = [(-w, -th, 0), (w, -th, 0), (0, -th * 2.6, h * 0.55), (0, -th, h), (-w, th, 0), (w, th, 0), (0, th, h)]
    me.from_pydata(vs, [], [(0, 1, 2), (1, 3, 2), (2, 3, 0), (4, 6, 5), (0, 4, 5, 1), (1, 5, 6, 3), (0, 3, 6, 4)])
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    mod = ob.modifiers.new('bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = 2
    return ob


def crown(name, loc, r=0.42, glow=0.4):
    """The Sun-Crown, a crown of beaten and engraved gold: a band with beaded rims and an engraved scroll, two layers of blades like rays
    (long and short in front, taller ones behind them between), each blade bevelled with a ridge and a gold bead at its tip; cut rubies in
    gold settings round the band, and at the brow a great oval sunstone in its bezel, glowing with a sheen."""
    import bmesh
    x, y, z = loc
    g = engraved_gold_mat(name + '_gold', glow=glow * 0.4)
    plain = gold_mat(name + '_plain', rough=0.18, hammered=0.15, glow=glow * 0.3)
    band = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_band', g, vertices=64, radius=r, depth=0.18, location=(x, y, z + 0.09))
    bm = bmesh.new()
    bm.from_mesh(band.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.z) > 0.9], context='FACES')
    bm.to_mesh(band.data)
    bm.free()
    mod = band.modifiers.new('solid', 'SOLIDIFY')
    mod.thickness = 0.035
    mod = band.modifiers.new('bevel', 'BEVEL')
    mod.width = 0.006
    mod.segments = 2
    smooth(band)
    # (beaded rims, top and bottom)
    for zz in (0.012, 0.172):
        for i in range(56):
            a = i / 56 * math.tau
            bead = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + f'_bead{zz}{i}', plain, segments=8, ring_count=5, radius=0.011,
                           location=(x + math.cos(a) * (r + 0.006), y + math.sin(a) * (r + 0.006), z + zz))
            smooth(bead)
    # (the rays: the front layer long and short in turn, the back layer taller, between them)
    n = 14
    for layer, (count, rr, off) in enumerate([(n, r, 0.0), (n // 2, r * 0.9, math.pi / n)]):
        for i in range(count):
            a = i / count * math.tau + off
            long = layer == 1 or i % 2 == 0
            hgt = 0.46 if layer == 1 else (0.34 if long else 0.2)
            w = 0.05 if layer == 1 else (0.07 if long else 0.05)
            sp = blade(name + f'_ray{layer}_{i}', plain if layer == 1 else g, w, hgt)
            sp.location = (x + math.cos(a) * rr, y + math.sin(a) * rr, z + 0.17)
            sp.rotation_euler = (0, 0, a - math.pi / 2)
            sp.rotation_euler.rotate_axis('X', -0.18 if layer == 0 else -0.1)
            if long:
                tip = Vector((0, -0.01, hgt))
                tip.rotate(sp.rotation_euler)
                mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + f'_tip{layer}_{i}', plain, segments=10, ring_count=6, radius=0.016,
                        location=(sp.location.x + tip.x, sp.location.y + tip.y, sp.location.z + tip.z))
    # (the rubies: cut stones, flat-faceted, each in a gold bezel)
    ruby = ruby_mat(name + '_ruby')
    for i in range(1, 8):
        a = -math.pi / 2 + i / 8 * math.tau
        px, py = x + math.cos(a) * (r + 0.025), y + math.sin(a) * (r + 0.025)
        gem = mesh_op(bpy.ops.mesh.primitive_ico_sphere_add, name + f'_gem{i}', ruby, subdivisions=1, radius=0.028, location=(px, py, z + 0.09))
        gem.scale = (1, 1, 1.25)
        gem.rotation_euler = (0, 0, a)
        bz = mesh_op(bpy.ops.mesh.primitive_torus_add, name + f'_bezel{i}', plain, major_radius=0.03, minor_radius=0.007, location=(px, py, z + 0.09))
        bz.rotation_euler = (math.pi / 2, 0, a + math.pi / 2)
    # (the sunstone at the brow: an oval cabochon of warm amber, glowing, with a clear coat for its sheen, in a gold bezel)
    sun = new_mat(name + '_sunstone')
    sp_ = sun.node_tree.nodes['Principled BSDF']
    sp_.inputs['Base Color'].default_value = (0.85, 0.28, 0.02, 1)
    sp_.inputs['Roughness'].default_value = 0.08
    sp_.inputs['Coat Weight'].default_value = 1.0
    sp_.inputs['Emission Color'].default_value = (1.0, 0.32, 0.04, 1)
    sp_.inputs['Emission Strength'].default_value = 0.45
    sp_.inputs['Subsurface Weight'].default_value = 0.5
    st = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + '_stone', sun, segments=24, ring_count=12, radius=0.06, location=(x, y - r - 0.035, z + 0.09))
    st.scale = (1.0, 0.45, 1.3)
    smooth(st)
    bz = mesh_op(bpy.ops.mesh.primitive_torus_add, name + '_sunbezel', plain, major_radius=0.064, minor_radius=0.01, location=(x, y - r - 0.03, z + 0.09))
    bz.rotation_euler = (math.pi / 2, 0, 0)
    bz.scale = (1.0, 1.3, 1.0)
    return g


def lantern(name, loc, s=1.0):
    """Gwen's hearth-lamp, from the tavern door: a lantern of dark iron posts with a brass base and roof, four panes of old glass, a cap of
    lit glass on its roof, a ring to hang it by, and a flame inside (a glowing teardrop and its own light). Returns (flame material, its
    light, the flame) to brighten."""
    x, y, z = loc
    iron = new_mat(name + '_iron')
    ip = iron.node_tree.nodes['Principled BSDF']
    ip.inputs['Base Color'].default_value = (0.05, 0.045, 0.04, 1)
    ip.inputs['Metallic'].default_value = 0.9
    ip.inputs['Roughness'].default_value = 0.45
    brass = gold_mat(name + '_brass', rough=0.3, colour=(0.85, 0.6, 0.3), hammered=0.15)
    glass = new_mat(name + '_glass', blended=True)
    gp = glass.node_tree.nodes['Principled BSDF']
    gp.inputs['Base Color'].default_value = (1.0, 0.92, 0.75, 1)
    gp.inputs['Roughness'].default_value = 0.08
    gp.inputs['Alpha'].default_value = 0.1
    gp.inputs['Emission Color'].default_value = (1.0, 0.75, 0.4, 1)
    gp.inputs['Emission Strength'].default_value = 0.08
    w, hgt = 0.34 * s, 0.5 * s
    bevelled(box(name + '_base', (w + 0.08 * s, w + 0.08 * s, 0.07 * s), (x, y, z + 0.035 * s), brass), 0.01 * s)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(name + f'_post{sx}{sy}', (0.035 * s, 0.035 * s, hgt), (x + sx * w / 2, y + sy * w / 2, z + 0.07 * s + hgt / 2), iron)
    for i, (dx, dy, rot) in enumerate([(0, -1, 0), (0, 1, 0), (-1, 0, math.pi / 2), (1, 0, math.pi / 2)]):
        p = box(name + f'_pane{i}', (w * 0.95, 0.008 * s, hgt * 0.95), (x + dx * w / 2, y + dy * w / 2, z + 0.07 * s + hgt / 2), glass)
        p.rotation_euler = (0, 0, rot)
    bevelled(box(name + '_cap', (w + 0.1 * s, w + 0.1 * s, 0.06 * s), (x, y, z + 0.07 * s + hgt + 0.03 * s), brass), 0.01 * s)
    # (the roof of brass, pierced, and on its top a little cap of lit glass, so the lantern reads as lit from above too)
    roof = mesh_op(bpy.ops.mesh.primitive_cone_add, name + '_roof', brass, vertices=4, radius1=(w + 0.06 * s) * 0.72, radius2=0.06 * s, depth=0.2 * s,
                   location=(x, y, z + 0.07 * s + hgt + 0.16 * s))
    roof.rotation_euler = (0, 0, math.pi / 4)
    capg = glow_mat(name + '_capglass', (1.0, 0.68, 0.3), 2.2)
    cap = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + '_capglass', capg, segments=16, ring_count=8, radius=0.07 * s,
                  location=(x, y, z + 0.07 * s + hgt + 0.27 * s))
    cap.scale = (1, 1, 0.7)
    smooth(cap)
    for k in range(4):
        # (slots of light in the roof's four faces)
        a = k * math.pi / 2
        sl = box(name + f'_slot{k}', (0.05 * s, 0.012 * s, 0.07 * s), (x + math.cos(a) * w * 0.3, y + math.sin(a) * w * 0.3, z + 0.07 * s + hgt + 0.13 * s), capg)
        sl.rotation_euler = (0, 0, a + math.pi / 2)
    ring = mesh_op(bpy.ops.mesh.primitive_torus_add, name + '_ring', brass, major_radius=0.07 * s, minor_radius=0.012 * s, location=(x, y, z + 0.07 * s + hgt + 0.4 * s))
    ring.rotation_euler = (math.pi / 2, 0, 0)
    # (the flame: a glowing teardrop on a stub of candle)
    wax = new_mat(name + '_wax')
    wax.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.95, 0.88, 0.72, 1)
    wax.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0.4
    mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_candle', wax, vertices=16, radius=0.05 * s, depth=0.14 * s, location=(x, y, z + 0.07 * s + 0.07 * s))
    fm = glow_mat(name + '_flame', (1.0, 0.55, 0.18), 3.0)
    fl = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + '_flame', fm, segments=16, ring_count=8, radius=0.04 * s, location=(x, y, z + 0.27 * s))
    fl.scale = (1, 1, 2.1)
    smooth(fl)
    li = light(name + '_light', loc=(x, y, z + 0.3 * s), energy=60 * s * s, colour=(1.0, 0.7, 0.35), radius=0.05 * s)
    return fm, li, fl


def thread(name, loc, s=1.0, glow=6.0):
    """The Dawn-Thread: one long hair of living gold, as stiff as wire, lying in loose coils (a curve with a fine round section, glowing)."""
    x, y, z = loc
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 0.008 * s
    cu.bevel_resolution = 3
    sp = cu.splines.new('NURBS')
    pts = []
    for i in range(60):
        t = i / 59
        a = t * math.tau * 2.4
        rr = (0.25 + 0.18 * t) * s
        pts.append((x + math.cos(a) * rr * (1 + 0.15 * math.sin(a * 3)), y + math.sin(a) * rr * 0.6, z + 0.012 * s + 0.01 * math.sin(a * 5) * s))
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.order_u = 4
    sp.use_endpoint_u = True
    ob = link(bpy.data.objects.new(name, cu))
    m = gold_mat(name + '_m', rough=0.2, colour=(1.0, 0.58, 0.14), hammered=0.0, glow=glow)
    cu.materials.append(m)
    return ob, m


def haze_box(name, size, loc, density=0.02, colour=(1.0, 0.88, 0.7), aniso=0.55):
    """An even haze filling a box round the set, for the light to show in. (A haze in the world itself, as the shared stage lays it, turns
    the world's own light and its background black in this renderer: harmless in Askel's dark, but Aurelan's light is everywhere.)"""
    m = new_mat(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    vol.inputs['Density'].default_value = density
    vol.inputs['Color'].default_value = (*colour, 1)
    vol.inputs['Anisotropy'].default_value = aniso
    nt.links.new(vol.outputs[0], nt.nodes['Material Output'].inputs['Volume'])
    ob = box(name, size, loc, m)
    ob.visible_shadow = False
    return ob
