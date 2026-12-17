"""INTRO-FILM (docs/notes/intro-film.md): what the intro models in Blender where the game has no painting: the raven (a body lofted
from its sections, wings with fingered primaries that beat at the shoulder and the wrist, a wedge of a tail), broken columns, rough
ground, falling ash and a material for the war table's map that the dark spreads over. Each is built at the origin in metres and placed
by the shot; like the stage, it moves only by functions of the shot's time."""
import math
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from stage import glow_mat, hash1, link, new_mat, wobble


# ---- the raven ------------------------------------------------------------------------------------------------------------------------

def raven_mat(name='raven'):
    """Black feathers: nearly black, a little glossy, a blue-violet sheen at a glancing angle (a layer weighted by the facing)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.012, 0.012, 0.016, 1)
    p.inputs['Roughness'].default_value = 0.42
    p.inputs['Specular IOR Level'].default_value = 0.6
    p.inputs['Coat Weight'].default_value = 0.35
    p.inputs['Coat Roughness'].default_value = 0.3
    p.inputs['Coat Tint'].default_value = (0.55, 0.6, 1.0, 1)
    # (the feathers' grain: a fine stretched noise in the bump)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 90.0
    n.inputs['Detail'].default_value = 3.0
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 6.0, 1.0)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.25
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def _mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    if smooth:
        for pg in me.polygons:
            pg.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    return link(ob)


def _body(name, mat):
    """The body lofted through its sections, beak to tail (x forward, z up): (x, half-width, half-height, lift)."""
    secs = [(0.36, 0.002, 0.002, 0.045), (0.30, 0.012, 0.014, 0.05), (0.25, 0.024, 0.03, 0.058), (0.21, 0.048, 0.052, 0.062),
            (0.16, 0.055, 0.058, 0.058), (0.11, 0.05, 0.055, 0.04), (0.05, 0.072, 0.075, 0.02), (-0.03, 0.078, 0.078, 0.0),
            (-0.11, 0.066, 0.064, -0.005), (-0.18, 0.045, 0.04, 0.0), (-0.23, 0.028, 0.018, 0.008)]
    ring = 12
    verts, faces = [], []
    for x, hw, hh, lift in secs:
        for j in range(ring):
            a = j / ring * math.tau
            # (the beak flatter and its ridge sharper; the back a little flatter than the breast)
            verts.append((x, math.cos(a) * hw, lift + math.sin(a) * hh * (0.85 if math.sin(a) > 0 else 1.0)))
    for i in range(len(secs) - 1):
        for j in range(ring):
            a, b = i * ring + j, i * ring + (j + 1) % ring
            faces.append((a, b, b + ring, a + ring))
    tip = len(verts)
    verts.append((0.385, 0, 0.04))
    faces += [(tip, (j + 1) % ring, j) for j in range(ring)]
    end = len(verts)
    verts.append((-0.245, 0, 0.008))
    last = (len(secs) - 1) * ring
    faces += [(end, last + j, last + (j + 1) % ring) for j in range(ring)]
    return _mesh(name, verts, faces, mat)


def _flat(name, outline, mat, camber=0.0, thick=0.004):
    """A feathered shape from its outline (x, y), cambered (its middle lifted a little), given a thickness so it shows from both sides."""
    top = [(x, y, camber * math.sin(min(1.0, abs(y) / 0.3) * math.pi) + thick / 2) for x, y in outline]
    bot = [(x, y, z - thick) for x, y, z in top]
    n = len(outline)
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return _mesh(name, top + bot, faces, mat, smooth=False)


def _arm(side):
    """The inner wing, the shoulder at its origin, reaching out along y (`side` 1 the right, -1 the left)."""
    pts = [(0.06, 0.0), (0.07, 0.10), (0.06, 0.2), (0.045, 0.27), (-0.05, 0.27), (-0.12, 0.2), (-0.15, 0.1), (-0.13, 0.0)]
    return [(x, y * side) for x, y in (pts if side > 0 else pts[::-1])]


def _hand(side):
    """The outer wing from the wrist, its five primaries spread like fingers at the tip, the notches between them cut deep."""
    pts = [(0.045, 0.0), (0.04, 0.09), (0.025, 0.17)]
    for i in range(5):
        # (each primary a lobe: out to its rounded tip, back into the notch before the next)
        a = math.radians(8 - i * 13)
        base = Vector((0.015 - i * 0.03, 0.19 - i * 0.012))
        tip = base + Vector((math.sin(a) * 0.17, math.cos(a) * 0.17))
        pts += [(base.x + 0.012, base.y + 0.03), (tip.x + 0.01, tip.y - 0.01), (tip.x, tip.y), (tip.x - 0.016, tip.y - 0.016),
                (base.x - 0.012, base.y + 0.025)]
    pts += [(-0.14, 0.12), (-0.15, 0.05), (-0.13, 0.0)]
    return [(x, y * side) for x, y in (pts if side > 0 else pts[::-1])]


def _tail(mat):
    pts = [(-0.2, 0.025), (-0.42, 0.085), (-0.45, 0.04), (-0.46, 0.0), (-0.45, -0.04), (-0.42, -0.085), (-0.2, -0.025)]
    return _flat('tail', pts, mat, thick=0.006)


class Raven:
    """A raven in flight, `size` times its own (a raven is some 0.65 m from beak to tail, its span 1.2 m). `place(loc, heading, t)` sets
    where it is and which way it flies; its wings beat by `t` (`rate` beats a second, out of step by `phase`); `glide` (0 to 1) holds them
    out and still."""

    def __init__(self, name, size=1.0, mat=None, rate=2.6, phase=0.0):
        mat = mat or raven_mat(name + '_m')
        self.root = link(bpy.data.objects.new(name, None))
        self.root.scale = (size, size, size)
        parts = [_body(name + '_body', mat), _tail(mat)]
        parts[1].name = name + '_tail'
        for ob in parts:
            ob.parent = self.root
        self.wings = []
        for side in (1, -1):
            arm = _flat(f'{name}_arm{side}', _arm(side), mat, camber=0.01)
            arm.parent = self.root
            arm.location = (0.04, 0.05 * side, 0.03)
            hand = _flat(f'{name}_hand{side}', _hand(side), mat, camber=0.008)
            hand.parent = arm
            hand.location = (0.0, 0.265 * side, 0.0)
            self.wings.append((side, arm, hand))
        self.rate, self.phase = rate, phase
        for ob in [*parts, *[w[1] for w in self.wings], *[w[2] for w in self.wings]]:
            ob.visible_shadow = True

    def place(self, loc, heading, t, glide=0.0, bank=0.0, pitch=0.0):
        """At `loc`, flying along `heading` (a direction), its wings at time `t`."""
        d = Vector(heading).normalized()
        q = d.to_track_quat('X', 'Z')
        e = q.to_euler()
        self.root.rotation_euler = e
        self.root.rotation_euler.rotate_axis('X', bank)
        self.root.rotation_euler.rotate_axis('Y', -pitch)
        ph = t * self.rate * math.tau + self.phase
        beat = (1 - glide)
        # (the downstroke quicker than the up: the sine skewed; the hand lagging the arm)
        s = math.sin(ph + 0.35 * math.sin(ph))
        arm_a = math.radians(8 + 42 * s * beat)
        hand_a = math.radians(4 + 30 * math.sin(ph - 0.7) * beat)
        bob = -0.02 * s * beat
        self.root.location = (loc[0], loc[1], loc[2] + bob * self.root.scale[0])
        for side, arm, hand in self.wings:
            arm.rotation_euler = (arm_a * side, 0, 0)
            hand.rotation_euler = (hand_a * side, 0, math.radians(-6) * side * (0.5 + 0.5 * s * beat))


# ---- set dressing ---------------------------------------------------------------------------------------------------------------------

def broken_column(name, mat, r=0.6, h=4.0, flutes=20, seed=0):
    """A fluted column snapped off: its top ring broken jagged (each vertex dropped by its own amount), lying or standing as placed."""
    seg = flutes * 2
    rings = 10
    verts, faces = [], []
    for k in range(rings + 1):
        z = h * k / rings
        for j in range(seg):
            a = j / seg * math.tau
            rr = r * (0.86 if j % 2 else 1.0) * (1.0 - 0.06 * k / rings)
            zz = z
            if k == rings:
                zz = h * (0.62 + 0.38 * hash1(j, seed))
            elif k == rings - 1:
                zz = min(z, h * (0.55 + 0.3 * hash1(j, seed + 3)))
            verts.append((math.cos(a) * rr, math.sin(a) * rr, zz))
    for k in range(rings):
        for j in range(seg):
            a, b = k * seg + j, k * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    top = len(verts)
    verts.append((0, 0, h * 0.55))
    faces += [(top, rings * seg + j, rings * seg + (j + 1) % seg) for j in range(seg)]
    faces.append(tuple(range(seg - 1, -1, -1)))
    ob = _mesh(name, verts, faces, mat, smooth=True)
    return ob


def rough_ground(name, mat, w=30, d=30, res=60, amp=0.6, seed=0, loc=(0, 0, 0)):
    """A ground of rocks and hollows: a grid lifted by a few sines out of step (fixed, no randomness), its far edge rising a little."""
    verts, faces = [], []
    for i in range(res + 1):
        for j in range(res + 1):
            x = (i / res - 0.5) * w
            y = (j / res - 0.5) * d
            z = amp * (0.5 * math.sin(x * 0.9 + seed) * math.cos(y * 0.7 + seed * 1.3) + 0.3 * math.sin(x * 2.3 + y * 1.7 + seed * 2)
                       + 0.2 * math.sin(x * 5.1 - y * 4.3 + seed * 3))
            verts.append((x, y, z))
    for i in range(res):
        for j in range(res):
            a = i * (res + 1) + j
            faces.append((a, a + res + 1, a + res + 2, a + 1))
    ob = _mesh(name, verts, faces, mat)
    ob.location = loc
    return ob


class Ash:
    """Ash falling: `n` small grey flakes drifting down through a box (`lo` to `hi`), tumbling, each on its own fixed path, wrapping round
    to the top; a few of them still glowing at their edges (`hot`)."""

    def __init__(self, name, n, lo, hi, size=0.03, hot=0.25, seed=0):
        self.lo, self.hi, self.size, self.seed = Vector(lo), Vector(hi), size, seed
        grey = new_mat(name + '_grey')
        p = grey.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (0.25, 0.23, 0.22, 1)
        p.inputs['Roughness'].default_value = 0.9
        p.inputs['Emission Color'].default_value = (0.5, 0.45, 0.42, 1)
        p.inputs['Emission Strength'].default_value = 0.15
        glow = glow_mat(name + '_hot', (1.0, 0.35, 0.06), 18.0)
        me_g = bpy.data.meshes.new(name + 'g')
        me_g.from_pydata([(-1, 0, -0.6), (1, 0, -0.8), (0.7, 0, 0.9), (-0.8, 0, 0.7)], [], [(0, 1, 2, 3)])
        me_g.materials.append(grey)
        me_h = me_g.copy()
        me_h.materials[0] = glow
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me_h if hash1(i, seed + 5) < hot else me_g))
            ob.visible_shadow = False
            self.obs.append(ob)

    def update(self, t, wind=(0.3, 0.0), fall=0.5):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            sp = fall * (0.5 + h(1))
            life = (h(2) + t * sp / max(0.01, span.z)) % 1.0
            x = self.lo.x + span.x * h(3) + math.sin(t * (0.6 + h(4)) + h(5) * 6) * 0.25 + wind[0] * life * span.z * 0.3
            y = self.lo.y + span.y * h(6) + wind[1] * life * span.z * 0.3
            z = self.hi.z - span.z * life
            ob.location = (x, y, z)
            ob.rotation_euler = (t * (1 + 2 * h(7)) + h(8) * 6, t * (0.5 + h(9)) , h(10) * 6)
            r = self.size * (0.5 + h(11)) * min(1.0, life * 8, (1 - life) * 8)
            ob.scale = (r, r, r)


def dark_map_mat(name, path, aspect, emit=0.5, ember=(0.9, 0.18, 0.02)):
    """The war table's map with the dark spreading over it from its edges towards the keep at its heart (`tick_dark`, `reach` from 1, the
    edges, down to the middle): the land under the dark burnt nearly black, a ragged rim of embers where it meets the parchment."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path, check_existing=True)
    img.extension = 'CLIP'
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 5.0
    noise.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['UV'], noise.inputs['Vector'])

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

    dx = math_('MULTIPLY', math_('SUBTRACT', sep.outputs['X'], 0.5), aspect)
    dy = math_('SUBTRACT', sep.outputs['Y'], 0.5)
    d = math_('SQRT', math_('ADD', math_('MULTIPLY', dx, dx), math_('MULTIPLY', dy, dy)))
    d = math_('ADD', d, math_('MULTIPLY', math_('SUBTRACT', noise.outputs['Fac'], 0.5), 0.22))
    reach = nt.nodes.new('ShaderNodeValue')
    reach.name = 'reach'
    reach.outputs[0].default_value = 1.0
    # (0 on the parchment, 1 under the dark; the rim a band either side of the reach)
    dark = math_('DIVIDE', math_('SUBTRACT', d, reach.outputs[0]), 0.035, True)
    rim = math_('POWER', math_('SUBTRACT', 1.0, math_('ABSOLUTE', math_('DIVIDE', math_('SUBTRACT', d, reach.outputs[0]), 0.03)), True), 2.0)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(dark, mix.inputs['Factor'])
    nt.links.new(img.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (0.012, 0.009, 0.008, 1)
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.8
    # (the parchment glowing a little of its own, as the cards do; the rim glowing hot)
    em = nt.nodes.new('ShaderNodeMix')
    em.data_type = 'RGBA'
    nt.links.new(rim, em.inputs['Factor'])
    nt.links.new(mix.outputs['Result'], em.inputs['A'])
    em.inputs['B'].default_value = (*ember, 1)
    nt.links.new(em.outputs['Result'], p.inputs['Emission Color'])
    strength = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', 1.0, dark), emit), math_('MULTIPLY', rim, 1.6))
    nt.links.new(strength, p.inputs['Emission Strength'])
    return m


def tick_dark(mat, reach):
    mat.node_tree.nodes['reach'].outputs[0].default_value = reach
