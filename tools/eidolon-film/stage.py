"""EIDOLON-FILM (docs/notes/eidolon-film.md): the stage the films are shot on. A Blender scene built from code, the owner's paintings as
cards (planes with the painting on them, lit by the scene's own lights) at their depths in a real 3D space, and what is between them made
in Blender: volumetric fog and smoke, fire as an animated volume, embers as small glowing bodies, flickering lights, a moving camera with
depth of field. Rendered with EEVEE (software Vulkan, lavapipe, on a machine with no graphics card).

Everything moves by functions of the shot's time `t` (seconds), set each frame before that frame is rendered: no keyframes, no simulation
cache, so a frame is the same every time it is rendered and any frame can be rendered alone (`FRAMES=`).
"""
import math, os
import bpy
from mathutils import Vector

W, H = int(os.environ.get('W', '720')), int(os.environ.get('H', '1280'))
FPS = 24
SAMPLES = int(os.environ.get('SAMPLES', '8'))


# ---- small sums -----------------------------------------------------------------------------------------------------------------------

def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def seg(t, a, b):
    """How far `t` is from `a` to `b`, 0 to 1."""
    return clamp((t - a) / (b - a)) if b != a else float(t >= b)


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def lerp(a, b, k):
    return a + (b - a) * k


def lerpv(a, b, k):
    return tuple(lerp(x, y, k) for x, y in zip(a, b))


def hash1(i, salt=0):
    """A fixed number 0 to 1 from an integer (no randomness: a film is the same every time)."""
    v = math.sin(i * 127.1 + salt * 311.7) * 43758.5453
    return v - math.floor(v)


def wobble(t, seed, speed=1.0):
    """A smooth wander -1 to 1 (three sines out of step), for flicker and sway."""
    return (math.sin(t * 7.3 * speed + seed) * 0.5 + math.sin(t * 13.1 * speed + seed * 2.1) * 0.3 + math.sin(t * 3.7 * speed + seed * 0.7) * 0.2)


# ---- the scene ------------------------------------------------------------------------------------------------------------------------

def reset(world_colour=(0.01, 0.01, 0.015), fog=0.0, fog_colour=(0.6, 0.45, 0.35), fog_aniso=0.3):
    """An empty scene for one shot: EEVEE, the frame upright, AgX, the world dark with an even fog through it (`fog`, its density)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.film_transparent = False
    ee = sc.eevee
    ee.taa_render_samples = SAMPLES
    ee.volumetric_tile_size = os.environ.get('VTILE', '8')
    ee.volumetric_samples = int(os.environ.get('VSAMPLES', '32'))
    ee.use_volumetric_shadows = True
    ee.volumetric_start = 0.5
    ee.volumetric_end = 60.0
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Punchy'
    except TypeError:
        pass
    w = bpy.data.worlds.new('world')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    bg.inputs['Color'].default_value = (*world_colour, 1)
    bg.inputs['Strength'].default_value = 1.0
    if fog > 0:
        vol = nt.nodes.new('ShaderNodeVolumePrincipled')
        vol.inputs['Density'].default_value = fog
        vol.inputs['Color'].default_value = (*fog_colour, 1)
        vol.inputs['Anisotropy'].default_value = fog_aniso
        nt.links.new(vol.outputs[0], nt.nodes['World Output'].inputs['Volume'])
    return sc


def camera(loc=(0, -10, 1.6), look=(0, 0, 1.6), lens=40, fstop=0.0, focus=None):
    """The camera, looking from `loc` at `look`; with `fstop`, depth of field focused at `focus` (a distance, or the look point's)."""
    data = bpy.data.cameras.new('cam')
    data.lens = lens
    data.sensor_fit = 'VERTICAL'
    data.sensor_height = 24
    data.clip_start = 0.05
    data.clip_end = 300
    cam = bpy.data.objects.new('cam', data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    aim(cam, loc, look)
    if fstop:
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        data.dof.focus_distance = focus or (Vector(look) - Vector(loc)).length
    return cam


def aim(cam, loc, look, roll=0.0):
    cam.location = loc
    d = Vector(look) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if roll:
        cam.rotation_euler.rotate_axis('Z', roll)


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def plane(name, w, h, mat=None):
    """A plane `w` by `h` standing up (in x and z), facing -y, its middle at its origin; its UVs the whole picture."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for li, (u, v) in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[li].uv = (u, v)
    ob = bpy.data.objects.new(name, me)
    if mat:
        me.materials.append(mat)
    return link(ob)


def box(name, size, loc, mat=None):
    """A box of `size` (x, y, z) with its middle at `loc`."""
    sx, sy, sz = (s / 2 for s in size)
    vs = [(x * sx, y * sy, z * sz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    if mat:
        me.materials.append(mat)
    return link(ob)


def mesh_op(fn, name, mat=None, **kw):
    """A mesh made by one of Blender's own primitive operators, named, with its material."""
    fn(**kw)
    ob = bpy.context.object
    ob.name = name
    if mat:
        ob.data.materials.append(mat)
    return ob


# ---- materials ------------------------------------------------------------------------------------------------------------------------

def new_mat(name, blended=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    if blended:
        m.surface_render_method = 'BLENDED'
    return m


def card_mat(name, path, emit=0.6, rough=0.85, alpha=True, tint=(1, 1, 1), spec=0.15):
    """A painting as a card: its colours lit by the scene (a rough, matte surface) and glowing a little of their own (`emit`), so the
    painting reads in a dark scene and the lights in the scene still play over it; its transparency kept."""
    m = new_mat(name, blended=alpha)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.abspath(path), check_existing=True)
    img.interpolation = 'Linear'
    img.extension = 'CLIP'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs['B'].default_value = (*tint, 1)
    nt.links.new(img.outputs['Color'], mix.inputs['A'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(mix.outputs['Result'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = emit
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = spec
    if alpha:
        nt.links.new(img.outputs['Alpha'], p.inputs['Alpha'])
    m['emit'] = emit
    return m, img.image


def set_emit(mat, v):
    mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v


def stone_mat(name, colour=(0.05, 0.045, 0.045), rough=0.75, bump=0.4):
    """A dark stone: a noise for its grain, a little bump."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 9.0
    n.inputs['Detail'].default_value = 8.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (colour[0] * 0.5, colour[1] * 0.5, colour[2] * 0.5, 1)
    ramp.color_ramp.elements[1].color = (colour[0] * 1.6, colour[1] * 1.5, colour[2] * 1.5, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    return m


def metal_mat(name, colour=(0.08, 0.075, 0.07), rough=0.45, glow=None, glow_strength=0.0):
    """Old iron (or bronze), with an optional glow in it (a heated rim)."""
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    if glow:
        p.inputs['Emission Color'].default_value = (*glow, 1)
        p.inputs['Emission Strength'].default_value = glow_strength
    return m


def glow_mat(name, colour, strength=8.0):
    m = new_mat(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*colour, 1)
    e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


def volume_mat(name, kind='fire', density=1.0, colour=(0.5, 0.5, 0.5), scale=2.0, emission=6.0, rise=1.0, taper=True, hot=(1.0, 0.55, 0.12), cool=(0.6, 0.08, 0.01)):
    """A volume for a box: `fire` (a rising, flickering flame, its glow coloured by its heat: `hot` in its heart to `cool` at its edges,
    fading upwards when `taper`), or `smoke` / `fog` (billowing, scattering light, no glow). Animated by the box's `t` property (see
    `tick_volume`): the noise flows upwards at `rise` and churns in its fourth dimension."""
    m = new_mat(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    out = nt.nodes['Material Output']
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    nt.links.new(vol.outputs[0], out.inputs['Volume'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'flow'
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.name = 'churn'
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6.0
    noise.inputs['Roughness'].default_value = 0.62
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    # (the shape: a gradient up the box, and in from its sides, so the volume never shows the box's own edges)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])

    def math(op, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    def edge(axis):
        # 1 in the middle, 0 at both faces: 1 - |2x - 1|, softened
        c = math('ABSOLUTE', math('SUBTRACT', math('MULTIPLY', sep.outputs[axis], 2.0), 1.0))
        return math('POWER', math('SUBTRACT', 1.0, c, True), 0.6)

    shape = math('MULTIPLY', edge('X'), edge('Y'))
    z = sep.outputs['Z']
    if kind == 'fire':
        # (thick at the foot, gone at the top; the flame's tongues: the noise pushed against a gradient)
        up = math('POWER', math('SUBTRACT', 1.0, z, True), 1.6) if taper else math('SUBTRACT', 1.0, math('MULTIPLY', z, 0.3))
        foot = math('MINIMUM', math('MULTIPLY', z, 12.0), 1.0)
        body = math('MULTIPLY', math('MULTIPLY', shape, up), foot)
        tongue = math('SUBTRACT', math('ADD', noise.outputs['Fac'], math('MULTIPLY', body, 0.9)), 0.95, True)
        dens = math('MULTIPLY', math('POWER', tongue, 1.5), density * 6.0)
        heat = nt.nodes.new('ShaderNodeValToRGB')
        heat.color_ramp.elements[0].position = 0.0
        heat.color_ramp.elements[0].color = (*cool, 1)
        heat.color_ramp.elements[1].position = 0.5
        heat.color_ramp.elements[1].color = (*hot, 1)
        e = heat.color_ramp.elements.new(0.85)
        e.color = (1.0, 0.92, 0.7, 1)
        nt.links.new(math('MULTIPLY', tongue, 2.2), heat.inputs['Fac'])
        nt.links.new(heat.outputs['Color'], vol.inputs['Emission Color'])
        em = math('MULTIPLY', tongue, emission * 4.0)
        em_node = em.node
        em_node.name = 'glow'
        nt.links.new(em, vol.inputs['Emission Strength'])
        nt.links.new(dens, vol.inputs['Density'])
        vol.inputs['Color'].default_value = (0.05, 0.03, 0.02, 1)
        vol.inputs['Absorption Color'].default_value = (0.2, 0.1, 0.05, 1)
    else:
        # (smoke and fog: billows, thinning upwards (smoke) or towards the top of the box (fog))
        up = math('POWER', math('SUBTRACT', 1.0, z, True), 0.8 if kind == 'smoke' else 2.2)
        body = math('MULTIPLY', shape, up)
        puff = math('SUBTRACT', math('ADD', noise.outputs['Fac'], math('MULTIPLY', body, 0.8)), 0.85, True)
        dens = math('MULTIPLY', puff, density * 3.0)
        dens.node.name = 'thick'
        nt.links.new(dens, vol.inputs['Density'])
        vol.inputs['Color'].default_value = (*colour, 1)
        vol.inputs['Anisotropy'].default_value = 0.35 if kind == 'fog' else 0.1
    m['rise'] = rise
    return m


def tick_volume(mat, t, rise=None, churn=0.35, drift=(0.0, 0.0)):
    """Move a volume's noise on to time `t`: flowing upwards (fire, smoke) and churning."""
    nt = mat.node_tree
    r = mat['rise'] if rise is None else rise
    nt.nodes['flow'].inputs['Location'].default_value = (-drift[0] * t, -drift[1] * t, -r * t)
    nt.nodes['churn'].inputs['W'].default_value = t * churn


def volume_box(name, size, loc, mat):
    """A box holding a volume (its own faces never seen: the volume fades to nothing at them)."""
    ob = box(name, size, loc, mat)
    ob.visible_shadow = False
    return ob


# ---- lights ---------------------------------------------------------------------------------------------------------------------------

def light(name, kind='POINT', loc=(0, 0, 3), energy=500, colour=(1, 0.6, 0.3), radius=0.3, size=1.0, spot=None, look=None, shadow=True, volume=1.0):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = colour
    data.use_shadow = shadow
    data.volume_factor = volume
    if kind in ('POINT', 'SPOT'):
        data.shadow_soft_size = radius
    if kind == 'AREA':
        data.size = size
    if kind == 'SPOT' and spot:
        data.spot_size = math.radians(spot)
        data.spot_blend = 0.6
    ob = link(bpy.data.objects.new(name, data))
    ob.location = loc
    if look:
        d = Vector(look) - Vector(loc)
        ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ob['base'] = energy
    return ob


def flicker(ob, t, amount=0.25, speed=1.0, seed=1.0, scale=1.0):
    """A firelight's flicker: its energy wandering about its base (times `scale`, to fade it in or out)."""
    ob.data.energy = ob['base'] * scale * max(0.0, 1 + amount * wobble(t, seed, speed))


# ---- embers ---------------------------------------------------------------------------------------------------------------------------

class Embers:
    """`n` embers rising through a box (`lo` to `hi` corners), each a tiny glowing sphere on its own fixed path: up at its own speed,
    swaying, flaring and fading as it climbs, wrapping round to the foot again. `burst` speeds them for a moment."""

    def __init__(self, name, n, lo, hi, size=0.025, colour=(1.0, 0.45, 0.1), strength=40.0, speed=0.6, seed=0):
        self.lo, self.hi, self.n, self.speed, self.seed, self.size = Vector(lo), Vector(hi), n, speed, seed, size
        mat = glow_mat(name + '_m', colour, strength)
        me = bpy.data.meshes.new(name)
        # (a small octahedron: round enough at an ember's size, and cheap)
        s = 1.0
        me.from_pydata([(s, 0, 0), (-s, 0, 0), (0, s, 0), (0, -s, 0), (0, 0, s), (0, 0, -s)], [], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        me.materials.append(mat)
        self.obs = []
        for i in range(n):
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)
        self.mat = mat

    def update(self, t, density=1.0, burst=0.0, wind=(0.0, 0.0)):
        span = self.hi - self.lo
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(i, self.seed * 13 + k)
            if h(9) > density:
                ob.scale = (0, 0, 0)
                continue
            sp = self.speed * (0.5 + h(1)) * (1 + 3 * burst)
            life = (h(2) + t * sp / max(0.01, span.z)) % 1.0
            x = self.lo.x + span.x * h(3) + math.sin(t * (0.8 + h(4)) + h(5) * 6) * 0.15 * span.z * 0.1 + wind[0] * life * span.z
            y = self.lo.y + span.y * h(6) + wind[1] * life * span.z
            z = self.lo.z + span.z * life
            ob.location = (x, y, z)
            r = self.size * (0.5 + h(7)) * (math.sin(math.pi * life) ** 0.5) * (0.7 + 0.3 * math.sin(t * 9 + i))
            ob.scale = (r, r, r)


# ---- render ---------------------------------------------------------------------------------------------------------------------------

def render_frame(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ---- flames ---------------------------------------------------------------------------------------------------------------------------

def flame_mat(name, seed=0.0, hot=(1.0, 0.55, 0.12), mid=(0.95, 0.2, 0.01), cool=(0.35, 0.02, 0.0), strength=2.0, tongues=4.0):
    """A flame painted by a shader on a card: a teardrop of heat, its edges torn by noise flowing upwards (`tick_flame`), white-gold in its
    heart, orange, then deep red at its tips, see-through where it is not; crisp at any size, where a volume in EEVEE is a soft blob."""
    m = new_mat(name, blended=True)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'BSDF_PRINCIPLED':
            nt.nodes.remove(n)
    out = nt.nodes['Material Output']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.name = 'flow'
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    mp.inputs['Scale'].default_value = (tongues * 0.6, tongues * 0.35, 1)
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.name = 'churn'
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = 2.6
    noise.inputs['Detail'].default_value = 5.0
    noise.inputs['Roughness'].default_value = 0.6
    noise.inputs['W'].default_value = seed
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])

    def math(op, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    u, v = sep.outputs['X'], sep.outputs['Y']
    n = math('SUBTRACT', noise.outputs['Fac'], 0.5)
    # (the teardrop: half-width shrinking up the card; the noise sways it more the higher it goes)
    uu = math('ADD', u, math('MULTIPLY', n, math('MULTIPLY', v, 0.55)))
    half = math('ADD', math('MULTIPLY', math('POWER', math('SUBTRACT', 1.0, v, True), 0.9), 0.42), 0.01)
    d = math('DIVIDE', math('ABSOLUTE', math('SUBTRACT', uu, 0.5)), half)
    body = math('MULTIPLY', math('SUBTRACT', 1.0, d, True), math('POWER', math('SUBTRACT', 1.0, v, True), 0.35))
    foot = math('MINIMUM', math('MULTIPLY', v, 10.0), 1.0)
    heat = math('MULTIPLY', math('SUBTRACT', math('ADD', body, math('MULTIPLY', n, 0.9)), 0.12, True), foot)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*cool, 1)
    els[1].position, els[1].color = 1.0, (1, 0.9, 0.6, 1)
    e = els.new(0.4)
    e.color = (*mid, 1)
    e = els.new(0.78)
    e.color = (*hot, 1)
    # (hotter at its foot and its heart, cooler and redder towards its tips; a second, finer noise breaking it into licks)
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.noise_dimensions = '4D'
    fine.name = 'licks'
    fine.inputs['Scale'].default_value = 7.0
    fine.inputs['Detail'].default_value = 3.0
    nt.links.new(mp.outputs['Vector'], fine.inputs['Vector'])
    core = math('MULTIPLY', math('POWER', heat, 1.6), math('ADD', 0.45, math('MULTIPLY', math('SUBTRACT', 1.0, v, True), 0.9)))
    lick = math('MULTIPLY', math('SUBTRACT', fine.outputs['Fac'], 0.5), 0.5)
    nt.links.new(math('ADD', core, lick), ramp.inputs['Fac'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.name = 'glow'
    em.inputs['Strength'].default_value = strength
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    mix.name = 'fade'
    alpha = math('MINIMUM', math('MULTIPLY', heat, 2.6), 1.0)
    alpha.node.name = 'alpha'
    nt.links.new(alpha, mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    m['seed'] = seed
    return m


def tick_flame(mat, t, rise=1.6, churn=0.9, strength=None):
    nt = mat.node_tree
    nt.nodes['flow'].inputs['Location'].default_value = (mat['seed'] * 3.1, -rise * t, 0)
    nt.nodes['churn'].inputs['W'].default_value = mat['seed'] + t * churn
    nt.nodes['licks'].inputs['W'].default_value = mat['seed'] + t * churn * 2.2
    if strength is not None:
        nt.nodes['glow'].inputs['Strength'].default_value = strength


class Fire:
    """A fire: `cards` flame cards crossed about its foot (each its own flame, out of step), `w` wide and `h` tall, standing at `loc`; with
    a glow on the ground round it and a flickering light of its own."""

    def __init__(self, name, loc, w=1.0, h=1.8, cards=3, energy=800, colour=(1.0, 0.5, 0.18), seed=0.0, light_up=0.5, strength=2.0, face=0.0):
        self.mats, self.obs = [], []
        x, y, z = loc
        for i in range(cards):
            m = flame_mat(f'{name}{i}', seed=seed + i * 7.3, strength=strength)
            ob = plane(f'{name}{i}', w * (1.0 - 0.18 * i), h * (1.0 - 0.12 * i), m)
            ob.location = (x + (i - (cards - 1) / 2) * w * 0.12, y + i * 0.02, z + h * (1.0 - 0.12 * i) / 2)
            ob.rotation_euler = (0, 0, face + math.radians((i - (cards - 1) / 2) * 28))
            ob.visible_shadow = False
            self.mats.append(m)
            self.obs.append(ob)
        self.light = light(name + '_light', loc=(x, y - 0.2, z + h * light_up), energy=energy, colour=colour, radius=w * 0.4)
        self.seed = seed

    def update(self, t, scale=1.0, rise=1.6, strength=None):
        for i, m in enumerate(self.mats):
            tick_flame(m, t * (1 + 0.07 * i), rise=rise, strength=strength)
        for ob in self.obs:
            ob.scale = (scale, scale, scale) if scale > 0.001 else (0, 0, 0)
        flicker(self.light, t, 0.28, 1.0, self.seed + 1, scale)


def crack_mat(name, colour=(0.03, 0.028, 0.026), scale=2.2, glow=(1.0, 0.38, 0.06), seam=0.05, rough=0.55):
    """Stone with cracks across it that fill with fire (`tick_cracks`, `k` 0 to 1): the seams between the stones (a Voronoi's edges) glow,
    the crack spreading from the middle out as `k` rises."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])

    def math(op, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    # (how far from the middle the crack has spread: its reach set by `k`)
    length = nt.nodes.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    nt.links.new(tc.outputs['Object'], length.inputs[0])
    reach = nt.nodes.new('ShaderNodeValue')
    reach.name = 'reach'
    reach.outputs[0].default_value = 0.0
    inside = math('SUBTRACT', reach.outputs[0], math('ADD', length.outputs['Value'], math('MULTIPLY', noise.outputs['Fac'], 1.5)), True)
    seam = math('SUBTRACT', 1.0, math('DIVIDE', vo.outputs['Distance'], seam), True)
    lit = math('MULTIPLY', math('POWER', seam, 2.0), math('MINIMUM', math('MULTIPLY', inside, 2.0), 1.0))
    p.inputs['Emission Color'].default_value = (*glow, 1)
    strength = nt.nodes.new('ShaderNodeValue')
    strength.name = 'bright'
    strength.outputs[0].default_value = 12.0
    nt.links.new(math('MULTIPLY', lit, strength.outputs[0]), p.inputs['Emission Strength'])
    return m


def tick_cracks(mat, k, reach=8.0, bright=None):
    nt = mat.node_tree
    nt.nodes['reach'].outputs[0].default_value = k * reach
    if bright is not None:
        nt.nodes['bright'].outputs[0].default_value = bright


# ---- from INTRO-FILM (docs/notes/intro-film.md) ---------------------------------------------------------------------------------------

def face_camera(ob, cam):
    """Turn a standing card about its upright to face the camera (a piece on a table, seen from a camera that moves round it)."""
    d = cam.location - ob.location
    ob.rotation_euler = (0, 0, math.atan2(d.x, -d.y))


def dark_ground(name, colour):
    """Ground that stays dark under a light grazing it from behind: rough, with no shine and only a whisper of bump (a fine bump on a
    shiny ground sparkles at four samples a pixel)."""
    m = stone_mat(name, colour, rough=1.0, bump=0.08)
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.0
    return m
