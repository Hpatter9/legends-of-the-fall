"""EIDOLON-FILM-Gorm (docs/notes/eidolon-film-gorm.md): what Gorm's films are made of beyond the shared stage (`../stage.py`, read only):
stone that is modelled, not a primitive (boulders shaped by a displacement, dressed blocks with bevelled edges, a wall of them laid in
courses, mossy stone, flagstones whose seams run with fire, a carved letter), grit that falls and dust that hangs in the torchlight, the
quake that shakes the frame, torches on iron brackets, and a painting card whose molten seams can kindle on their own.

Everything moves by the shot's time, as on the shared stage: any frame renders alone and the same every time."""
import math, os, sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from stage import (Fire, clamp, glow_mat, hash1, light, link, new_mat, plane, wobble)  # (the shared stage, read only)
from gprep import art, size

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))


# ---- the quake ------------------------------------------------------------------------------------------------------------------------

def quake(t, hits, amount=1.0):
    """A heavy, ground-borne shake: each hit (`at`, `size`) is a hard jolt mostly up and down that rings out over about a second, slower
    and deeper than a fire's shiver. Returns (dx, dz, roll) to add to a camera."""
    dx = dz = roll = 0.0
    for at, size in hits:
        d = t - at
        if d < 0 or d > 2.2:
            continue
        env = size * amount * math.exp(-d * 3.2) * min(1.0, d * 40)
        dz += env * math.sin(d * 38 + at) * 0.9
        dx += env * math.sin(d * 23 + at * 3) * 0.45
        roll += env * math.sin(d * 17 + at * 5) * 0.012
    return dx, dz, roll


# ---- stone ----------------------------------------------------------------------------------------------------------------------------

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


def rock_mat(name, colour=(0.16, 0.14, 0.12), moss=0.0, moss_colour=(0.09, 0.14, 0.03), scale=3.0, rough=0.88, bump=0.6, lichen=0.25):
    """Weathered quarry stone: two noises for its grain and blotches, a fine bump, flecks of pale lichen, and moss on whatever faces up
    (`moss`, 0 to 1: how much of the top it takes)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    big = nt.nodes.new('ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = scale
    big.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = scale * 9
    fine.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.45, colour[1] * 0.45, colour[2] * 0.45, 1)
    ramp.color_ramp.elements[1].color = (colour[0] * 1.5, colour[1] * 1.45, colour[2] * 1.4, 1)
    nt.links.new(_math(nt, 'ADD', _math(nt, 'MULTIPLY', big.outputs['Fac'], 0.7), _math(nt, 'MULTIPLY', fine.outputs['Fac'], 0.3)), ramp.inputs['Fac'])
    col = ramp.outputs['Color']
    if lichen:
        # (pale lichen in small blotches)
        lv = nt.nodes.new('ShaderNodeTexVoronoi')
        lv.inputs['Scale'].default_value = scale * 6
        nt.links.new(tc.outputs['Object'], lv.inputs['Vector'])
        spot = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 0.12, lv.outputs['Distance'], True), 8.0 * lichen)
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        nt.links.new(spot, mix.inputs['Factor'])
        nt.links.new(col, mix.inputs['A'])
        mix.inputs['B'].default_value = (0.42, 0.42, 0.33, 1)
        col = mix.outputs['Result']
    if moss:
        # (moss on the faces that look up, broken up by a noise)
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(geo.outputs['Normal'], sep.inputs['Vector'])
        mn = nt.nodes.new('ShaderNodeTexNoise')
        mn.inputs['Scale'].default_value = scale * 2.2
        mn.inputs['Detail'].default_value = 5.0
        nt.links.new(tc.outputs['Object'], mn.inputs['Vector'])
        up = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', sep.outputs['Z'], 1.0 - 0.75 * moss, True), 4.0)
        cover = _math(nt, 'MULTIPLY', up, _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', mn.outputs['Fac'], 0.38, True), 4.0), True)
        mm = nt.nodes.new('ShaderNodeMix')
        mm.data_type = 'RGBA'
        nt.links.new(cover, mm.inputs['Factor'])
        nt.links.new(col, mm.inputs['A'])
        mramp = nt.nodes.new('ShaderNodeValToRGB')
        mramp.color_ramp.elements[0].color = (moss_colour[0] * 0.6, moss_colour[1] * 0.6, moss_colour[2] * 0.6, 1)
        mramp.color_ramp.elements[1].color = (moss_colour[0] * 1.6, moss_colour[1] * 1.6, moss_colour[2] * 1.3, 1)
        nt.links.new(fine.outputs['Fac'], mramp.inputs['Fac'])
        nt.links.new(mramp.outputs['Color'], mm.inputs['B'])
        col = mm.outputs['Result']
    nt.links.new(col, p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = bump
    nt.links.new(_math(nt, 'ADD', big.outputs['Fac'], fine.outputs['Fac']), b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    return m


def _cloud(name, scale=0.6, depth=2):
    tex = bpy.data.textures.new(name, 'CLOUDS')
    tex.noise_scale = scale
    tex.noise_depth = depth
    return tex


def boulder(name, loc, radius=1.0, mat=None, seed=0, squash=(1, 1, 0.75), rough=0.35, rot=(0, 0, 0), chips=0.35):
    """A boulder: a subdivided sphere pushed out of round by a noise (a displacement read where it was made, so each is its own shape),
    squashed, then cut down to a few planes (a decimation) so it breaks into faces like split stone: a rock, not a ball. Its shape is
    fixed when it is made, so a boulder can fall and roll without changing."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=radius, location=(loc[0] + seed * 37.0, loc[1], loc[2]))
    ob = bpy.context.object
    ob.name = name
    tex = _cloud(name + '_n', scale=0.45 * radius + 0.2, depth=3)
    tex.noise_basis = 'VORONOI_F1' if seed % 2 else 'BLENDER_ORIGINAL'
    d = ob.modifiers.new('shape', 'DISPLACE')
    d.texture = tex
    d.strength = radius * rough
    d.texture_coords = 'GLOBAL'
    ob.modifiers.new('chips', 'DECIMATE').ratio = chips
    bpy.ops.object.modifier_apply(modifier='shape')
    bpy.ops.object.modifier_apply(modifier='chips')
    ob.scale = squash
    ob.rotation_euler = rot
    ob.location = loc
    bpy.ops.object.shade_flat()
    if mat:
        ob.data.materials.append(mat)
    return ob


def block(name, size, loc, mat=None, bevel=0.06, rot=(0, 0, 0)):
    """A dressed block of stone: a box with its edges bevelled and a little out of true, so the light catches its arrises."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bv = ob.modifiers.new('bevel', 'BEVEL')
    bv.width = bevel
    bv.segments = 2
    bv.limit_method = 'ANGLE'
    if mat:
        ob.data.materials.append(mat)
    return ob


def wall(name, x0, x1, y, z0, courses, mat, course_h=0.9, depth=1.0, seed=0, face_y=-1, axis='x'):
    """A wall of dressed blocks laid in courses, each course's joints offset from the one below, each block a little different in length
    and a little proud or shy of the face. `axis` 'x': it runs along x from `x0` to `x1` at `y`; 'y': along y from `x0` to `x1` at x `y`."""
    obs = []
    for c in range(courses):
        z = z0 + c * course_h + course_h / 2
        a = x0 - (hash1(c, seed) * 0.9 if c % 2 else 0)
        i = 0
        while a < x1:
            L = 1.3 + hash1(i * 7 + c, seed + 3) * 1.1
            w = min(L, x1 - a + 0.6)
            proud = (hash1(i + c * 31, seed + 5) - 0.5) * 0.08
            if axis == 'x':
                obs.append(block(f'{name}{c}_{i}', (w - 0.04, depth, course_h - 0.04), (a + w / 2, y + proud * face_y, z), mat, bevel=0.07))
            else:
                obs.append(block(f'{name}{c}_{i}', (depth, w - 0.04, course_h - 0.04), (y + proud * face_y, a + w / 2, z), mat, bevel=0.07))
            a += w
            i += 1
    return obs


# ---- raw quarry stone (the director's second look: no tidy blocks) -----------------------------------------------------------------

def quarry_mat(name, colour=(0.22, 0.2, 0.18), moss=0.0, scale=1.3, bump=1.6, strata=1.0, cracks=1.0, marks='Y', ember=False,
               world=True, crack_w=0.035):
    """Raw quarry stone: `rock_mat`'s grain and moss, with the hill's strata in bands up its face (lighter and darker beds, each a little
    proud), dark cracks running through it (and, with `ember`, fire in them: `kindle_cracks`), and the quarrymen's tool marks (the drill
    and feather grooves, running across `marks`: 'X', 'Y' or 'DIAGONAL'; None for none) in its bump. `world`: the beds lie by the scene's
    height, so they run on from stone to stone; a stone that moves takes them in its own space."""
    m = rock_mat(name, colour, moss=moss, scale=scale, bump=bump, lichen=0.3)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    if world:
        pos = nt.nodes.new('ShaderNodeNewGeometry').outputs['Position']
    else:
        pos = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    base = p.inputs['Base Color'].links[0].from_socket
    old_bump = p.inputs['Normal'].links[0].from_node
    # (the beds: soft bands up the face, a noise pushing them out of level)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 0.55
    wv.inputs['Distortion'].default_value = 5.0
    wv.inputs['Detail'].default_value = 3.0
    wv.inputs['Detail Scale'].default_value = 0.6
    nt.links.new(pos, wv.inputs['Vector'])
    bed = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', wv.outputs['Fac'], 0.5), 0.9 * strata)
    # (the cracks: the edges of a stretched Voronoi, thinned to lines)
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 0.9
    vor.inputs['Randomness'].default_value = 1.0
    warp = nt.nodes.new('ShaderNodeTexNoise')
    warp.inputs['Scale'].default_value = 2.0
    nt.links.new(pos, warp.inputs['Vector'])
    vin = nt.nodes.new('ShaderNodeVectorMath')
    vin.operation = 'ADD'
    nt.links.new(pos, vin.inputs[0])
    vsc = nt.nodes.new('ShaderNodeVectorMath')
    vsc.operation = 'SCALE'
    nt.links.new(warp.outputs['Color'], vsc.inputs[0])
    vsc.inputs['Scale'].default_value = 0.35
    nt.links.new(vsc.outputs['Vector'], vin.inputs[1])
    nt.links.new(vin.outputs['Vector'], vor.inputs['Vector'])
    crack = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', crack_w, vor.outputs['Distance'], True), cracks / crack_w, True)
    # (the colour: beds lighter and darker, the cracks near black)
    shade = nt.nodes.new('ShaderNodeMix')
    shade.data_type = 'RGBA'
    shade.blend_type = 'MULTIPLY'
    shade.inputs['Factor'].default_value = 1.0
    nt.links.new(base, shade.inputs['A'])
    bedc = nt.nodes.new('ShaderNodeCombineXYZ')
    lv = _math(nt, 'ADD', 1.0, bed)
    for k in ('X', 'Y', 'Z'):
        nt.links.new(lv, bedc.inputs[k])
    nt.links.new(bedc.outputs['Vector'], shade.inputs['B'])
    dark = nt.nodes.new('ShaderNodeMix')
    dark.data_type = 'RGBA'
    nt.links.new(_math(nt, 'MULTIPLY', crack, 0.85), dark.inputs['Factor'])
    nt.links.new(shade.outputs['Result'], dark.inputs['A'])
    dark.inputs['B'].default_value = (0.012, 0.01, 0.008, 1)
    nt.links.new(dark.outputs['Result'], p.inputs['Base Color'])
    # (the bump: the old grain, the beds' ledges, the cracks cut in, the tool marks)
    height = _math(nt, 'ADD', old_bump.inputs['Height'].links[0].from_socket, _math(nt, 'MULTIPLY', bed, 1.4))
    height = _math(nt, 'SUBTRACT', height, _math(nt, 'MULTIPLY', crack, 0.9))
    if marks:
        tm = nt.nodes.new('ShaderNodeTexWave')
        tm.wave_type = 'BANDS'
        tm.bands_direction = marks
        tm.wave_profile = 'SAW'
        tm.inputs['Scale'].default_value = 5.5
        tm.inputs['Distortion'].default_value = 1.2
        tm.inputs['Detail'].default_value = 1.0
        nt.links.new(pos, tm.inputs['Vector'])
        patch = nt.nodes.new('ShaderNodeTexNoise')
        patch.inputs['Scale'].default_value = 0.8
        nt.links.new(pos, patch.inputs['Vector'])
        height = _math(nt, 'ADD', height, _math(nt, 'MULTIPLY', tm.outputs['Fac'], _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', patch.outputs['Fac'], 0.42, True), 1.6)))
    nt.links.new(height, old_bump.inputs['Height'])
    if ember:
        # (fire in the cracks: the emission's strength is a value a shot turns up and down)
        k = nt.nodes.new('ShaderNodeValue')
        k.name = 'ember'
        k.outputs[0].default_value = 0.0
        p.inputs['Emission Color'].default_value = (1.0, 0.36, 0.05, 1)
        nt.links.new(_math(nt, 'MULTIPLY', _math(nt, 'MULTIPLY', crack, crack), k.outputs[0]), p.inputs['Emission Strength'])
    return m


def kindle_cracks(mat, v):
    """How hot the cracks of an `ember` quarry stone glow (0 cold)."""
    mat.node_tree.nodes['ember'].outputs[0].default_value = v


def _active(ob):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def hewn(name, size, loc, mat=None, seed=0, rough=0.12, cuts=8, facets=0.5, rot=(0, 0, 0), strata=0.0):
    """A rough-hewn stone: a box cut up and pushed out of true by a noise (`rough`, metres), its surface broken into flat facets like
    split stone (`facets`, the share of faces kept), and with `strata` its beds standing proud and shy in steps up its sides. Fixed when
    made, so it can move."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(loc[0] + seed * 41.0, loc[1] + 300, loc[2]))
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=cuts)
    bpy.ops.object.mode_set(mode='OBJECT')
    if strata:
        # (the beds: each band of height pushed out or in from the stone's middle by its own amount)
        for v in ob.data.vertices:
            band = math.floor((v.co.z + 50) * 2.4 + hash1(seed, 3) * 3)
            f = 1.0 + strata * (hash1(band, seed + 11) - 0.5)
            v.co.x *= f
            v.co.y *= f
    d = ob.modifiers.new('shape', 'DISPLACE')
    d.texture = _cloud(name + '_n', scale=0.35 + 0.15 * hash1(seed, 1), depth=3)
    d.strength = rough
    d.mid_level = 0.5
    d.texture_coords = 'GLOBAL'
    ob.modifiers.new('facets', 'DECIMATE').ratio = facets
    _active(ob)
    bpy.ops.object.modifier_apply(modifier='shape')
    bpy.ops.object.modifier_apply(modifier='facets')
    bpy.ops.object.shade_flat()
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        ob.data.materials.append(mat)
    return ob


def rubble(name, n, lo, hi, mat, seed=0, big=0.45):
    """Quarry rubble: `n` angular broken stones strewn between `lo` and `hi` on the floor (x, y), the odd one large."""
    obs = []
    for i in range(n):
        h = lambda k: hash1(i, seed * 13 + k)
        s = big * (0.2 + 0.8 * h(1) ** 2)
        x = lo[0] + (hi[0] - lo[0]) * h(2)
        y = lo[1] + (hi[1] - lo[1]) * h(3)
        obs.append(hewn(f'{name}{i}', (s * (1 + h(4)), s * (0.8 + h(5)), s * (0.5 + 0.5 * h(6))), (x, y, s * 0.2), mat, seed=seed * 50 + i,
                        rough=s * 0.35, cuts=3, facets=0.2, rot=(0.3 * (h(7) - 0.5), 0.3 * (h(8) - 0.5), h(9) * 6)))
    return obs


def quarry_face(name, side, mat, steps=6, y0=-4, y1=46, x0=1.9, rise=2.0, run=1.25, seed=0, ledge_mat=None):
    """One side of the quarry as the quarrymen left it: great steps cut back into the hill, each face raw cut stone in long uneven
    stretches (some proud, some shy, their tops broken), its ledge a rough mossy shelf with rubble along it."""
    for s_ in range(steps):
        x = side * (x0 + s_ * run + 0.8)
        a, i = y0, 0
        while a < y1:
            h = lambda k: hash1(i * 7 + s_, seed + k)
            L = 3.0 + 2.5 * h(1)
            dep = 1.6 + 0.5 * h(2)
            top = rise * (0.92 + 0.16 * h(3))
            hewn(f'{name}{s_}_{i}', (dep, L + 0.3, top), (x + side * (0.12 * (h(4) - 0.5)), a + L / 2, s_ * rise + top / 2), mat,
                 seed=seed * 100 + s_ * 20 + i, rough=0.32, cuts=10, facets=0.45)
            a += L
            i += 1
        lx = side * (x0 + s_ * run + 0.8 + run / 2 + 0.6)
        a, i = y0, 0
        while a < y1:
            L = 5.0 + 3.0 * hash1(i, seed + s_ + 40)
            hewn(f'{name}{s_}L{i}', (run + 0.5, L + 0.2, 0.4), (lx, a + L / 2, (s_ + 1) * rise - 0.1), ledge_mat or mat, seed=seed * 100 + s_ * 20 + i + 500,
                 rough=0.16, cuts=6, facets=0.5)
            a += L
            i += 1


def carve(ob, cutter, keep=False):
    """Cut `cutter`'s shape out of `ob` (a boolean difference, applied); the cutter is then removed unless `keep`."""
    m = ob.modifiers.new('carve_' + cutter.name, 'BOOLEAN')
    m.operation = 'DIFFERENCE'
    m.solver = 'EXACT'
    m.object = cutter
    _active(ob)
    for mod in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if keep:
        cutter.hide_render = True
    else:
        bpy.data.objects.remove(cutter, do_unlink=True)
    return ob


def text_mesh(name, text, size, loc, extrude, face='cinzel-decorative-900-normal', rot=(math.radians(90), 0, 0), mat=None):
    """Letters as a solid mesh (for carving with, or as the lit floor of a carving)."""
    ob = carved_text(name, text, size, loc, mat or new_mat(name + '_m'), extrude=extrude, rot=rot, face=face)
    ob.data.bevel_depth = 0.0
    _active(ob)
    bpy.ops.object.convert(target='MESH')
    return bpy.context.object


def carved_altar(name, loc, mat, motto='WHAT STANDS, STANDS', glow=None):
    """The Rookery's altar, carved: a rough plinth, a dressed body with pilasters at its front corners and a sunk panel cut with a motto,
    and a rough-edged top slab overhanging it. `glow` (a material) lights the motto's letters from inside. Returns its parts, the body
    first."""
    x, y, z = loc
    parts = []
    body = block(name, (3.0, 1.3, 0.74), (x, y, z + 0.18 + 0.37), mat, bevel=0.05)
    # (the panel sunk in its face, and the motto cut into the panel)
    pc = block(name + '_pc', (2.3, 0.2, 0.44), (x, y - 0.65, z + 0.55), None, bevel=0.0)
    carve(body, pc)
    tx = text_mesh(name + '_tx', motto, 0.13, (x, y - 0.6 + 0.0, z + 0.55), extrude=0.06, face='cinzel-decorative-700-normal')
    carve(body, tx)
    parts.append(body)
    if glow:
        lit = text_mesh(name + '_lit', motto, 0.13, (x, y - 0.555, z + 0.55), extrude=0.004, face='cinzel-decorative-700-normal', mat=glow)
        parts.append(lit)
    for sx in (-1, 1):
        parts.append(hewn(f'{name}_pil{sx}', (0.34, 0.3, 0.76), (x + sx * 1.42, y - 0.58, z + 0.56), mat, seed=int(77 + sx), rough=0.025, cuts=4, facets=0.7))
    parts.insert(1, hewn(name + '_plinth', (3.5, 1.75, 0.2), (x, y, z + 0.1), mat, seed=71, rough=0.05, cuts=8, facets=0.55))
    parts.insert(2, hewn(name + '_top', (3.5, 1.7, 0.2), (x, y, z + 0.18 + 0.74 + 0.1), mat, seed=72, rough=0.04, cuts=8, facets=0.6))
    return parts


def flagstones(name, n, size, z, mat, seam_mat=None, origin=(0, 0), rough=True):
    """A floor of square flagstones, `n` by `n`, each `size` across, a little uneven; returns them by ring (their distance from the
    middle), so a shot can lift them ring by ring."""
    stones = []
    for i in range(n):
        for j in range(n):
            x = origin[0] + (i - (n - 1) / 2) * size
            y = origin[1] + (j - (n - 1) / 2) * size
            h = 0.25 + hash1(i * 13 + j, 9) * 0.06
            if rough:
                # (rough-dressed: each a little out of square and size, its top worn uneven, its edges chipped; wider joints)
                w_ = size - 0.07 - 0.05 * hash1(i * 5 + j, 21)
                d_ = size - 0.07 - 0.05 * hash1(i + j * 5, 22)
                ob = hewn(f'{name}{i}_{j}', (w_, d_, h), (x, y, z - h / 2 + hash1(i + j * 7, 2) * 0.03), mat, seed=i * 31 + j + 900,
                          rough=0.07, cuts=5, facets=0.45, rot=(0.03 * (hash1(i * 7 + j, 24) - 0.5), 0.03 * (hash1(i + j * 7, 25) - 0.5), 0.05 * (hash1(i * 3 + j, 23) - 0.5)))
            else:
                ob = block(f'{name}{i}_{j}', (size - 0.06, size - 0.06, h), (x, y, z - h / 2 + hash1(i + j * 7, 2) * 0.02), mat, bevel=0.04)
            ob['ring'] = math.hypot(x - origin[0], y - origin[1])
            ob['base_z'] = ob.location.z
            stones.append(ob)
    if seam_mat:
        # (the seams between them: a thin plane just under their tops that glows as they part)
        sp = plane(name + '_seams', n * size, n * size, seam_mat)
        sp.rotation_euler = (math.radians(-90), 0, 0)
        sp.location = (origin[0], origin[1], z - 0.12)
        sp.visible_shadow = False
    return stones


def ember_seam_mat(name, colour=(1.0, 0.36, 0.05)):
    """The fire showing between parted stones: an emission that breathes, its strength set by a shot (`seam_glow`)."""
    m = glow_mat(name, colour, 0.0)
    return m


def seam_glow(mat, v):
    mat.node_tree.nodes['Emission'].inputs['Strength'].default_value = v


def carved_text(name, text, size, loc, mat, extrude=0.05, rot=(math.radians(90), 0, 0), face='cinzel-decorative-900-normal'):
    """Letters as solid, extruded stone or bronze (Blender's own text, in the game's display face), to set into or onto a block."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = text
    path = os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{face}.ttf')
    if not os.path.exists(path):
        # (the face is made into TrueType by the shared post.py; make it here too if it has not run yet)
        from fontTools.ttLib import TTFont
        fam, wt, st = face.rsplit('-', 2)
        f = TTFont(os.path.join(ROOT, f'node_modules/@fontsource/{fam}/files/{fam}-latin-{wt}-{st}.woff2'))
        f.flavor = None
        os.makedirs(os.path.dirname(path), exist_ok=True)
        f.save(path)
    cu.font = bpy.data.fonts.load(path, check_existing=True)
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = extrude * 0.25
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    ob = link(bpy.data.objects.new(name, cu))
    ob.location = loc
    ob.rotation_euler = rot
    cu.materials.append(mat)
    return ob


# ---- a painting card that can kindle --------------------------------------------------------------------------------------------------

def molten_card(name, key, emit=0.18, tint=(1, 1, 1), glow_colour=(1.0, 0.45, 0.08), alpha=True):
    """A painting of Gorm as a card, lit by the scene, its molten seams (its `-glow` mask) shining on their own at a strength set by the
    shot (`kindle`): dark stone at first, the cracks catching fire as he wakes."""
    m = new_mat(name, blended=alpha)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(art(key), check_existing=True)
    img.extension = 'CLIP'
    msk = nt.nodes.new('ShaderNodeTexImage')
    msk.image = bpy.data.images.load(art(key + '-glow'), check_existing=True)
    msk.image.colorspace_settings.name = 'Non-Color'
    msk.extension = 'CLIP'
    tn = nt.nodes.new('ShaderNodeMix')
    tn.data_type = 'RGBA'
    tn.blend_type = 'MULTIPLY'
    tn.inputs['Factor'].default_value = 1.0
    tn.inputs['B'].default_value = (*tint, 1)
    nt.links.new(img.outputs['Color'], tn.inputs['A'])
    nt.links.new(tn.outputs['Result'], p.inputs['Base Color'])
    # (emission: the painting a little of its own, plus the seams by `kindle`, in the fire's colour)
    base = nt.nodes.new('ShaderNodeValue')
    base.name = 'base'
    base.outputs[0].default_value = emit
    kin = nt.nodes.new('ShaderNodeValue')
    kin.name = 'kindle'
    kin.outputs[0].default_value = 0.0
    seam = _math(nt, 'MULTIPLY', msk.outputs['Color'], kin.outputs[0])
    hot = nt.nodes.new('ShaderNodeMix')
    hot.data_type = 'RGBA'
    nt.links.new(_math(nt, 'MINIMUM', seam, 1.0), hot.inputs['Factor'])
    nt.links.new(tn.outputs['Result'], hot.inputs['A'])
    hot.inputs['B'].default_value = (*glow_colour, 1)
    nt.links.new(hot.outputs['Result'], p.inputs['Emission Color'])
    nt.links.new(_math(nt, 'ADD', base.outputs[0], _math(nt, 'MULTIPLY', seam, 6.0)), p.inputs['Emission Strength'])
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Specular IOR Level'].default_value = 0.1
    if alpha:
        nt.links.new(img.outputs['Alpha'], p.inputs['Alpha'])
    return m


def kindle(mat, k, base=None):
    nt = mat.node_tree
    nt.nodes['kindle'].outputs[0].default_value = k
    if base is not None:
        nt.nodes['base'].outputs[0].default_value = base


def painted(name, key, h, loc, emit=0.3, tint=(1, 1, 1), alpha=True, face=0.0, rough=0.8):
    """Any other painting as a card standing in the scene, `h` tall, its middle-bottom at `loc` (a figure) or its middle at `loc` when
    `alpha` is off (a backdrop)."""
    from stage import card_mat
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=alpha, tint=tint, rough=rough)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + (h / 2 if alpha else 0))
    ob.rotation_euler = (0, 0, face)
    return ob, m


# ---- grit, dust and torches -----------------------------------------------------------------------------------------------------------

class Grit:
    """Grit and small stones shaken loose: `n` chips falling through a box (`lo` to `hi`) on fixed paths, under gravity, tumbling; lit by
    the scene (dark stone, not glowing). `release(t)` (0 to 1) is how much of it is falling: a quake shakes loose a shower, then it thins."""

    def __init__(self, name, n, lo, hi, size=0.04, mat=None, seed=0, fall=5.0):
        self.lo, self.hi, self.n, self.seed, self.size, self.fall = Vector(lo), Vector(hi), n, seed, size, fall
        mat = mat or rock_mat(name + '_m', (0.22, 0.19, 0.16), scale=8, bump=0.3, lichen=0)
        me = bpy.data.meshes.new(name)
        # (a chip: an uneven tetrahedron-ish lump, cheap and angular)
        me.from_pydata([(1, 0.2, 0), (-0.6, 0.9, 0.1), (-0.5, -0.8, 0.2), (0.1, 0.0, 1.1), (0.0, 0.1, -0.7)], [], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (1, 0, 4), (2, 1, 4), (0, 2, 4)])
        me.materials.append(mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, release=1.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            if h(9) > release:
                ob.scale = (0, 0, 0)
                continue
            # (each chip falls from the top again and again, out of step with the rest; a little drift sideways as it tumbles)
            period = math.sqrt(2 * span.z / self.fall) * (1.0 + 0.6 * h(1))
            life = ((t + h(2) * period) % period) / period
            d = 0.5 * self.fall * (life * period) ** 2
            x = self.lo.x + span.x * h(3) + math.sin(t * 2 + i) * 0.05
            y = self.lo.y + span.y * h(4)
            z = self.hi.z - min(d, span.z)
            ob.location = (x, y, z)
            r = self.size * (0.4 + 1.2 * h(5) ** 2)
            ob.scale = (r, r, r)
            ob.rotation_euler = (t * (3 + 5 * h(6)), t * (2 + 4 * h(7)), h(8) * 6)


class Motes:
    """Dust hanging in the torchlight: `n` faint warm specks drifting slowly in a box, catching the light (a dim glow of their own)."""

    def __init__(self, name, n, lo, hi, size=0.012, colour=(1.0, 0.75, 0.45), strength=2.5, seed=0):
        self.lo, self.hi, self.seed, self.size = Vector(lo), Vector(hi), seed, size
        mat = glow_mat(name + '_m', colour, strength)
        me = bpy.data.meshes.new(name)
        me.from_pydata([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], [], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        me.materials.append(mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, density=1.0, stir=0.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 29 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            sp = 0.04 + 0.08 * h(1) + stir * 0.4
            x = self.lo.x + (span.x * h(2) + math.sin(t * sp * 3 + h(3) * 9) * 0.4) % max(0.01, span.x)
            y = self.lo.y + span.y * h(4)
            z = self.lo.z + (span.z * h(5) + t * sp * (0.6 - h(6))) % max(0.01, span.z)
            ob.location = (x, y, z)
            r = self.size * (0.5 + h(7))
            ob.scale = (r, r, r)


def torch(name, loc, energy=900, scale=1.0, seed=0.0, mat=None):
    """A torch on an iron bracket: a wooden haft, an iron cup and a flame (the shared flame cards), its light warm and flickering."""
    x, y, z = loc
    iron = mat or new_mat(name + '_iron')
    pb = iron.node_tree.nodes.get('Principled BSDF')
    if pb and not mat:
        pb.inputs['Base Color'].default_value = (0.04, 0.035, 0.03, 1)
        pb.inputs['Metallic'].default_value = 1.0
        pb.inputs['Roughness'].default_value = 0.55
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.05 * scale, depth=0.9 * scale, location=(x, y, z - 0.45 * scale))
    haft = bpy.context.object
    haft.name = name + '_haft'
    haft.data.materials.append(iron)
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.07 * scale, radius2=0.16 * scale, depth=0.22 * scale, location=(x, y, z))
    cup = bpy.context.object
    cup.name = name + '_cup'
    cup.data.materials.append(iron)
    return Fire(name + '_fire', (x, y, z + 0.08 * scale), w=0.55 * scale, h=1.1 * scale, cards=2, energy=energy, seed=seed,
                colour=(1.0, 0.55, 0.22), strength=2.2)


def dust_burst_mat(name, colour=(0.32, 0.27, 0.22)):
    """A cloud of rock dust (the shared stage's smoke volume, in the quarry's dun), its thickness set by a shot (`thick`)."""
    from stage import volume_mat
    return volume_mat(name, 'smoke', density=0.8, colour=colour, scale=1.3, rise=0.25)


def set_thick(mat, v):
    mat.node_tree.nodes['thick'].inputs[1].default_value = v
