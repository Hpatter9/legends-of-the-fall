"""RUNE-FLOAT: the floating rune (docs/notes/rune-float.md), staged in Blender: for each kind a rune stone turning once about its upright
axis, its glyph burning in the kind's colour, wrapped in ghostly flames of that colour. One strip of FRAMES frames a kind, a seamless loop.

Run: python3 tools/blender-fx/runes/runes.py <out dir>          (ONLY=ember,hawk picks some; then pack.py beside it)

The game draws a level-I rune as one stone, a level II as two, and so on (a small cluster turning together), over the bench bar and
circling a hero who wears it; this is the one stone. Nothing is a model but the stone: the glyph is a picture on its faces, the flames
and the halo are light. Rendered at twice the kept size, see-through, to <out>/<kind>/NNN.png.
"""
import math, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
from askel import glow, mat, mth, ramp, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL = 72          # kept px a frame, square
PX = 40            # kept px a unit (the stone is about 0.9 units tall: 36 px)
FRAMES = int(os.environ.get('FRAMES', '16'))
# RUNE-FLOAT 2: `PART=stone` renders the stone alone (no flames: the row over the board lays its own, flickering, over a slower turn);
# `PART=flame` the flames alone, not turning, a loop of `FRAMES` (to <out>/<kind>-flame/); unset, the stone in its flames as before.
PART = os.environ.get('PART', '')
TILT = 14          # the camera's tilt down (degrees)

# The kinds' ghost-flame colours (src/runeFloatRules.ts `RUNE_FLAME` holds the same): six hues round the wheel, one a kind.
KINDS = {
    'ember': (1.00, 0.33, 0.12),       # red-orange flame
    'hawk': (1.00, 0.72, 0.08),        # gold
    'gale': (0.45, 1.00, 0.20),        # lime green
    'bulwark': (0.16, 0.92, 0.78),     # spectral teal
    'wellspring': (0.22, 0.60, 1.00),  # sky blue
    'arcana': (0.55, 0.28, 1.00),      # violet
}

# Each kind's glyph: strokes on a 0..1 square (y down), drawn thick and white on black.
GLYPHS = {
    'ember': [[(0.62, 0.18), (0.36, 0.5), (0.62, 0.82)], [(0.36, 0.12), (0.36, 0.88)], [(0.62, 0.5), (0.74, 0.36)]],          # a kenaz with a spark
    'hawk': [[(0.5, 0.12), (0.5, 0.88)], [(0.24, 0.38), (0.5, 0.12), (0.76, 0.38)], [(0.32, 0.62), (0.5, 0.48), (0.68, 0.62)]],   # an arrow, fletched
    'gale': [[(0.26, 0.2), (0.62, 0.2), (0.74, 0.32), (0.62, 0.44), (0.36, 0.44)], [(0.2, 0.56), (0.7, 0.56), (0.82, 0.68), (0.7, 0.8), (0.48, 0.8)]],  # two gusts
    'bulwark': [[(0.5, 0.12), (0.8, 0.26), (0.74, 0.62), (0.5, 0.88), (0.26, 0.62), (0.2, 0.26), (0.5, 0.12)], [(0.5, 0.3), (0.5, 0.7)], [(0.34, 0.44), (0.66, 0.44)]],  # a shield
    'wellspring': [[(0.5, 0.12), (0.72, 0.52), (0.66, 0.74), (0.5, 0.84), (0.34, 0.74), (0.28, 0.52), (0.5, 0.12)], [(0.4, 0.62), (0.5, 0.72), (0.6, 0.62)]],  # a drop
    'arcana': [[(0.5, 0.12), (0.5, 0.88)], [(0.2, 0.3), (0.8, 0.7)], [(0.8, 0.3), (0.2, 0.7)]],                                 # a star of three strokes
}


def glyph_image(kind, path, size=512):
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(im)
    w = round(size * 0.085)
    for line in GLYPHS[kind]:
        pts = [(x * size, y * size) for x, y in line]
        d.line(pts, fill=255, width=w, joint='curve')
        for p in (pts[0], pts[-1]):
            d.ellipse((p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2), fill=255)
    # (a soft bloom round the strokes, so the glyph glows into the stone)
    bloom = im.filter(ImageFilter.GaussianBlur(size * 0.03))
    from PIL import ImageChops
    ImageChops.lighter(im, bloom.point(lambda v: v * 0.6)).save(path)
    return path


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '24'))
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
    d = 30
    # (the stone a little below the frame's middle, the flames' tips above it)
    up = 0.18
    ob.location = (0, -d * math.sin(rx), d * math.cos(rx) + up)
    sc.camera = ob
    return sc


def stone_mat(kind, colour, path):
    """The stone: dark slate lit from the top left by its own shading, the glyph burning on its faces in the kind's colour, a thin bright rim."""
    m, nt = mat('stone')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    # (the glyph faces: the stone is a cylinder turned on its side, its round faces along y; their UV comes from the object's x and z)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    uv = nt.nodes.new('ShaderNodeCombineXYZ')
    side = nt.nodes.new('ShaderNodeSeparateXYZ')
    geo0 = nt.nodes.new('ShaderNodeNewGeometry')
    tr0 = nt.nodes.new('ShaderNodeVectorTransform')
    tr0.convert_from, tr0.convert_to, tr0.vector_type = 'WORLD', 'OBJECT', 'NORMAL'
    nt.links.new(geo0.outputs['Normal'], tr0.inputs[0])
    nt.links.new(tr0.outputs[0], side.inputs[0])
    flip = mth(nt, 'SIGN', sep.outputs['Y'], None, False)
    nt.links.new(mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', sep.outputs['X'], flip, False), -0.74, False), 0.5, False).outputs[0], uv.inputs['X'])
    nt.links.new(mth(nt, 'ADD', mth(nt, 'MULTIPLY', sep.outputs['Z'], 0.74, False), 0.5, False).outputs[0], uv.inputs['Y'])
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path)
    img.extension = 'CLIP'
    nt.links.new(uv.outputs[0], img.inputs['Vector'])
    # (only on the round faces: where the normal runs along y)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    nsep = nt.nodes.new('ShaderNodeSeparateXYZ')
    tr = nt.nodes.new('ShaderNodeVectorTransform')
    tr.convert_from = 'WORLD'
    tr.convert_to = 'OBJECT'
    tr.vector_type = 'NORMAL'
    nt.links.new(geo.outputs['Normal'], tr.inputs[0])
    nt.links.new(tr.outputs[0], nsep.inputs[0])
    face = mth(nt, 'GREATER_THAN', mth(nt, 'ABSOLUTE', sep.outputs['Y']), 0.075)
    mark = mth(nt, 'MULTIPLY', img.outputs['Color'], face)
    # (the slate: brighter where it faces up and left, as if lit; darker at the rim)
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    wsep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Normal'], wsep.inputs[0])
    light = mth(nt, 'ADD', 0.45, mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', wsep.outputs['Z'], wsep.outputs['X'], False), 0.35, False))
    slate = ramp(nt, light, [(0.0, (0.05, 0.05, 0.07, 1)), (1.0, (0.30, 0.29, 0.33, 1))])
    rim = mth(nt, 'POWER', lw.outputs['Fresnel'], 3.0)
    tint = nt.nodes.new('ShaderNodeMix')
    tint.data_type = 'RGBA'
    nt.links.new(rim.outputs[0], tint.inputs['Factor'])
    nt.links.new(slate.outputs['Color'], tint.inputs['A'])
    tint.inputs['B'].default_value = tuple(c * 0.9 for c in colour) + (1,)
    hot = nt.nodes.new('ShaderNodeMix')
    hot.data_type = 'RGBA'
    nt.links.new(mark.outputs[0], hot.inputs['Factor'])
    nt.links.new(tint.outputs['Result'], hot.inputs['A'])
    hot.inputs['B'].default_value = tuple(min(1.0, c * 0.8 + 0.2) for c in colour) + (1,)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(hot.outputs['Result'], em.inputs['Color'])
    nt.links.new(mth(nt, 'ADD', 1.0, mth(nt, 'MULTIPLY', mark, 0.7, False), False).outputs[0], em.inputs['Strength'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return m


def ghost_mat(colour, seed, strength):
    """The ghost flames: a flame-shaped sheet facing the camera, tongues climbing through it. The climb loops: two noises a whole rise
    apart, cross-faded as the strip runs, so the last frame flows into the first. White-hot at the heart, the kind's colour at the edges."""
    m, nt = mat('ghost')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    phase = value(nt)                       # 0..1 through the strip
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    def flame_noise(shift):
        c = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(mth(nt, 'MULTIPLY', u, 5.0, False).outputs[0], c.inputs['X'])
        nt.links.new(mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', v, 1.6, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', phase, shift, False), 1.6, False), False).outputs[0], c.inputs['Y'])
        c.inputs['Z'].default_value = seed
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 2.6
        n.inputs['Detail'].default_value = 4
        n.inputs['Roughness'].default_value = 0.6
        nt.links.new(c.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    n0, n1 = flame_noise(0.0), flame_noise(1.0)
    noise = mth(nt, 'ADD', mth(nt, 'MULTIPLY', n0, mth(nt, 'SUBTRACT', 1.0, phase)), mth(nt, 'MULTIPLY', n1, phase))
    # (the flame's outline: wide at the foot, narrowing to tongues at the top; the noise bends it)
    half = mth(nt, 'MULTIPLY', mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, v), 0.45), 0.47)
    off = mth(nt, 'ABSOLUTE', mth(nt, 'ADD', mth(nt, 'SUBTRACT', u, 0.5, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, 0.5, False), mth(nt, 'MULTIPLY', v, 0.35, False), False), False))
    inside = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', off, mth(nt, 'ADD', half, 0.001, False)))
    foot = mth(nt, 'MULTIPLY', v, 6.0)
    # (tongues: the noise, sharpened, splits the flame into licks; fuller near the foot)
    licks = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, mth(nt, 'MULTIPLY', v, 0.28, False), False), 2.2)
    heat = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'POWER', inside, 0.6), licks), foot)
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', heat, 0.34), 2.4)
    c = colour
    col = ramp(nt, heat, [(0.3, (c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, 1)), (0.65, (c[0], c[1], c[2], 1)), (1.0, (min(1, c[0] * 0.8 + 0.2), min(1, c[1] * 0.8 + 0.2), min(1, c[2] * 0.8 + 0.2), 1))])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', alpha, strength), 1.7)
    return m, phase


def halo_mat(colour):
    m, nt = mat('halo')
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    face = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing']), 2.5)
    glow(nt, colour + (1,), mth(nt, 'MULTIPLY', face, 0.38), 1.2)
    return m


def build(kind):
    # (the colours above are the screen's; Blender's are linear)
    colour = tuple(c ** 2.2 for c in KINDS[kind])
    sc = reset()
    path = glyph_image(kind, os.path.join(OUT, f'{kind}-glyph.png'))
    # (the stone: a thick round tablet stood on its edge, bevelled)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.42, depth=0.16)
    st = bpy.context.object
    st.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    bev = st.modifiers.new('bev', 'BEVEL')
    bev.width = 0.05
    bev.segments = 3
    bpy.ops.object.shade_smooth()
    st.data.materials.append(stone_mat(kind, colour, path))
    pivot = bpy.data.objects.new('pivot', None)
    sc.collection.objects.link(pivot)
    st.parent = pivot
    # (the halo behind: a soft ball of the kind's light)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.6, location=(0, 1.6, 0.08))
    halo = bpy.context.object
    bpy.ops.object.shade_smooth()
    halo.data.materials.append(halo_mat(colour))
    if PART == 'flame':
        st.hide_render = True
        halo.hide_render = True
    # (the ghost flames: a sheet behind the stone and a fainter one before it, rising from its foot to well over it)
    phases = []
    for y, k, sd in (() if PART == 'stone' else ((0.35, 0.85, 3.1), (-0.3, 0.2 if PART != 'flame' else 0.6, 7.7))):
        bpy.ops.mesh.primitive_plane_add(size=1)
        f = bpy.context.object
        f.rotation_euler = (math.radians(90), 0, 0)
        f.scale = (1.45, 1.5, 1)
        f.location = (0, y, 0.3)
        m, ph = ghost_mat(colour, sd, k)
        f.data.materials.append(m)
        phases.append(ph)
    sub = kind + ('-flame' if PART == 'flame' else '')
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    for i in range(FRAMES):
        t = i / FRAMES
        pivot.rotation_euler = (0, 0, 0 if PART == 'flame' else 2 * math.pi * t)
        for ph in phases:
            ph.outputs[0].default_value = t
        sc.render.filepath = os.path.join(OUT, sub, f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
    print('rendered', kind, flush=True)


only = [k for k in os.environ.get('ONLY', '').split(',') if k]
for k in KINDS:
    if not only or k in only:
        build(k)
