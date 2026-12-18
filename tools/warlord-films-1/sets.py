"""WARLORD-FILMS-1 (docs/notes/warlord-films-1.md): the set pieces of the warlords' films, built in Blender on top of the shared kit
(`tools/eidolon-film/stage.py` and `props.py`, imported, never edited): war drums, banners that ripple in a hot wind, gravestones, a
belfry's bell, autumn grass that sways, eyes in the grass, falling leaves, the owner's paintings as cards (tinted and turned as a shot
needs). Each is built in metres and placed by the shot; everything that moves is moved by the shot's time `t`, so any frame renders alone
and the same every time.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '..', 'eidolon-film')
sys.path.insert(0, KIT)
import bmesh
import bpy
import numpy as np
from mathutils import Vector
from stage import (card_mat, glow_mat, hash1, link, new_mat, plane, stone_mat, wobble)
from props import lathe, parent_all, wood_mat, worn_metal
from art import art, size


# ---- the owner's paintings ------------------------------------------------------------------------------------------------------------

def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    """A painting far back, filling the frame behind everything."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0, tint=(1, 1, 1), mirror=False, rough=0.7):
    """A cut-out painting standing in the scene, `h` tall, its feet at `loc` (`mirror`: turned to face the other way)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=rough, tint=tint)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    if mirror:
        ob.scale.x = -1
    ob.visible_shadow = False
    ob['h'] = h
    return ob, m


def halo(name, key, fig, colour=(0.7, 0.8, 1.0), strength=3.0, grow=14, soft=7, lift=0.0):
    """A rim of light round a figure lit from behind (the moon behind a wolf): a card just behind it, the painting's shape spread out by
    `grow` pixels and softened, glowing in `colour`; the figure in front hides all of it but its edge. It follows the figure: parented to it,
    so `stand` moves both."""
    from PIL import Image, ImageFilter
    path = os.path.join(os.path.dirname(art(key)), f'{key}-halo-{grow}-{soft}.png')
    if not os.path.exists(path):
        a = Image.open(art(key)).convert('RGBA').split()[3]
        a = a.filter(ImageFilter.MaxFilter(grow | 1)).filter(ImageFilter.GaussianBlur(soft))
        Image.merge('RGBA', (a.point(lambda _: 255),) * 3 + (a,)).save(path)
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path, check_existing=True)
    img.extension = 'CLIP'
    p.inputs['Base Color'].default_value = (0, 0, 0, 1)
    p.inputs['Emission Color'].default_value = (*colour, 1)
    p.inputs['Emission Strength'].default_value = strength
    p.inputs['Specular IOR Level'].default_value = 0.0
    nt.links.new(img.outputs['Alpha'], p.inputs['Alpha'])
    iw, ih = size(key)
    h = fig['h']
    ob = plane(name, h * iw / ih, h, m)
    ob.parent = fig
    # (the figure's own plane, in its own units: a hair behind it, lifted a little towards the light)
    ob.location = (0, 0.03, lift)
    ob.visible_shadow = False
    return ob, m


def stand(ob, x, y, z):
    """Put a figure's feet at (x, y, z)."""
    ob.location = (x, y, z + ob['h'] / 2)


# ---- the Orc Warband's camp: war drums and banners ------------------------------------------------------------------------------------

def hide_mat(name, colour=(0.42, 0.3, 0.18)):
    """A stretched hide: pale, blotched, a little bumpy, its middle worn darker by the beater."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 6.0
    n.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.45 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.3
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.8
    return m


def stave_mat(name, colour=(0.09, 0.04, 0.018), staves=22):
    """A drum's staves: dark wood grain running up it, a dark seam between each stave (by the angle round its axis), scuffed."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])

    def m_(op, a, b=None):
        nd = nt.nodes.new('ShaderNodeMath')
        nd.operation = op
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                nd.inputs[i].default_value = v
            else:
                nt.links.new(v, nd.inputs[i])
        return nd.outputs[0]

    ang = m_('ARCTAN2', sep.outputs['Y'], sep.outputs['X'])
    seam = m_('POWER', m_('ABSOLUTE', m_('SINE', m_('MULTIPLY', ang, staves / 2))), 0.15)
    grain = nt.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 3.0
    grain.inputs['Detail'].default_value = 10.0
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (14, 14, 1.2)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], grain.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.4 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*(c * 1.5 for c in colour), 1)
    nt.links.new(grain.outputs['Fac'], ramp.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    for k in 'XYZ':
        nt.links.new(seam, comb.inputs[k])
    nt.links.new(comb.outputs[0], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.4
    nt.links.new(seam, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.6
    return m


def war_drum(name, loc, r=0.7, h=1.1):
    """A war drum on the ground: a barrel of dark staves bound with iron hoops, a hide stretched over its top and laced down its sides with
    rope. Returns the drum and its skin (the shot bounces it on each beat)."""
    wood = stave_mat(name + 'Wood')
    iron = worn_metal(name + 'Iron', (0.08, 0.075, 0.07), rough=0.5, grime=0.6)
    body = lathe(name, [(0, 0), (r * 0.86, 0), (r * 0.95, h * 0.25), (r, h * 0.5), (r * 0.95, h * 0.75), (r * 0.9, h), (0, h)], wood, steps=48)
    kids = []
    for i, (z, rr) in enumerate([(0.06, 0.875), (0.5, 1.005), (0.94, 0.905)]):
        bpy.ops.mesh.primitive_torus_add(major_radius=r * rr, minor_radius=0.035 * r / 0.7, location=(0, 0, h * z))
        hoop = bpy.context.object
        hoop.name = f'{name}Hoop{i}'
        hoop.data.materials.append(iron)
        kids.append(hoop)
    skin = lathe(name + 'Skin', [(0, h), (r * 0.94, h), (r * 0.95, h + 0.04), (r * 0.6, h + 0.07), (0, h + 0.075)], hide_mat(name + 'Hide'), steps=48)
    kids.append(skin)
    rope = new_mat(name + 'Rope')
    rope.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.07, 0.05, 0.03, 1)
    rope.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    n = 14
    for i in range(n):
        a0, a1 = i / n * math.tau, (i + 0.5) / n * math.tau
        p0 = Vector((math.cos(a0) * r * 0.93, math.sin(a0) * r * 0.93, h * 0.92))
        p1 = Vector((math.cos(a1) * r * 0.97, math.sin(a1) * r * 0.97, h * 0.55))
        for j, (a, b) in enumerate([(p0, p1), (p1, Vector((math.cos(a0 + math.tau / n) * r * 0.93, math.sin(a0 + math.tau / n) * r * 0.93, h * 0.92)))]):
            mid, d = (a + b) / 2, b - a
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.012 * r / 0.7, depth=d.length, location=mid)
            c = bpy.context.object
            c.name = f'{name}Rope{i}_{j}'
            c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
            c.data.materials.append(rope)
            kids.append(c)
    for k in kids:
        if k.type == 'MESH':
            for poly in k.data.polygons:
                poly.use_smooth = True
    parent_all(body, kids)
    body.location = loc
    return body, skin


def cloth_mat(name, colour=(0.38, 0.02, 0.015), trim=(0.5, 0.36, 0.12), seed=0.0, mark=None, mark_colour=(0.02, 0.01, 0.01), aspect=1.86, glow=None):
    """A war banner's cloth: stained and faded in patches, a dark hem down its sides and a band near its top, its foot torn into ragged
    tongues (see-through where it is torn); `mark`, a painting's name (`art`), painted on it in `mark_colour` (the Red Tusk's hand)."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 5.0
    n.inputs['Detail'].default_value = 6.0
    n.noise_dimensions = '4D'
    n.inputs['W'].default_value = seed
    nt.links.new(tc.outputs['UV'], n.inputs['Vector'])

    def math_(op, a, b=None, clamp_=False):
        nd = nt.nodes.new('ShaderNodeMath')
        nd.operation = op
        nd.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                nd.inputs[i].default_value = v
            else:
                nt.links.new(v, nd.inputs[i])
        return nd.outputs[0]

    u, v = sep.outputs['X'], sep.outputs['Y']
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.35, colour[1] * 0.35, colour[2] * 0.35, 1)
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    # (the hem: near either side, and a band under the top)
    side = math_('LESS_THAN', math_('MINIMUM', u, math_('SUBTRACT', 1.0, u)), 0.07)
    band = math_('MULTIPLY', math_('GREATER_THAN', v, 0.8), math_('LESS_THAN', v, 0.86))
    hem = math_('MAXIMUM', side, band)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(hem, mix.inputs['Factor'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (*trim, 1)
    base = mix.outputs['Result']
    if mark:
        # (the mark: centred a little above the middle, 64% of the cloth's width)
        img = nt.nodes.new('ShaderNodeTexImage')
        img.image = bpy.data.images.load(os.path.abspath(art(mark)), check_existing=True)
        img.extension = 'CLIP'
        iw, ih = size(mark)
        mp = nt.nodes.new('ShaderNodeMapping')
        sw = 0.64
        sh = sw * ih / iw / aspect
        mp.inputs['Scale'].default_value = (1 / sw, 1 / sh, 1)
        mp.inputs['Location'].default_value = (0.5 - 0.5 / sw, 0.55 - 0.5 / sh, 0)
        nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
        paint = nt.nodes.new('ShaderNodeMix')
        paint.data_type = 'RGBA'
        nt.links.new(math_('MULTIPLY', img.outputs['Alpha'], 0.92), paint.inputs['Factor'])
        nt.links.new(base, paint.inputs['A'])
        paint.inputs['B'].default_value = (*mark_colour, 1)
        base = paint.outputs['Result']
    nt.links.new(base, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Sheen Weight'].default_value = 0.3
    # (lit from behind, the cloth glows a little through: firelight through a banner)
    p.inputs['Subsurface Weight'].default_value = 0.0
    p.inputs['Emission Color'].default_value = (*colour, 1)
    p.inputs['Emission Strength'].default_value = 0.08
    if glow:
        # (a banner seen from its unlit side: the fires through it light the whole painted cloth, its mark too, not a blank slab)
        nt.links.new(base, p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = glow
    # (the torn foot: tongues cut by the noise, deeper in the middle)
    tear = nt.nodes.new('ShaderNodeTexNoise')
    tear.inputs['Scale'].default_value = 9.0
    tear.noise_dimensions = '4D'
    tear.inputs['W'].default_value = seed + 3
    nt.links.new(tc.outputs['UV'], tear.inputs['Vector'])
    edge = math_('ADD', 0.05, math_('MULTIPLY', tear.outputs['Fac'], 0.32))
    alpha = math_('GREATER_THAN', v, edge)
    nt.links.new(alpha, p.inputs['Alpha'])
    return m


class Banner:
    """A war banner on a pole: an iron-tipped pole of dark wood, a crossbar, and a cloth hanging from it that ripples in the wind (its grid
    moved each frame: waves running down and across it, more at its free foot)."""

    def __init__(self, name, loc, h=6.0, cw=1.4, ch=2.6, colour=(0.38, 0.02, 0.015), seed=0.0, face=0.0, mark='redHand', mark_colour=(0.42, 0.03, 0.02), trim=(0.12, 0.08, 0.05), glow=None):
        x, y, z = loc
        wood = wood_mat(name + 'Pole', (0.07, 0.035, 0.02))
        iron = worn_metal(name + 'Iron', (0.08, 0.075, 0.07), rough=0.5)
        self.root = bpy.data.objects.new(name, None)
        link(self.root)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.06, depth=h, location=(0, 0, h / 2))
        pole = bpy.context.object
        pole.data.materials.append(wood)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.04, depth=cw + 0.3, location=(cw / 2, 0, h - 0.25), rotation=(0, math.radians(90), 0))
        bar = bpy.context.object
        bar.data.materials.append(wood)
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.09, radius2=0.0, depth=0.45, location=(0, 0, h + 0.22))
        tip = bpy.context.object
        tip.data.materials.append(iron)
        # (the cloth: a grid hung from the crossbar)
        self.nx, self.ny = 12, 20
        vs, fs, uvs = [], [], []
        for j in range(self.ny):
            for i in range(self.nx):
                vs.append((0.05 + cw * i / (self.nx - 1), 0.0, h - 0.3 - ch * j / (self.ny - 1)))
        for j in range(self.ny - 1):
            for i in range(self.nx - 1):
                fs.append((j * self.nx + i, j * self.nx + i + 1, (j + 1) * self.nx + i + 1, (j + 1) * self.nx + i))
        me = bpy.data.meshes.new(name + 'Cloth')
        me.from_pydata(vs, [], fs)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                i, j = vi % self.nx, vi // self.nx
                uv.data[li].uv = (i / (self.nx - 1), 1 - j / (self.ny - 1))
            poly.use_smooth = True
        me.materials.append(cloth_mat(name + 'Cloth', colour, trim=trim, seed=seed, mark=mark, mark_colour=mark_colour, aspect=ch / cw, glow=glow))
        self.cloth = link(bpy.data.objects.new(name + 'Cloth', me))
        self.cloth.visible_shadow = True
        self.rest = np.array(vs, dtype=np.float32)
        for ob in (pole, bar, tip, self.cloth):
            ob.parent = self.root
        self.root.location = loc
        self.root.rotation_euler = (0, 0, face)
        self.seed, self.cw, self.ch = seed, cw, ch

    def update(self, t, wind=1.0):
        co = self.rest.copy()
        i = np.tile(np.arange(self.nx), self.ny) / (self.nx - 1)
        j = np.repeat(np.arange(self.ny), self.nx) / (self.ny - 1)
        s = self.seed
        free = j ** 1.3 * 0.7 + i * 0.3
        wave = (np.sin(i * 5.0 - t * 4.2 * wind + s) * 0.6 + np.sin(j * 4.0 - t * 3.1 * wind + s * 2) * 0.4)
        co[:, 1] += wave * 0.22 * wind * (0.25 + free)
        co[:, 0] += (np.sin(t * 1.7 + s + j * 2) * 0.12 + 0.25) * wind * j ** 1.5 * self.cw * 0.4
        co[:, 2] += np.abs(wave) * 0.05 * wind * j
        self.cloth.data.vertices.foreach_set('co', co.ravel())
        self.cloth.data.update()


# ---- the Undead Legion's graveyard: stones and a bell ---------------------------------------------------------------------------------

def carved_grave_mat(name, w, h, colour=(0.035, 0.04, 0.04), moss=(0.03, 0.06, 0.02)):
    """A great old stone, `w` wide and `h` tall, worked by a mason: a sunken panel framed by a groove, a cross cut in its head, lines of
    worn letters under it, all dark with grime in the cuts; pitted and chipped (a cell noise), streaked dark from its foot, mossed thick
    low down and in patches higher up."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    x, z = sep.outputs['X'], sep.outputs['Z']

    def op(o, a, b=None):
        nd = nt.nodes.new('ShaderNodeMath')
        nd.operation = o
        for k, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                nd.inputs[k].default_value = v
            else:
                nt.links.new(v, nd.inputs[k])
        return nd.outputs[0]

    def within(v, lo, hi):
        return op('MULTIPLY', op('GREATER_THAN', v, lo), op('LESS_THAN', v, hi))

    def groove(v, at, half):
        return op('LESS_THAN', op('ABSOLUTE', op('SUBTRACT', v, at)), half)

    ax = op('ABSOLUTE', x)
    g = 0.022
    top = h - w / 2
    # (the panel's frame: its two sides, its foot, and its head following the arch)
    frame = op('MULTIPLY', groove(ax, 0.36 * w, g), within(z, 0.16 * h, top))
    frame = op('MAXIMUM', frame, op('MULTIPLY', groove(z, 0.16 * h, g), within(ax, 0, 0.36 * w + g)))
    rr = op('SQRT', op('ADD', op('MULTIPLY', x, x), op('MULTIPLY', op('SUBTRACT', z, top), op('SUBTRACT', z, top))))
    frame = op('MAXIMUM', frame, op('MULTIPLY', groove(rr, 0.36 * w, g), op('GREATER_THAN', z, top)))
    # (the cross in its head, and the lines of letters)
    cross = op('MAXIMUM', op('MULTIPLY', within(ax, 0, 0.045 * w), within(z, top - 0.12 * h, top + 0.08 * h)),
               op('MULTIPLY', within(ax, 0, 0.16 * w), groove(z, top + 0.0 * h, 0.022 * h)))
    words = op('MULTIPLY', within(ax, 0, 0.26 * w), op('MAXIMUM', groove(z, 0.42 * h, 0.012 * h), op('MAXIMUM', groove(z, 0.36 * h, 0.012 * h), groove(z, 0.30 * h, 0.012 * h))))
    letters = nt.nodes.new('ShaderNodeTexNoise')
    letters.inputs['Scale'].default_value = 26.0
    nt.links.new(tc.outputs['Object'], letters.inputs['Vector'])
    words = op('MULTIPLY', words, op('GREATER_THAN', letters.outputs['Fac'], 0.47))
    cut = op('MINIMUM', op('MAXIMUM', frame, op('MAXIMUM', cross, words)), 1.0)
    # (the stone's grain, pits and chips)
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 7.0
    n.inputs['Detail'].default_value = 12.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = 9.0
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    chips = op('SUBTRACT', 1.0, op('MINIMUM', op('MULTIPLY', vor.outputs['Distance'], 3.2), 1.0))
    chips = op('POWER', chips, 4.0)
    big = nt.nodes.new('ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = 1.6
    big.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.4 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*(c * 1.6 for c in colour), 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    # (grime in the cuts and the chips, and streaks darkening the foot)
    dark = op('MAXIMUM', op('MULTIPLY', cut, 0.75), op('MULTIPLY', chips, 0.5))
    foot = op('MULTIPLY', op('SUBTRACT', 1.0, op('MINIMUM', op('DIVIDE', z, 0.5 * h), 1.0)), 0.5)
    shade = op('SUBTRACT', 1.0, op('MAXIMUM', dark, foot))
    tone = nt.nodes.new('ShaderNodeMix')
    tone.data_type = 'RGBA'
    tone.blend_type = 'MULTIPLY'
    tone.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], tone.inputs['A'])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    for k in 'XYZ':
        nt.links.new(shade, comb.inputs[k])
    nt.links.new(comb.outputs['Vector'], tone.inputs['B'])
    # (moss: thick low down, in patches higher, never in the fresh cuts)
    low = op('SUBTRACT', 1.0, op('MINIMUM', op('DIVIDE', z, 0.35 * h), 1.0))
    mossy = op('MAXIMUM', op('MULTIPLY', op('GREATER_THAN', big.outputs['Fac'], 0.56), 1.0), op('MULTIPLY', low, op('GREATER_THAN', n.outputs['Fac'], 0.42)))
    mossy = op('MULTIPLY', mossy, op('SUBTRACT', 1.0, cut))
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(mossy, mix.inputs['Factor'])
    nt.links.new(tone.outputs['Result'], mix.inputs['A'])
    mix.inputs['B'].default_value = (*moss, 1)
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    height = op('SUBTRACT', op('ADD', op('MULTIPLY', n.outputs['Fac'], 0.25), op('MULTIPLY', mossy, 0.15)), op('ADD', op('MULTIPLY', cut, 0.6), op('MULTIPLY', chips, 0.35)))
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.9
    b.inputs['Distance'].default_value = 0.02
    nt.links.new(height, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.92
    p.inputs['Specular IOR Level'].default_value = 0.2
    return m


def grave_mat(name, colour=(0.09, 0.095, 0.09), moss=(0.04, 0.07, 0.03)):
    """Old grave-stone: grey, pitted, stained dark at its foot and mossed in patches."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 7.0
    n.inputs['Detail'].default_value = 10.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    big = nt.nodes.new('ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = 2.2
    nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.45 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*(c * 1.5 for c in colour), 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    mossr = nt.nodes.new('ShaderNodeValToRGB')
    mossr.color_ramp.elements[0].position = 0.55
    mossr.color_ramp.elements[0].color = (0, 0, 0, 1)
    mossr.color_ramp.elements[1].position = 0.65
    mossr.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(big.outputs['Fac'], mossr.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(mossr.outputs['Color'], mix.inputs['Factor'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (*moss, 1)
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.5
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.85
    return m


def _slab(name, outline, thick, mat):
    """A slab cut to `outline` (x, z points, counter-clockwise) and `thick` deep, bevelled at its edges."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((x, -thick / 2, z)) for x, z in outline]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    moved = [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=moved, vec=(0, thick, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    bev = ob.modifiers.new('bevel', 'BEVEL')
    bev.width = 0.03
    bev.segments = 2
    return ob


def gravestone(name, loc, kind=0, h=1.2, mat=None, tilt=(0.0, 0.0), face=0.0, chip=0.0):
    """A gravestone standing on the ground at `loc`: an arched headstone (`kind` 0), a cross (1) or a pointed one (2), leaning by `tilt`."""
    mat = mat or grave_mat(name + 'M')
    w = h * 0.55
    if kind == 1:
        a = _slab(name, [(-0.09 * h, 0), (0.09 * h, 0), (0.09 * h, h * 0.62), (0.3 * h, h * 0.62), (0.3 * h, h * 0.78), (0.09 * h, h * 0.78), (0.09 * h, h), (-0.09 * h, h),
                         (-0.09 * h, h * 0.78), (-0.3 * h, h * 0.78), (-0.3 * h, h * 0.62), (-0.09 * h, h * 0.62)], 0.16 * h, mat)
    else:
        top = h - w / 2
        arc = [(math.cos(math.pi * k / 10) * w / 2, top + math.sin(math.pi * k / 10) * w / 2 * (1.0 if kind == 0 else 1.6)) for k in range(11)]
        outline = [(-w / 2, 0), (w / 2, 0)] + arc[:-1] + [arc[-1]]
        if chip:
            # (an old stone's broken edges: the outline cut finer and bitten into here and there)
            fine = []
            for (x0, z0), (x1, z1) in zip(outline, outline[1:] + outline[:1]):
                for k in range(6):
                    f = k / 6
                    fine.append((x0 + (x1 - x0) * f, z0 + (z1 - z0) * f))
            outline = []
            for i, (px, pz) in enumerate(fine):
                bite = chip * h * max(0.0, hash1(i, len(name) + 7) - 0.55) * 2.0 if pz > 0.05 else 0.0
                cx, cz = 0.0, h * 0.45
                d = math.hypot(px - cx, pz - cz) or 1.0
                outline.append((px - (px - cx) / d * bite, pz - (pz - cz) / d * bite))
        a = _slab(name, outline, 0.18 * h, mat)
    a.location = (loc[0], loc[1], loc[2] - 0.15)
    a.rotation_euler = (tilt[0], tilt[1], face)
    return a


def bell(name, metal, scale=1.0):
    """A belfry's bell, some 1.2 m across its mouth: a heavy flared shell, its sound-bow thick, raised bands, a crown of loops and a clapper
    hanging inside. Its crown is at the origin and it hangs down from it (so it swings about its crown)."""
    s = scale
    outer = [(0.62, -1.0), (0.6, -0.95), (0.54, -0.88), (0.46, -0.78), (0.42, -0.6), (0.4, -0.4), (0.38, -0.22), (0.33, -0.1), (0.2, -0.03), (0.0, 0.0)]
    inner = [(0.0, -0.06), (0.18, -0.09), (0.3, -0.16), (0.34, -0.3), (0.36, -0.5), (0.4, -0.75), (0.47, -0.88), (0.56, -1.0)]
    body = lathe(name, [(r * s, z * s) for r, z in outer + inner], metal, steps=64)
    kids = [lathe(f'{name}Band{i}', [((r - 0.01) * s, (z - 0.015) * s), ((r + 0.018) * s, (z - 0.01) * s), ((r + 0.018) * s, (z + 0.01) * s), ((r - 0.01) * s, (z + 0.015) * s)], metal)
            for i, (r, z) in enumerate([(0.6, -0.93), (0.46, -0.78), (0.385, -0.25)])]
    kids.append(lathe(f'{name}Clapper', [(0.0, -1.05 * s), (0.07 * s, -1.0 * s), (0.09 * s, -0.93 * s), (0.06 * s, -0.86 * s), (0.02 * s, -0.8 * s), (0.02 * s, -0.08 * s), (0.0, -0.08 * s)], metal, steps=24))
    for i in range(4):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.09 * s, minor_radius=0.03 * s, location=(0, 0, 0.06 * s), rotation=(math.radians(90), 0, i * math.pi / 4))
        loop = bpy.context.object
        loop.name = f'{name}Loop{i}'
        loop.data.materials.append(metal)
        kids.append(loop)
    for k in kids:
        for poly in k.data.polygons:
            poly.use_smooth = True
    return parent_all(body, kids)


def belfry(name, loc, h=3.4, w=3.0):
    """A ruined belfry's timber frame round the bell: two leaning posts, a cross-beam with the bell's headstock on it, braces, a broken roof
    of a few planks. Returns the frame's root."""
    wood = wood_mat(name + 'Wood', (0.06, 0.04, 0.03))
    root = bpy.data.objects.new(name, None)
    link(root)
    parts = []

    def beam(a, b, t=0.22):
        a, b = Vector(a), Vector(b)
        d = b - a
        bpy.ops.mesh.primitive_cube_add(size=1, location=(a + b) / 2)
        ob = bpy.context.object
        ob.scale = (t, t, d.length)
        ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        ob.data.materials.append(wood)
        bev = ob.modifiers.new('bevel', 'BEVEL')
        bev.width = 0.02
        parts.append(ob)

    beam((-w / 2, 0, -h), (-w / 2 + 0.1, 0, 0.5))
    beam((w / 2, 0, -h), (w / 2 - 0.1, 0, 0.5))
    beam((-w / 2 - 0.3, 0, 0.35), (w / 2 + 0.3, 0, 0.35), 0.3)
    beam((-w / 2, 0, -0.8), (-w / 2 + 0.9, 0, 0.2), 0.15)
    beam((w / 2, 0, -0.8), (w / 2 - 0.9, 0, 0.2), 0.15)
    beam((-w / 2 - 0.4, 0, 0.6), (0.1, 0, 1.9), 0.18)
    beam((w / 2 + 0.4, 0, 0.6), (-0.1, 0, 1.9), 0.18)
    beam((-w / 2 - 0.2, 0.5, 0.9), (0.6, 0.5, 1.75), 0.12)
    for p in parts:
        p.parent = root
    root.location = loc
    return root


# ---- the Beast Packs' plains: grass, eyes and leaves ----------------------------------------------------------------------------------

def grass_mat(name, root=(0.04, 0.03, 0.01), tip=(0.55, 0.38, 0.12), h=1.0, glow=0.0, z0=0.0):
    """Autumn grass: dark at its roots, gold-brown at its tips (by height above `z0`), a sheen so the low sun rims it; `glow`, the low sun
    shining through the tips (a little light of their own, more the higher up the blade)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = z0
    mr.inputs['From Max'].default_value = z0 + h
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*root, 1)
    ramp.color_ramp.elements[1].color = (*tip, 1)
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 0.6
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.6
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    nt.links.new(n.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.6
    p.inputs['Sheen Weight'].default_value = 0.6
    p.inputs['Sheen Tint'].default_value = (1.0, 0.7, 0.35, 1)
    if glow:
        nt.links.new(mix.outputs['Result'], p.inputs['Emission Color'])
        pw = nt.nodes.new('ShaderNodeMath')
        pw.operation = 'POWER'
        nt.links.new(mr.outputs['Result'], pw.inputs[0])
        pw.inputs[1].default_value = 3.0
        mul = nt.nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        nt.links.new(pw.outputs[0], mul.inputs[0])
        mul.inputs[1].default_value = glow
        nt.links.new(mul.outputs[0], p.inputs['Emission Strength'])
    return m


class Grass:
    """A field of tall grass: `n` blades (a few bent triangles each) scattered over a patch `lo` to `hi` (x, y) on the ground at `z`, each
    blade its own height and lean; the wind moves their tops in gusts that roll across the field. `clear` keeps a lane free (x, y, r)."""

    def __init__(self, name, n, lo, hi, z=0.0, h=(0.6, 1.3), mat=None, seed=0, clear=None, segs=3, zf=None):
        rng = np.random.default_rng(seed)
        xs = rng.uniform(lo[0], hi[0], n)
        ys = rng.uniform(lo[1], hi[1], n)
        if clear:
            keep = (xs - clear[0]) ** 2 + (ys - clear[1]) ** 2 > clear[2] ** 2
            xs, ys = xs[keep], ys[keep]
            n = len(xs)
        hs = rng.uniform(h[0], h[1], n)
        ang = rng.uniform(0, math.tau, n)
        width = rng.uniform(0.025, 0.05, n)
        lean = rng.uniform(-0.25, 0.25, (n, 2))
        self.segs = segs
        verts, faces = [], []
        # (each blade: two vertices a level for `segs` levels and a tip; the width narrowing up it)
        per = 2 * segs + 1
        for b in range(n):
            cx, cy, ca, sa = xs[b], ys[b], math.cos(ang[b]), math.sin(ang[b])
            z0 = zf(cx, cy) if zf else z
            base = len(verts)
            for s in range(segs):
                k = s / segs
                hw = width[b] * (1 - k * 0.85)
                verts.append((cx - ca * hw, cy - sa * hw, z0 + hs[b] * k))
                verts.append((cx + ca * hw, cy + sa * hw, z0 + hs[b] * k))
            verts.append((cx, cy, z0 + hs[b]))
            for s in range(segs - 1):
                faces.append((base + 2 * s, base + 2 * s + 1, base + 2 * s + 3, base + 2 * s + 2))
            faces.append((base + 2 * (segs - 1), base + 2 * (segs - 1) + 1, base + 2 * segs))
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], faces)
        me.materials.append(mat or grass_mat(name + 'M', h=h[1]))
        for poly in me.polygons:
            poly.use_smooth = True
        self.ob = link(bpy.data.objects.new(name, me))
        self.rest = np.array(verts, dtype=np.float32)
        # (how high each vertex stands up its blade, 0 to 1, and its blade's lean and place)
        k = np.zeros(len(verts), dtype=np.float32)
        lx = np.zeros(len(verts), dtype=np.float32)
        ly = np.zeros(len(verts), dtype=np.float32)
        hh = np.zeros(len(verts), dtype=np.float32)
        for b in range(n):
            i0 = b * per
            for s in range(segs):
                k[i0 + 2 * s:i0 + 2 * s + 2] = s / segs
            k[i0 + 2 * segs] = 1.0
            lx[i0:i0 + per], ly[i0:i0 + per], hh[i0:i0 + per] = lean[b, 0], lean[b, 1], hs[b]
        self.k, self.lx, self.ly, self.hh = k, lx, ly, hh

    def update(self, t, wind=1.0, gust=(1.0, 0.3), part=None):
        """The blades bent by the wind (`gust`: its direction); `part` (x, y, r, k) presses them flat away from a point (a beast pushing
        through)."""
        co = self.rest.copy()
        x, y = co[:, 0], co[:, 1]
        bend = self.k ** 1.8 * self.hh
        g = 0.5 + 0.5 * np.sin(x * 0.35 * gust[0] + y * 0.35 * gust[1] - t * 2.2)
        sway = (self.lx + wind * (0.18 + 0.32 * g) + 0.05 * np.sin(t * 5.0 + x * 3 + y * 2)) * bend
        co[:, 0] += sway * gust[0]
        co[:, 1] += sway * gust[1] + self.ly * bend
        co[:, 2] -= np.abs(sway) * 0.35 * self.k
        if part:
            px, py, pr, pk = part
            dx, dy = x - px, y - py
            d = np.sqrt(dx * dx + dy * dy) + 1e-4
            push = np.clip(1 - d / pr, 0, 1) * pk * bend * 1.4
            co[:, 0] += dx / d * push
            co[:, 1] += dy / d * push
            co[:, 2] -= push * 0.6 * self.k
        self.ob.data.vertices.foreach_set('co', co.ravel())
        self.ob.data.update()


class Eyes:
    """Pairs of eyes in the dark grass: each pair opening at its own moment (`at`, seconds), glowing amber, blinking now and then."""

    def __init__(self, name, spots, colour=(1.0, 0.55, 0.08), strength=30.0, size=0.035, gap=0.13):
        self.mat = glow_mat(name, colour, strength)
        self.pairs = []
        for k, (x, y, z, at) in enumerate(spots):
            pair = []
            for side in (-1, 1):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1.0, location=(x + side * gap / 2 * (0.7 + size * 6), y, z))
                ob = bpy.context.object
                ob.name = f'{name}{k}{side}'
                ob.data.materials.append(self.mat)
                ob.visible_shadow = False
                ob['s'] = size * (0.8 + 0.5 * hash1(k, 4))
                pair.append(ob)
            self.pairs.append((pair, at, k))

    def update(self, t):
        for pair, at, k in self.pairs:
            open_ = max(0.0, min(1.0, (t - at) / 0.25))
            # (a blink: shut for a tenth of a second now and then)
            ph = (t * (0.35 + 0.2 * hash1(k, 2)) + hash1(k, 3)) % 1.0
            blink = 0.08 if ph < 0.05 else 1.0
            s0 = pair[0]['s']
            for ob in pair:
                ob.scale = (s0 * 1.3, s0 * 0.6, s0 * 0.75 * open_ * blink) if open_ > 0 else (0, 0, 0)


class Leaves:
    """Autumn leaves falling and tumbling through a box (`lo` to `hi`), blown by `wind`; each its own path, wrapping round to the top."""

    def __init__(self, name, n, lo, hi, size=0.07, seed=0, colours=((0.75, 0.22, 0.04), (0.85, 0.45, 0.06), (0.55, 0.1, 0.03), (0.7, 0.55, 0.12))):
        self.lo, self.hi, self.n, self.seed = Vector(lo), Vector(hi), n, seed
        mats = []
        for i, c in enumerate(colours):
            m = new_mat(f'{name}M{i}')
            p = m.node_tree.nodes['Principled BSDF']
            p.inputs['Base Color'].default_value = (*c, 1)
            p.inputs['Roughness'].default_value = 0.6
            p.inputs['Emission Color'].default_value = (*c, 1)
            p.inputs['Emission Strength'].default_value = 0.15
            mats.append(m)
        # (a leaf: a pointed oval, slightly cupped)
        pts = [(0, -1.0, 0), (0.45, -0.45, 0.08), (0.5, 0.1, 0.1), (0.3, 0.6, 0.05), (0, 1.0, 0), (-0.3, 0.6, 0.05), (-0.5, 0.1, 0.1), (-0.45, -0.45, 0.08)]
        meshes = []
        for i, m in enumerate(mats):
            me = bpy.data.meshes.new(f'{name}Leaf{i}')
            me.from_pydata([(0, 0, 0.12)] + pts, [], [(0, j + 1, (j + 1) % 8 + 1) for j in range(8)])
            me.materials.append(m)
            meshes.append(me)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', meshes[int(hash1(i, seed + 5) * len(meshes)) % len(meshes)]))
            ob.visible_shadow = False
            self.obs.append(ob)
        self.size = size

    def update(self, t, wind=(1.2, 0.0), speed=1.0, gust=0.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 17 + k)
            fall = speed * (0.35 + 0.4 * h(1))
            life = (h(2) - t * fall / max(0.01, span.z)) % 1.0
            drift = (1 - life) * span.z
            x = self.lo.x + (span.x * h(3) + (wind[0] * (1 + gust)) * drift + math.sin(t * (1.2 + h(4)) + h(5) * 6) * 0.25) % max(0.01, span.x)
            y = self.lo.y + (span.y * h(6) + wind[1] * drift) % max(0.01, span.y)
            z = self.lo.z + span.z * life
            ob.location = (x, y, z)
            r = self.size * (0.6 + 0.8 * h(7))
            ob.scale = (r, r, r)
            ob.rotation_euler = (t * (2 + 3 * h(8)) + h(9) * 6, t * (1.5 + 2 * h(10)), t * (1 + h(11)) + h(12) * 6)


class Wisps:
    """Ghost-lights: `n` pale glowing motes drifting slowly through a box, wandering and pulsing (the Undead's green fire), a few of them
    with a light of their own."""

    def __init__(self, name, n, lo, hi, colour=(0.35, 1.0, 0.6), strength=20.0, size=0.05, lights=3, energy=60, seed=0):
        self.lo, self.hi, self.seed = Vector(lo), Vector(hi), seed
        self.mat = glow_mat(name, colour, strength)
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(self.mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)
        self.lights = []
        for i in range(lights):
            d = bpy.data.lights.new(f'{name}L{i}', 'POINT')
            d.energy = energy
            d.color = colour
            d.shadow_soft_size = 0.3
            ob = link(bpy.data.objects.new(f'{name}L{i}', d))
            ob['base'] = energy
            self.lights.append(ob)
        self.size = size

    def pos(self, i, t, swirl=None):
        h = lambda k: hash1(i, self.seed * 19 + k)
        span = self.hi - self.lo
        if swirl:
            cx, cy, cz, r, hgt = swirl
            a = h(1) * math.tau + t * (0.6 + 0.5 * h(2))
            rr = r * (0.6 + 0.6 * h(3))
            return Vector((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.7, cz + hgt * ((h(4) + t * 0.08 * (0.5 + h(5))) % 1.0)))
        return Vector((self.lo.x + span.x * ((h(1) + 0.03 * t * (h(2) - 0.5)) % 1.0) + 0.3 * math.sin(t * (0.5 + h(3)) + h(4) * 6),
                       self.lo.y + span.y * h(5) + 0.3 * math.sin(t * (0.4 + h(6)) + h(7) * 6),
                       self.lo.z + span.z * h(8) + 0.25 * math.sin(t * (0.7 + h(9)) + h(10) * 6)))

    def update(self, t, density=1.0, swirl=None, scale=1.0):
        for i, ob in enumerate(self.obs):
            if hash1(i, self.seed + 31) > density:
                ob.scale = (0, 0, 0)
                continue
            ob.location = self.pos(i, t, swirl)
            r = self.size * scale * (0.5 + hash1(i, self.seed + 7)) * (0.75 + 0.25 * math.sin(t * 3 + i))
            ob.scale = (r, r, r)
        for i, l in enumerate(self.lights):
            l.location = self.pos(i, t, swirl)
            l.data.energy = l['base'] * scale * (0.8 + 0.2 * wobble(t, i + 2, 0.4))
