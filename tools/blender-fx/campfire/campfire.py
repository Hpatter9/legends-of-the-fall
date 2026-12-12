"""OVERLOOK-FIRE: the Battle Overlook's campfire (docs/notes/overlook-fire.md), staged in Blender: a ring of rough stones round a bed
of ash, a tepee of split logs charred at their feet with embers glowing in their cracks, lit by the fire from inside; and the flame
over it, tongues climbing through it in one seamless loop of FRAMES frames. Seen from above at the overlook's angle (TILT).

Run: python3 tools/blender-fx/campfire/campfire.py <out dir>      (then pack.py beside it)

Two passes, both see-through: `base` (the stones and logs, one still), and `flame` (the flame's frames; the logs and stones are in
the pass as holdouts, so a log in front of the flame still hides its foot). Rendered at SS times the kept size, to
<out>/base.png and <out>/flame/NNN.png; `pack.py` shrinks them to the heroes' pixel density and cuts the palette.
The flame is light on sheets facing the camera, as the war table's ghost flame is (`ranks/flame.py`), in the fire's colours.
"""
import math, os, random, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
import bmesh
from askel import glow, mat, mth, ramp, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 4.0
CELL_W, CELL_H = 150, 170   # kept px a frame (wide enough for the stones' shadows)
PX = 52                     # kept px a unit
TILT = 32                   # the camera's tilt down (degrees): the ring's depth is about half its width, as the ledge's is
FRAMES = 16
# (the ring's middle sits this far below the frame's middle, in units: the flame rises above it)
GROUND_DOWN = 0.62
STONES = 11
RING = 0.66


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '32'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 2
    sc.cycles.transparent_max_bounces = 64
    sc.render.film_transparent = True
    sc.render.resolution_x = round(CELL_W * SS)
    sc.render.resolution_y = round(CELL_H * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.014, 0.03, 1)
    sc.world = w
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = CELL_H / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    rx = math.radians(90 - TILT)
    ob.rotation_euler = (rx, 0, 0)
    d = 30
    sc.render.resolution_x = round(CELL_W * SS)
    # (aimed above the ring's middle, so the ring sits GROUND_DOWN below the frame's middle)
    ob.location = (0, -d * math.sin(rx), d * math.cos(rx) + GROUND_DOWN / math.cos(math.radians(TILT)))
    sc.camera = ob
    return sc


def solid(name, colour, rough=0.85, noise_dark=0.0, scale=6.0):
    """A plain surface (stone, bark, ash), darkened in patches by a noise so it is not one flat colour."""
    m, nt = mat(name)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = rough
    if noise_dark:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 4
        r = ramp(nt, n.outputs['Fac'], [(0.35, tuple(c * (1 - noise_dark) for c in colour[:3]) + (1,)), (0.7, colour)])
        nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = colour
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def log_mat():
    """Bark, charred black toward the fire's heart (the log's low end, by its height), embers glowing in the char's cracks."""
    m, nt = mat('log')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = 0.9
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    z = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], z.inputs[0])
    # (char: 1 at the ground, 0 from 0.45 units up)
    char = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', z.outputs['Z'], 0.45))
    bark = solid  # (unused name kept short)
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 14
    n.inputs['Detail'].default_value = 3
    nt.links.new(geo.outputs['Position'], n.inputs['Vector'])
    col = ramp(nt, n.outputs['Fac'], [(0.4, (0.10, 0.055, 0.03, 1)), (0.65, (0.24, 0.14, 0.07, 1))])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    nt.links.new(char.outputs[0], mixc.inputs['Factor'])
    nt.links.new(col.outputs['Color'], mixc.inputs[6])
    mixc.inputs[7].default_value = (0.02, 0.016, 0.014, 1)
    nt.links.new(mixc.outputs[2], b.inputs['Base Color'])
    # (the cracks: a fine voronoi's edges, where the char is)
    v = nt.nodes.new('ShaderNodeTexVoronoi')
    v.feature = 'DISTANCE_TO_EDGE'
    v.inputs['Scale'].default_value = 22
    nt.links.new(geo.outputs['Position'], v.inputs['Vector'])
    crack = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', v.outputs['Distance'], 0.05)), mth(nt, 'MULTIPLY', char, 1.3))
    nt.links.new(crack.outputs[0], b.inputs['Emission Strength'])
    b.inputs['Emission Color'].default_value = (1.0, 0.32, 0.05, 1)
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def rock(seed, loc, size, m):
    random.seed(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    o = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:
        v.co *= 1 + (random.random() - 0.5) * 0.35
    # (flat on the ground)
    for v in bm.verts:
        if v.co.z < -0.25:
            v.co.z = -0.25 + (v.co.z + 0.25) * 0.2
    bm.to_mesh(o.data)
    bm.free()
    o.scale = size
    o.location = loc
    o.rotation_euler = (0, 0, random.random() * math.pi)
    for p in o.data.polygons:
        p.use_smooth = False
    o.data.materials.append(m)
    return o


def logs(m):
    """Five split logs leaning in to a point over the middle, a tepee, and two short ones lying across the ash."""
    out = []
    for i in range(5):
        th = 2 * math.pi * i / 5 + 0.4
        foot = (0.42 * math.cos(th), 0.42 * math.sin(th), 0.04)
        top = (0.05 * math.cos(th + 2.6), 0.05 * math.sin(th + 2.6), 0.72 + 0.06 * (i % 2))
        dx, dy, dz = (top[j] - foot[j] for j in range(3))
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=0.065 - 0.008 * (i % 2), depth=ln)
        o = bpy.context.object
        o.location = tuple((foot[j] + top[j]) / 2 for j in range(3))
        o.rotation_euler = (0, math.acos(dz / ln), math.atan2(dy, dx))
        o.data.materials.append(m)
        out.append(o)
    for i, (x, y, a) in enumerate(((-0.12, -0.2, 0.3), (0.16, 0.18, -0.9))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=0.06, depth=0.7)
        o = bpy.context.object
        o.location = (x, y, 0.06)
        o.rotation_euler = (math.radians(90), 0, a)
        o.data.materials.append(m)
        out.append(o)
    return out


def ground():
    stone = solid('stone', (0.2, 0.18, 0.165, 1), 0.85, 0.5, 5)
    ash = solid('ash', (0.09, 0.08, 0.075, 1), 1.0, 0.5, 9)
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=RING * 0.9, depth=0.02)
    bed = bpy.context.object
    bed.location = (0, 0, 0.0)
    bed.data.materials.append(ash)
    parts.append(bed)
    for i in range(STONES):
        th = 2 * math.pi * (i + 0.5) / STONES
        s = 0.15 + 0.04 * ((i * 5) % 3) / 2
        parts.append(rock(11 + i * 7, (RING * math.cos(th), RING * math.sin(th), 0.07), (s * 1.15, s, s * 0.85), stone))
    parts += logs(log_mat())
    return parts


def lights():
    # (the fire, low in the tepee: the stones' inner faces and the logs catch it)
    li = bpy.data.lights.new('fire', 'POINT')
    li.energy = 70
    li.color = (1.0, 0.52, 0.2)
    li.shadow_soft_size = 0.25
    o = bpy.data.objects.new('fire', li)
    o.location = (0, 0, 0.42)
    bpy.context.scene.collection.objects.link(o)
    # (the dusk: a faint cool light from high on the left, so the far side of the stones is not black)
    sun = bpy.data.lights.new('dusk', 'SUN')
    sun.energy = 0.5
    sun.color = (0.55, 0.6, 0.9)
    so = bpy.data.objects.new('dusk', sun)
    so.rotation_euler = (math.radians(50), math.radians(-30), 0)
    bpy.context.scene.collection.objects.link(so)


def flame_mat(seed, strength, tall):
    """A tongue of fire: a flame-shaped sheet with tongues climbing through it; the climb loops (two noises a whole rise apart,
    cross-faded through the strip). Pale yellow at the heart, orange, then red at its ragged edges."""
    m, nt = mat('flame')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    phase = value(nt)
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    def flame_noise(shift):
        c = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(mth(nt, 'MULTIPLY', u, 4.2, False).outputs[0], c.inputs['X'])
        nt.links.new(mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', v, 1.6, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', phase, shift, False), 1.6, False), False).outputs[0], c.inputs['Y'])
        c.inputs['Z'].default_value = seed
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 2.4
        n.inputs['Detail'].default_value = 3
        n.inputs['Roughness'].default_value = 0.55
        nt.links.new(c.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    n0, n1 = flame_noise(0.0), flame_noise(1.0)
    noise = mth(nt, 'ADD', mth(nt, 'MULTIPLY', n0, mth(nt, 'SUBTRACT', 1.0, phase)), mth(nt, 'MULTIPLY', n1, phase))
    half = mth(nt, 'MULTIPLY', mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, v), 0.6), 0.48)
    off = mth(nt, 'ABSOLUTE', mth(nt, 'ADD', mth(nt, 'SUBTRACT', u, 0.5, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, 0.5, False), mth(nt, 'MULTIPLY', v, 0.55, False), False), False))
    inside = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', off, mth(nt, 'ADD', half, 0.001, False)))
    foot = mth(nt, 'MULTIPLY', v, 7.0)
    licks = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, mth(nt, 'MULTIPLY', v, 0.34 / tall, False), False), 2.0)
    heat = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'POWER', inside, 0.75), licks), foot)
    # (dark gaps: a finer noise climbing faster cuts holes through the upper flame, so the tongues split and curl)
    gc = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(mth(nt, 'MULTIPLY', u, 7.0, False).outputs[0], gc.inputs['X'])
    nt.links.new(mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', v, 3.0, False), mth(nt, 'MULTIPLY', phase, 3.0, False), False).outputs[0], gc.inputs['Y'])
    gc.inputs['Z'].default_value = seed * 3.1
    gn = nt.nodes.new('ShaderNodeTexNoise')
    gn.inputs['Scale'].default_value = 2.0
    gn.inputs['Detail'].default_value = 2
    nt.links.new(gc.outputs[0], gn.inputs['Vector'])
    gap = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', gn.outputs['Fac'], 0.58), 3.0), mth(nt, 'MULTIPLY', v, 1.4))
    alpha = mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', heat, 0.3), 2.2), gap)
    # (the colour: white-yellow at the hot heart low down, through orange, to red at the tips)
    tone = mth(nt, 'MULTIPLY', heat, mth(nt, 'SUBTRACT', 1.12, mth(nt, 'MULTIPLY', v, 0.75, False), False))
    col = ramp(nt, tone, [(0.12, (0.35, 0.03, 0.01, 1)), (0.32, (0.85, 0.1, 0.01, 1)), (0.52, (1.0, 0.33, 0.03, 1)), (0.72, (1.0, 0.6, 0.12, 1)), (0.9, (1.0, 0.86, 0.42, 1)), (1.0, (1.0, 0.97, 0.8, 1))])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', alpha, strength), 1.0)
    return m, phase


def holdout():
    m, nt = mat('holdout')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    h = nt.nodes.new('ShaderNodeHoldout')
    nt.links.new(h.outputs[0], out.inputs['Surface'])
    return m


def base():
    sc = reset()
    ground()
    lights()
    sc.render.filepath = os.path.join(OUT, 'base.png')
    bpy.ops.render.render(write_still=True)
    print('rendered base', flush=True)


def shade():
    """The shadows the stones and logs throw on the ground round the fire, by the fire's own light: a shadow catcher under them, the
    stones and logs themselves held out (the base is drawn over), the dusk throwing none."""
    sc = reset()
    hold = holdout()
    for o in ground():
        o.data.materials.clear()
        o.data.materials.append(hold)
    lights()
    for ob in bpy.data.objects:
        if ob.type == 'LIGHT' and ob.data.type == 'SUN':
            ob.data.use_shadow = False
    bpy.ops.mesh.primitive_plane_add(size=8)
    g = bpy.context.object
    g.location = (0, 0, -0.005)
    g.is_shadow_catcher = True
    sc.render.filepath = os.path.join(OUT, 'shade.png')
    bpy.ops.render.render(write_still=True)
    print('rendered shade', flush=True)


SHEETS = [  # (x, y, width, height, seed): the tongues, the tallest at the middle
    (0.0, 0.04, 0.7, 1.5, 1.7),
    (-0.22, -0.02, 0.5, 1.05, 4.1),
    (0.23, -0.01, 0.5, 1.2, 6.3),
    (-0.1, 0.14, 0.45, 1.3, 8.9),
    (0.13, 0.12, 0.42, 0.95, 11.2),
    (0.03, -0.17, 0.6, 0.75, 13.5),
    (-0.3, 0.08, 0.36, 0.7, 15.8),
    (0.32, 0.06, 0.36, 0.8, 17.2),
]


def flame():
    sc = reset()
    hold = holdout()
    for o in ground():
        o.data.materials.clear()
        o.data.materials.append(hold)
    phases = []
    for x, y, wd, ht, seed in SHEETS:
        bpy.ops.mesh.primitive_plane_add(size=1)
        f = bpy.context.object
        # (each sheet faces the camera)
        f.rotation_euler = (math.radians(90 - TILT), 0, 0)
        f.scale = (wd, ht, 1)
        f.location = (x, y, 0.08 + 0.5 * ht * math.cos(math.radians(TILT)))
        m, ph = flame_mat(seed, 1.0, ht)
        f.data.materials.append(m)
        phases.append(ph)
    os.makedirs(os.path.join(OUT, 'flame'), exist_ok=True)
    for i in range(FRAMES):
        t = i / FRAMES
        for ph in phases:
            ph.outputs[0].default_value = t
        sc.render.filepath = os.path.join(OUT, 'flame', f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
    print('rendered flame', flush=True)


if True:
    for p in os.environ.get('ONLY', 'base,flame,shade').split(','):
        {'base': base, 'flame': flame, 'shade': shade}[p]()
