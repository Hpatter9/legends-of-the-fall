# KEEP-MAP: the test render (docs/design/keep-map.md, "The Blender castle"). A simple keep inside ring 0 of the wall, a few houses,
# a road, trees and a chimney's smoke, at the map's camera: orthographic, looking north and down at 55 degrees, the sun from the
# north-west. Renders a day still and a dusk still (lit windows and torches) and prints how long each took.
#   pip install bpy pillow      (Blender as a Python module: Cycles on the CPU, no display)
#   python3 tools/keep-map/blender/test_keep.py [out_dir] [width] [samples]
import math, os, sys, time
import bpy

OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/samples/keep-map'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 512
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 48
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = __import__('random').Random(7)

def mat(name, rgb, rough=0.8, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m

M = {
    'grass': mat('grass', (0.13, 0.22, 0.07)), 'cobble': mat('cobble', (0.32, 0.29, 0.24)), 'road': mat('road', (0.36, 0.28, 0.17)),
    'stone': mat('stone', (0.46, 0.43, 0.38)), 'stone2': mat('stone2', (0.55, 0.50, 0.42)), 'slate': mat('slate', (0.12, 0.14, 0.18), 0.6),
    'tile': mat('tile', (0.42, 0.12, 0.07), 0.6), 'timber': mat('timber', (0.25, 0.15, 0.08)), 'plaster': mat('plaster', (0.75, 0.68, 0.55)),
    'leaf': mat('leaf', (0.06, 0.16, 0.05)), 'bark': mat('bark', (0.18, 0.11, 0.06)), 'banner': mat('banner', (0.55, 0.04, 0.05), 0.5),
    'gold': mat('gold', (0.8, 0.6, 0.2), 0.3), 'water': mat('water', (0.05, 0.12, 0.18), 0.05),
    'window': mat('window', (0.05, 0.04, 0.03), 0.4, (1.0, 0.55, 0.2), 0.0), 'fire': mat('fire', (0.1, 0.05, 0.0), 1, (1.0, 0.45, 0.1), 0.0),
}
M['gold'].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1

def box(name, loc, size, m, rot=0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=(0, 0, rot))
    o = bpy.context.object; o.name = name; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); o.data.materials.append(m); return o

def cyl(name, loc, r, h, m, verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(loc[0], loc[1], loc[2] + h / 2))
    o = bpy.context.object; o.name = name; o.data.materials.append(m); return o

def cone(name, loc, r, h, m, verts=16, rot=0):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, depth=h, location=(loc[0], loc[1], loc[2] + h / 2), rotation=(0, 0, rot))
    o = bpy.context.object; o.name = name; o.data.materials.append(m); return o

def roof(name, loc, w, d, h, m, rot=0):
    # a gabled roof: a triangular prism along x
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    hw, hd = w / 2, d / 2
    v = [bm.verts.new(p) for p in [(-hw, -hd, 0), (hw, -hd, 0), (hw, hd, 0), (-hw, hd, 0), (-hw, 0, h), (hw, 0, h)]]
    for f in [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]:
        bm.faces.new([v[i] for i in f])
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (0, 0, rot); o.data.materials.append(m); return o

def crenels(cx, cy, z, length, ang, m, step=1.2):
    n = int(length / step)
    for i in range(n):
        t = (i + 0.5) / n - 0.5
        if i % 2 == 0:
            box('cren', (cx + math.cos(ang) * t * length, cy + math.sin(ang) * t * length, z + 0.35), (0.6, 0.9, 0.7), m, ang)

windows, fires = [], []
def window(loc, rot=0):
    w = box('win', loc, (0.5, 0.12, 0.8), M['window'], rot); windows.append(w)

# ground, road, river
bpy.ops.mesh.primitive_plane_add(size=200); g = bpy.context.object; g.data.materials.append(M['grass'])
box('road', (0, -30, 0.02), (4, 40, 0.05), M['road'])
box('river', (34, 0, 0.01), (8, 200, 0.05), M['water'])

# ring 0: a hexagon of wall, radius 15 m, towers at the corners, gate on the south run
R = 15
corners = [(R * math.cos(math.radians(a)), R * math.sin(math.radians(a))) for a in range(0, 360, 60)]
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=R - 0.5, depth=0.06, location=(0, 0, 0.03)); c = bpy.context.object; c.data.materials.append(M['cobble'])
for i in range(6):
    (x1, y1), (x2, y2) = corners[i], corners[(i + 1) % 6]
    cx, cy, L, ang = (x1 + x2) / 2, (y1 + y2) / 2, math.hypot(x2 - x1, y2 - y1), math.atan2(y2 - y1, x2 - x1)
    south = cy < -10
    if south:  # two halves either side of the gate
        for s in (-1, 1):
            box('wall', (cx + s * L * 0.3, cy, 2), (L * 0.4, 1.6, 4), M['stone'], ang)
            crenels(cx + s * L * 0.3, cy, 4, L * 0.4, ang, M['stone'])
        for s in (-1, 1):
            cyl('gatetower', (cx + s * 2.4, cy, 0), 1.6, 6, M['stone2']); cone('gateroof', (cx + s * 2.4, cy, 6), 1.9, 2.4, M['slate'])
        box('arch', (cx, cy, 4.5), (3.4, 1.8, 3), M['stone2'], ang)
        box('door', (cx, cy - 0.95, 1.4), (2.6, 0.1, 2.8), M['timber'], ang)
        for s in (-1, 1):
            cyl('torch', (cx + s * 1.6, cy - 1.1, 2.6), 0.12, 0.5, M['fire']); fires.append(bpy.context.object)
    else:
        box('wall', (cx, cy, 2), (L, 1.6, 4), M['stone'], ang)
        crenels(cx, cy, 4, L, ang, M['stone'])
for x, y in corners:
    cyl('tower', (x, y, 0), 2.0, 6.5, M['stone2']); cone('troof', (x, y, 6.5), 2.4, 3.2, M['slate'])
    box('pole', (x, y, 10.2), (0.1, 0.1, 1.6), M['timber']); box('pennant', (x + 0.5, y, 10.6), (1.0, 0.05, 0.5), M['banner'])

# the keep: a square donjon with corner turrets and a hall beside it
box('keep', (0, 2, 5), (8, 8, 10), M['stone2'])
crenels(0, -2, 10, 8, 0, M['stone2']); crenels(0, 6, 10, 8, 0, M['stone2'])
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl('turret', (sx * 4, 2 + sy * 4, 0), 1.3, 12, M['stone']); cone('turroof', (sx * 4, 2 + sy * 4, 12), 1.6, 3, M['slate'])
box('banner', (0, -2.05, 7), (2, 0.08, 4), M['banner']); box('bannerbar', (0, -2.1, 9.1), (2.4, 0.15, 0.15), M['gold'])
box('hall', (-7, -3, 2.2), (6, 4, 4.4), M['plaster']); roof('hallroof', (-7, -3, 4.4), 6.6, 4.6, 2.4, M['tile'])
for i in range(3):
    window((-4 + 0.0, 0, 0), 0) if False else None
for x in (-1.5, 1.5):
    window((x, -2.05, 7.5)); window((x, -2.05, 3.5))
for x in (-8.5, -7, -5.5):
    window((x, -5.05, 2.2))

# houses inside the wall and a well
for hx, hy, rot in [(7, -4, 0), (8, 3, 0.3), (-8, 5, -0.2)]:
    box('house', (hx, hy, 1.6), (3.6, 3, 3.2), M['plaster'], rot); roof('hroof', (hx, hy, 3.2), 4.0, 3.4, 1.8, M['tile'], rot)
    box('chimney', (hx + 1, hy + 0.5, 4.3), (0.6, 0.6, 1.6), M['stone'], rot)
    window((hx, hy - 1.55, 1.6), rot)
cyl('well', (4, -9, 0), 0.9, 0.9, M['stone']); roof('wellroof', (4, -9, 1.6), 2, 2, 0.8, M['timber'])

# a chimney's smoke: a few soft grey puffs rising and drifting east
smoke = mat('smoke', (0.6, 0.6, 0.6), 1)
for i in range(6):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.35 + 0.18 * i, location=(8 + 0.4 * i, 3.5 + 0.2 * i, 5.4 + 0.9 * i))
    o = bpy.context.object; o.data.materials.append(smoke)

# trees outside the wall
for _ in range(40):
    a = rnd.uniform(0, 2 * math.pi); d = rnd.uniform(20, 60)
    x, y = d * math.cos(a), d * math.sin(a) * 1.3
    if abs(x) < 4 and y < 0: continue
    if 29 < x < 39: continue
    cyl('trunk', (x, y, 0), 0.3, 1.5, M['bark'], 8)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rnd.uniform(1.4, 2.2), location=(x, y, 2.6)); o = bpy.context.object; o.data.materials.append(M['leaf'])

# the camera: orthographic, looking north, 55 degrees down
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = 48
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
pitch = math.radians(55)
dist = 120
cam.location = (0, -dist * math.cos(pitch), dist * math.sin(pitch))
cam.rotation_euler = (math.radians(90) - pitch, 0, 0)

sun_d = bpy.data.lights.new('sun', 'SUN'); sun = bpy.data.objects.new('sun', sun_d); sc.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), 0, math.radians(-135))  # from the north-west
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.render.resolution_x = W; sc.render.resolution_y = int(W * 1.5); sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'

def shot(name, sun_rgb, sun_power, sky_rgb, sky_power, lit):
    sun_d.color = sun_rgb; sun_d.energy = sun_power
    bg.inputs[0].default_value = (*sky_rgb, 1); bg.inputs[1].default_value = sky_power
    M['window'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6.0 if lit else 0.0
    M['fire'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 25.0 if lit else 2.0
    sc.render.filepath = os.path.join(OUT, name)
    t = time.time(); bpy.ops.render.render(write_still=True); dt = time.time() - t
    print(f'{name}: {W}x{int(W * 1.5)}, {SAMPLES} samples, {dt:.1f} s')

shot('test-keep-day.png', (1.0, 0.93, 0.8), 4.0, (0.55, 0.65, 0.8), 0.6, False)
shot('test-keep-dusk.png', (1.0, 0.45, 0.25), 0.8, (0.08, 0.1, 0.2), 0.25, True)
