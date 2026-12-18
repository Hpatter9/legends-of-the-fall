"""INTRO-FILM v2, its third pass (docs/notes/intro-film-v2.md): a raven of feathers. The kit's raven (`tools/eidolon-film/props.py`) has
flat wings cut from one outline each, and close to the lens it read as paper. This one keeps its body and its wingbeat but builds each wing
of feathers: cards with a painted feather on them (drawn here once, its vane, its shaft and its barbs, its edge ragged), cut out by
their alpha so they sort and overlap as solid things.

- on the arm, two rows of coverts over ten secondaries;
- on the hand, coverts over seven primaries fanned like fingers, their tips apart;
- a wedge of ten tail feathers.

Each long feather bends with the beat (the tips pressed up on the downstroke, trailing on the up, the outer ones the most and a little
late), and the primaries spread wider on the upstroke. Their black has a blue-violet sheen in a coat, so a rim light catches the edges.
`FeatherRaven` is placed as the kit's `Raven` is: `place(loc, heading, t, glide, bank, pitch)`.
"""
import math, os
import bpy
import numpy as np
from mathutils import Vector
from PIL import Image
from stage import link, new_mat
from props import _body, raven_mat
from prep import CACHE


def _feather_png():
    """A feather drawn once (out/intro-film/art/feather.png), its base at the bottom and its tip at the top: a narrow outer vane and a
    broader inner one, a pale shaft, barbs running out from it at a slant, a few splits in the vane, a ragged edge. Its grey is the
    feather's shading; the material darkens it to black."""
    p = os.path.join(CACHE, 'feather.png')
    if os.path.exists(p):
        return p
    os.makedirs(CACHE, exist_ok=True)
    W, H = 128, 512
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = 1 - yy / (H - 1)                       # (0 at the base, 1 at the tip)
    u = (xx - W / 2) / (W / 2)                 # (-1 the outer edge, 1 the inner)
    # (the vane's half-width along the feather: a bare quill at the base, full by a fifth, rounded off at the tip)
    full = np.clip((v - 0.06) / 0.16, 0, 1) ** 0.6 * np.clip((1 - v) / 0.22, 0, 1) ** 0.45
    outer, inner = 0.55 * full, 0.95 * full
    rng = np.random.default_rng(7)
    # (the edge ragged: barbs of slightly different lengths, in bunches)
    rag = np.interp(v, np.linspace(0, 1, 90), rng.uniform(0.9, 1.0, 90))
    reach = np.where(u < 0, outer, inner) * rag
    inside = np.abs(u) <= reach
    # (a few splits, where the barbs have parted: thin slanted gaps through the vane)
    slant = v * 6.0 - np.abs(u) * 0.35
    for c in (2.1, 3.3, 4.6):
        inside &= ~((np.abs(slant - c) < 0.035) & (np.abs(u) > 0.15) & (u > 0))
    shaft = (np.abs(u) < 0.045 * (1.2 - v)) & (v < 0.98)
    alpha = (inside | shaft).astype(np.float32)
    # (the barbs: fine stripes slanting from the shaft towards the tip; darker towards the edge; the shaft pale)
    barbs = 0.5 + 0.5 * np.sin((v * 140 - np.abs(u) * 55) * 1.0)
    grey = 0.62 + 0.18 * barbs - 0.22 * np.abs(u) + 0.1 * v
    grey = np.where(shaft, 0.72, grey)
    rgba = np.dstack([grey, grey, grey * 1.04, alpha])
    Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), 'RGBA').save(p)
    return p


def feather_mat(base=(0.03, 0.03, 0.036), sheen=0.8, shade=2.6, tag=''):
    """Black feathers from the drawn feather: its grey darkening a near-black, its alpha cut hard (a feather is there or not, so the cards
    sort as solid things and leave no speckle at a few samples a pixel), a little glossy, a blue-violet sheen in the coat."""
    # (one a shot: looked up by name, as each shot starts from an empty scene)
    name = 'feather-%.3f-%.3f-%.3f-%.2f-%.2f%s' % (*base, sheen, shade, tag)
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(_feather_png(), check_existing=True)
    img.extension = 'CLIP'
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    mul.name = 'shade'
    mul.inputs['B'].default_value = (*[c * shade for c in base], 1)
    m['base'], m['sheen'], m['shade'] = base, sheen, shade
    nt.links.new(img.outputs['Color'], mul.inputs['A'])
    nt.links.new(mul.outputs['Result'], p.inputs['Base Color'])
    cut = nt.nodes.new('ShaderNodeMath')
    cut.operation = 'GREATER_THAN'
    cut.inputs[1].default_value = 0.5
    nt.links.new(img.outputs['Alpha'], cut.inputs[0])
    nt.links.new(cut.outputs[0], p.inputs['Alpha'])
    p.inputs['Roughness'].default_value = 0.3
    p.inputs['Specular IOR Level'].default_value = 0.85
    p.inputs['Coat Weight'].default_value = sheen
    p.inputs['Coat Roughness'].default_value = 0.25
    p.inputs['Coat Tint'].default_value = (0.55, 0.6, 1.0, 1)
    # (the barbs' grain in the light: the drawn grey as a fine bump)
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    nt.links.new(img.outputs['Color'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


class Feather:
    """One feather card under `parent`: rooted at `root` (in the parent's x, y), lying along `angle` (radians from -x, the way the
    feathers trail, towards +y, out along the wing) at height `z`, `length` long and `width` wide. Its rows are bent each frame
    (`bend`, metres at the tip, up positive) and it can be turned further out (`spread`, radians)."""
    ROWS = 5

    def __init__(self, name, parent, mat, root, angle, length, width, z=0.0, side=1):
        me = bpy.data.meshes.new(name)
        verts, faces, uvs = [], [], []
        for r in range(self.ROWS + 1):
            for c in (0, 1):
                verts.append((0, 0, 0))
                uvs.append((c, r / self.ROWS))
        for r in range(self.ROWS):
            a = r * 2
            faces.append((a, a + 1, a + 3, a + 2))
        me.from_pydata(verts, [], faces)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = uvs[me.loops[li].vertex_index]
        me.materials.append(mat)
        self.ob = link(bpy.data.objects.new(name, me))
        self.ob.parent = parent
        self.ob.visible_shadow = True
        self.root, self.angle, self.length, self.width, self.z, self.side = Vector((*root, 0)), angle, length, width, z, side
        self.shape(0.0, 0.0)

    def shape(self, bend, spread, widen=1.0):
        a = self.angle + spread
        # (along: trailing back (-x) at angle 0, out along the wing (+y on the right, -y on the left) at a quarter turn)
        d = Vector((-math.cos(a), math.sin(a) * self.side, 0.0))
        n = Vector((d.y, -d.x, 0.0)) * self.side       # (across the feather, its outer side forward)
        co = []
        for r in range(self.ROWS + 1):
            s = r / self.ROWS
            w = self.width * 0.5 * widen
            lift = bend * s * s
            for c in (-1, 1):
                p = self.root + d * (self.length * s) + n * (w * c)
                co.extend((p.x, p.y, self.z + lift + 0.004 * c))
        me = self.ob.data
        me.vertices.foreach_set('co', co)
        me.update()


# (the body's sections, beak to tail, as the kit's `_body` lofts them: (x, half-width, half-height, lift))
_SECS = [(0.36, 0.002, 0.002, 0.045), (0.30, 0.012, 0.014, 0.05), (0.25, 0.024, 0.03, 0.058), (0.21, 0.048, 0.052, 0.062),
         (0.16, 0.055, 0.058, 0.058), (0.11, 0.05, 0.055, 0.04), (0.05, 0.072, 0.075, 0.02), (-0.03, 0.078, 0.078, 0.0),
         (-0.11, 0.066, 0.064, -0.005), (-0.18, 0.045, 0.04, 0.0), (-0.23, 0.028, 0.018, 0.008)]


def _section(x):
    for (x0, w0, h0, l0), (x1, w1, h1, l1) in zip(_SECS, _SECS[1:]):
        if x1 <= x <= x0:
            k = (x0 - x) / (x0 - x1)
            return w0 + (w1 - w0) * k, h0 + (h1 - h0) * k, l0 + (l1 - l0) * k
    return _SECS[-1][1:]


def contour(name, parent, mat):
    """The body's own feathers: small cards laid over it like scales from the head back, each lying on the skin and pointing back, its
    tip lifted a little off it, the rows out of step, so the smooth body under them reads as feathered. One mesh."""
    verts, faces, uvs = [], [], []
    rows = 13
    for r in range(rows):
        x = 0.235 - r * (0.42 / rows)
        hw, hh, lift = _section(x)
        n_around = 14
        size = 0.035 + 0.05 * min(hw, 0.078) / 0.078
        for j in range(n_around):
            a = (j + 0.5 * (r % 2)) / n_around * math.tau
            nrm = Vector((0.0, math.cos(a), math.sin(a)))
            base = Vector((x, math.cos(a) * hw * 1.03, lift + math.sin(a) * hh * (0.85 if math.sin(a) > 0 else 1.0) * 1.03))
            along = (Vector((-1.0, 0, 0)) + nrm * 0.12).normalized()
            across = nrm.cross(along).normalized()
            ln, wd = size * 1.7, size * 1.0
            k = len(verts)
            for (c, sv) in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
                pnt = base + along * (ln * sv) + across * (wd * 0.5 * c) + nrm * (0.0025 * sv)
                verts.append(tuple(pnt))
                uvs.append(((c + 1) / 2, sv * 0.85 + 0.1))
            faces.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    ob.parent = parent
    ob.visible_shadow = True
    return ob


class FeatherRaven:
    """A raven of feathers, `size` times its own, placed and beating as the kit's `Raven`."""

    def __init__(self, name, size=1.0, mat=None, rate=2.6, phase=0.0, own=False):
        mat = mat or raven_mat(name + '_m')
        # (`own`: materials of its own, so `far` can turn this raven matte black as it flies off without touching the others)
        tag = '-' + name if own else ''
        if own:
            mat = mat.copy()
            mat.name = name + '_body_m'
        fm = feather_mat(tag=tag)
        self.mats = [mat]
        self.widen = 1.0
        self.root = link(bpy.data.objects.new(name, None))
        self.root.scale = (size, size, size)
        body = _body(name + '_body', mat)
        body.parent = self.root
        body.visible_shadow = True
        # (the body's feathers darker and less glossy than the wings', or the rows of them read as stripes)
        cm = feather_mat(sheen=0.3, shade=1.3, tag=tag)
        coat = contour(name + '_coat', self.root, cm)
        self.mats += [fm, cm]
        self.parts = [body, coat]
        self.wings, self.long, self.primaries = [], [], []
        for side in (1, -1):
            arm = link(bpy.data.objects.new(f'{name}_arm{side}', None))
            arm.parent = self.root
            arm.location = (0.04, 0.05 * side, 0.03)
            hand = link(bpy.data.objects.new(f'{name}_hand{side}', None))
            hand.parent = arm
            hand.location = (0.0, 0.265 * side, 0.0)
            self.wings.append((side, arm, hand))
            # (the arm: ten secondaries trailing back from its edge, two rows of coverts laid over their roots)
            for i in range(10):
                y = 0.02 + 0.25 * i / 9
                f = Feather(f'{name}_s{side}_{i}', arm, fm, (-0.01, y), math.radians(4 + 10 * i / 9), 0.175 - 0.01 * (i < 2), 0.052,
                            z=-0.002 - 0.0006 * i, side=side)
                self.long.append((f, 0.35 + 0.25 * i / 9, 0.1 + 0.08 * i / 9, 0.0))
            for row, (x, ln, wd, n) in enumerate(((0.02, 0.1, 0.05, 9), (0.055, 0.065, 0.045, 8))):
                for i in range(n):
                    y = 0.01 + 0.255 * i / (n - 1)
                    Feather(f'{name}_c{side}_{row}_{i}', arm, fm, (x, y), math.radians(6 + 8 * i / n), ln, wd, z=0.004 + 0.003 * row, side=side)
            # (the hand: seven primaries fanned from straight back to almost straight out, the outer ones longest but the very
            # outermost short, as a raven's are; coverts over their roots)
            lengths = (0.2, 0.235, 0.26, 0.285, 0.3, 0.29, 0.25)
            for i in range(7):
                y = 0.012 * i + 0.01
                f = Feather(f'{name}_p{side}_{i}', hand, fm, (0.02 - 0.008 * i, y), math.radians(22 + 11.5 * i), lengths[i], 0.044,
                            z=-0.002 - 0.0008 * i, side=side)
                self.long.append((f, 0.8 + 0.45 * i / 6, 0.25 + 0.12 * i / 6, math.radians(3 + 2.2 * i)))
                self.primaries.append(f)
            for i in range(6):
                Feather(f'{name}_hc{side}_{i}', hand, fm, (0.03 - 0.006 * i, 0.012 * i), math.radians(28 + 11 * i), 0.1, 0.05,
                        z=0.004, side=side)
        # (the tail: a wedge of ten, the middle ones longest)
        self.tail = []
        for i in range(10):
            k = (i - 4.5) / 4.5
            f = Feather(f'{name}_t{i}', self.root, fm, (-0.19, 0.008 * k), math.radians(-17 * k) * 1.0, 0.24 - 0.045 * abs(k), 0.05,
                        z=0.004 - 0.0015 * abs(k), side=1)
            self.tail.append((f, k))
        self.rate, self.phase = rate, phase
        self.parts += [o for o in bpy.data.objects if o.name.startswith(name + '_') and o.type == 'MESH']

    def lit_by(self, lamp):
        """Let `lamp` light this raven and nothing else (a key of its own, so the sheen on its feathers shows without washing the
        set round it). Several ravens may share one lamp."""
        # (several ravens may share one lamp: each joins the lamp's collection)
        coll = lamp.light_linking.receiver_collection or bpy.data.collections.new(lamp.name + '_lit')
        for ob in set(self.parts):
            coll.objects.link(ob)
        lamp.light_linking.receiver_collection = coll

    def far(self, k):
        """How far off this raven is, 0 near to 1 far (a raven made with `own`): far off, a raven is a black silhouette, so its sheen,
        its shine and the feathers' grey all fade out, and its feathers widen so a wing reads as one dark shape and not as a skeleton of
        cards with the sky between them."""
        k = max(0.0, min(1.0, k))
        for m in self.mats:
            p = m.node_tree.nodes['Principled BSDF']
            if 'sheen' in m:
                p.inputs['Coat Weight'].default_value = m['sheen'] * (1 - k)
                m.node_tree.nodes['shade'].inputs['B'].default_value = (*[c * m['shade'] * (1 - 0.75 * k) for c in m['base']], 1)
            else:
                p.inputs['Coat Weight'].default_value = 0.6 * (1 - k)
            p.inputs['Specular IOR Level'].default_value = 0.85 * (1 - k)
            p.inputs['Roughness'].default_value = 0.3 + 0.7 * k
        self.widen = 1.0 + 0.7 * k

    def place(self, loc, heading, t, glide=0.0, bank=0.0, pitch=0.0):
        """At `loc`, flying along `heading` (a direction), its wings and feathers at time `t`."""
        d = Vector(heading).normalized()
        self.root.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
        self.root.rotation_euler.rotate_axis('X', bank)
        self.root.rotation_euler.rotate_axis('Y', -pitch)
        ph = t * self.rate * math.tau + self.phase
        beat = 1 - glide
        # (as the kit's raven: the downstroke quicker than the up, the hand lagging the arm)
        s = math.sin(ph + 0.35 * math.sin(ph))
        arm_a = math.radians(8 + 42 * s * beat)
        hand_a = math.radians(4 + 30 * math.sin(ph - 0.7) * beat)
        self.root.location = (loc[0], loc[1], loc[2] - 0.02 * s * beat * self.root.scale[0])
        for side, arm, hand in self.wings:
            arm.rotation_euler = (arm_a * side, 0, 0)
            hand.rotation_euler = (hand_a * side, 0, math.radians(-6) * side * (0.5 + 0.5 * s * beat))
        # (the feathers in the air: the wing coming down (s falling) presses their tips up, going up lets them trail down; each a little
        # later than the one before it out along the wing; the fingers spread on the upstroke and close on the down)
        for f, lag, flex, spread in self.long:
            down = -math.cos(ph - lag)
            f.shape(flex * f.length * down * beat - 0.012 * glide, spread * (0.5 + 0.5 * s) * beat + spread * 0.6 * glide, self.widen)
        for f, k in self.tail:
            f.shape(0.02 * math.sin(ph * 0.5 + k) * beat, math.radians(4) * k * (0.6 + glide), self.widen)
