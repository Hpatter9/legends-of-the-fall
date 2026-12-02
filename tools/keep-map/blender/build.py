# KEEP-MAP 2: the castle rendered in Blender (docs/design/keep-map.md, section 4; docs/notes/keep-map-2.md).
#
# The whole castle is built here in code from a kit of parts (walls, towers, a gatehouse, the keep and the ten buildings in three looks
# each, the countryside and the town's ground), and rendered piece by piece from the map's one camera: orthographic, looking north and
# down at 55 degrees, 8 world px a metre, the sun from the north-west. Every piece is rendered over a shadow catcher, so it carries its
# own shadow; the ground and the town are rendered whole. The game lays the pieces on its world frame (src/keepMapView.ts).
#
#   pip install bpy pillow                       (Blender as a Python module: Cycles on the CPU, no display)
#   node tools/keep-map/geometry.mjs             (the map's geometry from the game's own rules)
#   python3 tools/keep-map/blender/build.py [--only name,prefix-] [--samples 48] [--force]
#   python3 tools/keep-map/blender/pack.py       (trim, WebP, the manifest: src/art/keep-map/, src/keepMapArtData.ts)
#
# A piece is rendered again only when its output is missing (or --force); out/keep-map/raw/ keeps the renders (not in the repo).
import json, math, os, random, sys, time
import bpy, bmesh
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, 'out', 'keep-map', 'raw')
os.makedirs(OUT, exist_ok=True)
GEO = json.load(open(os.path.join(ROOT, 'out', 'keep-map', 'geometry.json')))

args = sys.argv[1:]
def arg(name, default=None):
    return args[args.index(name) + 1] if name in args else default
ONLY = [x for x in (arg('--only', '') or '').split(',') if x]
SAMPLES = int(arg('--samples', '48'))
FORCE = '--force' in args
# (dusk: the sun low and orange, the sky deep blue, every window and fire lit; the pieces are named <name>-dusk)
DUSK = '--dusk' in args
SUFFIX = '-dusk' if DUSK else ''

# ---------------------------------------------------------------- the camera and the world frame
PX_M = 8.0                      # world px a metre
RES = 1.5                       # rendered px a world px
PITCH = math.radians(55)
S55, C55 = math.sin(PITCH), math.cos(PITCH)
WW, WH = GEO['world']['w'], GEO['world']['h']
CX, CY = GEO['centre']

def ground(u, v):
    """A world px on the ground to Blender metres."""
    return ((u - CX) / PX_M, (CY - v) / (PX_M * S55))

def world(p):
    """A Blender point to world px."""
    x, y, z = p
    return (CX + x * PX_M, CY - y * PX_M * S55 - z * PX_M * C55)

# ---------------------------------------------------------------- the scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.seed = 7
sc.render.resolution_x = int(WW * RES)
sc.render.resolution_y = int(WH * RES)
sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'
sc.view_settings.exposure = 0.15

cam_d = bpy.data.cameras.new('cam')
cam_d.type = 'ORTHO'
cam_d.sensor_fit = 'HORIZONTAL'
cam_d.ortho_scale = WW / PX_M
cam_d.clip_start = 1
cam_d.clip_end = 2000
cam = bpy.data.objects.new('cam', cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
tx, ty = ground(CX, WH / 2)
D = 400
cam.location = (tx, ty - D * math.cos(PITCH), D * math.sin(PITCH))
cam.rotation_euler = (math.pi / 2 - PITCH, 0, 0)

sun_d = bpy.data.lights.new('sun', 'SUN')
sun_d.energy = 0.45 if DUSK else 3.0
sun_d.color = (1.0, 0.52, 0.30) if DUSK else (1.0, 0.90, 0.74)
sun_d.angle = math.radians(2.5)
sun = bpy.data.objects.new('sun', sun_d)
sc.collection.objects.link(sun)
LIGHT = Vector((0.42, -0.42, -0.95)).normalized()      # from the north-west, about 58 degrees up
sun.rotation_euler = LIGHT.to_track_quat('-Z', 'Y').to_euler()

wo = bpy.data.worlds.new('w')
sc.world = wo
wo.use_nodes = True
wo.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.13, 0.28, 1) if DUSK else (0.50, 0.58, 0.72, 1)
wo.node_tree.nodes['Background'].inputs[1].default_value = 0.4 if DUSK else 0.8

# ---------------------------------------------------------------- materials (procedural)
MATS = {}
def node_mat(name, build):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    build(nt, bsdf)
    MATS[name] = m
    return m

def coords(nt, scale=1.0):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    return mp.outputs['Vector']

def ramp(nt, fac, a, b, lo=0.3, hi=0.7):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = lo
    r.color_ramp.elements[1].position = hi
    r.color_ramp.elements[0].color = (*a, 1)
    r.color_ramp.elements[1].color = (*b, 1)
    nt.links.new(fac, r.inputs['Fac'])
    return r.outputs['Color']

def bump(nt, bsdf, h, strength=0.4):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    nt.links.new(h, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])

def flat(name, rgb, rough=0.8, metal=0.0, emit=None, power=0.0):
    def b(nt, bsdf):
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        if emit:
            bsdf.inputs['Emission Color'].default_value = (*emit, 1)
            bsdf.inputs['Emission Strength'].default_value = power
    return node_mat(name, b)

def masonry(name, a, b2, mortar=(0.22, 0.2, 0.18), scale=1.0, brick=(0.9, 0.45), relief=0.35, moss=True):
    def b(nt, bsdf):
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = 1.0
        br.inputs['Brick Width'].default_value = brick[0]
        br.inputs['Row Height'].default_value = brick[1]
        br.inputs['Mortar Size'].default_value = 0.04
        br.inputs['Color1'].default_value = (*a, 1)
        br.inputs['Color2'].default_value = (*b2, 1)
        br.inputs['Mortar'].default_value = (*mortar, 1)
        v = coords(nt, scale)
        # (courses run level whichever way a wall faces: the brick's u along the wall (x + y), its v up it (z))
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(v, sep.inputs['Vector'])
        add = nt.nodes.new('ShaderNodeMath')
        add.operation = 'ADD'
        nt.links.new(sep.outputs['X'], add.inputs[0])
        nt.links.new(sep.outputs['Y'], add.inputs[1])
        comb = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(add.outputs[0], comb.inputs['X'])
        nt.links.new(sep.outputs['Z'], comb.inputs['Y'])
        nt.links.new(comb.outputs['Vector'], br.inputs['Vector'])
        no = nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = 3.0
        nt.links.new(v, no.inputs['Vector'])
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 0.35
        nt.links.new(br.outputs['Color'], mix.inputs['A'])
        nt.links.new(no.outputs['Color'], mix.inputs['B'])
        col = mix.outputs['Result']
        if moss:
            # (moss and damp creep up the foot of the walls, in patches)
            geo = nt.nodes.new('ShaderNodeNewGeometry')
            sz = nt.nodes.new('ShaderNodeSeparateXYZ')
            nt.links.new(geo.outputs['Position'], sz.inputs['Vector'])
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['From Min'].default_value = 0.0
            mr.inputs['From Max'].default_value = 2.6
            mr.inputs['To Min'].default_value = 0.85
            mr.inputs['To Max'].default_value = 0.0
            nt.links.new(sz.outputs['Z'], mr.inputs['Value'])
            n2 = nt.nodes.new('ShaderNodeTexNoise')
            n2.inputs['Scale'].default_value = 0.7
            n2.inputs['Detail'].default_value = 8
            nt.links.new(v, n2.inputs['Vector'])
            mul = nt.nodes.new('ShaderNodeMath')
            mul.operation = 'MULTIPLY'
            nt.links.new(mr.outputs['Result'], mul.inputs[0])
            nt.links.new(n2.outputs['Fac'], mul.inputs[1])
            mm = nt.nodes.new('ShaderNodeMix')
            mm.data_type = 'RGBA'
            nt.links.new(mul.outputs[0], mm.inputs['Factor'])
            nt.links.new(col, mm.inputs['A'])
            mm.inputs['B'].default_value = (0.13, 0.19, 0.07, 1)
            col = mm.outputs['Result']
        nt.links.new(col, bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.9
        bump(nt, bsdf, br.outputs['Fac'], relief)
    return node_mat(name, b)

def tiles(name, a, b2, scale=2.2):
    return masonry(name, a, b2, mortar=(a[0] * 0.4, a[1] * 0.4, a[2] * 0.4), scale=scale, brick=(0.5, 0.25), relief=0.7, moss=False)

def noisy(name, a, b2, scale=0.6, rough=0.95, detail=6.0, bumpy=0.15):
    def b(nt, bsdf):
        no = nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = 1.0
        no.inputs['Detail'].default_value = detail
        nt.links.new(coords(nt, scale), no.inputs['Vector'])
        nt.links.new(ramp(nt, no.outputs['Fac'], a, b2), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = rough
        bump(nt, bsdf, no.outputs['Fac'], bumpy)
    return node_mat(name, b)

def cobbles(name, a, b2, scale=1.6):
    def b(nt, bsdf):
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.feature = 'DISTANCE_TO_EDGE'
        vo.inputs['Scale'].default_value = 1.0
        v = coords(nt, scale)
        nt.links.new(v, vo.inputs['Vector'])
        no = nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = 0.4
        nt.links.new(v, no.inputs['Vector'])
        col = ramp(nt, no.outputs['Fac'], a, b2)
        edge = nt.nodes.new('ShaderNodeMath')
        edge.operation = 'GREATER_THAN'
        edge.inputs[1].default_value = 0.06
        nt.links.new(vo.outputs['Distance'], edge.inputs[0])
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        nt.links.new(edge.outputs[0], mix.inputs['Factor'])
        mix.inputs['A'].default_value = (a[0] * 0.45, a[1] * 0.45, a[2] * 0.45, 1)
        nt.links.new(col, mix.inputs['B'])
        nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.9
        bump(nt, bsdf, vo.outputs['Distance'], 0.3)
    return node_mat(name, b)

M = {
    'stone': masonry('stone', (0.36, 0.33, 0.29), (0.29, 0.27, 0.24), mortar=(0.14, 0.13, 0.12), scale=1.1),
    'stone2': masonry('stone2', (0.48, 0.44, 0.38), (0.40, 0.37, 0.32), mortar=(0.17, 0.16, 0.14), scale=1.2),
    'marble': masonry('marble', (0.86, 0.84, 0.80), (0.78, 0.76, 0.72), mortar=(0.6, 0.58, 0.55), scale=0.8),
    'plaster': noisy('plaster', (0.66, 0.60, 0.48), (0.56, 0.50, 0.39), scale=0.8, bumpy=0.08),
    'timber': noisy('timber', (0.22, 0.13, 0.07), (0.14, 0.08, 0.04), scale=1.5, bumpy=0.15),
    'slate': tiles('slate', (0.13, 0.15, 0.20), (0.10, 0.11, 0.15)),
    'tile': tiles('tile', (0.42, 0.14, 0.08), (0.33, 0.10, 0.06)),
    'thatch': noisy('thatch', (0.62, 0.50, 0.28), (0.48, 0.37, 0.18), scale=3.0, bumpy=0.4),
    'copper': noisy('copper', (0.32, 0.58, 0.48), (0.24, 0.46, 0.38), scale=1.5, rough=0.45),
    'gold': flat('gold', (0.85, 0.62, 0.22), rough=0.3, metal=1.0),
    'iron': flat('iron', (0.18, 0.18, 0.2), rough=0.45, metal=0.8),
    'banner': flat('banner', (0.50, 0.03, 0.05), rough=0.6),
    'blue': flat('blue', (0.10, 0.18, 0.45), rough=0.6),
    'window': flat('window', (0.05, 0.04, 0.035), rough=0.3, emit=(1.0, 0.60, 0.26), power=9.0 if DUSK else 0.6),
    'glow': flat('glow', (0.2, 0.4, 0.9), rough=0.3, emit=(0.35, 0.6, 1.0), power=6.0),
    'fire': flat('fire', (0.4, 0.15, 0.0), rough=1.0, emit=(1.0, 0.5, 0.12), power=30.0 if DUSK else 12.0),
    'grass': noisy('grass', (0.055, 0.10, 0.03), (0.10, 0.15, 0.05), scale=0.08, detail=8, bumpy=0.2),
    'grass2': noisy('grass2', (0.07, 0.13, 0.04), (0.12, 0.18, 0.06), scale=0.5, detail=8, bumpy=0.3),
    'dirt': noisy('dirt', (0.30, 0.23, 0.15), (0.23, 0.17, 0.11), scale=0.6, bumpy=0.2),
    'cobble': cobbles('cobble', (0.30, 0.28, 0.25), (0.24, 0.22, 0.20), scale=2.6),
    'flag': cobbles('flag', (0.44, 0.40, 0.34), (0.37, 0.34, 0.29), scale=1.3),
    'water': flat('water', (0.06, 0.20, 0.30), rough=0.08),
    'leaf': noisy('leaf', (0.10, 0.24, 0.07), (0.18, 0.34, 0.10), scale=1.2, bumpy=0.6),
    'leaf2': noisy('leaf2', (0.14, 0.28, 0.12), (0.22, 0.38, 0.14), scale=1.2, bumpy=0.6),
    'pine': noisy('pine', (0.06, 0.17, 0.09), (0.10, 0.23, 0.12), scale=1.5, bumpy=0.6),
    'bark': flat('bark', (0.20, 0.13, 0.08)),
    'hay': noisy('hay', (0.80, 0.66, 0.32), (0.66, 0.52, 0.22), scale=3, bumpy=0.4),
    'crop': noisy('crop', (0.62, 0.56, 0.22), (0.50, 0.48, 0.18), scale=2, bumpy=0.5),
    'flower': flat('flower', (0.75, 0.15, 0.22)),
    'flower2': flat('flower2', (0.92, 0.80, 0.25)),
    'cloth': flat('cloth', (0.86, 0.78, 0.58)),
    'stripe': masonry('stripe', (0.70, 0.12, 0.10), (0.86, 0.80, 0.66), mortar=(0.7, 0.12, 0.1), scale=1.0, brick=(0.5, 5.0)),
}

# ---------------------------------------------------------------- the kit
OBJS = []
def keep(o, m):
    if m is not None:
        o.data.materials.append(m)
    OBJS.append(o)
    return o

def apply(o):
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.select_set(False)

def box(x, y, z, w, d, h, m, rot=0.0, bevel=None):
    bpy.ops.mesh.primitive_cube_add(location=(x, y, z + h / 2), rotation=(0, 0, rot))
    o = bpy.context.object
    o.scale = (w / 2, d / 2, h / 2)
    apply(o)
    if bevel is None:
        bevel = 0.07 if min(w, d, h) > 0.8 else 0.0
    if DUSK and m is M['fire']:
        light(x, y, z + h + 0.4, 70)
    if bevel:
        mod = o.modifiers.new('b', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    return keep(o, m)

def light(x, y, z, watts):
    ld = bpy.data.lights.new('fire', 'POINT')
    ld.energy = watts
    ld.color = (1.0, 0.55, 0.22)
    ld.shadow_soft_size = 0.3
    o = bpy.data.objects.new('fire', ld)
    sc.collection.objects.link(o)
    o.location = (x, y, z)
    OBJS.append(o)

def cyl(x, y, z, r, h, m, n=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(x, y, z + h / 2))
    return keep(bpy.context.object, m)

def cone(x, y, z, r, h, m, n=20, r2=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r2, depth=h, location=(x, y, z + h / 2))
    return keep(bpy.context.object, m)

def ball(x, y, z, r, m, sub=2, sz=1.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(x, y, z))
    o = bpy.context.object
    o.scale = (1, 1, sz)
    apply(o)
    bpy.ops.object.shade_smooth()
    return keep(o, m)

def dome(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=(x, y, z))
    o = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    return keep(o, m)

def prism(x, y, z, w, d, h, m, rot=0.0, over=0.4):
    """A gabled roof: ridge along local x."""
    me = bpy.data.meshes.new('roof')
    bm = bmesh.new()
    hw, hd = w / 2 + over, d / 2 + over
    v = [bm.verts.new(p) for p in [(-hw, -hd, 0), (hw, -hd, 0), (hw, hd, 0), (-hw, hd, 0), (-hw, 0, h), (hw, 0, h)]]
    for f in [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]:
        bm.faces.new([v[i] for i in f])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('roof', me)
    sc.collection.objects.link(o)
    o.location = (x, y, z)
    o.rotation_euler = (0, 0, rot)
    return keep(o, m)

def hip(x, y, z, w, d, h, m, over=0.4):
    return pyramid(x, y, z, w + over * 2, d + over * 2, h, m)

def pyramid(x, y, z, w, d, h, m):
    me = bpy.data.meshes.new('pyr')
    bm = bmesh.new()
    hw, hd = w / 2, d / 2
    v = [bm.verts.new(p) for p in [(-hw, -hd, 0), (hw, -hd, 0), (hw, hd, 0), (-hw, hd, 0), (0, 0, h)]]
    for f in [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 2, 1)]:
        bm.faces.new([v[i] for i in f])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('pyr', me)
    sc.collection.objects.link(o)
    o.location = (x, y, z)
    return keep(o, m)

def plane(points, z, m):
    """A flat polygon (Blender metres) at height z."""
    me = bpy.data.meshes.new('poly')
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], p[1], z)) for p in points]
    bm.faces.new(vs)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('poly', me)
    sc.collection.objects.link(o)
    return keep(o, m)

STRIPS = 0
def strip(a, b, width, z, m):
    """A flat band (a street, the river) from a to b, a little past each end so bands join."""
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1)
    if L < 0.01:
        return None
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    nx, ny = -uy * width / 2, ux * width / 2
    e = width * 0.3
    sx, sy, ex, ey = x1 - ux * e, y1 - uy * e, x2 + ux * e, y2 + uy * e
    # (each band a hair above the last, so where two cross they never share a plane)
    global STRIPS
    STRIPS += 1
    z += (STRIPS % 50) * 0.003
    return plane([(sx + nx, sy + ny), (ex + nx, ey + ny), (ex - nx, ey - ny), (sx - nx, sy - ny)], z, m)

def windows(x, y, z, w, n, h=1.3, ww=0.7, rows=1, gap=1.8, face=-1):
    """A row of windows on a south (face -1) wall at y."""
    for r in range(rows):
        for i in range(n):
            px = x - w / 2 + (i + 0.5) * w / n
            box(px, y + face * 0.06, z + r * gap, ww, 0.14, h, M['window'])

def door(x, y, w=1.4, h=2.3, m=None):
    box(x, y - 0.08, 0, w, 0.16, h, m or M['timber'])
    box(x, y - 0.12, h - 0.1, w + 0.4, 0.2, 0.25, M['stone2'])

def chimney(x, y, z, h=2.0):
    box(x, y, z, 0.8, 0.8, h, M['stone'])

def crenels(x, y, z, w, d, m, step=1.2):
    n = max(2, int(w / step))
    for i in range(n):
        if i % 2 == 0:
            px = x - w / 2 + (i + 0.5) * w / n
            box(px, y - d / 2 + 0.3, z, w / n, 0.6, 0.8, m)
            box(px, y + d / 2 - 0.3, z, w / n, 0.6, 0.8, m)
    n = max(2, int(d / step))
    for i in range(n):
        if i % 2 == 0:
            py = y - d / 2 + (i + 0.5) * d / n
            box(x - w / 2 + 0.3, py, z, 0.6, d / n, 0.8, m)
            box(x + w / 2 - 0.3, py, z, 0.6, d / n, 0.8, m)

def banner(x, y, z, h=3.0, w=1.2, m=None):
    box(x, y - 0.1, z - h, w, 0.08, h, m or M['banner'])
    box(x, y - 0.12, z - 0.15, w + 0.3, 0.12, 0.15, M['gold'])

def pennant(x, y, z):
    cyl(x, y, z, 0.06, 2.2, M['timber'], n=6)
    box(x + 0.7, y, z + 1.5, 1.4, 0.05, 0.6, M['banner'])

def barrel(x, y):
    cyl(x, y, 0, 0.45, 1.0, M['timber'], n=12)

def crate(x, y, s=0.9):
    box(x, y, 0, s, s, s, M['timber'], bevel=0.05)

def hay(x, y):
    cyl(x, y, 0, 0.7, 0.9, M['hay'], n=14)

def fence(points):
    for a, b in zip(points, points[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(L / 1.6))
        for i in range(n + 1):
            t = i / n
            box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, 0.16, 0.16, 1.1, M['timber'])
        box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.8, L, 0.1, 0.12, M['timber'], rot=math.atan2(b[1] - a[1], b[0] - a[0]))

def dummy(x, y):
    cyl(x, y, 0, 0.08, 1.4, M['timber'], n=6)
    box(x, y, 1.0, 0.9, 0.12, 0.12, M['timber'])
    ball(x, y, 1.6, 0.25, M['hay'], sub=1)

def statue(x, y, h=2.6):
    box(x, y, 0, 1.1, 1.1, 0.8, M['marble'])
    cyl(x, y, 0.8, 0.32, h * 0.55, M['marble'], n=10)
    ball(x, y, 0.8 + h * 0.6, 0.26, M['marble'], sub=1)

def tree(x, y, kind, s=1.0):
    if kind == 'pine':
        cyl(x, y, 0, 0.22 * s, 1.2 * s, M['bark'], n=6)
        for i, (r, h) in enumerate([(1.9, 2.6), (1.5, 2.3), (1.0, 2.0)]):
            cone(x, y, (1.0 + i * 1.5) * s, r * s, h * s, M['pine'], n=9)
    else:
        cyl(x, y, 0, 0.25 * s, 2.0 * s, M['bark'], n=6)
        m = M['leaf'] if kind == 'oak' else M['leaf2']
        ball(x, y, 3.0 * s, 1.9 * s, m, sub=2, sz=0.85)
        ball(x + 0.8 * s, y - 0.4 * s, 2.6 * s, 1.3 * s, m, sub=1)
        ball(x - 0.8 * s, y + 0.3 * s, 2.8 * s, 1.3 * s, m, sub=1)

def bush(x, y, s=1.0, m=None):
    ball(x, y, 0.4 * s, 0.7 * s, m or M['leaf'], sub=1, sz=0.7)

def flowers(x, y, w, d):
    r = random.Random(int(x * 100 + y))
    box(x, y, 0, w, d, 0.3, M['grass2'])
    for _ in range(int(w * d * 1.5)):
        ball(x + r.uniform(-w / 2, w / 2), y + r.uniform(-d / 2, d / 2), 0.35, 0.15, M['flower'] if r.random() < 0.5 else M['flower2'], sub=1)

# ---------------------------------------------------------------- the buildings (three looks each, on a plot of about 12 x 11 m)
def house(x, y, w, d, h, wall, roof, rh=2.4, rot_roof=0.0, n_win=2, door_x=None):
    box(x, y, 0, w, d, h, wall, bevel=0.05)
    if wall is M['plaster'] or wall is M['timber']:
        # (half-timbering: dark posts, a rail at the floor's height and braces across the front)
        f = y - d / 2 - 0.05
        n = max(2, int(w / 1.8))
        for i in range(n + 1):
            box(x - w / 2 + i * w / n, f, 0, 0.22, 0.12, h, M['timber'], bevel=0)
        box(x, f, h * 0.5, w, 0.12, 0.2, M['timber'], bevel=0)
        box(x, f, h - 0.2, w, 0.12, 0.2, M['timber'], bevel=0)
    else:
        # (a stone house: quoins at its corners and a plinth)
        box(x, y, 0, w + 0.2, d + 0.2, 0.5, M['stone'], bevel=0.04)
    prism(x, y, h, w, d, rh, roof, rot=rot_roof)
    windows(x, y - d / 2, h * 0.45, w * 0.8, n_win)
    if door_x is not None:
        door(x + door_x, y - d / 2)

def treasury(l):
    if l == 0:
        box(0, 0.5, 0, 6.5, 5.5, 3.6, M['stone'])
        hip(0, 0.5, 3.6, 6.5, 5.5, 2.2, M['slate'])
        door(0, -2.25, 1.6, 2.2, M['iron'])
        for i, x in enumerate([-2.4, 2.4]):
            box(x, -3.6, 0, 1.0, 0.7, 0.7, M['timber'])
            box(x, -3.6, 0.7, 1.0, 0.7, 0.12, M['gold'])
    elif l == 1:
        house(0, 1.0, 9, 6.5, 4.8, M['stone2'], M['tile'], rh=2.8, n_win=3)
        door(0, -2.25, 1.6, 2.4, M['iron'])
        box(-4.6, -1.5, 0, 2.6, 3.0, 3.4, M['stone'])
        hip(-4.6, -1.5, 3.4, 2.6, 3.0, 1.6, M['slate'])
        for x in [2.6, 3.8]:
            box(x, -3.4, 0, 1.0, 0.7, 0.7, M['timber'])
            box(x, -3.4, 0.7, 1.0, 0.7, 0.12, M['gold'])
    else:
        box(0, 0.8, 0, 10, 8, 6.0, M['marble'])
        crenels(0, 0.8, 6.0, 10, 8, M['marble'])
        cyl(0, 0.8, 6.0, 3.0, 1.0, M['marble'])
        dome(0, 0.8, 7.0, 3.0, M['gold'])
        cone(0, 0.8, 9.8, 0.3, 1.2, M['gold'], n=8)
        for sx in [-4.6, 4.6]:
            for sy in [-2.9, 4.5]:
                cyl(sx, sy, 0, 0.8, 7.2, M['marble'], n=12)
                cone(sx, sy, 7.2, 0.95, 2.0, M['gold'], n=12)
        door(0, -3.2, 2.0, 3.2, M['gold'])
        windows(0, -3.2, 2.6, 8.4, 4, h=1.6)
        for x in [-2.6, 2.6]:
            box(x, -4.3, 0, 1.0, 0.7, 0.7, M['timber'])
            box(x, -4.3, 0.7, 1.0, 0.7, 0.12, M['gold'])

def barracks(l):
    if l == 0:
        house(0, 1.0, 8.5, 5, 3.0, M['timber'], M['thatch'], rh=2.2, n_win=3, door_x=-2.5)
        box(2.4, -2.4, 0, 2.6, 0.3, 1.6, M['timber'])
        for i in range(4):
            cyl(1.4 + i * 0.6, -2.6, 0, 0.05, 1.9, M['iron'], n=6)
    elif l == 1:
        house(0, 2.0, 11, 6, 4.5, M['stone'], M['tile'], rh=2.6, n_win=5, door_x=0)
        dummy(-3.5, -2.8)
        dummy(-1.2, -3.2)
        box(3.5, -2.8, 0, 2.6, 0.3, 1.6, M['timber'])
    else:
        box(0, 2.0, 0, 11.5, 7, 6.0, M['stone2'])
        crenels(0, 2.0, 6.0, 11.5, 7, M['stone2'])
        box(0, 2.0, 6.0, 11.5, 7, 0.2, M['stone'])
        windows(0, -1.5, 2.2, 10, 5, h=1.4, rows=2, gap=2.0)
        door(0, -1.5, 2.0, 2.8)
        for x in [-4.5, 4.5]:
            banner(x, -1.55, 5.6, h=2.6)
        for x in [-4, -2, 2, 4]:
            dummy(x, -3.8)

def armoury(l):
    if l == 0:
        box(0, 1.0, 0, 6.5, 5, 3.6, M['stone'])
        prism(0, 1.0, 3.6, 6.5, 5, 2.0, M['slate'])
        door(0, -1.5, 1.6, 2.2)
        box(2.6, -2.6, 0, 1.8, 0.4, 1.8, M['timber'])
        for i in range(3):
            cyl(2.0 + i * 0.6, -2.8, 0, 0.05, 2.4, M['iron'], n=6)
    elif l == 1:
        house(0, 1.5, 9.5, 6.5, 5.0, M['stone2'], M['slate'], rh=2.8, n_win=3, door_x=0)
        for x in [-3.6, -2.4, 2.4, 3.6]:
            cyl(x, -2.8, 0, 0.35, 1.6, M['iron'], n=10)
            ball(x, -2.8, 1.85, 0.3, M['iron'], sub=1)
    else:
        box(-0.8, 1.6, 0, 9.5, 7, 6.5, M['stone'])
        prism(-0.8, 1.6, 6.5, 9.5, 7, 3.0, M['slate'])
        door(-0.8, -1.9, 2.4, 3.2, M['iron'])
        windows(-0.8, -1.9, 3.6, 8, 4, h=1.5)
        cyl(4.6, 0.5, 0, 1.6, 9.0, M['stone2'])
        cone(4.6, 0.5, 9.0, 1.9, 3.0, M['slate'])
        pennant(4.6, 0.5, 12.0)
        for x in [-4.0, -2.8, 1.6, 2.8]:
            cyl(x, -3.2, 0, 0.35, 1.6, M['iron'], n=10)
            ball(x, -3.2, 1.85, 0.3, M['iron'], sub=1)

def stable(l):
    if l == 0:
        house(-1.0, 2.0, 8, 5, 3.0, M['timber'], M['thatch'], rh=2.0, n_win=2)
        fence([(-5.5, -0.5), (-5.5, -4.5), (3.5, -4.5), (3.5, -0.5)])
        hay(4.4, 2.0)
    elif l == 1:
        house(-0.5, 2.5, 10, 6, 4.0, M['stone'], M['tile'], rh=2.6, n_win=4)
        box(-0.5, 2.5, 6.6, 3, 2, 1.2, M['timber'])
        fence([(-5.8, -0.6), (-5.8, -4.8), (5.2, -4.8), (5.2, -0.6)])
        hay(4.0, -2.6)
        hay(-4.4, -3.2)
    else:
        house(0, 2.6, 12, 6, 4.4, M['stone2'], M['slate'], rh=2.8, n_win=6)
        box(0, 2.6, 7.2, 1.6, 1.6, 1.6, M['timber'])
        pyramid(0, 2.6, 8.8, 2.0, 2.0, 1.4, M['copper'])
        fence([(-6.0, -0.6), (-6.0, -5.0), (6.0, -5.0), (6.0, -0.6)])
        box(2.0, -2.6, 0, 2.6, 0.8, 0.6, M['stone'])
        box(2.0, -2.6, 0.5, 2.4, 0.6, 0.06, M['water'])
        hay(-4.2, -3.0)
        hay(-3.0, -3.6)

def library(l):
    if l == 0:
        box(0, 1.0, 0, 6.5, 6, 4.2, M['stone2'])
        hip(0, 1.0, 4.2, 6.5, 6, 2.4, M['slate'])
        cyl(0, -2.06, 2.6, 0.7, 0.14, M['window'], n=16).rotation_euler = (math.pi / 2, 0, 0)
        door(0, -2.0)
    elif l == 1:
        box(0, 2.0, 0, 9.5, 7, 6.0, M['stone2'])
        prism(0, 2.0, 6.0, 9.5, 7, 3.0, M['slate'])
        windows(0, -1.5, 1.6, 8, 4, h=3.0, ww=0.9)
        door(0, -1.5, 1.8, 2.8)
        fence([(-5.0, -1.8), (-5.0, -5.0), (5.0, -5.0), (5.0, -1.8)])
        flowers(-2.8, -3.4, 3, 2)
        flowers(2.8, -3.4, 3, 2)
    else:
        box(0, 2.0, 0, 10, 7.5, 6.5, M['stone2'])
        crenels(0, 2.0, 6.5, 10, 7.5, M['stone2'])
        cyl(0, 2.0, 6.5, 3.0, 1.2, M['stone2'])
        dome(0, 2.0, 7.7, 3.0, M['copper'])
        windows(0, -1.75, 1.6, 8.6, 4, h=3.2, ww=0.9)
        door(0, -1.75, 2.0, 3.0)
        box(-5.6, 0.0, 0, 2.6, 5, 4.0, M['stone'])
        prism(-5.6, 0.0, 4.0, 2.6, 5, 1.6, M['slate'], rot=math.pi / 2)
        flowers(2.8, -3.8, 3.4, 2)

def mage_tower(l):
    h = [10, 14, 18][l]
    r = [1.9, 2.3, 2.5][l]
    cyl(0, 1.0, 0, r + 0.6, 1.2, M['stone'])
    cyl(0, 1.0, 0, r, h, M['stone2'])
    cone(0, 1.0, h, r + 0.5, 4.5 + l, M['blue'] if l else M['slate'])
    for i, z in enumerate([h * 0.35, h * 0.62, h * 0.85]):
        box(0, 1.0 - r - 0.02, z, 0.6, 0.12, 1.1, M['glow'] if l else M['window'])
    door(0, 1.0 - r, 1.2, 2.0)
    if l >= 1:
        for i in range(10):
            a = i * 0.6
            box(math.cos(a) * (r + 0.4), 1.0 + math.sin(a) * (r + 0.4), i * h / 12, 1.0, 0.6, 0.2, M['stone'], rot=a)
        cyl(0, 1.0, h * 0.7, r + 0.6, 0.25, M['stone'])
    if l == 2:
        box(0, 1.0, h + 7.5, 1.0, 1.0, 1.6, M['glow'], rot=0.7).rotation_euler = (0.6, 0.6, 0.7)
        cyl(0, 1.0, h * 0.86, r + 1.0, 0.3, M['stone'])
    box(2.6, -2.4, 0, 1.0, 0.8, 0.9, M['blue'])

def chapel(l):
    if l == 0:
        box(0, 1.5, 0, 5, 8, 4.0, M['stone2'])
        prism(0, 1.5, 4.0, 5, 8, 3.0, M['slate'], rot=math.pi / 2)
        box(0, -2.4, 4.0, 1.2, 0.8, 2.6, M['stone2'])
        prism(0, -2.4, 6.6, 1.2, 0.8, 1.0, M['slate'], rot=math.pi / 2, over=0.1)
        door(0, -2.5, 1.4, 2.4)
    elif l == 1:
        box(0, 2.0, 0, 5.5, 8.5, 4.8, M['stone2'])
        prism(0, 2.0, 4.8, 5.5, 8.5, 3.2, M['slate'], rot=math.pi / 2)
        box(3.6, -1.2, 0, 2.6, 2.6, 9.0, M['stone2'])
        pyramid(3.6, -1.2, 9.0, 3.0, 3.0, 4.0, M['slate'])
        door(0, -2.25, 1.6, 2.8)
        windows(0, -2.25, 3.2, 2, 1, h=1.4)
        for x, y in [(-4.4, -2.4), (-3.4, -3.6), (-4.6, -4.2)]:
            box(x, y, 0, 0.6, 0.25, 0.9, M['stone'])
    else:
        box(0, 2.4, 0, 6, 9, 5.6, M['stone2'])
        prism(0, 2.4, 5.6, 6, 9, 3.6, M['slate'], rot=math.pi / 2)
        for x in [-2.4, 2.4]:
            box(x, -2.4, 0, 2.2, 2.2, 10.0, M['stone2'])
            pyramid(x, -2.4, 10.0, 2.4, 2.4, 6.0, M['slate'])
        cyl(0, -2.12, 5.2, 1.1, 0.16, M['window'], n=20).rotation_euler = (math.pi / 2, 0, 0)
        door(0, -2.1, 1.8, 3.0)
        box(-5.0, 4.0, 0, 3.0, 4, 2.6, M['stone'])
        flowers(-4.6, -1.6, 2.6, 2.4)

def smithy(l):
    if l == 0:
        for x in [-3.0, 3.0]:
            for y in [-1.4, 2.6]:
                box(x, y, 0, 0.4, 0.4, 3.0, M['timber'])
        prism(0, 0.6, 3.0, 6.4, 4.4, 1.6, M['thatch'])
        box(-1.6, 1.8, 0, 2.0, 1.4, 1.2, M['stone'])
        box(-1.6, 1.8, 1.2, 1.4, 1.0, 0.2, M['fire'])
        box(1.2, -0.4, 0, 0.7, 0.4, 0.8, M['iron'])
    elif l == 1:
        house(0, 1.8, 8, 6, 3.8, M['stone'], M['tile'], rh=2.2, n_win=2, door_x=-2)
        chimney(2.6, 2.6, 3.8, 3.6)
        box(2.4, -2.4, 0, 2.4, 1.6, 0.9, M['stone'])
        box(2.4, -2.4, 0.9, 1.8, 1.2, 0.4, M['fire'])
        box(0, -2.6, 0, 1.6, 0.8, 0.6, M['stone'])
        box(0, -2.6, 0.5, 1.4, 0.6, 0.06, M['water'])
    else:
        house(0, 2.0, 10, 6.5, 4.4, M['stone2'], M['slate'], rh=2.4, n_win=3, door_x=0)
        chimney(-3.4, 3.0, 4.4, 4.2)
        chimney(3.4, 3.0, 4.4, 4.2)
        for x in [-3.0, 3.0]:
            box(x, -2.8, 0, 2.2, 1.6, 1.4, M['stone'])
            box(x, -2.8, 1.4, 1.6, 1.0, 0.4, M['fire'])
        box(0, -3.6, 0, 3.0, 0.4, 2.0, M['timber'])
        for i in range(5):
            box(-1.2 + i * 0.6, -3.8, 0.2, 0.08, 0.08, 1.8, M['iron'])

def watchtower(l):
    if l == 0:
        for x in [-1.6, 1.6]:
            for y in [-0.6, 2.6]:
                box(x, y, 0, 0.35, 0.35, 7.0, M['timber'])
        box(0, 1.0, 7.0, 4.2, 4.2, 0.4, M['timber'])
        box(0, 1.0, 7.4, 4.2, 4.2, 1.0, M['timber'])
        prism(0, 1.0, 8.4, 4.2, 4.2, 1.6, M['thatch'])
        box(2.4, 1.0, 0, 0.3, 0.3, 7.2, M['timber']).rotation_euler = (0, -0.25, 0)
    else:
        h = [0, 11, 14][l]
        box(0, 1.0, 0, 4.5, 4.5, h, M['stone2'])
        crenels(0, 1.0, h, 4.5, 4.5, M['stone2'])
        windows(0, -1.25, h * 0.5, 1, 1, h=1.6)
        door(0, -1.25, 1.4, 2.2)
        cyl(0, 1.0, h, 0.8, 0.8, M['iron'], n=10)
        box(0, 1.0, h + 0.8, 1.0, 1.0, 0.6, M['fire'])
        if l == 2:
            for x in [-1.9, 1.9]:
                for y in [-0.9, 2.9]:
                    box(x, y, h, 0.25, 0.25, 2.8, M['timber'])
            pyramid(0, 1.0, h + 2.8, 5.4, 5.4, 2.4, M['slate'])
            banner(-1.0, -1.3, h - 0.6, h=3.0, w=1.0)
            banner(1.0, -1.3, h - 0.6, h=3.0, w=1.0, m=M['blue'])

def hall(l):
    def temple(w, d, h, cols):
        box(0, 1.5, 0, w + 1, d + 1, 0.6, M['marble'])
        box(0, 1.5 + d * 0.2, 0.6, w - 1.0, d * 0.6, h, M['marble'])
        for i in range(cols):
            x = -w / 2 + 0.6 + i * (w - 1.2) / (cols - 1)
            cyl(x, 1.5 - d / 2 + 0.5, 0.6, 0.35, h, M['marble'], n=12)
        box(0, 1.5, 0.6 + h, w + 0.4, d + 0.4, 0.6, M['marble'])
        prism(0, 1.5, 1.2 + h, w + 0.4, d + 0.4, 1.6, M['marble'] if l < 2 else M['tile'], over=0.1)
    if l == 0:
        temple(6, 5, 3.6, 4)
        statue(0, -2.6, 2.0)
    elif l == 1:
        temple(9, 6, 4.4, 6)
        statue(-2.6, -3.2)
        statue(2.6, -3.2)
    else:
        temple(11, 7.5, 5.2, 7)
        door(0, 1.5 - 7.5 * 0.1, 2.0, 3.4, M['gold'])
        for x in [-4.4, -1.5, 1.5, 4.4]:
            statue(x, -3.9)

def keep_look(l):
    s = [0.9, 1.0, 1.05][l]
    w = [8, 8.5, 9][l]
    h = [9, 11.5, 14][l]
    box(0, 1.5, 0, w, w, h, M['stone2'])
    crenels(0, 1.5, h, w, w, M['stone2'])
    windows(0, 1.5 - w / 2, h * 0.35, w * 0.7, 3, h=1.6, rows=3 if l else 2, gap=h * 0.22)
    door(0, 1.5 - w / 2, 2.4, 3.4)
    banner(0, 1.5 - w / 2, h - 1.0, h=4.5, w=2.0)
    if l == 0:
        house(-6.5, -1.5, 5, 4, 3.2, M['timber'], M['thatch'], rh=2.0, n_win=2)
        for x in [-w / 2, w / 2]:
            cyl(x, 1.5 - w / 2, 0, 1.6, h * 0.85, M['stone'])
            cone(x, 1.5 - w / 2, h * 0.85, 1.9, 3.2, M['slate'])
    else:
        house(-7.2, -1.0, 5.2, 4.4, 4.2, M['stone2'], M['tile'], rh=2.4, n_win=2)
        corners = [(-w / 2, 1.5 - w / 2), (w / 2, 1.5 - w / 2)] + ([(-w / 2, 1.5 + w / 2), (w / 2, 1.5 + w / 2)] if l == 2 else [])
        for x, y in corners:
            cyl(x, y, 0, 1.8 * s, h + 2, M['stone'])
            cone(x, y, h + 2, 2.1 * s, 4.0 + l, M['slate'])
            pennant(x, y, h + 6 + l)
        if l == 2:
            pyramid(0, 1.5, h + 0.8, w * 0.6, w * 0.6, 7.0, M['slate'])
            cone(0, 1.5, h + 7.6, 0.25, 1.4, M['gold'], n=8)
            box(7.0, -1.0, 0, 3.4, 3, 2.6, M['stone'])

BUILDINGS = {'treasury': treasury, 'barracks': barracks, 'armoury': armoury, 'stable': stable, 'library': library, 'mageTower': mage_tower,
             'chapel': chapel, 'smithy': smithy, 'watchtower': watchtower, 'hall': hall}

# ---------------------------------------------------------------- the wall
WALL_H, WALL_T = 5.5, 2.4

def wall_run(a, b, inner=None):
    """A run of curtain wall between two ground points (metres), its merlons on the side away from `inner`."""
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1)
    rot = math.atan2(y2 - y1, x2 - x1)
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    box(mx, my, 0, L + 0.6, WALL_T, WALL_H, M['stone'], rot=rot)
    box(mx, my, WALL_H - 0.1, L + 0.6, WALL_T - 0.6, 0.15, M['stone2'], rot=rot)
    # (the merlons on both edges of the wall-walk)
    n = max(2, int(L / 1.3))
    nx, ny = -math.sin(rot), math.cos(rot)
    for i in range(n):
        if i % 2:
            continue
        t = (i + 0.5) / n - 0.5
        px, py = mx + math.cos(rot) * t * L, my + math.sin(rot) * t * L
        for side in (-1, 1):
            box(px + nx * side * (WALL_T / 2 - 0.25), py + ny * side * (WALL_T / 2 - 0.25), WALL_H, L / n, 0.5, 0.8, M['stone'], rot=rot)
    # (buttresses and moss at the foot, every few metres, on the outer face)
    if inner is not None:
        ox, oy = mx - inner[0], my - inner[1]
        if nx * ox + ny * oy < 0:
            nx, ny = -nx, -ny
        for i in range(1, int(L / 6)):
            t = i / int(L / 6) - 0.5
            box(mx + math.cos(rot) * t * L + nx * (WALL_T / 2 + 0.3), my + math.sin(rot) * t * L + ny * (WALL_T / 2 + 0.3), 0, 1.0, 0.7, WALL_H * 0.7, M['stone'], rot=rot)

def tower():
    cyl(0, 0, 0, 2.9, 1.0, M['stone'])
    cyl(0, 0, 0, 2.6, 8.8, M['stone2'])
    cyl(0, 0, 8.8, 2.9, 0.5, M['stone'])
    cone(0, 0, 9.3, 3.2, 5.0, M['slate'])
    box(0, -2.62, 4.5, 0.25, 0.12, 1.0, M['window'])
    pennant(0, 0, 14.0)

def gatehouse():
    box(0, 0, 0, 9.5, 4.6, 7.0, M['stone2'])
    crenels(0, 0, 7.0, 9.5, 4.6, M['stone2'])
    box(0, -2.32, 0, 3.4, 0.2, 4.4, M['window'])
    cyl(0, -2.32, 4.4, 1.7, 0.2, M['window'], n=20).rotation_euler = (math.pi / 2, 0, 0)
    for i in range(6):
        box(-1.4 + i * 0.56, -2.45, 0.6, 0.1, 0.1, 4.0, M['iron'])
    for x in [-5.0, 5.0]:
        cyl(x, -0.4, 0, 2.5, 9.5, M['stone'])
        cone(x, -0.4, 9.5, 2.8, 4.4, M['slate'])
        pennant(x, -0.4, 13.9)
    for x in [-2.3, 2.3]:
        box(x, -2.5, 3.2, 0.25, 0.25, 0.5, M['fire'])
    banner(0, -2.35, 6.8, h=1.6, w=2.4)

# ---------------------------------------------------------------- the ground
def countryside():
    r = random.Random(11)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    g = bpy.context.object
    g.scale = (220, 320, 1)
    apply(g)
    keep(g, M['grass'])
    # (the river across the north, as the game's stand-in had it)
    pts = []
    for u in range(-40, WW + 41, 16):
        v = 150 + 34 * math.sin(u / 150) + 10 * math.sin(u / 47)
        pts.append(ground(u, v))
    for a, b in zip(pts, pts[1:]):
        strip(a, b, 6.4, 0.0, M['dirt'])
        strip(a, b, 5.2, 0.02, M['water'])
    # (the road up from the south to the first gate)
    gate = GEO['gates'][0]
    road = [ground(gate[0], gate[1])]
    for k in range(1, 13):
        t = k / 12
        road.append(ground(gate[0] - 20 * math.sin(t * 3), gate[1] + (WH + 40 - gate[1]) * t))
    for a, b in zip(road, road[1:]):
        strip(a, b, 4.6, 0.01, M['dirt'])
    outer = [ground(*p) for p in GEO['ringCorners'][2]]
    def inside(p, poly):
        x, y = p
        c = False
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i], poly[i - 1]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                c = not c
        return c
    def near_out(u, v, m):
        return any(inside(ground(u + du, v + dv), outer) for du, dv in [(0, 0), (m, 0), (-m, 0), (0, -m), (0, m * 1.6)])
    # (fields in strips, in the corners)
    for _ in range(40):
        u, v = r.uniform(30, WW - 30), r.uniform(330, WH - 30)
        if near_out(u, v, 70):
            continue
        x, y = ground(u, v)
        w, d = r.uniform(6, 10), r.uniform(4, 7)
        box(x, y, 0, w, d, 0.15, M['crop'] if r.random() < 0.6 else M['grass2'])
        for i in range(int(d / 0.8)):
            box(x, y - d / 2 + 0.4 + i * 0.8, 0.15, w, 0.18, 0.12, M['dirt'])
    # (a windmill and a farm in the south-west)
    wx, wy = ground(120, 1420)
    cyl(wx, wy, 0, 2.0, 7.0, M['plaster'])
    cone(wx, wy, 7.0, 2.3, 2.6, M['thatch'])
    for i in range(4):
        a = i * math.pi / 2 + 0.3
        b = box(wx, wy - 2.2, 7.0, 0.4, 0.1, 7.0, M['timber'])
        b.rotation_euler = (0, a, 0)
    house(*ground(220, 1470), 6, 4, 3.0, M['plaster'], M['thatch'], rh=2.0, n_win=2)
    # (the woods: trees outside the largest wall, off the river and the road)
    trees = []
    for _ in range(900):
        if len(trees) >= 150:
            break
        u, v = r.uniform(10, WW - 10), r.uniform(20, WH)
        rv = 150 + 34 * math.sin(u / 150) + 10 * math.sin(u / 47)
        if abs(v - rv) < 44 or (abs(u - gate[0]) < 50 and v > gate[1]) or near_out(u, v, 46):
            continue
        if any(math.hypot(u - a, v - b) < 26 for a, b in trees):
            continue
        trees.append((u, v))
        tree(*ground(u, v), r.choice(['oak', 'pine', 'pine', 'birch']), r.uniform(0.85, 1.25))
    for _ in range(40):
        u, v = r.uniform(10, WW - 10), r.uniform(330, WH)
        if not near_out(u, v, 30):
            box(*ground(u, v), 0, r.uniform(0.6, 1.4), r.uniform(0.5, 1.0), r.uniform(0.3, 0.7), M['stone'], rot=r.uniform(0, 3), bevel=0.1)

def town():
    """The town's ground inside the largest wall: cobbles, the streets of the full castle, yards, gardens, the market, the well."""
    outer = [ground(*p) for p in GEO['ringCorners'][2]]
    plane(outer, 0.03, M['cobble'])
    pts = [ground(*p) for p in GEO['paths']['pts']]
    names = GEO['paths']['names']
    for a, b in GEO['paths']['edges']:
        strip(pts[a], pts[b], 2.8, 0.06, M['flag'])
    for name, b in GEO['plots'].items():
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        w, d = b['w'] / PX_M, b['h'] / (PX_M * S55)
        box(cx, cy, 0.03, w + 0.4, d + 0.4, 0.05, M['dirt'])
    r = random.Random(5)
    for i, n in enumerate(names):
        x, y = pts[i]
        if n.startswith('garden'):
            box(x, y - 0.6, 0.03, 6.0, 3.6, 0.12, M['grass2'])
            for _ in range(5):
                bush(x + r.uniform(-2.4, 2.4), y - 0.6 + r.uniform(-1.3, 1.3), r.uniform(0.6, 0.9))
            flowers(x, y - 2.0, 3.0, 1.0)
        elif n == 'well':
            cyl(x + 2.2, y + 0.6, 0, 0.9, 1.0, M['stone'])
            cyl(x + 2.2, y + 0.6, 0.9, 0.7, 0.12, M['water'])
        elif n == 'bench':
            box(x - 2.0, y + 0.8, 0, 2.0, 0.6, 0.5, M['timber'])
        elif n == 'market':
            for k, dx in enumerate([-6.5, 6.5]):
                for q in [-0.6, 0.6]:
                    box(x + dx + q * 1.6, y, 0, 0.15, 0.15, 2.2, M['timber'])
                box(x + dx, y, 2.2, 3.6, 2.4, 0.12, M['stripe'])
                crate(x + dx - 1.0, y - 1.6, 0.7)
                barrel(x + dx + 1.0, y - 1.6)

# ---------------------------------------------------------------- the rendering
def catcher():
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    g = bpy.context.object
    g.scale = (400, 400, 1)
    apply(g)
    g.is_shadow_catcher = True
    return keep(g, M['grass'])

def clear():
    for o in OBJS:
        bpy.data.objects.remove(o, do_unlink=True)
    OBJS.clear()

def bounds(objs):
    """The pieces' box on the world frame (world px), their shadows included."""
    us, vs = [], []
    for o in objs:
        if o.type != 'MESH' or o.is_shadow_catcher:
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            for q in (p, p + LIGHT * (p.z / -LIGHT.z) if p.z > 0 else p):
                u, v = world(q)
                us.append(u)
                vs.append(v)
    return min(us), min(vs), max(us), max(vs)

def render(name, full=False, opaque=False, pad=6):
    name = name + SUFFIX
    path = os.path.join(OUT, f'{name}.png')
    meta = os.path.join(OUT, f'{name}.json')
    W, H = sc.render.resolution_x, sc.render.resolution_y
    if full:
        sc.render.use_border = False
        box_px = (0, 0, W, H)
    else:
        u0, v0, u1, v1 = bounds(OBJS)
        x0 = max(0, int(math.floor((u0 - pad) * RES)))
        y0 = max(0, int(math.floor((v0 - pad) * RES)))
        x1 = min(W, int(math.ceil((u1 + pad) * RES)))
        y1 = min(H, int(math.ceil((v1 + pad) * RES)))
        sc.render.use_border = True
        sc.render.use_crop_to_border = True
        sc.render.border_min_x, sc.render.border_max_x = x0 / W, x1 / W
        sc.render.border_min_y, sc.render.border_max_y = 1 - y1 / H, 1 - y0 / H
        box_px = (x0, y0, x1, y1)
    sc.render.film_transparent = not opaque
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    json.dump({'px': box_px, 'res': RES}, open(meta, 'w'))
    print(f'{name}: {box_px[2] - box_px[0]}x{box_px[3] - box_px[1]} in {time.time() - t:.1f}s', flush=True)

def wanted(name):
    if ONLY and not any(name == o or (o.endswith('-') and name.startswith(o)) for o in ONLY):
        return False
    return FORCE or not os.path.exists(os.path.join(OUT, f'{name}{SUFFIX}.png'))

JOBS = []
def job(name, make, **kw):
    JOBS.append((name, make, kw))

job('ground', countryside, full=True, opaque=True)
job('town', town, full=True)
job('tower', lambda: (catcher(), tower()))
job('gate', lambda: (catcher(), gatehouse()))
for k in range(3):
    job(f'keep-{k}', lambda k=k: (catcher(), keep_look(k)))
for bid, fn in BUILDINGS.items():
    for k in range(3):
        job(f'b-{bid}-{k}', lambda fn=fn, k=k: (catcher(), fn(k)))
centre = (0.0, 0.0)
for i, side in enumerate(GEO['walk']):
    for ring in range(3):
        a = ground(*GEO['ringCorners'][ring][i])
        b = ground(*GEO['ringCorners'][ring][(i + 1) % 6])
        job(f'run-{side}-{ring}', lambda a=a, b=b: (catcher(), wall_run(a, b, inner=centre)))
for i, ang in enumerate(GEO['corners']):
    for ring in range(2):
        a = ground(*GEO['ringCorners'][ring][i])
        b = ground(*GEO['ringCorners'][ring + 1][i])
        job(f'spur-{ang}-{ring}{ring + 1}', lambda a=a, b=b: (catcher(), wall_run(a, b)))
def lookdev():
    """The look round: the keep at its grandest inside the first ring, the Chapel and the Library beside it, the north runs of the wall
    with their towers, on the town's cobbles and the meadow."""
    plane([(-52, -40), (52, -40), (52, 52), (-52, 52)], 0.0, M['grass'])
    plane([ground(*p) for p in GEO['ringCorners'][1]], 0.03, M['cobble'])
    pts = [ground(*p) for p in GEO['paths']['pts']]
    for a, b in GEO['paths']['edges']:
        if all(abs(pts[i][1]) < 30 and abs(pts[i][0]) < 40 for i in (a, b)):
            strip(pts[a], pts[b], 2.8, 0.06, M['flag'])
    keep_look(2)
    for plot, fn, k in [('N1', chapel, 2), ('NW1', library, 1), ('NE1', treasury, 2)]:
        b = GEO['plots'][plot]
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        before = len(OBJS)
        fn(k)
        for o in OBJS[before:]:
            o.location.x += cx
            o.location.y += cy
    for i in (0, 1, 2):
        a = ground(*GEO['ringCorners'][1][i])
        b = ground(*GEO['ringCorners'][1][(i + 1) % 6])
        wall_run(a, b, inner=(0.0, 0.0))
    for i in (0, 1, 2, 3):
        x, y = ground(*GEO['ringCorners'][1][i])
        before = len(OBJS)
        tower()
        for o in OBJS[before:]:
            o.location.x += x
            o.location.y += y
job('look', lookdev, opaque=True)
job('plot-empty', lambda: (catcher(), [box(x, y, 0, 0.18, 0.18, 1.2, M['timber']) for x in (-6, 6) for y in (-5, 5)],
                          box(3.5, 2.5, 0, 2.2, 1.6, 0.9, M['stone']), box(-3.6, 2.8, 0, 2.4, 0.9, 0.3, M['timber'])))
def works():
    catcher()
    for x in (-5, -1.7, 1.7, 5):
        for y in (-4, 4):
            box(x, y, 0, 0.2, 0.2, 7.0, M['timber'])
    for z in (2.3, 4.6, 6.9):
        for y in (-4, 4):
            box(0, y, z, 10.4, 0.2, 0.2, M['timber'])
        box(0, -4, z - 0.1, 10.4, 1.2, 0.08, M['timber'])
    box(0, 0.5, 0, 8.5, 6, 2.8, M['stone'])
    box(5.5, -4.6, 0, 1.6, 1.2, 0.9, M['stone'])
    cyl(-6.0, 4.0, 0, 0.18, 10.0, M['timber'], n=6)
    box(-4.0, 4.0, 9.6, 4.4, 0.2, 0.2, M['timber'])
job('plot-works', works)

t0 = time.time()
n = 0
for name, make, kw in JOBS:
    if not wanted(name):
        continue
    clear()
    make()
    render(name, **kw)
    n += 1
clear()
print(f'rendered {n} pieces in {time.time() - t0:.0f}s')
