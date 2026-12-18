"""WARLORD-FILMS-3 (docs/notes/warlord-films-3.md): what the three warlords' films need beyond EIDOLON-FILM's stage (`tools/eidolon-film/
stage.py`, used as it is): rivers of lava, falling sparks, ash and cherry petals, paper lanterns, gears, crystals, a pour of molten metal,
and a painting that can fade or darken. Every piece moves by a function of the shot's time, as the stage's own do, so any frame renders
alone and the same every time.

Candidates for the shared kit (`tools/eidolon-film/`): `lava_mat` / `ribbon`, `Sparks`, `Flakes` (ash, petals, snow), `paper_lantern`,
`gear`, `crystal`, `card_fade` / `card_tint`.
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolon-film'))
import bmesh
import bpy
from mathutils import Euler, Vector
from stage import card_mat, glow_mat, hash1, light, link, new_mat, plane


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


def _obj(name, me, mat=None):
    if mat:
        me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


# ---- paintings ------------------------------------------------------------------------------------------------------------------------

def card_fade(mat):
    """A card's see-through made adjustable: its alpha times a value named 'fade' (1 shows it whole, 0 hides it)."""
    nt = mat.node_tree
    p = nt.nodes['Principled BSDF']
    img = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    v = nt.nodes.new('ShaderNodeValue')
    v.name = 'fade'
    v.outputs[0].default_value = 1.0
    nt.links.new(_math(nt, 'MULTIPLY', img.outputs['Alpha'], v.outputs[0]), p.inputs['Alpha'])
    return mat


def set_fade(mat, k):
    mat.node_tree.nodes['fade'].outputs[0].default_value = k


def card_tint(mat, rgb):
    """The colour a card's painting is multiplied by (the stage's `card_mat` tint), changed in a shot: a figure kept in shadow, then lit."""
    mix = next(n for n in mat.node_tree.nodes if n.type == 'MIX')
    mix.inputs['B'].default_value = (*rgb, 1)


# ---- lava and molten metal ------------------------------------------------------------------------------------------------------------

def lava_mat(name, scale=1.4, crust=(0.006, 0.004, 0.003), hot=(1.0, 0.3, 0.03), white=(1.0, 0.8, 0.45), strength=9.0, crusted=0.5, edge=True, seams=0.75):
    """Lava (or molten metal, with less crust): a churning heat flowing along the ribbon's length (`tick_lava`), plates of black crust
    floating on it (`crusted`, 0 none to 1 mostly crust), white-gold where it is hottest; dim and crusted towards its banks (`edge`)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*crust, 1)
    p.inputs['Roughness'].default_value = 0.95
    p.inputs['Specular IOR Level'].default_value = 0.05
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'flow'
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.name = 'churn'
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 7.0
    noise.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.name = 'plates'
    vo.voronoi_dimensions = '4D'
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = scale * 3.5
    vo.inputs['Randomness'].default_value = 1.0
    nt.links.new(mp.outputs['Vector'], vo.inputs['Vector'])
    # (the crust: plates, thinner where the heat is high; the seams between them always glow)
    seam = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', vo.outputs['Distance'], 0.08), True)
    heat = _math(nt, 'ADD', _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', noise.outputs['Fac'], 0.5 - 0.5 * (1 - crusted) * 0.6), 2.2), 0.0)
    heat = _math(nt, 'MAXIMUM', _math(nt, 'MINIMUM', heat, 1.0), _math(nt, 'MULTIPLY', seam, seams))
    if edge:
        uvm = nt.nodes.new('ShaderNodeUVMap')
        uvm.uv_map = 'across'
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(uvm.outputs['UV'], sep.inputs['Vector'])
        c = _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', _math(nt, 'MULTIPLY', sep.outputs['X'], 2.0), 1.0))
        bank = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'POWER', c, 3.0), True)
        heat = _math(nt, 'MULTIPLY', heat, bank)
    heat = _math(nt, 'MAXIMUM', heat, 0.0)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (0.05, 0.005, 0.0, 1)
    els[1].position, els[1].color = 1.0, (*white, 1)
    e = els.new(0.45)
    e.color = (*hot, 1)
    nt.links.new(heat, ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    bright = nt.nodes.new('ShaderNodeValue')
    bright.name = 'bright'
    bright.outputs[0].default_value = strength
    nt.links.new(_math(nt, 'MULTIPLY', _math(nt, 'POWER', heat, 1.5), bright.outputs[0]), p.inputs['Emission Strength'])
    return m


def tick_lava(mat, t, speed=0.25, churn=0.08, bright=None):
    nt = mat.node_tree
    nt.nodes['flow'].inputs['Location'].default_value = (0, -speed * t, 0)
    nt.nodes['churn'].inputs['W'].default_value = t * churn
    nt.nodes['plates'].inputs['W'].default_value = t * churn * 0.6
    if bright is not None:
        nt.nodes['bright'].outputs[0].default_value = bright


def ribbon(name, pts, width, mat=None, z=None, widths=None, sub=3):
    """A ribbon laid along points (x, y, z) `width` wide (or a width a point): a river of lava on the ground, or a pour falling through
    the air (its points then running down, and it facing -y). Its UVs in metres (u across, v along), and a second map, 'across', 0 to 1."""
    P = [Vector(p) for p in pts]
    # (smoothed: each segment cut in `sub` with a Catmull-Rom curve through the points)
    S = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(sub):
            s = k / sub
            S.append(0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s ** 3))
    S.append(P[-1])
    W = widths and [widths[min(len(widths) - 1, int(i / sub))] for i in range(len(S))] or [width] * len(S)
    vs, uv, ac, fs = [], [], [], []
    dist = 0.0
    for i, p in enumerate(S):
        d = (S[min(i + 1, len(S) - 1)] - S[max(i - 1, 0)])
        flat = abs(d.z) < max(abs(d.x), abs(d.y))
        side = (Vector((-d.y, d.x, 0)) if flat else Vector((1, 0, 0))).normalized() * (W[i] / 2)
        if i:
            dist += (S[i] - S[i - 1]).length
        vs += [p - side, p + side]
        uv += [(0, dist), (W[i], dist)]
        ac += [(0, 0), (1, 0)]
        if i:
            a = 2 * (i - 1)
            fs.append((a, a + 1, a + 3, a + 2))
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in vs], [], fs)
    u1 = me.uv_layers.new(name='UVMap')
    u2 = me.uv_layers.new(name='across')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            u1.data[li].uv = uv[vi]
            u2.data[li].uv = ac[vi]
    ob = _obj(name, me, mat)
    ob.visible_shadow = False
    return ob


# ---- sparks, ash and petals -----------------------------------------------------------------------------------------------------------

def _octa(name):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], [], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
    return me


class Sparks:
    """Sparks thrown from a point (`at`): each flies out along its own fixed direction in a cone about `aim`, falls under gravity and dies
    in `life` seconds, then is thrown again; drawn as a streak along its flight. `rate` (0 to 1, per update) thins them; `burst` throws
    them harder."""

    def __init__(self, name, n, at, aim=(0, 0, 1), cone=0.7, speed=4.0, life=0.9, size=0.012, colour=(1.0, 0.7, 0.3), strength=40.0, seed=0, gravity=9.0):
        self.at, self.aim, self.cone, self.speed, self.life, self.size, self.seed, self.g = Vector(at), Vector(aim).normalized(), cone, speed, life, size, seed, gravity
        me = _octa(name)
        me.materials.append(glow_mat(name + '_m', colour, strength))
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, rate=1.0, burst=0.0, at=None):
        o = Vector(at) if at else self.at
        base = self.aim
        right = base.cross(Vector((0, 0, 1)) if abs(base.z) < 0.9 else Vector((1, 0, 0))).normalized()
        up = right.cross(base).normalized()
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            life = self.life * (0.6 + 0.8 * h(1))
            age = (t + h(2) * life * 3) % life
            cycle = math.floor((t + h(2) * life * 3) / life)
            hh = lambda k: hash1(i * 31 + cycle, self.seed * 7 + k)
            if hh(9) > rate:
                ob.scale = (0, 0, 0)
                continue
            a, r = hh(3) * math.tau, self.cone * math.sqrt(hh(4))
            d = (base + right * math.cos(a) * r + up * math.sin(a) * r).normalized()
            v = d * self.speed * (0.5 + hh(5)) * (1 + burst)
            pos = o + v * age + Vector((0, 0, -0.5 * self.g * age * age))
            vel = v + Vector((0, 0, -self.g * age))
            ob.location = pos
            ob.rotation_euler = vel.to_track_quat('Z', 'Y').to_euler()
            fade = (1 - age / life) ** 0.7
            s = self.size * fade * (0.6 + 0.8 * hh(6))
            ob.scale = (s, s, s * (2 + vel.length * 2.2))


def petal_mesh(name):
    """A cherry petal: a small cupped oval with a notch at its tip, bent a little."""
    vs, fs = [(0, 0, 0)], []
    n = 10
    for k in range(n + 1):
        a = math.pi * k / n
        x = math.sin(a) * 0.5
        y = (1 - math.cos(a)) * 0.5
        notch = 0.12 * math.exp(-((k - n / 2) ** 2) / 1.5)
        vs.append((x * 0.9, y - notch, x * x * 0.4))
        vs.append((-x * 0.9, y - notch, x * x * 0.4))
    # (a fan from the base)
    left = [1 + 2 * k for k in range(n + 1)]
    right = [2 + 2 * k for k in range(n + 1)]
    for k in range(n):
        fs.append((0, left[k], left[k + 1]))
        fs.append((0, right[k + 1], right[k]))
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    return me


def petal_mat(name, light_=(1.0, 0.62, 0.78), dark=(0.06, 0.0, 0.05), glow=0.25):
    """A petal: pink, lit through (a little glow of its own), turned towards a bruised near-black by 'dark' (0 to 1)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.name = 'dark'
    mix.inputs['A'].default_value = (*light_, 1)
    mix.inputs['B'].default_value = (*dark, 1)
    mix.inputs['Factor'].default_value = 0.0
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(mix.outputs['Result'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = glow
    p.inputs['Roughness'].default_value = 0.5
    m['glow'] = glow
    return m


class Flakes:
    """Flakes drifting through a box (`lo` to `hi`): cherry petals or ash, each falling at its own pace with a flutter, blown by `wind`,
    tumbling, wrapping round to the top. `mesh` one shared shape (a petal) or None for small dull octahedra (ash)."""

    def __init__(self, name, n, lo, hi, mat, size=0.06, fall=0.6, mesh=None, seed=0, tumble=2.0):
        self.lo, self.hi, self.size, self.fall, self.seed, self.tumble = Vector(lo), Vector(hi), size, fall, seed, tumble
        me = mesh or _octa(name)
        me.materials.append(mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, wind=(0.0, 0.0), density=1.0, swirl=0.0, centre=(0, 0)):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 11 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            sp = self.fall * (0.6 + 0.8 * h(1))
            life = (h(2) + t * sp / max(0.01, span.z)) % 1.0
            z = self.hi.z - span.z * life
            fl = math.sin(t * (1.5 + h(4) * 2) + h(5) * 9) * 0.25
            x = self.lo.x + (h(3) * span.x + wind[0] * life * span.z + fl) % span.x
            y = self.lo.y + (h(6) * span.y + wind[1] * life * span.z) % span.y
            if swirl:
                cx, cy = centre
                a = swirl * t * (0.6 + h(8))
                dx, dy = x - cx, y - cy
                x, y = cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)
            ob.location = (x, y, z)
            tb = self.tumble * (0.5 + h(7))
            ob.rotation_euler = (t * tb + h(10) * 6, t * tb * 0.7 + h(11) * 6, h(12) * 6 + t * 0.3)
            s = self.size * (0.6 + 0.8 * h(13)) * min(1.0, life * 12, (1 - life) * 12)
            ob.scale = (s, s, s)


# ---- lanterns -------------------------------------------------------------------------------------------------------------------------

def paper_lantern(name, loc, r=0.32, colour=(1.0, 0.16, 0.04), light_colour=(1.0, 0.55, 0.25), energy=60, seed=0.0):
    """A round paper lantern hung from a cord: a ribbed paper globe (bamboo ribs as dark bands), a black lacquered cap above and below,
    and a candle in it (a light, and the paper's glow). Returns a dict: the paper's material (its 'lit' value 0 to 1, its 'hue' mix to
    `cold` colours) and the light; `lantern_glow` sets it."""
    x, y, z = loc
    m = new_mat(name + '_paper')
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Z'
    wave.inputs['Scale'].default_value = 7.0
    wave.inputs['Distortion'].default_value = 0.3
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    rib = _math(nt, 'POWER', wave.outputs['Fac'], 0.25)
    hue = nt.nodes.new('ShaderNodeMix')
    hue.data_type = 'RGBA'
    hue.name = 'hue'
    hue.inputs['A'].default_value = (*colour, 1)
    hue.inputs['B'].default_value = (0.08, 0.3, 1.0, 1)
    hue.inputs['Factor'].default_value = 0.0
    nt.links.new(hue.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(hue.outputs['Result'], p.inputs['Emission Color'])
    lit = nt.nodes.new('ShaderNodeValue')
    lit.name = 'lit'
    # (brighter at the globe's waist, where the candle is nearest the paper)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    waist = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'ABSOLUTE', _math(nt, 'MULTIPLY', sep.outputs['Z'], 1.2)), True)
    nt.links.new(_math(nt, 'ADD', 0.06, _math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', rib, _math(nt, 'ADD', 0.35, waist)), _math(nt, 'MULTIPLY', lit.outputs[0], 1.6))), p.inputs['Emission Strength'])
    p.inputs['Roughness'].default_value = 0.8
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=(x, y, z))
    globe = bpy.context.object
    globe.name = name
    globe.scale = (1, 1, 1.18)
    globe.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    lac = new_mat(name + '_lac')
    lp = lac.node_tree.nodes['Principled BSDF']
    lp.inputs['Base Color'].default_value = (0.012, 0.01, 0.01, 1)
    lp.inputs['Roughness'].default_value = 0.25
    for k, zz in (('top', z + r * 1.1), ('foot', z - r * 1.1)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r * 0.55, depth=r * 0.22, location=(x, y, zz))
        bpy.context.object.name = f'{name}_{k}'
        bpy.context.object.data.materials.append(lac)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.008, depth=3.0, location=(x, y, z + r * 1.2 + 1.5))
    bpy.context.object.name = name + '_cord'
    bpy.context.object.data.materials.append(lac)
    lt = light(name + '_light', loc=(x, y, z), energy=energy, colour=light_colour, radius=r * 0.6)
    # (its caps, cord and light hung on the globe, so a sway moves the whole lantern)
    for ob in [o for o in bpy.data.objects if o.name.startswith(name + '_') and o.parent is None]:
        ob.parent = globe
        ob.matrix_parent_inverse = globe.matrix_world.inverted()
    return {'mat': m, 'light': lt, 'globe': globe, 'seed': seed, 'energy': energy, 'home': (x, y, z), 'halo': None}


def lantern_halo(lan, size_=1.6, colour=(1.0, 0.45, 0.12)):
    """A soft glow round a lantern in the night air: a card behind the globe, brightest at its middle and fading to nothing at its rim
    (the glow a camera sees round a lamp in damp air). `lantern_glow` sets its strength with the lantern's."""
    m = new_mat(lan['globe'].name + '_halo', blended=True)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (-0.5, -0.5, 0)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    nt.links.new(mp.outputs['Vector'], ln.inputs[0])
    fall = _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'MULTIPLY', ln.outputs['Value'], 2.0), True), 2.4)
    e = nt.nodes.new('ShaderNodeEmission')
    e.name = 'halo'
    e.inputs['Color'].default_value = (*colour, 1)
    e.inputs['Strength'].default_value = 0.0
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(fall, mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(e.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    x, y, z = lan['home']
    ob = plane(lan['globe'].name + '_haloCard', size_, size_, m)
    ob.location = (x, y + 0.05, z)
    ob.visible_shadow = False
    ob.parent = lan['globe']
    ob.matrix_parent_inverse = lan['globe'].matrix_world.inverted()
    lan['halo'] = e
    return e


def lantern_sway(lan, t, amount=0.04):
    """A hung lantern swaying a little in the night air, each to its own time."""
    sd = lan['seed']
    a = amount * math.sin(t * 1.3 + sd * 2.1) + amount * 0.4 * math.sin(t * 2.9 + sd)
    x, y, z = lan['home']
    lan['globe'].rotation_euler = (0.5 * a, a, 0)
    lan['globe'].location = (x + a * 1.2, y, z - abs(a) * 0.3)


def lantern_glow(lan, k, t=0.0, cold=0.0, cold_light=(0.3, 0.6, 1.0), warm_light=(1.0, 0.55, 0.25)):
    """A lantern lit to `k` (0 dark to 1), flickering a little, and turned from its paper's colour to a cold foxfire blue by `cold`."""
    nt = lan['mat'].node_tree
    fl = 1 + 0.12 * math.sin(t * 9 + lan['seed'] * 5) + 0.06 * math.sin(t * 23 + lan['seed'])
    nt.nodes['lit'].outputs[0].default_value = k * fl
    nt.nodes['hue'].inputs['Factor'].default_value = cold
    lan['light'].data.energy = lan['energy'] * k * fl
    lan['light'].data.color = tuple(a + (b - a) * cold for a, b in zip(warm_light, cold_light))
    if lan.get('halo'):
        lan['halo'].inputs['Strength'].default_value = lan.get('halo_k', 1.0) * k * fl
        lan['halo'].inputs['Color'].default_value = (*(a + (b - a) * cold for a, b in zip(warm_light, cold_light)), 1)


# ---- the forge's iron and the deep's crystal ------------------------------------------------------------------------------------------

def gear(name, teeth=16, r=1.0, depth=0.18, mat=None, tooth=0.12, hole=0.55, spokes=5):
    """A cast-iron gear wheel facing -y: a toothed rim (its teeth tapered), an open middle with `spokes` and a hub. Turned about its own
    y axis by the shot (`rotation_euler.y`)."""
    bm = bmesh.new()
    outer, inner = [], []
    n = teeth * 4
    for k in range(n):
        a = math.tau * k / n
        phase = k % 4
        rr = r + (tooth if phase in (1, 2) else 0.0)
        # (the tooth's sides tapered: its tip a little narrower than its root)
        aa = a + (math.tau / n) * (0.18 if phase == 1 else -0.18 if phase == 2 else 0)
        outer.append(bm.verts.new((math.cos(aa) * rr, 0, math.sin(aa) * rr)))
        inner.append(bm.verts.new((math.cos(a) * r * (1 - 0.14), 0, math.sin(a) * r * (1 - 0.14))))
    for k in range(n):
        bm.faces.new((outer[k], outer[(k + 1) % n], inner[(k + 1) % n], inner[k]))
    ret = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in ret['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    rim = _obj(name, me, mat)
    for s in range(spokes):
        a = math.tau * s / spokes
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(a) * r * 0.45, depth / 2, math.sin(a) * r * 0.45))
        sp = bpy.context.object
        sp.name = f'{name}_spoke{s}'
        sp.scale = (r * 0.82, depth * 0.7, r * 0.1)
        sp.rotation_euler = (0, -a, 0)
        sp.data.materials.append(mat)
        sp.parent = rim
        sp.matrix_parent_inverse = rim.matrix_world.inverted()
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=r * 0.2, depth=depth * 1.6, location=(0, depth / 2, 0), rotation=(math.pi / 2, 0, 0))
    hub = bpy.context.object
    hub.name = name + '_hub'
    hub.data.materials.append(mat)
    hub.parent = rim
    return rim


def crystal_mat(name, colour=(0.25, 0.45, 1.0), deep=(0.02, 0.04, 0.16), strength=2.0):
    """Crystal: a dark body lit from within, its light gathering towards its tip and its facets' edges ('glow', set per frame), a hard
    glint of the scene's lights on its faces."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*deep, 1)
    p.inputs['Roughness'].default_value = 0.15
    p.inputs['Specular IOR Level'].default_value = 0.12
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.45
    g = nt.nodes.new('ShaderNodeValue')
    g.name = 'glow'
    g.outputs[0].default_value = strength
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 4.0
    # (a deep colour through its body, the light rising up it to a bright tip, brightest at its edges)
    up = _math(nt, 'POWER', sep.outputs['Z'], 1.8)
    inner = _math(nt, 'ADD', _math(nt, 'MULTIPLY', up, 1.4), _math(nt, 'MULTIPLY', lw.outputs['Facing'], 0.9))
    inner = _math(nt, 'MULTIPLY', inner, _math(nt, 'ADD', 0.55, _math(nt, 'MULTIPLY', noise.outputs['Fac'], 0.9)))
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*(c * 0.25 for c in colour), 1)
    els[1].position, els[1].color = 1.0, (*(0.6 + 0.4 * c for c in colour), 1)
    e = els.new(0.55)
    e.color = (*colour, 1)
    nt.links.new(_math(nt, 'MULTIPLY', inner, 0.6), ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    nt.links.new(_math(nt, 'MULTIPLY', inner, g.outputs[0]), p.inputs['Emission Strength'])
    return m


def crystal(name, loc, h=1.6, r=0.22, tilt=(0, 0), turn=0.0, mat=None):
    """A crystal: a six-sided prism narrowing a little up its length to a pointed tip, standing at `loc`, leant by `tilt` (radians about
    x, y)."""
    vs, fs = [], []
    for k in range(6):
        a = math.tau * k / 6
        vs.append((math.cos(a) * r, math.sin(a) * r, 0))
    for k in range(6):
        a = math.tau * k / 6
        vs.append((math.cos(a) * r * 0.82, math.sin(a) * r * 0.82, h))
    vs.append((0, 0, h + r * 2.2))
    for k in range(6):
        fs.append((k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k))
        fs.append((6 + k, 6 + (k + 1) % 6, 12))
    fs.append(tuple(reversed(range(6))))
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    ob = _obj(name, me, mat)
    ob.location = loc
    ob.rotation_euler = (tilt[0], tilt[1], turn)
    return ob


def set_glow(mat, v):
    mat.node_tree.nodes['glow'].outputs[0].default_value = v


def crucible(name, loc, r=0.9, mat=None, molten=None, tilt=0.5):
    """A great iron crucible on its trunnions, tipped by `tilt` (radians) towards -x, molten metal at its brim."""
    x, y, z = loc
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r * 0.7, radius2=r, depth=r * 1.4, location=(0, 0, 0), end_fill_type='NOTHING')
    pot = bpy.context.object
    pot.name = name
    pot.data.materials.append(mat)
    mod = pot.modifiers.new('wall', 'SOLIDIFY')
    mod.thickness = 0.08
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r * 0.94, depth=0.02, location=(0, 0, r * 0.55))
    top = bpy.context.object
    top.name = name + '_melt'
    top.data.materials.append(molten)
    top.parent = pot
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.02, minor_radius=0.07, location=(0, 0, r * 0.7))
    lip = bpy.context.object
    lip.name = name + '_lip'
    lip.data.materials.append(mat)
    lip.parent = pot
    pot.location = loc
    pot.rotation_euler = (0, -tilt, 0)
    return pot
