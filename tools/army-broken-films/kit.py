"""ARMY-BROKEN-FILMS (docs/notes/army-broken-films.md): the shared kit the nine films are shot with, on top of EIDOLON-FILM's stage
(`tools/eidolon-film/stage.py`, imported as it is, never edited). What it adds:

- `dissolve_mat`: a painting (or a banner) as a card that can come apart: a mask eats it along a field (from its foot up, its crown down,
  its heart out, in cells, from its edges in, or along three claw rakes), with a lit edge and a charred band behind the edge; its
  colours can be turned (to stone, ash, rot or red heat) and the whole of it faded.
- `Cloth`: a banner as a real cloth, a grid of vertices hanging from its head and moved each frame by travelling waves (the wind).
- `Drift`: what is in the air of a land, on fixed paths: embers and sparks rising, snow, ash, leaves and petals falling and tumbling.
- `Burst`: a puff of dust, chips or sparks thrown out from a point at a moment.
- `Flames`: EIDOLON-FILM's fire in any colours (the kit's `Fire` is orange only).
- `pivot`: a card on a hinge at its foot, so it can topple.

Like the stage, everything moves by functions of the shot's time: any frame renders alone and the same every time.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(1, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from mathutils import Euler, Vector
from stage import clamp, flame_mat, flicker, glow_mat, hash1, light, link, new_mat, plane, tick_flame, wobble

# ---- the dissolving card --------------------------------------------------------------------------------------------------------------


def dissolve_mat(name, path, emit=0.4, field='up', edge=(1.0, 0.45, 0.08), to=(0.3, 0.3, 0.3), rough=0.8, noise_scale=6.0, edge_width=0.05,
                 soft=0.01, slashes=None, cells=9.0):
    """A card that can come apart. Its named values, set by the shot each frame: `cut` (the mask's front: the card is kept where its
    field is above it; below 0 the card is whole), `edgek` (how bright the edge burns), `tintk` (0 to 1: its colours turned to `to`,
    keeping their light and dark), `emitk` (its own glow), `fade` (the whole card's opacity).
    `field`: 'up' (eaten from its foot), 'down' (from its crown), 'out' (from its heart), 'cells' (in pieces, the lowest first), 'edges'
    (from its edges in), 'slash' (along `slashes`, three lines u = a v + b)."""
    m = new_mat(name, blended=True)
    if os.environ.get('TSHADOW', '1') == '1':
        try:
            m.use_transparent_shadow = True
        except AttributeError:
            pass
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = 0.15

    def val(label, v):
        n = nt.nodes.new('ShaderNodeValue')
        n.name = label
        n.outputs[0].default_value = v
        return n.outputs[0]

    def math_(op, a, b=None, clamp_=False):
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

    def mix(a, b, k, blend='MIX'):
        n = nt.nodes.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        n.blend_type = blend
        for sock, v in (('A', a), ('B', b), ('Factor', k)):
            if isinstance(v, (int, float)):
                n.inputs[sock].default_value = v
            elif isinstance(v, tuple):
                n.inputs[sock].default_value = (*v, 1)
            else:
                nt.links.new(v, n.inputs[sock])
        return n.outputs['Result']

    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.abspath(path), check_existing=True)
    img.interpolation = 'Linear'
    img.extension = 'CLIP'
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    u, v = sep.outputs['X'], sep.outputs['Y']
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = noise_scale
    noise.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['UV'], noise.inputs['Vector'])
    n = noise.outputs['Fac']

    # (the field: where the card goes first is where it is lowest)
    if field == 'up':
        f = math_('ADD', math_('MULTIPLY', v, 0.7), math_('MULTIPLY', n, 0.3))
    elif field == 'down':
        f = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', 1.0, v), 0.7), math_('MULTIPLY', n, 0.3))
    elif field == 'out':
        du = math_('SUBTRACT', u, 0.5)
        dv = math_('SUBTRACT', v, 0.55)
        d = math_('SQRT', math_('ADD', math_('MULTIPLY', du, du), math_('MULTIPLY', dv, dv)))
        f = math_('ADD', math_('MULTIPLY', d, 1.1), math_('MULTIPLY', n, 0.35))
    elif field == 'edges':
        eu = math_('MINIMUM', u, math_('SUBTRACT', 1.0, u))
        ev = math_('MINIMUM', v, math_('SUBTRACT', 1.0, v))
        f = math_('ADD', math_('MULTIPLY', math_('MINIMUM', math_('MULTIPLY', eu, 2.0), ev), 1.2), math_('MULTIPLY', n, 0.35))
    elif field == 'cells':
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = cells
        nt.links.new(tc.outputs['UV'], vo.inputs['Vector'])
        cs = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(vo.outputs['Color'], cs.inputs['Color'])
        f = math_('ADD', math_('MULTIPLY', cs.outputs['Red'], 0.45), math_('MULTIPLY', v, 0.6))
    elif field == 'slash':
        # (the distance to the nearest of three rakes, a little torn by the noise)
        best = None
        for a, b in slashes:
            dd = math_('DIVIDE', math_('ABSOLUTE', math_('SUBTRACT', math_('SUBTRACT', u, math_('MULTIPLY', v, a)), b)), math.sqrt(1 + a * a))
            best = dd if best is None else math_('MINIMUM', best, dd)
        f = math_('ADD', math_('MULTIPLY', best, 4.0), math_('MULTIPLY', n, 0.12))
    cut = val('cut', -1.0)
    ahead = math_('SUBTRACT', f, cut)
    keep = math_('DIVIDE', ahead, soft, True)
    edge_band = math_('MULTIPLY', math_('SUBTRACT', 1.0, math_('DIVIDE', ahead, edge_width), True), keep)
    char = math_('MULTIPLY', math_('SUBTRACT', 1.0, math_('DIVIDE', ahead, edge_width * 3.5), True), keep)

    # (the colours: the painting, turned towards `to` keeping its light and dark)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(img.outputs['Color'], bw.inputs['Color'])
    turned = mix(to, bw.outputs['Val'], 1.0, 'MULTIPLY')
    turned = mix(turned, (1.6, 1.6, 1.6), 1.0, 'MULTIPLY')
    tintk = val('tintk', 0.0)
    col = mix(img.outputs['Color'], turned, tintk)
    base = mix(col, (0.0, 0.0, 0.0), math_('MULTIPLY', char, 0.85))
    nt.links.new(base, p.inputs['Base Color'])
    glow = mix(col, edge, math_('MINIMUM', math_('MULTIPLY', edge_band, 3.0), 1.0))
    nt.links.new(glow, p.inputs['Emission Color'])
    emitk = val('emitk', emit)
    edgek = val('edgek', 0.0)
    nt.links.new(math_('ADD', math_('MULTIPLY', emitk, math_('SUBTRACT', 1.0, char)), math_('MULTIPLY', edge_band, edgek)), p.inputs['Emission Strength'])
    fade = val('fade', 1.0)
    nt.links.new(math_('MULTIPLY', math_('MULTIPLY', img.outputs['Alpha'], keep), fade), p.inputs['Alpha'])
    return m


def setv(mat, **kw):
    """Set a dissolving card's named values (cut, edgek, tintk, emitk, fade)."""
    for k, v in kw.items():
        mat.node_tree.nodes[k].outputs[0].default_value = v


def card(name, mat, w, h, foot=(0, 0, 0), face=0.0):
    """A card `w` by `h` standing on a hinge at its foot (an empty at `foot`): turn the hinge to topple it. Returns (hinge, card)."""
    hinge = link(bpy.data.objects.new(name + '_hinge', None))
    hinge.location = foot
    hinge.rotation_euler = (0, 0, face)
    ob = plane(name, w, h, mat)
    ob.parent = hinge
    ob.location = (0, 0, h / 2)
    return hinge, ob


# ---- the cloth ------------------------------------------------------------------------------------------------------------------------

class Cloth:
    """A banner hanging from its head (its top edge along x at the origin, the cloth below it, facing -y), a grid `nx` by `ny`, moved
    each frame by waves travelling across it (stronger towards its foot, where it hangs free)."""

    def __init__(self, name, w, h, mat, nx=22, ny=44, seed=0.0):
        self.w, self.h, self.nx, self.ny, self.seed = w, h, nx, ny, seed
        vs, fs, uvs = [], [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                vs.append(((i / nx - 0.5) * w, 0.0, -j / ny * h))
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i
                fs.append((a, a + 1, a + nx + 2, a + nx + 1))
        me = bpy.data.meshes.new(name)
        me.from_pydata(vs, [], fs)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                i, j = vi % (nx + 1), vi // (nx + 1)
                uv.data[li].uv = (i / nx, 1 - j / ny)
        me.materials.append(mat)
        try:
            me.shade_smooth()
        except AttributeError:
            for poly in me.polygons:
                poly.use_smooth = True
        self.ob = link(bpy.data.objects.new(name, me))
        self.me = me

    def update(self, t, amp=0.18, speed=1.0, gust=0.0, stiff=0.0, lift=0.0):
        """The wind at `t`: `amp` the waves' depth, `gust` a stronger push for a moment, `stiff` 0 to 1 (turned to stone or iron: the
        cloth stops where it is), `lift` how far the wind lifts its foot towards the camera's left."""
        nx, ny, w, h = self.nx, self.ny, self.w, self.h
        co = []
        a = amp * (1 - stiff) + gust
        ts = t * speed * (1 - 0.95 * stiff) + self.seed
        for j in range(ny + 1):
            dn = j / ny
            hang = dn ** 1.3
            for i in range(nx + 1):
                ac = i / nx
                x = (ac - 0.5) * w
                y = a * hang * (math.sin(ac * 5.5 - ts * 3.1 + dn * 4.0) * 0.6 + math.sin(ac * 2.3 + ts * 1.7 + dn * 6.5) * 0.4)
                y += a * 0.6 * math.sin(ts * 1.3 + dn * 2.0) * hang
                x += (lift + a * 0.25 * math.sin(ts * 1.1)) * hang * h * 0.15
                z = -dn * h * (1 - 0.04 * hang * (a / max(0.01, amp + gust)))
                co += [x, y, z]
        self.me.vertices.foreach_set('co', co)
        self.me.update()


# ---- what is in the air ---------------------------------------------------------------------------------------------------------------

def _leaf_mesh(name, kind):
    me = bpy.data.meshes.new(name)
    if kind == 'flat':
        # (a leaf or a petal: a small pointed oval, flat)
        pts = [(math.cos(a) * (0.5 if k else 0.5) * (1 - 0.35 * abs(math.sin(a))), 0.0, math.sin(a) * 1.0) for k, a in enumerate([i / 10 * 2 * math.pi for i in range(10)])]
        me.from_pydata([(0, 0, 0)] + pts, [], [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)])
    else:
        s = 1.0
        me.from_pydata([(s, 0, 0), (-s, 0, 0), (0, s, 0), (0, -s, 0), (0, 0, s), (0, 0, -s)], [],
                       [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
    return me


def lit_mat(name, colour, rough=0.7, emit=0.0, sss=False):
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = rough
    if emit:
        p.inputs['Emission Color'].default_value = (*colour, 1)
        p.inputs['Emission Strength'].default_value = emit
    return m


# (each air's look: its shape, how it moves (rising or falling), its size, its colour and whether it glows)
AIRS = {
    'embers': dict(shape='bead', way=1, size=0.028, colour=(1.0, 0.35, 0.05), glow=6.0, speed=0.7, tumble=0),
    'sparks': dict(shape='bead', way=1, size=0.025, colour=(1.0, 0.55, 0.15), glow=8.0, speed=1.1, tumble=0),
    'motes': dict(shape='bead', way=1, size=0.03, colour=(0.45, 1.0, 0.6), glow=5.0, speed=0.25, tumble=0),
    'snow': dict(shape='bead', way=-1, size=0.03, colour=(0.9, 0.95, 1.0), glow=0.6, speed=0.6, tumble=0),
    'leaves': dict(shape='flat', way=-1, size=0.07, colour=(0.55, 0.3, 0.06), glow=0.0, speed=0.45, tumble=1),
    'petals': dict(shape='flat', way=-1, size=0.05, colour=(1.0, 0.55, 0.7), glow=0.4, speed=0.35, tumble=1),
    'grass': dict(shape='flat', way=-1, size=0.04, colour=(0.55, 0.5, 0.25), glow=0.0, speed=0.3, tumble=1),
    'dust': dict(shape='bead', way=1, size=0.02, colour=(0.9, 0.75, 0.55), glow=1.5, speed=0.12, tumble=0),
    'ash': dict(shape='flat', way=-1, size=0.04, colour=(0.25, 0.24, 0.23), glow=0.0, speed=0.35, tumble=1),
}


class Swarm:
    """`n` copies of a small shape in one mesh, placed each frame (`put`, then `flush`): one object for a whole drift of embers or a
    burst of dust, where one object each made every frame cost some thirty seconds in EEVEE's passes."""

    def __init__(self, name, n, template, mat):
        tv = [tuple(v.co) for v in template.vertices]
        tf = [tuple(p.vertices) for p in template.polygons]
        self.tv, self.nv, self.n = tv, len(tv), n
        vs, fs = [], []
        for i in range(n):
            vs += tv
            fs += [tuple(k + i * len(tv) for k in f) for f in tf]
        me = bpy.data.meshes.new(name)
        me.from_pydata(vs, [], fs)
        me.materials.append(mat)
        self.me = me
        self.ob = link(bpy.data.objects.new(name, me))
        self.ob.visible_shadow = False
        self.co = [0.0] * (3 * len(vs))

    def put(self, i, loc, r, rot=None):
        base = i * self.nv * 3
        if r <= 0:
            for j in range(self.nv):
                self.co[base + 3 * j:base + 3 * j + 3] = list(loc)
            return
        m = Euler(rot).to_matrix() if rot else None
        for j, v in enumerate(self.tv):
            vv = Vector(v) * r
            if m:
                vv = m @ vv
            self.co[base + 3 * j] = loc[0] + vv.x
            self.co[base + 3 * j + 1] = loc[1] + vv.y
            self.co[base + 3 * j + 2] = loc[2] + vv.z

    def flush(self):
        self.me.vertices.foreach_set('co', self.co)
        self.me.update()


class Drift:
    """`n` motes of an air (`AIRS`) in a box (`lo` to `hi` corners), each on its own fixed path: rising or falling at its own pace,
    swaying, tumbling if it is a leaf or petal, wrapping round to the start again."""

    def __init__(self, name, air, n, lo, hi, seed=0, colour=None, size=None, glow=None):
        spec = dict(AIRS[air])
        if colour:
            spec['colour'] = colour
        if size:
            spec['size'] = size
        if glow is not None:
            spec['glow'] = glow
        self.spec, self.lo, self.hi, self.seed = spec, Vector(lo), Vector(hi), seed
        mat = glow_mat(name + '_m', spec['colour'], spec['glow']) if spec['glow'] >= 4 else lit_mat(name + '_m', spec['colour'], emit=spec['glow'])
        self.swarm = Swarm(name, n, _leaf_mesh(name + '_shape', spec['shape']), mat)
        self.n = n

    def update(self, t, density=1.0, wind=(0.0, 0.0), burst=0.0):
        span = self.hi - self.lo
        s = self.spec
        sw = self.swarm
        for i in range(self.n):
            h = lambda k: hash1(i, self.seed * 13 + k)
            if h(9) > density:
                sw.put(i, (0, 0, -50), 0)
                continue
            sp = s['speed'] * (0.5 + h(1)) * (1 + 3 * burst)
            life = (h(2) + t * sp / max(0.01, span.z)) % 1.0
            up = life if s['way'] > 0 else 1 - life
            sway = math.sin(t * (0.8 + h(4)) * 1.5 + h(5) * 6) * 0.25
            x = self.lo.x + span.x * h(3) + sway + wind[0] * life * span.z
            y = self.lo.y + span.y * h(6) + wind[1] * life * span.z
            z = self.lo.z + span.z * up
            r = s['size'] * (0.5 + h(7)) * (min(1.0, math.sin(math.pi * life) * 3) ** 0.5)
            rot = (t * (1 + 2 * h(10)) + h(11) * 6, t * (0.7 + h(12)) + h(13) * 6, h(14) * 6) if s['tumble'] else None
            sw.put(i, (x, y, z), r, rot)
        sw.flush()


class Burst:
    """A puff thrown out from `at` at a moment: `n` bits (dust, chips, sparks, snow) flying out and up (`spread`, `up`), slowed by the
    air and pulled down by `fall`, shrinking away over `life` seconds."""

    def __init__(self, name, n, at, colour, size=0.05, glow=0.0, speed=2.5, spread=1.0, up=0.6, fall=3.0, life=1.4, seed=0, flat=None):
        self.at, self.n, self.size, self.speed, self.spread, self.up, self.fall, self.life, self.seed = Vector(at), n, size, speed, spread, up, fall, life, seed
        mat = glow_mat(name + '_m', colour, glow) if glow >= 4 else lit_mat(name + '_m', colour, emit=glow)
        self.swarm = Swarm(name, n, _leaf_mesh(name + '_shape', 'flat' if flat else 'bead'), mat)

    def update(self, t, t0):
        dt = t - t0
        sw = self.swarm
        for i in range(self.n):
            h = lambda k: hash1(i, self.seed * 17 + k)
            if dt < 0 or dt > self.life * (0.6 + 0.4 * h(1)):
                sw.put(i, (0, 0, -50), 0)
                continue
            a = h(2) * 2 * math.pi
            r = self.spread * (0.4 + 0.6 * h(3))
            v = Vector((math.cos(a) * r, math.sin(a) * r * 0.6, self.up * (0.3 + h(4)))) * self.speed * (0.5 + h(5))
            k = (1 - math.exp(-dt * 3.0)) / 3.0
            p = self.at + v * k + Vector((0, 0, -0.5 * self.fall * dt * dt * 0.4))
            fadek = 1 - dt / (self.life * (0.6 + 0.4 * h(1)))
            sz = self.size * (0.5 + h(6)) * fadek
            sw.put(i, tuple(p), sz, (dt * 5 * h(7), dt * 4 * h(8), h(9) * 6))
        sw.flush()


# ---- fire in any colour ---------------------------------------------------------------------------------------------------------------

class Flames:
    """EIDOLON-FILM's fire (crossed flame cards, out of step, with a flickering light), in the colours given (`hot`, `mid`, `cool`)."""

    def __init__(self, name, loc, w=1.0, h=1.8, cards=3, energy=800, colours=((1.0, 0.55, 0.12), (0.95, 0.2, 0.01), (0.35, 0.02, 0.0)),
                 light_colour=(1.0, 0.5, 0.18), seed=0.0, strength=2.0, face=0.0):
        hot, mid, cool = colours
        self.mats, self.obs, self.h = [], [], h
        x, y, z = loc
        self.root = link(bpy.data.objects.new(name + '_root', None))
        self.root.location = loc
        for i in range(cards):
            m = flame_mat(f'{name}{i}', seed=seed + i * 7.3, hot=hot, mid=mid, cool=cool, strength=strength)
            hh = h * (1.0 - 0.12 * i)
            ob = plane(f'{name}{i}', w * (1.0 - 0.18 * i), hh, m)
            ob.parent = self.root
            ob.location = ((i - (cards - 1) / 2) * w * 0.12, i * 0.02, hh / 2)
            ob.rotation_euler = (0, 0, face + math.radians((i - (cards - 1) / 2) * 28))
            ob.visible_shadow = False
            self.mats.append(m)
            self.obs.append(ob)
        self.light = light(name + '_light', loc=(x, y - 0.2, z + h * 0.5), energy=energy, colour=light_colour, radius=w * 0.4)
        self.seed, self.base_z = seed, h * 0.5

    def update(self, t, scale=1.0, rise=1.6, at=None):
        if at is not None:
            self.root.location = at
            self.light.location = (at[0], at[1] - 0.2, at[2] + self.base_z * scale)
        for i, m in enumerate(self.mats):
            tick_flame(m, t * (1 + 0.07 * i), rise=rise)
        s = scale if scale > 0.001 else 0.0
        self.root.scale = (s, s, s)
        flicker(self.light, t, 0.28, 1.0, self.seed + 1, scale)
