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


def flagstones(name, n, size, z, mat, seam_mat=None, origin=(0, 0)):
    """A floor of square flagstones, `n` by `n`, each `size` across, a little uneven; returns them by ring (their distance from the
    middle), so a shot can lift them ring by ring."""
    stones = []
    for i in range(n):
        for j in range(n):
            x = origin[0] + (i - (n - 1) / 2) * size
            y = origin[1] + (j - (n - 1) / 2) * size
            h = 0.25 + hash1(i * 13 + j, 9) * 0.06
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
