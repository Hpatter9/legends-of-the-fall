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
RES = 2.25                      # rendered px a world px (CASTLE-DETAIL 2: the map's canvas is two device px at most, at its closest zoom of
                                # 1.1 that is 2.2 px a world px, so nothing is drawn larger than rendered)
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
sun_d.energy = 0.6 if DUSK else 3.0
sun_d.color = (1.0, 0.52, 0.30) if DUSK else (1.0, 0.80, 0.55)   # (CASTLE-DETAIL: a warmer key by day)
sun_d.angle = math.radians(5)
sun = bpy.data.objects.new('sun', sun_d)
sc.collection.objects.link(sun)
LIGHT = Vector((0.29, -0.29, -0.91)).normalized()      # from the north-west, about 66 degrees up (shadows half as long as at 49)
sun.rotation_euler = LIGHT.to_track_quat('-Z', 'Y').to_euler()

wo = bpy.data.worlds.new('w')
sc.world = wo
wo.use_nodes = True
wo.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.13, 0.28, 1) if DUSK else (0.50, 0.58, 0.72, 1)
wo.node_tree.nodes['Background'].inputs[1].default_value = 0.6 if DUSK else 0.8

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

def shade(nt, col, ao=0.7):
    """Ambient occlusion darkening the crevices and corners (the grime a painter puts in the joins)."""
    a = nt.nodes.new('ShaderNodeAmbientOcclusion')
    # (CASTLE-DETAIL: wider, so every join, eave and foot sits in its own contact shadow)
    a.inputs['Distance'].default_value = 1.2
    nt.links.new(col, a.inputs['Color'])
    m = nt.nodes.new('ShaderNodeMix')
    m.data_type = 'RGBA'
    m.blend_type = 'MULTIPLY'
    m.inputs['Factor'].default_value = ao
    nt.links.new(col, m.inputs['A'])
    nt.links.new(a.outputs['AO'], m.inputs['B'])
    return m.outputs['Result']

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
        br.inputs['Mortar Size'].default_value = 0.04 if moss else 0.03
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
        # (every stone its own shade: cells about a stone's size, lighter and darker)
        vc = nt.nodes.new('ShaderNodeTexVoronoi')
        vc.inputs['Scale'].default_value = 2.4
        nt.links.new(comb.outputs['Vector'], vc.inputs['Vector'])
        vm = nt.nodes.new('ShaderNodeMix')
        vm.data_type = 'RGBA'
        vm.blend_type = 'OVERLAY'
        vm.inputs['Factor'].default_value = 0.55
        nt.links.new(col, vm.inputs['A'])
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(vc.outputs['Color'], bw.inputs['Color'])
        nt.links.new(ramp(nt, bw.outputs['Val'], (0.35, 0.35, 0.35), (0.65, 0.65, 0.65), 0.0, 1.0), vm.inputs['B'])
        col = vm.outputs['Result']
        # (grime streaks running down from the top: noise stretched up the wall)
        gm = nt.nodes.new('ShaderNodeMapping')
        gm.inputs['Scale'].default_value = (2.5, 2.5, 0.25)
        nt.links.new(v, gm.inputs['Vector'])
        gn = nt.nodes.new('ShaderNodeTexNoise')
        gn.inputs['Scale'].default_value = 1.5
        nt.links.new(gm.outputs['Vector'], gn.inputs['Vector'])
        gr = nt.nodes.new('ShaderNodeMix')
        gr.data_type = 'RGBA'
        gr.blend_type = 'MULTIPLY'
        nt.links.new(ramp(nt, gn.outputs['Fac'], (1, 1, 1), (0.48, 0.44, 0.40), 0.42, 0.78), gr.inputs['B'])
        gr.inputs['Factor'].default_value = 0.9
        nt.links.new(col, gr.inputs['A'])
        col = gr.outputs['Result']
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
            # (CASTLE-DETAIL 2: the stone darker toward its foot, where the wet and the dirt reach)
            fr = nt.nodes.new('ShaderNodeMapRange')
            fr.inputs['From Min'].default_value = 0.0
            fr.inputs['From Max'].default_value = 1.8
            nt.links.new(sz.outputs['Z'], fr.inputs['Value'])
            fm = nt.nodes.new('ShaderNodeMix')
            fm.data_type = 'RGBA'
            fm.blend_type = 'MULTIPLY'
            fm.inputs['Factor'].default_value = 1.0
            nt.links.new(col, fm.inputs['A'])
            nt.links.new(ramp(nt, fr.outputs['Result'], (0.55, 0.52, 0.48), (1, 1, 1), 0.0, 1.0), fm.inputs['B'])
            col = fm.outputs['Result']
        # (CASTLE-DETAIL: broad tones a few metres across, lighter and darker, so a wall reads as stone at phone size, not a flat block)
        tn = nt.nodes.new('ShaderNodeTexNoise')
        tn.inputs['Scale'].default_value = 0.18
        tn.inputs['Detail'].default_value = 3
        nt.links.new(v, tn.inputs['Vector'])
        tm = nt.nodes.new('ShaderNodeMix')
        tm.data_type = 'RGBA'
        tm.blend_type = 'MULTIPLY'
        tm.inputs['Factor'].default_value = 1.0
        nt.links.new(col, tm.inputs['A'])
        nt.links.new(ramp(nt, tn.outputs['Fac'], (0.74, 0.72, 0.70), (1.22, 1.18, 1.12), 0.3, 0.7), tm.inputs['B'])
        col = tm.outputs['Result']
        nt.links.new(shade(nt, col, 0.85), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.9
        bump(nt, bsdf, br.outputs['Fac'], relief * 1.7)
    return node_mat(name, b)

def tiles(name, a, b2, scale=2.2, row=0.42):
    """CASTLE-DETAIL: a roof of slates or tiles in rows that read at phone size (about `row` m a course), each tile its own shade, the row
    under each course in shadow, patches of moss and lichen, deep relief."""
    def b(nt, bsdf):
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = 1.0
        br.inputs['Brick Width'].default_value = row * 1.35
        br.inputs['Row Height'].default_value = row
        br.inputs['Mortar Size'].default_value = 0.05
        br.inputs['Mortar Smooth'].default_value = 0.6
        br.inputs['Color1'].default_value = (*a, 1)
        br.inputs['Color2'].default_value = (*b2, 1)
        br.inputs['Mortar'].default_value = (a[0] * 0.22, a[1] * 0.22, a[2] * 0.22, 1)
        v = coords(nt, 1.0)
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
        col = br.outputs['Color']
        # (each tile its own shade)
        vc = nt.nodes.new('ShaderNodeTexWhiteNoise')
        vc.noise_dimensions = '3D'
        fl = nt.nodes.new('ShaderNodeVectorMath')
        fl.operation = 'SNAP'
        fl.inputs[1].default_value = (row * 1.35, row, 1.0)
        nt.links.new(comb.outputs['Vector'], fl.inputs[0])
        nt.links.new(fl.outputs[0], vc.inputs['Vector'])
        jm = nt.nodes.new('ShaderNodeMix')
        jm.data_type = 'RGBA'
        jm.blend_type = 'MULTIPLY'
        jm.inputs['Factor'].default_value = 1.0
        nt.links.new(col, jm.inputs['A'])
        nt.links.new(ramp(nt, vc.outputs['Value'], (0.72, 0.72, 0.72), (1.25, 1.22, 1.18), 0.0, 1.0), jm.inputs['B'])
        col = jm.outputs['Result']
        # (moss and lichen in patches, and broad weathering a few metres across)
        mn = nt.nodes.new('ShaderNodeTexNoise')
        mn.inputs['Scale'].default_value = 0.45
        mn.inputs['Detail'].default_value = 6
        nt.links.new(v, mn.inputs['Vector'])
        mk = nt.nodes.new('ShaderNodeMapRange')
        mk.inputs['From Min'].default_value = 0.56
        mk.inputs['From Max'].default_value = 0.72
        nt.links.new(mn.outputs['Fac'], mk.inputs['Value'])
        mm = nt.nodes.new('ShaderNodeMix')
        mm.data_type = 'RGBA'
        nt.links.new(mk.outputs['Result'], mm.inputs['Factor'])
        nt.links.new(col, mm.inputs['A'])
        mm.inputs['B'].default_value = (0.20, 0.24, 0.09, 1)
        col = mm.outputs['Result']
        wn = nt.nodes.new('ShaderNodeTexNoise')
        wn.inputs['Scale'].default_value = 0.15
        nt.links.new(v, wn.inputs['Vector'])
        wm = nt.nodes.new('ShaderNodeMix')
        wm.data_type = 'RGBA'
        wm.blend_type = 'MULTIPLY'
        wm.inputs['Factor'].default_value = 1.0
        nt.links.new(col, wm.inputs['A'])
        nt.links.new(ramp(nt, wn.outputs['Fac'], (0.78, 0.78, 0.8), (1.15, 1.12, 1.08), 0.3, 0.7), wm.inputs['B'])
        nt.links.new(shade(nt, wm.outputs['Result'], 0.85), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.8
        bump(nt, bsdf, br.outputs['Fac'], 1.0)
    return node_mat(name, b)

def noisy(name, a, b2, scale=0.6, rough=0.95, detail=6.0, bumpy=0.15):
    def b(nt, bsdf):
        no = nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = 1.0
        no.inputs['Detail'].default_value = detail
        nt.links.new(coords(nt, scale), no.inputs['Vector'])
        nt.links.new(shade(nt, ramp(nt, no.outputs['Fac'], a, b2), 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = rough
        bump(nt, bsdf, no.outputs['Fac'], bumpy)
    return node_mat(name, b)

def meadow(name):
    """CASTLE-DETAIL: grass that reads as a meadow, not a sheet: broad swells of two greens, drier and darker patches, worn dirt, and
    small specks of clover and flowers."""
    def b(nt, bsdf):
        v = coords(nt, 1.0)
        def noise(scale, detail=4):
            n = nt.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = scale
            n.inputs['Detail'].default_value = detail
            nt.links.new(v, n.inputs['Vector'])
            return n.outputs['Fac']
        def mix(col, fac, rgb, blend='MIX'):
            m = nt.nodes.new('ShaderNodeMix')
            m.data_type = 'RGBA'
            m.blend_type = blend
            nt.links.new(fac, m.inputs['Factor'])
            nt.links.new(col, m.inputs['A'])
            if isinstance(rgb, tuple):
                m.inputs['B'].default_value = (*rgb, 1)
            else:
                nt.links.new(rgb, m.inputs['B'])
            return m.outputs['Result']
        def band(fac, lo, hi):
            r = nt.nodes.new('ShaderNodeMapRange')
            r.inputs['From Min'].default_value = lo
            r.inputs['From Max'].default_value = hi
            nt.links.new(fac, r.inputs['Value'])
            return r.outputs['Result']
        col = ramp(nt, noise(0.04, 3), (0.050, 0.095, 0.028), (0.105, 0.160, 0.050), 0.3, 0.7)
        col = mix(col, band(noise(0.3, 6), 0.55, 0.75), (0.20, 0.20, 0.07))
        col = mix(col, band(noise(0.22, 5), 0.6, 0.78), (0.035, 0.065, 0.025))
        col = mix(col, band(noise(0.09, 6), 0.66, 0.76), (0.22, 0.16, 0.10))
        # (clover and flowers: small cells, a few of them lit)
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = 3.0
        nt.links.new(v, vo.inputs['Vector'])
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(vo.outputs['Color'], bw.inputs['Color'])
        col = mix(col, band(bw.outputs['Val'], 0.975, 0.985), (0.46, 0.42, 0.24))
        nt.links.new(shade(nt, col, 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.95
        bump(nt, bsdf, noise(1.4, 8), 0.35)
    return node_mat(name, b)

def yard(name):
    """CASTLE-DETAIL 2: the bailey's packed earth: warm earth in broad swells, darker damp hollows, scattered stones, straw strewn about,
    and pale dust where it is trodden."""
    def b(nt, bsdf):
        v = coords(nt, 1.0)
        def noise(scale, detail=4, vec=None):
            n = nt.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = scale
            n.inputs['Detail'].default_value = detail
            nt.links.new(vec or v, n.inputs['Vector'])
            return n.outputs['Fac']
        def mix(col, fac, rgb):
            m = nt.nodes.new('ShaderNodeMix')
            m.data_type = 'RGBA'
            nt.links.new(fac, m.inputs['Factor'])
            nt.links.new(col, m.inputs['A'])
            m.inputs['B'].default_value = (*rgb, 1)
            return m.outputs['Result']
        def band(fac, lo, hi):
            r = nt.nodes.new('ShaderNodeMapRange')
            r.inputs['From Min'].default_value = lo
            r.inputs['From Max'].default_value = hi
            nt.links.new(fac, r.inputs['Value'])
            return r.outputs['Result']
        # (CASTLE-DETAIL 3: a deeper, warmer earth with more between its light and dark)
        col = ramp(nt, noise(0.12, 4), (0.15, 0.10, 0.06), (0.32, 0.22, 0.13), 0.3, 0.7)
        col = mix(col, band(noise(0.35, 6), 0.58, 0.72), (0.08, 0.055, 0.035))
        col = mix(col, band(noise(0.25, 5), 0.66, 0.82), (0.40, 0.31, 0.20))
        # (straw: thin strokes, stretched one way)
        sm = nt.nodes.new('ShaderNodeMapping')
        sm.inputs['Scale'].default_value = (5.0, 0.6, 1.0)
        sm.inputs['Rotation'].default_value = (0, 0, 0.5)
        nt.links.new(v, sm.inputs['Vector'])
        col = mix(col, band(noise(2.2, 2, sm.outputs['Vector']), 0.7, 0.76), (0.62, 0.50, 0.24))
        # (stones: a few cells lit, grey)
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = 2.2
        nt.links.new(v, vo.inputs['Vector'])
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(vo.outputs['Color'], bw.inputs['Color'])
        stones = nt.nodes.new('ShaderNodeMath')
        stones.operation = 'MULTIPLY'
        nt.links.new(band(bw.outputs['Val'], 0.80, 0.81), stones.inputs[0])
        nt.links.new(band(vo.outputs['Distance'], 0.32, 0.22), stones.inputs[1])
        col = mix(col, stones.outputs[0], (0.38, 0.35, 0.31))
        nt.links.new(shade(nt, col, 0.75), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.92
        bump(nt, bsdf, noise(1.2, 8), 0.3)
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

def street(name):
    """CASTLE-DETAIL 3: a street of the bailey: packed earth, deep and warm, worn down to its cobbles in patches (more along the middle),
    two dark cart ruts and darker worn edges, read across the band (its UV v, 0 at one edge, 1 at the other)."""
    def b(nt, bsdf):
        obj = coords(nt, 1.0)
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['UV'], sep.inputs[0])
        v = sep.outputs['Y']
        def math_(op, a, b=None):
            m = nt.nodes.new('ShaderNodeMath')
            m.operation = op
            for i, x in enumerate((a, b)):
                if x is None:
                    continue
                if isinstance(x, (int, float)):
                    m.inputs[i].default_value = x
                else:
                    nt.links.new(x, m.inputs[i])
            return m.outputs[0]
        def rng(fac, lo, hi):
            r = nt.nodes.new('ShaderNodeMapRange')
            r.inputs['From Min'].default_value = lo
            r.inputs['From Max'].default_value = hi
            nt.links.new(fac, r.inputs['Value'])
            return r.outputs['Result']
        def noise(scale, detail=4):
            n = nt.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = scale
            n.inputs['Detail'].default_value = detail
            nt.links.new(obj, n.inputs['Vector'])
            return n.outputs['Fac']
        def mix(col, fac, other):
            m = nt.nodes.new('ShaderNodeMix')
            m.data_type = 'RGBA'
            nt.links.new(fac, m.inputs['Factor'])
            nt.links.new(col, m.inputs['A'])
            if isinstance(other, tuple):
                m.inputs['B'].default_value = (*other, 1)
            else:
                nt.links.new(other, m.inputs['B'])
            return m.outputs['Result']
        earth = ramp(nt, noise(0.3, 5), (0.15, 0.10, 0.06), (0.28, 0.19, 0.11), 0.3, 0.72)
        # (damp, darker mottling)
        earth = mix(earth, rng(noise(0.9, 4), 0.55, 0.75), (0.09, 0.06, 0.04))
        # (the cobbles: each stone its own shade, dark joints)
        sm = nt.nodes.new('ShaderNodeMapping')
        sm.inputs['Scale'].default_value = (1.7, 1.7, 1.7)
        nt.links.new(obj, sm.inputs['Vector'])
        ve = nt.nodes.new('ShaderNodeTexVoronoi')
        ve.feature = 'DISTANCE_TO_EDGE'
        ve.inputs['Scale'].default_value = 1.0
        nt.links.new(sm.outputs['Vector'], ve.inputs['Vector'])
        vc = nt.nodes.new('ShaderNodeTexVoronoi')
        vc.inputs['Scale'].default_value = 1.0
        nt.links.new(sm.outputs['Vector'], vc.inputs['Vector'])
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(vc.outputs['Color'], bw.inputs['Color'])
        stones = ramp(nt, bw.outputs['Val'], (0.15, 0.12, 0.09), (0.31, 0.26, 0.20), 0.15, 0.85)
        joint = rng(ve.outputs['Distance'], 0.015, 0.07)
        stones = mix(stones, math_('SUBTRACT', 1.0, joint), (0.07, 0.05, 0.04))
        # (where the stones show: patches, more of them along the middle)
        mid = math_('SUBTRACT', 1.0, math_('MULTIPLY', math_('ABSOLUTE', math_('SUBTRACT', v, 0.5)), 2.0))
        show = rng(math_('ADD', noise(0.28, 2), math_('MULTIPLY', mid, 0.12)), 0.56, 0.62)
        col = mix(earth, show, stones)
        # (two ruts, a cart's width apart, and the worn edges)
        rut = math_('MAXIMUM', rng(math_('ABSOLUTE', math_('SUBTRACT', v, 0.3)), 0.07, 0.02), rng(math_('ABSOLUTE', math_('SUBTRACT', v, 0.7)), 0.07, 0.02))
        col = mix(col, math_('MULTIPLY', rut, 0.85), (0.09, 0.06, 0.04))
        edge = rng(math_('ABSOLUTE', math_('SUBTRACT', v, 0.5)), 0.36, 0.5)
        col = mix(col, math_('MULTIPLY', edge, 0.55), (0.12, 0.08, 0.05))
        nt.links.new(shade(nt, col, 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.88
        h = math_('SUBTRACT', math_('MULTIPLY', math_('MULTIPLY', joint, show), 0.6), math_('MULTIPLY', rut, 0.5))
        bump(nt, bsdf, math_('ADD', h, math_('MULTIPLY', noise(3.0, 6), 0.25)), 0.5)
    return node_mat(name, b)

def stripes(name, a, b2, width=0.32):
    """CASTLE-DETAIL 3: an awning's canvas in two colours, striped across its local x."""
    def b(nt, bsdf):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        m = nt.nodes.new('ShaderNodeMath')
        m.operation = 'SINE'
        mm = nt.nodes.new('ShaderNodeMath')
        mm.operation = 'MULTIPLY'
        mm.inputs[1].default_value = math.pi / width
        nt.links.new(sep.outputs['X'], mm.inputs[0])
        nt.links.new(mm.outputs[0], m.inputs[0])
        st = nt.nodes.new('ShaderNodeMath')
        st.operation = 'GREATER_THAN'
        st.inputs[1].default_value = 0.0
        nt.links.new(m.outputs[0], st.inputs[0])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        nt.links.new(st.outputs[0], mx.inputs['Factor'])
        mx.inputs['A'].default_value = (*a, 1)
        mx.inputs['B'].default_value = (*b2, 1)
        nt.links.new(shade(nt, mx.outputs['Result'], 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.9
    return node_mat(name, b)

def bale(name):
    """CASTLE-DETAIL 3: a round hay bale: its rolled rings, the straw streaked."""
    def b(nt, bsdf):
        w = nt.nodes.new('ShaderNodeTexWave')
        w.wave_type = 'RINGS'
        w.inputs['Scale'].default_value = 1.6
        w.inputs['Distortion'].default_value = 3.0
        w.inputs['Detail'].default_value = 3.0
        nt.links.new(coords(nt, 1.0), w.inputs['Vector'])
        nt.links.new(shade(nt, ramp(nt, w.outputs['Fac'], (0.52, 0.38, 0.14), (0.86, 0.70, 0.36), 0.2, 0.8), 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.95
        bump(nt, bsdf, w.outputs['Fac'], 0.4)
    return node_mat(name, b)

def stained(name):
    """Stained glass: cells of red, blue, gold and green in dark leading, glowing faintly by day and brightly at dusk."""
    def b(nt, bsdf):
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = 6.0
        nt.links.new(coords(nt, 1.0), vo.inputs['Vector'])
        hue = nt.nodes.new('ShaderNodeValToRGB')
        cr = hue.color_ramp
        cr.interpolation = 'CONSTANT'
        cr.elements[0].color = (0.55, 0.05, 0.06, 1)
        cr.elements[1].position = 0.3
        cr.elements[1].color = (0.08, 0.16, 0.55, 1)
        for pos, col in [(0.55, (0.75, 0.55, 0.08, 1)), (0.8, (0.12, 0.40, 0.14, 1))]:
            e = cr.elements.new(pos)
            e.color = col
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(vo.outputs['Color'], bw.inputs['Color'])
        nt.links.new(bw.outputs['Val'], hue.inputs['Fac'])
        nt.links.new(hue.outputs['Color'], bsdf.inputs['Base Color'])
        nt.links.new(hue.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 7.0 if DUSK else 0.7
        bsdf.inputs['Roughness'].default_value = 0.2
    return node_mat(name, b)

def cracked(name):
    """Old render on a timber-framed storey: limewash with damp patches and fine cracks."""
    def b(nt, bsdf):
        no = nt.nodes.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value = 1.2
        no.inputs['Detail'].default_value = 8
        v = coords(nt, 1.0)
        nt.links.new(v, no.inputs['Vector'])
        base = ramp(nt, no.outputs['Fac'], (0.72, 0.66, 0.52), (0.56, 0.50, 0.38))
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.feature = 'DISTANCE_TO_EDGE'
        vo.inputs['Scale'].default_value = 2.5
        nt.links.new(v, vo.inputs['Vector'])
        crack = nt.nodes.new('ShaderNodeMath')
        crack.operation = 'LESS_THAN'
        crack.inputs[1].default_value = 0.025
        nt.links.new(vo.outputs['Distance'], crack.inputs[0])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        nt.links.new(crack.outputs[0], mx.inputs['Factor'])
        nt.links.new(base, mx.inputs['A'])
        mx.inputs['B'].default_value = (0.25, 0.21, 0.16, 1)
        nt.links.new(shade(nt, mx.outputs['Result'], 0.6), bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.95
        bump(nt, bsdf, no.outputs['Fac'], 0.1)
    return node_mat(name, b)

M = {
    # (CASTLE-DETAIL 2: light lime mortar between darker stones, so the coursing shows at the map's home zoom)
    'stone': masonry('stone', (0.33, 0.30, 0.26), (0.25, 0.23, 0.20), mortar=(0.56, 0.53, 0.47), scale=0.9),
    'stone2': masonry('stone2', (0.44, 0.40, 0.34), (0.34, 0.31, 0.27), mortar=(0.66, 0.62, 0.55), scale=1.0),
    'marble': masonry('marble', (0.86, 0.84, 0.80), (0.78, 0.76, 0.72), mortar=(0.6, 0.58, 0.55), scale=0.8),
    'plaster': noisy('plaster', (0.66, 0.60, 0.48), (0.56, 0.50, 0.39), scale=0.8, bumpy=0.08),
    'timber': noisy('timber', (0.22, 0.13, 0.07), (0.14, 0.08, 0.04), scale=1.5, bumpy=0.15),
    'slate': tiles('slate', (0.15, 0.17, 0.22), (0.10, 0.11, 0.15), row=0.36),
    'tile': tiles('tile', (0.42, 0.14, 0.08), (0.33, 0.10, 0.06)),
    'thatch': noisy('thatch', (0.44, 0.35, 0.20), (0.28, 0.22, 0.12), scale=2.2, detail=10, bumpy=0.55),
    'copper': noisy('copper', (0.20, 0.36, 0.30), (0.15, 0.28, 0.23), scale=1.5, rough=0.45),
    'gold': flat('gold', (0.85, 0.62, 0.22), rough=0.3, metal=1.0),
    'iron': flat('iron', (0.18, 0.18, 0.2), rough=0.45, metal=0.8),
    'banner': flat('banner', (0.50, 0.03, 0.05), rough=0.6),
    'blue': flat('blue', (0.10, 0.18, 0.45), rough=0.6),
    'window': flat('window', (0.05, 0.04, 0.035), rough=0.3, emit=(1.0, 0.60, 0.26), power=9.0 if DUSK else 0.6),
    'glow': flat('glow', (0.2, 0.4, 0.9), rough=0.3, emit=(0.35, 0.6, 1.0), power=6.0),
    'fire': flat('fire', (0.4, 0.15, 0.0), rough=1.0, emit=(1.0, 0.5, 0.12), power=30.0 if DUSK else 12.0),
    'grass': meadow('grass'),
    'grass2': noisy('grass2', (0.07, 0.13, 0.04), (0.12, 0.18, 0.06), scale=0.5, detail=8, bumpy=0.3),
    'dirt': noisy('dirt', (0.30, 0.23, 0.15), (0.23, 0.17, 0.11), scale=0.6, bumpy=0.2),
    'cobble': cobbles('cobble', (0.32, 0.30, 0.27), (0.22, 0.20, 0.18), scale=1.5),
    'flag': cobbles('flag', (0.46, 0.42, 0.36), (0.33, 0.30, 0.26), scale=0.85),
    'water': flat('water', (0.06, 0.20, 0.30), rough=0.08),
    'slit': flat('slit', (0.03, 0.025, 0.02), rough=0.9),
    'streak': flat('streak', (0.15, 0.14, 0.12), rough=0.9),
    'ridge': flat('ridge', (0.10, 0.08, 0.07), rough=0.8),
    'street': street('street'),
    'yard': yard('yard'),
    'ivy': noisy('ivy', (0.07, 0.15, 0.05), (0.13, 0.22, 0.07), scale=4.0, bumpy=0.8),
    'linen': noisy('linen', (0.80, 0.76, 0.66), (0.66, 0.60, 0.50), scale=2.0, bumpy=0.1),
    'linen2': noisy('linen2', (0.36, 0.42, 0.58), (0.28, 0.33, 0.46), scale=2.0, bumpy=0.1),
    'leaf': noisy('leaf', (0.10, 0.24, 0.07), (0.18, 0.34, 0.10), scale=1.2, bumpy=0.6),
    'leaf2': noisy('leaf2', (0.14, 0.28, 0.12), (0.22, 0.38, 0.14), scale=1.2, bumpy=0.6),
    'pine': noisy('pine', (0.06, 0.17, 0.09), (0.10, 0.23, 0.12), scale=1.5, bumpy=0.6),
    'bark': flat('bark', (0.20, 0.13, 0.08)),
    'hay': noisy('hay', (0.80, 0.66, 0.32), (0.66, 0.52, 0.22), scale=3, bumpy=0.4),
    'crop': noisy('crop', (0.62, 0.56, 0.22), (0.50, 0.48, 0.18), scale=2, bumpy=0.5),
    'flower': flat('flower', (0.75, 0.15, 0.22)),
    'flower2': flat('flower2', (0.92, 0.80, 0.25)),
    'cloth': flat('cloth', (0.86, 0.78, 0.58)),
    'tile2': tiles('tile2', (0.36, 0.20, 0.12), (0.28, 0.15, 0.09)),
    'slate2': tiles('slate2', (0.19, 0.21, 0.20), (0.13, 0.15, 0.14), row=0.36),
    'leaf3': noisy('leaf3', (0.16, 0.22, 0.06), (0.26, 0.30, 0.09), scale=1.2, bumpy=0.6),
    'hedge': noisy('hedge', (0.06, 0.13, 0.05), (0.10, 0.18, 0.07), scale=3.0, bumpy=0.7),
    'canvas': noisy('canvas', (0.74, 0.66, 0.50), (0.62, 0.55, 0.40), scale=1.0, bumpy=0.1),
    'puddle': flat('puddle', (0.03, 0.04, 0.05), rough=0.03),
    'mud': noisy('mud', (0.10, 0.07, 0.045), (0.06, 0.04, 0.03), scale=2.0, rough=0.35, bumpy=0.2),
    'crate': masonry('crate', (0.42, 0.28, 0.15), (0.33, 0.21, 0.10), mortar=(0.10, 0.06, 0.03), scale=1.0, brick=(2.0, 0.22), relief=0.3, moss=False),
    'bale': bale('bale'),
    'rope': flat('rope', (0.30, 0.22, 0.12), rough=0.9),
    'awn_red': stripes('awn_red', (0.62, 0.12, 0.10), (0.88, 0.82, 0.68)),
    'awn_green': stripes('awn_green', (0.16, 0.36, 0.20), (0.86, 0.82, 0.68)),
    'awn_blue': stripes('awn_blue', (0.16, 0.24, 0.48), (0.88, 0.84, 0.72)),
    'grave': masonry('grave', (0.40, 0.39, 0.37), (0.34, 0.33, 0.31), scale=2.0, moss=True),
    'glass': stained('glass'),
    'oak': noisy('oak', (0.20, 0.11, 0.05), (0.13, 0.07, 0.03), scale=2.5, bumpy=0.25),
    'render': cracked('render'),
    'stripe': masonry('stripe', (0.70, 0.12, 0.10), (0.86, 0.80, 0.66), mortar=(0.7, 0.12, 0.1), scale=1.0, brick=(0.5, 5.0)),
    # (KEEP-MAP 5: the Eidolons' six flames on the Shrine, and the Sanctum's summoning light)
    'ice': flat('ice', (0.3, 0.7, 0.9), rough=0.2, emit=(0.25, 0.75, 1.0), power=0.9),
    'violet': flat('violet', (0.25, 0.08, 0.35), rough=0.4, emit=(0.55, 0.15, 1.0), power=0.9),
    'holy': flat('holy', (0.95, 0.88, 0.6), rough=0.3, emit=(1.0, 0.85, 0.45), power=0.9),
    'storm': flat('storm', (0.8, 0.8, 0.3), rough=0.3, emit=(1.0, 0.9, 0.2), power=0.9),
    'earth': flat('earth', (0.4, 0.6, 0.2), rough=0.4, emit=(0.4, 0.9, 0.2), power=0.9),
    'rune': flat('rune', (0.15, 0.35, 0.8), rough=0.3, emit=(0.2, 0.5, 1.0), power=0.9),
    # (RAVENS 4: a raven's feathers, black with a blue sheen)
    'raven': flat('raven', (0.012, 0.013, 0.02), rough=0.6),
    'nest': noisy('nest', (0.30, 0.22, 0.12), (0.18, 0.13, 0.07), scale=5.0, detail=10, bumpy=0.7),
    'dark': masonry('dark', (0.20, 0.19, 0.22), (0.15, 0.14, 0.17), mortar=(0.42, 0.40, 0.44), scale=1.0),
}

# ---------------------------------------------------------------- the kit
OBJS = []
# (where the game animates the life of a piece: flags in the wind, chimney smoke, fires, the mill's wheel; metres, recorded as built)
FX = []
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

def obj(bm, loc, rot=(0.0, 0.0, 0.0), smooth=False):
    """A mesh object from a bmesh, linked straight in (no operators: they slow down as the scene fills)."""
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
    return o

def box(x, y, z, w, d, h, m, rot=0.0, bevel=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    o = obj(bm, (x, y, z + h / 2), (0, 0, rot))
    if bevel is None:
        bevel = 0.07 if min(w, d, h) > 0.8 else 0.0
    if DUSK and m is M['fire']:
        light(x, y, z + h + 0.4, 70)
    if m is M['fire']:
        FX.append(('fire', x, y, z + h))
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
    return cone(x, y, z, r, h, m, n=n, r2=r)

def cone(x, y, z, r, h, m, n=20, r2=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r2, depth=h)
    o = keep(obj(bm, (x, y, z + h / 2)), m)
    # (a roof's cone ends in an iron finial with a ball)
    if r2 == 0 and h > 1.8 and m in (M['slate'], M['slate2'], M['blue'], M['tile'], M['tile2'], M['copper']):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.06, radius2=0.06, depth=1.0)
        keep(obj(bm, (x, y, z + h + 0.45)), M['iron'])
        ball(x, y, z + h + 0.95, 0.14, M['gold'], sub=1)
    return o

def ball(x, y, z, r, m, sub=2, sz=1.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=(1, 1, sz), verts=bm.verts)
    return keep(obj(bm, (x, y, z), smooth=True), m)

def dome(x, y, z, r, m):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS')
    return keep(obj(bm, (x, y, z), smooth=True), m)

def prism(x, y, z, w, d, h, m, rot=0.0, over=0.4):
    """A gabled roof: ridge along local x, capped (CASTLE-DETAIL)."""
    if 'ridge' in M and m is not M.get('thatch'):
        box(x, y, z + h - 0.12, w + over * 2 + 0.1, 0.32, 0.2, M['ridge'], rot=rot, bevel=0)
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

def plane(points, z, m, uvs=None):
    """A flat polygon (Blender metres) at height z, always facing up (CASTLE-DETAIL 2: a band laid from its far end faced down, and its
    material, bumped along that face, rendered it black)."""
    if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(points, points[1:] + points[:1])) < 0:
        points = points[::-1]
        uvs = uvs[::-1] if uvs else None
    me = bpy.data.meshes.new('poly')
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], p[1], z)) for p in points]
    f = bm.faces.new(vs)
    if uvs:
        # (CASTLE-DETAIL 3: u in metres along a band, v from one edge across to the other, for the street's ruts and worn edges)
        uv = bm.loops.layers.uv.new('UVMap')
        for loop, q in zip(f.loops, uvs):
            loop[uv].uv = q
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
    Lx = L + 2 * e
    return plane([(sx + nx, sy + ny), (ex + nx, ey + ny), (ex - nx, ey - ny), (sx - nx, sy - ny)], z, m, uvs=[(0, 1), (Lx, 1), (Lx, 0), (0, 0)])

def band(a, b, width, z, m):
    """CASTLE-DETAIL 2: a flat band from a to b at exactly height z (a rut, a verge): not one of the streets' heights, so it never lies in
    the plane of another band it crosses (two bands in one plane rendered black where they overlapped)."""
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1)
    if L < 0.01:
        return None
    nx, ny = -(y2 - y1) / L * width / 2, (x2 - x1) / L * width / 2
    return plane([(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)], z, m)

def windows(x, y, z, w, n, h=1.3, ww=0.7, rows=1, gap=1.8, face=-1):
    """A row of windows on a south (face -1) wall at y."""
    for r in range(rows):
        for i in range(n):
            px = x - w / 2 + (i + 0.5) * w / n
            box(px, y + face * 0.06, z + r * gap, ww, 0.14, h, M['window'])

def door(x, y, w=1.4, h=2.3, m=None):
    # (CASTLE-DETAIL 3: worn cobbles before the door)
    box(x, y - 0.9, 0, w + 1.4, 1.6, 0.045, M['cobble'], bevel=0)
    box(x, y - 0.08, 0, w, 0.16, h, m or M['timber'])
    box(x, y - 0.12, h - 0.1, w + 0.4, 0.2, 0.25, M['stone2'])

def chimney(x, y, z, h=2.0):
    FX.append(('smoke', x, y, z + h + 0.3))
    box(x, y, z, 0.8, 0.8, h, M['stone'])
    box(x, y, z + h, 1.0, 1.0, 0.25, M['stone2'], bevel=0)

def dormer(x, y, z, roof):
    """A dormer on a front roof slope: a little gabled window."""
    box(x, y, z, 1.3, 1.2, 1.2, M['plaster'], bevel=0)
    box(x, y - 0.62, z + 0.25, 0.6, 0.08, 0.7, M['window'], bevel=0)
    prism(x, y, z + 1.2, 1.2, 1.3, 0.8, roof, rot=math.pi / 2, over=0.15)

def buttresses(x, y, w, h, n=None):
    """Stepped buttresses along a south wall at y."""
    n = n or max(2, int(w / 3))
    for i in range(n + 1):
        px = x - w / 2 + i * w / n
        box(px, y - 0.45, 0, 0.7, 0.9, h * 0.7, M['stone'], bevel=0.03)
        box(px, y - 0.25, h * 0.7, 0.6, 0.5, h * 0.25, M['stone'], bevel=0.03)

def arches(x, y, z, w, n, h=2.2, ww=0.8):
    """Pointed (gothic) windows along a south wall at y: a tall light with a pointed head."""
    for i in range(n):
        px = x - w / 2 + (i + 0.5) * w / n
        box(px, y - 0.06, z, ww, 0.14, h, M['window'], bevel=0)
        pyramid(px, y - 0.13, z + h, ww, 0.01, ww * 0.9, M['window'])

def crenels(x, y, z, w, d, m, step=1.2):
    n = max(2, int(w / step))
    for i in range(n):
        if i % 2 == 0:
            px = x - w / 2 + (i + 0.5) * w / n
            # (set back a little from the parapet's edge: a merlon's face in the plane of the coping's rendered black)
            box(px, y - d / 2 + 0.33, z, w / n, 0.6, 0.8, m)
            box(px, y + d / 2 - 0.33, z, w / n, 0.6, 0.8, m)
    n = max(2, int(d / step))
    for i in range(n):
        # (CASTLE-DETAIL 3: the corners are the front and back rows' own: two merlons in one place rendered black where their tops met)
        if i % 2 == 0 and 0 < i < n - 1:
            py = y - d / 2 + (i + 0.5) * d / n
            box(x - w / 2 + 0.33, py, z, 0.6, d / n, 0.8, m)
            box(x + w / 2 - 0.33, py, z, 0.6, d / n, 0.8, m)

def ring_crenels(x, y, z, r, m):
    """CASTLE-DETAIL 3: merlons round a round tower's top, on its stone (square ones hung past it in the air, their shaded undersides black)."""
    n = max(8, 2 * int(math.pi * r / 0.8))
    for i in range(0, n, 2):
        a = 2 * math.pi * i / n
        box(x + math.cos(a) * (r - 0.25), y + math.sin(a) * (r - 0.25), z, 0.5, 2 * math.pi * r / n, 0.8, m, rot=a)

def banner(x, y, z, h=3.0, w=1.2, m=None):
    box(x, y - 0.1, z - h, w, 0.08, h, m or M['banner'])
    box(x, y - 0.12, z - 0.15, w + 0.3, 0.12, 0.15, M['gold'])

def pennant(x, y, z):
    """A flagpole; its pennant is drawn by the game, flying in the wind."""
    cyl(x, y, z, 0.06, 2.2, M['timber'], n=6)
    FX.append(('flag', x, y, z + 2.2))

def barrel(x, y):
    # (CASTLE-DETAIL 3: iron hoops, and a lid set in its rim)
    cyl(x, y, 0, 0.45, 1.0, M['crate'], n=14)
    for z in (0.14, 0.78):
        cyl(x, y, z, 0.47, 0.07, M['iron'], n=14)
    cyl(x, y, 0.93, 0.47, 0.07, M['iron'], n=14)
    cyl(x, y, 0.96, 0.38, 0.05, M['timber'], n=14)

def crate(x, y, s=0.9):
    # (CASTLE-DETAIL 3: boards, and a darker frame on its lid)
    box(x, y, 0, s, s, s, M['crate'], bevel=0.04)
    for d in (-1, 1):
        box(x + d * (s / 2 - 0.05), y, s, 0.1, s, 0.04, M['timber'], bevel=0)
        box(x, y + d * (s / 2 - 0.05), s, s, 0.1, 0.04, M['timber'], bevel=0)

def hay(x, y):
    # (CASTLE-DETAIL 3: a round bale, its top rolled in rings, bound twice)
    cyl(x, y, 0, 0.7, 0.9, M['bale'], n=16)
    for z in (0.25, 0.62):
        cyl(x, y, z, 0.72, 0.05, M['rope'], n=16)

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

LEAF_TEX = None
def lumpy(o, s):
    """CASTLE-DETAIL: a canopy's clump made lumpy, as leaves gather: displaced by a soft noise."""
    global LEAF_TEX
    if LEAF_TEX is None:
        LEAF_TEX = bpy.data.textures.new('leafy', 'CLOUDS')
        LEAF_TEX.noise_scale = 0.45
    d = o.modifiers.new('d', 'DISPLACE')
    d.texture = LEAF_TEX
    d.strength = 0.45 * s
    d.mid_level = 0.5
    return o

def tree(x, y, kind, s=1.0):
    """CASTLE-DETAIL: a tree with a real canopy: leaf clumps gathered round its crown, a trunk flaring into its roots, each tree its own."""
    r = random.Random(int(x * 73 + y * 31 + s * 11))
    if kind == 'pine':
        cone(x, y, 0, 0.36 * s, 0.4 * s, M['bark'], n=6, r2=0.2 * s)
        cyl(x, y, 0, 0.2 * s, 1.4 * s, M['bark'], n=6)
        for i, (rad, h) in enumerate([(2.0, 2.5), (1.7, 2.3), (1.3, 2.1), (0.9, 1.9)]):
            c = cone(x + r.uniform(-0.12, 0.12) * s, y + r.uniform(-0.12, 0.12) * s, (1.0 + i * 1.15) * s, rad * s * r.uniform(0.9, 1.1), h * s, M['pine'], n=10)
            c.rotation_euler = (0, 0, r.uniform(0, math.pi))
            lumpy(c, s * 0.5)
    else:
        m = M['leaf'] if kind == 'oak' else M['leaf2'] if kind == 'birch' else M['leaf3']
        m2 = M['leaf3'] if kind == 'oak' else M['leaf'] if kind == 'birch' else M['leaf2']
        cone(x, y, 0, 0.55 * s, 0.5 * s, M['bark'], n=7, r2=0.24 * s)
        cyl(x, y, 0, 0.24 * s, 2.4 * s, M['bark'], n=7)
        # (two boughs reaching out into the crown)
        for k in range(2):
            a = r.uniform(0, math.pi * 2)
            b = box(x + math.cos(a) * 0.5 * s, y + math.sin(a) * 0.5 * s, 2.0 * s, 1.2 * s, 0.16 * s, 0.16 * s, M['bark'], rot=a, bevel=0)
            b.rotation_euler.y = -0.6
        lumpy(ball(x, y, 3.3 * s, 1.6 * s, m, sub=2, sz=0.85), s)
        for k in range(r.randint(6, 9)):
            a = k / 7 * math.pi * 2 + r.uniform(-0.4, 0.4)
            rr = r.uniform(0.8, 1.5) * s
            o = ball(x + math.cos(a) * rr, y + math.sin(a) * rr * 0.9, r.uniform(2.6, 3.9) * s, r.uniform(0.85, 1.25) * s, m if r.random() < 0.7 else m2, sub=2, sz=r.uniform(0.75, 0.95))
            lumpy(o, s * 0.8)

def bush(x, y, s=1.0, m=None):
    lumpy(ball(x, y, 0.4 * s, 0.7 * s, m or M['leaf'], sub=2, sz=0.7), s * 0.5)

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
        # (a stone house: a plinth, and buttresses along its long sides)
        box(x, y, 0, w + 0.2, d + 0.2, 0.5, M['stone'], bevel=0.04)
        if w > 7:
            buttresses(x, y - d / 2, w, h * 0.8)
    rr = random.Random(int(x * 31 + y * 17 + w * 7))
    if rot_roof == 0:
        chimney(x + w * rr.uniform(-0.3, 0.3), y + d * 0.15, h + rh * 0.3, rh * 0.9)
        if w > 5.5:
            for dx in ([-w / 4, w / 4] if w > 8 else [0]):
                dormer(x + dx, y - d / 4, h + rh * 0.25, roof)
    prism(x, y, h, w, d, rh, roof, rot=rot_roof)
    windows(x, y - d / 2, h * 0.45, w * 0.8, n_win)
    if door_x is not None:
        door(x + door_x, y - d / 2)
    # (CASTLE-DETAIL: some houses have a porch over the door, some barrels against the side (both inside the street's clearance); at dusk the windows' warm light
    # spills on the ground in front)
    px = x + (door_x if door_x is not None else 0)
    if rr.random() < 0.35 and w > 4:
        for k in (-0.9, 0.9):
            box(px + k, y - d / 2 - 1.0, 0, 0.16, 0.16, 2.2, M['timber'], bevel=0)
        prism(px, y - d / 2 - 0.6, 2.2, 2.2, 1.2, 0.7, roof, over=0.2)
    if rr.random() < 0.25:
        barrel(x + w / 2 + 0.5, y - d / 3)
        barrel(x + w / 2 + 0.5, y - d / 3 + 1.0)
    if DUSK and n_win and rr.random() < 0.6:
        light(x, y - d / 2 - 1.6, 1.4, 22)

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
        arches(0, -1.5, 1.4, 8, 4, h=2.6, ww=0.9)
        buttresses(0, -1.5, 9.5, 6.0, 4)
        door(0, -1.5, 1.8, 2.8)
        fence([(-5.0, -1.8), (-5.0, -5.0), (5.0, -5.0), (5.0, -1.8)])
        flowers(-2.8, -3.4, 3, 2)
        flowers(2.8, -3.4, 3, 2)
    else:
        box(0, 2.0, 0, 10, 7.5, 6.5, M['stone2'])
        crenels(0, 2.0, 6.5, 10, 7.5, M['stone2'])
        cyl(0, 2.0, 6.5, 3.0, 1.2, M['stone2'])
        dome(0, 2.0, 7.7, 3.0, M['copper'])
        arches(0, -1.75, 1.4, 8.6, 4, h=2.8, ww=0.9)
        buttresses(0, -1.75, 10, 6.5, 4)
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
        for side in (-1, 1):
            for k in range(4):
                box(side * 3.4, 0.0 + k * 2.2, 0, 0.8, 0.7, 4.6, M['stone'])
                cone(side * 3.4, 0.0 + k * 2.2, 4.6, 0.35, 1.4, M['slate'], n=6)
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
    h = [10, 13.5, 17][l]
    box(0, 1.5, 0, w, w, h, M['stone2'])
    crenels(0, 1.5, h, w, w, M['stone2'])
    buttresses(0, 1.5 - w / 2, w, h * 0.5, 3)
    for r in range(3 if l else 2):
        arches(0, 1.5 - w / 2, h * 0.32 + r * h * 0.22, w * 0.6, 3, h=1.5, ww=0.6)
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

# ---------------------------------------------------------------- KEEP-MAP 3: the gothic kit
# (pointed windows with tracery, rose windows, spires with crockets, flying buttresses, carved doors with iron, heraldry, jettied
#  timber; then every building in one look a level, each grander than the last, and the keep in six stages with the town)

def tracery(x, y, z, w, h, face=-1, glass=None):
    """A pointed window on a south (face -1) wall at y: a stone frame, a mullion, a pointed head and a small round light above."""
    g = glass or M['glass']
    f = y + face * 0.08
    box(x, f, z, w, 0.14, h, g, bevel=0)
    pyramid(x, f - 0.01 * face, z + h, w, 0.14, w * 0.85, g)
    for sx in (-1, 1):
        box(x + sx * (w / 2 + 0.07), f + face * 0.06, z - 0.05, 0.16, 0.2, h + w * 0.6, M['stone2'], bevel=0)
    box(x, f + face * 0.07, z, 0.08, 0.1, h + w * 0.3, M['stone2'], bevel=0)
    box(x, f + face * 0.06, z - 0.15, w + 0.4, 0.22, 0.16, M['stone2'], bevel=0)

def rose(x, y, z, r, face=-1):
    """A rose window: a wheel of stained glass in a stone ring, with its spokes."""
    o = cyl(x, y + face * 0.08, z, r, 0.16, M['glass'], n=24)
    o.rotation_euler = (math.pi / 2, 0, 0)
    ring = cyl(x, y + face * 0.12, z, r + 0.18, 0.08, M['stone2'], n=24)
    ring.rotation_euler = (math.pi / 2, 0, 0)
    for k in range(8):
        a = k * math.pi / 8
        b = box(x, y + face * 0.18, z - r, 0.08, 0.08, r * 2, M['stone2'], bevel=0)
        b.location = (x, y + face * 0.18, z)
        b.rotation_euler = (0, a, 0)

def spire(x, y, z, r, h, m=None, n=8, crockets=True, gilt=False):
    """A spire: a tall cone with crockets climbing its edges and a finial (gilt at the grandest)."""
    m = m or M['slate']
    cone(x, y, z, r, h, m, n=n)
    if crockets:
        for k in range(1, 6):
            t = k / 6.5
            rr = r * (1 - t) + 0.05
            for a in range(4):
                ang = a * math.pi / 2 + math.pi / 4
                box(x + math.cos(ang) * rr, y + math.sin(ang) * rr, z + h * t, 0.22, 0.22, 0.3, M['stone2'], bevel=0)
    if gilt:
        ball(x, y, z + h + 0.3, 0.25, M['gold'], sub=1)

def pinnacle(x, y, z, h=2.0):
    box(x, y, z, 0.5, 0.5, h * 0.55, M['stone2'], bevel=0.03)
    spire(x, y, z + h * 0.55, 0.32, h * 0.6, M['stone2'], n=4, crockets=False)

def flying(x, y, z, reach, h, face=-1):
    """A flying buttress: a pier out from the wall, an arm leaning back to the wall's top, a pinnacle on the pier."""
    px, py = x, y + face * reach
    box(px, py, 0, 0.8, 0.8, h * 0.75, M['stone'], bevel=0.04)
    arm = box(x, y + face * reach / 2, h * 0.6, 0.35, reach * 1.15, 0.35, M['stone'], bevel=0)
    arm.rotation_euler = (math.atan2(h * 0.35, reach) * (1 if face < 0 else -1), 0, 0)
    pinnacle(px, py, h * 0.75, 1.8)

def carved_door(x, y, w=1.6, h=2.6, gilt=False):
    """A door in a pointed stone arch, its leaves banded and studded with iron."""
    box(x, y - 0.06, 0, w, 0.14, h, M['oak'], bevel=0)
    pyramid(x, y - 0.07, h, w, 0.14, w * 0.6, M['oak'])
    for k in range(3):
        box(x, y - 0.15, 0.4 + k * h * 0.32, w, 0.04, 0.09, M['gold'] if gilt else M['iron'], bevel=0)
    for sx in (-1, 1):
        box(x + sx * (w / 2 + 0.18), y - 0.18, 0, 0.36, 0.3, h + 0.4, M['stone2'], bevel=0.03)
    pyramid(x, y - 0.2, h + 0.4, w + 0.7, 0.3, w * 0.75, M['stone2'])

def heraldry(x, y, z, h=3.0, w=1.3, field=None, charge=None):
    """A heraldic banner hung from a gilt rod: its field, a stripe and a charge (a lozenge)."""
    box(x, y - 0.1, z - h, w, 0.06, h, field or M['banner'], bevel=0)
    box(x, y - 0.14, z - h * 0.45, w, 0.04, 0.22, charge or M['gold'], bevel=0)
    d = box(x, y - 0.15, z - h * 0.72, 0.5, 0.04, 0.5, charge or M['gold'], bevel=0)
    d.rotation_euler = (0, math.pi / 4, 0)
    box(x, y - 0.13, z - 0.1, w + 0.3, 0.1, 0.12, M['gold'], bevel=0)

def jettied(x, y, w, d, h1, h2, roof, rh, wall=None):
    """A timber-framed upper storey jutting over a stone or plaster ground floor: posts, rails, braces and a deep roof."""
    box(x, y, 0, w, d, h1, wall or M['stone'])
    box(x, y - 0.35, h1, w + 0.6, d + 0.7, h2, M['render'])
    f = y - (d + 0.7) / 2 - 0.36
    n = max(3, int(w / 1.2))
    for i in range(n + 1):
        box(x - (w + 0.6) / 2 + i * (w + 0.6) / n, f, h1, 0.2, 0.1, h2, M['timber'], bevel=0)
    for z in (h1 + 0.05, h1 + h2 - 0.2):
        box(x, f, z, w + 0.6, 0.1, 0.2, M['timber'], bevel=0)
    for i in range(n):
        if i % 2 == 0:
            b = box(x - (w + 0.6) / 2 + (i + 0.5) * (w + 0.6) / n, f - 0.02, h1 + 0.2, 0.14, 0.08, h2 * 1.05, M['timber'], bevel=0)
            b.rotation_euler = (0, 0.55 if i % 4 == 0 else -0.55, 0)
    prism(x, y - 0.35, h1 + h2, w + 0.6, d + 0.7, rh, roof, over=0.45)

def tier_of(L, top):
    """Where a level stands between a building's first look and its grandest: 0.0 to 1.0."""
    return 0.0 if top <= 1 else (L - 1) / (top - 1)

# KEEP-MAP 5: each level's step on the ladder (its stage, and whether it is that stage's second, grander look), so no two levels of a
# building share a look. A seven-level building would have met the timber hall and the gothic hall twice each (levels 1 and 2, 4 and 5);
# their second look adds a stone-footed annex under tile and lanterns, or a tower porch over the door with braziers.
LADDER = {3: [(0, False), (2, False), (4, False)], 4: [(0, False), (1, False), (3, False), (4, False)],
          5: [(0, False), (1, False), (2, False), (3, False), (4, False)],
          7: [(0, False), (0, True), (1, False), (2, False), (2, True), (3, False), (4, False)]}

def brazier(x, y, h=1.3, flame=None):
    """A standing iron brazier: a post on a stone foot, a bowl and its fire (lit at dusk, and flickered by the game)."""
    box(x, y, 0, 0.6, 0.6, 0.3, M['stone2'], bevel=0.02)
    cyl(x, y, 0.3, 0.1, h - 0.3, M['iron'], n=8)
    cone(x, y, h, 0.22, 0.25, M['iron'], n=10, r2=0.45)
    box(x, y, h + 0.25, 0.55, 0.55, 0.35, flame or M['fire'], bevel=0)

def cresting(x, y, z, w):
    """A gilt ridge cresting: a gold rail along a roof's ridge with a fleur at either end and finials between."""
    box(x, y, z, w, 0.16, 0.14, M['gold'], bevel=0)
    for k in range(int(w / 1.2) + 1):
        cone(x - w / 2 + k * w / max(1, int(w / 1.2)), y, z + 0.14, 0.1, 0.45, M['gold'], n=6)

def civic(L, top, wide=9.0, deep=6.0, base=3.6, roofs=('thatch', 'tile', 'slate', 'slate', 'slate2')):
    """The body every building grows through: a timber and plaster hall; then stone below and a jettied timber storey; then a stone hall
    with tracery and dormers; then dressed stone with buttresses and a corner tower; then the grandest, with a wing, flying buttresses,
    pinnacles, gilt and heraldry. Each level is its own step (a little taller, wider, a window and a banner more), so every upgrade shows.
    Returns the hall's (width, depth, wall height, front y) for the building's own pieces."""
    p = tier_of(L, top)
    stage, plus = LADDER.get(top, ())[L - 1] if L - 1 < len(LADDER.get(top, ())) else (min(4, int(p * 4 + 0.001)), False)
    w = wide * (0.78 + 0.22 * p)
    d = deep * (0.8 + 0.2 * p)
    h = base * (1 + 0.55 * p)
    y0 = 1.6
    fy = y0 - d / 2
    roof = M[roofs[stage]]
    rh = 2.2 + 1.4 * p
    if stage == 0:
        house(0, y0, w, d, h, M['plaster'], roof, rh=rh, n_win=2 + (L % 2))
        door(0, fy, 1.3, 2.1)
        if plus:
            # (the timber hall's second look: a stone foot, a lean-to annex under tile, and lanterns by the door)
            box(0, y0, 0, w + 0.3, d + 0.3, 0.7, M['stone'], bevel=0.04)
            box(w / 2 + 1.3, y0 + 0.3, 0, 2.6, d * 0.75, h * 0.7, M['stone'])
            prism(w / 2 + 1.3, y0 + 0.3, h * 0.7, 2.6, d * 0.75, 1.4, M['tile'], rot=math.pi / 2, over=0.25)
            windows(w / 2 + 1.3, y0 + 0.3 - d * 0.375, 0.9, 1.6, 1, h=1.0, ww=0.6)
            for sx in (-1, 1):
                cyl(sx * 1.2, fy - 0.5, 0, 0.07, 2.0, M['iron'], n=6)
                box(sx * 1.2, fy - 0.5, 2.0, 0.32, 0.32, 0.4, M['fire'], bevel=0)
    elif stage == 1:
        jettied(0, y0, w, d, h * 0.5, h * 0.55, roof, rh)
        carved_door(0, fy - 0.02, 1.4, 2.2)
        chimney(w * 0.3, y0 + d * 0.2, h + rh * 0.3, rh)
    else:
        mat = M['stone'] if stage == 2 else M['stone2']
        box(0, y0, 0, w, d, h, mat)
        box(0, y0, 0, w + 0.3, d + 0.3, 0.6, M['stone'], bevel=0.04)
        prism(0, y0, h, w, d, rh, roof, over=0.35)
        n = 3 + int(p * 3)
        for i in range(n):
            px = -w / 2 + (i + 0.5) * w / n
            if abs(px) > 1.2:
                tracery(px, fy, h * 0.3, 0.75, h * 0.38)
        carved_door(0, fy, 1.6, 2.6, gilt=stage == 4)
        for dx in ([-w / 4, w / 4] if w > 7 else [0]):
            dormer(dx, y0 - d / 4, h + rh * 0.25, roof)
        chimney(w * 0.32, y0 + d * 0.25, h + rh * 0.35, rh * 0.9)
        if plus:
            # (the gothic hall's second look: a square tower porch over the door, crenellated and bannered, and braziers before it)
            box(0, fy - 0.8, 0, 2.8, 1.8, h + 2.6, M['stone2'])
            crenels(0, fy - 0.8, h + 2.6, 3.2, 2.2, M['stone2'], step=0.8)
            box(0, fy - 0.8, h + 2.6, 3.2, 2.2, 0.3, M['stone'])
            carved_door(0, fy - 1.72, 1.4, 2.4)
            tracery(0, fy - 1.72, h * 0.75, 0.7, 1.4)
            heraldry(0, fy - 1.75, h + 2.4, h=1.8, w=0.9, field=M['blue'])
            pennant(0, fy - 0.8, h + 2.9)
            for sx in (-1, 1):
                brazier(sx * 2.4, fy - 2.2)
        if stage >= 3:
            buttresses(0, fy, w, h, max(3, int(w / 2.4)))
            # (a corner tower with its spire)
            cyl(w / 2 + 0.4, fy + 0.6, 0, 1.4, h + 3.0 + 2 * p, M['stone2'])
            ring_crenels(w / 2 + 0.4, fy + 0.6, h + 3.0 + 2 * p, 1.4, M['stone2'])
            spire(w / 2 + 0.4, fy + 0.6, h + 3.0 + 2 * p, 1.6, 4.0 + 2 * p, gilt=stage == 4)
        if stage == 4:
            # (a wing, flying buttresses on the far side, pinnacles along the ridge, gilt)
            box(-w / 2 - 1.6, y0 + 0.6, 0, 3.2, d * 0.8, h * 0.8, M['stone2'])
            prism(-w / 2 - 1.6, y0 + 0.6, h * 0.8, 3.2, d * 0.8, rh * 0.8, roof, rot=math.pi / 2, over=0.3)
            tracery(-w / 2 - 1.6, y0 + 0.6 - d * 0.4, h * 0.25, 0.7, h * 0.35)
            for k in range(3):
                flying(-w / 4 + k * w / 4, y0 + d / 2, 0, 1.6, h, face=1)
            for k in range(4):
                pinnacle(-w / 2 + 0.4 + k * (w - 0.8) / 3, fy + 0.3, h, 1.6)
            # (KEEP-MAP 5: the top level's crown: a gilt cresting along the ridge and braziers either side of the door)
            cresting(0, y0, h + rh, w * 0.8)
            for sx in (-1, 1):
                brazier(sx * 2.0, fy - 1.6, 1.5)
    # (a banner for each level past the first, then more light: the grander, the more of both)
    for k in range(min(4, L - 1)):
        heraldry(-w / 2 + 0.9 + k * 1.5, fy - 0.12, h - 0.2, h=min(2.8, h * 0.55), w=0.9,
                 field=M['banner'] if k % 2 == 0 else M['blue'])
    if L >= 2:
        box(-1.3, fy - 0.3, 2.2, 0.3, 0.3, 0.4, M['fire'])
    if L >= 4:
        box(1.3, fy - 0.3, 2.2, 0.3, 0.3, 0.4, M['fire'])
    return w, d, h, fy

def g_treasury(L, top=5):
    w, d, h, fy = civic(L, top, wide=8.5, deep=6.0, base=3.4)
    p = tier_of(L, top)
    for k in range(1 + L):
        x = -w / 2 + 0.6 + k * 1.1
        box(x, fy - 1.2, 0, 0.9, 0.6, 0.6, M['oak'])
        box(x, fy - 1.2, 0.6, 0.9, 0.6, 0.1, M['gold'])
    if L == top:
        cyl(0, 1.6, h, 2.4, 1.0, M['stone2'])
        dome(0, 1.6, h + 1.0, 2.4, M['gold'])
        ball(0, 1.6, h + 3.6, 0.35, M['gold'], sub=1)
    if p >= 0.5:
        for sx in (-1, 1):
            box(sx * 1.6, fy - 1.0, 0, 0.5, 0.5, 1.2, M['stone2'])
            ball(sx * 1.6, fy - 1.0, 1.4, 0.3, M['gold'], sub=1)

def g_barracks(L, top=7):
    w, d, h, fy = civic(L, top, wide=10.5, deep=5.6, base=3.4)
    n = 1 + L // 2
    fence([(-w / 2, fy - 0.8), (-w / 2, fy - 3.8), (w / 2, fy - 3.8), (w / 2, fy - 0.8)])
    for k in range(n):
        dummy(-w / 2 + 1.4 + k * (w - 2.8) / max(1, n - 1), fy - 2.4)
    if L >= 4:
        box(w / 2 - 1.2, fy - 1.6, 0, 1.8, 0.3, 1.6, M['timber'])
        for k in range(4):
            cyl(w / 2 - 1.9 + k * 0.45, fy - 1.8, 0, 0.05, 2.0, M['iron'], n=6)

def g_armoury(L, top=7):
    w, d, h, fy = civic(L, top, wide=9.0, deep=6.2, base=3.6, roofs=('thatch', 'tile', 'slate', 'slate2', 'slate2'))
    for k in range(1 + L // 2):
        x = -w / 2 + 1.0 + k * 1.3
        cyl(x, fy - 1.2, 0, 0.32, 1.5, M['iron'], n=10)
        ball(x, fy - 1.2, 1.75, 0.28, M['iron'], sub=1)
    if L >= 3:
        box(w / 2 - 1.4, fy - 1.3, 0, 1.8, 0.4, 1.8, M['timber'])
        for k in range(3):
            cyl(w / 2 - 2.0 + k * 0.6, fy - 1.5, 0, 0.05, 2.4, M['iron'], n=6)
    if L >= 6:
        cyl(-w / 2 - 0.6, 3.0, 0, 1.8, h + 5.0, M['stone2'])
        ring_crenels(-w / 2 - 0.6, 3.0, h + 5.0, 1.8, M['stone2'])
        spire(-w / 2 - 0.6, 3.0, h + 5.0, 2.0, 4.0 + (L - 6) * 2, gilt=L == top)
    if L == top:
        # (KEEP-MAP 5: the Reliquary's crown: a gilt dome on a drum over the hall, and a glowing relic case on a plinth in the forecourt)
        cyl(0.6, 1.8, h, 2.0, 1.6, M['stone2'], n=16)
        dome(0.6, 1.8, h + 1.6, 2.0, M['gold'])
        spire(0.6, 1.8, h + 3.5, 0.35, 1.6, M['gold'], n=6, crockets=False)
        box(w / 2 - 1.0, fy - 2.6, 0, 1.4, 1.4, 0.8, M['marble'], bevel=0.03)
        box(w / 2 - 1.0, fy - 2.6, 0.8, 0.8, 0.8, 0.9, M['rune'], bevel=0)
        pyramid(w / 2 - 1.0, fy - 2.6, 1.7, 1.0, 1.0, 0.6, M['gold'])

def g_stable(L, top=5):
    w, d, h, fy = civic(L, top, wide=11.0, deep=5.4, base=3.0)
    fence([(-5.6, fy - 0.6), (-5.6, fy - 4.4), (5.6, fy - 4.4), (5.6, fy - 0.6)])
    for k in range(L):
        hay(-4.6 + k * 1.5, fy - 3.4)
    if L >= 3:
        box(2.6, fy - 2.4, 0, 2.6, 0.8, 0.6, M['stone'])
        box(2.6, fy - 2.4, 0.5, 2.4, 0.6, 0.06, M['water'])
    if L >= 4:
        box(0, 1.6, h + 2.6, 1.6, 1.6, 1.6, M['timber'])
        pyramid(0, 1.6, h + 4.2, 2.2, 2.2, 1.8, M['copper'])

def g_library(L, top=5):
    w, d, h, fy = civic(L, top, wide=9.0, deep=6.6, base=4.2)
    if L >= 2:
        fence([(-w / 2, fy - 0.8), (-w / 2, fy - 3.4), (w / 2, fy - 3.4), (w / 2, fy - 0.8)])
        flowers(-w / 4, fy - 2.2, w / 2 - 1.0, 1.6)
        flowers(w / 4, fy - 2.2, w / 2 - 1.0, 1.6)
    if L >= 3:
        rose(0, fy, h * 0.78, 0.9)
    if L == top:
        cyl(0, 1.8, h, 2.6, 1.4, M['stone2'])
        dome(0, 1.8, h + 1.4, 2.6, M['copper'])
        spire(0, 1.8, h + 4.0, 0.4, 1.8, M['gold'], n=6, crockets=False)

def g_mage(L, top=7):
    p = tier_of(L, top)
    h = 9 + 1.9 * (L - 1)
    r = 1.8 + 0.2 * L
    cyl(0, 1.2, 0, r + 0.7, 1.2, M['stone'])
    cyl(0, 1.2, 0, r, h, M['stone2'] if L > 1 else M['stone'])
    for k in range(1, min(L, 5) + 1):
        z = h * k / (min(L, 5) + 1)
        cyl(0, 1.2, z, r + 0.15, 0.3, M['stone'], n=20)
        tracery(0, 1.2 - r, z + 0.5, 0.55, 1.2, glass=M['glow'])
    ring_crenels(0, 1.2, h, r, M['stone2'])
    spire(0, 1.2, h, r + 0.4, 5 + 0.8 * L, M['blue'], n=12, gilt=L == top)
    carved_door(0, 1.2 - r, 1.2, 2.2)
    if L >= 2:
        for i in range(12):
            a = i * 0.55
            box(math.cos(a) * (r + 0.5), 1.2 + math.sin(a) * (r + 0.5), i * h / 14, 1.0, 0.6, 0.2, M['stone'], rot=a, bevel=0)
    if L >= 3:
        for sx in ((-1, 1) if L >= 4 else (-1,)):
            cyl(sx * (r + 2.2), 0.6, 0, 0.9, h * 0.45, M['stone2'])
            spire(sx * (r + 2.2), 0.6, h * 0.45, 1.1, 3.0, M['blue'], n=8, gilt=L >= 6)
    if L >= 4:
        cyl(0, 1.2, h * 0.62, r + 0.9, 0.3, M['stone'])
        for k in range(8):
            a = k * math.pi / 4
            box(math.cos(a) * (r + 0.85), 1.2 + math.sin(a) * (r + 0.85), h * 0.62 + 0.3, 0.15, 0.15, 0.8, M['iron'], bevel=0)
    if L >= 6:
        flying(0, 1.2 + r, 0, 2.2, h * 0.5, face=1)
    # (KEEP-MAP 5: from level 2 a walled yard round the tower's foot, open at the front, its wall's top lit by lanterns; from level 5 gilt
    #  bands on the spire and blue braziers at the yard's gate; from level 6 flying buttresses leaning in from the front, either side)
    if L >= 2:
        R = r + 3.6
        for k in range(18):
            a = -math.pi / 2 + (k + 0.5) * 2 * math.pi / 18
            if abs(math.cos(a)) < 0.35 and math.sin(a) < 0:
                continue
            box(math.cos(a) * R, 1.2 + math.sin(a) * R * 0.85, 0, 2 * math.pi * R / 18 + 0.1, 0.5, 1.1, M['stone'], rot=a + math.pi / 2, bevel=0.03)
        for sx in (-1, 1):
            box(sx * 1.3, 1.2 - R * 0.85, 0, 0.7, 0.7, 1.6, M['stone2'], bevel=0.03)
            if L >= 5:
                brazier(sx * 1.3, 1.2 - R * 0.85 - 0.9, 1.3, M['rune'])
            else:
                box(sx * 1.3, 1.2 - R * 0.85, 1.6, 0.36, 0.36, 0.36, M['fire'], bevel=0)
    if L >= 5:
        sh = 5 + 0.8 * L
        for t in (0.15, 0.4, 0.62):
            cyl(0, 1.2, h + sh * t, (r + 0.4) * (1 - t) + 0.06, 0.25, M['gold'], n=12)
    if L >= 6:
        for sx in (-1, 1):
            flying(sx * r * 0.72, 1.2 - r * 0.72, 0, 2.0, h * 0.45, face=-1)
    # (KEEP-MAP 5: the tower's higher levels told apart at a glance: from level 5 glowing rune bands round the top storey, one a level;
    #  from level 6 a ring of standing stones lit blue round its foot; at the top a great floating crystal in a glowing halo)
    for k in range(max(0, L - 4)):
        cyl(0, 1.2, h * (0.8 - 0.09 * k), r + 0.12, 0.28, M['rune'], n=24)
    if L >= 6:
        for k in range(6):
            a = math.pi / 6 + k * math.pi / 3
            x, y = math.cos(a) * (r + 2.6), 1.2 + math.sin(a) * (r + 2.6)
            box(x, y, 0, 0.6, 0.6, 2.2, M['stone2'], rot=a, bevel=0.03)
            box(x, y, 2.2, 0.36, 0.36, 0.36, M['rune'], rot=a, bevel=0)
    if L == top:
        cz = h + 7 + 0.8 * L
        # (a gem: two four-sided points, base to base)
        cone(0, 1.2, cz + 1.3, 1.0, 2.0, M['rune'], n=4)
        low = cone(0, 1.2, cz - 0.4, 1.0, 1.7, M['rune'], n=4)
        low.rotation_euler = (math.pi, 0, 0)
        low.location.z = cz + 0.45
        for k in range(10):
            a = k * math.pi / 5
            ball(math.cos(a) * 2.4, 1.2 + math.sin(a) * 2.4, cz + 1.3 + 0.5 * math.sin(a), 0.28, M['rune'], sub=1)
        if DUSK:
            light(0, 1.2, cz + 1.5, 300)

def g_chapel(L, top=3):
    p = tier_of(L, top)
    w, d = 5.2 + 0.8 * L, 8.0 + 0.6 * L
    h = 4.2 + 1.0 * L
    y0 = 2.2
    fy = y0 - d / 2
    mat = M['stone'] if L == 1 else M['stone2']
    box(0, y0, 0, w, d, h, mat)
    prism(0, y0, h, w, d, 3.0 + 0.6 * L, M['slate'], rot=math.pi / 2)
    for k in range(3):
        tracery(-w / 2 - 0.05, fy + 1.6 + k * 2.2, h * 0.3, 0.7, h * 0.4, face=-1)
    carved_door(0, fy, 1.6, 2.6 + 0.2 * L, gilt=L == top)
    if L == 1:
        box(0, fy + 0.2, h, 1.2, 0.8, 2.6, mat)
        prism(0, fy + 0.2, h + 2.6, 1.2, 0.8, 1.0, M['slate'], rot=math.pi / 2, over=0.1)
        tracery(0, fy, h * 0.5, 0.8, 1.4)
    if L >= 2:
        rose(0, fy, h * 0.68, 0.7 + 0.3 * L)
        for k in range(4):
            box(w / 2 + 0.5, fy + 1.4 + k * 2.0, 0, 0.8, 0.9, h * 0.8, M['stone'], bevel=0.04)
            pinnacle(w / 2 + 0.5, fy + 1.4 + k * 2.0, h * 0.8, 1.6)
    if L == 2:
        box(w / 2 + 1.6, fy + 0.4, 0, 2.6, 2.6, h + 5.5, mat)
        spire(w / 2 + 1.6, fy + 0.4, h + 5.5, 1.8, 5.0)
        for x, y in [(-w / 2 - 1.8, fy - 0.6), (-w / 2 - 2.8, fy - 1.8)]:
            box(x, y, 0, 0.6, 0.25, 0.9, M['grave'])
    if L == top:
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.6), fy - 0.6, 0, 2.4, 2.4, h + 7.0, M['stone2'])
            for k in range(3):
                tracery(sx * (w / 2 - 0.6), fy - 1.82, h * 0.4 + k * 2.4, 0.5, 1.4)
            spire(sx * (w / 2 - 0.6), fy - 0.6, h + 7.0, 1.7, 7.5, gilt=True)
            pinnacle(sx * (w / 2 - 0.6) - 1.1, fy - 1.7, h + 7.0, 1.4)
        heraldry(0, fy - 0.15, h - 0.3, h=2.2, w=1.0, field=M['blue'])

def g_smithy(L, top=3):
    w, d, h, fy = civic(L, top, wide=8.0, deep=5.6, base=3.2, roofs=('thatch', 'tile2', 'slate2', 'slate2', 'slate2'))
    for k in range(L):
        x = -w / 3 + k * w / 3
        box(x, fy - 1.4, 0, 2.0, 1.4, 1.2, M['stone'])
        box(x, fy - 1.4, 1.2, 1.4, 1.0, 0.35, M['fire'])
        chimney(x, 1.6 + 1.2, h + 0.5, 3.0 + L)
    box(w / 2 - 0.8, fy - 1.4, 0, 0.8, 0.5, 0.8, M['iron'])

def g_watchtower(L, top=3):
    h = 8 + 4 * L
    s = 3.4 + 0.5 * L
    mat = M['timber'] if L == 1 else M['stone'] if L == 2 else M['stone2']
    if L == 1:
        for x in (-1.6, 1.6):
            for y in (-0.6, 2.6):
                box(x, y, 0, 0.35, 0.35, h, M['timber'])
        box(0, 1.0, h, 4.2, 4.2, 1.2, M['timber'])
        prism(0, 1.0, h + 1.2, 4.2, 4.2, 1.8, M['thatch'])
        box(0, 1.0, h + 1.4, 0.9, 0.9, 0.5, M['fire'])
        return
    box(0, 1.0, 0, s, s, h, mat)
    for k in range(1, int(h / 3.5)):
        tracery(0, 1.0 - s / 2, k * 3.5 - 1.0, 0.45, 1.2)
    carved_door(0, 1.0 - s / 2, 1.3, 2.3)
    crenels(0, 1.0, h, s + 0.6, s + 0.6, M['stone2'], step=0.9)
    box(0, 1.0, h, s + 0.6, s + 0.6, 0.3, M['stone'])
    cyl(0, 1.0, h + 0.3, 0.8, 0.8, M['iron'], n=10)
    box(0, 1.0, h + 1.1, 1.0, 1.0, 0.7, M['fire'])
    if L == top:
        for x in (-s / 2, s / 2):
            for y in (1.0 - s / 2, 1.0 + s / 2):
                box(x, y, h, 0.3, 0.3, 3.0, M['timber'])
        spire(0, 1.0, h + 3.0, s * 0.75, 4.5, gilt=True)
        heraldry(-0.9, 1.0 - s / 2, h - 0.6, h=3.0, w=1.0)
        heraldry(0.9, 1.0 - s / 2, h - 0.6, h=3.0, w=1.0, field=M['blue'])

def g_hall(L, top=4):
    p = tier_of(L, top)
    w, d = 6 + 1.6 * L, 5 + 0.8 * L
    h = 3.4 + 0.6 * L
    cols = 3 + L
    marble = M['marble']
    box(0, 1.6, 0, w + 1, d + 1, 0.6, marble)
    for k in range(3):
        box(0, 1.6 - d / 2 - 0.4 - k * 0.35, 0, w * 0.5, 0.35, 0.45 - k * 0.15, marble, bevel=0)
    box(0, 1.6 + d * 0.15, 0.6, w - 1.0, d * 0.6, h, marble)
    for i in range(cols):
        x = -w / 2 + 0.6 + i * (w - 1.2) / (cols - 1)
        cyl(x, 1.6 - d / 2 + 0.5, 0.6, 0.32, h, marble, n=14)
        box(x, 1.6 - d / 2 + 0.5, 0.6 + h - 0.2, 0.8, 0.8, 0.25, marble, bevel=0)
    box(0, 1.6, 0.6 + h, w + 0.4, d + 0.4, 0.6, marble)
    # (KEEP-MAP 5: a different roof at each level, marble, then slate, then red tile, then green copper, so every level reads apart)
    roof = [marble, M['slate'], M['tile'], M['copper']][min(3, L - 1)]
    rh = 1.4 + 0.3 * L
    prism(0, 1.6, 1.2 + h, w + 0.4, d + 0.4, rh, roof, over=0.1)
    carved_door(0, 1.6 - d * 0.15, 2.0, 3.0, gilt=L >= 3)
    for i in range(L):
        statue(-w / 2 + 1.0 + i * (w - 2.0) / max(1, L - 1), 1.6 - d / 2 - 1.8)
    if L >= 2:
        # (a gilt frieze over the columns, and banners hung between them)
        box(0, 1.6 - d / 2 - 0.22, 0.6 + h + 0.15, w + 0.4, 0.06, 0.3, M['gold'], bevel=0)
        for sx in (-1, 1):
            heraldry(sx * (w / 2 - 1.3), 1.6 - d / 2 + 0.3, 0.6 + h - 0.3, h=min(2.4, h * 0.6), w=0.8,
                     field=M['banner'] if sx < 0 else M['blue'])
    if L >= 3:
        # (two side pavilions, each under its own roof)
        for sx in (-1, 1):
            px = sx * (w / 2 + 1.6)
            box(px, 2.2, 0, 2.8, 3.0, h * 0.75, marble)
            prism(px, 2.2, h * 0.75, 2.8, 3.0, 1.4, roof, rot=math.pi / 2, over=0.2)
            tracery(px, 2.2 - 1.5, h * 0.2, 0.6, h * 0.35)
    if L == top:
        for sx in (-1, 1):
            pinnacle(sx * (w / 2 + 0.2), 1.6 - d / 2, 1.2 + h, 2.4)
            brazier(sx * (w / 2 - 0.4), 1.6 - d / 2 - 2.9, 1.5)
        cyl(0, 1.6, 1.2 + h + rh * 0.5, 1.6, rh * 0.6, marble)
        dome(0, 1.6, 1.2 + h + rh * 1.1, 1.6, M['gold'])
        ball(0, 1.6, 1.2 + h + rh * 1.1 + 1.8, 0.35, M['gold'], sub=1)
        cresting(0, 1.6, 1.2 + h + rh, w * 0.7)

def g_heroes():
    """HERO-FIELD 2: the Hall of Heroes, the one building every castle has standing from the first day (never built, never upgraded), on
    its own ground east of the keep. A gothic hall of pale stone under slate, a marble porch with a gilt door and a rose window under a
    gilt crest, two corner towers (a string course, arrow slits) with spires and pennants, tall tracery between the banners of the roster, braziers either side of the
    door, and four bronze heroes on plinths along a flagged forecourt."""
    w, d, h, y0 = 8.0, 4.2, 4.2, 1.6
    fy = y0 - d / 2
    # (the forecourt: flagstones out to the street, a kerb round it)
    box(0, -1.9, 0, w + 2.6, 3.0, 0.12, M['flag'], bevel=0)
    box(0, -3.45, 0, w + 2.6, 0.22, 0.2, M['stone'], bevel=0)
    # (the hall)
    box(0, y0, 0, w + 0.4, d + 0.4, 0.5, M['stone'], bevel=0.04)
    box(0, y0, 0.5, w, d, h, M['stone2'])
    prism(0, y0, 0.5 + h, w, d, 2.4, M['slate2'], over=0.3)
    for px in (-2.9, -1.6, 1.6, 2.9):
        tracery(px, fy, 1.4, 0.7, 1.9)
    buttresses(0, fy, w, h + 0.5, 4)
    for k, px in enumerate((-2.25, 2.25)):
        heraldry(px, fy - 0.12, h - 0.1, h=2.2, w=0.75, field=M['banner'] if k == 0 else M['blue'])
    # (the porch: marble, a gable with the crest, the rose window, the gilt door)
    box(0, fy - 0.7, 0, 2.8, 1.5, h + 1.2, M['marble'])
    prism(0, fy - 0.7, h + 1.2, 2.8, 1.5, 1.6, M['marble'], rot=math.pi / 2, over=0.15)
    carved_door(0, fy - 1.45, 1.5, 2.5, gilt=True)
    rose(0, fy - 1.45, 3.9, 0.6)
    crest = box(0, fy - 1.5, h + 1.7, 0.7, 0.08, 0.7, M['gold'], bevel=0)
    crest.rotation_euler = (0, math.pi / 4, 0)
    ball(0, fy - 0.7, h + 3.0, 0.28, M['gold'], sub=1)
    for sx in (-1, 1):
        # (the corner towers, a pennant on each)
        tx = sx * (w / 2 + 0.2)
        cyl(tx, fy + 0.5, 0, 1.0, h + 2.2, M['stone2'])
        # (CASTLE-DETAIL's tower detail: a string course and arrow slits)
        cyl(tx, fy + 0.5, 3.0, 1.05, 0.18, M['stone'], n=20)
        for k in range(5):
            a = -math.pi / 2 + (k - 2) * 0.55
            box(tx + math.cos(a) * 1.0, fy + 0.5 + math.sin(a) * 1.0, 1.4 + (k % 2) * 2.6, 0.1, 0.16, 0.8, M['slit'], rot=a, bevel=0)
        ring_crenels(tx, fy + 0.5, h + 2.2, 1.0, M['stone2'])
        spire(tx, fy + 0.5, h + 2.2, 1.15, 2.6, gilt=True)
        pennant(tx, fy + 0.5, h + 5.1)
        # (a brazier either side of the door)
        cyl(sx * 1.9, fy - 1.5, 0, 0.22, 1.0, M['iron'], n=8)
        box(sx * 1.9, fy - 1.5, 1.0, 0.45, 0.45, 0.3, M['fire'])
        # (the bronze heroes on their plinths, a blade raised)
        for hx in (1.5, 3.6):
            x = sx * hx
            box(x, -2.5, 0, 0.9, 0.9, 0.7, M['marble'], bevel=0.03)
            cyl(x, -2.5, 0.7, 0.27, 1.2, M['gold'], n=10)
            ball(x, -2.5, 2.1, 0.22, M['gold'], sub=1)
            box(x + sx * 0.32, -2.55, 1.5, 0.08, 0.08, 1.3, M['gold'], bevel=0)

def raven(x, y, z, rot=0.0, s=1.0, wings=0.0):
    """RAVENS 4: a raven, perched (wings 0) or with its wings half open: a black body, a head, a heavy beak and a wedge of a tail, turned
    to face `rot` (0 is south, towards the camera)."""
    c, sn = math.cos(rot), math.sin(rot)
    def at(dx, dy):
        return x + dx * c - dy * sn, y + dx * sn + dy * c
    bx, by = at(0, 0)
    ball(bx, by, z + 0.32 * s, 0.26 * s, M['raven'], sub=1, sz=1.25)
    hx, hy = at(0, -0.2 * s)
    ball(hx, hy, z + 0.66 * s, 0.15 * s, M['raven'], sub=1)
    bk = cone(*at(0, -0.36 * s), z + 0.62 * s, 0.07 * s, 0.22 * s, M['iron'], n=6)
    bk.rotation_euler = (-math.pi / 2 + 0.3, 0, rot)
    tl = ball(*at(0, 0.34 * s), z + 0.2 * s, 0.12 * s, M['raven'], sub=1)
    tl.scale = (1.0, 2.0, 0.4)
    tl.rotation_euler = (0.5, 0, rot)
    if wings:
        for sx in (-1, 1):
            # (each wing a flattened ball: a thin box's faces rendered pale at this size)
            w = ball(*at(sx * 0.42 * s, 0.05 * s), z + 0.48 * s, 0.16 * s, M['raven'], sub=1)
            w.scale = (2.1, 1.1, 0.35)
            w.rotation_euler = (0, sx * wings, rot)

def g_sanctum():
    """RAVENS 4: the Rookery (the Summoning Sanctum's site, west of the keep, the Hall of Heroes' twin): a tall square rook tower of dark
    stone with buttressed corners, rising in three stages to an open timber loft lit by lanterns under a steep slate cap and a gilt
    weathervane raven; rows of nesting holes and corbelled ledges with nests on its faces, perches jutting out with ravens on them, black
    banners with a gilt raven's lozenge, the keeper's lodge at its foot under slate, a lantern-hung gate, and the ravens circling above
    (the map's life, `ravens`). One level, so one look; square, dark and roosting where the Mage Tower is round, pale and blue."""
    y0 = 2.0
    box(0, -1.6, 0, 9.6, 3.0, 0.12, M['flag'], bevel=0)
    # (the keeper's lodge at the tower's foot, west, under slate)
    box(-3.6, y0 + 0.6, 0, 3.6, 4.2, 3.2, M['stone'])
    prism(-3.6, y0 + 0.6, 3.2, 3.6, 4.2, 1.8, M['slate'], over=0.3)
    windows(-3.6, y0 + 0.6 - 2.1, 1.2, 2.0, 2, h=1.0, ww=0.5)
    chimney(-4.6, y0 + 1.6, 3.6, 2.4)
    # (the tower: three stages, each a little narrower, with a string course between)
    w0, H = 4.6, 15.0
    stages = [(w0, 0.0, 6.0), (w0 - 0.5, 6.0, 5.0), (w0 - 0.9, 11.0, 4.0)]
    for k, (w, z, h) in enumerate(stages):
        box(0, y0, z, w, w, h, M['dark'] if k else M['stone2'])
        box(0, y0, z + h - 0.25, w + 0.3, w + 0.3, 0.3, M['stone2'], bevel=0)
    # (buttresses at the corners, stepped)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (w0 / 2 + 0.1), y0 + sy * (w0 / 2 + 0.1), 0, 0.9, 0.9, 7.5, M['stone'], bevel=0.03)
            pinnacle(sx * (w0 / 2 + 0.1), y0 + sy * (w0 / 2 + 0.1), 7.5, 1.6)
    fy = y0 - w0 / 2
    carved_door(0, fy, 1.4, 2.6)
    for sx in (-1, 1):
        cyl(sx * 1.2, fy - 0.4, 0, 0.07, 2.3, M['iron'], n=6)
        box(sx * 1.2, fy - 0.4, 2.3, 0.32, 0.32, 0.42, M['fire'], bevel=0)
    # (the nesting holes: rows of dark openings with a sill each, on the south and east faces of the middle stage)
    for face, (fx0, fy0, rot) in enumerate([(0, y0 - (w0 - 0.5) / 2 - 0.02, 0.0), ((w0 - 0.5) / 2 + 0.02, y0, math.pi / 2)]):
        for r in range(3):
            for i in range(4):
                off = -1.35 + i * 0.9
                x = fx0 + (off if face == 0 else 0)
                y = fy0 + (0 if face == 0 else off)
                z = 6.6 + r * 1.35
                box(x, y, z, 0.42, 0.42, 0.5, M['slit'], rot=rot, bevel=0)
                box(x, y + (-0.12 if face == 0 else 0), z - 0.08, 0.6, 0.3, 0.08, M['stone2'], rot=rot, bevel=0)
    # (tracery on the lower stage, and the corbelled ledges with their nests, a raven on some)
    tracery(0, fy, 3.4, 0.7, 1.8)
    for k, (lx, ly, lz) in enumerate([(-1.4, fy - 0.35, 5.6), (1.4, fy - 0.35, 5.6), (w0 / 2 + 0.35, y0 - 1.0, 10.6), (-(w0 - 0.5) / 2 - 0.35, y0 + 0.6, 10.6)]):
        box(lx, ly, lz - 0.3, 1.1, 0.8, 0.3, M['stone2'], bevel=0)
        cyl(lx, ly, lz, 0.4, 0.2, M['nest'], n=10)
        if k % 2 == 0:
            raven(lx, ly, lz + 0.15, rot=0.3 * (k - 1), s=1.4)
    # (the perches: timber poles jutting from the top stage, ravens on them)
    for k, (dx, dy, rot) in enumerate([(-1, 0, 0.0), (1, 0, 0.0), (0, -1, math.pi / 2)]):
        L = 1.8
        px = dx * ((w0 - 0.9) / 2 + L / 2)
        py = y0 + dy * ((w0 - 0.9) / 2 + L / 2)
        box(px, py, 13.2, L if dy == 0 else 0.16, 0.16 if dy == 0 else L, 0.16, M['timber'], bevel=0)
        raven(px + dx * 0.6, py + dy * 0.6, 13.36, rot=dx * 0.6, s=1.5, wings=0.5 if k == 1 else 0.0)
    # (the loft: open timber posts on the top, lanterns inside, the steep slate cap and the weathervane)
    lw = w0 - 0.9
    box(0, y0, 15.0, lw + 0.4, lw + 0.4, 0.25, M['timber'], bevel=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * lw / 2, y0 + sy * lw / 2, 15.25, 0.28, 0.28, 2.0, M['timber'], bevel=0)
    box(0, y0, 15.25, lw - 0.6, lw - 0.6, 1.9, M['window'], bevel=0)
    for sx in (-1, 1):
        box(sx * 0.7, y0 - lw / 2 + 0.3, 16.0, 0.3, 0.3, 0.4, M['fire'], bevel=0)
    box(0, y0, 17.25, lw + 0.6, lw + 0.6, 0.25, M['timber'], bevel=0)
    pyramid(0, y0, 17.5, lw + 0.8, lw + 0.8, 5.0, M['slate'])
    cyl(0, y0, 22.5, 0.05, 1.2, M['iron'], n=6)
    raven(0, y0, 23.6, rot=0.6, s=1.8, wings=0.4)
    for k in range(4):
        # (gilt crests on the cap's corners)
        a = math.pi / 4 + k * math.pi / 2
        ball(math.cos(a) * (lw / 2 + 0.3), y0 + math.sin(a) * (lw / 2 + 0.3), 17.6, 0.2, M['gold'], sub=1)
    # (black banners with a gilt lozenge, hung from the top stage's course, and a pennant)
    for sx in (-1, 1):
        heraldry(sx * 1.55, fy - 0.05, 5.6, h=2.4, w=0.8, field=M['raven'])
    pennant(-3.6, y0 + 0.6, 5.0)
    # (where the ravens circle, recorded for the map's life)
    FX.append(('ravens', 0, y0, 25.5))
    # (two ravens on the forecourt, pecking)
    raven(2.6, -2.2, 0.1, rot=-0.8, s=1.4)
    raven(3.6, -1.4, 0.1, rot=2.2, s=1.4)

def g_shrine():
    """KEEP-MAP 5: the Eidolon Shrine, on a plot: an open gothic canopy of dark stone on four clustered piers, its pointed arches under a
    tall crocketed spire with a gilt finial, the War Horn on its altar beneath; round it in a half ring the six Eidolons' obelisks, each
    crowned with its own flame (fire, ice, stone, lightning, light and shadow); a stepped round platform and a flagged way to it."""
    y0 = 1.6
    box(0, -2.6, 0, 2.4, 3.6, 0.1, M['flag'], bevel=0)
    for k in range(3):
        cyl(0, y0, k * 0.3, 5.0 - k * 0.6, 0.3, M['stone2'], n=24)
    # (the canopy: four piers, arches on each face, a cornice, a gable each side, the spire)
    s, h = 3.6, 5.2
    z0 = 0.9
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * s / 2, y0 + sy * s / 2
            box(x, y, z0, 0.8, 0.8, h, M['dark'], bevel=0.04)
            pinnacle(x, y, z0 + h + 0.5, 2.2)
    for face in range(4):
        # (a lintel on each face)
        rot = face * math.pi / 2
        cx, cy = math.sin(rot) * s / 2, y0 - math.cos(rot) * s / 2
        box(cx, cy, z0 + h - 1.0, s + 0.8 if face % 2 == 0 else 0.5, 0.5 if face % 2 == 0 else s + 0.8, 1.0, M['dark'], bevel=0)
    box(0, y0, z0 + h, s + 1.0, s + 1.0, 0.5, M['stone2'])
    for rot in (0.0, math.pi / 2):
        prism(0, y0, z0 + h + 0.5, s + 0.6, s + 0.6, 1.8, M['slate'], rot=rot, over=0.1)
    spire(0, y0, z0 + h + 1.6, 1.5, 7.5, M['slate'], gilt=True)
    heraldry(0, y0 - s / 2 - 0.3, z0 + h - 0.1, h=1.0, w=1.8, field=M['violet'])
    # (the altar and the War Horn on it, gilt, its bell turned up)
    box(0, y0, z0, 1.6, 1.0, 1.1, M['marble'], bevel=0.04)
    horn = cone(0, y0, z0 + 1.1, 0.12, 2.2, M['gold'], n=12, r2=0.55)
    horn.rotation_euler = (0, 0.9, 0)
    horn.location = (-0.3, y0, z0 + 1.6)
    box(0, y0, z0 + 1.1, 0.5, 0.5, 0.2, M['oak'], bevel=0)
    # (the six Eidolons' obelisks in a half ring behind and beside, each with its flame)
    flames = [M['fire'], M['ice'], M['earth'], M['storm'], M['holy'], M['violet']]
    for k, fl in enumerate(flames):
        a = math.radians(200 - k * 44)
        x, y = math.cos(a) * 4.4, y0 + math.sin(a) * 3.8 + 0.4
        box(x, y, 0.9, 1.3, 1.3, 0.5, M['stone2'], bevel=0.03)
        o = cone(x, y, 1.4, 0.65, 4.2, M['dark'], n=4, r2=0.35)
        o.rotation_euler = (0, 0, math.pi / 4)
        cone(x, y, 5.6, 0.5, 0.3, M['iron'], n=10, r2=0.75)
        ball(x, y, 6.3, 0.6, fl, sub=1, sz=1.3)
        if fl is M['fire']:
            FX.append(('fire', x, y, 6.3))
        if DUSK:
            light(x, y, 7.2, 40)
    for sx in (-1, 1):
        brazier(sx * 1.6, -2.2, 1.2)

GOTHIC = {'treasury': (g_treasury, 5), 'barracks': (g_barracks, 7), 'armoury': (g_armoury, 7), 'stable': (g_stable, 5),
          'library': (g_library, 5), 'mageTower': (g_mage, 7), 'chapel': (g_chapel, 3), 'smithy': (g_smithy, 3),
          'watchtower': (g_watchtower, 3), 'hall': (g_hall, 4)}

def keep_stage(s):
    """The keep in six stages, by the castle's rank: a tower-house; a tower with turrets and a hall; a donjon with four towers; with a
    gothic chapel wing and buttresses; with spires and heraldry; and the great citadel, its central spire crocketed and gilt."""
    w = [7.0, 8.0, 8.5, 9.0, 9.5, 10.0][s]
    h = [9.0, 11.0, 13.0, 14.5, 16.0, 18.0][s]
    y0 = 1.5
    fy = y0 - w / 2
    mat = M['stone'] if s < 2 else M['stone2']
    box(0, y0, 0, w, w, h, mat)
    box(0, y0, 0, w + 0.4, w + 0.4, 0.8, M['stone'], bevel=0.04)
    crenels(0, y0, h, w + 0.4, w + 0.4, mat, step=1.0)
    box(0, y0, h, w + 0.4, w + 0.4, 0.3, M['stone'])
    carved_door(0, fy, 2.0, 3.0, gilt=s >= 4)
    rows = 2 + s // 2
    for r in range(rows):
        for k in (-1, 0, 1):
            tracery(k * w * 0.28, fy, 3.8 + r * (h - 5) / rows, 0.6, 1.3)
    heraldry(0, fy - 0.1, h - 0.8, h=3.4 + 0.3 * s, w=1.8)
    if s == 0:
        jettied(-6.0, -0.6, 4.4, 3.6, 2.4, 2.0, M['thatch'], 1.8)
        box(0, y0, h + 0.3, 3.0, 3.0, 1.0, M['timber'])
        prism(0, y0, h + 1.3, 3.0, 3.0, 1.4, M['thatch'])
        return
    # (the great hall beside it)
    hall_w = 5.0 + 0.4 * s
    box(-w / 2 - hall_w / 2, y0 - 1.0, 0, hall_w, 5.0, 4.4 + 0.3 * s, M['stone2'] if s >= 2 else M['stone'])
    prism(-w / 2 - hall_w / 2, y0 - 1.0, 4.4 + 0.3 * s, hall_w, 5.0, 2.6, M['tile'] if s < 3 else M['slate'], over=0.35)
    for k in range(2):
        tracery(-w / 2 - hall_w / 2 - 1.0 + k * 2.0, y0 - 3.5, 1.4, 0.6, 1.8)
    chimney(-w / 2 - hall_w * 0.8, y0, 4.4 + 0.3 * s + 1.0, 3.0)
    corners = [(-w / 2, fy), (w / 2, fy)] + ([(-w / 2, y0 + w / 2), (w / 2, y0 + w / 2)] if s >= 2 else [])
    for x, y in corners:
        th = h + 2.0 + 0.6 * s
        cyl(x, y, 0, 1.6 + 0.1 * s, th, mat)
        ring_crenels(x, y, th, 1.6 + 0.1 * s, mat)
        if s >= 4:
            spire(x, y, th, 1.9 + 0.1 * s, 4.5 + s, gilt=s == 5)
        else:
            cone(x, y, th, 1.9 + 0.1 * s, 3.4 + 0.5 * s, M['slate'])
        pennant(x, y, th + (4.5 + s if s >= 4 else 3.4 + 0.5 * s))
    if s >= 3:
        # (a gothic chapel wing with flying buttresses on the east)
        box(w / 2 + 3.0, y0 + 0.4, 0, 4.0, 6.0, 6.0, M['stone2'])
        prism(w / 2 + 3.0, y0 + 0.4, 6.0, 4.0, 6.0, 3.0, M['slate'], rot=math.pi / 2)
        rose(w / 2 + 3.0, y0 - 2.6, 4.2, 1.0)
        for k in range(3):
            box(w / 2 + 5.4, y0 - 1.6 + k * 2.0, 0, 0.8, 0.8, 4.6, M['stone'], bevel=0.04)
            pinnacle(w / 2 + 5.4, y0 - 1.6 + k * 2.0, 4.6, 1.6)
        buttresses(0, fy, w, h * 0.55, 3)
    if s >= 4:
        for k in range(4):
            pinnacle(-w / 2 + 0.6 + k * (w - 1.2) / 3, fy + 0.3, h, 1.8)
    if s == 5:
        # (the great central spire, crocketed, gilt at its point)
        box(0, y0, h + 0.3, w * 0.5, w * 0.5, 3.0, M['stone2'])
        for k in (-1, 1):
            tracery(k * w * 0.12, y0 - w * 0.25, h + 0.6, 0.5, 1.6)
        spire(0, y0, h + 3.3, w * 0.36, 11.0, gilt=True)
        heraldry(-w * 0.32, fy - 0.12, h - 0.8, h=3.0, w=1.2, field=M['blue'])
        heraldry(w * 0.32, fy - 0.12, h - 0.8, h=3.0, w=1.2, field=M['blue'])

KEEP_STAGES = 6

def outskirt(k):
    """A cottage of the outskirts, one of twelve: the town spilling past its wall."""
    r = random.Random(100 + k)
    if k % 4 == 3:
        # (a croft: a little field in strips with a shed)
        box(0, 0, 0, 7, 4.6, 0.12, M['crop'] if k % 8 == 3 else M['grass2'], bevel=0)
        for i in range(5):
            box(0, -2.0 + i * 0.9, 0.12, 7, 0.16, 0.1, M['dirt'], bevel=0)
        box(4.4, 1.2, 0, 2.2, 2.0, 2.0, M['timber'])
        prism(4.4, 1.2, 2.0, 2.2, 2.0, 1.2, M['thatch'], over=0.2)
        return
    cottage(0, 0, r.uniform(-0.25, 0.25), r)
    if r.random() < 0.6:
        fence([(-3.2, -2.6), (-3.2, -4.2), (3.2, -4.2), (3.2, -2.6)])
    if r.random() < 0.5:
        hay(3.6, 0.8)
    if r.random() < 0.5:
        tree(-3.8, 1.4, r.choice(['oak', 'birch']), 0.6)

OUTSKIRT_KINDS = 12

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
        # (CASTLE-DETAIL: arrow slits along the outer face, and timber hoardings jutting over it from the wall-walk, roofed)
        for i in range(int(L / 3.2)):
            t = (i + 0.5) / int(L / 3.2) - 0.5
            box(mx + math.cos(rot) * t * L + nx * (WALL_T / 2 + 0.02), my + math.sin(rot) * t * L + ny * (WALL_T / 2 + 0.02), WALL_H * 0.45, 0.14, 0.1, 1.0, M['slit'], rot=rot, bevel=0)
            # (CASTLE-DETAIL 2: a weathering streak run down from each slit)
            box(mx + math.cos(rot) * t * L + nx * (WALL_T / 2 + 0.01), my + math.sin(rot) * t * L + ny * (WALL_T / 2 + 0.01), 0.4, 0.34, 0.05, WALL_H * 0.45 - 0.4, M['streak'], rot=rot, bevel=0)
        # (CASTLE-DETAIL 2: grass at the wall's foot on both sides, ivy climbing some stretches, and the castle's banners on the inner face)
        wr = random.Random(int(abs(mx) * 13 + abs(my) * 7))
        for side, wid in ((1, 1.6), (-1, 1.3)):
            ox_, oy_ = nx * side * (WALL_T / 2 + wid / 2), ny * side * (WALL_T / 2 + wid / 2)
            band((x1 + ox_, y1 + oy_), (x2 + ox_, y2 + oy_), wid, 0.04 + (side > 0) * 0.005, M['grass'])
            for k in range(int(L / 1.4)):
                t = wr.uniform(-0.5, 0.5)
                d_ = wr.uniform(0.2, wid)
                lumpy(ball(mx + math.cos(rot) * t * L + nx * side * (WALL_T / 2 + d_), my + math.sin(rot) * t * L + ny * side * (WALL_T / 2 + d_), 0.1,
                           wr.uniform(0.2, 0.42), wr.choice([M['hedge'], M['leaf3'], M['grass2']]), sub=1, sz=0.55), 0.3)
        for k in range(wr.randint(0, 2)):
            t = wr.uniform(-0.4, 0.4)
            side = wr.choice((1, -1))
            for j in range(wr.randint(10, 18)):
                u = t + wr.uniform(-0.06, 0.06) * (1 + j / 6)
                z = wr.uniform(0, 1) ** 1.6 * WALL_H * 0.95
                o = ball(mx + math.cos(rot) * u * L + nx * side * (WALL_T / 2 + 0.05), my + math.sin(rot) * u * L + ny * side * (WALL_T / 2 + 0.05), z,
                         wr.uniform(0.35, 0.6) * (1.2 - z / WALL_H * 0.5), M['ivy'], sub=1)
                o.scale = (1, 1, 1)
                lumpy(o, 0.4)
        for i in range(max(1, int(L / 18))):
            t = (i + 0.5) / max(1, int(L / 18)) - 0.5
            bx_, by_ = mx + math.cos(rot) * t * L - nx * (WALL_T / 2 + 0.06), my + math.sin(rot) * t * L - ny * (WALL_T / 2 + 0.06)
            box(bx_, by_, WALL_H - 3.2, 1.2, 0.08, 2.8, M['banner'], rot=rot, bevel=0)
            box(bx_, by_, WALL_H - 0.5, 1.5, 0.12, 0.14, M['gold'], rot=rot, bevel=0)
        for i in range(max(1, int(L / 14))):
            t = (i + 0.5) / max(1, int(L / 14)) - 0.5
            hx, hy = mx + math.cos(rot) * t * L + nx * (WALL_T / 2 + 0.55), my + math.sin(rot) * t * L + ny * (WALL_T / 2 + 0.55)
            box(hx, hy, WALL_H - 1.4, 3.4, 1.2, 1.4, M['timber'], rot=rot, bevel=0)
            for k in (-1, 1):
                box(hx + math.cos(rot) * k * 1.4, hy + math.sin(rot) * k * 1.4, WALL_H - 2.2, 0.18, 1.1, 0.8, M['timber'], rot=rot, bevel=0)
            prism(hx, hy, WALL_H, 3.4, 1.2, 0.9, M['tile2'], rot=rot, over=0.25)

def tower():
    cyl(0, 0, 0, 2.9, 1.0, M['stone'], n=28)
    cyl(0, 0, 0, 2.6, 8.8, M['stone2'], n=28)
    # (CASTLE-DETAIL: a string course, arrow slits round it, corbels under the parapet, a conical roof and its flag)
    cyl(0, 0, 4.2, 2.66, 0.22, M['stone'], n=28)
    for k in range(6):
        a = k / 6 * math.pi * 2 + 0.26
        for z in (2.0, 5.4):
            box(math.cos(a) * 2.62, math.sin(a) * 2.62, z + (k % 2) * 0.5, 0.12, 0.2, 1.1, M['slit'], rot=a, bevel=0)
    for k in range(18):
        a = k / 18 * math.pi * 2
        box(math.cos(a) * 2.72, math.sin(a) * 2.72, 8.35, 0.3, 0.3, 0.45, M['stone'], rot=a, bevel=0)
    cyl(0, 0, 8.8, 2.9, 0.5, M['stone'], n=28)
    cone(0, 0, 9.3, 3.2, 5.0, M['slate'], n=28)
    box(0, -2.62, 4.5, 0.25, 0.12, 1.0, M['window'])
    pennant(0, 0, 14.0)

def gatehouse():
    box(0, 0, 0, 9.5, 4.6, 7.0, M['stone2'])
    crenels(0, 0, 7.0, 9.5, 4.6, M['stone2'])
    box(0, -2.32, 0, 3.4, 0.2, 4.4, M['window'])
    cyl(0, -2.32, 4.4, 1.7, 0.2, M['window'], n=20).rotation_euler = (math.pi / 2, 0, 0)
    for i in range(6):
        box(-1.4 + i * 0.56, -2.45, 0.6, 0.1, 0.1, 4.0, M['iron'])
    # (CASTLE-DETAIL: the portcullis's cross bars, and machicolations under the parapet)
    for z in (1.4, 2.5, 3.6):
        box(0, -2.47, z, 3.2, 0.1, 0.1, M['iron'], bevel=0)
    for i in range(9):
        box(-4.2 + i * 1.05, -2.45, 6.2, 0.5, 0.5, 0.6, M['stone'], bevel=0)
    for x in [-5.0, 5.0]:
        cyl(x, -0.4, 0, 2.5, 9.5, M['stone'])
        cone(x, -0.4, 9.5, 2.8, 4.4, M['slate'])
        pennant(x, -0.4, 13.9)
    for x in [-2.3, 2.3]:
        box(x, -2.5, 3.2, 0.25, 0.25, 0.5, M['fire'])
    banner(0, -2.35, 6.8, h=1.6, w=2.4)

# ---------------------------------------------------------------- the ground
def seg_dist(p, a, b):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)

def inside(p, poly):
    x, y = p
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c

def edge_dist(p, poly):
    return min(seg_dist(p, poly[i], poly[i - 1]) for i in range(len(poly)))

def at(x, y, rot, lx, ly):
    c, s_ = math.cos(rot), math.sin(rot)
    return x + c * lx - s_ * ly, y + s_ * lx + c * ly

def cottage(x, y, rot, r):
    """A small house of the town: walls and roof of its own, a door, a window or two, a chimney, sometimes a second storey."""
    w, d = r.uniform(3.4, 5.8), r.uniform(3.0, 4.4)
    h = r.choice([2.8, 3.2, 3.6, 4.4, 5.2])
    wall = r.choice([M['plaster'], M['plaster'], M['plaster'], M['stone'], M['stone2'], M['timber']])
    roof = r.choice([M['tile'], M['tile'], M['tile2'], M['slate'], M['slate2'], M['thatch']])
    box(x, y, 0, w, d, h, wall, rot=rot)
    if h > 4 and r.random() < 0.6:
        # (a jettied upper floor)
        box(x, y, h * 0.55, w + 0.5, d + 0.5, h * 0.45, M['plaster'], rot=rot)
    if r.random() < 0.22:
        hip(x, y, h, w, d, r.uniform(1.4, 2.6), roof, over=0.3)
    else:
        prism(x, y, h, w, d, r.uniform(1.0, 3.8), roof, rot=rot, over=0.35)
    fx, fy = at(x, y, rot, r.uniform(-w / 4, w / 4), -d / 2 - 0.05)
    box(fx, fy, 0, 0.9, 0.12, 1.9, M['timber'], rot=rot, bevel=0)
    for lx in ([-w / 3, w / 3] if w > 4.2 else [w / 4]):
        wx, wy = at(x, y, rot, lx, -d / 2 - 0.06)
        box(wx, wy, h * 0.45, 0.6, 0.12, 0.8, M['window'], rot=rot, bevel=0)
    if wall is M['plaster']:
        for lx in (-w / 2, 0, w / 2):
            px, py = at(x, y, rot, lx, -d / 2 - 0.07)
            box(px, py, 0, 0.18, 0.1, h, M['timber'], rot=rot, bevel=0)
    if r.random() < 0.8:
        cx, cy = at(x, y, rot, w * r.uniform(-0.35, 0.35), d * 0.2)
        box(cx, cy, h + 0.4, 0.7, 0.7, 2.2, M['stone'], rot=rot)

def clutter(x, y, r):
    """A corner of the town's life: barrels, crates, hay, a wood pile, a cart, a little tree; (CASTLE-DETAIL 2) a stall under its awning,
    washing on a line, a trough, a stack of sacks."""
    k = r.random()
    if k < 0.36:
        kk = r.random()
        rot = r.uniform(0, 3.1)
        if kk < 0.3:
            # (a stall under a striped awning, its goods on the counter)
            for lx in (-1.1, 1.1):
                for ly in (-0.7, 0.7):
                    px, py = at(x, y, rot, lx, ly)
                    box(px, py, 0, 0.12, 0.12, 2.1, M['timber'], bevel=0)
            # (CASTLE-DETAIL 3: the awning a sloped, striped canvas roof, so the light falls across it)
            prism(x, y, 2.05, 2.5, 1.7, 0.55, r.choice([M['awn_red'], M['awn_green'], M['awn_blue'], M['stripe']]), rot=rot, over=0.1)
            box(x, y, 0, 2.3, 0.8, 0.9, M['timber'], rot=rot)
            for q in (-0.7, 0, 0.7):
                px, py = at(x, y, rot, q, 0)
                ball(px, py, 0.95, 0.2, r.choice([M['hay'], M['leaf'], M['banner']]), sub=1)
        elif kk < 0.55:
            # (washing hung out between two posts)
            ax, ay = at(x, y, rot, -1.6, 0)
            bx, by = at(x, y, rot, 1.6, 0)
            for px, py in ((ax, ay), (bx, by)):
                box(px, py, 0, 0.1, 0.1, 2.0, M['timber'], bevel=0)
            box(x, y, 1.95, 3.2, 0.03, 0.03, M['timber'], rot=rot, bevel=0)
            for q in (-1.0, -0.3, 0.4, 1.1):
                px, py = at(x, y, rot, q, 0)
                box(px, py, 1.25, r.uniform(0.4, 0.6), 0.04, r.uniform(0.5, 0.7), r.choice([M['linen'], M['linen2'], M['banner']]), rot=rot, bevel=0)
        elif kk < 0.75:
            # (a trough of water and a bucket)
            box(x, y, 0, 2.2, 0.8, 0.6, M['timber'], rot=rot)
            box(x, y, 0.56, 2.0, 0.6, 0.02, M['water'], rot=rot, bevel=0)
            px, py = at(x, y, rot, 1.5, 0.5)
            cyl(px, py, 0, 0.22, 0.35, M['timber'], n=8)
        else:
            # (sacks heaped by a door)
            for i in range(r.randint(3, 5)):
                ball(x + r.uniform(-0.7, 0.7), y + r.uniform(-0.5, 0.5), 0.3, 0.38, M['canvas'], sub=1, sz=0.75)
            crate(x + 1.1, y + 0.3, 0.7)
    elif k < 0.55:
        for i in range(r.randint(2, 4)):
            barrel(x + r.uniform(-1.2, 1.2), y + r.uniform(-1.0, 1.0))
        crate(x + 1.4, y - 0.6, 0.8)
    elif k < 0.67:
        hay(x, y)
        hay(x + 1.3, y + 0.4)
    elif k < 0.8:
        for i in range(4):
            box(x, y + i * 0.01, i * 0.35, 2.4, 0.9 - i * 0.1, 0.35, M['timber'], bevel=0)
    elif k < 0.92:
        rot = r.uniform(0, 3.1)
        box(x, y, 0.6, 2.4, 1.3, 0.5, M['timber'], rot=rot)
        for lx in (-0.8, 0.8):
            for ly in (-0.75, 0.75):
                wx, wy = at(x, y, rot, lx, ly)
                cyl(wx, wy, 0.0, 0.45, 0.12, M['timber'], n=10).rotation_euler = (math.pi / 2, 0, rot)
    else:
        tree(x, y, r.choice(['oak', 'birch']), r.uniform(0.5, 0.75))

def garden(x, y, kind, r):
    if kind == 'cemetery':
        box(x, y - 0.5, 0.03, 7.0, 4.4, 0.1, M['grass2'], bevel=0)
        for i in range(10):
            gx, gy = x - 2.8 + (i % 5) * 1.4, y - 1.6 + (i // 5) * 1.8
            box(gx, gy, 0, 0.7, 0.22, r.uniform(0.7, 1.1), M['grave'], bevel=0.04)
        tree(x + 3.0, y + 1.2, 'pine', 0.6)
        fence([(x - 3.6, y - 2.8), (x + 3.6, y - 2.8)])
    elif kind == 'yard':
        box(x, y - 0.5, 0.03, 7.0, 4.4, 0.08, M['dirt'], bevel=0)
        fence([(x - 3.5, y + 1.6), (x - 3.5, y - 2.6), (x + 3.5, y - 2.6), (x + 3.5, y + 1.6)])
        for dx in (-2, 0, 2):
            dummy(x + dx, y - 0.6)
    elif kind == 'orchard':
        box(x, y - 0.5, 0.03, 7.0, 4.4, 0.1, M['grass2'], bevel=0)
        for i in range(6):
            tree(x - 2.4 + (i % 3) * 2.4, y - 1.6 + (i // 3) * 2.2, 'oak', 0.5)
    else:
        box(x, y - 0.5, 0.03, 7.0, 4.4, 0.12, M['grass2'], bevel=0)
        for k in range(8):
            t = k / 8
            box(x - 3.5 + 7 * t + 0.45, y - 2.7, 0, 0.9, 0.6, 0.8, M['hedge'], bevel=0.1)
        tree(x - 1.8, y + 0.4, 'oak', 0.7)
        bush(x + 1.8, y + 0.2, 0.8, M['leaf3'])
        flowers(x + 0.6, y - 1.8, 3.4, 0.9)
        box(x + 2.2, y - 1.0, 0, 1.6, 0.5, 0.45, M['timber'])

def town(ring=2):
    """The town inside ring `ring`: cobbles under all, the streets of the full castle as worn dirt and stones with puddles, yards under the
    plots, gardens of four kinds, the market, the well, and the town itself packed between: small houses of every height and colour, and
    the clutter of the streets. Nothing is put where a lower ring's wall would stand, so the town reads whole at every ring."""
    r = random.Random(5 + ring)
    hexa = [ground(*p) for p in GEO['ringCorners'][ring]]
    plane(hexa, 0.02, M['yard'])
    pts = [ground(*p) for p in GEO['paths']['pts']]
    names = GEO['paths']['names']
    segs = [(pts[a], pts[b]) for a, b in GEO['paths']['edges'] if inside(pts[a], hexa) and inside(pts[b], hexa)]
    for a, b in segs:
        strip(a, b, 3.4, 0.05, M['street'])
        # (CASTLE-DETAIL 3: its two cart ruts, its worn edges and the cobbles showing through are in the street's own material, read across
        # the band: bands of their own crossed others in one plane and rendered black)
        for _ in range(int(math.hypot(b[0] - a[0], b[1] - a[1]) / 22)):
            t = r.random()
            px, py = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            ox_, oy_ = px + r.uniform(-0.8, 0.8), py + r.uniform(-0.6, 0.6)
            sx_, sy_ = r.uniform(0.35, 0.7), r.uniform(0.25, 0.45)
            # (CASTLE-DETAIL 3: dark water in a rim of wet mud)
            o = cyl(ox_, oy_, 0.199, 1.25, 0.02, M['mud'], n=16)
            o.scale = (sx_, sy_, 1)
            o = cyl(ox_, oy_, 0.2, 1.0, 0.025, M['puddle'], n=16)
            o.scale = (sx_, sy_, 1)
    boxes = []
    for name, b in GEO['plots'].items():
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        w, d = b['w'] / PX_M, b['h'] / (PX_M * S55)
        boxes.append((cx, cy, w / 2 + 1.6, d / 2 + 1.6))
        if inside((cx, cy), hexa):
            box(cx, cy, 0.03, w + 0.4, d + 0.4, 0.05, M['dirt'], bevel=0)
    kb = GEO['keep']
    kx, ky = ground(kb['x'] + kb['w'] / 2, kb['y'] + kb['h'] / 2)
    boxes.append((kx, ky, kb['w'] / PX_M / 2 + 1.0, kb['h'] / (PX_M * S55) / 2 + 1.0))
    spots = []
    kinds = ['cemetery', 'garden', 'yard', 'orchard', 'garden']
    for i, n in enumerate(names):
        x, y = pts[i]
        if not inside((x, y), hexa):
            continue
        if n.startswith('garden'):
            garden(x, y, kinds[len([s_ for s_ in spots if s_[2] == 'garden']) % len(kinds)], r)
            spots.append((x, y, 'garden'))
        elif n == 'well':
            cyl(x + 2.2, y + 0.6, 0, 0.9, 1.0, M['stone'])
            cyl(x + 2.2, y + 0.6, 0.9, 0.7, 0.12, M['water'])
            for dx in (-0.7, 0.7):
                box(x + 2.2 + dx, y + 0.6, 1.0, 0.15, 0.15, 1.4, M['timber'], bevel=0)
            prism(x + 2.2, y + 0.6, 2.4, 1.8, 1.4, 0.7, M['tile'], over=0.1)
            spots.append((x, y, 'well'))
        elif n == 'bench':
            box(x - 2.0, y + 0.8, 0, 2.0, 0.6, 0.5, M['timber'])
            spots.append((x, y, 'bench'))
        elif n == 'market':
            for k, (dx, dy) in enumerate([(-6.5, 0), (6.5, 0), (-6.5, -4.5), (6.5, -4.5)]):
                for q in [-0.7, 0.7]:
                    box(x + dx + q * 1.6, y + dy, 0, 0.15, 0.15, 2.2, M['timber'], bevel=0)
                box(x + dx, y + dy, 2.2, 3.8, 2.6, 0.12, M['stripe'] if k % 2 == 0 else M['canvas'], bevel=0)
                box(x + dx, y + dy - 0.9, 0, 3.0, 0.8, 0.9, M['timber'])
                crate(x + dx - 1.2, y + dy - 1.8, 0.6)
                barrel(x + dx + 1.4, y + dy - 1.8)
            spots.append((x, y, 'market'))
    lines = []
    for lo in range(ring):
        cs = [ground(*p) for p in GEO['ringCorners'][lo]]
        lines += [(cs[i], cs[i - 1]) for i in range(6)]
    def free(x, y, rad):
        if not inside((x, y), hexa) or edge_dist((x, y), hexa) < 1.6 + rad:
            return False
        if any(seg_dist((x, y), a, b) < 1.8 + rad for a, b in segs):
            return False
        if any(seg_dist((x, y), a, b) < 0.6 + rad for a, b in lines):
            return False
        if any(abs(x - bx) < bw + rad and abs(y - by) < bd + rad for bx, by, bw, bd in boxes):
            return False
        return not any(math.hypot(x - sx, y - sy) < (4.3 if k in ('garden', 'market') else 2.6) + rad for sx, sy, k in spots)
    # (round the keep: a courtyard garden, stalls, a training corner and the clutter of a busy yard, where the streets leave room)
    feats = 0
    for k in range(24):
        if feats >= 6:
            break
        ang = k * math.pi / 12 + 0.13
        x, y = kx + math.cos(ang) * 15.5, ky + math.sin(ang) * 14.5
        if not free(x, y, 2.0):
            continue
        kind = feats % 4
        if kind == 0:
            garden(x, y + 0.6, 'garden', r)
        elif kind == 1:
            for dx in (-1.6, 1.6):
                for q in (-0.7, 0.7):
                    box(x + dx + q * 1.1, y, 0, 0.14, 0.14, 2.0, M['timber'], bevel=0)
                box(x + dx, y, 2.0, 2.6, 2.0, 0.1, M['stripe'], bevel=0)
                crate(x + dx, y - 1.3, 0.6)
        elif kind == 2:
            dummy(x - 1.2, y)
            dummy(x + 1.2, y + 0.3)
            box(x, y + 1.6, 0, 2.0, 0.3, 1.4, M['timber'])
        else:
            clutter(x, y, r)
            clutter(x + 2.0, y + 0.8, r)
        spots.append((x, y, 'court'))
        feats += 1
    placed = []
    xs = [p[0] for p in hexa]
    ys = [p[1] for p in hexa]
    gy = min(ys)
    while gy < max(ys):
        gx = min(xs)
        while gx < max(xs):
            x, y = gx + r.uniform(-1.2, 1.2), gy + r.uniform(-1.0, 1.0)
            house = r.random() < 0.72
            rad = 2.2 if house else 1.3
            if free(x, y, rad) and all(math.hypot(x - px, y - py) > pr + rad + 0.6 for px, py, pr in placed):
                near = min(segs, key=lambda s_: seg_dist((x, y), *s_)) if segs else None
                rot = math.atan2(near[1][1] - near[0][1], near[1][0] - near[0][0]) if near else 0.0
                if house:
                    cottage(x, y, rot + r.choice([0, math.pi / 2]) * (r.random() < 0.2), r)
                else:
                    clutter(x, y, r)
                placed.append((x, y, rad))
            gx += 3.6
        gy += 3.4
    # (a second, finer pass: lean-tos, sheds and the clutter of the streets in what is left)
    gy = min(ys)
    while gy < max(ys):
        gx = min(xs) + 1.3
        while gx < max(xs):
            x, y = gx + r.uniform(-0.8, 0.8), gy + r.uniform(-0.7, 0.7)
            rad = 1.25
            if free(x, y, rad) and all(math.hypot(x - px, y - py) > pr + rad + 0.3 for px, py, pr in placed):
                if r.random() < 0.55:
                    near = min(segs, key=lambda s_: seg_dist((x, y), *s_)) if segs else None
                    rot = math.atan2(near[1][1] - near[0][1], near[1][0] - near[0][0]) if near else 0.0
                    w, d, h = r.uniform(2.2, 3.0), r.uniform(2.0, 2.6), r.uniform(2.0, 2.8)
                    box(x, y, 0, w, d, h, r.choice([M['plaster'], M['timber'], M['stone']]), rot=rot)
                    prism(x, y, h, w, d, r.uniform(1.0, 1.6), r.choice([M['tile'], M['tile2'], M['thatch'], M['slate2']]), rot=rot, over=0.25)
                    fx, fy = at(x, y, rot, 0, -d / 2 - 0.05)
                    box(fx, fy, 0, 0.7, 0.1, 1.6, M['timber'], rot=rot, bevel=0)
                else:
                    clutter(x, y, r)
                placed.append((x, y, rad))
            gx += 2.8
        gy += 2.6
    print(f'town ring {ring}: {len(placed)} houses and corners', flush=True)

def countryside(frame=None, ring=2):
    """The land round the castle: the meadow; the river across the north with a stone bridge and a mill; the road to the gate; fields in
    strips with hedgerows; an orchard; a camp of tents by the road; a windmill and a farm; woods and lone trees of every size; rocks. The
    land inside ring `ring` is left open for the town. `frame` (world px: u0, v0, u1, v1) limits it, for the look rounds."""
    r = random.Random(11)
    u0, v0, u1, v1 = frame or (0, 0, WW, WH)
    a0, b0 = ground(u0 - 40, v1 + 60)
    a1, b1 = ground(u1 + 40, v0 - 60)
    plane([(a0, b0), (a1, b0), (a1, b1), (a0, b1)], 0.0, M['grass'])
    outer = [ground(*p) for p in GEO['ringCorners'][ring]]
    def ok(u, v, m):
        if not (u0 <= u <= u1 and v0 <= v <= v1):
            return False
        return not any(inside(ground(u + du, v + dv), outer) for du, dv in [(0, 0), (m, 0), (-m, 0), (0, -m), (0, m * 1.6)])
    river_v = lambda u: 150 + 34 * math.sin(u / 150) + 10 * math.sin(u / 47)
    rp = [ground(u, river_v(u)) for u in range(int(u0) - 40, int(u1) + 41, 16)]
    for a, b in zip(rp, rp[1:]):
        strip(a, b, 7.0, 0.0, M['dirt'])
        strip(a, b, 5.6, 0.02, M['water'])
    # (CASTLE-DETAIL: rocks and reeds along the banks)
    for i, (x_, y_) in enumerate(rp):
        for side in (-1, 1):
            if r.random() < 0.5:
                box(x_ + r.uniform(-1, 1), y_ + side * r.uniform(2.6, 3.4), 0, r.uniform(0.4, 0.9), r.uniform(0.3, 0.6), r.uniform(0.2, 0.45), M['stone'], rot=r.uniform(0, 3), bevel=0.12)
            if r.random() < 0.6:
                for k in range(4):
                    cone(x_ + r.uniform(-1.4, 1.4), y_ + side * r.uniform(3.0, 3.8), 0, 0.14, r.uniform(0.8, 1.4), M['leaf3'], n=4)
    # (a stone bridge and a track over it, a mill with its wheel on the bank)
    bu = 690
    bx, by = ground(bu, river_v(bu))
    box(bx, by, 0.3, 3.4, 9.0, 0.5, M['stone2'])
    for sx in (-1.6, 1.6):
        box(bx + sx, by, 0.8, 0.3, 9.0, 0.6, M['stone'], bevel=0)
    strip(ground(bu, river_v(bu) + 26), ground(bu - 30, 330), 2.6, 0.01, M['dirt'])
    strip(ground(bu, river_v(bu) - 26), ground(bu + 20, -20), 2.6, 0.01, M['dirt'])
    mu = 330
    mx, my = ground(mu, river_v(mu) + 34)
    house(mx, my, 6, 5, 4.0, M['stone'], M['tile2'], rh=2.6, n_win=2, door_x=1.4)
    wheel = cyl(mx - 3.3, my + 3.2, 1.6, 2.0, 0.6, M['timber'], n=16)
    FX.append(('wheel', mx - 3.3, my + 3.2, 1.9))
    wheel.rotation_euler = (0, math.pi / 2, 0)
    gate = GEO['gates'][0]
    road = [ground(gate[0], gate[1])]
    for k in range(1, 13):
        t = k / 12
        road.append(ground(gate[0] - 20 * math.sin(t * 3), gate[1] + (WH + 40 - gate[1]) * t))
    for a, b in zip(road, road[1:]):
        if world((a[0], a[1], 0))[1] <= v1 + 40:
            strip(a, b, 4.6, 0.01, M['street'])
            # (CASTLE-DETAIL: two worn ruts down the road)
            L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            nx_, ny_ = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
            for k in (-0.85, 0.85):
                strip((a[0] + nx_ * k, a[1] + ny_ * k), (b[0] + nx_ * k, b[1] + ny_ * k), 0.4, 0.02, M['dirt'])
    # (fields in strips with hedgerows, an orchard, tents)
    for _ in range(60):
        u, v = r.uniform(30, WW - 30), r.uniform(330, WH - 30)
        if not ok(u, v, 120):
            continue
        x, y = ground(u, v)
        w, d = r.uniform(7, 11), r.uniform(5, 8)
        # (CASTLE-DETAIL 3: each field a hair higher than the last, so where two overlap their tops never share a plane: that rendered black)
        fz = 0.12 + (len(OBJS) % 40) * 0.004
        box(x, y, 0, w, d, fz, r.choice([M['crop'], M['crop'], M['grass2'], M['dirt']]), bevel=0)
        for i in range(int(d / 0.8)):
            box(x, y - d / 2 + 0.4 + i * 0.8, fz, w, 0.16, 0.1, M['dirt'], bevel=0)
        for k in range(int(w / 1.1)):
            box(x - w / 2 + 0.55 + k * 1.1, y - d / 2 - 0.5, 0, 1.0, 0.7, 0.9, M['hedge'], bevel=0.1)
    for i in range(16):
        u, v = 860 + (i % 4) * 30, 1380 + (i // 4) * 30
        if ok(u, v, 20):
            tree(*ground(u, v), 'oak', 0.55)
    for i in range(5):
        u, v = 330 + i * 26, 1420 + (i % 2) * 24
        if ok(u, v, 20):
            x, y = ground(u, v)
            cone(x, y, 0, 1.8, 2.6, M['canvas'], n=8)
            pennant(x, y, 2.6)
    if ok(400, 1460, 10):
        x, y = ground(400, 1460)
        box(x, y, 0, 0.8, 0.8, 0.3, M['fire'])
    wx, wy = ground(120, 1420)
    if ok(120, 1420, 10):
        cyl(wx, wy, 0, 2.0, 7.0, M['plaster'])
        cone(wx, wy, 7.0, 2.3, 2.6, M['thatch'])
        for i in range(4):
            # (CASTLE-DETAIL 3: each sail a little in front of the last: in one plane they rendered black)
            b = box(wx, wy - 2.2 - i * 0.03, 7.0, 0.4, 0.08, 7.0, M['timber'], bevel=0)
            b.rotation_euler = (0, i * math.pi / 2 + 0.3, 0)
    if ok(220, 1470, 10):
        house(*ground(220, 1470), 6, 4, 3.0, M['plaster'], M['thatch'], rh=2.0, n_win=2)
    trees = []
    for _ in range(1600):
        if len(trees) >= 190:
            break
        u, v = r.uniform(10, WW - 10), r.uniform(20, WH)
        if abs(v - river_v(u)) < 46 or (abs(u - gate[0]) < 50 and v > gate[1]) or not ok(u, v, 110):
            continue
        if any(math.hypot(u - a, v - b) < 22 for a, b in trees):
            continue
        trees.append((u, v))
        tree(*ground(u, v), r.choice(['oak', 'pine', 'pine', 'birch', 'oak']), r.uniform(0.6, 1.6))
    for _ in range(60):
        u, v = r.uniform(10, WW - 10), r.uniform(330, WH)
        if ok(u, v, 30):
            box(*ground(u, v), 0, r.uniform(0.6, 1.8), r.uniform(0.5, 1.2), r.uniform(0.3, 0.9), M['stone'], rot=r.uniform(0, 3), bevel=0.15)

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
    FX.clear()

def bounds(objs):
    """The pieces' box on the world frame (world px), their shadows included."""
    # (an object's world matrix is only worked out when the scene is updated: without this every part sits at the origin)
    bpy.context.view_layer.update()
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
    fx = [[k, round(world((x, y, z))[0], 1), round(world((x, y, z))[1], 1)] for k, x, y, z in FX]
    json.dump({'px': box_px, 'res': RES, 'fx': fx}, open(meta, 'w'))
    print(f'{name}: {box_px[2] - box_px[0]}x{box_px[3] - box_px[1]} in {time.time() - t:.1f}s', flush=True)

def wanted(name):
    if name.startswith('look') and name not in ONLY:
        return False
    if ONLY and not any(name == o or (o.endswith('-') and name.startswith(o)) for o in ONLY):
        return False
    return FORCE or not os.path.exists(os.path.join(OUT, f'{name}{SUFFIX}.png'))

def outskirt_spots():
    """Where the outskirts may stand (world px), each with its kind: anywhere outside the keep's courtyard and off the plots, the
    walls' lines, the road and the river, out to a little past the largest wall. The game shows those in a belt just outside the
    wall as it stands, so the town spills past its wall wherever it has grown."""
    r = random.Random(23)
    rings = [GEO['ringCorners'][k] for k in range(3)]
    lines = [(c[i], c[i - 1]) for c in rings for i in range(6)]
    river_v = lambda u: 150 + 34 * math.sin(u / 150) + 10 * math.sin(u / 47)
    gate0 = GEO['gates'][0]
    out = []
    v = 300.0
    while v < WH - 30:
        u = 30.0
        while u < WW - 30:
            x, y = u + r.uniform(-9, 9), v + r.uniform(-7, 7)
            ok = not inside((x, y), rings[0])
            ok = ok and not any(b['x'] - 22 < x < b['x'] + b['w'] + 22 and b['y'] - 30 < y < b['y'] + b['h'] + 18 for b in GEO['plots'].values())
            ok = ok and all(seg_dist((x, y), a, b) > 28 for a, b in lines)
            ok = ok and not (abs(x - gate0[0]) < 40 and y > gate0[1] - 10)
            ok = ok and abs(y - river_v(x)) > 60
            ok = ok and (inside((x, y), rings[2]) or edge_dist((x, y), rings[2]) < 105)
            if ok:
                out.append([round(x, 1), round(y, 1), r.randrange(OUTSKIRT_KINDS)])
            u += 46
        v += 38
    return out

os.makedirs(os.path.join(ROOT, 'out', 'keep-map'), exist_ok=True)
json.dump(outskirt_spots(), open(os.path.join(ROOT, 'out', 'keep-map', 'outskirts.json'), 'w'))

def look3():
    """The look round for KEEP-MAP 3: the town grown to the first ring with its outskirts spilling past the wall, the keep at its
    grandest, and buildings round it at their middle levels."""
    countryside(frame=(150, 400, 874, 1200), ring=2)
    town(ring=1)
    keep_stage(5)
    for plot, bid, L in [('N1', 'chapel', 3), ('NW1', 'library', 3), ('NE1', 'treasury', 5), ('SE1', 'barracks', 4), ('SW1', 'smithy', 2)]:
        b = GEO['plots'][plot]
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        fn, top = GOTHIC[bid]
        before = len(OBJS)
        fn(L, top)
        for o in OBJS[before:]:
            o.location.x += cx
            o.location.y += cy
    ring1 = GEO['ringCorners'][1]
    for i in range(6):
        wall_run(ground(*ring1[i]), ground(*ring1[(i + 1) % 6]), inner=(0.0, 0.0))
        x, y = ground(*ring1[i])
        before = len(OBJS)
        tower()
        for o in OBJS[before:]:
            o.location.x += x
            o.location.y += y
    gx, gy = ground(*GEO['gates'][1])
    before = len(OBJS)
    gatehouse()
    for o in OBJS[before:]:
        o.location.x += gx
        o.location.y += gy
    # (the outskirts in the belt just outside the first ring's wall)
    for u, v, k in outskirt_spots():
        if inside((u, v), ring1) or edge_dist((u, v), ring1) > 95 or edge_dist((u, v), ring1) < 22:
            continue
        if not (150 < u < 874 and 400 < v < 1200):
            continue
        x, y = ground(u, v)
        before = len(OBJS)
        outskirt(k)
        for o in OBJS[before:]:
            o.location.x += x
            o.location.y += y

JOBS = []
def job(name, make, **kw):
    JOBS.append((name, make, kw))

job('ground', countryside, full=True, opaque=True)
job('town', town, full=True)
job('tower', lambda: (catcher(), tower()))
job('gate', lambda: (catcher(), gatehouse()))
for k in range(KEEP_STAGES):
    job(f'keep-{k}', lambda k=k: (catcher(), keep_stage(k)))
for bid, (fn, top) in GOTHIC.items():
    for L in range(1, top + 1):
        job(f'b-{bid}-{L - 1}', lambda fn=fn, L=L, top=top: (catcher(), fn(L, top)))
for k in range(OUTSKIRT_KINDS):
    job(f'out-{k}', lambda k=k: (catcher(), outskirt(k)))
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
    """The look round: the keep at its grandest inside the first ring, the Chapel, the Library and the Treasury beside it, the town packed
    round them, the north runs of the wall with their towers, and the land outside."""
    countryside(frame=(150, 420, 874, 1180), ring=1)
    town(ring=1)
    keep_look(2)
    for plot, fn, k in [('N1', chapel, 2), ('NW1', library, 1), ('NE1', treasury, 2), ('SE1', barracks, 1), ('SW1', smithy, 2)]:
        b = GEO['plots'][plot]
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        before = len(OBJS)
        fn(k)
        for o in OBJS[before:]:
            o.location.x += cx
            o.location.y += cy
    for i in range(6):
        a = ground(*GEO['ringCorners'][1][i])
        b = ground(*GEO['ringCorners'][1][(i + 1) % 6])
        wall_run(a, b, inner=(0.0, 0.0))
    for i in range(6):
        x, y = ground(*GEO['ringCorners'][1][i])
        before = len(OBJS)
        tower()
        for o in OBJS[before:]:
            o.location.x += x
            o.location.y += y
    gx, gy = ground(*GEO['gates'][1])
    before = len(OBJS)
    gatehouse()
    for o in OBJS[before:]:
        o.location.x += gx
        o.location.y += gy
job('look', lookdev, opaque=True)
job('look3', look3, opaque=True)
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
job('heroes-hall', lambda: (catcher(), g_heroes()))
# (KEEP-MAP 5: the Summoning Sanctum on its spot west of the keep, and the Eidolon Shrine's one look on a plot; RAVENS 4: the Sanctum is
#  the Rookery now, its raven tower drawn by g_sanctum under the same key)
job('sanctum', lambda: (catcher(), g_sanctum()))
job('b-shrine-0', lambda: (catcher(), g_shrine()))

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
