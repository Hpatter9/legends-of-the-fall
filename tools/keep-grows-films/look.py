"""KEEP-GROWS-FILMS: the film set's look, laid over the map's scene: EEVEE in place of Cycles, the frame upright, a sky with a horizon, a thin
haze for the distance, the sun kept as the map's (its colour and angle eased between a low gold sun and the map's own, by `sun_at`), and a
perspective camera that can end orthographic in the map's own view (`settle`)."""
import math, os
import bpy
from mathutils import Vector

W, H = int(os.environ.get('W', '720')), int(os.environ.get('H', '1280'))
FPS = 24
SAMPLES = int(os.environ.get('SAMPLES', '4'))


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def seg(t, a, b):
    return clamp((t - a) / (b - a)) if b != a else float(t >= b)


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def lerp(a, b, k):
    return a + (b - a) * k


def lerpv(a, b, k):
    return Vector(tuple(lerp(x, y, k) for x, y in zip(a, b)))


def hash1(i, salt=0):
    v = math.sin(i * 127.1 + salt * 311.7) * 43758.5453
    return v - math.floor(v)


def film_set(ns, haze=1.0):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.use_border = False
    sc.render.film_transparent = False
    sc.render.fps = FPS
    sc.render.image_settings.color_mode = 'RGB'
    ee = sc.eevee
    ee.taa_render_samples = SAMPLES
    ee.volumetric_tile_size = '16'
    ee.volumetric_samples = 24
    ee.volumetric_start = 2.0
    ee.volumetric_end = 500.0
    ee.use_shadows = True
    ee.shadow_resolution_scale = 1.0
    # (the map's own transform, so the film's last frame and the map's pictures are the same colours)
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = 0.15
    # (the sky: a warm haze at the horizon to a clear blue overhead)
    w = sc.world
    nt = w.node_tree
    for n in list(nt.nodes):
        if n.type not in ('OUTPUT_WORLD',):
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == 'OUTPUT_WORLD'][0]
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB')
    cr = rp.color_ramp
    # (its colours the painted horizon's (`horizon`): a misty violet-grey at the horizon, the clouds' dusk overhead)
    cr.elements[0].position = 0.0
    cr.elements[0].color = (*HORIZON, 1)
    cr.elements[1].position = 0.18
    cr.elements[1].color = (0.054, 0.041, 0.085, 1)
    e = cr.elements.new(0.08)
    e.color = (0.30, 0.24, 0.26, 1)
    nt.links.new(sep.outputs['Z'], rp.inputs['Fac'])
    bg = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(rp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.8
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    ns['_sky'] = (bg, cr)
    # (the haze: a world volume renders black through the software driver, so the distance is hazed in each material instead: the surface
    #  eased towards the horizon's colour by its distance from the camera; `haze_at` sets how far it reaches)
    ns['_haze'] = [hazed(m) for m in bpy.data.materials if m.use_nodes]
    haze_at(ns, haze)
    sun = ns['sun']
    sun.data.use_shadow = True
    sun.data.angle = math.radians(2.5)
    ns['_sun0'] = (Vector(sun.data.color), sun.data.energy, sun.rotation_euler.copy())
    cam = ns['cam']
    cam.data.type = 'PERSP'
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.sensor_height = 24
    cam.data.clip_start = 0.5
    cam.data.clip_end = 3000
    return sc


HORIZON = (0.42, 0.36, 0.35)


def hazed(m):
    """Put the haze into a material: its surface mixed with the horizon's glow by the camera's distance (a map range whose ends `haze_at` sets)."""
    nt = m.node_tree
    outs = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL']
    if not outs or not outs[0].inputs['Surface'].links:
        return None
    o = outs[0]
    src = o.inputs['Surface'].links[0].from_socket
    cd = nt.nodes.new('ShaderNodeCameraData')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.clamp = True
    nt.links.new(cd.outputs['View Distance'], mr.inputs['Value'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*HORIZON, 1)
    em.inputs['Strength'].default_value = 0.8
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mr.outputs['Result'], mx.inputs['Fac'])
    nt.links.new(src, mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs['Surface'])
    return mr


def haze_at(ns, k, near=50.0, far=380.0, most=0.75):
    """The haze's strength, 0 (none: the map's own clear air) to 1: none nearer than `near` metres, `most` at `far`."""
    for mr in ns['_haze']:
        if mr is None:
            continue
        mr.inputs['From Min'].default_value = near
        mr.inputs['From Max'].default_value = far
        mr.inputs['To Min'].default_value = 0.0
        mr.inputs['To Max'].default_value = most * k


GOLD = (1.0, 0.62, 0.34)


def sun_at(ns, k, low=Vector((0.62, -0.55, -0.32)), bright=1.0):
    """The sun eased from a low gold afternoon sun (k=0) to the map's own (k=1)."""
    col0, en0, rot0 = ns['_sun0']
    sun = ns['sun']
    map_dir = Vector((0.29, -0.29, -0.91)).normalized()
    d = (low.normalized() * (1 - k) + map_dir * k).normalized()
    sun.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sun.data.color = tuple(lerp(a, b, k) for a, b in zip(GOLD, col0))
    sun.data.energy = lerp(en0 * 1.15, en0, k) * bright


def aim(cam, loc, look, lens):
    cam.data.type = 'PERSP'
    cam.data.lens = lens
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


# (the map's view: looking north and down at 55 degrees; the film's last frame is the map at the keep, ~360 world px across)
PITCH = math.radians(55)
END_WIDTH = 360 / 8.0
END_LOOK = (0.0, 0.0, 0.0)


def end_look(ns):
    """The ground point at the middle of the film's last frame: world px (512, 770), a little above the keep's foot."""
    return Vector((*ns['ground'](512, 770), 0.0))


def map_view(ns, cam, k, start_loc, start_look, start_lens):
    """From a perspective view (`start_*`, k=0) to the map's own (k=1): the camera backs away along the map's line of sight as its lens
    lengthens, so the keep keeps its size on the screen while the perspective flattens (a dolly zoom), and is orthographic at k=1."""
    look_end = end_look(ns)
    view = Vector((0, math.cos(PITCH), -math.sin(PITCH)))         # (the map's line of sight: north and down)
    sensor_h = 24.0
    end_h = END_WIDTH * H / W                                       # (the frame's height in metres across the line of sight)
    if k >= 1.0:
        cam.data.type = 'ORTHO'
        cam.data.sensor_fit = 'HORIZONTAL'
        cam.data.ortho_scale = END_WIDTH
        cam.location = look_end - view * 600
        cam.rotation_euler = view.to_track_quat('-Z', 'Y').to_euler()
        return
    cam.data.sensor_fit = 'VERTICAL'
    # (the far end of the move: a long lens far back, nearly orthographic)
    far_lens = 600.0
    far_dist = far_lens * end_h / sensor_h
    far_loc = look_end - view * far_dist
    e = ease(k)
    # (the lens and the distance eased together in log space, so the move feels even)
    d0 = (Vector(start_look) - Vector(start_loc)).length
    lens = math.exp(lerp(math.log(start_lens), math.log(far_lens), e))
    look = lerpv(start_look, look_end, e)
    dir0 = (Vector(start_loc) - Vector(start_look)).normalized()
    dirk = (dir0 * (1 - e) + (-view) * e).normalized()
    dist = math.exp(lerp(math.log(d0), math.log(far_dist), e))
    aim(cam, look + dirk * dist, look, lens)


def horizon(ns, key='highlands', top=0.14, radius=650.0, height=230.0, base=0.0):
    """The owner's painting as the far horizon: the sky and far hills at the top of a land's vista (src/art/vista/<key>.webp, its top
    `top` share: the sunset's clouds over far mountains) on a ring round the whole set, mirrored round it four times so it has no seam,
    glowing as itself (no light, no haze). `follow` keeps the mountains' foot at the camera's eye level, where the hazed land ends."""
    from PIL import Image
    src = os.path.join(ns['ROOT'], 'src', 'art', 'vista', f'{key}.webp')
    # (the painted panorama asked for in docs/notes/keep-grows-films-art-prompts.md, once it is delivered, in the vista's place: whole, once
    #  round the ring, its two ends meeting)
    own = [p for p in (os.path.join(ns['ROOT'], 'src', 'art', 'keep-grows-films', f'horizon-day.{e}') for e in ('webp', 'png')) if os.path.exists(p)]
    copies = 4.0
    if own:
        src, top, copies = own[0], 1.0, 1.0
    im = Image.open(src).convert('RGB')
    strip = im.crop((0, 0, im.width, int(im.height * top)))
    path = os.path.join(ns['ROOT'], 'out', 'keep-grows-films', f'horizon-{key}.png')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    strip.save(path)
    m = bpy.data.materials.new('horizon')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(path)
    img.extension = 'MIRROR' if copies > 1 else 'REPEAT'
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.0
    nt.links.new(img.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
    seg_n = 96
    verts, faces, uvs = [], [], []
    for i in range(seg_n + 1):
        a = i / seg_n * math.tau
        x, y = math.cos(a) * radius, math.sin(a) * radius
        verts += [(x, y, base), (x, y, base + height)]
    me = bpy.data.meshes.new('horizon')
    for i in range(seg_n):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for f, poly in enumerate(me.polygons):
        i = f
        for li, vi in zip(poly.loop_indices, poly.vertices):
            col = vi // 2
            uv.data[li].uv = (col / seg_n * copies, vi % 2)
    me.materials.append(m)
    o = bpy.data.objects.new('horizon', me)
    bpy.context.scene.collection.objects.link(o)
    o.visible_shadow = False
    return o


def follow(ring, cam, far=600.0, drop=60.0):
    """The horizon ring's foot at the camera's eye level (a little under it, into the haze); hidden once the camera backs out past it."""
    ring.location.z = cam.location.z - drop
    ring.hide_render = Vector((cam.location.x, cam.location.y)).length > far
