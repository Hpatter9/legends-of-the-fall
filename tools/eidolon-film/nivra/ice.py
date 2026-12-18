"""EIDOLON-FILM, Nivra (docs/notes/eidolon-film-nivra.md): the cold half of the stage, Nivra's own, built on the shared kit
(`../stage.py`, imported, never edited): the frozen mere's ice (glassy, its cracks racing out white from a point, frost blooming across it),
the dark water under it, ice shards modelled and shaded as glass, falling snow at many depths, breath fogging in the cold, fire gone blue,
and the chain's three pieces made as objects (the Rime Scale, the Mere-Pearl, the Held Breath in its phial). Everything moves by the
shot's time, as the shared stage does: no keyframes, any frame alone.
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
from mathutils import Vector
from stage import (box, clamp, flame_mat, flicker, glow_mat, hash1, light, link, mesh_op, new_mat, plane, tick_flame, volume_box,
                   volume_mat, wobble)

ICE_WHITE = (0.82, 0.92, 1.0)
ICE_BLUE = (0.35, 0.62, 0.95)
DEEP = (0.004, 0.012, 0.03)


def _math(nt):
    def m(op, a, b=None, clamp_=False):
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
    return m


def _value(nt, name, v=0.0):
    n = nt.nodes.new('ShaderNodeValue')
    n.name = name
    n.outputs[0].default_value = v
    return n.outputs[0]


BAKE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'out', 'eidolon-film', 'nivra-bake')


def _fields(nt, M, tc, scale, dust):
    """The ice's slow patterns as procedural nodes: the plates' seams, the finer cells the cracks run along (warped), a soft noise that
    wanders them, the frost's grain, and the drifts of snow. Returns their sockets: plates and cracks as distances to a cell's edge (Voronoi
    units), warp, grain and drift as 0 to 1."""
    plates = nt.nodes.new('ShaderNodeTexVoronoi')
    plates.feature = 'DISTANCE_TO_EDGE'
    plates.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], plates.inputs['Vector'])
    warp = nt.nodes.new('ShaderNodeTexNoise')
    warp.inputs['Scale'].default_value = 2.5
    warp.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], warp.inputs['Vector'])
    wv = nt.nodes.new('ShaderNodeVectorMath')
    wv.operation = 'ADD'
    nt.links.new(tc.outputs['Object'], wv.inputs[0])
    wsc = nt.nodes.new('ShaderNodeVectorMath')
    wsc.operation = 'SCALE'
    nt.links.new(warp.outputs['Color'], wsc.inputs[0])
    wsc.inputs['Scale'].default_value = 0.35
    nt.links.new(wsc.outputs[0], wv.inputs[1])
    cracks = nt.nodes.new('ShaderNodeTexVoronoi')
    cracks.feature = 'DISTANCE_TO_EDGE'
    cracks.inputs['Scale'].default_value = scale * 1.1
    nt.links.new(wv.outputs[0], cracks.inputs['Vector'])
    grain = nt.nodes.new('ShaderNodeTexVoronoi')
    grain.inputs['Scale'].default_value = scale * 26
    nt.links.new(tc.outputs['Object'], grain.inputs['Vector'])
    out = {'plates': plates.outputs['Distance'], 'cracks': cracks.outputs['Distance'], 'warp': warp.outputs['Fac'],
           'grain': grain.outputs['Distance'], 'drift': None}
    if dust > 0:
        # (snow blown in long drifts: a stretched noise)
        drift = nt.nodes.new('ShaderNodeMapping')
        drift.inputs['Scale'].default_value = (0.08, 1.0, 0.35)
        nt.links.new(tc.outputs['Object'], drift.inputs['Vector'])
        dn = nt.nodes.new('ShaderNodeTexNoise')
        dn.inputs['Scale'].default_value = 1.2
        dn.inputs['Detail'].default_value = 6.0
        dn.inputs['Roughness'].default_value = 0.62
        nt.links.new(drift.outputs[0], dn.inputs['Vector'])
        out['drift'] = dn.outputs['Fac']
    return out


def _bake_fields(scale, dust, w, d, px):
    """The ice's patterns baked once into two pictures over a `w` by `d` plane (cached under out/eidolon-film/nivra-bake/): on the
    software graphics driver, three Voronoi a pixel cost a minute and a half a frame; read from a picture they cost nothing. A plane's
    patterns depend only on these four numbers, so every shot and every chunk of frames shares the bake."""
    import numpy as np
    from PIL import Image
    os.makedirs(BAKE, exist_ok=True)
    key = f'ice-{scale}-{dust}-{w}x{d}-{px}'
    paths = (os.path.join(BAKE, key + '-a.png'), os.path.join(BAKE, key + '-b.png'))
    if all(os.path.exists(q) for q in paths):
        return paths
    sc = bpy.context.scene
    engine = sc.render.engine
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 1
    sc.cycles.device = 'CPU'
    m = bpy.data.materials.new('icebake')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    M = _math(nt)
    f = _fields(nt, M, tc, scale, dust)
    comb = nt.nodes.new('ShaderNodeCombineColor')
    nt.links.new(comb.outputs[0], em.inputs['Color'])
    target = nt.nodes.new('ShaderNodeTexImage')
    nt.nodes.active = target
    ob = plane('icebake', w, d, m)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    hh = int(px * d / w)
    for path, chans in zip(paths, ((M('MULTIPLY', f['plates'], 8.0, True), M('MULTIPLY', f['cracks'], 8.0, True), f['warp']),
                                   (M('MINIMUM', f['grain'], 1.0), f['drift'] if f['drift'] is not None else 0.0, 0.0))):
        for i, c in enumerate(chans):
            if isinstance(c, float):
                comb.inputs[i].default_value = c
            else:
                nt.links.new(c, comb.inputs[i])
        img = bpy.data.images.new(os.path.basename(path), px, hh, float_buffer=True)
        img.colorspace_settings.name = 'Non-Color'
        target.image = img
        bpy.ops.object.bake(type='EMIT', margin=2)
        a = np.array(img.pixels[:], dtype=np.float32).reshape(hh, px, 4)[::-1, :, :3]
        Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)
        bpy.data.images.remove(img)
    bpy.data.objects.remove(ob)
    bpy.data.materials.remove(m)
    sc.render.engine = engine
    return paths


def _baked(nt, M, tc, scale, dust, size, px):
    """The ice's patterns read from their baked pictures (see `_bake_fields`), decoded back into the sockets `_fields` gives."""
    pa, pb = _bake_fields(scale, dust, size[0], size[1], px)
    out = {}
    for path, names in ((pa, ('plates', 'cracks', 'warp')), (pb, ('grain', 'drift', None))):
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(path, check_existing=True)
        tex.image.colorspace_settings.name = 'Non-Color'
        tex.interpolation = 'Linear'
        nt.links.new(tc.outputs['UV'], tex.inputs['Vector'])
        sp = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(tex.outputs['Color'], sp.inputs[0])
        for i, nm in enumerate(names):
            if nm:
                out[nm] = sp.outputs[i]
    out['plates'] = M('DIVIDE', out['plates'], 8.0)
    out['cracks'] = M('DIVIDE', out['cracks'], 8.0)
    if dust <= 0:
        out['drift'] = None
    return out


def ice_mat(name, scale=1.4, centre=(0.0, 0.0), hole=0.0, tint=(0.10, 0.22, 0.38), alpha=0.62, dust=0.0, size=None, px=6144,
            spokes_n=3.5, sharp=28.0, wander=4.0, branch=1.0, old=0.0, bubbles=0.0):
    """The mere's ice: dark blue glass, glossy, a little see-through (`alpha`), so what lies under it shows dimly; plates of old ice (a
    Voronoi's cells, their seams a faint white); cracks that race out from `centre` (in the plane's own x, y) as `crack` rises, each a thin
    white line that glows as it opens; frost that blooms out across it as `frost` rises (fine crystals, white); and, with `hole`, a ragged
    hole broken in its middle (see-through), `hole` its radius; and, with `dust`, snow blown across it in long drifts and bare patches.
    With `size` (the plane's width and depth) its slow patterns are baked into pictures of `px` across, once, and read from them.
    The strike's star: `spokes_n` (twice the spokes' count), `sharp` (higher, thinner), `wander` (how far each wanders), `branch` (how much
    the cells near the middle crack with it). `old`: old healed cracks across the whole surface, faint; `bubbles`: air caught in the ice."""
    # (opaque ice, with no hole, is drawn solid: only then does the renderer's ray tracing mirror the sky and the shore in it)
    m = new_mat(name, blended=alpha < 1.0 or hole > 0)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    # (the plane is built in x and z (`stage.plane`), so its own z is the ice's second axis)
    dx = M('SUBTRACT', sep.outputs['X'], centre[0])
    dy = M('SUBTRACT', sep.outputs['Z'], centre[1])
    dist = M('SQRT', M('ADD', M('MULTIPLY', dx, dx), M('MULTIPLY', dy, dy)))
    f = _baked(nt, M, tc, scale, dust, size, px) if size else _fields(nt, M, tc, scale, dust)
    warp_fac = f['warp']
    # (the plates: wide cells, their seams faint)
    seam = M('MULTIPLY', M('SUBTRACT', 1.0, M('DIVIDE', f['plates'], 0.012), True), M('MULTIPLY', warp_fac, 0.9))
    reach = _value(nt, 'crack')
    open_ = M('SUBTRACT', reach, M('ADD', dist, M('MULTIPLY', warp_fac, 0.8)), True)
    # (a star of long cracks out from the point struck: the angle round it, a few spokes, each wandering with the noise)
    ang = M('ARCTAN2', dy, dx)
    spoke = M('ABSOLUTE', M('SINE', M('ADD', M('MULTIPLY', ang, spokes_n), M('MULTIPLY', warp_fac, wander))))
    spokes = M('MULTIPLY', M('POWER', M('SUBTRACT', 1.0, spoke, True), sharp), 1.0)
    cell = M('SUBTRACT', 1.0, M('DIVIDE', f['cracks'], 0.012), True)
    # (the cell edges crack only near the spokes and near the middle, so it reads as a strike, not a broken pane)
    near = M('POWER', M('SUBTRACT', 1.0, M('DIVIDE', dist, M('ADD', M('MULTIPLY', reach, 0.09), 0.01)), True), 2.0)
    line = M('MAXIMUM', spokes, M('MULTIPLY', M('POWER', cell, 1.5), M('MULTIPLY', near, branch)))
    crack = M('MULTIPLY', line, M('MINIMUM', M('MULTIPLY', open_, 3.0), 1.0))
    edge_near = M('SUBTRACT', 1.0, M('DIVIDE', f['cracks'], 0.09), True)
    # (the frost: tiny crystals, white, blooming out from the centre as `frost` rises)
    bloom = _value(nt, 'frost')
    fro = M('SUBTRACT', bloom, M('ADD', dist, M('MULTIPLY', warp_fac, 1.2)), True)
    # (frost feathers out along the cracks first, then hazes the whole surface white)
    along = M('MAXIMUM', M('MULTIPLY', M('MAXIMUM', spokes, M('MULTIPLY', edge_near, near)), 1.0), M('MULTIPLY', M('SUBTRACT', fro, 2.0, True), 0.25))
    frost = M('MULTIPLY', M('MULTIPLY', M('MINIMUM', M('MULTIPLY', fro, 1.6), 1.0), M('SUBTRACT', 1.0, M('MULTIPLY', f['grain'], 1.6), True)), M('MINIMUM', along, 1.0))
    # (colour: the dark blue glass, the seams and the frost white)
    whiten = M('MINIMUM', M('ADD', M('MULTIPLY', seam, 0.12), M('ADD', crack, M('MULTIPLY', frost, 0.85))), 1.0)
    if old > 0:
        # (old cracks, long healed: the finer cells' edges, faint and broken by the noise)
        healed = M('MULTIPLY', M('SUBTRACT', 1.0, M('DIVIDE', f['cracks'], 0.02), True), M('SUBTRACT', M('MULTIPLY', warp_fac, 2.0), 0.6, True))
        whiten = M('MINIMUM', M('ADD', whiten, M('MULTIPLY', healed, old)), 1.0)
    if bubbles > 0:
        # (air caught in the ice: small pale specks where the frost's grain is near a cell's heart)
        speck = M('LESS_THAN', f['grain'], 0.09)
        whiten = M('MINIMUM', M('ADD', whiten, M('MULTIPLY', speck, bubbles)), 1.0)
    if f['drift'] is not None:
        # (the drifts cut sharp, so bare black ice lies between white tongues)
        drifts = M('MINIMUM', M('MULTIPLY', M('SUBTRACT', f['drift'], 1.0 - dust * 0.95, True), 3.2), 0.92)
        whiten = M('MINIMUM', M('ADD', whiten, drifts), 1.0)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*tint, 1)
    mix.inputs['B'].default_value = (*ICE_WHITE, 1)
    nt.links.new(whiten, mix.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.16
    p.inputs['Specular IOR Level'].default_value = 0.7
    p.inputs['Coat Weight'].default_value = 0.6
    p.inputs['Coat Roughness'].default_value = 0.03
    # (the cracks glow as they open: the light inside the ice)
    p.inputs['Emission Color'].default_value = (0.75, 0.9, 1.0, 1)
    glow = _value(nt, 'glow', 6.0)
    nt.links.new(M('ADD', M('MULTIPLY', crack, glow), M('MULTIPLY', frost, 0.25)), p.inputs['Emission Strength'])
    # (see-through glass, white where it is cracked or frosted; and the hole, ragged, cut out)
    op = M('ADD', alpha, M('MULTIPLY', whiten, 1.0 - alpha))
    if hole > 0:
        rim = M('SUBTRACT', M('ADD', dist, M('MULTIPLY', warp_fac, hole * 0.55)), hole * 1.1, True)
        op = M('MULTIPLY', op, M('MINIMUM', M('MULTIPLY', rim, 6.0), 1.0))
    nt.links.new(op, p.inputs['Alpha'])
    return m


def tick_ice(mat, crack=None, frost=None, glow=None):
    nt = mat.node_tree
    if crack is not None:
        nt.nodes['crack'].outputs[0].default_value = crack
    if frost is not None:
        nt.nodes['frost'].outputs[0].default_value = frost
    if glow is not None:
        nt.nodes['glow'].outputs[0].default_value = glow


def water_mat(name, colour=DEEP):
    """Black water under the ice: a dark mirror, its surface moving (a noise in its normals that flows with `tick_water`)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = 0.04
    p.inputs['Specular IOR Level'].default_value = 0.8
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'flow'
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.name = 'swell'
    n.noise_dimensions = '4D'
    n.inputs['Scale'].default_value = 1.8
    n.inputs['Detail'].default_value = 5.0
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.35
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def tick_water(mat, t, speed=0.25):
    nt = mat.node_tree
    nt.nodes['flow'].inputs['Location'].default_value = (t * speed * 0.3, t * speed, 0)
    nt.nodes['swell'].inputs['W'].default_value = t * speed


def glass_mat(name, tint=(0.75, 0.88, 1.0), rough=0.04, glow=0.0, frost=0.0):
    """Clear ice or glass: see-through, glossy, a cold tint; `frost` clouds it white at random (rime on its faces); `glow` a faint light of
    its own so it reads in the dark."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*tint, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Transmission Weight'].default_value = 1.0
    p.inputs['IOR'].default_value = 1.31
    p.inputs['Specular IOR Level'].default_value = 0.8
    p.inputs['Coat Weight'].default_value = 0.5
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 6.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    cloud = M('MULTIPLY', M('SUBTRACT', n.outputs['Fac'], 0.45, True), frost * 3.0)
    nt.links.new(M('ADD', 0.42, M('MULTIPLY', cloud, 0.6)), p.inputs['Alpha'])
    p.inputs['Emission Color'].default_value = (*ICE_BLUE, 1)
    nt.links.new(M('ADD', glow, M('MULTIPLY', cloud, glow * 0.5)), p.inputs['Emission Strength'])
    return m


def shard(name, loc, h=1.6, w=0.35, lean=(0.0, 0.0), turn=0.0, seed=0, mat=None):
    """A shard of ice standing out of the mere: a crystal (a long, six-sided prism with a pointed top), its faces knocked about a little by
    its own seed so no two are alike, leaning `lean` (radians in x, y), shaded as clear, rimed ice."""
    sides = 6
    verts, faces = [], []
    for ring, (z, r) in enumerate([(0.0, 1.0), (0.55, 0.95), (0.82, 0.62)]):
        for i in range(sides):
            a = 2 * math.pi * i / sides + hash1(seed, i + ring * 7) * 0.4
            rr = r * (0.75 + 0.5 * hash1(seed, 40 + i + ring * 9))
            verts.append((math.cos(a) * rr * w, math.sin(a) * rr * w, z * h))
    verts.append((hash1(seed, 99) * w * 0.4 - w * 0.2, hash1(seed, 98) * w * 0.4 - w * 0.2, h))
    top = len(verts) - 1
    for ring in range(2):
        for i in range(sides):
            a, b = ring * sides + i, ring * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    for i in range(sides):
        faces.append((2 * sides + i, 2 * sides + (i + 1) % sides, top))
    faces.append(tuple(reversed(range(sides))))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat or glass_mat(name + '_m', frost=0.5, glow=0.15))
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = (lean[0], lean[1], turn)
    return ob


class Snow:
    """`n` flakes falling through a box (`lo` to `hi`): each a tiny lit fleck on its own path, drifting down at its own speed, swaying
    with the wind and turning over (so it catches the light and loses it), wrapping round to the top. Near flakes past the lens blur in
    the depth of field, the far ones are points: snow at many depths."""

    def __init__(self, name, n, lo, hi, size=0.02, speed=0.45, wind=(0.15, 0.0), seed=0, strength=1.4, colour=(0.9, 0.95, 1.0)):
        self.lo, self.hi, self.n, self.speed, self.wind, self.seed, self.size = Vector(lo), Vector(hi), n, speed, wind, seed, size
        m = new_mat(name + '_m')
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*colour, 1)
        p.inputs['Roughness'].default_value = 0.5
        p.inputs['Emission Color'].default_value = (*colour, 1)
        p.inputs['Emission Strength'].default_value = strength
        me = bpy.data.meshes.new(name)
        s = 1.0
        me.from_pydata([(s, 0, 0), (-s, 0, 0), (0, s, 0), (0, -s, 0), (0, 0, s), (0, 0, -s)], [], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        me.materials.append(m)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, density=1.0, swirl=0.0, up=0.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            sp = self.speed * (0.55 + 0.9 * h(1))
            # (`up`: a gust lifting the snow, as the wyrm bursts out)
            fall = (h(2) + t * (sp - up * (0.5 + h(8))) / max(0.01, span.z)) % 1.0
            z = self.hi.z - span.z * fall
            sway = math.sin(t * (0.6 + h(4)) + h(5) * 6.28) * 0.25
            sw = swirl * math.sin(t * 1.3 + h(7) * 6.28)
            x = self.lo.x + (span.x * h(3) + self.wind[0] * t * sp * 2 + sway + sw) % max(0.01, span.x)
            y = self.lo.y + (span.y * h(6) + self.wind[1] * t * sp * 2 + sw * 0.5) % max(0.01, span.y)
            ob.location = (x, y, z)
            r = self.size * (0.45 + h(7))
            ob.scale = (r, r * 0.35, r)
            ob.rotation_euler = (t * (1 + h(10) * 3), t * (0.5 + h(11) * 2), h(12) * 6)


def breath(name, loc, size=(1.6, 1.0, 1.0), density=0.6, colour=(0.85, 0.92, 1.0)):
    """Breath in the cold: a small fog volume at a mouth, puffing out and fading (`tick_breath`)."""
    mat = volume_mat(name + '_m', 'fog', density=density, colour=colour, scale=3.2, rise=0.15)
    ob = volume_box(name, size, loc, mat)
    return ob, mat


def tick_breath(ob, mat, t, period=3.2, phase=0.0, reach=1.0):
    """Each breath: a puff that grows and drifts out along x, then thins away; `period` seconds between breaths."""
    k = ((t + phase) % period) / period
    swell = math.sin(math.pi * min(1.0, k * 1.6)) if k < 0.62 else 0.0
    ob.scale = (0.4 + 0.9 * k * reach, 0.6 + 0.5 * k, 0.6 + 0.5 * k) if swell > 0.01 else (0, 0, 0)
    nt = mat.node_tree
    nt.nodes['thick'].inputs[1].default_value = 3.0 * swell * 0.7
    nt.nodes['churn'].inputs['W'].default_value = t * 0.5
    nt.nodes['flow'].inputs['Location'].default_value = (-t * 0.3, 0, -t * 0.1)


class BlueFire:
    """A brazier's fire that can turn: its warm flames and a blue set beside them, crossfaded by `blue` (0 warm, 1 the cold blue the
    Rookery's braziers gutter to as the frost runs out), its light turning with them."""

    def __init__(self, name, loc, w=1.0, h=1.7, energy=1200, seed=0.0):
        x, y, z = loc
        self.warm, self.cold = [], []
        for i in range(3):
            for kind, store, cols in (('w', self.warm, ((1.0, 0.55, 0.12), (0.95, 0.2, 0.01), (0.35, 0.02, 0.0))),
                                      ('c', self.cold, ((0.75, 0.95, 1.0), (0.2, 0.55, 1.0), (0.02, 0.06, 0.4)))):
                m = flame_mat(f'{name}{kind}{i}', seed=seed + i * 7.3, hot=cols[0], mid=cols[1], cool=cols[2], strength=2.0)
                ob = plane(f'{name}{kind}{i}', w * (1.0 - 0.18 * i), h * (1.0 - 0.12 * i), m)
                ob.location = (x + (i - 1) * w * 0.12, y + i * 0.02, z + h * (1.0 - 0.12 * i) / 2)
                ob.rotation_euler = (0, 0, math.radians((i - 1) * 28))
                ob.visible_shadow = False
                store.append((m, ob))
        self.light = light(name + '_light', loc=(x, y - 0.2, z + h * 0.5), energy=energy, colour=(1.0, 0.5, 0.18), radius=w * 0.4)
        self.seed = seed

    def update(self, t, blue=0.0, gutter=0.0):
        """`gutter`: the flame shrinking low, as a fire does in a draught (the frost's breath through the hall)."""
        s = 1.0 - 0.45 * gutter
        for k, store in ((1.0 - blue, self.warm), (blue, self.cold)):
            for i, (m, ob) in enumerate(store):
                tick_flame(m, t * (1 + 0.07 * i), rise=1.6)
                v = k * s
                ob.scale = (v, v, v) if v > 0.02 else (0, 0, 0)
        c = [1.0 + (0.45 - 1.0) * blue, 0.5 + (0.75 - 0.5) * blue, 0.18 + (1.0 - 0.18) * blue]
        self.light.data.color = c
        flicker(self.light, t, 0.3 + 0.3 * gutter, 1.0, self.seed + 1, s)


# ---- the three pieces, made: no painting of them exists yet (docs/notes/eidolon-film-nivra-art-prompts.md asks) ------------------------

def rime_scale(name, loc, r=0.55, turn=0.0, tilt=0.35):
    """The Rime Scale: a scale of blue ice as broad as a shield, a shallow curved plate rounded at its top and pointed at its foot, ridged
    with fine growth lines, clear at its edge and deep blue in its heart, rime caught in its ridges."""
    verts, faces = [], []
    rings, segs = 14, 60
    for j in range(rings + 1):
        k = j / rings
        for i in range(segs):
            a = 2 * math.pi * i / segs
            # (a teardrop outline: round at the top, drawn to a point at the foot)
            px, pz = math.sin(a), math.cos(a)
            pz = pz if pz > 0 else pz * (1.25 + 0.25 * abs(px))
            x, z = px * r * k * (0.9 if pz < 0 else 1.0), pz * r * k
            y = -0.26 * r * (1 - k * k)  # (domed: its middle stands proud)
            # (ridged as a wyrm's scale is: flutes running out from its root, and growth steps across them)
            flute = 0.07 * r * abs(math.sin(a * 5)) * k
            step = 0.025 * r * (1 if (k * 7) % 2 < 1 else 0) * k
            verts.append((x, y - flute - step, z))
    for j in range(rings):
        for i in range(segs):
            a, b = j * segs + i, j * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    m = new_mat(name + '_m', blended=True)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    nt.links.new(tc.outputs['Object'], ln.inputs[0])
    ridges = M('SINE', M('MULTIPLY', ln.outputs['Value'], 90.0))
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.02, 0.12, 0.45, 1)
    ramp.color_ramp.elements[1].color = (0.45, 0.72, 1.0, 1)
    nt.links.new(M('ADD', M('MULTIPLY', ln.outputs['Value'], 1.2 / r), M('MULTIPLY', ridges, 0.06)), ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 0.35
    p.inputs['Roughness'].default_value = 0.06
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Transmission Weight'].default_value = 0.5
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.25
    nt.links.new(ridges, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Alpha'].default_value = 0.88
    me.materials.append(m)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = (tilt, 0, turn)
    # (a plate with a thickness, so its edge catches the light)
    sol = ob.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.05 * r / 0.4
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth()
    ob.select_set(False)
    return ob


def mere_pearl(name, loc, r=0.26):
    """The Mere-Pearl: a pearl of black ice the size of a fist, a deep lustre on it, and inside it something turning (a slow swirl of cold
    light seen through its skin, `tick_pearl`)."""
    ob = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name, None, segments=48, ring_count=24, radius=r, location=loc)
    bpy.ops.object.shade_smooth()
    m = new_mat(name + '_m')
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.01, 0.012, 0.02, 1)
    p.inputs['Roughness'].default_value = 0.05
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Specular IOR Level'].default_value = 1.0
    p.inputs['Sheen Weight'].default_value = 0.6
    p.inputs['Sheen Tint'].default_value = (0.5, 0.7, 1.0, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'turn'
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'RINGS'
    wave.inputs['Scale'].default_value = 3.0
    wave.inputs['Distortion'].default_value = 9.0
    wave.inputs['Detail'].default_value = 3.0
    nt.links.new(mp.outputs['Vector'], wave.inputs['Vector'])
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    # (the swirl shows in its middle, seen through the skin; its rim stays black and glossy)
    inner = M('MULTIPLY', M('POWER', M('SUBTRACT', wave.outputs['Fac'], 0.35, True), 1.2), M('POWER', M('SUBTRACT', 1.0, lw.outputs['Facing'], True), 1.5))
    p.inputs['Emission Color'].default_value = (0.12, 0.38, 0.95, 1)
    k = _value(nt, 'wake', 1.0)
    nt.links.new(M('MULTIPLY', M('MULTIPLY', inner, 3.5), k), p.inputs['Emission Strength'])
    ob.data.materials.append(m)
    return ob, m


def tick_pearl(mat, t, wake=1.0):
    nt = mat.node_tree
    nt.nodes['turn'].inputs['Rotation'].default_value = (t * 0.25, t * 0.4, t * 0.15)
    nt.nodes['wake'].outputs[0].default_value = wake


def phial(name, loc, h=0.7, r=0.16):
    """The Held Breath: a glass phial, round-bellied with a long neck and a cork, the grey mist inside frosting its glass from within
    (a fog volume in its belly, `tick_phial`); the cork lifts out as the breath is let go."""
    x, y, z = loc
    # (the glass: a lathed outline, belly to lip)
    prof = [(0.0, 0.0), (r * 0.7, 0.0), (r, h * 0.12), (r * 1.02, h * 0.32), (r * 0.8, h * 0.5), (r * 0.36, h * 0.62), (r * 0.3, h * 0.86), (r * 0.38, h * 0.9), (r * 0.36, h * 0.94)]
    segs = 32
    verts, faces = [], []
    for (pr, pz) in prof:
        for i in range(segs):
            a = 2 * math.pi * i / segs
            verts.append((math.cos(a) * pr, math.sin(a) * pr, pz))
    for j in range(len(prof) - 1):
        for i in range(segs):
            a, b = j * segs + i, j * segs + (i + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(glass_mat(name + '_glass', tint=(0.85, 0.93, 1.0), rough=0.02, glow=0.05, frost=0.25))
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth()
    ob.select_set(False)
    # (the mist inside it)
    mist_m = volume_mat(name + '_mist', 'fog', density=2.5, colour=(0.8, 0.86, 0.95), scale=6.0, rise=0.2)
    mist = volume_box(name + '_mist', (r * 1.6, r * 1.6, h * 0.5), (x, y, z + h * 0.28), mist_m)
    # (the cork: rough, brown, a little worn)
    cork_m = new_mat(name + '_cork')
    cp = cork_m.node_tree.nodes['Principled BSDF']
    cp.inputs['Base Color'].default_value = (0.16, 0.09, 0.045, 1)
    cp.inputs['Roughness'].default_value = 0.9
    cork = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_cork', cork_m, vertices=20, radius=r * 0.33, depth=h * 0.14, location=(x, y, z + h * 0.97))
    return ob, mist, mist_m, cork


def tick_phial(mist, mist_m, cork, base_z, h, t, open_=0.0):
    """`open_` 0 to 1: the cork drawn up and away, the mist thinning in the glass as the breath goes out."""
    cork.location.z = base_z + h * 0.97 + 0.6 * open_ * open_
    cork.location.x += 0.0
    cork.rotation_euler = (0.8 * open_, 0.3 * open_, 0)
    nt = mist_m.node_tree
    nt.nodes['thick'].inputs[1].default_value = 2.5 * 3.0 * (1 - 0.8 * open_)
    nt.nodes['churn'].inputs['W'].default_value = t * 0.6
    nt.nodes['flow'].inputs['Location'].default_value = (0, 0, -t * (0.2 + 1.2 * open_))


def frost_floor_mat(name, colour=(0.03, 0.032, 0.04), scale=1.2):
    """A stone floor that frost runs out across in a ring (`ring`, the ring's radius; `width` how far behind its front the frost has
    already set): the stone dark and polished, the frost white crystals with a bright leading edge."""
    m = new_mat(name)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], comb.inputs['X'])
    nt.links.new(sep.outputs['Z'], comb.inputs['Y'])
    nt.links.new(comb.outputs['Vector'], ln.inputs[0])
    flag = nt.nodes.new('ShaderNodeTexVoronoi')
    flag.feature = 'DISTANCE_TO_EDGE'
    flag.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], flag.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    grain = nt.nodes.new('ShaderNodeTexVoronoi')
    grain.inputs['Scale'].default_value = 40.0
    nt.links.new(tc.outputs['Object'], grain.inputs['Vector'])
    ring = _value(nt, 'ring', 0.0)
    d = M('ADD', ln.outputs['Value'], M('MULTIPLY', noise.outputs['Fac'], 0.9))
    inside = M('SUBTRACT', ring, d, True)
    frost = M('MULTIPLY', M('MINIMUM', M('MULTIPLY', inside, 1.2), 1.0), M('SUBTRACT', 1.0, M('MULTIPLY', grain.outputs['Distance'], 0.55), True))
    edge = M('MULTIPLY', M('SUBTRACT', 1.0, M('ABSOLUTE', M('MULTIPLY', M('SUBTRACT', ring, d), 3.0)), True), M('GREATER_THAN', ring, 0.05))
    seam = M('SUBTRACT', 1.0, M('DIVIDE', flag.outputs['Distance'], 0.03), True)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*colour, 1)
    # (the frost a pale blue-grey crust, not a white sheet: the floor still reads under it)
    mix.inputs['B'].default_value = (0.5, 0.62, 0.76, 1)
    nt.links.new(M('MINIMUM', M('ADD', M('MULTIPLY', frost, 0.75), M('MULTIPLY', seam, 0.015)), 1.0), mix.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(M('ADD', 0.12, M('MULTIPLY', frost, 0.4)), p.inputs['Roughness'])
    p.inputs['Emission Color'].default_value = (0.6, 0.85, 1.0, 1)
    nt.links.new(M('ADD', M('MULTIPLY', edge, 8.0), M('MULTIPLY', frost, 0.15)), p.inputs['Emission Strength'])
    return m


def tick_frost_floor(mat, ring):
    mat.node_tree.nodes['ring'].outputs[0].default_value = ring
