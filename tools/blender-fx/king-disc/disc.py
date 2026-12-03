"""KING-DISC: the magic disc each ruler floats on over the field (docs/notes/combat-king-art.md; the owner: "I want the kings to float on a
blue glowy magic disc ... make it look like it belongs to the king ... like the ice one is dripping snow as it floats, leaving a trail of
frost as it moves. They need to pulse with magical aura").

Run: python3 tools/blender-fx/king-disc/disc.py <out dir>       (ONLY=frost_witch,rose_duchess picks some); then pack.py beside it.

Every disc is the same disc of light at heart, glowing in its ruler's own colour where that reads (the owner: "a disc's glow can be a colour
that matches the king's style"; the director's colours) and blue where blue already is the ruler (Frost Witch, Moon Oracle, Starlit Empress,
Storm Corsair): a thin round slab glowing blue, a ring of runes on its top face turning (an eighth of
a turn over the loop, the runes repeating eight times round, so the loop is seamless), a soft glow under it. Each ruler's own is its rim
(rimed ice, cinder stone, gold filigree, forged iron...), what stands on it (icicles, antlers, a crescent, sun rays...) and what it sheds
(snow, cinders, wisps, petals, sparks...), every speck on a life that loops with the strip. Seen as the board is (orthographic, 30 degrees
down), the disc's middle `DISC_Y` of the way down the frame, its top face where the king's feet stand.

Writes <out>/<ruler>/NNN.png (the turning loop, `FRAMES` frames) and <out>/<ruler>-trail/NNN.png (one shed speck's life, `TRAIL` frames,
for the march's trail), see-through, at twice the kept size.
"""
import math, os, random, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
from askel import glow, mat, mth, ramp, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL = 144          # kept px a frame, square
PX = 50             # kept px a unit (the disc is 2 units across: about 100 px with its rim)
DISC_Y = 0.42       # the disc's middle, down the frame
FRAMES = 16
TRAIL = 8
TRAIL_CELL = 48
TILT = 30           # the camera's angle down from level (the board's 2:1)

BLUE = (0.25, 0.62, 1.0)

# Each ruler's disc: its glass's colour (`core`; blue when unnamed) and its glow's under it (`glow`; the core's when unnamed), its rim's colour
# and how much it glows, its ornament, what it sheds and how (`fall` down, `rise` up, `drift` round), and the speck's colour. The rune ring
# burns near white on every one, so they read as one family.
RULERS = {
    'frost_witch': dict(rim=(0.82, 0.93, 1.0), rim_glow=0.6, orn='icicles', shed='snow', move='fall', speck=(0.92, 0.97, 1.0), own=(0.64, 0.85, 1.0)),
    'ash_empress': dict(core=(0.86, 0.2, 0.1), rim=(0.16, 0.12, 0.11), rim_glow=0.1, orn='cracks', shed='cinder', move='rise', speck=(1.0, 0.5, 0.16), own=(1.0, 0.53, 0.3)),
    'ember_sovereign': dict(core=(1.0, 0.47, 0.12), rim=(0.35, 0.22, 0.08), rim_glow=0.25, orn='flames', shed='cinder', move='rise', speck=(1.0, 0.42, 0.1), own=(1.0, 0.42, 0.24)),
    'gilded_necromancer': dict(core=(0.5, 0.88, 0.22), rim=(0.95, 0.75, 0.3), rim_glow=0.35, orn='filigree', shed='wisp', move='rise', speck=(0.45, 1.0, 0.5), own=(0.62, 0.84, 0.6)),
    'iron_stag': dict(core=(0.58, 0.62, 0.68), glow=(1.0, 0.5, 0.16), rim=(0.35, 0.36, 0.38), rim_glow=0.12, orn='antlers', shed='mote', move='drift', speck=(1.0, 0.82, 0.45), own=(0.9, 0.74, 0.4)),
    'moon_oracle': dict(rim=(0.85, 0.82, 1.0), rim_glow=0.45, orn='crescent', shed='mote', move='drift', speck=(0.85, 0.78, 1.0), own=(0.78, 0.7, 1.0)),
    'starlit_empress': dict(rim=(0.3, 0.36, 0.7), rim_glow=0.35, orn='stars', shed='star', move='drift', speck=(1.0, 1.0, 0.92), own=(0.62, 0.7, 1.0)),
    'rose_duchess': dict(core=(0.96, 0.2, 0.48), rim=(0.95, 0.62, 0.62), rim_glow=0.3, orn='buds', shed='petal', move='fall', speck=(1.0, 0.5, 0.66), own=(0.93, 0.57, 0.69)),
    'storm_corsair': dict(rim=(0.72, 0.58, 0.32), rim_glow=0.2, orn='bolts', shed='spray', move='fall', speck=(0.7, 0.93, 1.0), own=(0.4, 0.79, 0.91)),
    'sun_viper': dict(core=(1.0, 0.76, 0.16), rim=(1.0, 0.8, 0.3), rim_glow=0.45, orn='rays', shed='mote', move='rise', speck=(1.0, 0.9, 0.4), own=(0.21, 0.84, 0.77)),
}


def reset(cell, disc_y):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '20'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 2
    sc.cycles.transparent_max_bounces = 32
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = round(cell * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    sc.world = w
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = cell / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    rx = math.radians(90 - TILT)
    ob.rotation_euler = (rx, 0, 0)
    # (the disc's middle `disc_y` down the frame: the frame's middle lies that far below it along the camera's up, which is (0, cos, sin)
    #  of the camera's turn; the camera stands back from there along the way it looks)
    off = (0.5 - disc_y) * cell / PX
    up = (0, math.cos(rx), math.sin(rx))
    c = (0, -up[1] * off, -up[2] * off)
    d = 30
    ob.location = (c[0], c[1] - d * math.sin(rx), c[2] + d * math.cos(rx))
    sc.camera = ob
    # (a key light from the top left for the rims and ornaments)
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3.0
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(40), math.radians(-35), 0)
    sc.collection.objects.link(so)
    return sc


def L(c):
    """A screen colour (as the game's are written) in Blender's linear terms, so it shows as written."""
    return tuple(max(0.0, x) ** 2.2 for x in c[:3])


def lit(colour, strength):
    """A plain glowing colour, see-through by its value node."""
    m, nt = mat('lit')
    v = value(nt, 1.0)
    glow(nt, L(colour) + (1,), v, strength)
    return m, v


def soft(colour, strength=1.2, edge=0.5, power=2.0):
    """A ball of light: bright where it faces the camera, gone at its rim."""
    m, nt = mat('soft')
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = edge
    v = value(nt, 1.0)
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), power)
    glow(nt, L(colour) + (1,), mth(nt, 'MULTIPLY', face, v), strength)
    return m, v


def solid(colour, rough=0.4, metal=0.6, emit=0.0, emit_col=None):
    """A lit surface (a rim, an antler, an icicle), glowing a little of its own."""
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


def rune_image(path, size=512):
    """The ring of runes on the disc's top: two circles and eight repeats of three glyphs between them, white on black."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(im)
    c = size / 2
    for r, w in ((0.47, 6), (0.36, 4), (0.2, 3)):
        d.ellipse((c - r * size, c - r * size, c + r * size, c + r * size), outline=255, width=w)
    rnd = random.Random(5)
    shapes = [[(0, -1), (0, 1)], [(-0.6, -1), (0.6, 0), (-0.6, 1)], [(-0.7, 1), (0, -1), (0.7, 1)]]
    for k in range(8 * 3):
        a = k / 24 * math.tau
        rr = 0.415 * size
        x, y = c + math.cos(a) * rr, c + math.sin(a) * rr
        sh = shapes[k % 3]
        pts = []
        for px, py in sh:
            # (each glyph stood along the radius, 18 px tall)
            gx, gy = px * 7, py * 11
            pts.append((x + gx * -math.sin(a) + gy * math.cos(a), y + gx * math.cos(a) + gy * math.sin(a)))
        d.line(pts, fill=255, width=4)
    # (the inner star: eight spokes)
    for k in range(8):
        a = k / 8 * math.tau
        d.line((c + math.cos(a) * 0.08 * size, c + math.sin(a) * 0.08 * size, c + math.cos(a) * 0.19 * size, c + math.sin(a) * 0.19 * size), fill=255, width=3)
    from PIL import ImageChops
    ImageChops.lighter(im, im.filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * 0.7)).save(path)
    return path


def disc_top(core):
    """The disc's top: a blue glass of light, brightest at its middle, the runes burning on it (an image), see-through at the edge."""
    m, nt = mat('top')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(RUNES)
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs[0])
    dx = mth(nt, 'SUBTRACT', sep.outputs['X'], 0.5, False)
    dy = mth(nt, 'SUBTRACT', sep.outputs['Y'], 0.5, False)
    r = mth(nt, 'MULTIPLY', mth(nt, 'SQRT', mth(nt, 'ADD', mth(nt, 'MULTIPLY', dx, dx, False), mth(nt, 'MULTIPLY', dy, dy, False), False)), 2.0, False)
    base = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'POWER', r, 2.2))
    a = mth(nt, 'ADD', mth(nt, 'MULTIPLY', base, 0.7), mth(nt, 'MULTIPLY', img.outputs['Color'], 0.5))
    # (a deep blue glass, the runes burning bright on it)
    col = ramp(nt, mth(nt, 'ADD', mth(nt, 'MULTIPLY', img.outputs['Color'], 0.9), mth(nt, 'MULTIPLY', base, 0.12)),
               [(0.0, L(tuple(c * 0.25 for c in core)) + (1,)), (0.2, L(tuple(c * 0.55 for c in core)) + (1,)), (0.6, L(core) + (1,)), (1.0, L(tuple(c * 0.25 + 0.75 for c in core)) + (1,))])
    glow(nt, col.outputs['Color'], a, 1.6)
    return m


def add(kind, m=None, **kw):
    if kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('v', 64), radius=1, depth=1)
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('w', 0.06), major_segments=96, minor_segments=12)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=kw.get('v', 10), radius1=1, radius2=0, depth=1)
    elif kind == 'ico':
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=kw.get('sub', 2), radius=1)
    elif kind == 'plane':
        bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    if kw.get('smooth', True) and kind != 'plane':
        bpy.ops.object.shade_smooth()
    if m is not None:
        o.data.materials.append(m)
    return o


def curve(pts, width, m):
    cu = bpy.data.curves.new('c', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], q[2], 1)
    o = bpy.data.objects.new('c', cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def build_disc(rid, cfg):
    """The disc and its ornaments, standing still; returns the parts the loop moves: the rune top, and the specks (each with its step)."""
    core = cfg.get('core', BLUE)
    under = cfg.get('glow', core)
    # (the glow under it, and the soft halo round it)
    halo = add('ico', soft(under, 0.55, 0.5, 2.2)[0], sub=3)
    halo.scale = (1.25, 1.25, 0.45)
    halo.location = (0, 0, -0.2)
    beam = add('cone', soft(under, 0.45, 0.4, 2.5)[0], v=32)
    beam.scale = (0.8, 0.8, 0.9)
    beam.rotation_euler = (math.pi, 0, 0)
    beam.location = (0, 0, -0.45)
    # (the slab: its side a dark blue band, its top the runes)
    slab = add('cyl', solid((0.05, 0.12, 0.3), 0.3, 0.2, 0.6, core), v=64)
    slab.scale = (0.98, 0.98, 0.08)
    slab.location = (0, 0, -0.04)
    top = add('plane', disc_top(core))
    top.scale = (1.92, 1.92, 1)
    top.location = (0, 0, 0.005)
    # (the rim, in the ruler's own stuff)
    rim = add('torus', solid(cfg['rim'], 0.35, 0.8, cfg['rim_glow'], cfg['speck']), w=0.07)
    rim.location = (0, 0, 0.0)
    r = random.Random(hash(rid) & 0xffff)
    orn = cfg['orn']
    if orn == 'icicles':
        m = solid((0.8, 0.92, 1.0), 0.1, 0.0, 0.5, (0.7, 0.88, 1.0))
        for k in range(14):
            a = k / 14 * math.tau + r.uniform(-0.1, 0.1)
            ic = add('cone', m, v=6)
            ln = r.uniform(0.2, 0.42)
            ic.scale = (0.05, 0.05, ln)
            ic.rotation_euler = (math.pi, 0, 0)
            ic.location = (math.cos(a) * 0.98, math.sin(a) * 0.98, -0.05 - ln / 2)
        frost = add('torus', soft((0.9, 0.97, 1.0), 0.8, 0.5, 1.8)[0], w=0.1)
        frost.scale = (1.02, 1.02, 0.6)
    elif orn == 'cracks':
        m = lit((1.0, 0.45, 0.1), 2.5)[0]
        for k in range(10):
            a = k / 10 * math.tau + r.uniform(-0.2, 0.2)
            pts = [(math.cos(a) * rr, math.sin(a) * rr, 0.02) for rr in (0.92, 1.0, 1.06)]
            pts = [(x + r.uniform(-0.03, 0.03), y + r.uniform(-0.03, 0.03), z) for x, y, z in pts]
            curve(pts, 0.012, m)
    elif orn == 'flames':
        m = lit((1.0, 0.45, 0.08), 2.2)[0]
        for k in range(12):
            a = k / 12 * math.tau
            f = add('cone', m, v=8)
            h = r.uniform(0.1, 0.22)
            f.scale = (0.05, 0.05, h)
            f.location = (math.cos(a), math.sin(a), 0.04 + h / 2)
    elif orn == 'filigree':
        m = solid((1.0, 0.78, 0.3), 0.25, 1.0, 0.4)
        for k in range(24):
            a = k / 24 * math.tau
            b = add('ico', m, sub=1)
            b.scale = (0.035,) * 3
            b.location = (math.cos(a) * 1.08, math.sin(a) * 1.08, 0.0)
        for k in range(8):
            a = k / 8 * math.tau
            pts = [(math.cos(a + d) * (1.0 + 0.1 * math.sin(d * 9)), math.sin(a + d) * (1.0 + 0.1 * math.sin(d * 9)), 0.05) for d in [i * 0.05 for i in range(9)]]
            curve(pts, 0.012, m)
    elif orn == 'antlers':
        m = solid((0.62, 0.6, 0.56), 0.4, 0.9, 0.25, (0.9, 0.75, 0.45))
        for side in (-1, 1):
            base = (side * 0.98, 0.2, 0.02)
            main = [base, (side * 1.12, 0.15, 0.2), (side * 1.18, 0.1, 0.42), (side * 1.1, 0.05, 0.6)]
            curve(main, 0.035, m)
            for t, ln in ((1, 0.2), (2, 0.18)):
                p = main[t]
                curve([p, (p[0] + side * 0.1, p[1] - 0.05, p[2] + ln)], 0.025, m)
    elif orn == 'crescent':
        m = solid((0.92, 0.9, 1.0), 0.2, 0.7, 0.8, (0.8, 0.75, 1.0))
        pts = [(math.cos(a) * 0.36, 0.8, 0.42 + math.sin(a) * 0.36) for a in [math.pi * (0.15 + 0.7 * i / 20) + math.pi * 0.5 for i in range(21)]]
        curve(pts, 0.04, m)
    elif orn == 'stars':
        m = lit((1.0, 0.97, 0.85), 2.5)[0]
        for k in range(8):
            a = k / 8 * math.tau
            s = add('ico', m, sub=1)
            s.scale = (0.045,) * 3
            s.location = (math.cos(a) * 1.0, math.sin(a) * 1.0, 0.07)
    elif orn == 'buds':
        m = solid((0.9, 0.3, 0.45), 0.5, 0.0, 0.3)
        lm = solid((0.25, 0.5, 0.25), 0.6, 0.0)
        for k in range(10):
            a = k / 10 * math.tau
            b = add('ico', m, sub=2)
            b.scale = (0.07, 0.07, 0.06)
            b.location = (math.cos(a) * 1.0, math.sin(a) * 1.0, 0.05)
            l = add('ico', lm, sub=1)
            l.scale = (0.08, 0.03, 0.015)
            l.rotation_euler = (0, 0, a + 1.2)
            l.location = (math.cos(a + 0.2) * 1.02, math.sin(a + 0.2) * 1.02, 0.02)
    elif orn == 'bolts':
        m = lit((0.7, 0.95, 1.0), 3.0)[0]
        for k in range(6):
            a = k / 6 * math.tau + 0.3
            pts = [(math.cos(a) * 1.0, math.sin(a) * 1.0, 0.0), (math.cos(a) * 1.08, math.sin(a) * 1.08, -0.15), (math.cos(a) * 1.0, math.sin(a) * 1.0, -0.25), (math.cos(a) * 1.1, math.sin(a) * 1.1, -0.42)]
            curve(pts, 0.012, m)
    elif orn == 'rays':
        m = soft((1.0, 0.85, 0.35), 1.6, 0.4, 1.4)[0]
        for k in range(12):
            a = k / 12 * math.tau
            c = add('cone', m, v=8)
            c.scale = (0.05, 0.05, 0.32)
            c.rotation_euler = (0, math.pi / 2, a)
            c.location = (math.cos(a) * 1.22, math.sin(a) * 1.22, 0.0)
        sc = solid((1.0, 0.78, 0.3), 0.3, 1.0, 0.3)
        for k in range(32):
            a = k / 32 * math.tau
            s = add('ico', sc, sub=1)
            s.scale = (0.045, 0.045, 0.025)
            s.location = (math.cos(a) * 0.99, math.sin(a) * 0.99, 0.05)
    return top


def speck_mesh(shed, colour):
    """One shed speck: its mesh and its see-through value node."""
    if shed in ('snow', 'mote', 'spray', 'cinder'):
        m, v = soft(colour, {'snow': 1.8, 'mote': 2.0, 'spray': 1.6, 'cinder': 2.8}[shed], 0.5, 1.0)
        o = add('ico', m, sub=1)
        s = {'snow': 0.06, 'mote': 0.05, 'spray': 0.045, 'cinder': 0.045}[shed]
        o.scale = (s, s, s)
    elif shed == 'wisp':
        m, v = soft(colour, 1.4, 0.5, 1.6)
        o = add('ico', m, sub=2)
        o.scale = (0.07, 0.07, 0.13)
    elif shed == 'star':
        m, v = lit(colour, 3.0)
        o = add('ico', m, sub=1)
        o.scale = (0.03, 0.03, 0.03)
    elif shed == 'petal':
        m, nt = mat('petal')
        v = value(nt, 1.0)
        glow(nt, L(colour) + (1,), v, 1.1)
        o = add('ico', m, sub=2)
        o.scale = (0.07, 0.045, 0.012)
    return o, v


def place_speck(o, v, cfg, a, u, rr, kind_spread):
    """A speck at its life's share `u`: out of the rim at angle `a`, then down (snow, petals, spray), up (cinders, wisps, motes) or round."""
    move = cfg['move']
    x, y = math.cos(a) * rr, math.sin(a) * rr
    if move == 'fall':
        z = -0.05 - 1.25 * u
        x += math.sin(u * 6 + a) * 0.08
    elif move == 'rise':
        z = 0.05 + 0.9 * u
        x *= 1 - 0.25 * u
        y *= 1 - 0.25 * u
    else:
        z = 0.1 + 0.4 * math.sin(u * math.pi) + 0.15 * u
        ang = a + u * 1.2
        x, y = math.cos(ang) * rr * 1.1, math.sin(ang) * rr * 1.1
    o.location = (x, y, z)
    o.rotation_euler = (u * 5, u * 3 + a, a)
    alpha = math.sin(math.pi * u)
    if cfg['shed'] == 'star':
        alpha = max(0.0, math.sin(math.pi * u)) * (0.5 + 0.5 * math.sin(u * math.tau * 3))
    v.outputs[0].default_value = max(0.0, min(1.0, alpha))
    o.hide_render = alpha <= 0.01


def render_loop(rid, cfg):
    reset(CELL, DISC_Y)
    top = build_disc(rid, cfg)
    r = random.Random(7)
    specks = []
    for i in range(18 if cfg['shed'] != 'star' else 14):
        o, v = speck_mesh(cfg['shed'], cfg['speck'])
        specks.append((o, v, r.uniform(0, math.tau), (i * 0.618034) % 1.0, r.uniform(0.75, 1.05)))
    d = os.path.join(OUT, rid)
    os.makedirs(d, exist_ok=True)
    for f in range(FRAMES):
        t = f / FRAMES
        top.rotation_euler = (0, 0, t * math.tau / 8)
        for o, v, a, ph, rr in specks:
            place_speck(o, v, cfg, a, (t + ph) % 1.0, rr, 1)
        bpy.context.scene.render.filepath = os.path.join(d, f'{f:03d}.png')
        bpy.ops.render.render(write_still=True)


def render_trail(rid, cfg):
    """One shed speck's life as it is left behind on the march: it appears, drifts and fades (the page lays many along the way)."""
    reset(TRAIL_CELL, 0.5)
    o, v = speck_mesh(cfg['shed'], cfg['speck'])
    o.scale = tuple(s * 1.6 for s in o.scale)
    d = os.path.join(OUT, rid + '-trail')
    os.makedirs(d, exist_ok=True)
    for f in range(TRAIL):
        u = (f + 0.5) / TRAIL
        o.location = (0, 0, {'fall': -0.25 * u, 'rise': 0.25 * u}.get(cfg['move'], 0.1 * math.sin(u * math.pi)))
        o.rotation_euler = (u * 4, u * 2, 0)
        v.outputs[0].default_value = max(0.0, min(1.0, (1 - u) * min(1.0, u * 4)))
        bpy.context.scene.render.filepath = os.path.join(d, f'{f:03d}.png')
        bpy.ops.render.render(write_still=True)


RUNES = rune_image(os.path.join(OUT, 'runes.png'))
only = [k for k in os.environ.get('ONLY', '').split(',') if k]
for rid, cfg in RULERS.items():
    if only and rid not in only:
        continue
    render_loop(rid, cfg)
    render_trail(rid, cfg)
    print('rendered', rid, flush=True)
