"""ENDING-ROAD-FILMS (docs/notes/ending-road-films.md): what these two films add to EIDOLON-FILM's stage (`tools/eidolon-film/stage.py`,
imported as it is, never edited): masonry and flagstones, a dirt road winding through grass, cloth (a banner lying on the ground, a flag or
a hanging banner moving in the wind), a carved waystone whose runes light, cards whose painting's light and tint change with the dawn, and
the world's fog moved with the light. Candidates to go back into the kit: `cloth`, `masonry_mat`, `flag_mat`, `set_tint`, `world_fog`.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
import bmesh
import bpy
from stage import card_mat, hash1, link, new_mat, plane, wobble
from art import art, size


# ---- the dawn: a card's tint and glow, the world's fog --------------------------------------------------------------------------------

def set_tint(mat, tint):
    """A card's painting tinted (multiplied) by `tint`, so night can turn to dawn over one painting."""
    for n in mat.node_tree.nodes:
        if n.type == 'MIX' and n.data_type == 'RGBA':
            n.inputs['B'].default_value = (*tint, 1)


def world_fog(density=None, colour=None):
    w = bpy.context.scene.world
    for n in w.node_tree.nodes:
        if n.type == 'PRINCIPLED_VOLUME':
            if density is not None:
                n.inputs['Density'].default_value = density
            if colour is not None:
                n.inputs['Color'].default_value = (*colour, 1)


def world_colour(c):
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (*c, 1)


# ---- cards ------------------------------------------------------------------------------------------------------------------------------

def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    """A painting far back, filling the frame behind everything."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0):
    """A cut-out painting standing in the scene (a hero, the king), `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    ob['h'] = h
    return ob, m


# ---- stone ------------------------------------------------------------------------------------------------------------------------------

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


def masonry_mat(name, colour=(0.32, 0.28, 0.24), scale=1.0, mortar=0.025, rough=0.85, axis='XZ', streaks=False):
    """Dressed stone blocks in courses (a castle's wall): each block its own shade, worn by a noise, the mortar dark and sunk (a bump).
    `scale` is blocks a metre; laid on the object's own X and Z (a wall facing -Y) or X and Y (a floor)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], comb.inputs['X'])
    nt.links.new(sep.outputs['Z' if axis == 'XZ' else 'Y'], comb.inputs['Y'])
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = mortar
    br.inputs['Brick Width'].default_value = 1.6
    br.inputs['Row Height'].default_value = 0.6
    br.inputs['Color1'].default_value = (*colour, 1)
    br.inputs['Color2'].default_value = (colour[0] * 0.55, colour[1] * 0.52, colour[2] * 0.5, 1)
    br.inputs['Mortar'].default_value = (*(c * 0.18 for c in colour), 1)
    br.inputs['Bias'].default_value = 0.0
    br.offset = 0.5
    nt.links.new(comb.outputs['Vector'], br.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 5.5
    noise.inputs['Detail'].default_value = 12.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.75
    nt.links.new(br.outputs['Color'], mix.inputs['A'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.45, 0.45, 0.45, 1)
    ramp.color_ramp.elements[1].color = (1.15, 1.1, 1.05, 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['B'])
    # (weather: broad stains and soot, darker in patches and towards the foot)
    stain = nt.nodes.new('ShaderNodeTexNoise')
    stain.inputs['Scale'].default_value = 0.35
    stain.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], stain.inputs['Vector'])
    sr = nt.nodes.new('ShaderNodeValToRGB')
    sr.color_ramp.elements[0].position = 0.3
    sr.color_ramp.elements[0].color = (0.22, 0.2, 0.17, 1)
    sr.color_ramp.elements[1].position = 0.7
    sr.color_ramp.elements[1].color = (1.0, 0.97, 0.92, 1)
    nt.links.new(stain.outputs['Fac'], sr.inputs['Fac'])
    worn = nt.nodes.new('ShaderNodeMix')
    worn.data_type = 'RGBA'
    worn.blend_type = 'MULTIPLY'
    worn.inputs['Factor'].default_value = 1.0
    nt.links.new(mix.outputs['Result'], worn.inputs['A'])
    nt.links.new(sr.outputs['Color'], worn.inputs['B'])
    out = worn.outputs['Result']
    if streaks:
        # (rain streaks down the face: a noise stretched tall, darkening in long runs; and a little green damp in the darkest)
        st = nt.nodes.new('ShaderNodeMapping')
        st.inputs['Scale'].default_value = (7.0, 7.0, 0.35)
        nt.links.new(tc.outputs['Object'], st.inputs['Vector'])
        sn = nt.nodes.new('ShaderNodeTexNoise')
        sn.inputs['Scale'].default_value = 1.0
        sn.inputs['Detail'].default_value = 5.0
        nt.links.new(st.outputs['Vector'], sn.inputs['Vector'])
        sr2 = nt.nodes.new('ShaderNodeValToRGB')
        sr2.color_ramp.elements[0].position = 0.35
        sr2.color_ramp.elements[0].color = (0.66, 0.67, 0.6, 1)
        sr2.color_ramp.elements[1].position = 0.6
        sr2.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
        nt.links.new(sn.outputs['Fac'], sr2.inputs['Fac'])
        rain = nt.nodes.new('ShaderNodeMix')
        rain.data_type = 'RGBA'
        rain.blend_type = 'MULTIPLY'
        rain.inputs['Factor'].default_value = 1.0
        nt.links.new(out, rain.inputs['A'])
        nt.links.new(sr2.outputs['Color'], rain.inputs['B'])
        out = rain.outputs['Result']
    nt.links.new(out, p.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.9
    nt.links.new(_math(nt, 'ADD', _math(nt, 'SUBTRACT', 1.0, br.outputs['Fac']), _math(nt, 'MULTIPLY', noise.outputs['Fac'], 0.3)), bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    return m


def flag_mat(name, colour=(0.2, 0.18, 0.16), scale=0.9, rough=0.8):
    """Flagstones: irregular stones (a Voronoi's cells) with dark sunk seams, each its own shade, worn by a noise."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    vc = nt.nodes.new('ShaderNodeTexVoronoi')
    vc.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], vc.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 6.0
    noise.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    seam = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', vo.outputs['Distance'], 0.022), True)
    shade = _math(nt, 'MULTIPLY', _math(nt, 'ADD', 0.55, _math(nt, 'MULTIPLY', _math(nt, 'ADD', vc.outputs['Distance'], noise.outputs['Fac']), 0.4)), _math(nt, 'SUBTRACT', 1.0, _math(nt, 'MULTIPLY', seam, 0.6)))
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs['A'].default_value = (*colour, 1)
    comb = nt.nodes.new('ShaderNodeCombineColor')
    for k in ('Red', 'Green', 'Blue'):
        nt.links.new(shade, comb.inputs[k])
    nt.links.new(comb.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.5
    nt.links.new(_math(nt, 'SUBTRACT', 1.0, seam), bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    return m


def road_mat(name, amp=4.0, freq=0.045, width=2.4, dirt=(0.3, 0.21, 0.13), grass=(0.08, 0.1, 0.04)):
    """A dirt road winding through grass: its middle at x = amp sin(freq y) (the same curve `road_x` gives), rutted, its verges ragged."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    # (laid by the world's own x and y, so the road on the ground follows `road_x` wherever the plane lies)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    tc = type('tc', (), {'outputs': {'Object': geo.outputs['Position']}})
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 0.6
    noise.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 14.0
    fine.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    # (grass: tufts and patches of a lighter, drier green in the verges)
    tuft = nt.nodes.new('ShaderNodeTexVoronoi')
    tuft.inputs['Scale'].default_value = 9.0
    nt.links.new(tc.outputs['Object'], tuft.inputs['Vector'])
    mid = _math(nt, 'MULTIPLY', _math(nt, 'SINE', _math(nt, 'MULTIPLY', sep.outputs['Y'], freq)), amp)
    off = _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', sep.outputs['X'], mid))
    ragged = _math(nt, 'ADD', off, _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', noise.outputs['Fac'], 0.5), 1.6))
    on = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'SUBTRACT', ragged, width), 0.6), True)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(on, mix.inputs['Factor'])
    gr = nt.nodes.new('ShaderNodeValToRGB')
    gr.color_ramp.elements[0].color = (grass[0] * 0.6, grass[1] * 0.6, grass[2] * 0.6, 1)
    gr.color_ramp.elements[1].color = (grass[0] * 1.9, grass[1] * 1.7, grass[2] * 1.2, 1)
    nt.links.new(_math(nt, 'MULTIPLY', tuft.outputs['Distance'], noise.outputs['Fac']), gr.inputs['Fac'])
    nt.links.new(gr.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (*dirt, 1)
    shade = nt.nodes.new('ShaderNodeMix')
    shade.data_type = 'RGBA'
    shade.blend_type = 'MULTIPLY'
    shade.inputs['Factor'].default_value = 1.0
    nt.links.new(mix.outputs['Result'], shade.inputs['A'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.5, 0.5, 0.5, 1)
    ramp.color_ramp.elements[1].color = (1.4, 1.35, 1.25, 1)
    nt.links.new(fine.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], shade.inputs['B'])
    nt.links.new(shade.outputs['Result'], p.inputs['Base Color'])
    # (two ruts worn by carts, a little way either side of the middle)
    rut = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', off, 0.9)), 0.25), True), on)
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.7
    nt.links.new(_math(nt, 'SUBTRACT', _math(nt, 'ADD', fine.outputs['Fac'], _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 1.0, on), 0.6)), _math(nt, 'MULTIPLY', rut, 0.5)), bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.95
    return m


def road_x(y, amp=4.0, freq=0.045):
    return amp * math.sin(freq * y)


# ---- cloth ------------------------------------------------------------------------------------------------------------------------------

class Cloth:
    """A cloth `w` by `h` (a grid of `nx` by `ny` faces), its shape a function of its own (u, v) and the time, set again each frame:
    `shape(u, v, t) -> (x, y, z)` in the object's space. u runs across it (0 to 1), v down it (0 at its pole or head, 1 at its foot)."""

    def __init__(self, name, mat, shape, nx=24, ny=48):
        self.shape, self.nx, self.ny = shape, nx, ny
        me = bpy.data.meshes.new(name)
        vs = [shape(i / nx, j / ny, 0.0) for j in range(ny + 1) for i in range(nx + 1)]
        fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
        me.from_pydata(vs, [], fs)
        uv = me.uv_layers.new()
        for f, poly in enumerate(me.polygons):
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                i, j = vi % (nx + 1), vi // (nx + 1)
                uv.data[li].uv = (i / nx, 1 - j / ny)
        me.materials.append(mat)
        for poly in me.polygons:
            poly.use_smooth = True
        self.ob = link(bpy.data.objects.new(name, me))

    def update(self, t):
        nx, ny = self.nx, self.ny
        co = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                co.extend(self.shape(i / nx, j / ny, t))
        self.ob.data.vertices.foreach_set('co', co)
        self.ob.data.update()


def lying(w, h, seed, ridge=0.08):
    """A banner thrown down on the ground: flat at its foot, folded in soft ridges across it, its head over its fallen pole."""
    def shape(u, v, t):
        x = (u - 0.5) * w * (1 - 0.12 * v * (0.5 + hash1(seed)))
        y = (1 - v) * h
        folds = ridge * (0.5 + 0.5 * math.sin(v * 11 + seed * 3.1 + u * 1.7)) * math.sin(math.pi * u) ** 0.4
        crease = 0.05 * max(0.0, math.sin(u * 7 + seed)) * (1 - v)
        z = 0.012 + folds * (0.35 + 0.65 * v) + crease
        if v < 0.06:
            z += 0.07 * (1 - v / 0.06)
        return (x, y, z)
    return shape


def flying(w, h, amp=0.35, speed=1.0, seed=0.0):
    """A flag on its pole (the pole at u = 0, along z), streaming out along +x in the wind, rippling."""
    def shape(u, v, t):
        x = u * w
        ph = t * 5.5 * speed - u * 6.0 + seed
        y = amp * u * math.sin(ph) + 0.08 * u * math.sin(ph * 2.3 + v * 4)
        z = -v * h - 0.12 * u * u + 0.05 * u * math.sin(ph * 0.7 + v * 3)
        return (x, y, z)
    return shape


def hanging(w, h, amp=0.12, speed=0.6, seed=0.0):
    """A long banner hung from a rod (its top, v = 0), down a wall, stirring a little in the wind (more towards its foot)."""
    def shape(u, v, t):
        x = (u - 0.5) * w
        ph = t * 2.2 * speed + v * 3.0 + seed
        y = -amp * v * v * (0.6 + 0.4 * math.sin(ph)) - 0.03 * math.sin(u * 9 + ph)
        z = -v * h
        return (x, y, z)
    return shape


def cloth_mat(name, key, emit=0.12, sheen=0.4):
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.78)
    p = m.node_tree.nodes['Principled BSDF']
    try:
        p.inputs['Sheen Weight'].default_value = sheen
    except KeyError:
        pass
    return m


# ---- the waystone -----------------------------------------------------------------------------------------------------------------------

def waystone_mat(name, glow=(1.0, 0.72, 0.28)):
    """Weathered standing stone with runes cut round its middle that light (the object's own `lit`, 0 to 1, read by the shader, so many
    stones share one material and each lights on its own)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4.0
    noise.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.045, 1)
    ramp.color_ramp.elements[1].color = (0.3, 0.28, 0.24, 1)
    lichen = ramp.color_ramp.elements.new(0.75)
    lichen.color = (0.16, 0.18, 0.09, 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    # (the runes: a band round the stone's middle, cut in short strokes: a Voronoi's thin edges kept where a wave says)
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = 5.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    line = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', vo.outputs['Distance'], 0.02), True)
    z = sep.outputs['Z']
    band = _math(nt, 'MULTIPLY', _math(nt, 'GREATER_THAN', z, 0.9), _math(nt, 'LESS_THAN', z, 1.7))
    ring = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', z, 0.82)), 0.025), True), 1.0)
    ring2 = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', z, 1.78)), 0.025), True)
    cut = _math(nt, 'MAXIMUM', _math(nt, 'MAXIMUM', _math(nt, 'MULTIPLY', line, band), ring), ring2)
    lit = nt.nodes.new('ShaderNodeAttribute')
    lit.attribute_type = 'OBJECT'
    lit.attribute_name = 'lit'
    p.inputs['Emission Color'].default_value = (*glow, 1)
    nt.links.new(_math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', cut, lit.outputs['Fac']), 9.0), p.inputs['Emission Strength'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.8
    nt.links.new(_math(nt, 'SUBTRACT', noise.outputs['Fac'], _math(nt, 'MULTIPLY', cut, 0.4)), bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.9
    return m


def waystone(name, mat, loc, h=2.4, seed=0):
    """A standing stone, `h` tall: eight-sided, tapering, its faces irregular (each corner pushed in or out by its own fixed amount), a
    pointed, broken top; its runes lit by `ob['lit']`."""
    bm = bmesh.new()
    sides, rings = 8, 7
    rows = []
    for r in range(rings):
        k = r / (rings - 1)
        z = k * h * 0.86
        rad = 0.42 * (1 - 0.35 * k) * (1 + 0.08 * math.sin(r * 2.1 + seed))
        row = []
        for s in range(sides):
            a = 2 * math.pi * s / sides + 0.1 * hash1(seed * 31 + s)
            rr = rad * (0.85 + 0.3 * hash1(seed * 17 + s * 5 + r))
            row.append(bm.verts.new((rr * math.cos(a) * 1.25, rr * math.sin(a) * 0.8, z)))
        rows.append(row)
    top = bm.verts.new((0.05 * (hash1(seed) - 0.5), 0.0, h))
    bot = bm.verts.new((0, 0, 0))
    for r in range(rings - 1):
        for s in range(sides):
            bm.faces.new((rows[r][s], rows[r][(s + 1) % sides], rows[r + 1][(s + 1) % sides], rows[r + 1][s]))
    for s in range(sides):
        bm.faces.new((rows[-1][s], rows[-1][(s + 1) % sides], top))
        bm.faces.new((rows[0][(s + 1) % sides], rows[0][s], bot))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = (0.03 * (hash1(seed, 2) - 0.5), 0.04 * (hash1(seed, 3) - 0.5), 2 * math.pi * hash1(seed, 4))
    ob['lit'] = 0.0
    bevel = ob.modifiers.new('soft', 'BEVEL')
    bevel.width = 0.03
    bevel.segments = 2
    return ob
