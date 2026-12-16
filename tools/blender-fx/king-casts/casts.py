"""KING-CASTS: the pieces of the king's casts, rendered (docs/notes/king-casts.md; the owner: the spells the kings cast "all look the same, a
laser streak"; each school's spell travels its own way, and each king adds a flourish of its own).

Run: python3 tools/blender-fx/king-casts/casts.py <out dir>        (ONLY=fireball,bolt picks some); then pack.py beside it.

Seen as the board is (orthographic, 30 degrees down). Each piece is drawn once and moved by the page (`render/kingCast.ts`): the page flies
it, lays it and tints it. Most are rendered near white so one sheet serves every school and every ruler's colour; fire, ice, vines and the
spear keep their own colours, so a Frost Witch's fireball is still fire, edged cold by the page's tint.

Writes, see-through, at twice the kept size:
  <out>/<piece>/NNN.png    the elements (`ELEMENTS`, `FRAMES` frames each, square `CELL` px cells): a loop or one life
  <out>/beam/NNN.png       the tall pieces (`BEAM_W` x `BEAM_H`): four forked bolts, and a pillar of light
  <out>/sigil/NNN.png      the ten rulers' sigils (`SIGIL` px), seen from above, white (the page tints them and lays them on the disc)
"""
import math, os, random, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
from askel import glow, mat, mth, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL = 64           # kept px a frame, square
PX = 32             # kept px a unit
FRAMES = 8
BEAM_W, BEAM_H = 48, 192
SIGIL = 96
TILT = 30


def L(c):
    return tuple(max(0.0, x) ** 2.2 for x in c[:3])


def reset(w, h, cy=0.5, top=False):
    """An empty scene seen by the board's camera (or from straight above, `top`), `w` x `h` kept px, the scene's middle `cy` down the frame."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '16'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 2
    sc.cycles.transparent_max_bounces = 32
    sc.render.film_transparent = True
    sc.render.resolution_x = round(w * SS)
    sc.render.resolution_y = round(h * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.sensor_fit = 'VERTICAL'
    cam.ortho_scale = h / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    rx = 0.0 if top else math.radians(90 - TILT)
    ob.rotation_euler = (rx, 0, 0)
    off = (0.5 - cy) * h / PX
    up = (0, math.cos(rx), math.sin(rx))
    c = (0, -up[1] * off, -up[2] * off)
    d = 30
    ob.location = (c[0], c[1] - d * math.sin(rx), c[2] + d * math.cos(rx))
    sc.camera = ob
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3.0
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(40), math.radians(-35), 0)
    sc.collection.objects.link(so)
    return sc


def lit(colour, strength):
    m, nt = mat('lit')
    v = value(nt, 1.0)
    glow(nt, L(colour) + (1,), v, strength)
    return m, v


def soft(colour, strength=1.2, edge=0.5, power=2.0):
    """A ball of light: bright where it faces the camera, gone at its rim; `v` its see-through value."""
    m, nt = mat('soft')
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = edge
    v = value(nt, 1.0)
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), power)
    glow(nt, L(colour) + (1,), mth(nt, 'MULTIPLY', face, v), strength)
    return m, v


def solid(colour, rough=0.4, metal=0.0, emit=0.0, emit_col=None):
    m, nt = mat('solid')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = L(colour) + (1,)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = L(emit_col or colour) + (1,)
        b.inputs['Emission Strength'].default_value = emit
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def add(kind, m=None, **kw):
    if kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('v', 32), radius=1, depth=1)
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('w', 0.06), major_segments=64, minor_segments=10)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=kw.get('v', 10), radius1=1, radius2=0, depth=1)
    elif kind == 'ico':
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=kw.get('sub', 2), radius=1)
    o = bpy.context.object
    if kind != 'plane':
        bpy.ops.object.shade_smooth()
    if m is not None:
        o.data.materials.append(m)
    return o


def curve(pts, width, m, cyclic=False):
    cu = bpy.data.curves.new('c', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], q[2], 1)
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new('c', cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def shoot(d, f):
    os.makedirs(d, exist_ok=True)
    bpy.context.scene.render.filepath = os.path.join(d, f'{f:03d}.png')
    bpy.ops.render.render(write_still=True)


def fade(v, a):
    v.outputs[0].default_value = max(0.0, min(1.0, a))


# ---- the elements: each a function laying its scene for the frame's share `t` (a loop) or `u` (a life) ----

def fireball(f):
    """A ball of fire, its tongues licking back (the page points its tail away from where it flies): a loop."""
    t = f / FRAMES
    core = add('ico', soft((1.0, 0.95, 0.7), 3.2, 0.4, 0.8)[0], sub=3)
    core.scale = (0.32,) * 3
    halo = add('ico', soft((1.0, 0.5, 0.1), 1.8, 0.5, 2.0)[0], sub=3)
    halo.scale = (0.5,) * 3
    r = random.Random(3)
    m = soft((1.0, 0.45, 0.08), 2.4, 0.5, 1.2)[0]
    for k in range(9):
        a = k / 9 * math.tau + t * math.tau / 3 + r.uniform(-0.2, 0.2)
        ln = 0.35 + 0.18 * math.sin((t * 2 + k * 0.37) * math.tau)
        c = add('cone', m, v=8)
        c.scale = (0.13, 0.13, ln)
        # (tongues swept back to the left, the way it comes from)
        c.rotation_euler = (0, -math.pi / 2 + math.sin(a) * 0.5, 0)
        c.location = (-0.15 - ln * 0.45, 0, math.sin(a) * 0.18)
        c.location.y = math.cos(a) * 0.18


def burst(f):
    """Fire bursting where it lands: a flash, a ball of flame swelling and tongues thrown out, gone by the last frame."""
    u = (f + 0.5) / FRAMES
    if u < 0.4:
        fl = add('ico', soft((1.0, 0.97, 0.85), 4.0, 0.4, 0.7)[0], sub=2)
        fl.scale = (0.2 + 0.5 * u,) * 3
    m, v = soft((1.0, 0.38, 0.06), 1.5, 0.5, 1.4)
    ball_ = add('ico', m, sub=3)
    ball_.scale = (0.35 + 0.55 * u,) * 3
    fade(v, 1 - u ** 1.5)
    m2, v2 = soft((1.0, 0.55, 0.12), 2.0, 0.5, 1.0)
    fade(v2, 1 - u)
    r = random.Random(9)
    for k in range(10):
        a = k / 10 * math.tau + r.uniform(-0.2, 0.2)
        e = r.uniform(-0.2, 0.9)
        c = add('cone', m2, v=8)
        ln = 0.25 + 0.35 * u
        c.scale = (0.09 * (1 - u * 0.6), 0.09 * (1 - u * 0.6), ln)
        dx, dz = math.cos(a), math.sin(a) * 0.6 + 0.4
        c.rotation_euler = (0, math.atan2(dx, dz), 0)
        rr = 0.35 + 0.6 * u
        c.location = (dx * rr, e * 0.1, dz * rr)


def shard(f):
    """A shard of ice forming point down (it is dropped by the page), with two small ones at its side: it grows over the first frames."""
    u = (f + 0.5) / FRAMES
    g = min(1.0, u / 0.6)
    m = solid((0.8, 0.92, 1.0), 0.08, 0.0, 1.2 + 0.8 * (1 - g), (0.7, 0.88, 1.0))
    for sx, sc, z in ((0, 1.0, 0), (-0.22, 0.55, 0.12), (0.22, 0.6, 0.1)):
        c = add('cone', m, v=6)
        c.scale = (0.13 * sc * g, 0.13 * sc * g, 0.95 * sc * g)
        c.rotation_euler = (math.pi, 0, 0.3)
        c.location = (sx, 0, z)
    h, v = soft((0.75, 0.9, 1.0), 0.8, 0.5, 2.5)
    o = add('ico', h, sub=2)
    o.scale = (0.3, 0.3, 0.5)
    fade(v, 0.2 + 0.5 * (1 - g))


def ring(f):
    """A ring of light on the ground, widening and gone: white (the page tints it a frost ring, a holy ring, a shock ring)."""
    u = (f + 0.5) / FRAMES
    m, v = soft((1.0, 1.0, 1.0), 2.6, 0.5, 1.0)
    o = add('torus', m, w=0.07 * (1 - u * 0.5))
    o.scale = (0.25 + 0.7 * u, 0.25 + 0.7 * u, 1)
    fade(v, 1 - u ** 1.2)
    m2, v2 = lit((1.0, 1.0, 1.0), 0.6)
    disc = add('cyl', m2, v=48)
    disc.scale = (0.2 + 0.7 * u, 0.2 + 0.7 * u, 0.001)
    fade(v2, 0.25 * (1 - u))


def vine(f):
    """Thorned vines bursting up out of the ground and curling, then withering: one life."""
    u = (f + 0.5) / FRAMES
    g = min(1.0, u / 0.45)
    w = 1 - max(0.0, (u - 0.75) / 0.25) * 0.7
    m = solid((0.22, 0.55, 0.2), 0.5, 0.0, 0.5, (0.35, 0.8, 0.3))
    tm = solid((0.75, 0.8, 0.45), 0.4, 0.0, 0.3)
    r = random.Random(4)
    for k in range(4):
        a = k / 4 * math.tau + 0.4
        pts = []
        n = 12
        for i in range(n + 1):
            s = i / n * g
            curl = s * 2.4
            pts.append((math.cos(a) * 0.12 + math.cos(a + curl) * 0.25 * s, math.sin(a) * 0.12 + math.sin(a + curl) * 0.25 * s, s * (0.85 + 0.15 * k % 2) * w))
        o = curve(pts, 0.05 * (1 - 0.3 * k / 4) * w, m)
        o.data.bevel_factor_mapping_end = 'SPLINE'
        for i in (4, 7, 10):
            if i <= n * g:
                p = pts[i]
                c = add('cone', tm, v=5)
                c.scale = (0.025, 0.025, 0.1 * w)
                c.rotation_euler = (r.uniform(0.6, 1.4), 0, a + r.uniform(-1, 1))
                c.location = p
    if u > 0.5:
        bud = add('ico', solid((0.9, 0.3, 0.45), 0.5, 0.0, 0.8), sub=2)
        s = min(1, (u - 0.5) * 4) * 0.09 * w
        bud.scale = (s, s, s)
        bud.location = (0, 0, 0.7 * w)


def glint(f):
    """A glint of starlight: a four-pointed star and its soft heart, twinkling (a loop)."""
    t = f / FRAMES
    p = 0.65 + 0.35 * math.cos(t * math.tau)
    m, _ = soft((1.0, 1.0, 1.0), 3.5, 0.4, 0.8)
    core = add('ico', m, sub=2)
    core.scale = (0.12 * p,) * 3
    sm, _ = lit((1.0, 1.0, 1.0), 2.8)
    for rot in (0, math.pi / 2, math.pi / 4, -math.pi / 4):
        long = 0.75 if rot in (0, math.pi / 2) else 0.35
        o = add('ico', sm, sub=1)
        o.scale = (long * p, 0.012, 0.025)
        o.rotation_euler = (math.radians(90 - TILT), rot + t * 0.4, 0)
    h, hv = soft((1.0, 1.0, 1.0), 1.0, 0.5, 2.0)
    o = add('ico', h, sub=2)
    o.scale = (0.35 * p,) * 3


def wisp(f):
    """A soul wisp: a pale head and a tail curling behind it (pointing left, the page turns it to its way): a loop."""
    t = f / FRAMES
    m, _ = soft((1.0, 1.0, 1.0), 2.6, 0.5, 1.0)
    head = add('ico', m, sub=2)
    head.scale = (0.2, 0.17, 0.2)
    eye = solid((0.0, 0.0, 0.0), 1.0)
    for sx in (-0.07, 0.07):
        e = add('ico', eye, sub=1)
        e.scale = (0.035, 0.02, 0.045)
        e.location = (sx + 0.05, -0.17, 0.03)
    for i in range(1, 8):
        s = i / 8
        k = add('ico', soft((1.0, 1.0, 1.0), 2.0 * (1 - s), 0.5, 1.2)[0], sub=1)
        r = 0.16 * (1 - s * 0.8)
        k.scale = (r, r, r)
        k.location = (-s * 0.75, 0, math.sin((t + s * 0.8) * math.tau) * 0.14 * s)


def flare(f):
    """A flash of light where a spell lands: a burst and rays, gone by the last frame (white)."""
    u = (f + 0.5) / FRAMES
    m, v = soft((1.0, 1.0, 1.0), 3.5, 0.4, 0.9)
    o = add('ico', m, sub=2)
    o.scale = (0.18 + 0.3 * u,) * 3
    fade(v, 1 - u)
    rm, rv = lit((1.0, 1.0, 1.0), 4.0)
    fade(rv, (1 - u) ** 1.2)
    for k in range(8):
        a = k / 8 * math.tau + 0.2
        r = add('ico', rm, sub=1)
        ln = (0.45 if k % 2 == 0 else 0.3) + 0.5 * u
        r.scale = (ln, 0.02, 0.04)
        r.rotation_euler = (math.radians(90 - TILT), a, 0)


def dome(f):
    """A ward's shell of light rising over the ground: a lattice of six-sided cells, appearing and then gone (white)."""
    u = (f + 0.5) / FRAMES
    g = min(1.0, u / 0.35)
    a = 1 - max(0.0, (u - 0.6) / 0.4)
    m, v = soft((1.0, 1.0, 1.0), 1.4, 0.5, 2.5)
    o = add('ico', m, sub=2)
    o.scale = (0.85 * (0.7 + 0.3 * g), 0.85 * (0.7 + 0.3 * g), 0.8 * g)
    fade(v, a)
    wm, wv = lit((1.0, 1.0, 1.0), 2.4)
    w = add('ico', wm, sub=2)
    w.scale = o.scale
    mod = w.modifiers.new('wire', 'WIREFRAME')
    mod.thickness = 0.03
    fade(wv, a * 0.9)
    # (the lower half hidden in the ground)
    box = add('cyl', None, v=8)
    box.scale = (3, 3, 1)
    box.location = (0, 0, -0.5)
    box.hide_render = True
    for ob in (o, w):
        b = ob.modifiers.new('cut', 'BOOLEAN')
        b.operation = 'DIFFERENCE'
        b.object = box


def vortex(f):
    """A swirl on the ground drawing in: three spiral arms turning (a loop), white."""
    t = f / FRAMES
    m, _ = soft((1.0, 1.0, 1.0), 2.4, 0.5, 1.0)
    for k in range(3):
        a0 = k / 3 * math.tau + t * math.tau / 3
        pts = [(math.cos(a0 + s * 4) * (0.9 - s * 0.8), math.sin(a0 + s * 4) * (0.9 - s * 0.8), 0.02) for s in [i / 24 for i in range(25)]]
        curve(pts, 0.035, m)
    c = add('ico', soft((1.0, 1.0, 1.0), 2.5, 0.5, 1.0)[0], sub=2)
    c.scale = (0.18, 0.18, 0.08)


def spear(f):
    """A spear of light, its head to the right (the page turns it to its way), shimmering (a loop)."""
    t = f / FRAMES
    s = 1 + 0.12 * math.sin(t * math.tau)
    shaft = add('cyl', solid((0.85, 0.85, 0.82), 0.3, 0.9, 1.2 * s, (1.0, 0.95, 0.8)), v=12)
    shaft.scale = (0.045, 0.045, 0.95)
    shaft.rotation_euler = (0, math.pi / 2, 0)
    shaft.location = (-0.2, 0, 0)
    head = add('cone', solid((0.95, 0.95, 1.0), 0.2, 1.0, 2.0 * s, (1.0, 1.0, 0.95)), v=6)
    head.scale = (0.09, 0.09, 0.32)
    head.rotation_euler = (0, math.pi / 2, 0)
    head.location = (0.4, 0, 0)
    h, hv = soft((1.0, 0.95, 0.8), 0.6 * s, 0.5, 3.0)
    o = add('ico', h, sub=2)
    o.scale = (0.8, 0.12, 0.12)
    fade(hv, 0.5)


def gust(f):
    """A gust of wind: three swept strokes drawn out to the right and gone (white): one life."""
    u = (f + 0.5) / FRAMES
    m, v = soft((1.0, 1.0, 1.0), 2.2, 0.5, 1.0)
    fade(v, 1 - max(0.0, (u - 0.5) / 0.5))
    for k, (z, ln) in enumerate(((0.25, 1.0), (0.0, 1.3), (-0.25, 0.9))):
        pts = []
        for i in range(17):
            s = i / 16
            if s > min(1.0, u * 1.8):
                break
            x = -0.9 + s * 1.8 * ln * 0.8
            pts.append((x, 0, z + math.sin(s * math.pi) * 0.15 - 0.05 * k))
        if len(pts) > 1:
            o = curve(pts, 0.025, m)
            o.data.bevel_factor_start = max(0.0, u - 0.45) * 1.5 if u > 0.45 else 0.0


def orb(f):
    """A ball of lightning crackling (a loop): a white-blue heart and forks thrown off it, new each frame."""
    m, _ = soft((0.85, 0.95, 1.0), 3.2, 0.4, 0.8)
    o = add('ico', m, sub=3)
    o.scale = (0.28,) * 3
    h, _ = soft((0.6, 0.85, 1.0), 1.4, 0.5, 2.0)
    o2 = add('ico', h, sub=2)
    o2.scale = (0.5,) * 3
    r = random.Random(f * 31 + 5)
    bm, _ = lit((0.9, 0.97, 1.0), 4.0)
    for k in range(5):
        a = r.uniform(0, math.tau)
        e = r.uniform(-0.8, 0.8)
        pts = []
        for i in range(5):
            s = 0.25 + i * 0.12
            pts.append((math.cos(a) * s + r.uniform(-0.05, 0.05), math.sin(a) * s * 0.3, e * s + r.uniform(-0.05, 0.05)))
        curve(pts, 0.012, bm)


ELEMENTS = {'fireball': fireball, 'burst': burst, 'shard': shard, 'ring': ring, 'vine': vine, 'glint': glint, 'wisp': wisp, 'flare': flare,
            'dome': dome, 'vortex': vortex, 'spear': spear, 'gust': gust, 'orb': orb}


def bolt(seed):
    """A forked bolt from the sky to the ground (the frame's foot), white-blue."""
    r = random.Random(seed)
    m, _ = lit((0.92, 0.97, 1.0), 6.0)
    g, _ = soft((0.6, 0.85, 1.0), 1.6, 0.5, 1.6)
    top, foot = 5.6, 0.0
    pts = []
    n = 14
    x = r.uniform(-0.2, 0.2)
    for i in range(n + 1):
        s = i / n
        x += r.uniform(-0.16, 0.16) if 0 < i < n else 0
        x = max(-0.55, min(0.55, x))
        pts.append((x if i < n else 0.0, 0, top + (foot - top) * s))
    curve(pts, 0.035, m)
    curve(pts, 0.11, g)
    for k in range(2):
        i0 = r.randint(3, 9)
        p = pts[i0]
        fx, fz = p[0], p[2]
        fp = [p]
        side = r.choice((-1, 1))
        for i in range(5):
            fx += side * r.uniform(0.05, 0.18)
            fz -= r.uniform(0.2, 0.35)
            fp.append((max(-0.7, min(0.7, fx)), 0, fz))
        curve(fp, 0.018, m)
    flash = add('ico', soft((0.9, 0.97, 1.0), 3.0, 0.4, 0.8)[0], sub=2)
    flash.scale = (0.4, 0.4, 0.2)


def pillar():
    """A pillar of light from above onto a tile, softest at its top (white; the page tints it, holy gold, a heal's green)."""
    m, nt = mat('pillar')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), 1.6)
    up = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, sep.outputs['Z']), 1.3)
    glow(nt, (1, 1, 1, 1), mth(nt, 'MULTIPLY', face, up), 2.4)
    c = add('cyl', m, v=32)
    c.scale = (0.42, 0.42, 5.4)
    c.location = (0, 0, 2.7)
    core, nt2 = mat('core')
    tc2 = nt2.nodes.new('ShaderNodeTexCoord')
    sep2 = nt2.nodes.new('ShaderNodeSeparateXYZ')
    nt2.links.new(tc2.outputs['Generated'], sep2.inputs[0])
    glow(nt2, (1, 1, 1, 1), mth(nt2, 'MULTIPLY', mth(nt2, 'SUBTRACT', 1.0, sep2.outputs['Z']), 0.9), 3.5)
    k = add('cyl', core, v=16)
    k.scale = (0.12, 0.12, 5.4)
    k.location = (0, 0, 2.7)
    pool = add('ico', soft((1, 1, 1), 2.2, 0.5, 1.4)[0], sub=2)
    pool.scale = (0.6, 0.6, 0.12)


def sigil_image(rid, path, size=384):
    """A ruler's sigil, white on black: two rings and its own glyph in the middle (a different shape for each)."""
    from PIL import Image, ImageDraw, ImageFilter, ImageChops
    im = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(im)
    c = size / 2
    W = 7
    for r, w in ((0.46, 6), (0.4, 3)):
        d.ellipse((c - r * size, c - r * size, c + r * size, c + r * size), outline=255, width=w)

    def P(x, y):
        return (c + x * size * 0.3, c - y * size * 0.3)

    def line(*pts, w=W):
        d.line([P(*p) for p in pts], fill=255, width=w, joint='curve')

    def arc(cx, cy, r, a0, a1, w=W):
        d.arc((c + (cx - r) * size * 0.3, c - (cy + r) * size * 0.3, c + (cx + r) * size * 0.3, c - (cy - r) * size * 0.3), a0, a1, fill=255, width=w)

    rnd = random.Random(hash(rid) & 0xff)
    # (round the rim, ticks: each ruler's own count)
    ticks = {'iron_stag': 12, 'sun_viper': 16, 'frost_witch': 6, 'ash_empress': 9, 'rose_duchess': 5, 'moon_oracle': 8, 'storm_corsair': 4, 'gilded_necromancer': 13, 'ember_sovereign': 10, 'starlit_empress': 7}[rid]
    for k in range(ticks * 2):
        a = k / (ticks * 2) * math.tau
        r0, r1 = (0.4, 0.46) if k % 2 == 0 else (0.42, 0.44)
        d.line((c + math.cos(a) * r0 * size, c + math.sin(a) * r0 * size, c + math.cos(a) * r1 * size, c + math.sin(a) * r1 * size), fill=255, width=4)
    if rid == 'iron_stag':
        # (a stag's antlers over a shield's point)
        for s in (-1, 1):
            line((0, -0.2), (s * 0.35, 0.25), (s * 0.55, 0.75))
            line((s * 0.35, 0.25), (s * 0.75, 0.35))
            line((s * 0.45, 0.5), (s * 0.2, 0.75))
        line((-0.3, -0.2), (0.3, -0.2), (0, -0.75), (-0.3, -0.2))
    elif rid == 'sun_viper':
        # (a serpent coiled in an S round a sun)
        pts = [(math.sin(s * math.tau * 1.1) * 0.45, 0.8 - s * 1.6) for s in [i / 30 for i in range(31)]]
        line(*pts)
        d.ellipse((c - 18, c - 18, c + 18, c + 18), outline=255, width=6)
        line((0.36, 0.78), (0.5, 0.9))
    elif rid == 'frost_witch':
        # (a snowflake: six arms, each with its two barbs)
        for k in range(6):
            a = k / 6 * math.tau
            ex, ey = math.cos(a) * 0.85, math.sin(a) * 0.85
            line((0, 0), (ex, ey))
            for t in (0.45, 0.68):
                bx, by = math.cos(a) * 0.85 * t, math.sin(a) * 0.85 * t
                for s in (-1, 1):
                    line((bx, by), (bx + math.cos(a + s * 0.8) * 0.2, by + math.sin(a + s * 0.8) * 0.2), w=5)
    elif rid == 'ash_empress':
        # (a flame of three tongues over a bar)
        line((0, -0.6), (-0.45, -0.1), (-0.25, 0.4), (-0.1, 0.1), (0, 0.85), (0.15, 0.15), (0.3, 0.45), (0.45, -0.1), (0, -0.6))
        line((-0.55, -0.75), (0.55, -0.75))
    elif rid == 'rose_duchess':
        # (a rose: a spiral heart, five petals round it, and a thorned stem)
        pts = [(math.cos(s * 11) * s * 0.3, 0.3 + math.sin(s * 11) * s * 0.3) for s in [i / 40 for i in range(41)]]
        line(*pts, w=5)
        for k in range(5):
            a = k / 5 * 360 + 54
            arc(math.cos(math.radians(a)) * 0.3, 0.3 + math.sin(math.radians(a)) * 0.3, 0.2, a - 80, a + 80, w=6)
        line((0, -0.15), (0, -0.85))
        line((0, -0.5), (0.3, -0.35), (0.1, -0.5))
        line((0, -0.65), (-0.12, -0.6), w=5)
    elif rid == 'moon_oracle':
        # (a crescent cradling an eye)
        arc(0, 0, 0.75, 200, 340)
        arc(0, 0.15, 0.62, 210, 330)
        line((-0.5, 0.2), (0, 0.45), (0.5, 0.2), (0, -0.05), (-0.5, 0.2))
        d.ellipse((c - 12, c - 0.2 * size * 0.3 - 12 - 22, c + 12, c - 0.2 * size * 0.3 + 12 - 22), fill=255)
    elif rid == 'storm_corsair':
        # (a compass's star and a bolt through it)
        for k in range(4):
            a = k / 4 * math.tau
            line((math.cos(a) * 0.85, math.sin(a) * 0.85), (math.cos(a + 0.4) * 0.22, math.sin(a + 0.4) * 0.22), (math.cos(a - 0.4) * 0.22, math.sin(a - 0.4) * 0.22), (math.cos(a) * 0.85, math.sin(a) * 0.85), w=5)
        line((0.2, 0.7), (-0.15, 0.05), (0.15, 0.0), (-0.2, -0.7))
    elif rid == 'gilded_necromancer':
        # (a skull under a crown)
        d.ellipse((c - 0.4 * size * 0.3, c - 0.55 * size * 0.3, c + 0.4 * size * 0.3, c + 0.2 * size * 0.3), outline=255, width=W)
        for s in (-1, 1):
            d.ellipse((c + s * 0.17 * size * 0.3 - 10, c - 0.15 * size * 0.3 - 10, c + s * 0.17 * size * 0.3 + 10, c - 0.15 * size * 0.3 + 10), fill=255)
        line((-0.2, -0.25), (-0.2, -0.45))
        line((0, -0.25), (0, -0.45))
        line((0.2, -0.25), (0.2, -0.45))
        line((-0.45, 0.55), (-0.45, 0.85), (-0.22, 0.65), (0, 0.9), (0.22, 0.65), (0.45, 0.85), (0.45, 0.55), (-0.45, 0.55))
    elif rid == 'ember_sovereign':
        # (a crown of five flame points over a ring)
        line((-0.6, -0.3), (-0.6, 0.3), (-0.4, 0.05), (-0.25, 0.6), (-0.1, 0.1), (0, 0.85), (0.1, 0.1), (0.25, 0.6), (0.4, 0.05), (0.6, 0.3), (0.6, -0.3), (-0.6, -0.3))
        line((-0.6, -0.55), (0.6, -0.55))
    elif rid == 'starlit_empress':
        # (an eight-pointed star in its orbit)
        pts = []
        for k in range(17):
            a = k / 16 * math.tau + math.pi / 2
            rr = 0.8 if k % 2 == 0 else 0.3
            pts.append((math.cos(a) * rr * (1 if k % 4 == 0 else 0.7 if k % 2 == 0 else 1), math.sin(a) * rr * (1 if k % 4 == 0 else 0.7 if k % 2 == 0 else 1)))
        line(*pts, w=5)
        d.ellipse((c - 0.7 * size * 0.3, c - 0.25 * size * 0.3, c + 0.7 * size * 0.3, c + 0.25 * size * 0.3), outline=255, width=4)
    ImageChops.lighter(im, im.filter(ImageFilter.GaussianBlur(7)).point(lambda v: v * 0.8)).save(path)
    return path


SIGILS = ['iron_stag', 'sun_viper', 'frost_witch', 'ash_empress', 'rose_duchess', 'moon_oracle', 'storm_corsair', 'gilded_necromancer', 'ember_sovereign', 'starlit_empress']


def sigil(rid, f):
    reset(SIGIL, SIGIL, 0.5, top=True)
    m, nt = mat('sigil')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(sigil_image(rid, os.path.join(OUT, f'sigil-{rid}.png')))
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    glow(nt, (1, 1, 1, 1), img.outputs['Color'], 2.2)
    bpy.ops.mesh.primitive_plane_add(size=SIGIL / PX)
    bpy.context.object.data.materials.append(m)
    shoot(os.path.join(OUT, 'sigil'), f)


only = [k for k in os.environ.get('ONLY', '').split(',') if k]
for name, fn in ELEMENTS.items():
    if only and name not in only:
        continue
    for f in range(FRAMES):
        reset(CELL, CELL, 0.5)
        fn(f)
        shoot(os.path.join(OUT, name), f)
    print('rendered', name, flush=True)
if not only or 'beam' in only:
    for k in range(5):
        reset(BEAM_W, BEAM_H, 0.9)
        if k < 4:
            bolt(k * 7 + 1)
        else:
            pillar()
        shoot(os.path.join(OUT, 'beam'), k)
    print('rendered beam', flush=True)
if not only or 'sigil' in only:
    for i, rid in enumerate(SIGILS):
        sigil(rid, i)
    print('rendered sigils', flush=True)
