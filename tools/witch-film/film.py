"""WITCH-FILM (docs/notes/witch-film.md): the Frost Witch's quest ending, "The Annotated Winter", as two short films shot in Blender on the
game's paintings, with the shared stage (`../eidolon-film/stage.py`), Nivra's snow (`../eidolon-film/nivra/ice.py`) and the intro's
paintings given depth (`../intro-film/layers.py`) and moving cloth (`../intro-film/sway.py`). They play in place of the quest battle's two
painted scenes: `witch-winter` before the fight (the Wildwood under her neat frost, the Witch and her book, the wood taking offence and the
Last Reader), `witch-joins` after it (the Reader's book closed in the snow, her new chapter, her banner).

Run (tools/witch-film/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/witch-film/film.py <film> <out dir>
    film     witch-winter | witch-joins
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=4; RESUME=1, CHUNK=60 as the shared kit
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
# (this folder first, then the shared stage, Nivra's kit and the intro's: each has an art.py or a prep.py of its own, and ours must win)
for d in reversed([HERE, os.path.join(HERE, '..', 'eidolon-film'), os.path.join(HERE, '..', 'eidolon-film', 'nivra'), os.path.join(HERE, '..', 'intro-film')]):
    sys.path.insert(0, d)
import bpy
from mathutils import Vector
from art import art, size  # (first: it adds the Witch's paintings to the shared prep)
from stage import (FPS, Embers, aim, box, camera, card_mat, clamp, ease, hash1, lerp, lerpv, light, link, new_mat, plane, render_frame,
                   reset, seg, set_emit, tick_volume, volume_box, volume_mat, wobble)
from ice import Snow
from layers import band, blob, nearest, relief
from sway import Figure, cloth_mask

FILM, OUT = sys.argv[-2], sys.argv[-1]
NIGHT = (0.006, 0.01, 0.02)


def winter(fog=0.006, colour=NIGHT):
    sc = reset(world_colour=colour, fog=fog * 0.5, fog_colour=(0.6, 0.7, 0.88), fog_aniso=0.4)
    sc.eevee.use_shadows = True
    # (finer fog tiles, as Nivra's films take: the shared coarse ones draw a grid of dots across the dark at few samples)
    sc.eevee.volumetric_tile_size = os.environ.get('VTILE', '4')
    sc.eevee.volumetric_samples = int(os.environ.get('VSAMPLES', '48'))
    return sc


def glide(t, secs):
    """A slow, even move with a soft start and stop."""
    k = clamp(t / secs)
    return k * k * (3 - 2 * k) * 0.4 + k * 0.6


def moon(loc=(-12, -6, 20), energy=3.5, colour=(0.62, 0.78, 1.0), look=(0, 10, 0)):
    sun = bpy.data.lights.new('moon', 'SUN')
    sun.energy = energy
    sun.color = colour
    sun.angle = math.radians(2)
    ob = link(bpy.data.objects.new('moon', sun))
    ob.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return ob


def wood_depth(u, v):
    """The Wildwood painting's depths (u from the left, v from the top): the dusk sky and the far hills through the gap in the trees, the
    path running away down the middle, the great oak overhanging at the right, the trees and the lantern on the left, roots at the foot."""
    base = band(v, [(0.0, 70), (0.22, 55), (0.3, 34), (0.45, 22), (0.62, 13), (0.8, 8.5), (1.0, 6.0)])
    return nearest(base, [blob(u, v, 0.78, 0.42, 0.24, 0.4, 9.5, 0.45), blob(u, v, 0.95, 0.2, 0.12, 0.25, 8.0, 0.5),
                          blob(u, v, 0.12, 0.42, 0.14, 0.34, 11.0, 0.45), blob(u, v, 0.1, 0.74, 0.1, 0.12, 7.0, 0.5),
                          blob(u, v, 0.5, 0.36, 0.1, 0.08, 30, 0.6)])


def snow_ground(name, w, d, loc, colour=(0.62, 0.7, 0.85)):
    """Snow lying on the floor of the wood: a pale, rough sheet with a soft drifted relief, fading out towards its edges so it melts
    into the painting's own ground behind it."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Emission Color'].default_value = (*colour, 1)
    p.inputs['Emission Strength'].default_value = 0.04
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 1.4
    nz.inputs['Detail'].default_value = 6
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (2 / w, 0, 2 / d)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    gr = nt.nodes.new('ShaderNodeTexGradient')
    gr.gradient_type = 'SPHERICAL'
    nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    al = nt.nodes.new('ShaderNodeMath')
    al.operation = 'MULTIPLY'
    al.use_clamp = True
    al.inputs[1].default_value = 2.2
    nt.links.new(gr.outputs['Fac'], al.inputs[0])
    nt.links.new(al.outputs[0], p.inputs['Alpha'])
    ob = plane(name, w, d, m)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = loc
    return ob


def notes_mat(name, key, strength=3.0, colour=(0.7, 0.86, 1.0)):
    """The frost's handwriting as a glowing card that writes itself on from the left (`reveal`, 0 to 1.2) and fades (`fade`)."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    out = nt.nodes['Material Output']
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.abspath(art(key)), check_existing=True)
    img.extension = 'CLIP'
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs[0])
    rev = nt.nodes.new('ShaderNodeValue')
    rev.name = 'reveal'
    fade = nt.nodes.new('ShaderNodeValue')
    fade.name = 'fade'
    fade.outputs[0].default_value = 1.0
    d = nt.nodes.new('ShaderNodeMath')
    d.operation = 'SUBTRACT'
    nt.links.new(rev.outputs[0], d.inputs[0])
    nt.links.new(sep.outputs['X'], d.inputs[1])
    k = nt.nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    k.use_clamp = True
    k.inputs[1].default_value = 9.0
    nt.links.new(d.outputs[0], k.inputs[0])
    a1 = nt.nodes.new('ShaderNodeMath')
    a1.operation = 'MULTIPLY'
    nt.links.new(img.outputs['Alpha'], a1.inputs[0])
    nt.links.new(k.outputs[0], a1.inputs[1])
    a2 = nt.nodes.new('ShaderNodeMath')
    a2.operation = 'MULTIPLY'
    nt.links.new(a1.outputs[0], a2.inputs[0])
    nt.links.new(fade.outputs[0], a2.inputs[1])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1)
    em.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(a2.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m


class Note:
    """A line of the frost's handwriting on the wood: a glowing card `w` wide laid against a trunk, written on over `write` seconds from
    `at`. `blow` (seconds) tears it off and away on the wind, turning and fading."""

    def __init__(self, name, key, w, loc, turn=0.0, at=0.0, write=1.6, strength=3.0):
        iw, ih = size(key)
        self.m = notes_mat(name, key, strength)
        self.ob = plane(name, w, w * ih / iw, self.m)
        self.ob.visible_shadow = False
        self.loc, self.turn, self.t0, self.write = Vector(loc), turn, at, write
        self.ob.location = loc
        self.ob.rotation_euler = (0, 0, turn)

    def update(self, t, blow=None, wind=(1.0, -0.4, 0.5)):
        nt = self.m.node_tree
        nt.nodes['reveal'].outputs[0].default_value = clamp((t - self.t0) / self.write) * 1.15
        if blow is not None and t > blow:
            k = t - blow
            self.ob.location = self.loc + Vector(wind) * (k * 4 + k * k * 3)
            self.ob.rotation_euler = (k * 2.4, k * 1.3, self.turn + k * 3.2)
            nt.nodes['fade'].outputs[0].default_value = clamp(1 - k / 1.3)
        else:
            self.ob.location = self.loc
            self.ob.rotation_euler = (0, 0, self.turn)
            nt.nodes['fade'].outputs[0].default_value = 1.0


def tone(name, colour, rough=0.6, glow=0.0):
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = rough
    if glow:
        p.inputs['Emission Color'].default_value = (*colour, 1)
        p.inputs['Emission Strength'].default_value = glow
    return m


def book(name, loc, w=0.9, d=0.62, th=0.16, cover=(0.08, 0.16, 0.07), turn=0.0, tilt=0.0):
    """A closed book, modelled: two boards, a spine and a block of pages between, the boards' edges a little proud of the pages; brass
    corners. Returns its parts' parent (an empty) so the whole can be laid down, turned or lifted."""
    root = link(bpy.data.objects.new(name, None))
    root.location = loc
    root.rotation_euler = (tilt, 0, turn)
    cm = tone(name + '_cover', cover, rough=0.55)
    pm = tone(name + '_pages', (0.78, 0.72, 0.58), rough=0.9)
    bm = tone(name + '_brass', (0.55, 0.42, 0.16), rough=0.3)
    parts = [box(name + '_lo', (w, d, th * 0.16), (0, 0, -th * 0.42), cm), box(name + '_hi', (w, d, th * 0.16), (0, 0, th * 0.42), cm),
             box(name + '_pg', (w * 0.95, d * 0.94, th * 0.7), (0.0, 0.01, 0), pm), box(name + '_sp', (th * 0.18, d, th), (-w / 2, 0, 0), cm)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box(f'{name}_c{sx}{sy}', (0.09, 0.09, th * 1.02), (sx * (w / 2 - 0.04), sy * (d / 2 - 0.04), 0), bm))
    for p in parts:
        p.parent = root
    return root


def leaf_mat(name):
    """The wood's leaves on the wind: autumn browns and the moss's green, a little glow so they read in the dark."""
    return tone(name, (0.32, 0.2, 0.06), rough=0.7, glow=0.6)


class Leaves(Embers):
    """Leaves torn off and blown across the shot: the shared embers' paths, flattened and tumbling, driven sideways by `gust`."""

    def __init__(self, name, n, lo, hi, seed=0):
        super().__init__(name, n, lo, hi, size=0.06, colour=(0.28, 0.2, 0.07), strength=0.25, speed=0.7, seed=seed)

    def update(self, t, gust=0.0, density=1.0):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 7 + k)
            if h(9) > density or gust <= 0.01:
                ob.scale = (0, 0, 0)
                continue
            life = (h(2) + t * (0.4 + h(1)) * (0.6 + gust)) % 1.0
            x = self.lo.x + span.x * ((h(3) + life * 1.4 * gust) % 1.0)
            y = self.lo.y + span.y * h(6)
            z = self.lo.z + span.z * (h(4) + 0.3 * math.sin(t * 2 + i)) % span.z if span.z else self.lo.z
            ob.location = (x, y, self.lo.z + (z - self.lo.z) % max(0.01, span.z))
            r = self.size * (0.6 + h(7))
            ob.scale = (r, r * 0.15, r * 0.7)
            ob.rotation_euler = (t * (3 + h(10) * 4), t * (2 + h(11) * 3), h(12) * 6)


# ======================================================================================================================================
# witch-winter: before the fight
# ======================================================================================================================================

WOOD_EYE = (0.0, 0.0, 0.0)
# (laid on the trunks as the painting has them: the great oak at the right, the trees at the left; a line on the path's far bend)
# (none in the middle band, where the title is)
NOTES = [('notes-0', 2.2, (-1.7, 9.6, 2.7), 0.35, 0.3), ('notes-1', 2.2, (1.2, 8.0, -1.7), -0.4, 1.1), ('notes-2', 1.7, (-0.4, 15.0, -2.4), 0.0, 1.9),
         ('notes-3', 2.0, (1.3, 7.6, 2.0), -0.3, 2.7)]


def wood(t, sc):
    """Winter 1 (5.5 s): the heart of the Wildwood at night under a thin frost. The painting given its depths, the camera gliding in
    along the path; snow at every depth; mist lying low between the trunks; and on the trunks the frost's handwriting, neat lines of it,
    writing itself on one after another, glowing ice-blue."""
    winter(fog=0.008)
    relief('wood', 'witch-wood', WOOD_EYE, lens=28, cover=1.15, emit=1.0, tint=(0.95, 1.0, 1.12), depth=wood_depth)
    moon(energy=2.5)
    lan = light('lantern', loc=(-1.8, 6.2, -1.4), energy=60, colour=(1.0, 0.62, 0.3), radius=0.2)
    notes = [Note(f'n{i}', k, w, loc, turn, at, strength=5.0) for i, (k, w, loc, turn, at) in enumerate(NOTES)]
    near = Snow('snear', 50, (-2.5, 2.0, -2.5), (2.5, 4.5, 3), size=0.012, speed=0.45, wind=(0.2, 0.0), seed=1, strength=1.1)
    mid = Snow('smid', 140, (-6, 4.5, -3), (6, 16, 6), size=0.03, speed=0.5, wind=(0.25, 0.0), seed=2, strength=1.5)
    haze = volume_box('haze', (24, 26, 2.2), (0, 14, -3.4), volume_mat('haze', 'fog', density=0.18, colour=(0.7, 0.8, 0.95), scale=1.0, rise=0.02))
    cam = camera(lens=28, fstop=2.8, focus=9)

    def at(t):
        k = glide(t, 5.5)
        aim(cam, lerpv((0.0, 0.0, 0.2), (0.15, 2.6, -0.3), k), lerpv((0.0, 20, 0.6), (0.3, 20, 0.2), k))
        cam.data.dof.focus_distance = lerp(9.0, 6.5, k)
        for n in notes:
            n.update(t)
        lan.data.energy = 60 * (0.85 + 0.15 * wobble(t, 3, 2.0))
        near.update(t)
        mid.update(t)
        tick_volume(haze.data.materials[0], t, rise=0.0, drift=(0.06, 0.0))
    return at, 5.5


def witch_figure(h, loc, emit=0.45):
    # (her lace cape and long sleeves stir; the gown and the hand with the book stay still)
    mask = cloth_mask('witch', hues=((120, 175, 0, 150),), areas=((0.15, 0.55, 0.16, 0.4), (0.85, 0.6, 0.16, 0.38)), blur=0.04)
    return Figure('witch', 'witch', h, loc, emit=emit, tint=(0.95, 0.98, 1.06), mask=mask, pin=0.25, amp=0.05, wind=0.6, rate=0.3, breath=0.003)


def witch(t, sc):
    """Winter 2 (6 s): the Witch in the wood with her annotated book. She stands on the snow among the trunks, the wood soft behind her;
    her book glows ice-blue, motes of frost lift off its pages and lines of her handwriting rise out of it and drift away into the trees.
    The camera eases in and round her a little. Her words, with her face."""
    winter(fog=0.0)
    relief('wood', 'witch-wood', (0, -2.0, 0.0), lens=28, cover=1.3, emit=0.7, tint=(0.8, 0.9, 1.12), depth=wood_depth, scale=1.2)
    snow_ground('ground', 9, 7, (0, 4.6, -1.8), colour=(0.42, 0.5, 0.64))
    fig = witch_figure(3.4, (0.0, 4.2, -1.8))
    moon(energy=2.8, loc=(10, -6, 16))
    book_at = fig.at(0.79, 0.32)
    glow = light('bookglow', loc=(book_at.x - 0.15, book_at.y - 0.4, book_at.z), energy=40, colour=(0.55, 0.75, 1.0), radius=0.15)
    rim = light('rim', kind='AREA', loc=(-2.5, 7.5, 1.5), energy=300, colour=(0.5, 0.65, 1.0), size=3, look=(0, 4.2, 0))
    motes = Embers('motes', 40, (book_at.x - 0.3, book_at.y - 0.2, book_at.z), (book_at.x + 0.3, book_at.y + 0.1, book_at.z + 2.2), size=0.014,
                   colour=(0.6, 0.8, 1.0), strength=30, speed=0.35, seed=4)
    rise = [Note(f'r{i}', f'notes-{i}', 0.9, (book_at.x + 0.2, book_at.y - 0.1, book_at.z + 0.2), 0.0, 0.6 + i * 1.3, write=0.8, strength=3.0)
            for i in range(3)]
    snow = Snow('snow', 120, (-3, 1.0, -1.8), (3, 9, 3.5), size=0.022, speed=0.4, wind=(0.15, 0.0), seed=3, strength=1.2)
    haze = volume_box('haze', (20, 14, 1.4), (0, 9, -1.6), volume_mat('haze', 'fog', density=0.2, colour=(0.7, 0.8, 0.95), scale=1.2, rise=0.02))
    cam = camera(lens=32, fstop=2.2, focus=7)

    def at(t):
        k = glide(t, 6.0)
        aim(cam, lerpv((-0.8, -3.2, 0.0), (-0.3, -1.2, 0.5), k), lerpv((0.0, 4.2, -0.1), (0.25, 4.2, 0.35), k))
        cam.data.dof.focus_distance = (Vector(cam.location) - Vector((0, 4.2, 0))).length
        fig.update(t)
        glow.data.energy = 40 * (0.8 + 0.2 * wobble(t, 7, 1.5)) * (0.6 + 0.4 * seg(t, 0.0, 1.0))
        motes.update(t)
        for i, n in enumerate(rise):
            # (each line rises from the page, writes itself on as it goes, and drifts off into the trees)
            k2 = clamp((t - n.t0) / 3.6)
            n.update(t)
            n.ob.location = (book_at.x + 0.25 + k2 * (1.2 - i * 1.1), book_at.y - 0.15 + k2 * 1.6, book_at.z + 0.25 + k2 * 1.9)
            n.ob.rotation_euler = (0, 0, 0.3 * math.sin(t + i))
            n.ob.scale = (0.5 + k2 * 0.6,) * 3
            n.m.node_tree.nodes['fade'].outputs[0].default_value = clamp(k2 * 6) * clamp((1 - k2) * 2.5)
        snow.update(t)
        tick_volume(haze.data.materials[0], t, rise=0.0, drift=(0.05, 0.0))
    return at, 6.0


READER_HIT = 2.6


def reader(t, sc):
    """Winter 3 (6 s): the wood takes offence. Low between the trunks the mist thickens and the wood creaks; the Witch's notes on the bark
    are torn off on a gust, leaves with them; and out of the dark the Last Reader rises to his height, his staff's lamp and his eyes
    catching, the book at his belt. A hit as he is lit; the camera low, pushing in, shaken. His name, then his line."""
    winter(fog=0.0, colour=(0.004, 0.007, 0.012))
    relief('wood', 'witch-wood', (0, -2.0, 0.0), lens=28, cover=1.3, emit=0.5, tint=(0.6, 0.78, 1.0), depth=wood_depth, scale=1.2)
    snow_ground('ground', 10, 7, (0, 5.0, -1.8), colour=(0.45, 0.52, 0.65))
    rd = Figure('reader', 'reader', 4.6, (0.2, 5.5, -1.8), emit=0.15, tint=(0.9, 0.95, 1.0), mask=cloth_mask('reader', hues=((30, 75, 60, 40),), blur=0.05),
                pin=0.2, amp=0.06, wind=1.0, rate=0.5, breath=0.004)
    moon(energy=2.2, loc=(-10, -4, 14))
    # (the light that finds him: green from below and the side, as the wood's own; the lamp on his staff)
    up = light('uplight', kind='AREA', loc=(0.2, 3.6, -1.5), energy=0, colour=(0.45, 1.0, 0.45), size=2.5, look=(0.2, 5.5, 1.2))
    lamp_at = rd.at(0.79, 0.08)
    lamp = light('lamp', loc=(lamp_at.x, lamp_at.y - 0.3, lamp_at.z), energy=0, colour=(1.0, 0.6, 0.25), radius=0.12)
    notes = [Note('n0', 'notes-1', 1.4, (-1.8, 6.5, 0.6), 0.3, -9), Note('n1', 'notes-3', 1.2, (1.9, 6.8, 1.4), -0.3, -9),
             Note('n2', 'notes-0', 1.0, (-1.2, 4.8, -0.6), 0.2, -9)]
    leaves = Leaves('leaves', 60, (-4, 1.5, -1.6), (4, 7, 3.0), seed=5)
    snow = Snow('snow', 100, (-3, 1.0, -1.8), (3, 9, 4), size=0.022, speed=0.45, wind=(0.35, 0.0), seed=6, strength=1.0)
    fogm = volume_mat('fogr', 'fog', density=0.5, colour=(0.6, 0.72, 0.85), scale=1.1, rise=0.05)
    fog = volume_box('fog', (16, 6, 3.0), (0, 6.5, -1.0), fogm)
    cam = camera(lens=26, fstop=2.8, focus=6.5)

    def at(t):
        hit = seg(t, READER_HIT, READER_HIT + 0.5)
        k = glide(t, 6.0)
        shake = 0.05 * math.exp(-max(0.0, t - READER_HIT) / 0.5) * (t > READER_HIT)
        base = lerpv((0.0, -1.0, -1.35), (0.05, 1.4, -1.2), k)
        aim(cam, (base[0] + shake * wobble(t, 1, 30), base[1], base[2] + shake * wobble(t, 2, 30)),
            lerpv((0.0, 6, 0.4), (0.15, 6, 1.6), ease(seg(t, 1.6, 5.0))))
        # (he rises out of the mist as it parts)
        rd.ob.location.z = -1.8 - 1.6 * (1 - ease(seg(t, 0.4, READER_HIT + 0.2)))
        rd.update(t, gust=0.5 + 1.5 * hit)
        set_emit(rd.mat, 0.16 + 0.3 * hit)
        up.data.energy = 900 * hit * (0.85 + 0.15 * wobble(t, 4, 3))
        lamp.data.energy = 120 * hit * (0.8 + 0.2 * wobble(t, 9, 6))
        lamp.location = (rd.at(0.79, 0.08).x, rd.at(0.79, 0.08).y - 0.3, rd.at(0.79, 0.08).z)
        fogm.node_tree.nodes['thick'].inputs[1].default_value = 0.5 * (1 - 0.6 * hit)
        tick_volume(fogm, t, rise=0.05, drift=(0.15 + 0.5 * hit, 0.0))
        for i, n in enumerate(notes):
            n.update(t, blow=1.3 + i * 0.35)
        leaves.update(t, gust=seg(t, 1.1, 1.8) * (1 - 0.4 * seg(t, 4.5, 6)))
        snow.update(t, swirl=0.4 * hit)
    return at, 6.5


# ======================================================================================================================================
# witch-joins: after the fight
# ======================================================================================================================================

def closed(t, sc):
    """Joins 1 (5.5 s): not the end. Dawn's first grey in the wood; where the Last Reader stood his book lies closed on the snow, and
    frost writes across its green boards in her neat hand; snow settling. The camera sinks slowly towards it."""
    winter(fog=0.008, colour=(0.01, 0.014, 0.024))
    relief('wood', 'witch-wood', (0, -2.0, 0.0), lens=28, cover=1.3, emit=0.5, tint=(0.85, 0.92, 1.1), depth=wood_depth, scale=1.2)
    snow_ground('ground', 5, 4, (0, 3.4, -1.8), colour=(0.72, 0.78, 0.9))
    bk = book('rbook', (0.1, 3.2, -1.72), w=1.0, d=0.7, th=0.18, cover=(0.06, 0.14, 0.05), turn=0.35)
    moon(energy=2.0, loc=(8, -8, 10), colour=(0.8, 0.85, 1.0))
    light('dawn', kind='AREA', loc=(0, 20, 6), energy=1200, colour=(0.95, 0.78, 0.65), size=12, look=(0, 3, -1.8))
    nt = Note('cover', 'notes-2', 0.85, (0.08, 3.2, -1.615), 0.0, 1.0, write=2.4, strength=2.4)
    nt.ob.rotation_euler = (math.radians(-90), 0, 0.35)
    nt.ob.parent = None
    glow = light('frostglow', loc=(0.1, 3.0, -1.2), energy=0, colour=(0.6, 0.8, 1.0), radius=0.2)
    snow = Snow('snow', 120, (-3, 0.5, -1.8), (3, 8, 3.0), size=0.02, speed=0.25, wind=(0.08, 0.0), seed=7, strength=1.2)
    haze = volume_box('haze', (20, 14, 1.2), (0, 9, -1.6), volume_mat('haze', 'fog', density=0.15, colour=(0.75, 0.82, 0.95), scale=1.2, rise=0.02))
    cam = camera(lens=35, fstop=2.0, focus=4.0)

    def at(t):
        k = glide(t, 5.5)
        aim(cam, lerpv((0.0, -1.2, 0.6), (0.05, 1.2, -0.6), k), lerpv((0.0, 6.0, -0.4), (0.1, 3.2, -1.7), ease(k)))
        cam.data.dof.focus_distance = (Vector(cam.location) - Vector((0.1, 3.2, -1.7))).length
        nt.update(t)
        nt.ob.rotation_euler = (math.radians(-90), 0, 0.35)
        glow.data.energy = 25 * seg(t, 1.0, 2.5)
        snow.update(t)
        tick_volume(haze.data.materials[0], t, rise=0.0, drift=(0.04, 0.0))
    return at, 5.5


def study(t, sc):
    """Joins 2 (5 s): the Witch, close. Her book open and glowing in her hand, frost motes rising, her cape stirring; the camera eases in
    on her face as she decides on the keep."""
    winter(fog=0.0, colour=(0.01, 0.014, 0.024))
    relief('wood', 'witch-wood', (0, -2.0, 0.0), lens=28, cover=1.3, emit=0.45, tint=(0.8, 0.88, 1.1), depth=wood_depth, scale=1.2)
    fig = witch_figure(3.4, (0.0, 4.2, -1.8), emit=0.5)
    moon(energy=2.4, loc=(10, -6, 14), colour=(0.8, 0.85, 1.0))
    light('dawn', kind='AREA', loc=(-6, 14, 4), energy=900, colour=(0.95, 0.78, 0.65), size=8, look=(0, 4.2, 0.5))
    book_at = fig.at(0.79, 0.32)
    glow = light('bookglow', loc=(book_at.x - 0.15, book_at.y - 0.4, book_at.z), energy=50, colour=(0.55, 0.75, 1.0), radius=0.15)
    motes = Embers('motes', 40, (book_at.x - 0.3, book_at.y - 0.2, book_at.z), (book_at.x + 0.3, book_at.y + 0.1, book_at.z + 1.8), size=0.012,
                   colour=(0.6, 0.8, 1.0), strength=30, speed=0.3, seed=8)
    snow = Snow('snow', 90, (-2, 2.0, -1.8), (2, 7, 3.5), size=0.018, speed=0.3, wind=(0.1, 0.0), seed=9, strength=1.2)
    cam = camera(lens=50, fstop=5.6, focus=4.0)

    def at(t):
        k = glide(t, 5.0)
        aim(cam, lerpv((0.35, 0.0, 0.7), (0.15, 1.1, 1.05), k), lerpv((0.15, 4.2, 0.55), (0.0, 4.2, 1.1), k))
        cam.data.dof.focus_distance = (Vector(cam.location) - Vector((0, 4.2, 1.0))).length
        fig.update(t)
        glow.data.energy = 50 * (0.8 + 0.2 * wobble(t, 7, 1.5))
        motes.update(t)
        snow.update(t)
    return at, 5.0


def banner(t, sc):
    """Joins 3 (5.5 s): her banner. Her own frozen terrace, the snowflake banner hanging in the arch, snow drifting through; she stands on
    its carpet; the camera rises and draws back to show it whole. "The Frost Witch joins your banner."""
    winter(fog=0.004, colour=(0.02, 0.025, 0.04))
    iw, ih = size('witch-hall')
    hm, _ = card_mat('hall', art('witch-hall'), emit=0.75, alpha=False, tint=(0.92, 0.96, 1.05))
    hall = plane('hall', 16, 16 * ih / iw, hm)
    hall.location = (0, 14, 3.4)
    hall.visible_shadow = False
    fig = witch_figure(2.6, (1.6, 10.0, -6.6), emit=0.55)
    light('sun', kind='AREA', loc=(-3, 6, -2), energy=500, colour=(1.0, 0.85, 0.75), size=6, look=(1.6, 10, -5.5))
    near = Snow('snear', 60, (-2, 1.0, -4), (2, 4, 3), size=0.02, speed=0.35, wind=(0.15, 0.0), seed=10, strength=1.3)
    mid = Snow('smid', 120, (-6, 4, -7), (6, 12, 8), size=0.03, speed=0.4, wind=(0.2, 0.0), seed=11, strength=1.6)
    cam = camera(lens=32, fstop=4.0, focus=10)

    def at(t):
        k = glide(t, 5.5)
        aim(cam, lerpv((1.3, 5.2, -5.6), (0.8, -0.5, -3.4), k), lerpv((1.6, 10.0, -5.6), (2.0, 12, -3.2), k))
        cam.data.dof.focus_distance = (Vector(cam.location) - Vector((1.6, 10.0, -5.4))).length
        fig.update(t, gust=0.6)
        near.update(t)
        mid.update(t)
    return at, 5.5


SECONDS = {'wood': 5.5, 'witch': 6.0, 'reader': 6.5, 'closed': 5.5, 'study': 5.0, 'banner': 5.5}
FILMS = {'witch-winter': [wood, witch, reader], 'witch-joins': [closed, study, banner]}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    start = done = 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        todo = [i for i in range(n) if not ((only and start + i not in only) or (not only and i % step))
                and not (os.environ.get('RESUME') and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not todo:
            start += n
            continue
        at, _ = shot(0, None)
        for i in todo:
            f = start + i
            at(i / FPS)
            render_frame(os.path.join(out, f'f{f:04d}.png'))
            print('frame', f, flush=True)
            done += 1
            if chunk and done >= chunk:
                print('chunk done', flush=True)
                sys.exit(3)
        start += n
    print('frames', start)


main()
