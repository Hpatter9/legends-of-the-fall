"""MERGE-FLAIR: the effects a hero's merge reaction plays (docs/notes/thumb-hud.md, src/mergeFlairRules.ts), staged in Blender.

Run: python3 tools/blender-fx/merge/merge.py <out dir>          (ONLY=sparks,glint picks some; then pack.py beside it)

Each effect is one strip of FRAMES frames, seen as the fight sees a hero (a little from above), with the hero's feet at the middle of
the frame's width and FEET of the way down, and a hero standing HERO units tall. Nothing here is a modelled object: light, rings,
sparks, streaks, puffs, leaves and glyphs only (the pipeline's rule). Rendered at twice the kept size, see-through, to
<out>/<fx>/NNN.png; pack.py shrinks them and packs the atlas.
"""
import math, os, random, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
from askel import ease, glow, mat, mth, out3, ramp, seg, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL = 96          # kept px a frame, square
PX = 32            # kept px a unit
FEET = 0.8         # the feet's place down the frame
HERO = 1.6         # a hero's height (units)
FRAMES = 10
TILT = 22          # the camera's tilt down (degrees)

WHITE = (1.0, 0.98, 0.92, 1)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '16'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 1
    sc.cycles.transparent_max_bounces = 48
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = round(CELL * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = CELL / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    rx = math.radians(90 - TILT)
    ob.rotation_euler = (rx, 0, 0)
    # (the frame's middle is (FEET - 0.5) of its height above the feet, in the camera's up)
    up = (FEET - 0.5) * CELL / PX
    d = 30
    ob.location = (0, -d * math.sin(rx) + up * math.sin(math.radians(TILT)), d * math.cos(rx) + up * math.cos(math.radians(TILT)))
    sc.camera = ob
    return sc


def lit(colour, strength=1.6):
    """A glowing colour; returns the material and its see-through value node."""
    m, nt = mat('lit')
    v = value(nt, 1.0)
    glow(nt, colour, v, strength)
    return m, v


def soft(colour, strength=1.4, edge=0.5):
    """A glowing ball seen as light: bright where it faces the camera, gone at its rim."""
    m, nt = mat('soft')
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = edge
    v = value(nt, 1.0)
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), 2.0)
    glow(nt, colour, mth(nt, 'MULTIPLY', face, v), strength)
    return m, v


def puff(colour):
    """Smoke or dust: a soft, torn, flat-coloured puff (painted, not light)."""
    m, nt = mat('puff')
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 3.0
    v = value(nt, 1.0)
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), 1.5)
    torn = mth(nt, 'MULTIPLY', face, mth(nt, 'MULTIPLY', noise.outputs['Fac'], 1.8))
    col = ramp(nt, noise.outputs['Fac'], [(0.3, tuple(c * 0.7 for c in colour[:3]) + (1,)), (0.7, colour)])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', torn, v), 1.0)
    return m, v


def add(kind, m, **kw):
    if kind == 'ico':
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=kw.get('sub', 2), radius=1)
    elif kind == 'ring':
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('w', 0.04), major_segments=64, minor_segments=6)
    elif kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=1, depth=1)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=1, radius2=0, depth=1)
    elif kind == 'plane':
        bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.data.materials.append(m)
    return o


class Bit:
    """A piece of an effect: its object, its see-through value, and `at(t)` (t 0 to 1 through the strip) giving its place, size, turn
    and how solid it is."""

    def __init__(self, obj, v, at):
        self.obj, self.v, self.at = obj, v, at

    def step(self, t):
        loc, size, rot, a = self.at(t)
        self.obj.location = loc
        self.obj.scale = size if isinstance(size, tuple) else (size, size, size)
        self.obj.rotation_euler = rot
        self.v.outputs[0].default_value = max(0.0, min(1.0, a))
        self.obj.hide_render = a <= 0.003


def fade(t, a=0.0, inn=0.12, out=0.6):
    """Up from `a` over `inn`, held, down from `out` to the end."""
    if t < a:
        return 0.0
    if t < a + inn:
        return (t - a) / inn
    return 1.0 if t < out else max(0.0, 1 - (t - out) / (1 - out))


def zig(p0, p1, n, jag, r):
    """A jagged line from p0 to p1 in n steps (for lightning)."""
    pts = []
    for i in range(n + 1):
        k = i / n
        p = [p0[j] + (p1[j] - p0[j]) * k for j in range(3)]
        if 0 < i < n:
            p[0] += r.uniform(-jag, jag)
            p[1] += r.uniform(-jag * 0.3, jag * 0.3)
            p[2] += r.uniform(-jag * 0.4, jag * 0.4)
        pts.append(p)
    return pts


def bolt_obj(m, pts, width):
    cu = bpy.data.curves.new('bolt', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 1
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], q[2], 1)
    o = bpy.data.objects.new('bolt', cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def glyph_image(path, size=256, n=8, seed=3):
    """A row of n rune glyphs, white on black (the mages' runes)."""
    from PIL import Image, ImageDraw
    r = random.Random(seed)
    im = Image.new('L', (size * n, size), 0)
    d = ImageDraw.Draw(im)
    for g in range(n):
        ox = g * size
        c = size / 2
        d.ellipse((ox + 30, 30, ox + size - 30, size - 30), outline=255, width=14)
        for _ in range(3):
            a0, a1 = r.uniform(0, 6.28), r.uniform(0, 6.28)
            p0 = (ox + c + math.cos(a0) * 70, c + math.sin(a0) * 70)
            p1 = (ox + c + math.cos(a1) * 70, c + math.sin(a1) * 70)
            d.line((p0, (ox + c, c), p1), fill=255, width=14)
    im.save(path)
    return path


def glyph_mat(path, index, n, colour):
    m, nt = mat('glyph')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / n, 1, 1)
    mp.inputs['Location'].default_value = (index / n, 0, 0)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path)
    nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
    v = value(nt, 1.0)
    glow(nt, colour, mth(nt, 'MULTIPLY', img.outputs['Color'], v), 2.0)
    return m, v


# ---- the effects: each builds its bits and returns a step(t) ---------------------------------------------------------------------------

UP = (math.radians(90), 0, 0)      # a ring stood up to face the camera
FLAT = (0, 0, 0)                   # a ring lying on the ground


def fx_sparks(r):
    """Robots: blue lightning crackling over the body, and sparks spat off it."""
    m, v = lit((0.55, 0.85, 1.0, 1), 1.3)
    core, cv = soft((0.4, 0.7, 1.0, 1), 1.0)
    halo = Bit(add('ico', core, sub=3), cv, lambda t: ((0, 0, 0.85), (0.75 + 0.1 * math.sin(t * 40), 0.4, 0.95), FLAT, 0.16 * fade(t, 0, 0.1, 0.7)))
    sparks = []
    for i in range(12):
        a = r.uniform(0, 6.28)
        sp = r.uniform(0.9, 1.6)
        z0 = r.uniform(0.5, 1.3)
        t0 = r.uniform(0, 0.5)
        sm, sv = own((0.7, 0.9, 1.0, 1), 1.1)
        sparks.append(Bit(add('ico', sm, sub=1), sv, (lambda a, sp, z0, t0: lambda t: (
            (math.cos(a) * sp * max(0, t - t0), 0, z0 + math.sin(a) * sp * max(0, t - t0) * 0.8 - 1.2 * max(0, t - t0) ** 2),
            0.035, FLAT, fade(t, t0, 0.05, t0 + 0.3)))(a, sp, z0, t0)))
    arcs = []

    def step(t):
        halo.step(t)
        for s in sparks:
            s.step(t)
        for o in arcs:
            bpy.data.objects.remove(o, do_unlink=True)
        arcs.clear()
        if t < 0.8:
            for k in range(4):
                a = r.uniform(0, 6.28)
                p0 = (math.cos(a) * 0.45, -0.2, 0.3 + r.uniform(0, 1.1))
                p1 = (math.cos(a + 1.8) * 0.5, -0.2, 0.3 + r.uniform(0, 1.2))
                arcs.append(bolt_obj(m, zig(p0, p1, 6, 0.18, r), 0.018))
            v.outputs[0].default_value = 1.0 if t < 0.6 else 1 - (t - 0.6) / 0.2
    return step


def own(colour, strength=1.8, kind='lit'):
    return (lit if kind == 'lit' else soft)(colour, strength)


def fx_glint(r):
    """Warriors: a four-pointed glint of steel flashing at the raised blade, and a gold ring round the feet."""
    bits = []
    for k, (sx, sz) in enumerate([(0.06, 0.62), (0.62, 0.06), (0.04, 0.34), (0.34, 0.04)]):
        m, v = own((1.0, 0.95, 0.75, 1), 1.1)
        rot = (0, math.radians(45 if k >= 2 else 0), 0)
        bits.append(Bit(add('ico', m, sub=2), v, (lambda sx, sz, rot: lambda t: (
            (0.32, -0.3, 1.55), (sx * (0.3 + 1.4 * math.sin(math.pi * min(1, t / 0.55))), 0.05, sz * (0.3 + 1.4 * math.sin(math.pi * min(1, t / 0.55)))),
            (0, rot[1] + t * 0.8, 0), fade(t, 0.05, 0.08, 0.5)))(sx, sz, rot)))
    m, v = own((1.0, 0.82, 0.32, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0.32, -0.3, 1.55), 0.18 + 0.12 * math.sin(math.pi * min(1, t / 0.55)), FLAT, 0.8 * fade(t, 0.05, 0.08, 0.45))))
    m, v = own((1.0, 0.8, 0.3, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.03), v, lambda t: ((0, 0, 0.02), (0.3 + 0.7 * out3(t), 0.3 + 0.7 * out3(t), 1), FLAT, fade(t, 0, 0.1, 0.4))))
    return lambda t: [b.step(t) for b in bits]


def fx_flex(r):
    """Brawlers: power lines bursting off the body, a hot core, and a ring of force at the feet."""
    bits = []
    for i in range(12):
        a = (i / 12) * 6.28 + r.uniform(-0.15, 0.15)
        m, v = own((1.0, 0.7 + r.uniform(0, 0.2), 0.25, 1), 2.2)
        bits.append(Bit(add('cyl', m), v, (lambda a: lambda t: (
            (math.cos(a) * (0.45 + 0.6 * out3(t)), -0.2, 0.85 + math.sin(a) * (0.45 + 0.6 * out3(t))),
            (0.022, 0.022, 0.12 + 0.3 * math.sin(math.pi * min(1, t / 0.7))), (0, -a + math.pi / 2, 0), fade(t, 0.02, 0.08, 0.45)))(a)))
    m, v = own((1.0, 0.75, 0.3, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0, 0, 0.85), (0.6 + 0.3 * out3(t), 0.3, 0.75 + 0.3 * out3(t)), FLAT, 0.18 * fade(t, 0, 0.08, 0.35))))
    m, v = own((1.0, 0.62, 0.2, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.05), v, lambda t: ((0, 0, 0.02), (0.3 + 0.9 * out3(t), 0.3 + 0.9 * out3(t), 1), FLAT, fade(t, 0.05, 0.08, 0.35))))
    return lambda t: [b.step(t) for b in bits]


def fx_runes(r, path):
    """Mages: eight rune glyphs wheeling round the body as they rise, and a violet ring on the ground."""
    bits = []
    for i in range(8):
        m, v = glyph_mat(path, i, 8, (0.78, 0.55, 1.0, 1))
        a0 = i / 8 * 6.28
        bits.append(Bit(add('plane', m), v, (lambda a0, i: lambda t: (
            (math.cos(a0 + t * 3.2) * 0.62, math.sin(a0 + t * 3.2) * 0.62, 0.15 + t * 1.3 + (i % 2) * 0.12),
            0.26, UP, fade(t, i * 0.03, 0.12, 0.62) * (0.45 + 0.55 * max(0, -math.sin(a0 + t * 3.2)))))(a0, i)))
    m, v = own((0.7, 0.45, 1.0, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.03), v, lambda t: ((0, 0, 0.02), (0.62, 0.62, 1), (0, 0, t * 2), fade(t, 0, 0.1, 0.6))))
    m, v = own((0.6, 0.4, 1.0, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0, 0, 0.8), (0.55, 0.4, 0.9), FLAT, 0.12 * fade(t, 0, 0.15, 0.55))))
    return lambda t: [b.step(t) for b in bits]


def burst_at(bits, colour, centre, t0, n, reach, size=0.035):
    for i in range(n):
        a = i / n * 6.28
        m, v = own(colour, 2.4)
        bits.append(Bit(add('ico', m, sub=1), v, (lambda a: lambda t: (
            (centre[0] + math.cos(a) * reach * out3(seg(t, t0, 1)), centre[1], centre[2] + math.sin(a) * reach * out3(seg(t, t0, 1)) - 0.3 * seg(t, t0, 1) ** 2),
            size, FLAT, fade(t, t0, 0.04, t0 + 0.3)))(a)))


def fx_skyshot(r):
    """Archers: a streak of light shot up into the sky, bursting into a star of sparks."""
    bits = []
    m, v = own((1.0, 0.92, 0.6, 1), 1.1)
    bits.append(Bit(add('cyl', m), v, lambda t: ((0.15, -0.2, 1.3 + 0.8 * out3(seg(t, 0, 0.35))), (0.025, 0.025, 0.22), FLAT, fade(t, 0, 0.05, 0.33))))
    m, v = own((1.0, 0.85, 0.4, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0.15, -0.2, 2.1), 0.08 + 0.22 * out3(seg(t, 0.33, 0.6)), FLAT, fade(t, 0.33, 0.04, 0.5))))
    burst_at(bits, (1.0, 0.88, 0.45, 1), (0.15, -0.2, 2.1), 0.34, 10, 0.55)
    return lambda t: [b.step(t) for b in bits]


def fx_muzzle(r):
    """Gunners: a muzzle flash at the raised barrel, a shot streaking up, and a puff of smoke left hanging."""
    bits = []
    m, v = own((1.0, 0.75, 0.3, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0.3, -0.2, 1.55), (0.25, 0.2, 0.34) if t < 0.15 else (0.12, 0.1, 0.16), FLAT, 1.0 if t < 0.2 else 0)))
    m, v = own((1.0, 0.95, 0.7, 1), 1.1)
    bits.append(Bit(add('cyl', m), v, lambda t: ((0.3, -0.2, 1.7 + 0.6 * seg(t, 0.05, 0.3)), (0.018, 0.018, 0.2), FLAT, fade(t, 0.05, 0.02, 0.3))))
    for i in range(5):
        m, v = puff((0.72, 0.7, 0.68, 1))
        dx, dz = r.uniform(-0.18, 0.18), r.uniform(-0.1, 0.15)
        bits.append(Bit(add('ico', m, sub=3), v, (lambda dx, dz, i: lambda t: (
            (0.3 + dx + 0.2 * seg(t, 0.1, 1), -0.25, 1.6 + dz + 0.35 * seg(t, 0.1, 1)), 0.1 + 0.16 * out3(seg(t, 0.1, 1)), (t, i, 0), 0.75 * fade(t, 0.12, 0.1, 0.5)))(dx, dz, i)))
    return lambda t: [b.step(t) for b in bits]


def fx_soul(r):
    """The undead: green soul-wisps curling up off the body, each trailing a fading tail."""
    bits = []
    for w in range(4):
        a0 = w / 4 * 6.28
        for k in range(5):
            m, v = own((0.45, 1.0, 0.55, 1), 1.1 if k == 0 else 1.4, 'soft' if k else 'lit')
            lag = k * 0.04
            bits.append(Bit(add('ico', m, sub=2), v, (lambda a0, lag, k, w: lambda t: (
                (math.cos(a0 + (t - lag) * 5) * 0.45, math.sin(a0 + (t - lag) * 5) * 0.45, 0.25 + max(0, t - lag) * 1.9 + w * 0.08),
                0.07 * (1 - k * 0.15), FLAT, fade(t, lag + w * 0.04, 0.1, 0.6) * (1 - k * 0.18)))(a0, lag, k, w)))
    return lambda t: [b.step(t) for b in bits]


def fx_roar(r):
    """Beasts: rings of the roar thrown out from the head, one after another."""
    bits = []
    for k in range(3):
        m, v = own((1.0, 0.72, 0.4, 1), 1.1)
        t0 = k * 0.16
        bits.append(Bit(add('ring', m, w=0.045), v, (lambda t0: lambda t: (
            (0.1, -0.3, 1.35), (0.15 + 0.9 * out3(seg(t, t0, t0 + 0.6)),) * 2 + (1,), UP, fade(t, t0, 0.05, t0 + 0.3)))(t0)))
    return lambda t: [b.step(t) for b in bits]


def fx_ray(r):
    """The holy: a column of light coming down on the hero, a ring of it at the feet and motes rising."""
    bits = []
    m, v = own((1.0, 0.93, 0.62, 1), 1.1, 'soft')
    bits.append(Bit(add('cyl', m), v, lambda t: ((0, 0, 1.6), (0.42 * (0.3 + 0.7 * out3(seg(t, 0, 0.25))), 0.42, 3.4), FLAT, 0.85 * fade(t, 0, 0.12, 0.55))))
    m, v = own((1.0, 0.98, 0.85, 1), 1.1, 'soft')
    bits.append(Bit(add('cyl', m), v, lambda t: ((0, 0, 1.6), (0.14, 0.14, 3.4), FLAT, fade(t, 0.05, 0.1, 0.5))))
    m, v = own((1.0, 0.85, 0.45, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.035), v, lambda t: ((0, 0, 0.02), (0.35 + 0.35 * out3(t),) * 2 + (1,), FLAT, fade(t, 0.08, 0.1, 0.6))))
    for i in range(8):
        a = r.uniform(0, 6.28)
        rr = r.uniform(0.15, 0.45)
        t0 = r.uniform(0.1, 0.4)
        m, v = own((1.0, 0.95, 0.7, 1), 1.1)
        bits.append(Bit(add('ico', m, sub=1), v, (lambda a, rr, t0: lambda t: ((math.cos(a) * rr, math.sin(a) * rr, 0.1 + 1.6 * seg(t, t0, 1)), 0.03, FLAT, fade(t, t0, 0.1, t0 + 0.35)))(a, rr, t0)))
    return lambda t: [b.step(t) for b in bits]


def fx_smoke(r):
    """Ninja: a puff of smoke that swallows the body and thins away."""
    bits = []
    for i in range(9):
        a = i / 9 * 6.28
        m, v = puff((0.78, 0.78, 0.82, 1))
        rr = r.uniform(0.2, 0.4)
        z = r.uniform(0.25, 1.25)
        bits.append(Bit(add('ico', m, sub=3), v, (lambda a, rr, z, i: lambda t: (
            (math.cos(a) * rr * (0.6 + 0.8 * out3(t)), math.sin(a) * rr * 0.6 - 0.3, z + 0.25 * t), 0.28 + 0.3 * out3(seg(t, 0, 0.6)), (i, t, 0), fade(t, 0, 0.06, 0.45)))(a, rr, z, i)))
    return lambda t: [b.step(t) for b in bits]


def fx_leaves(r):
    """Nature: leaves swirling up round the body."""
    bits = []
    for i in range(12):
        a0 = i / 12 * 6.28
        g = r.uniform(0, 1)
        m, v = own((0.3 + 0.3 * g, 0.85, 0.25 + 0.15 * g, 1), 1.1)
        t0 = r.uniform(0, 0.25)
        bits.append(Bit(add('ico', m, sub=1), v, (lambda a0, t0, i: lambda t: (
            (math.cos(a0 + t * 5) * (0.4 + 0.25 * t), math.sin(a0 + t * 5) * 0.4, 0.1 + 1.6 * seg(t, t0, 1) + (i % 3) * 0.1),
            (0.09, 0.02, 0.045), (t * 6 + i, i, t * 4), fade(t, t0, 0.1, 0.6)))(a0, t0, i)))
    return lambda t: [b.step(t) for b in bits]


def fx_blood(r):
    """Blood: a crimson mist drawn in round the body in a tightening spiral, and drops caught up in it."""
    bits = []
    for i in range(10):
        a0 = i / 10 * 6.28
        m, v = own((0.95, 0.12, 0.18, 1), 1.1, 'soft' if i % 2 else 'lit')
        bits.append(Bit(add('ico', m, sub=2), v, (lambda a0, i: lambda t: (
            (math.cos(a0 + t * 6) * 0.9 * (1 - 0.75 * t), math.sin(a0 + t * 6) * 0.9 * (1 - 0.75 * t), 0.4 + 0.8 * t + (i % 3) * 0.1),
            (0.16 if i % 2 else 0.04) * (1 - 0.4 * t), FLAT, fade(t, 0, 0.12, 0.7) * (0.6 if i % 2 else 1)))(a0, i)))
    m, v = own((0.85, 0.08, 0.15, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.03), v, lambda t: ((0, 0, 0.02), (0.9 - 0.5 * t,) * 2 + (1,), FLAT, fade(t, 0, 0.1, 0.6))))
    return lambda t: [b.step(t) for b in bits]


def fx_bolt(r):
    """Storm: a bolt from the sky onto the hero, a flash at the feet and sparks thrown off."""
    m, v = lit((0.8, 0.9, 1.0, 1), 1.3)
    bits = []
    fm, fv = own((0.6, 0.75, 1.0, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', fm, sub=3), fv, lambda t: ((0, 0, 0.5), (0.7, 0.4, 0.6), FLAT, 0.3 * fade(t, 0.05, 0.05, 0.35))))
    rm, rv = own((0.65, 0.8, 1.0, 1), 1.1)
    bits.append(Bit(add('ring', rm, w=0.04), rv, lambda t: ((0, 0, 0.02), (0.2 + 0.9 * out3(seg(t, 0.08, 0.7)),) * 2 + (1,), FLAT, fade(t, 0.08, 0.05, 0.45))))
    burst_at(bits, (0.75, 0.88, 1.0, 1), (0, -0.2, 0.2), 0.12, 9, 0.6)
    made = []

    def step(t):
        for b in bits:
            b.step(t)
        for o in made:
            bpy.data.objects.remove(o, do_unlink=True)
        made.clear()
        if t < 0.35:
            pts = zig((r.uniform(-0.3, 0.3), -0.2, 3.0), (0, -0.2, 0.05), 9, 0.22, r)
            made.append(bolt_obj(m, pts, 0.03 if t < 0.2 else 0.018))
            v.outputs[0].default_value = 1.0
    return step


def fx_waves(r):
    """Bards: rings of sound thrown out to the beat, two of them."""
    bits = []
    for k in range(4):
        m, v = own((0.45, 0.95, 0.9, 1) if k % 2 else (1.0, 0.85, 0.45, 1), 1.8)
        t0 = k * 0.13
        bits.append(Bit(add('ring', m, w=0.035), v, (lambda t0: lambda t: (
            (0, -0.25, 0.9), (0.3 + 0.8 * out3(seg(t, t0, t0 + 0.55)),) * 2 + (1,), UP, fade(t, t0, 0.04, t0 + 0.3)))(t0)))
        m, v = own((1.0, 0.85, 0.45, 1), 1.1)
        bits.append(Bit(add('ring', m, w=0.03), v, (lambda t0: lambda t: ((0, 0, 0.02), (0.25 + 0.8 * out3(seg(t, t0, t0 + 0.55)),) * 2 + (1,), FLAT, 0.7 * fade(t, t0, 0.04, t0 + 0.3)))(t0)))
    return lambda t: [b.step(t) for b in bits]


def fx_splash(r):
    """The sea: a wave bursting up round the feet, droplets thrown high and falling."""
    bits = []
    m, v = own((0.4, 0.75, 1.0, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.06), v, lambda t: ((0, 0, 0.03), (0.3 + 0.7 * out3(t),) * 2 + (1,), FLAT, fade(t, 0, 0.06, 0.45))))
    m, v = own((0.55, 0.85, 1.0, 1), 1.1, 'soft')
    bits.append(Bit(add('cyl', m), v, lambda t: ((0, 0, 0.5 * math.sin(math.pi * min(1, t / 0.7))), (0.5, 0.5, 1.0 * math.sin(math.pi * min(1, t / 0.7)) + 0.01), FLAT, 0.55 * fade(t, 0, 0.1, 0.5))))
    for i in range(14):
        a = r.uniform(0, 6.28)
        sp = r.uniform(0.3, 0.7)
        up = r.uniform(2.2, 3.2)
        m, v = own((0.7, 0.9, 1.0, 1), 1.1)
        bits.append(Bit(add('ico', m, sub=1), v, (lambda a, sp, up: lambda t: (
            (math.cos(a) * sp * t * 1.4, math.sin(a) * sp * t, up * t - 3.6 * t * t), 0.04, FLAT, fade(t, 0, 0.05, 0.6)))(a, sp, up)))
    return lambda t: [b.step(t) for b in bits]


def star_bits(bits, colour, loc_of, size, a_of):
    for k, (sx, sz) in enumerate([(0.05, 0.4), (0.4, 0.05)]):
        m, v = own(colour, 2.6)
        bits.append(Bit(add('ico', m, sub=2), v, (lambda sx, sz: lambda t: (loc_of(t), (sx * size(t), 0.04, sz * size(t)), FLAT, a_of(t)))(sx, sz)))


def fx_stars(r):
    """Stars: five four-pointed stars wheeling round the body, twinkling."""
    bits = []
    for i in range(5):
        a0 = i / 5 * 6.28
        col = [(1.0, 0.92, 0.6, 1), (0.8, 0.7, 1.0, 1), (0.7, 0.9, 1.0, 1)][i % 3]
        star_bits(bits, col, (lambda a0: lambda t: (math.cos(a0 + t * 4) * 0.6, math.sin(a0 + t * 4) * 0.6, 0.6 + 0.5 * math.sin(a0 + t * 4) * 0.4 + t * 0.4))(a0),
                  (lambda i: lambda t: 0.5 + 0.5 * abs(math.sin(t * 9 + i)))(i), (lambda i: lambda t: fade(t, i * 0.04, 0.1, 0.65))(i))
    m, v = own((0.75, 0.65, 1.0, 1), 1.0, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0, 0, 0.85), (0.6, 0.4, 0.85), FLAT, 0.1 * fade(t, 0, 0.15, 0.6))))
    return lambda t: [b.step(t) for b in bits]


def fx_flame(r):
    """Dragons and fire: a ring of flame tongues leaping up round the feet."""
    bits = []
    for i in range(12):
        a = i / 12 * 6.28
        h = r.uniform(0.5, 0.9)
        t0 = r.uniform(0, 0.15)
        m, v = own((1.0, 0.45 + r.uniform(0, 0.3), 0.08, 1), 2.2, 'soft')
        bits.append(Bit(add('cone', m), v, (lambda a, h, t0: lambda t: (
            (math.cos(a) * (0.45 + 0.2 * t), math.sin(a) * (0.45 + 0.2 * t), h * 0.5 * math.sin(math.pi * seg(t, t0, 0.9))),
            (0.12, 0.12, h * math.sin(math.pi * seg(t, t0, 0.9)) + 0.01), FLAT, fade(t, t0, 0.08, 0.6)))(a, h, t0)))
    m, v = own((1.0, 0.6, 0.15, 1), 1.1)
    bits.append(Bit(add('ring', m, w=0.05), v, lambda t: ((0, 0, 0.02), (0.5 + 0.2 * t,) * 2 + (1,), FLAT, fade(t, 0, 0.08, 0.6))))
    return lambda t: [b.step(t) for b in bits]


def fx_quake(r):
    """Stone: a stamp that throws up dust and chips of rock round the feet."""
    bits = []
    for i in range(8):
        a = i / 8 * 6.28
        m, v = puff((0.62, 0.52, 0.4, 1))
        bits.append(Bit(add('ico', m, sub=3), v, (lambda a, i: lambda t: (
            (math.cos(a) * (0.3 + 0.55 * out3(seg(t, 0.35, 1))), math.sin(a) * 0.4, 0.1 + 0.15 * seg(t, 0.35, 1)), 0.12 + 0.18 * out3(seg(t, 0.35, 1)), (i, 0, 0), 0.85 * fade(t, 0.36, 0.06, 0.7)))(a, i)))
    for i in range(10):
        a = r.uniform(0, 6.28)
        sp = r.uniform(0.5, 1.0)
        up = r.uniform(2.0, 3.0)
        m, v = puff((0.4, 0.34, 0.3, 1))
        bits.append(Bit(add('ico', m, sub=1), v, (lambda a, sp, up: lambda t: (
            (math.cos(a) * sp * seg(t, 0.36, 1), -0.2, 0.05 + up * seg(t, 0.36, 1) - 3.4 * seg(t, 0.36, 1) ** 2), 0.05, (t * 5, 0, t * 3), 1.0 if 0.37 < t < 0.9 else 0))(a, sp, up)))
    return lambda t: [b.step(t) for b in bits]


def fx_shadow(r):
    """Dark: tongues of dark violet flame rising round the body, a deep glow at their roots."""
    bits = []
    for i in range(10):
        a = i / 10 * 6.28
        h = r.uniform(0.7, 1.3)
        t0 = r.uniform(0, 0.2)
        m, v = puff((0.3, 0.08, 0.42, 1))
        bits.append(Bit(add('cone', m), v, (lambda a, h, t0: lambda t: (
            (math.cos(a) * 0.42, math.sin(a) * 0.42, h * 0.5 * math.sin(math.pi * seg(t, t0, 1)) + 0.1 * t),
            (0.16, 0.16, h * math.sin(math.pi * seg(t, t0, 1)) + 0.01), FLAT, 0.9 * fade(t, t0, 0.1, 0.6)))(a, h, t0)))
    m, v = own((0.7, 0.25, 1.0, 1), 1.1, 'soft')
    bits.append(Bit(add('ico', m, sub=3), v, lambda t: ((0, 0, 0.1), (0.7, 0.7, 0.18), FLAT, 0.6 * fade(t, 0, 0.1, 0.6))))
    return lambda t: [b.step(t) for b in bits]


EFFECTS = ['sparks', 'glint', 'flex', 'runes', 'skyshot', 'muzzle', 'soul', 'roar', 'ray', 'smoke', 'leaves', 'blood', 'bolt', 'waves',
           'splash', 'stars', 'flame', 'quake', 'shadow']


def build(name):
    r = random.Random(sum(map(ord, name)))
    if name == 'runes':
        return fx_runes(r, glyph_image(os.path.join(OUT, 'glyphs.png')))
    return globals()['fx_' + name](r)


def main():
    only = [s for s in os.environ.get('ONLY', '').split(',') if s]
    for name in EFFECTS:
        if only and name not in only:
            continue
        sc = reset()
        step = build(name)
        os.makedirs(os.path.join(OUT, name), exist_ok=True)
        for i in range(FRAMES):
            step(0.04 + i / (FRAMES - 1) * 0.92)
            sc.render.filepath = os.path.join(OUT, name, f'{i:03d}.png')
            bpy.ops.render.render(write_still=True)
        print('done', name, flush=True)


main()
