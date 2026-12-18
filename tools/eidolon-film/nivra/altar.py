"""EIDOLON-FILM, Nivra: the sanctum's carved pieces, made and shaded (no painting of them exists): the altar the three pieces lie on, cut
like the hall behind it (a plinth of two steps, corner pilasters, panelled sides with the wyrm in relief on its face and waves on its
ends, a moulded top, rime along its edges and icicles under its lip); the iron braziers that gutter blue; and the crystals that stand out
of the Glass Mere, faceted, tapering and chipped. Built on the shared stage and Nivra's ice (`ice.py`).
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
from stage import box, hash1, link, mesh_op, metal_mat, new_mat, plane
from ice import BlueFire, _math, glass_mat

STONE = (0.075, 0.08, 0.095)


def carved_stone(name, colour=STONE, rough=0.55):
    """The altar's stone: a cool grey, grained and lightly pitted, darker in its hollows (a noise for its grain, a finer one for its pits,
    both in its bump)."""
    m = new_mat(name)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 7.0
    n.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    pit = nt.nodes.new('ShaderNodeTexNoise')
    pit.inputs['Scale'].default_value = 60.0
    pit.inputs['Detail'].default_value = 1.0
    nt.links.new(tc.outputs['Object'], pit.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.45, colour[1] * 0.45, colour[2] * 0.45, 1)
    ramp.color_ramp.elements[1].color = (colour[0] * 1.7, colour[1] * 1.7, colour[2] * 1.7, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.35
    nt.links.new(M('ADD', n.outputs['Fac'], M('MULTIPLY', pit.outputs['Fac'], 0.4)), b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    return m


def relief_mat(name, picture, colour=STONE, strength=2.2, waves=False):
    """A panel carved in relief: the stone, raised where `picture`'s figure stands (its cut-out's own shape, softened), or, with `waves`,
    carved in rolling waves; the raised parts a little paler, the hollows darker."""
    m = new_mat(name)
    nt = m.node_tree
    M = _math(nt)
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if waves:
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
        wob = nt.nodes.new('ShaderNodeTexNoise')
        wob.inputs['Scale'].default_value = 3.0
        nt.links.new(tc.outputs['UV'], wob.inputs['Vector'])
        h = M('MULTIPLY', M('ADD', M('SINE', M('ADD', M('MULTIPLY', sep.outputs['Y'], 22.0), M('MULTIPLY', M('SINE', M('MULTIPLY', sep.outputs['X'], 9.0)), 1.6))), 1.0), 0.5)
        height = M('POWER', M('ADD', h, M('MULTIPLY', wob.outputs['Fac'], 0.2)), 2.0)
    else:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(picture, check_existing=True)
        nt.links.new(tc.outputs['UV'], tex.inputs['Vector'])
        luma = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(tex.outputs['Color'], luma.inputs[0])
        height = M('MULTIPLY', tex.outputs['Alpha'], M('ADD', 0.75, M('MULTIPLY', luma.outputs['Val'], 0.5)))
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (colour[0] * 0.55, colour[1] * 0.55, colour[2] * 0.6, 1)
    mix.inputs['B'].default_value = (colour[0] * 2.1, colour[1] * 2.1, colour[2] * 2.2, 1)
    nt.links.new(M('MINIMUM', height, 1.0), mix.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = 0.02
    nt.links.new(height, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.6
    return m


def _bevel(ob, width=0.03, segs=3):
    bv = ob.modifiers.new('worn', 'BEVEL')
    bv.width = width
    bv.segments = segs
    return ob


def _cone(name, loc, r1, r2, depth, mat, verts=8):
    return mesh_op(bpy.ops.mesh.primitive_cone_add, name, mat, vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc)


def carved_altar(name, centre, figure_path, rime=True):
    """The altar, carved: centred on `centre` (x, y) with the floor at -4.5. Returns its top's height (where the pieces lie)."""
    cx, cy = centre
    st = carved_stone(name + 'Stone')
    trim = carved_stone(name + 'Trim', colour=(0.09, 0.095, 0.11), rough=0.45)
    # (the plinth: two broad steps)
    _bevel(box(name + 'Step1', (5.2, 3.2, 0.22), (cx, cy, -4.39), st), 0.05)
    _bevel(box(name + 'Step2', (4.3, 2.4, 0.2), (cx, cy, -4.18), trim), 0.04)
    # (the body, and a base moulding where it meets the steps)
    _bevel(box(name, (3.2, 1.6, 1.13), (cx, cy, -3.515), st), 0.02)
    _bevel(box(name + 'Base', (3.42, 1.82, 0.14), (cx, cy, -4.01), trim), 0.04, 4)
    # (pilasters at its four corners)
    for sx in (-1, 1):
        for sy in (-1, 1):
            _bevel(box(f'{name}Pil{sx}{sy}', (0.26, 0.26, 1.17), (cx + sx * 1.6, cy + sy * 0.8, -3.495), trim), 0.03)
    # (two panels on its face, the wyrm in relief in each, mirrored; a raised frame round each)
    fy = cy - 0.8
    for i, sx in enumerate((-1, 1)):
        px = cx + sx * 0.72
        pan = plane(f'{name}Panel{i}', 1.1, 0.74, relief_mat(f'{name}Relief{i}', figure_path))
        pan.location = (px, fy - 0.006, -3.5)
        pan.scale.x = -sx
        for j, (dx, dz, w, h) in enumerate(((0, 0.4, 1.24, 0.07), (0, -0.4, 1.24, 0.07), (-0.6, 0, 0.07, 0.86), (0.6, 0, 0.07, 0.86))):
            _bevel(box(f'{name}Frame{i}{j}', (w, 0.05, h), (px + dx, fy - 0.02, -3.5 + dz), trim), 0.015, 2)
    # (waves carved on its two ends)
    for i, sx in enumerate((-1, 1)):
        end = plane(f'{name}End{i}', 1.1, 0.74, relief_mat(f'{name}Waves{i}', None, waves=True))
        end.location = (cx + sx * 1.606, cy, -3.5)
        end.rotation_euler = (0, 0, math.radians(90 * sx))
    # (the moulded top: a cove under a broad slab, its edge rounded)
    _bevel(box(name + 'Cove', (3.4, 1.8, 0.08), (cx, cy, -2.92), trim), 0.03, 3)
    _bevel(box(name + 'Top', (3.7, 2.05, 0.14), (cx, cy, -2.81), trim), 0.06, 5)
    top = -2.74
    if rime:
        # (rime along the top's edges, and icicles hanging from its lip)
        frost = glass_mat(name + 'Rime', tint=(0.9, 0.96, 1.0), rough=0.3, glow=0.25, frost=0.9)
        for j, (dx, dy, w, d) in enumerate(((0, -1.02, 3.72, 0.06), (0, 1.02, 3.72, 0.06), (-1.85, 0, 0.06, 2.06), (1.85, 0, 0.06, 2.06))):
            _bevel(box(f'{name}RimeEdge{j}', (w, d, 0.05), (cx + dx, cy + dy, -2.73), frost), 0.02, 2)
        for k in range(11):
            x = cx - 1.7 + k * 0.34 + (hash1(k, 3) - 0.5) * 0.12
            ln = 0.08 + 0.16 * hash1(k, 7)
            ic = _cone(f'{name}Icicle{k}', (x, cy - 1.03, -2.88 - ln / 2), 0.025, 0.0, ln, frost, verts=6)
            ic.rotation_euler = (math.pi, 0, 0)
    return top


class Brazier:
    """An iron brazier on a stem: a footed column, a shallow bowl with coals glowing in it, and its fire (`BlueFire`, warm until the frost
    reaches it), standing on the floor at `loc` (x, y); the fire's height is the bowl's."""

    def __init__(self, name, loc, height=1.7, seed=0):
        x, y = loc
        iron = metal_mat(name + 'Iron', colour=(0.05, 0.05, 0.055), rough=0.4)
        _cone(name + 'Foot', (x, y, -4.42), 0.32, 0.12, 0.16, iron, verts=16)
        mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + 'Stem', iron, vertices=12, radius=0.06, depth=height, location=(x, y, -4.5 + height / 2))
        _cone(name + 'Knop', (x, y, -4.5 + height * 0.55), 0.11, 0.11, 0.1, iron, verts=12)
        top = -4.5 + height
        _cone(name + 'Bowl', (x, y, top + 0.1), 0.16, 0.42, 0.22, iron, verts=20)
        coal = metal_mat(name + 'Coal', colour=(0.03, 0.02, 0.02), rough=0.8, glow=(1.0, 0.35, 0.08), glow_strength=3.0)
        self.coal = mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, name + 'Coals', coal, radius=0.36, location=(x, y, top + 0.12))
        self.coal.scale = (1, 1, 0.3)
        self.coal_m = coal
        self.fire = BlueFire(name + 'Fire', (x, y, top + 0.16), w=0.8, h=1.2, energy=900, seed=seed)
        self.light = self.fire.light

    def update(self, t, blue=0.0, gutter=0.0):
        self.fire.update(t, blue=blue, gutter=gutter)
        # (the coals cool with the fire: from ember orange to a faint blue)
        p = self.coal_m.node_tree.nodes['Principled BSDF']
        p.inputs['Emission Color'].default_value = (1.0 - 0.8 * blue, 0.35 + 0.2 * blue, 0.08 + 0.9 * blue, 1)
        p.inputs['Emission Strength'].default_value = 3.0 * (1 - 0.6 * blue)


def crystal(name, loc, h=1.6, w=0.3, lean=(0.0, 0.0), turn=0.0, seed=0, mat=None, spikes=4):
    """A cluster of ice crystals standing out of the mere: `spikes` long faceted points from one root, each tapering to a sharp, chipped
    tip (its facets knocked about by its own seed), leaning out from the others, the tallest `h`. Clear ice with frost inside."""
    m = mat or glass_mat(name + '_m', frost=0.5, glow=0.25)
    sides = 6
    verts, faces = [], []
    for s in range(spikes):
        hh = h * (1.0 if s == 0 else 0.45 + 0.4 * hash1(seed, 200 + s))
        ww = w * (1.0 if s == 0 else 0.55 + 0.3 * hash1(seed, 210 + s))
        ang = 2 * math.pi * s / max(1, spikes - 1) + hash1(seed, 220 + s)
        tilt = 0.0 if s == 0 else 0.35 + 0.35 * hash1(seed, 230 + s)
        tx, ty = math.cos(ang) * math.sin(tilt), math.sin(ang) * math.sin(tilt)
        base = len(verts)
        # (a tapering prism: wide at the root, narrowing to a chipped point; each ring's corners knocked about)
        prof = [(0.0, 1.0), (0.35, 0.92), (0.68, 0.7), (0.86, 0.36)]
        for ring, (z, r) in enumerate(prof):
            for i in range(sides):
                a = 2 * math.pi * i / sides + hash1(seed + s, i + ring * 7) * 0.35
                rr = r * ww * (0.78 + 0.44 * hash1(seed + s, 40 + i + ring * 9))
                zz = z * hh + (hash1(seed + s, 60 + i + ring) - 0.5) * 0.06 * hh
                verts.append((math.cos(a) * rr + tx * zz, math.sin(a) * rr + ty * zz, zz))
        tip = (tx * hh + (hash1(seed + s, 98) - 0.5) * ww * 0.3, ty * hh + (hash1(seed + s, 97) - 0.5) * ww * 0.3, hh)
        verts.append(tip)
        t_i = len(verts) - 1
        for ring in range(len(prof) - 1):
            for i in range(sides):
                a, b = base + ring * sides + i, base + ring * sides + (i + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        last = base + (len(prof) - 1) * sides
        for i in range(sides):
            faces.append((last + i, last + (i + 1) % sides, t_i))
        faces.append(tuple(base + i for i in reversed(range(sides))))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(m)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = (lean[0], lean[1], turn)
    return ob
