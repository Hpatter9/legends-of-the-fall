"""WAR-TABLE-RANKS: the legendary base's ghostly flame (docs/notes/war-table-ranks.md), staged in Blender: pale blue-white spectral
tongues licking slowly up off an octagonal plinth's rim, seen from above at the war table's angle, and a thin glow along the rim. One
seamless loop of FRAMES frames, rendered twice: the flames behind the rim's middle (`back`, drawn under the piece) and those before it
(`front`, drawn over it, fainter, so the figure stands inside the fire and still shows).

Run: python3 tools/blender-fx/ranks/flame.py <out dir>          (then pack.py beside it)

Nothing is a model: the flames are light on sheets facing the camera (the rune stones' ghost flame, `runes.py`, slowed and paled), the
rim's glow a thin ring. The ring is RX units across its half-width; the game lays it on the plinth's top by `RING` in the data.
Rendered at twice the kept size, see-through, to <out>/<pass>/NNN.png.
"""
import math, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'runes'))
import bpy
from askel import glow, mat, mth, ramp, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL_W, CELL_H = 256, 256   # kept px a frame
PX = 100                    # kept px a unit
RX = 1.0                    # the rim's half-width (units): 100 kept px
TILT = 24                   # the camera's tilt down (degrees): the plinths' top faces are about 0.4 as deep as wide
FRAMES = 16
# (the colour of the flame, screen: a pale spectral blue-white)
COLOUR = tuple(c ** 2.2 for c in (0.50, 0.76, 1.0))
# (the rim's middle sits this far below the frame's middle, in units: the flames rise above it)
RIM_DOWN = 0.62
# (the octagon's corners round the ring: the flames gather at them a little)
SHEETS = 14


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '24'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 1
    sc.cycles.transparent_max_bounces = 64
    sc.render.film_transparent = True
    sc.render.resolution_x = round(CELL_W * SS)
    sc.render.resolution_y = round(CELL_H * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w')
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = CELL_W / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    rx = math.radians(90 - TILT)
    ob.rotation_euler = (rx, 0, 0)
    d = 30
    # (the camera aimed at a point above the rim's middle, so the rim sits RIM_DOWN below the frame's middle)
    ob.location = (0, -d * math.sin(rx), d * math.cos(rx) + RIM_DOWN / math.cos(math.radians(TILT)))
    sc.camera = ob
    return sc


def ghost_mat(seed, strength, tall):
    """A ghost flame: a flame-shaped sheet, tongues climbing slowly through it; the climb loops (two noises a whole rise apart,
    cross-faded through the strip). White at the heart, the pale spectral blue at the edges, thin and wispy."""
    m, nt = mat('ghost')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    phase = value(nt)
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    def flame_noise(shift):
        c = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(mth(nt, 'MULTIPLY', u, 3.2, False).outputs[0], c.inputs['X'])
        nt.links.new(mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', v, 1.2, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', phase, shift, False), 1.2, False), False).outputs[0], c.inputs['Y'])
        c.inputs['Z'].default_value = seed
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 2.2
        n.inputs['Detail'].default_value = 3
        n.inputs['Roughness'].default_value = 0.55
        nt.links.new(c.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    n0, n1 = flame_noise(0.0), flame_noise(1.0)
    noise = mth(nt, 'ADD', mth(nt, 'MULTIPLY', n0, mth(nt, 'SUBTRACT', 1.0, phase)), mth(nt, 'MULTIPLY', n1, phase))
    half = mth(nt, 'MULTIPLY', mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, v), 0.55), 0.46)
    off = mth(nt, 'ABSOLUTE', mth(nt, 'ADD', mth(nt, 'SUBTRACT', u, 0.5, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, 0.5, False), mth(nt, 'MULTIPLY', v, 0.5, False), False), False))
    inside = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', off, mth(nt, 'ADD', half, 0.001, False)))
    foot = mth(nt, 'MULTIPLY', v, 8.0)
    licks = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, mth(nt, 'MULTIPLY', v, 0.36 / tall, False), False), 2.4)
    heat = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'POWER', inside, 0.8), licks), foot)
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', heat, 0.36), 2.0)
    c = COLOUR
    col = ramp(nt, heat, [(0.3, (c[0] * 0.55, c[1] * 0.6, c[2] * 0.8, 1)), (0.7, (c[0], c[1], c[2], 1)), (1.0, (0.82, 0.93, 1.0, 1))])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', alpha, strength), 1.6)
    return m, phase


def rim_mat(strength):
    m, nt = mat('rim')
    glow(nt, COLOUR + (1,), value(nt, strength), 1.4)
    return m


def build(which):
    sc = reset()
    phases = []
    for i in range(SHEETS):
        th = 2 * math.pi * (i + 0.5) / SHEETS
        x, y = RX * math.cos(th), RX * math.sin(th)
        back = y > 0
        if (which == 'back') != back:
            continue
        bpy.ops.mesh.primitive_plane_add(size=1)
        f = bpy.context.object
        f.rotation_euler = (math.radians(90), 0, 0)
        # (the flames behind rise well over the piece's top face, those before it stay low, so the figure still shows)
        tall = (1.15 if back else 0.6) + 0.4 * ((i * 7) % 5) / 4
        f.scale = (0.66, 0.9 * tall, 1)
        # (each sheet stands with its foot on the rim)
        f.location = (x, y, 0.45 * tall - 0.06)
        m, ph = ghost_mat(1.7 + i * 2.31, 0.9 if back else 0.45, tall)
        f.data.materials.append(m)
        phases.append(ph)
    # (the rim's own glow: the half of a thin ring on this side)
    bpy.ops.mesh.primitive_torus_add(major_radius=RX, minor_radius=0.025, major_segments=96, minor_segments=8)
    ring = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.object.mode_set(mode='OBJECT')
    me = ring.data
    keep = [v.co.y > 0 for v in me.vertices] if which == 'back' else [v.co.y <= 0 for v in me.vertices]
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.delete(bm, geom=[v for v, k in zip(bm.verts, keep) if not k], context='VERTS')
    bm.to_mesh(me)
    bm.free()
    ring.data.materials.append(rim_mat(0.8 if which == 'back' else 0.5))
    os.makedirs(os.path.join(OUT, which), exist_ok=True)
    for i in range(FRAMES):
        t = i / FRAMES
        for ph in phases:
            ph.outputs[0].default_value = t
        sc.render.filepath = os.path.join(OUT, which, f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
    print('rendered', which, flush=True)


for w in ('back', 'front'):
    build(w)
