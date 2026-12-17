# RAVENS 4 (docs/notes/ravens-4.md): the ravens' currency icon, rendered in Blender from code in place of the summoning stone's painted gem:
# a raven, wings half raised, a sealed letter in its beak, lit warm from the front with a violet rim behind (the old stone's colour, so the
# currency is still known at a glance). Written to out/ravens/icon/raven.png (512 x 512, clear ground); tools/ravens/icon/pack.py outlines
# it in the ART-SWEEP icons' way and writes the icon at its sizes.
#   pip install bpy pillow numpy
#   python3 tools/ravens/icon/build.py [--samples 96]
import math, os, sys
import bpy, bmesh
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, 'out', 'ravens', 'icon')
os.makedirs(OUT, exist_ok=True)
args = sys.argv
SAMPLES = int(args[args.index('--samples') + 1]) if '--samples' in args else 96

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 512
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'
w = bpy.data.worlds.new('w')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.06, 0.05, 0.09, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.25
sc.world = w

def mat(name, rgb, rough=0.5, metal=0.0, coat=0.0, emit=None, power=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = power
    return m

FEATHER = mat('feather', (0.028, 0.03, 0.046), rough=0.48, coat=0.15)
BEAK = mat('beak', (0.05, 0.05, 0.06), rough=0.3)
EYE = mat('eye', (0.01, 0.01, 0.01), rough=0.05, coat=1.0)
GLINT = mat('glint', (1, 1, 1), emit=(1, 1, 1), power=4)
PAPER = mat('paper', (0.80, 0.68, 0.48), rough=0.85)
PAPER2 = mat('paper2', (0.62, 0.50, 0.33), rough=0.9)
WAX = mat('wax', (0.42, 0.03, 0.03), rough=0.45, coat=0.2)
GOLD = mat('gold', (0.95, 0.68, 0.25), rough=0.3, metal=1.0)
# (the feathers' grain: a fine stretched noise as bump)
nt = FEATHER.node_tree
tex = nt.nodes.new('ShaderNodeTexNoise')
tex.inputs['Scale'].default_value = 60.0
tex.inputs['Detail'].default_value = 6.0
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (1.0, 1.0, 6.0)
tc = nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
nt.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
bp = nt.nodes.new('ShaderNodeBump')
bp.inputs['Strength'].default_value = 0.35
nt.links.new(tex.outputs['Fac'], bp.inputs['Height'])
nt.links.new(bp.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])

def ell(loc, r, scale, m, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=r)
    me = bpy.data.meshes.new('e')
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new('e', me)
    sc.collection.objects.link(o)
    o.location, o.scale, o.rotation_euler = loc, scale, rot
    o.data.materials.append(m)
    return o

def cone(loc, r1, r2, depth, m, rot=(0, 0, 0), n=16):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=depth)
    me = bpy.data.meshes.new('c')
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new('c', me)
    sc.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    o.data.materials.append(m)
    return o

def slab(loc, size, m, rot=(0, 0, 0), bevel=0.02):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new('s')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('s', me)
    sc.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = 2
    return o

# (the raven faces -x, the viewer's left; y is away from the camera, z up)
ell((0.2, 0, 0.0), 0.62, (1.6, 0.74, 0.78), FEATHER, rot=(0, -0.4, 0))                    # body
ell((-0.78, 0, 0.5), 0.4, (1.15, 0.9, 0.95), FEATHER, rot=(0, 0.15, 0))                    # head
ell((-0.45, 0, 0.2), 0.38, (1.1, 0.85, 1.0), FEATHER, rot=(0, -0.5, 0))                    # neck, its shaggy throat
for k in range(4):
    ell((-0.62 + k * 0.05, -0.02, 0.02 - k * 0.07), 0.13, (0.6, 0.9, 1.6), FEATHER, rot=(0, 0.5, 0))
cone((-1.36, 0, 0.42), 0.2, 0.02, 0.85, BEAK, rot=(0, -math.pi / 2 - 0.2, 0))              # the heavy beak
ell((-1.08, 0, 0.54), 0.12, (1.4, 1.0, 0.7), BEAK)                                          # its base
ell((-0.98, -0.31, 0.66), 0.075, (1, 1, 1), EYE)                                            # eye
ell((-1.0, -0.37, 0.69), 0.02, (1, 1, 1), GLINT)
# (the wings spread up and back, heraldic: a fan of long primaries each, coverts over their roots)
for side, y in ((-1, -0.42), (1, 0.42)):
    for k in range(7):
        a = 0.75 + k * 0.16
        L = 1.25 + k * 0.1
        x = 0.25 + math.cos(a) * L * 0.55
        z = 0.45 + math.sin(a) * L * 0.62
        ell((x, y * (1.0 + 0.12 * k), z), 0.55, (0.26, 0.06, 1.15), FEATHER, rot=(side * 0.22, -a + math.pi / 2, 0))
    ell((0.3, y * 0.95, 0.55), 0.5, (0.95, 0.12, 0.6), FEATHER, rot=(side * 0.2, -0.85, 0))
# (the tail, a long wedge behind and below)
for k in range(5):
    ell((1.25, (k - 2) * 0.08, -0.38), 0.55, (1.0, 0.1, 0.14), FEATHER, rot=(0, 0.32, (k - 2) * 0.1))
# (the legs and feet)
for y in (-0.16, 0.16):
    cone((0.1, y, -0.72), 0.05, 0.04, 0.42, BEAK)
    for k in (-1, 0, 1):
        cone((0.0, y + k * 0.06, -0.93), 0.035, 0.006, 0.3, BEAK, rot=(0, -math.pi / 2 - 0.25, k * 0.5))
# (the sealed letter in its beak: an envelope of old paper, its flap's edges, the red wax seal pressed with a gilt crest)
LET = (-1.72, -0.06, 0.16)
R = (0.18, 0, 0.2)
slab(LET, (0.9, 0.05, 0.62), PAPER, rot=R)
for sx in (-1, 1):
    f = slab((LET[0] + sx * 0.22, LET[1] - 0.035, LET[2] + 0.12), (0.5, 0.01, 0.025), PAPER2, rot=(R[0], sx * 0.55, R[2]), bevel=0)
# (the seal: a flat disc of wax with a puddled rim, the crest pressed into it)
cone((LET[0], LET[1] - 0.06, LET[2] - 0.04), 0.16, 0.14, 0.04, WAX, rot=(math.pi / 2 + R[0], 0, R[2]), n=24)
for k in range(9):
    a = k * 2 * math.pi / 9
    ell((LET[0] + math.cos(a) * 0.145, LET[1] - 0.06, LET[2] - 0.04 + math.sin(a) * 0.145), 0.032, (1, 0.5, 1), WAX)
cone((LET[0], LET[1] - 0.085, LET[2] - 0.04), 0.06, 0.05, 0.012, GOLD, rot=(math.pi / 2 + R[0], 0, R[2]), n=6)

def lamp(kind, loc, energy, color, size=1.0, target=(0, 0, 0)):
    ld = bpy.data.lights.new(kind, kind)
    ld.energy = energy
    ld.color = color
    if kind == 'AREA':
        ld.size = size
    o = bpy.data.objects.new(kind, ld)
    sc.collection.objects.link(o)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o

lamp('AREA', (-3.5, -4.5, 4.0), 900, (1.0, 0.86, 0.7), size=3.0)          # key: warm, front left above
lamp('AREA', (3.5, 3.0, 2.5), 1100, (0.62, 0.42, 1.0), size=2.5)           # rim: violet, behind right (the old stone's colour)
lamp('AREA', (0.5, -5.0, -1.5), 160, (0.55, 0.6, 1.0), size=4.0)           # fill: cool, low front

cam = bpy.data.cameras.new('cam')
cam.lens = 85
co = bpy.data.objects.new('cam', cam)
sc.collection.objects.link(co)
co.location = (-2.0, -9.5, 1.9)
co.rotation_euler = (Vector((-0.3, 0, 0.3)) - Vector(co.location)).to_track_quat('-Z', 'Y').to_euler()
sc.camera = co
sc.render.filepath = os.path.join(OUT, 'raven.png')
bpy.ops.render.render(write_still=True)
print('wrote', sc.render.filepath)
