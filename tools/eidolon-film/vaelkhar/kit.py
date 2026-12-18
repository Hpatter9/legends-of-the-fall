"""EIDOLON-FILM-Vaelkhar (docs/notes/eidolon-film-vaelkhar.md): the pieces of Vaelkhar's set, built on the shared kit (`../stage.py`,
`../props.py`, `../prep.py`) without changing it: his paintings added to the kit's sources, violet fire, stone arches (the Pact Gallery's
alcoves, the windows' tracery), lancet windows whose panes go dark one at a time, a wall that cracks open on violet light, the guest
wing's doors, and his five pieces modelled (the Black Scale, the Unanswered Letter, the Crown-Tine, the Violet Seal, the Open Ledger)."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import bmesh
import bpy
from PIL import Image
import prep
from prep import ROOT, _trim, art, size
from stage import (Fire, box, card_mat, flame_mat, glow_mat, light, link, new_mat, plane, stone_mat, tick_flame, flicker)
from props import lathe, parent_all, wood_mat, worn_metal

# ---- the paintings ------------------------------------------------------------------------------------------------------------------

def _fig(path):
    return lambda: _trim(Image.open(os.path.join(ROOT, path)).convert('RGBA'))


prep.SOURCES.update({
    'vaelkhar': _fig('src/art/eidolons/vaelkhar-figure.webp'),
    'vaelkhar-head': lambda: Image.open(os.path.join(ROOT, 'src/art/eidolons/vaelkhar-card.webp')).convert('RGB'),
    'nivra': _fig('src/art/eidolons/nivra-figure.webp'),
    'aurelan': _fig('src/art/eidolons/aurelan-figure.webp'),
    'voltara': _fig('src/art/eidolons/voltara-figure.webp'),
    'gorm': _fig('src/art/eidolons/gorm-figure.webp'),
    # (the Chamberlain of the Guest Wing is the Lich King's painting, as the battle casts him: `chainBattleData.ts`, `guestWing`)
    'chamberlain': _fig('src/art/cine/foe-lichKing.webp'),
})

# Where his eyes are in his figure (as shares of the trimmed painting's width and height from its top left), for the glow laid on them.
VAEL_EYES = ((0.513, 0.202), (0.563, 0.214))

VIOLET = (0.55, 0.18, 1.0)
VOID = (0.006, 0.002, 0.012)


def stone(name, colour=(0.05, 0.045, 0.045), rough=0.75, bump=0.4, scale=1.6):
    """The kit's dark stone with its grain made larger (the kit's grain, nine to a metre, shimmers into a mesh on a wall or floor many
    metres across): blotches and weathering at `scale` a metre, the bump halved."""
    m = stone_mat(name, colour, rough=rough, bump=bump * 0.5)
    for n in m.node_tree.nodes:
        if n.type == 'TEX_NOISE':
            n.inputs['Scale'].default_value = scale
            n.inputs['Detail'].default_value = 5.0
    return m


def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0, tint=(1, 1, 1)):
    """A cut-out painting standing in the scene, `h` tall, its feet at `loc` (as the kit's `figure`, with a tint)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7, tint=tint)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def floor(name, mat, w=40, d=60, z=0.0, y=18, x=0.0):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (x, y, z)
    return ob


def tint_mat(mat, rgb):
    """Change a card's tint (the multiply on its painting) after it is made: to darken it or wash it in a light."""
    for n in mat.node_tree.nodes:
        if n.type == 'MIX' and n.data_type == 'RGBA':
            n.inputs['B'].default_value = (*rgb, 1)


def eyes(name, fig, key, strength=0.0, colour=(1.0, 0.72, 0.15), r=0.035):
    """Two glowing points laid on a figure's eyes (a little in front of its card), to open in the dark."""
    iw, ih = size(key)
    h = fig.dimensions.z
    w = h * iw / ih
    m = glow_mat(name, colour, strength)
    obs = []
    for i, (u, v) in enumerate(VAEL_EYES):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r * h, location=(0, 0, 0))
        ob = bpy.context.object
        ob.name = f'{name}{i}'
        ob.data.materials.append(m)
        ob.scale = (1.6, 0.4, 0.8)
        ob.parent = fig
        ob.location = ((u - 0.5) * w, -0.05, (0.5 - v) * h)
        ob.visible_shadow = False
        obs.append(ob)
    return m, obs


def set_glow(mat, v):
    for n in mat.node_tree.nodes:
        if n.type == 'EMISSION':
            n.inputs['Strength'].default_value = v


# ---- violet fire ----------------------------------------------------------------------------------------------------------------------

VIOLET_FIRE = dict(hot=(0.78, 0.45, 1.0), mid=(0.42, 0.05, 0.95), cool=(0.08, 0.0, 0.22))


def violet_flame(name, seed=0.0, strength=2.4):
    m = flame_mat(name, seed=seed, strength=strength, **VIOLET_FIRE)
    for n in m.node_tree.nodes:
        if n.type == 'VALTORGB':
            n.color_ramp.elements[-1].color = (0.96, 0.9, 1.0, 1)
    return m


class VFire(Fire):
    """The kit's fire, burning violet: the same crossed flame cards, coloured from a cold heart of white-lilac to a near-black purple at
    its tips, and its light violet."""

    def __init__(self, name, loc, w=1.0, h=1.8, cards=3, energy=800, colour=(0.6, 0.25, 1.0), seed=0.0, light_up=0.5, strength=2.4, face=0.0):
        super().__init__(name, loc, w=w, h=h, cards=cards, energy=energy, colour=colour, seed=seed, light_up=light_up, strength=strength, face=face)
        for i, ob in enumerate(self.obs):
            m = violet_flame(f'{name}v{i}', seed=seed + i * 7.3, strength=strength)
            ob.data.materials.clear()
            ob.data.materials.append(m)
            self.mats[i] = m


# ---- arches ---------------------------------------------------------------------------------------------------------------------------

def arch_points(w, hj, n=14, peak=0.82):
    """A pointed (gothic) arch's outline, `w` wide, its jambs `hj` tall: from the foot of its left jamb up, over the point and down the
    right jamb (x, z). `peak` is the arcs' radius as a share of the width (higher, the sharper)."""
    r = w * peak
    cx = -w / 2 + r
    a0 = math.acos(max(-1.0, min(1.0, -cx / r)))
    left = [(-w / 2, 0.0)] + [(cx + r * math.cos(math.pi - (math.pi - a0) * k / n), hj + r * math.sin(math.pi - (math.pi - a0) * k / n)) for k in range(n + 1)]
    right = [(-x, z) for x, z in reversed(left[:-1])]
    return left + right


def arch_top(w, hj, peak=0.82):
    r = w * peak
    cx = -w / 2 + r
    return hj + math.sqrt(max(0.0, r * r - cx * cx))


def in_arch(x, z, w, hj, peak=0.82):
    if abs(x) > w / 2 or z < 0:
        return False
    if z <= hj:
        return True
    r = w * peak
    cx = -w / 2 + r
    # (inside both arcs: the left arc centred right of the middle, the right one left of it)
    return (abs(x) + cx) ** 2 + (z - hj) ** 2 <= r * r


def arch_frame(name, w, hj, thick, depth, mat, loc=(0, 0, 0), peak=0.82):
    """A stone arch (a niche's surround, a window's frame): the band between a pointed arch `w` wide and one `thick` wider all round,
    `depth` deep, standing on `loc` (its inner opening's foot), facing -y."""
    inner = arch_points(w, hj, peak=peak)
    outer = arch_points(w + 2 * thick, hj, peak=peak)
    bm = bmesh.new()
    n = len(inner)
    vf_i = [bm.verts.new((x, 0, z)) for x, z in inner]
    vf_o = [bm.verts.new((x, 0, z + 0.0)) for x, z in outer]
    vb_i = [bm.verts.new((x, depth, z)) for x, z in inner]
    vb_o = [bm.verts.new((x, depth, z)) for x, z in outer]
    for k in range(n - 1):
        bm.faces.new((vf_i[k], vf_o[k], vf_o[k + 1], vf_i[k + 1]))
        bm.faces.new((vb_i[k + 1], vb_o[k + 1], vb_o[k], vb_i[k]))
        bm.faces.new((vf_i[k + 1], vb_i[k + 1], vb_i[k], vf_i[k]))
        bm.faces.new((vf_o[k], vb_o[k], vb_o[k + 1], vf_o[k + 1]))
    bm.faces.new((vf_i[0], vb_i[0], vb_o[0], vf_o[0]))
    bm.faces.new((vf_o[-1], vb_o[-1], vb_i[-1], vf_i[-1]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    m = ob.modifiers.new('bevel', 'BEVEL')
    m.width = min(0.04, thick * 0.2)
    m.segments = 2
    return ob


def niche(name, x, w=2.6, hj=3.2, thick=0.38, depth=0.7, smat=None, z=0.0, y=0.0):
    """An alcove of the Pact Gallery: a pointed stone surround standing out of the wall, a ledge at its foot."""
    smat = smat or stone(name + '_s', (0.045, 0.04, 0.045), rough=0.7, bump=0.5)
    arch_frame(name, w, hj, thick, depth, smat, loc=(x, y - depth, z))
    box(name + '_ledge', (w + 2 * thick + 0.2, depth + 0.3, 0.25), (x, y - depth / 2 - 0.1, z - 0.12), smat)
    return smat


# ---- the crack ------------------------------------------------------------------------------------------------------------------------

def crack_wall_mat(name, colour=(0.04, 0.035, 0.045), glow=(0.42, 0.08, 1.0), jag=0.045, scale=7.0, see_through=True):
    """Stone with a crack down its middle (from its foot to its top, in its UVs) that opens on violet light (`tick_crack`, `open` 0 to 1):
    the crack's edges glowing violet a little way into the stone, and, where it is open, nothing (see-through), so what is behind shows."""
    m = new_mat(name, blended=see_through)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    # (the stone's grain)
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 14.0
    grain.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], grain.inputs['Vector'])
    grain.inputs['Scale'].default_value = 2.5
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.5 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*(c * 1.6 for c in colour), 1)
    nt.links.new(grain.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.5
    nt.links.new(grain.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.75

    def op(o, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = o
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    # (the crack's line: the middle, pushed about by a noise down its length, jagged at two scales)
    jn = nt.nodes.new('ShaderNodeTexNoise')
    jn.noise_dimensions = '1D'
    jn.inputs['Scale'].default_value = scale
    jn.inputs['Detail'].default_value = 4.0
    jn.inputs['Roughness'].default_value = 0.6
    nt.links.new(sep.outputs['Y'], jn.inputs['W'])
    x = op('ADD', sep.outputs['X'], op('MULTIPLY', op('SUBTRACT', jn.outputs['Fac'], 0.5), jag * 2))
    d = op('ABSOLUTE', op('SUBTRACT', x, 0.5))
    # (how open: a value set each frame; the crack opens from the middle of its length outwards, so a hairline first runs up and down)
    ov = nt.nodes.new('ShaderNodeValue')
    ov.name = 'open'
    ov.outputs[0].default_value = 0.0
    run = nt.nodes.new('ShaderNodeValue')
    run.name = 'run'
    run.outputs[0].default_value = 0.0
    along = op('SUBTRACT', 1.0, op('DIVIDE', op('ABSOLUTE', op('SUBTRACT', sep.outputs['Y'], 0.5)), op('MAXIMUM', run.outputs[0], 0.001)), True)
    width = op('MULTIPLY', ov.outputs[0], op('POWER', along, 0.5))
    hole = op('SUBTRACT', 1.0, op('DIVIDE', d, op('MAXIMUM', width, 0.0001)), True)
    # (the glow: full at the crack's lips, fading `margin` (in the UVs' width) into the stone)
    mg = nt.nodes.new('ShaderNodeValue')
    mg.name = 'margin'
    mg.outputs[0].default_value = 0.012
    lip = op('SUBTRACT', 1.0, op('DIVIDE', op('SUBTRACT', d, width), mg.outputs[0]), True)
    edge = op('MULTIPLY', op('POWER', lip, 2.0), op('MINIMUM', op('MULTIPLY', along, 6.0), 1.0))
    bright = nt.nodes.new('ShaderNodeValue')
    bright.name = 'bright'
    bright.outputs[0].default_value = 20.0
    p.inputs['Emission Color'].default_value = (*glow, 1)
    nt.links.new(op('MULTIPLY', edge, bright.outputs[0]), p.inputs['Emission Strength'])
    if see_through:
        nt.links.new(op('SUBTRACT', 1.0, op('MULTIPLY', hole, 12.0), True), p.inputs['Alpha'])
    return m


def tick_crack(mat, run, open_=0.0, bright=None, margin=None):
    nt = mat.node_tree
    if margin is not None:
        nt.nodes['margin'].outputs[0].default_value = margin
    nt.nodes['run'].outputs[0].default_value = run
    nt.nodes['open'].outputs[0].default_value = open_
    if bright is not None:
        nt.nodes['bright'].outputs[0].default_value = bright


# ---- the windows ----------------------------------------------------------------------------------------------------------------------

class Lancet:
    """A tall pointed window of small leaded panes in a stone frame (facing -y, its foot at `loc`), each pane its own glass glowing with
    the night outside; `update(dark)` puts them out one pane at a time (`dark` 0, all lit, to 1, all out), each in its own fixed turn,
    the top first, with a short flicker as it goes."""

    def __init__(self, name, loc, w=2.0, hj=5.0, cell=0.3, gap=0.05, colours=None, strength=2.2, seed=0, smat=None):
        smat = smat or stone(name + '_s', (0.04, 0.036, 0.04), rough=0.7, bump=0.5)
        x0, y0, z0 = loc
        arch_frame(name + '_frame', w, hj, 0.32, 0.35, smat, loc=(x0, y0 - 0.2, z0))
        # (the lead between the panes: a dark backing just behind them)
        lead = new_mat(name + '_lead')
        lead.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.01, 0.01, 0.012, 1)
        top = arch_top(w, hj)
        back = plane(name + '_back', w, top, lead)
        back.location = (x0, y0 + 0.02, z0 + top / 2)
        colours = colours or [(0.12, 0.3, 1.0), (0.08, 0.7, 0.45), (0.45, 0.12, 1.0), (0.95, 0.7, 0.2), (0.2, 0.5, 1.0), (0.6, 0.15, 0.8)]
        self.panes = []
        cols = int(w / cell)
        rows = int(top / cell) + 1
        k = 0
        for r in range(rows):
            for c in range(cols):
                x = -w / 2 + (c + 0.5) * w / cols
                z = (r + 0.5) * cell
                ok = all(in_arch(x + dx, z + dz, w, hj) for dx in (-w / cols / 2 + gap, w / cols / 2 - gap) for dz in (-cell / 2 + gap, cell / 2 - gap))
                if not ok:
                    continue
                h = prep_hash(k + seed * 101)
                col = colours[int(h * len(colours)) % len(colours)]
                m = glow_mat(f'{name}_p{k}', col, strength * (0.7 + 0.6 * prep_hash(k * 3 + 1 + seed)))
                p = plane(f'{name}_p{k}', w / cols - gap, cell - gap, m)
                p.location = (x0 + x, y0, z0 + z)
                p.visible_shadow = False
                # (its turn to go out: the top first, a little out of order)
                turn = (1 - z / top) * 0.8 + prep_hash(k * 7 + 3 + seed) * 0.2
                self.panes.append((p, m, m.node_tree.nodes['Emission'].inputs['Strength'].default_value, turn))
                k += 1

    def update(self, dark, t=0.0):
        lit = 0.0
        for i, (p, m, s, turn) in enumerate(self.panes):
            # (lit until its turn, a flicker as it goes, then out)
            k = (dark * 1.08 - turn * 1.0) / 0.06
            if k <= 0:
                v = s * (1 + 0.05 * math.sin(t * 3 + i))
            elif k >= 1:
                v = 0.0
            else:
                v = s * (1 - k) * (0.5 + 0.5 * abs(math.sin(k * 23 + i)))
            m.node_tree.nodes['Emission'].inputs['Strength'].default_value = v
            lit += v / s if s else 0
        return lit / max(1, len(self.panes))


def prep_hash(i):
    v = math.sin(i * 127.1 + 311.7) * 43758.5453
    return v - math.floor(v)


# ---- the guest wing -------------------------------------------------------------------------------------------------------------------

def dust_floor_mat(name, stripe=0.5, dust=(0.32, 0.29, 0.25), stone=(0.05, 0.045, 0.045)):
    """The guest wing's floor: three hundred years of grey dust, and one perfectly straight clean line down its middle (`stripe` wide, in
    the object's x), where something very large was carried out on a tray: the dark stone showing through, its edges soft."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 60.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])

    def op(o, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = o
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    d = op('ABSOLUTE', sep.outputs['X'])
    # (dusty outside the line, its edge a little ragged)
    edge = op('ADD', stripe / 2, op('MULTIPLY', op('SUBTRACT', fine.outputs['Fac'], 0.5), 0.05))
    dusty = op('MINIMUM', op('MULTIPLY', op('SUBTRACT', d, edge), 14.0), 1.0)
    dusty = op('MAXIMUM', dusty, 0.0)
    cover = op('MULTIPLY', dusty, op('ADD', 0.55, op('MULTIPLY', noise.outputs['Fac'], 0.6)))
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(op('MINIMUM', cover, 1.0), mix.inputs['Factor'])
    mix.inputs['A'].default_value = (*stone, 1)
    mix.inputs['B'].default_value = (*dust, 1)
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    rough = nt.nodes.new('ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = 0.25
    rough.inputs['To Max'].default_value = 0.95
    nt.links.new(cover, rough.inputs['Value'])
    nt.links.new(rough.outputs['Result'], p.inputs['Roughness'])
    # (flagstones under it all, their seams faint through the dust)
    bk = nt.nodes.new('ShaderNodeTexBrick')
    bk.inputs['Scale'].default_value = 0.55
    bk.inputs['Mortar Size'].default_value = 0.015
    nt.links.new(tc.outputs['Object'], bk.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.25
    bp.invert = True
    nt.links.new(bk.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m


def plank_mat(name, colour=(0.09, 0.045, 0.02)):
    """Old oak in planks (the grain and the grooves between the boards running up the door)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.08)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 30.0
    grain.inputs['Detail'].default_value = 6.0
    nt.links.new(mp.outputs['Vector'], grain.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.45 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*(c * 1.5 for c in colour), 1)
    nt.links.new(grain.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'X'
    wave.wave_profile = 'SAW'
    wave.inputs['Scale'].default_value = 2.2
    wave.inputs['Distortion'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.6
    nt.links.new(wave.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.8
    return m


def door(name, w=1.4, h=2.6, wood=None, iron=None):
    """A guest-room door, built at the origin about its hinge (its left edge), facing -y: oak planks, three iron straps with rivets, a
    ring pull, a keyhole plate. Turn the returned hinge on z to open it."""
    wood = wood or plank_mat(name + '_w')
    iron = iron or worn_metal(name + '_i', (0.06, 0.058, 0.055), rough=0.55, grime=0.6)
    hinge = link(bpy.data.objects.new(name, None))
    kids = [box(name + '_slab', (w, 0.12, h), (w / 2, 0, h / 2), wood)]
    for k, z in enumerate((0.3, h / 2, h - 0.3)):
        kids.append(box(f'{name}_strap{k}', (w * 0.82, 0.03, 0.09), (w * 0.41, -0.07, z), iron))
        for j in range(5):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.022, location=(0.08 + j * w * 0.17, -0.09, z))
            r = bpy.context.object
            r.name = f'{name}_rivet{k}{j}'
            r.data.materials.append(iron)
            kids.append(r)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.018, location=(w * 0.85, -0.12, h * 0.48), rotation=(math.radians(90), 0, 0))
    ring = bpy.context.object
    ring.name = name + '_ring'
    ring.data.materials.append(iron)
    kids.append(ring)
    kids.append(box(name + '_lock', (0.12, 0.03, 0.2), (w * 0.85, -0.075, h * 0.6), iron))
    parent_all(hinge, kids)
    return hinge


def door_frame(name, w, h, stone, loc, face=0.0, t=0.22):
    """A stone frame round a door (two jambs and a lintel), standing at `loc` (the opening's foot, in its middle), turned by `face`."""
    root = link(bpy.data.objects.new(name, None))
    kids = [box(name + '_l', (t, 0.4, h + t), (-w / 2 - t / 2, 0, (h + t) / 2), stone),
            box(name + '_r', (t, 0.4, h + t), (w / 2 + t / 2, 0, (h + t) / 2), stone),
            box(name + '_top', (w + 2 * t, 0.42, t * 1.4), (0, 0, h + t * 0.7), stone)]
    parent_all(root, kids)
    root.location = loc
    root.rotation_euler = (0, 0, face)
    return root


# ---- the pieces -----------------------------------------------------------------------------------------------------------------------

def paper_mat(name, ink=True, colour=(0.72, 0.64, 0.5)):
    """Old paper (foxed, its colour blotched), with rows of a large hand's ink across it when `ink`."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 6.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.6, colour[1] * 0.5, colour[2] * 0.4, 1)
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    out = ramp.outputs['Color']
    if ink:
        # (the hand: rows of strokes, broken into words by a noise along each row)
        wv = nt.nodes.new('ShaderNodeTexWave')
        wv.bands_direction = 'Y'
        wv.inputs['Scale'].default_value = 7.0
        wv.inputs['Distortion'].default_value = 1.5
        wv.inputs['Detail'].default_value = 2.0
        nt.links.new(tc.outputs['Generated'], wv.inputs['Vector'])
        words = nt.nodes.new('ShaderNodeTexNoise')
        words.inputs['Scale'].default_value = 18.0
        nt.links.new(tc.outputs['Generated'], words.inputs['Vector'])
        r1 = nt.nodes.new('ShaderNodeMath')
        r1.operation = 'GREATER_THAN'
        r1.inputs[1].default_value = 0.88
        nt.links.new(wv.outputs['Fac'], r1.inputs[0])
        r2 = nt.nodes.new('ShaderNodeMath')
        r2.operation = 'GREATER_THAN'
        r2.inputs[1].default_value = 0.45
        nt.links.new(words.outputs['Fac'], r2.inputs[0])
        both = nt.nodes.new('ShaderNodeMath')
        both.operation = 'MULTIPLY'
        nt.links.new(r1.outputs[0], both.inputs[0])
        nt.links.new(r2.outputs[0], both.inputs[1])
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        nt.links.new(both.outputs[0], mix.inputs['Factor'])
        nt.links.new(out, mix.inputs['A'])
        mix.inputs['B'].default_value = (0.05, 0.02, 0.06, 1)
        out = mix.outputs['Result']
    nt.links.new(out, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Emission Color'].default_value = (*colour, 1)
    p.inputs['Emission Strength'].default_value = 0.02
    return m


def wax_mat(name, colour=(0.28, 0.04, 0.42), glow=0.6):
    """Violet sealing wax: glossy, a little see-into (subsurface), the crest's relief from a noise, glowing faintly from inside."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = 0.25
    p.inputs['Subsurface Weight'].default_value = 0.4
    p.inputs['Emission Color'].default_value = (0.5, 0.15, 1.0, 1)
    p.inputs['Emission Strength'].default_value = glow
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 9.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.6
    nt.links.new(vo.outputs['Distance'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m


def seal(name, wax, r=0.1):
    """A blob of sealing wax pressed with a crest: a lathe-turned disc with a ragged spread rim and a raised ring."""
    prof = [(0.0, 0.0), (r * 1.18, 0.0), (r * 1.22, r * 0.08), (r * 1.05, r * 0.16), (r * 0.92, r * 0.22), (r * 0.86, r * 0.3), (r * 0.75, r * 0.3), (r * 0.7, r * 0.22), (r * 0.25, r * 0.24), (0.0, r * 0.26)]
    ob = lathe(name, prof, wax, steps=40)
    # (the spread rim made uneven)
    for v in ob.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        if v.co.z < r * 0.1:
            k = 1 + 0.08 * math.sin(a * 5 + 1) + 0.05 * math.sin(a * 11)
            v.co.x *= k
            v.co.y *= k
    return ob


def letter(name, w=0.62, h=0.42, paper=None, wax=None):
    """The Unanswered Letter: a folded letter lying flat, its address in a very large hand across it, a second leaf showing under it a
    little askew, and a blob of violet wax pressed with a crest on its fold."""
    paper = paper or paper_mat(name + '_p', ink=True)
    under = paper_mat(name + '_u', ink=False)
    wax = wax or wax_mat(name + '_w')
    root = link(bpy.data.objects.new(name, None))
    base = box(name + '_leaf', (w, h, 0.01), (0, 0, 0.012), paper)
    leaf2 = box(name + '_leaf2', (w * 0.98, h * 0.98, 0.008), (0.01, 0.008, 0.004), under)
    leaf2.rotation_euler = (0, 0, math.radians(-4))
    s = seal(name + '_seal', wax, r=min(w, h) * 0.2)
    s.location = (w * 0.18, -h * 0.12, 0.017)
    parent_all(root, [base, leaf2, s])
    return root


def black_scale(name, size_=0.5, glow=VIOLET):
    """The Black Scale: a dragon's scale as broad as a shield, a domed teardrop of black horn with a ridge down it, violet showing
    through the cracks across it (the kit's cracked stone, its seams lit violet)."""
    from stage import crack_mat, tick_cracks
    m = crack_mat(name + '_m', colour=(0.012, 0.01, 0.016), scale=4.5, glow=glow, seam=0.03, rough=0.2)
    tick_cracks(m, 1.0, reach=6.0, bright=6.0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1.0, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    for v in ob.data.vertices:
        x, y, z = v.co
        # (a teardrop: narrowing to a point at +y; flattened to a dome; a ridge down its middle)
        k = 1 - max(0.0, y) * 0.78
        v.co.x = x * k * 0.72
        v.co.y = y * 1.0 + (0.18 if y > 0 else 0) * y
        v.co.z = max(z, -0.05) * 0.2 * (1 + 0.4 * math.exp(-(x * 6) ** 2))
    ob.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    ob.scale = (size_, size_, size_)
    return ob, m


def crown_tine(name, metal, h=0.55):
    """The Crown-Tine: one golden spike of a dragon's crown, turned with a collar of bands at its root and a jewel socket, lying at a tilt."""
    r = h * 0.12
    prof = [(0.0, 0.0), (r * 1.4, 0.0), (r * 1.5, h * 0.04), (r * 1.2, h * 0.07), (r * 1.35, h * 0.1), (r * 1.1, h * 0.13), (r * 1.0, h * 0.2),
            (r * 0.85, h * 0.4), (r * 0.6, h * 0.6), (r * 0.35, h * 0.8), (r * 0.12, h * 0.95), (0.0, h)]
    ob = lathe(name, prof, metal, steps=36)
    # (a little curve to it, as a horn has)
    for v in ob.data.vertices:
        v.co.x += (v.co.z / h) ** 2 * h * 0.12
    return ob


def ledger_page(name, w=0.5, h=0.68, paper=None):
    """The Open Ledger's page: torn from the book (its torn edge ragged), rows of a large hand across it, lying a little curled."""
    paper = paper or paper_mat(name + '_p', ink=True)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=16, y_subdivisions=20, size=1.0, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    for v in ob.data.vertices:
        x, y, _ = v.co
        v.co.x = x * w
        v.co.y = y * h
        # (the torn left edge, ragged; a curl at the corners)
        if x < -0.45:
            v.co.x += math.sin(y * 37) * 0.012 + math.sin(y * 91) * 0.006
        v.co.z = 0.02 * (abs(x) * 2) ** 3 + 0.015 * (abs(y) * 2) ** 4
    ob.data.materials.append(paper)
    bpy.ops.object.shade_smooth()
    return ob


def velvet_mat(name, colour=(0.12, 0.015, 0.2)):
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = 0.9
    p.inputs['Sheen Weight'].default_value = 1.0
    p.inputs['Sheen Tint'].default_value = (0.8, 0.5, 1.0, 1)
    return m


def cushion(name, mat, w=0.9, d=0.7, h=0.22):
    """A plump velvet cushion: a box rounded by subdivision and puffed in its middle, top and bottom, its foot at z 0."""
    ob = box(name, (w, d, h), (0, 0, 0), mat)
    sub = ob.modifiers.new('round', 'SUBSURF')
    sub.levels = sub.render_levels = 3
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='round')
    for v in ob.data.vertices:
        x, y, z = v.co
        k = max(0.0, 1 - (x / (w / 2)) ** 2) * max(0.0, 1 - (y / (d / 2)) ** 2)
        v.co.z = z * (1 + 0.5 * k)
    for v in ob.data.vertices:
        v.co.z += h * 0.9
    bpy.ops.object.shade_smooth()
    return ob


def cushion_top(h=0.22):
    """The height of a cushion's top (from `cushion`), where something laid on it rests."""
    return h * 0.9 + h / 2 * 1.5


# ---- the binding's windows and altar (the director's pass) -----------------------------------------------------------------------------

JEWELS = [(0.22, 0.01, 0.7), (0.6, 0.0, 0.03), (0.85, 0.45, 0.02), (0.01, 0.05, 0.6), (0.35, 0.02, 0.45), (0.45, 0.0, 0.1), (0.03, 0.15, 0.7)]


def jewel_glass_mat(name, w, h, motif=None, motif_box=(0.15, 0.08, 0.85, 0.8), density=4.5, strength=3.0, seed=0.0):
    """Leaded stained glass in deep jewel colours (violet, crimson, gold, deep blue): irregular panes (a voronoi's cells, `density` a
    metre) parted by black lead; inside the `motif` painting's silhouette (laid over `motif_box` of the window, as shares of its width and
    height: left, bottom, right, top) the panes turn to gold and violet, so a figure shows in the glass. The panes go out one at a time
    (`tick_glass`, `dark` 0 to 1): each cell its own turn, the top first, a little out of order."""
    m = new_mat(name, blended=False)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)

    def op(o, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = o
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (w * density, h * density, 1)
    mp.inputs['Location'].default_value = (seed * 3.7, seed * 1.3, 0)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Randomness'].default_value = 0.85
    vo.inputs['Scale'].default_value = 1.0
    nt.links.new(mp.outputs['Vector'], vo.inputs['Vector'])
    ve = nt.nodes.new('ShaderNodeTexVoronoi')
    ve.feature = 'DISTANCE_TO_EDGE'
    ve.inputs['Randomness'].default_value = 0.85
    ve.inputs['Scale'].default_value = 1.0
    nt.links.new(mp.outputs['Vector'], ve.inputs['Vector'])
    cs = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(vo.outputs['Color'], cs.inputs['Color'])
    r1, r2 = cs.outputs['Red'], cs.outputs['Green']
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    els = ramp.color_ramp.elements
    els[0].color = (*JEWELS[0], 1)
    els[1].position = 0.86
    els[1].color = (*JEWELS[-1], 1)
    for i, c in enumerate(JEWELS[1:-1], start=1):
        e = els.new(i / (len(JEWELS) - 1) * 0.86)
        e.color = (*c, 1)
    nt.links.new(r1, ramp.inputs['Fac'])
    col = ramp.outputs['Color']
    if motif:
        img = nt.nodes.new('ShaderNodeTexImage')
        img.image = bpy.data.images.load(os.path.abspath(motif), check_existing=True)
        img.extension = 'CLIP'
        # (the motif's place: the cell's own point, so a whole pane is in it or out of it)
        pos = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(vo.outputs['Position'], pos.inputs['Vector'])
        l, b, rr, t = motif_box
        u = op('DIVIDE', op('SUBTRACT', op('DIVIDE', pos.outputs['X'], w * density), l), rr - l)
        v = op('DIVIDE', op('SUBTRACT', op('DIVIDE', pos.outputs['Y'], h * density), b), t - b)
        cmb = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(u, cmb.inputs['X'])
        nt.links.new(v, cmb.inputs['Y'])
        nt.links.new(cmb.outputs['Vector'], img.inputs['Vector'])
        inside = op('GREATER_THAN', img.outputs['Alpha'], 0.5)
        mramp = nt.nodes.new('ShaderNodeValToRGB')
        mramp.color_ramp.interpolation = 'CONSTANT'
        mramp.color_ramp.elements[0].color = (1.0, 0.62, 0.08, 1)
        mramp.color_ramp.elements[1].position = 0.6
        mramp.color_ramp.elements[1].color = (0.55, 0.15, 1.0, 1)
        nt.links.new(r2, mramp.inputs['Fac'])
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        nt.links.new(inside, mix.inputs['Factor'])
        nt.links.new(col, mix.inputs['A'])
        nt.links.new(mramp.outputs['Color'], mix.inputs['B'])
        col = mix.outputs['Result']
    # (each pane's turn to go out: the top first, a little out of order)
    pos2 = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(vo.outputs['Position'], pos2.inputs['Vector'])
    vy = op('DIVIDE', pos2.outputs['Y'], h * density)
    turn = op('ADD', op('MULTIPLY', op('SUBTRACT', 1.0, vy), 0.8), op('MULTIPLY', r2, 0.2))
    dark = nt.nodes.new('ShaderNodeValue')
    dark.name = 'dark'
    dark.outputs[0].default_value = 0.0
    off = op('MULTIPLY', op('SUBTRACT', op('MULTIPLY', dark.outputs[0], 1.08), turn), 25.0, True)
    # (lead between the panes, and each pane a little uneven in its brightness, as old glass is)
    lead = op('GREATER_THAN', ve.outputs['Distance'], 0.06)
    shade = op('ADD', 0.6, op('MULTIPLY', r2, 0.8))
    bright = nt.nodes.new('ShaderNodeValue')
    bright.name = 'bright'
    bright.outputs[0].default_value = strength
    k = op('MULTIPLY', op('MULTIPLY', op('MULTIPLY', lead, shade), op('SUBTRACT', 1.0, off)), bright.outputs[0])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(col, em.inputs['Color'])
    nt.links.new(k, em.inputs['Strength'])
    nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


def arch_glass(name, w, hj, mat, loc, peak=0.82):
    """The glass of a pointed window: one face in the arch's outline, its UVs the window's width and height (0 to 1)."""
    pts = arch_points(w, hj, peak=peak)
    top = arch_top(w, hj, peak)
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for lp in f.loops:
        lp[uv].uv = (lp.vert.co.x / w + 0.5, lp.vert.co.z / top)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.visible_shadow = False
    return ob


class JewelLancet:
    """A tall pointed window of stained glass in its stone tracery (facing -y, its foot at `loc`): the outer arch, a mullion dividing it into
    two lights, each with its own pointed head, and a round oculus in the head between them; the glass behind, deep jewel colours in
    irregular leaded panes with a figure in them (`motif`). `update(dark)` puts the panes out one at a time, the top first, and returns how
    much is still lit."""

    def __init__(self, name, loc, w=2.0, hj=5.0, smat=None, motif=None, motif_box=(0.12, 0.08, 0.88, 0.82), seed=0, strength=3.0):
        smat = smat or stone(name + '_s', (0.06, 0.054, 0.062), rough=0.7, bump=0.5)
        x0, y0, z0 = loc
        self.mat = jewel_glass_mat(name + '_glass', w, arch_top(w, hj), motif=motif, motif_box=motif_box, seed=seed, strength=strength)
        arch_glass(name + '_glass', w, hj, self.mat, (x0, y0 + 0.05, z0))
        arch_frame(name + '_frame', w, hj, 0.34, 0.45, smat, loc=(x0, y0 - 0.25, z0))
        # (the tracery: a mullion, two lights' heads and an oculus)
        t = 0.09
        box(name + '_mullion', (t * 1.4, 0.22, hj), (x0, y0 - 0.06, z0 + hj / 2), smat)
        lw = (w - t * 1.4) / 2
        for s in (-1, 1):
            arch_frame(f'{name}_light{s}', lw - 0.04, 0.0, t, 0.22, smat, loc=(x0 + s * (lw / 2 + t * 0.7), y0 - 0.17, z0 + hj), peak=0.9)
        top = arch_top(w, hj)
        r = w * 0.2
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t * 0.7, major_segments=40, minor_segments=8,
                                         location=(x0, y0 - 0.06, z0 + hj + (top - hj) * 0.58), rotation=(math.radians(90), 0, 0))
        ring = bpy.context.object
        ring.name = name + '_oculus'
        ring.data.materials.append(smat)
        # (a sill)
        box(name + '_sill', (w + 0.9, 0.6, 0.18), (x0, y0 - 0.25, z0 - 0.09), smat)

    def update(self, dark, t=0.0):
        self.mat.node_tree.nodes['dark'].outputs[0].default_value = dark
        return 1.0 - max(0.0, min(1.0, (dark * 1.08 - 0.1) / 0.9))


def carved_altar(name, smat, fluted, gilt, crest_key, top=1.16):
    """The altar carved: a stepped plinth, a moulded base and cornice, fluted pilasters at its corners, a frieze of sunk panels along its
    front, and in its middle a round crest of the dragon king (his painting as a gilt-and-stone relief, its light dim) in a moulded ring.
    Its top at `top`."""
    from props import lathe as _lathe
    root = link(bpy.data.objects.new(name, None))

    def bev(ob, wv=0.02):
        b = ob.modifiers.new('bevel', 'BEVEL')
        b.width = wv
        b.segments = 2
        return ob

    kids = [bev(box(name + '_step1', (3.8, 2.2, 0.14), (0, 0, 0.07), smat)), bev(box(name + '_step2', (3.5, 1.95, 0.12), (0, 0, 0.2), smat)),
            bev(box(name + '_base', (3.3, 1.75, 0.1), (0, 0, 0.31), smat)), box(name + '_body', (3.0, 1.45, 0.62), (0, 0, 0.67), smat),
            bev(box(name + '_corn1', (3.25, 1.7, 0.07), (0, 0, 1.015), smat), 0.015), bev(box(name + '_slab', (3.5, 1.9, 0.11), (0, 0, top - 0.055), smat), 0.025)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            kids.append(bev(box(f'{name}_pil{sx}{sy}', (0.26, 0.26, 0.62), (sx * 1.47, sy * 0.7, 0.67), fluted), 0.01))
    # (the frieze's sunk panels: frames proud of the body, four along the front, two at each end)
    for i, x in enumerate((-1.05, -0.55, 0.55, 1.05)):
        for j, (sz, dz, dx) in enumerate([((0.42, 0.04, 0.05), 0.2, 0), ((0.42, 0.04, 0.05), -0.2, 0), ((0.05, 0.04, 0.45), 0, -0.19), ((0.05, 0.04, 0.45), 0, 0.19)]):
            kids.append(box(f'{name}_fr{i}{j}', sz, (x + dx, -0.74, 0.67 + dz), smat))
    # (the crest: his painting in a gilt ring)
    from stage import card_mat as _card
    cm, _ = _card(name + '_crestm', art(crest_key), emit=0.45, alpha=False, tint=(0.75, 0.62, 0.45), rough=0.5)
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=0.27, fill_type='NGON', location=(0, -0.75, 0.67), rotation=(math.radians(90), 0, 0))
    disc = bpy.context.object
    disc.name = name + '_crest'
    disc.data.materials.append(cm)
    # (UVs for the disc: its own x and z, 0 to 1)
    uvl = disc.data.uv_layers.new()
    for poly in disc.data.polygons:
        for li in poly.loop_indices:
            co = disc.data.vertices[disc.data.loops[li].vertex_index].co
            uvl.data[li].uv = (co.x / 0.54 + 0.5, co.y / 0.54 + 0.5)
    ring = _lathe(name + '_ring', [(0.26, 0.0), (0.36, 0.0), (0.38, 0.03), (0.34, 0.06), (0.27, 0.05)], gilt, steps=48)
    ring.rotation_euler = (math.radians(90), 0, 0)
    ring.location = (0, -0.74, 0.67)
    kids += [disc, ring]
    parent_all(root, kids)
    return root
