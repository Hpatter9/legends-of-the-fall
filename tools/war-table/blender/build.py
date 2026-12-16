# WAR-TABLE: the stand-in table miniatures for the War Room's campaign map, rendered in Blender from code (docs/notes/war-table.md).
#
# One fixed camera for every piece: orthographic, looking north and down at 50 degrees (the map's 3/4 top-down angle), a warm key light
# from the north-west as from the candles, each piece over a shadow catcher so it brings its own shadow onto the map. The pieces:
#   plinth   an army's plinth: dark oak, a brass band, an upright plaque leaning back, its face left blank for the game to paint the
#            army's keepsake and name on (the face's corners are recorded)
#   mystery  an army not yet met: the same plinth with a brass question mark standing on it
#   dagger   a dagger stuck in the map, for an army beaten
#   keepbase the round plinth the keep's miniature stands on (the keep itself is the KEEP-MAP render of the player's stage)
#   candle   a candle in a brass dish (its flame is drawn and flickered by the game; its tip recorded)
#   weight   a brass map weight
# The owner's paintings replaced these (tools/war-table/pack.py packs them into src/art/war-table/): this kit is kept as it was, and
# now writes only under out/war-table/stand-in/, never over the paintings.
#
#   python3 tools/war-table/blender/build.py [--samples 64]
# writes out/war-table/stand-in/<name>.webp (trimmed) and pieces.ts (each piece's size, its foot and the plaque's face).
import json, math, os, sys
import bpy, bmesh
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
RAW = os.path.join(ROOT, 'out', 'war-table', 'raw')
ART = os.path.join(ROOT, 'out', 'war-table', 'stand-in')
os.makedirs(RAW, exist_ok=True)
os.makedirs(ART, exist_ok=True)
args = sys.argv[1:]
SAMPLES = int(args[args.index('--samples') + 1]) if '--samples' in args else 64
ONLY = (args[args.index('--only') + 1].split(',') if '--only' in args else [])

PITCH = math.radians(50)
PX_M = 110                      # rendered px a metre
SIZE = 3.6                      # metres across the frame
FRAME = int(SIZE * PX_M)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.resolution_x = FRAME
sc.render.resolution_y = FRAME
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.exposure = 0.1

cd = bpy.data.cameras.new('cam')
cd.type = 'ORTHO'
cd.ortho_scale = SIZE
cam = bpy.data.objects.new('cam', cd)
sc.collection.objects.link(cam)
sc.camera = cam
D = 40
# (the frame's centre a little above the foot, so a tall piece fits)
cam.location = (0, -D * math.cos(PITCH), D * math.sin(PITCH) + 0.55)
cam.rotation_euler = (math.pi / 2 - PITCH, 0, 0)

sun_d = bpy.data.lights.new('sun', 'SUN')
sun_d.energy = 3.2
sun_d.color = (1.0, 0.82, 0.58)
sun_d.angle = math.radians(8)
sun = bpy.data.objects.new('sun', sun_d)
sc.collection.objects.link(sun)
sun.rotation_euler = Vector((0.35, -0.3, -0.88)).normalized().to_track_quat('-Z', 'Y').to_euler()
wo = bpy.data.worlds.new('w')
sc.world = wo
wo.use_nodes = True
wo.node_tree.nodes['Background'].inputs[0].default_value = (0.42, 0.36, 0.30, 1)
wo.node_tree.nodes['Background'].inputs[1].default_value = 0.7

def mat(name, rgb, rough=0.6, metal=0.0, noise=0.0, emit=None, power=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if noise:
        tex = nt.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = 9.0
        tex.inputs['Detail'].default_value = 8.0
        r = nt.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color = (*[c * (1 - noise) for c in rgb], 1)
        r.color_ramp.elements[1].color = (*[min(1, c * (1 + noise * 0.6)) for c in rgb], 1)
        nt.links.new(tex.outputs['Fac'], r.inputs['Fac'])
        nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
        bm = nt.nodes.new('ShaderNodeBump')
        bm.inputs['Strength'].default_value = 0.25
        nt.links.new(tex.outputs['Fac'], bm.inputs['Height'])
        nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    else:
        b.inputs['Base Color'].default_value = (*rgb, 1)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = power
    return m

M = {
    'oak': mat('oak', (0.16, 0.09, 0.05), 0.55, noise=0.45),
    'brass': mat('brass', (0.78, 0.58, 0.26), 0.28, 1.0),
    'brassDark': mat('brassDark', (0.55, 0.38, 0.16), 0.35, 1.0),
    'face': mat('face', (0.78, 0.69, 0.52), 0.85, noise=0.12),
    'steel': mat('steel', (0.75, 0.76, 0.8), 0.22, 1.0),
    'leather': mat('leather', (0.22, 0.1, 0.06), 0.7, noise=0.3),
    'wax': mat('wax', (0.92, 0.86, 0.72), 0.5),
    'stone': mat('stone', (0.36, 0.34, 0.31), 0.8, noise=0.35),
    'wick': mat('wick', (0.05, 0.04, 0.03), 0.9),
}

OBJS = []
def link(bm, loc=(0, 0, 0), rot=(0, 0, 0), m=None, smooth=False):
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for f in me.polygons:
            f.use_smooth = True
    o = bpy.data.objects.new('o', me)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if m:
        o.data.materials.append(m)
    OBJS.append(o)
    return o

def cyl(x, y, z, r, h, m, n=32, r2=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return link(bm, (x, y, z + h / 2), m=m, smooth=smooth)

def box(x, y, z, w, d, h, m, rot=(0, 0, 0), bevel=0.02):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    o = link(bm, (x, y, z), rot, m)
    if bevel:
        mod = o.modifiers.new('b', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    return o

def ball(x, y, z, r, m):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    return link(bm, (x, y, z), m=m, smooth=True)

def catcher():
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=20)
    o = link(bm)
    o.is_shadow_catcher = True
    return o

def clear():
    for o in OBJS:
        bpy.data.objects.remove(o, do_unlink=True)
    OBJS.clear()

def plinth(r=0.95, h=0.32):
    """The octagonal oak plinth with a brass band and a brass foot."""
    cyl(0, 0, 0, r * 1.04, 0.05, M['brassDark'], n=8, smooth=False)
    cyl(0, 0, 0.05, r, h, M['oak'], n=8, smooth=False)
    cyl(0, 0, 0.05 + h * 0.62, r * 1.015, 0.06, M['brass'], n=8, smooth=False)
    cyl(0, 0, 0.05 + h, r * 0.9, 0.05, M['oak'], n=8, smooth=False)
    return 0.1 + h

LEAN = math.radians(18)
def plaque(top):
    """An upright plaque leaning back on two brass struts: an oak frame and a pale face (painted by the game). Returns the face's corners."""
    w, h, t = 1.5, 1.05, 0.08
    rot = (math.pi / 2 - LEAN, 0, 0)
    cy = 0.05
    cz = top + 0.08 + h / 2 * math.cos(LEAN)
    box(0, cy, cz, w + 0.14, h + 0.14, t, M['oak'], rot=rot, bevel=0.03)
    # (the face, just proud of the frame)
    face = box(0, cy - (t / 2 + 0.004) * math.cos(LEAN), cz - (t / 2 + 0.004) * math.sin(LEAN) * 0, w, h, 0.01, M['face'], rot=rot, bevel=0)
    # (brass corners and a crest knob on top)
    for sx in (-1, 1):
        for sy in (-1, 1):
            dx, dz = sx * (w / 2 + 0.03), sy * (h / 2 + 0.03)
            ball(dx, cy - 0.05 - dz * math.sin(LEAN), cz + dz * math.cos(LEAN), 0.06, M['brass'])
    ball(0, cy + (h / 2 + 0.12) * math.sin(LEAN) - 0.03, cz + (h / 2 + 0.12) * math.cos(LEAN), 0.09, M['brass'])
    # (two struts behind)
    for sx in (-0.5, 0.5):
        box(sx, cy + 0.35, top + 0.32, 0.06, 0.06, 0.62, M['brassDark'], rot=(-0.6, 0, 0), bevel=0)
    bpy.context.view_layer.update()
    corners = []
    for lx, lz in ((-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2)):
        corners.append(face.matrix_world @ Vector((lx, lz, -0.006)))
    return corners

def question(top):
    """A brass question mark standing on the plinth (Blender's own font, extruded and bevelled)."""
    cu = bpy.data.curves.new('q', 'FONT')
    cu.body = '?'
    cu.size = 2.0
    cu.extrude = 0.16
    cu.bevel_depth = 0.035
    cu.align_x = 'CENTER'
    o = bpy.data.objects.new('q', cu)
    sc.collection.objects.link(o)
    o.data.materials.append(M['brass'])
    # (stood up and leant back like the plaques, so the camera sees its face, not its edge)
    o.rotation_euler = (math.pi / 2 - LEAN, 0, 0)
    o.location = (0.05, 0.1, top + 0.02)
    OBJS.append(o)
    # (a little brass ring at its foot)
    cyl(0, 0.05, top, 0.38, 0.05, M['brassDark'])

def dagger():
    """A dagger driven into the map, leaning: the blade half buried, the guard and the leather grip above."""
    lean = (math.radians(-20), math.radians(14), 0)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=0.001, radius2=0.11, depth=1.2)
    blade = link(bm, (0, 0, 0.45), lean, M['steel'])
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(0.62, 0.1, 0.08), verts=bm.verts)
    bpy.context.view_layer.update()
    up = blade.matrix_world.to_3x3() @ Vector((0, 0, 1))
    tip = Vector((0, 0, 0.45)) + up * 0.6
    link(bm, tip, lean, M['brass'])
    grip = tip + up * 0.32
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.06, radius2=0.06, depth=0.55)
    link(bm, grip, lean, M['leather'], smooth=True)
    ball(*(tip + up * 0.64), 0.1, M['brass'])
    # (a crack of torn map round the blade, a dark ring)
    cyl(0, 0, 0, 0.18, 0.01, M['wick'])

def keepbase():
    cyl(0, 0, 0, 1.55, 0.06, M['brassDark'], n=48)
    cyl(0, 0, 0.06, 1.48, 0.22, M['stone'], n=48)
    cyl(0, 0, 0.18, 1.5, 0.05, M['brass'], n=48)
    cyl(0, 0, 0.28, 1.4, 0.03, M['oak'], n=48)

def candle():
    cyl(0, 0, 0, 0.42, 0.05, M['brassDark'])
    cyl(0, 0, 0.05, 0.36, 0.06, M['brass'], r2=0.28)
    cyl(0, 0, 0.11, 0.17, 1.1, M['wax'])
    # (drips)
    for a in (0.3, 1.9, 3.8, 5.1):
        cyl(0.17 * math.cos(a), 0.17 * math.sin(a), 0.75 + 0.1 * math.sin(a * 3), 0.04, 0.38, M['wax'], n=8)
    cyl(0, 0, 1.21, 0.012, 0.09, M['wick'], n=6)
    # (the ring handle)
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, segments=20, radius=0.12)
    return Vector((0, 0, 1.33))

def weight():
    cyl(0, 0, 0, 0.5, 0.12, M['brassDark'], n=40)
    cyl(0, 0, 0.12, 0.44, 0.1, M['brass'], n=40, r2=0.34)
    cyl(0, 0, 0.22, 0.12, 0.22, M['brass'], n=20)
    ball(0, 0, 0.5, 0.13, M['brass'])

def screen(p):
    """A point in metres to the rendered frame's px."""
    v = world_to_camera_view(sc, cam, p)
    return (v.x * FRAME, (1 - v.y) * FRAME)

def render(name, extra=None):
    raw = os.path.join(RAW, f'{name}.png')
    sc.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    im = Image.open(raw).convert('RGBA')
    # (the shadow catcher leaves a faint haze over the whole frame: below a few percent it is let go, so the piece trims to itself)
    a = im.getchannel('A').point(lambda v: 0 if v < 10 else v)
    im.putalpha(a)
    box_ = a.getbbox()
    pad = 4
    x0, y0 = max(0, box_[0] - pad), max(0, box_[1] - pad)
    x1, y1 = min(im.width, box_[2] + pad), min(im.height, box_[3] + pad)
    im.crop((x0, y0, x1, y1)).save(os.path.join(ART, f'{name}.webp'), 'WEBP', quality=88, method=6)
    fx, fy = screen(Vector((0, 0, 0)))
    rec = {'w': x1 - x0, 'h': y1 - y0, 'foot': [round(fx - x0, 1), round(fy - y0, 1)], 'pxM': PX_M}
    for k, v in (extra or {}).items():
        rec[k] = [[round(screen(p)[0] - x0, 1), round(screen(p)[1] - y0, 1)] for p in v] if isinstance(v, list) else [round(screen(v)[0] - x0, 1), round(screen(v)[1] - y0, 1)]
    print(name, rec, flush=True)
    return rec

PIECES = {}
def job(name, make):
    if ONLY and name not in ONLY:
        prev = json.load(open(os.path.join(RAW, 'pieces.json'))) if os.path.exists(os.path.join(RAW, 'pieces.json')) else {}
        if name in prev:
            PIECES[name] = prev[name]
        return
    clear()
    catcher()
    extra = make() or {}
    PIECES[name] = render(name, extra)

job('plinth', lambda: {'face': plaque(plinth())})
job('mystery', lambda: question(plinth()))
job('dagger', dagger)
job('keepbase', keepbase)
job('candle', lambda: {'tip': candle()})
job('weight', weight)

json.dump(PIECES, open(os.path.join(RAW, 'pieces.json'), 'w'))
with open(os.path.join(ART, 'pieces.ts'), 'w') as f:
    f.write('// WAR-TABLE: the table miniatures rendered by tools/war-table/blender/build.py (written by it; do not edit by hand). Each piece:\n')
    f.write('// its size (px), its foot (where it stands on the map, px from its top left), px a metre, and for the plinth its plaque\'s face\n')
    f.write('// (four corners, clockwise from the top left) and for the candle its flame\'s tip. Served as ui/war-table/<name>.webp.\n')
    f.write('export interface TablePiece { w: number; h: number; foot: [number, number]; pxM: number; face?: [number, number][]; tip?: [number, number] }\n')
    f.write(f'export const TABLE_PIECES: Record<string, TablePiece> = {json.dumps(PIECES)};\n')
print('done', list(PIECES), flush=True)
