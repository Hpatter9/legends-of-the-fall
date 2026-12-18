"""WARLORD-FILMS-2 (docs/notes/warlord-films-2.md): what the warlords' films add to EIDOLON-FILM's stage (`tools/eidolon-film/stage.py`,
used as it is, never edited): the paintings these films are shot on, and the things the three sets are built of that Askel's films had no
call for: living roots and hanging moss (curves with bark on them, writhing by the shot's time), black water, drifting lights that wander
and blink (fireflies, spores, snow, dust), dressed stone walls, a turning maze, rocks, snow and ice that ripples.

As in the kit, everything moves by functions of the shot's time: no keyframes and no simulation, so any frame renders alone.
"""
import math, os, sys
from PIL import Image, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from mathutils import Vector
from stage import glow_mat, hash1, link, new_mat, wobble, card_mat, plane, mesh_op, clamp

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
CACHE = os.path.join(ROOT, 'out', 'warlord-films-2', 'art')
# (a painting delivered later under a stand-in's name, docs/notes/warlord-films-2-art-prompts.md, is used in its place)
DELIVERED = os.path.join(ROOT, 'src', 'art', 'warlord-films')


# ---- the paintings ---------------------------------------------------------------------------------------------------------------------

def _trim(im, pad=8):
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def _cine(name, cut=True):
    im = Image.open(os.path.join(ROOT, 'src/art/cine', name + '.webp'))
    return _trim(im.convert('RGBA')) if cut else im.convert('RGB')


def _statue():
    """A minotaur of the maze turned to stone by the gorgons: the painting made grey, its lights flattened, a cold cast in its shadows."""
    im = _cine('foe-mazeMino1')
    a = im.getchannel('A')
    g = ImageOps.autocontrast(im.convert('L'), cutoff=2)
    g = g.point(lambda v: int(40 + v * 0.62))
    rgb = Image.merge('RGB', (g.point(lambda v: int(v * 0.96)), g.point(lambda v: int(v * 0.97)), g))
    rgb.putalpha(a)
    return rgb


SOURCES = {
    'swamp': lambda: _cine('land-swamp', False),
    'forest': lambda: _cine('land-forest', False),
    'temple': lambda: _cine('land-temple', False),
    # (the highlands have no land painting of their own: the snow land stands in, docs/notes/warlord-films-2-art-prompts.md)
    'highlands': lambda: _cine('land-snow', False),
    'spearlord': lambda: _cine('foe-forestBoss3'),
    'satyr': lambda: _cine('foe-groveSatyr1'),
    'champion': lambda: _cine('foe-minotaurChampion'),
    'gorgon': lambda: _cine('foe-gorgonQueen'),
    'statue': _statue,
    'horned': lambda: _cine('foe-hornedOgre'),
    'clan-ogre': lambda: _cine('foe-clanOgre'),
    'shaman': lambda: _cine('foe-shamanKing'),
}


def art(name):
    for ext in ('png', 'webp'):
        p = os.path.join(DELIVERED, f'{name}.{ext}')
        if os.path.exists(p):
            return p
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'{name}.png')
    if not os.path.exists(p):
        SOURCES[name]().save(p)
    return p


def size(name):
    return Image.open(art(name)).size


def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1), crop_top=0.0):
    """A painting far back, behind everything (lit a little by the scene, mostly by itself)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0, tint=(1, 1, 1)):
    """A cut-out painting standing in the set, `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7, tint=tint)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def set_tint(mat, rgb):
    for n in mat.node_tree.nodes:
        if n.type == 'MIX' and n.data_type == 'RGBA':
            n.inputs['B'].default_value = (*rgb, 1)


# ---- small node helper ----------------------------------------------------------------------------------------------------------------

class Nodes:
    def __init__(self, mat):
        self.nt = mat.node_tree

    def new(self, kind, **inputs):
        n = self.nt.nodes.new(kind)
        for k, v in inputs.items():
            self.put(n.inputs[k], v)
        return n

    def put(self, sock, v):
        if hasattr(v, 'is_output') or hasattr(v, 'links'):
            self.nt.links.new(v, sock)
        else:
            sock.default_value = v

    def math(self, op, a, b=None, clamp_=False):
        n = self.nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is not None:
                self.put(n.inputs[i], v)
        return n.outputs[0]

    def ramp(self, fac, stops):
        r = self.nt.nodes.new('ShaderNodeValToRGB')
        els = r.color_ramp.elements
        els[0].position, els[0].color = stops[0][0], (*stops[0][1], 1)
        els[1].position, els[1].color = stops[-1][0], (*stops[-1][1], 1)
        for p, c in stops[1:-1]:
            e = els.new(p)
            e.color = (*c, 1)
        self.put(r.inputs['Fac'], fac)
        return r.outputs['Color']

    def link(self, a, b):
        self.nt.links.new(a, b)


# ---- materials ------------------------------------------------------------------------------------------------------------------------

def bark_mat(name, colour=(0.022, 0.014, 0.008), moss=(0.035, 0.06, 0.012), mossy=0.5, rough=0.85):
    """Old bark: long fibres (a noise stretched along the root), deep cracks (a Voronoi's edges), moss in the hollows."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping', Scale=(2.6, 2.6, 0.7))
    N.link(tc.outputs['Object'], mp.inputs['Vector'])
    fib = N.new('ShaderNodeTexNoise', Scale=5.0, Detail=10.0, Roughness=0.65)
    N.link(mp.outputs['Vector'], fib.inputs['Vector'])
    cr = N.new('ShaderNodeTexVoronoi', Scale=2.2)
    cr.feature = 'DISTANCE_TO_EDGE'
    N.link(mp.outputs['Vector'], cr.inputs['Vector'])
    crack = N.math('SUBTRACT', 1.0, N.math('DIVIDE', cr.outputs['Distance'], 0.12), True)
    blot = N.new('ShaderNodeTexNoise', Scale=1.6, Detail=4.0)
    N.link(tc.outputs['Object'], blot.inputs['Vector'])
    base = N.ramp(fib.outputs['Fac'], [(0.3, tuple(c * 0.5 for c in colour)), (0.7, tuple(c * 1.7 for c in colour))])
    mix = N.new('ShaderNodeMix', Factor=N.math('MULTIPLY', N.math('SUBTRACT', blot.outputs['Fac'], 1 - mossy * 0.55, True), 3.0, True))
    mix.data_type = 'RGBA'
    N.link(base, mix.inputs['A'])
    mix.inputs['B'].default_value = (*moss, 1)
    dark = N.new('ShaderNodeMix', Factor=N.math('MULTIPLY', crack, 0.85))
    dark.data_type = 'RGBA'
    N.link(mix.outputs['Result'], dark.inputs['A'])
    dark.inputs['B'].default_value = (0.004, 0.003, 0.002, 1)
    N.link(dark.outputs['Result'], p.inputs['Base Color'])
    b = N.new('ShaderNodeBump', Strength=1.0, Distance=0.3)
    N.link(N.math('SUBTRACT', fib.outputs['Fac'], N.math('MULTIPLY', crack, 0.8)), b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.2
    return m


def water_mat(name, colour=(0.004, 0.008, 0.006), ripple=0.12, scale=3.0):
    """Black still water: glossy, a fine slow ripple in its bump (`tick_water`), and rings that spread from a point (`ring_at`, `ring_k`)."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = 0.04
    p.inputs['Specular IOR Level'].default_value = 0.7
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.name = 'flow'
    N.link(tc.outputs['Object'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise', Scale=scale, Detail=3.0)
    n.noise_dimensions = '4D'
    n.name = 'churn'
    N.link(mp.outputs['Vector'], n.inputs['Vector'])
    # (rings from a point: a sine of the distance moving outwards, fading as it goes)
    ctr = N.new('ShaderNodeCombineXYZ')
    ctr.name = 'centre'
    d = N.new('ShaderNodeVectorMath')
    d.operation = 'DISTANCE'
    N.link(tc.outputs['Object'], d.inputs[0])
    N.link(ctr.outputs[0], d.inputs[1])
    rk = N.new('ShaderNodeValue')
    rk.name = 'ringk'
    ra = N.new('ShaderNodeValue')
    ra.name = 'ringa'
    wave = N.math('SINE', N.math('MULTIPLY', N.math('SUBTRACT', d.outputs['Value'], rk.outputs[0]), 18.0))
    near = N.math('SUBTRACT', 1.0, N.math('ABSOLUTE', N.math('MULTIPLY', N.math('SUBTRACT', d.outputs['Value'], rk.outputs[0]), 1.6)), True)
    rings = N.math('MULTIPLY', N.math('MULTIPLY', wave, near), ra.outputs[0])
    h = N.math('ADD', N.math('MULTIPLY', n.outputs['Fac'], ripple), rings)
    b = N.new('ShaderNodeBump', Strength=0.35, Distance=0.05)
    N.link(h, b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    return m


def tick_water(mat, t, ring_at=(0, 0), ring_k=0.0, ring_a=0.0, speed=0.15):
    nt = mat.node_tree
    nt.nodes['churn'].inputs['W'].default_value = t * speed
    nt.nodes['centre'].inputs[0].default_value = ring_at[0]
    nt.nodes['centre'].inputs[1].default_value = ring_at[1]
    nt.nodes['ringk'].outputs[0].default_value = ring_k
    nt.nodes['ringa'].outputs[0].default_value = ring_a


def block_mat(name, colour=(0.09, 0.075, 0.06), scale=1.4, rough=0.8, moss=None, gold=0.0):
    """Dressed stone in courses (Blender's brick texture: blocks of slightly different shades, mortar sunk between them), worn by a noise;
    `moss` creeping up from the foot; `gold` a carved key pattern glinting in the stone (the Labyrinth's meander, faint)."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    br = N.new('ShaderNodeTexBrick', Scale=scale, **{'Mortar Size': 0.025, 'Bias': 0.0, 'Brick Width': 1.2, 'Row Height': 0.45})
    br.offset = 0.5
    br.squash = 1.0
    br.inputs['Color1'].default_value = (*colour, 1)
    br.inputs['Color2'].default_value = tuple(c * 0.7 for c in colour) + (1,)
    br.inputs['Mortar'].default_value = (0.012, 0.01, 0.009, 1)
    # (the bricks laid on the wall's face whichever way it turns: its object coordinates, x or y along and z up)
    sep = N.new('ShaderNodeSeparateXYZ')
    N.link(tc.outputs['Object'], sep.inputs['Vector'])
    comb = N.new('ShaderNodeCombineXYZ')
    along = N.math('ADD', sep.outputs['X'], sep.outputs['Y'])
    N.link(along, comb.inputs['X'])
    N.link(sep.outputs['Z'], comb.inputs['Y'])
    N.link(comb.outputs[0], br.inputs['Vector'])
    wear = N.new('ShaderNodeTexNoise', Scale=6.0, Detail=10.0)
    N.link(tc.outputs['Object'], wear.inputs['Vector'])
    shade = N.new('ShaderNodeMix', Factor=0.45)
    shade.data_type = 'RGBA'
    shade.blend_type = 'MULTIPLY'
    N.link(br.outputs['Color'], shade.inputs['A'])
    N.link(N.ramp(wear.outputs['Fac'], [(0.3, (0.55, 0.55, 0.55)), (0.75, (1.25, 1.2, 1.15))]), shade.inputs['B'])
    col = shade.outputs['Result']
    if moss:
        mz = N.math('SUBTRACT', 1.0, N.math('MULTIPLY', N.math('ADD', sep.outputs['Z'], N.math('MULTIPLY', wear.outputs['Fac'], 1.2)), 0.6), True)
        mm = N.new('ShaderNodeMix', Factor=N.math('POWER', mz, 2.0))
        mm.data_type = 'RGBA'
        N.link(col, mm.inputs['A'])
        mm.inputs['B'].default_value = (*moss, 1)
        col = mm.outputs['Result']
    N.link(col, p.inputs['Base Color'])
    b = N.new('ShaderNodeBump', Strength=0.6)
    N.link(N.math('ADD', N.math('MULTIPLY', br.outputs['Fac'], -1.0), N.math('MULTIPLY', wear.outputs['Fac'], 0.4)), b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    if gold:
        # (a band of key pattern: a wave folded square, cut in at mid height)
        key = N.math('MULTIPLY', N.math('SIGN', N.math('SINE', N.math('MULTIPLY', along, 14.0))),
                     N.math('SIGN', N.math('SINE', N.math('MULTIPLY', sep.outputs['Z'], 28.0))))
        band = N.math('MULTIPLY', N.math('GREATER_THAN', sep.outputs['Z'], 1.12), N.math('LESS_THAN', sep.outputs['Z'], 1.28))
        g = N.math('MULTIPLY', N.math('MULTIPLY', N.math('MAXIMUM', key, 0.0), band), gold)
        p.inputs['Emission Color'].default_value = (1.0, 0.7, 0.25, 1)
        N.link(g, p.inputs['Emission Strength'])
    return m


def snow_mat(name, colour=(0.42, 0.48, 0.6), rough=0.6):
    """Snow: blue-white, rough with a fine glitter, drifts in its bump."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise', Scale=1.2, Detail=6.0)
    N.link(tc.outputs['Object'], n.inputs['Vector'])
    N.link(N.ramp(n.outputs['Fac'], [(0.3, tuple(c * 0.75 for c in colour)), (0.7, colour)]), p.inputs['Base Color'])
    b = N.new('ShaderNodeBump', Strength=0.5)
    N.link(n.outputs['Fac'], b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Subsurface Weight'].default_value = 0.2
    p.inputs['Specular IOR Level'].default_value = 0.6
    return m


def rock_mat(name, colour=(0.11, 0.11, 0.12), snow=0.0):
    """Highland granite, grey with lichen; with `snow`, white on whatever faces up."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise', Scale=4.0, Detail=12.0, Roughness=0.7)
    N.link(tc.outputs['Object'], n.inputs['Vector'])
    col = N.ramp(n.outputs['Fac'], [(0.25, tuple(c * 0.4 for c in colour)), (0.55, colour), (0.8, (colour[0] * 1.6, colour[1] * 1.7, colour[2] * 1.2))])
    if snow:
        geo = N.new('ShaderNodeNewGeometry')
        sep = N.new('ShaderNodeSeparateXYZ')
        N.link(geo.outputs['Normal'], sep.inputs['Vector'])
        up = N.math('MULTIPLY', N.math('SUBTRACT', N.math('ADD', sep.outputs['Z'], N.math('MULTIPLY', n.outputs['Fac'], 0.35)), 0.88), 8.0, True)
        mm = N.new('ShaderNodeMix', Factor=N.math('MULTIPLY', up, snow))
        mm.data_type = 'RGBA'
        N.link(col, mm.inputs['A'])
        mm.inputs['B'].default_value = (0.8, 0.86, 0.96, 1)
        col = mm.outputs['Result']
    N.link(col, p.inputs['Base Color'])
    cr = N.new('ShaderNodeTexVoronoi', Scale=3.0)
    cr.feature = 'DISTANCE_TO_EDGE'
    N.link(tc.outputs['Object'], cr.inputs['Vector'])
    b = N.new('ShaderNodeBump', Strength=1.0)
    N.link(N.math('SUBTRACT', n.outputs['Fac'], N.math('MULTIPLY', N.math('SUBTRACT', 1.0, N.math('DIVIDE', cr.outputs['Distance'], 0.05), True), 0.6)), b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.85
    return m


def ground_mat(name, colour=(0.02, 0.025, 0.012), scale=0.6, wet=0.4):
    """Forest floor: dark loam, moss in patches, wet in its hollows (broad noises only: a fine one shimmers at a distance)."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise', Scale=scale, Detail=3.0)
    N.link(tc.outputs['Object'], n.inputs['Vector'])
    patch = N.new('ShaderNodeTexNoise', Scale=scale * 2.5, Detail=2.0)
    N.link(tc.outputs['Object'], patch.inputs['Vector'])
    col = N.ramp(n.outputs['Fac'], [(0.3, tuple(c * 0.35 for c in colour)), (0.7, colour)])
    mm = N.new('ShaderNodeMix', Factor=N.math('MULTIPLY', N.math('SUBTRACT', patch.outputs['Fac'], 0.55, True), 4.0, True))
    mm.data_type = 'RGBA'
    N.link(col, mm.inputs['A'])
    mm.inputs['B'].default_value = (colour[0] * 1.4, colour[1] * 2.4, colour[2] * 1.0, 1)
    N.link(mm.outputs['Result'], p.inputs['Base Color'])
    N.link(N.math('SUBTRACT', 0.95, N.math('MULTIPLY', N.math('SUBTRACT', 1.0, n.outputs['Fac']), wet)), p.inputs['Roughness'])
    p.inputs['Specular IOR Level'].default_value = 0.15
    b = N.new('ShaderNodeBump', Strength=0.3, Distance=0.2)
    N.link(patch.outputs['Fac'], b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    return m


# ---- living roots, moss ---------------------------------------------------------------------------------------------------------------

class Root:
    """A root (or a hanging strand of moss): a curve through `n` points with bark on it, thick at its foot and thin at its tip. Its shape is
    `path(s, t)` for s 0 (its foot) to 1 (its tip) at the shot's time t; `update(t)` moves its points there, so it writhes."""

    def __init__(self, name, path, n=10, r0=0.35, r1=0.03, mat=None, res=4, knots=0.0, seed=0.0):
        cu = bpy.data.curves.new(name, 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 1.0
        cu.bevel_resolution = res
        cu.resolution_u = 6
        cu.use_fill_caps = True
        sp = cu.splines.new('NURBS')
        sp.points.add(n - 1)
        sp.order_u = 4
        sp.use_endpoint_u = True
        self.ob = link(bpy.data.objects.new(name, cu))
        if mat:
            cu.materials.append(mat)
        self.sp, self.path, self.n, self.r0, self.r1, self.knots, self.seed = sp, path, n, r0, r1, knots, seed
        self.update(0.0)

    def update(self, t, grow=1.0):
        for i, pt in enumerate(self.sp.points):
            s = i / (self.n - 1)
            x, y, z = self.path(s * grow, t)
            pt.co = (x, y, z, 1)
            r = (self.r0 + (self.r1 - self.r0) * s ** 0.7) * (1 if grow >= 1 else min(1, grow * 1.5))
            # (`knots`: the root swelling here and there along its length, as an old root does at its joints)
            if self.knots:
                r *= 1 + self.knots * max(0.0, math.sin(s * 23 + self.seed * 3.7)) ** 6 + 0.12 * self.knots * math.sin(s * 9 + self.seed)
            pt.radius = max(0.0005, r)


# ---- drifting lights and motes --------------------------------------------------------------------------------------------------------

def _octa(name, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], [],
                   [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
    me.materials.append(mat)
    return me


class Drift:
    """`n` small bodies drifting in a box (`lo` to `hi`), each on its own fixed path: fireflies wander and blink, spores rise slowly,
    snow falls in the wind, dust hangs in a shaft. `fall` is its speed downwards (negative rises), `wander` how far it strays,
    `blink` how much it pulses."""

    def __init__(self, name, n, lo, hi, size=0.03, colour=(0.8, 1.0, 0.3), strength=20.0, fall=0.0, wander=0.6, blink=0.0, seed=0,
                 mat=None, stretch=1.0):
        self.lo, self.hi, self.n, self.size, self.fall, self.wander, self.blink, self.seed, self.stretch = Vector(lo), Vector(hi), n, size, fall, wander, blink, seed, stretch
        self.mat = mat or glow_mat(name + '_m', colour, strength)
        me = _octa(name, self.mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, density=1.0, wind=(0.0, 0.0), pull=None, pull_k=0.0, scale=1.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            sp = 0.5 + h(1)
            x = self.lo.x + span.x * h(3) + self.wander * (math.sin(t * (0.4 + h(4)) + h(5) * 6) + 0.4 * math.sin(t * 1.3 * (0.5 + h(2)) + h(8) * 9))
            y = self.lo.y + span.y * h(6) + self.wander * math.sin(t * (0.3 + h(7)) + h(2) * 6)
            z0 = h(10) * span.z
            if self.fall:
                life = ((z0 - self.fall * sp * t) / span.z) % 1.0
                z = self.lo.z + life * span.z
                drop = (1 - life) * span.z
                x += wind[0] * drop
                y += wind[1] * drop
            else:
                z = self.lo.z + z0 + self.wander * 0.5 * math.sin(t * (0.5 + h(11)) + h(12) * 6)
            if pull is not None and pull_k > 0:
                k = pull_k * (0.6 + 0.4 * h(13))
                x, y, z = (x + (pull[0] - x) * k, y + (pull[1] - y) * k, z + (pull[2] - z) * k)
            ob.location = (x, y, z)
            r = self.size * (0.5 + h(14)) * scale
            if self.blink:
                r *= max(0.0, 1 - self.blink + self.blink * (0.5 + 0.5 * math.sin(t * (2 + 3 * h(15)) + h(16) * 9)) ** 2)
            ob.scale = (r, r, r * self.stretch)


# ---- rocks, bodies --------------------------------------------------------------------------------------------------------------------

def rock(name, loc, r=1.0, mat=None, seed=0.0, squash=(1, 1, 0.7), detail=3):
    """A boulder: an ico sphere broken up by a noise displacement, flattened a little."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=r, location=loc)
    ob = bpy.context.object
    ob.name = name
    tex = bpy.data.textures.new(name + '_n', 'VORONOI')
    tex.noise_scale = 0.6 * r
    d = ob.modifiers.new('rough', 'DISPLACE')
    d.texture = tex
    d.strength = 0.35 * r
    d.texture_coords = 'GLOBAL'
    tex2 = bpy.data.textures.new(name + '_c', 'CLOUDS')
    tex2.noise_scale = 0.3 * r
    d2 = ob.modifiers.new('fine', 'DISPLACE')
    d2.texture = tex2
    d2.strength = 0.08 * r
    ob.scale = squash
    ob.rotation_euler = (hash1(int(seed * 10), 1) * 0.5, hash1(int(seed * 10), 2) * 0.5, hash1(int(seed * 10), 3) * 6.28)
    bpy.ops.object.shade_smooth()
    if mat:
        ob.data.materials.append(mat)
    return ob


# ---- shafts of light ------------------------------------------------------------------------------------------------------------------

def beam_mat(name, colour=(1.0, 0.8, 0.35), strength=1.5, seed=0.0):
    """A shaft of light as a see-through glowing card (crisp, where a lit volume on the software driver comes out in a checker): soft at
    its sides, brightest at its top and fading to its foot, streaked by slow dust (`tick_beam`)."""
    from stage import new_mat as _nm
    m = _nm(name, blended=True)
    N = Nodes(m)
    for n in list(N.nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            N.nt.nodes.remove(n)
    out = N.nt.nodes['Material Output']
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    N.link(tc.outputs['UV'], sep.inputs['Vector'])
    u, v = sep.outputs['X'], sep.outputs['Y']
    side = N.math('POWER', N.math('SUBTRACT', 1.0, N.math('ABSOLUTE', N.math('MULTIPLY', N.math('SUBTRACT', u, 0.5), 2.0)), True), 1.8)
    along = N.math('MULTIPLY', N.math('POWER', v, 0.7), N.math('MINIMUM', N.math('MULTIPLY', v, 3.0), 1.0))
    mp = N.new('ShaderNodeMapping', Scale=(6.0, 0.6, 1.0))
    mp.name = 'flow'
    N.link(tc.outputs['UV'], mp.inputs['Vector'])
    dust = N.new('ShaderNodeTexNoise', Scale=3.0, Detail=4.0)
    dust.noise_dimensions = '4D'
    dust.inputs['W'].default_value = seed
    dust.name = 'churn'
    N.link(mp.outputs['Vector'], dust.inputs['Vector'])
    a = N.math('MULTIPLY', N.math('MULTIPLY', side, along), N.math('ADD', 0.45, N.math('MULTIPLY', dust.outputs['Fac'], 0.9)))
    em = N.new('ShaderNodeEmission', Color=(*colour, 1), Strength=strength)
    em.name = 'glow'
    tr = N.new('ShaderNodeBsdfTransparent')
    add = N.new('ShaderNodeAddShader')
    mix = N.new('ShaderNodeMixShader')
    # (added light: the card's emission scaled by its shape, over the transparent; it brightens what is behind and never darkens it)
    scale = N.new('ShaderNodeMixShader')
    N.link(a, scale.inputs['Fac'])
    hold = N.new('ShaderNodeHoldout')
    N.link(tr.outputs[0], add.inputs[0])
    N.link(em.outputs[0], scale.inputs[2])
    blk = N.new('ShaderNodeEmission', Strength=0.0)
    N.link(blk.outputs[0], scale.inputs[1])
    N.link(scale.outputs[0], add.inputs[1])
    N.link(add.outputs[0], out.inputs['Surface'])
    N.nt.nodes.remove(hold)
    N.nt.nodes.remove(mix)
    m['seed'] = seed
    return m


def beam(name, top, foot, width=2.0, colour=(1.0, 0.8, 0.35), strength=1.5, seed=0.0):
    """A shaft from `top` down to `foot`, `width` wide, facing the camera's way (-y)."""
    top, foot = Vector(top), Vector(foot)
    length = (top - foot).length
    m = beam_mat(name, colour, strength, seed)
    ob = plane(name, width, length, m)
    mid = (top + foot) / 2
    ob.location = mid
    d = (top - foot).normalized()
    # (the card's up along the shaft, its face turned towards -y as near as the shaft allows)
    from mathutils import Matrix
    z = d
    x = Vector((0, 1, 0)).cross(z).normalized()
    y = z.cross(x)
    ob.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    ob.visible_shadow = False
    # (not in reflections: a ray-traced reflection takes the card for a solid, glowing slab)
    ob.visible_glossy = False
    return ob, m


def tick_beam(mat, t, strength=None):
    nt = mat.node_tree
    nt.nodes['flow'].inputs['Location'].default_value = (t * 0.05, -t * 0.08, 0)
    nt.nodes['churn'].inputs['W'].default_value = mat['seed'] + t * 0.15
    if strength is not None:
        nt.nodes['glow'].inputs['Strength'].default_value = strength


# ---- the maze -------------------------------------------------------------------------------------------------------------------------

def arc_wall(name, r, thick, h, a0, a1, mat, z0=0.0, seg=None):
    """A curved stretch of wall: the ring `r` to `r + thick` from angle `a0` to `a1` (radians), `h` high; its origin at the ring's middle,
    so turning the object turns the ring."""
    n = seg or max(2, int(abs(a1 - a0) * r * 1.5))
    vs, fs = [], []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        c, s = math.cos(a), math.sin(a)
        for rr in (r, r + thick):
            for z in (z0, z0 + h):
                vs.append((c * rr, s * rr, z))
    for i in range(n):
        b0, b1 = i * 4, (i + 1) * 4
        # (inner face, outer face, top)
        fs += [(b0, b1, b1 + 1, b0 + 1), (b0 + 2, b0 + 3, b1 + 3, b1 + 2), (b0 + 1, b1 + 1, b1 + 3, b0 + 3)]
    fs += [(0, 1, 3, 2), (n * 4, n * 4 + 2, n * 4 + 3, n * 4 + 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    ob = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    return ob


def sconce(name, loc, mat, face=0.0, scale=1.0):
    """An iron torch-holder on a wall: a bracket out from the wall and a cage-bowl on it, a burning brand in it (the fire is the
    caller's)."""
    x, y, z = loc
    arm = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_arm', mat, vertices=8, radius=0.04 * scale, depth=0.5 * scale,
                  location=(x, y, z - 0.25 * scale))
    arm.rotation_euler = (0, math.radians(35), face)
    bowl = mesh_op(bpy.ops.mesh.primitive_cone_add, name + '_bowl', mat, vertices=10, radius1=0.06 * scale, radius2=0.16 * scale,
                   depth=0.22 * scale, location=(x, y, z))
    return bowl


# ---- a burst (dust thrown up by a stomp, snow shaken off a rock) ----------------------------------------------------------------------

class Burst:
    """`n` motes thrown out from `at` at each of the `times`, each on its own fixed path (out and up, falling back under gravity, fading),
    `speed` how hard; drawn as small bodies of the given material."""

    def __init__(self, name, n, at, mat, size=0.04, speed=3.0, up=1.0, gravity=4.0, life=1.6, seed=0, spread=1.0):
        self.at, self.n, self.size, self.speed, self.up, self.g, self.life, self.seed, self.spread = Vector(at), n, size, speed, up, gravity, life, seed, spread
        me = _octa(name, mat)
        self.obs = [link(bpy.data.objects.new(f'{name}{i}', me)) for i in range(n)]
        for ob in self.obs:
            ob.visible_shadow = False

    def update(self, t, times):
        past = [t - s for s in times if t >= s]
        dt = min(past) if past else None
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 23 + k)
            if dt is None or dt > self.life * (0.6 + 0.4 * h(1)):
                ob.scale = (0, 0, 0)
                continue
            a = h(2) * math.tau
            sp = self.speed * (0.3 + 0.7 * h(3))
            drag = (1 - math.exp(-2.5 * dt)) / 2.5
            x = self.at.x + math.cos(a) * sp * drag * self.spread
            y = self.at.y + math.sin(a) * sp * drag * self.spread * 0.6
            z = self.at.z + self.up * sp * (0.4 + 0.6 * h(4)) * drag - 0.5 * self.g * dt * dt * 0.3
            ob.location = (x, y, max(self.at.z - 0.05, z))
            r = self.size * (0.5 + h(5)) * (1 - dt / (self.life * (0.6 + 0.4 * h(1))))
            ob.scale = (r, r, r)


# ---- the forest floor, broken up ------------------------------------------------------------------------------------------------------

def wet_bark_mat(name, colour=(0.028, 0.018, 0.011)):
    """Bark on a living root, dark and wet: the old bark's fibres and cracks, deep and near-black in the cracks, with a wet sheen on the
    ridges (low roughness where the fibres stand up)."""
    m = bark_mat(name, colour=colour, moss=(0.03, 0.05, 0.012), mossy=0.25)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.42
    p.inputs['Specular IOR Level'].default_value = 0.55
    for n in m.node_tree.nodes:
        if n.type == 'BUMP':
            n.inputs['Strength'].default_value = 1.4
    return m


def floor_mat(name, moss=(0.03, 0.05, 0.012), mud=(0.02, 0.013, 0.008), loam=(0.03, 0.022, 0.013)):
    """A forest floor in patches: moss, bare loam and wet black mud (glossy in its hollows), mixed by broad noises."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    a = N.new('ShaderNodeTexNoise', Scale=0.45, Detail=4.0)
    b = N.new('ShaderNodeTexNoise', Scale=1.3, Detail=6.0)
    fine = N.new('ShaderNodeTexNoise', Scale=9.0, Detail=4.0)
    for n in (a, b, fine):
        N.link(tc.outputs['Object'], n.inputs['Vector'])
    col = N.ramp(N.math('ADD', N.math('MULTIPLY', a.outputs['Fac'], 0.7), N.math('MULTIPLY', b.outputs['Fac'], 0.3)),
                 [(0.45, mud), (0.53, loam), (0.6, moss), (0.75, tuple(c * 1.4 for c in moss))])
    speck = N.new('ShaderNodeMix', Factor=N.math('MULTIPLY', N.math('SUBTRACT', fine.outputs['Fac'], 0.5, True), 1.2, True))
    speck.data_type = 'RGBA'
    speck.blend_type = 'MULTIPLY'
    N.link(col, speck.inputs['A'])
    speck.inputs['B'].default_value = (0.55, 0.5, 0.45, 1)
    N.link(speck.outputs['Result'], p.inputs['Base Color'])
    wet = N.math('SUBTRACT', 1.0, N.math('MULTIPLY', N.math('SUBTRACT', 0.46, a.outputs['Fac'], True), 9.0, True))
    N.link(N.math('ADD', N.math('MULTIPLY', wet, 0.8), 0.12), p.inputs['Roughness'])
    p.inputs['Specular IOR Level'].default_value = 0.4
    bump = N.new('ShaderNodeBump', Strength=0.5, Distance=0.1)
    N.link(N.math('ADD', b.outputs['Fac'], N.math('MULTIPLY', fine.outputs['Fac'], 0.3)), bump.inputs['Height'])
    N.link(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def leaf_litter(name, n, lo, hi, seed=0):
    """Fallen leaves strewn on the ground: `n` small curled leaf shapes (each a little fan of faces, lying a touch off flat) between `lo`
    and `hi` (x, y), in browns, ochres and dull olives by a noise, so the floor is not one flat colour."""
    vs, fs = [], []
    for i in range(n):
        h = lambda k: hash1(i, seed * 31 + k)
        x, y = lo[0] + (hi[0] - lo[0]) * h(1), lo[1] + (hi[1] - lo[1]) * h(2)
        a = h(3) * math.tau
        L, W = 0.035 + 0.045 * h(4), 0.015 + 0.02 * h(5)
        c, s = math.cos(a), math.sin(a)
        lift = 0.01 + 0.02 * h(6)
        # (a leaf: tip, two sides, stem; its middle raised a little, curled)
        pts = [(0, -L), (W, 0), (0, L), (-W, 0), (0, 0)]
        base = len(vs)
        for j, (u, v) in enumerate(pts):
            z = lift + (0.012 if j == 4 else 0.0) + (0.01 * h(7) if j in (1, 3) else 0)
            vs.append((x + u * c - v * s, y + u * s + v * c, z))
        fs += [(base, base + 1, base + 4), (base + 1, base + 2, base + 4), (base + 2, base + 3, base + 4), (base + 3, base, base + 4)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    me.update()
    m = new_mat(name + '_m')
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    n_ = N.new('ShaderNodeTexNoise', Scale=7.0, Detail=1.0)
    N.link(tc.outputs['Object'], n_.inputs['Vector'])
    N.link(N.ramp(n_.outputs['Fac'], [(0.3, (0.025, 0.013, 0.006)), (0.45, (0.06, 0.032, 0.01)), (0.6, (0.03, 0.033, 0.01)), (0.72, (0.08, 0.05, 0.018))]), p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.6
    me.materials.append(m)
    ob = link(bpy.data.objects.new(name, me))
    return ob


# ---- a bonfire, built ------------------------------------------------------------------------------------------------------------------

def charred_mat(name):
    """Burning wood: black char cracked into scales (a Voronoi's edges) whose seams glow orange (the `heat` value: 0 cold to 1 hot)."""
    m = new_mat(name)
    N = Nodes(m)
    p = N.nt.nodes['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    v = N.new('ShaderNodeTexVoronoi', Scale=22.0)
    v.feature = 'DISTANCE_TO_EDGE'
    N.link(tc.outputs['Object'], v.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise', Scale=3.0, Detail=4.0)
    N.link(tc.outputs['Object'], n.inputs['Vector'])
    seam = N.math('SUBTRACT', 1.0, N.math('DIVIDE', v.outputs['Distance'], 0.025), True)
    N.link(N.ramp(n.outputs['Fac'], [(0.3, (0.008, 0.006, 0.005)), (0.7, (0.03, 0.022, 0.016))]), p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Emission Color'].default_value = (1.0, 0.32, 0.05, 1)
    heat = N.new('ShaderNodeValue')
    heat.name = 'heat'
    heat.outputs[0].default_value = 1.0
    # (hot only low down, where the fire is: the seams cool and go dark up the log)
    sep = N.new('ShaderNodeSeparateXYZ')
    N.link(tc.outputs['Object'], sep.inputs['Vector'])
    low = N.math('SUBTRACT', 1.0, N.math('MULTIPLY', sep.outputs['Z'], 1.6), True)
    N.link(N.math('MULTIPLY', N.math('MULTIPLY', N.math('MULTIPLY', N.math('POWER', seam, 3.0), N.math('SUBTRACT', n.outputs['Fac'], 0.35, True)), low), N.math('MULTIPLY', heat.outputs[0], 14.0)), p.inputs['Emission Strength'])
    b = N.new('ShaderNodeBump', Strength=0.8)
    N.link(N.math('MULTIPLY', seam, -1.0), b.inputs['Height'])
    N.link(b.outputs['Normal'], p.inputs['Normal'])
    return m


def bonfire_wood(name, loc, size=1.0, seed=0):
    """A bonfire's wood: split logs leant together in a cone over a bed of glowing coals and stones, charred and glowing in their cracks
    (the flames, its light and its smoke are the caller's). Returns the coals' material (its `heat` to flicker)."""
    x0, y0, z0 = loc
    char = charred_mat(name + '_char')
    logs = 7
    for i in range(logs):
        a = i / logs * math.tau + hash1(i, seed) * 0.4
        r = 0.55 * size
        foot = (x0 + math.cos(a) * r, y0 + math.sin(a) * r, z0 + 0.05 * size)
        top = (x0 + math.cos(a) * 0.08 * size, y0 + math.sin(a) * 0.08 * size, z0 + (0.85 + 0.25 * hash1(i, seed + 1)) * size)
        Root(f'{name}log{i}', (lambda f, t_: lambda s, t: (lerp(f[0], t_[0], s), lerp(f[1], t_[1], s), lerp(f[2], t_[2], s)))(foot, top),
             n=4, r0=0.1 * size, r1=0.065 * size, mat=char, res=3, knots=0.3, seed=i)
    # (two logs fallen across the foot)
    for i, a in enumerate((0.6, 2.9)):
        c, s_ = math.cos(a), math.sin(a)
        Root(f'{name}fallen{i}', (lambda c, s_: lambda s, t: (x0 + (s - 0.5) * 1.3 * size * c, y0 + (s - 0.5) * 1.3 * size * s_, z0 + 0.07 * size))(c, s_),
             n=4, r0=0.08 * size, r1=0.07 * size, mat=char, res=2)
    # (the coal bed: a heap of small glowing lumps, and a ring of stones round it)
    coal = glow_mat(name + '_coal', (1.0, 0.3, 0.05), 6.0)
    for i in range(26):
        a, d = hash1(i, seed + 3) * math.tau, (hash1(i, seed + 4) ** 0.5) * 0.45 * size
        rock(f'{name}coal{i}', (x0 + math.cos(a) * d, y0 + math.sin(a) * d, z0 + 0.02), r=(0.035 + 0.04 * hash1(i, seed + 5)) * size, mat=coal,
             seed=i + seed, squash=(1, 1, 0.6), detail=1)
    ring = rock_mat(name + '_ring', snow=0.6)
    for i in range(11):
        a = i / 11 * math.tau
        rock(f'{name}st{i}', (x0 + math.cos(a) * 0.78 * size, y0 + math.sin(a) * 0.78 * size, z0 + 0.03), r=(0.11 + 0.05 * hash1(i, seed + 6)) * size,
             mat=ring, seed=i + 40, squash=(1, 1, 0.7), detail=2)
    return coal


def lerp(a, b, k):
    return a + (b - a) * k
