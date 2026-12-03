"""EIDOLON-EPIC's effects, rendered in Blender (docs/notes/eidolon-epic.md): the pieces the six new calls are laid from, over the painted
creatures. Askel's first; the rest follow in the same file.

Run: python3 tools/blender-fx/eidolons/epic_parts.py <out dir>          (PART=flamejet,dust picks some; then epic_finish.py)

  flamejet   Askel's flamethrower: one solid torrent of fire pouring out along the ground from a point at its left end (the mouth), a
             loop; the page turns it to aim and stretches it to reach (seen from the game's camera, running across the screen)
  shimmer    heat haze: faint wavering bands of warm light rising off hot ground, a loop
  dust       a puff of dust kicked up where feet strike or skid, or something lands: billowing out low and thinning away
  smoulder   a thin wisp of smoke curling up off burnt ground, a loop
  column     Aurelan's column of heavenly light: it comes down narrow, spreads wide, and burns on (its last eight frames a loop)
  lightwave  the column's wave: a ring of light racing out over the ground from its foot, bright at its front
  emblem     the sun on Aurelan's brow lighting: a small disc kindling, its rays turning out
  icewave    Nivra's ice wave: a ring of frost racing out over the ground from her tail's slap, crystals standing up behind its front
  icewall    a cluster of jagged ice spires bursting up out of the ground and standing, glinting (the ring's walls)
  iceshatter the same cluster shattering: the spires break, shards thrown up and out, falling
  iceburst   the eruption as she dives through the ring: spires driven up from the middle, shards thrown wide, a cold white core
  steam      cold steam curling up off the ice, a loop

Each is rendered from the game's camera at 1.5 times the heroes' pixels, see-through, to <out>/<part>/NNN.png (the scene, camera and
looks are askel.py's and parts.py's).
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import askel as A
from askel import ball, clamp, ease, glow, mat, mth, out3, ramp, seg, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(41)

# Each piece: its frame in hero pixels, how many frames, and where the camera looks (tiles above the ground point; for the jet, along it).
PARTS = {
    'flamejet': (448, 176, 16, 0.9),
    'shimmer': (96, 176, 16, 2.3),
    'dust': (176, 104, 14, 0.7),
    'smoulder': (64, 160, 16, 2.0),
    'column': (176, 512, 16, 7.4),
    'lightwave': (480, 272, 14, 0.0),
    'emblem': (96, 96, 12, 0.0),
    'icewave': (480, 272, 14, 0.0),
    'icewall': (96, 176, 12, 1.6),
    'iceshatter': (176, 208, 12, 1.8),
    'iceburst': (288, 320, 16, 2.6),
    'steam': (72, 160, 16, 2.0),
}
# Dawn's light from its thin edge to its core (aurelan_parts.py's): amber, gold, white.
DAWN = [(0.2, (0.3, 0.12, 0.0, 1)), (0.3, (0.75, 0.35, 0.02, 1)), (0.42, (1.0, 0.58, 0.06, 1)), (0.56, (1.0, 0.78, 0.2, 1)), (0.7, (1.0, 0.9, 0.5, 1)), (0.84, (1.0, 0.97, 0.8, 1)), (0.95, (1, 1, 1, 1))]
STEAM = [(0.25, (0.45, 0.62, 0.8, 1)), (0.5, (0.72, 0.86, 0.97, 1)), (0.75, (0.95, 0.98, 1.0, 1))]
# (the ground's direction that runs straight across the screen from the game's camera: the camera is turned 45 degrees)
ACROSS = (math.sqrt(0.5), math.sqrt(0.5))


def scene(name, aim=None):
    fw, fh, n, lift = PARTS[name]
    sc = A.reset(fw, fh, aim or (0, 0, lift))
    return sc, n


def render(sc, name, n, step):
    os.makedirs(os.path.join(OUT, name), exist_ok=True)
    for i in range(n):
        step(i)
        sc.render.filepath = os.path.join(OUT, name, f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
    print('done', name, flush=True)


def tint(o, burnt, white=0.0):
    o.color = (clamp(burnt), clamp(white), 0, 1)


def dust_mat(dark=(0.16, 0.12, 0.08), light=(0.62, 0.52, 0.38)):
    """Dust: soft tan puffs, lit from above. An object's red is how far it has thinned away."""
    m, nt = mat('dust')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    info = nt.nodes.new('ShaderNodeObjectInfo')
    rgb = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(info.outputs['Color'], rgb.inputs[0])
    clock = value(nt)
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = 2.1
    noise.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    nt.links.new(mth(nt, 'ADD', mth(nt, 'MULTIPLY', clock, 0.4, False), mth(nt, 'MULTIPLY', info.outputs['Random'], 23.0, False), False).outputs[0], noise.inputs['W'])
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    core = mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing'])
    body = mth(nt, 'MULTIPLY', noise.outputs['Fac'], core)
    cut = mth(nt, 'ADD', 0.14, mth(nt, 'MULTIPLY', rgb.outputs['Red'], 0.62))
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', body, cut), 3.4)
    # (the top of each puff catches the light, its underside in shade)
    nrm = nt.nodes.new('ShaderNodeSeparateXYZ')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    nt.links.new(geo.outputs['Normal'], nrm.inputs[0])
    lit = mth(nt, 'ADD', mth(nt, 'MULTIPLY', nrm.outputs['Z'], 0.35), mth(nt, 'MULTIPLY', body, 0.9))
    col = ramp(nt, lit, [(0.1, (*dark, 1)), (0.55, (*[(a + b) / 2 for a, b in zip(dark, light)], 1)), (0.85, (*light, 1))])
    glow(nt, col.outputs['Color'], alpha, 1.0)
    return m, clock


def haze_mat():
    """Heat haze: faint warm bands, wavering as they rise; almost all see-through. An object's red fades it."""
    m, nt = mat('haze')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    info = nt.nodes.new('ShaderNodeObjectInfo')
    rgb = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(info.outputs['Color'], rgb.inputs[0])
    clock = value(nt)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    # (a wave that climbs: bands across the height, bent sideways by a noise so they waver)
    wob = nt.nodes.new('ShaderNodeTexNoise')
    wob.noise_dimensions = '4D'
    wob.inputs['Scale'].default_value = 3.0
    wob.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], wob.inputs['Vector'])
    nt.links.new(mth(nt, 'MULTIPLY', clock, 0.6, False).outputs[0], wob.inputs['W'])
    phase = mth(nt, 'ADD', mth(nt, 'MULTIPLY', sep.outputs['Y'], 30.0, False), mth(nt, 'ADD', mth(nt, 'MULTIPLY', wob.outputs['Fac'], 9.0, False), mth(nt, 'MULTIPLY', clock, -6.0, False), False), False)
    band = mth(nt, 'POWER', mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'SINE', phase, None, False), 0.5, False), 0.5), 6.0)
    # (strongest low, gone at the top and at the sides)
    xs = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'POWER', mth(nt, 'ABSOLUTE', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', sep.outputs['X'], 0.5, False), 2.0, False)), 2.0))
    zs = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'POWER', sep.outputs['Y'], 1.4)), mth(nt, 'MINIMUM', mth(nt, 'MULTIPLY', sep.outputs['Y'], 5.0), 1.0))
    fade = mth(nt, 'SUBTRACT', 1.0, rgb.outputs['Red'])
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', band, xs), zs), mth(nt, 'MULTIPLY', fade, 0.32))
    glow(nt, (1.0, 0.78, 0.5, 1), alpha, 1.0)
    return m, clock


def flamejet():
    """The flamethrower: tongues of fire pour out of the mouth (the left end, low) along the ground, each swelling and rising a little as it
    flies, the stream widening to a cone; white-hot at the root, orange in the body, dark red and torn at the far end; a loop."""
    fw, fh, n, lift = PARTS['flamejet']
    L = fw / A.PX * 0.92                                                    # (the stream's length in tiles across the frame)
    mid = (ACROSS[0] * L * 0.0, ACROSS[1] * L * 0.0, lift)
    sc = A.reset(fw, fh, mid)
    fire, clock = A.fire_mat()
    root = A.empty('jet')
    root.rotation_euler = (0, 0, math.atan2(ACROSS[1], ACROSS[0]))
    root.location = (-ACROSS[0] * L / 2, -ACROSS[1] * L / 2, 0)
    k = 90
    tongues = []
    for j in range(k):
        o = ball(root, fire, sub=3)
        tongues.append((o, j / k, rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.8, 1.2)))

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.3
        for o, ph, sy, sz, s in tongues:
            # (each tongue's own place along the stream, moving out one turn of the loop)
            d = (ph + t) % 1.0
            x = d * L
            w = 0.3 + d * 1.9                                                # (the cone widens)
            o.location = (x, sy * w * 0.5, 0.3 + d * 0.6 + sz * w * 0.25 + 0.6 * d * d)
            r = s * (0.34 + 1.45 * d) * (1 - 0.3 * seg(d, 0.85, 1.0))
            o.scale = (r * (1.6 - 0.4 * d), r, r * 0.8)
            # (white-hot at the root, burning out at the far end; thinning in and out at the loop's ends so nothing pops)
            tint(o, 0.12 + 0.7 * seg(d, 0.55, 1.0) + 0.6 * (1 - seg(d, 0.0, 0.06)), 1.0 - seg(d, 0.0, 0.35))

    render(sc, 'flamejet', n, step)


def shimmer():
    """Heat haze over burning ground: a few soft planes facing the camera, their bands wavering up; a loop."""
    sc, n = scene('shimmer')
    m, clock = haze_mat()
    cam = sc.camera
    planes = []
    for j in range(3):
        bpy.ops.mesh.primitive_plane_add(size=1)
        o = bpy.context.object
        o.data.materials.append(m)
        o.rotation_euler = cam.rotation_euler
        o.scale = (2.4 - j * 0.4, 4.6 - j * 0.5, 1)
        o.location = (0.12 * (j - 1), -0.12 * (j - 1), 2.3 + 0.1 * j)
        tint(o, 0.15 * j)
        planes.append(o)

    def step(i):
        clock.outputs[0].default_value = (i / n) * (math.tau / 6.0) * 6.0

    render(sc, 'shimmer', n, step)


def dust():
    """A puff of dust: billowing out low from the point, rolling, then thinning away."""
    sc, n = scene('dust')
    m, clock = dust_mat()
    puffs = []
    for j in range(16):
        a = j / 16 * math.tau + rnd.uniform(-0.2, 0.2)
        puffs.append((ball(None, m, sub=3), math.cos(a), math.sin(a), rnd.uniform(0.7, 1.25), rnd.uniform(0, 0.12)))
    # (and a few in the middle, rising: the heart of the puff)
    for j in range(5):
        a = rnd.uniform(0, math.tau)
        puffs.append((ball(None, m, sub=3), 0.25 * math.cos(a), 0.25 * math.sin(a), rnd.uniform(1.0, 1.3), rnd.uniform(0, 0.08)))

    def step(i):
        clock.outputs[0].default_value = i * 0.25
        g0 = i / (n - 1)
        for o, cx, cy, s, lag in puffs:
            g = seg(g0, lag, 1.0)
            out = 1 - (1 - g) ** 2.4
            r = s * (0.32 + 0.6 * out)
            o.location = (cx * (0.3 + 2.1 * out), cy * (0.3 + 2.1 * out), 0.25 + 0.55 * out * s)
            o.scale = (r, r, r * 0.7)
            tint(o, 0.05 + 0.95 * g ** 1.6)

    render(sc, 'dust', n, step)


def smoulder():
    """A thin wisp curling up off burnt ground: small puffs rising one after another in a gentle S, thinning as they go; a loop."""
    sc, n = scene('smoulder')
    m, clock = dust_mat(dark=(0.07, 0.06, 0.06), light=(0.42, 0.39, 0.37))
    k = 14
    wisps = [(ball(None, m, sub=3), j / k, rnd.uniform(0.8, 1.2)) for j in range(k)]

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.18
        for o, ph, s in wisps:
            d = (ph + t) % 1.0
            z = 0.2 + 4.2 * d
            sway = 0.35 * math.sin(d * math.tau * 1.2 + ph * 3)
            o.location = (sway * ACROSS[0], sway * ACROSS[1], z)
            r = s * (0.3 + 0.7 * d)
            o.scale = (r, r, r * 1.2)
            tint(o, 0.25 + 0.75 * d ** 1.3 + 0.5 * (1 - seg(d, 0.0, 0.08)))

    render(sc, 'smoulder', n, step)


def light_mat(stops=None, threads=True, strength=2.2):
    """Light: an emitting surface with bright threads running up it (a noise stretched along its height), soft at its rim (seen edge on),
    through `stops`; an object's red fades it, its green whitens it."""
    m, nt = mat('light')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    info = nt.nodes.new('ShaderNodeObjectInfo')
    rgb = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(info.outputs['Color'], rgb.inputs[0])
    clock = value(nt)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (4.0, 4.0, 0.25) if threads else (1.5, 1.5, 1.5)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = 2.0
    noise.inputs['Detail'].default_value = 3
    nt.links.new(mp.outputs[0], noise.inputs['Vector'])
    nt.links.new(mth(nt, 'ADD', mth(nt, 'MULTIPLY', clock, 0.5, False), mth(nt, 'MULTIPLY', info.outputs['Random'], 13.0, False), False).outputs[0], noise.inputs['W'])
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    core = mth(nt, 'SUBTRACT', 1.0, lw.outputs['Facing'])
    thread = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise.outputs['Fac'], 0.3), 2.6)
    hot = mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', core, mth(nt, 'ADD', 0.45, mth(nt, 'MULTIPLY', thread, 0.55))), 1.0), mth(nt, 'MULTIPLY', rgb.outputs['Green'], 0.35))
    a = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'POWER', core, 1.4), mth(nt, 'ADD', 0.2, thread)), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 1.0, rgb.outputs['Red']), strength))
    col = ramp(nt, hot, stops or DAWN)
    glow(nt, col.outputs['Color'], a, 1.5)
    return m, clock


def tube(m, r, h, loc=(0, 0, 0)):
    """An open tube standing on the ground (a cylinder with no caps), `r` wide and `h` tall."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1, depth=1, end_fill_type='NOTHING')
    o = bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.scale = (r, r, h)
    o.location = (loc[0], loc[1], loc[2] + h / 2)
    return o


def column():
    """Aurelan's column: a thread of light comes down from above the frame (frames 0 to 2), swells to its full width as it lands (3 to 7),
    then burns on, its threads running down (8 to 15, a loop); a bright pool at its foot."""
    sc, n = scene('column')
    m, clock = light_mat(strength=1.2)
    pool, pclock = light_mat(threads=False, strength=1.6)
    # (a soft outer sheath, a body with threads, a white-hot core)
    tubes = [(tube(m, 1, 16), k) for k in (1.0, 0.66, 0.38, 0.16)]
    for o, k in tubes:
        tint(o, 0.55 * k, 1.0 - k)
    disc = ball(None, pool, (0, 0, 0.05), (1, 1, 0.08), sub=3)

    def step(i):
        clock.outputs[0].default_value = (i % 8) * 0.25 if i >= 8 else i * 0.25
        pclock.outputs[0].default_value = clock.outputs[0].default_value
        down = clamp(i / 2.5)                                           # (the thread falls: its foot reaches the ground by frame 2)
        wide = 0.12 + 1.18 * ease(seg(i, 2, 7)) + (0.06 * math.sin((i - 8) / 8 * math.tau) if i >= 8 else 0)
        for o, k in tubes:
            h = 16 * down
            o.scale = (wide * k, wide * k, max(0.01, h))
            o.location = (0, 0, 16 - h + h / 2)
        r = 0.2 + 2.0 * ease(seg(i, 2, 7))
        disc.scale = (r, r, 0.08)
        tint(disc, 1 - clamp((i - 1.5) / 2), 0.6)

    render(sc, 'column', n, step)


def ring(m, r, w):
    """A flat ring on the ground: a torus squashed flat, `r` across its middle and `w` thick."""
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.1, major_segments=96, minor_segments=12)
    o = bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.scale = (r, r, 0.15)
    return o


def lightwave():
    """The column's wave: a ring of light racing out from its foot to five tiles and more, a bright front with a softer one behind."""
    sc, n = scene('lightwave')
    m, clock = light_mat(threads=False, strength=1.8)
    made = []

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        for o in made:
            bpy.data.objects.remove(o, do_unlink=True)
        made.clear()
        k = out3(i / (n - 1))
        # (a thin bright front, a wider dimmer band trailing it: each its own ring, its tube kept the same width as it grows)
        for lag, w, burnt, white in ((0.0, 0.12, 0.0, 1.0), (0.07, 0.32, 0.45, 0.3), (0.16, 0.5, 0.75, 0.0)):
            r = 0.4 + 5.6 * max(0.0, k - lag)
            bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=w, major_segments=128, minor_segments=10)
            o = bpy.context.object
            o.data.materials.append(m)
            o.scale = (1, 1, 0.25)
            o.location = (0, 0, 0.04)
            tint(o, clamp(burnt + 0.8 * (i / (n - 1)) ** 2), white)
            made.append(o)

    render(sc, 'lightwave', n, step)


def emblem():
    """The sun on his brow: a small disc kindling white-gold, twelve rays turning out round it, a soft halo."""
    fw, fh, n, lift = PARTS['emblem']
    sc = A.reset(fw, fh, (0, 0, 0))
    cam = sc.camera
    m, clock = light_mat(threads=False)
    hub = A.empty('hub')
    hub.rotation_euler = cam.rotation_euler
    disc = ball(hub, m, (0, 0, 0), (0.35, 0.35, 0.05), sub=3)
    rays = []
    for j in range(12):
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.09, radius2=0.0, depth=1)
        o = bpy.context.object
        o.data.materials.append(m)
        o.parent = hub
        rays.append((o, j / 12 * math.tau, 0.8 + 0.5 * (j % 2)))

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        k = ease(clamp(i / 7))
        disc.scale = (0.08 + 0.35 * k, 0.08 + 0.35 * k, 0.05)
        tint(disc, 0, k)
        for o, a, ln in rays:
            a2 = a + i * 0.06
            L = ln * k * (1 + 0.1 * math.sin(i * 0.9 + a * 3))
            o.scale = (1, 1, max(0.01, L))
            o.location = (math.cos(a2) * (0.4 + L / 2), math.sin(a2) * (0.4 + L / 2), 0.02)
            o.rotation_euler = (0, math.pi / 2, a2)
            tint(o, 1 - k, 0.4)

    render(sc, 'emblem', n, step)


def icewave():
    """Nivra's wave: a frost ring racing out from the slap, small crystals standing up just behind its front, white mist on it."""
    import nivra_parts as N
    sc, n = scene('icewave')
    N.lights(sc)
    ice = N.ice_mat()
    mist, clock = N.mist_mat()
    k = 72
    crystals = []
    for j in range(k):
        o = N.spire(ice, sides=5)
        crystals.append((o, j / k * math.tau + rnd.uniform(-0.04, 0.04), rnd.uniform(0.18, 0.36), rnd.uniform(0.25, 0.6)))
    frost = ring(mist, 1, 0.1)

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        g = out3(i / (n - 1))
        R = 0.4 + 5.4 * g
        frost.scale = (R, R, 0.35)
        frost.location = (0, 0, 0.1)
        tint(frost, clamp(0.05 + 0.6 * g ** 2))
        for o, a, r, h in crystals:
            # (each stands just behind the front, rising as it passes, then crumbling a little at the end)
            rr = R - 0.25 - 0.3 * ((a * 7) % 1)
            hh = h * (0.4 + 0.6 * g) * (1 - 0.4 * seg(i, n - 4, n - 1))
            N.stand(o, math.cos(a) * rr, math.sin(a) * rr, r * (0.6 + 0.4 * g), hh, 0.25 * math.sin(a * 3), 0.25 * math.cos(a * 5), a)
            tint(o, 0.5 * seg(i, n - 4, n - 1))

    render(sc, 'icewave', n, step)


def ice_cluster(N, ice, n=5):
    """A cluster of jagged spires: the tallest in the middle, the others leaning out."""
    out = []
    for j in range(n):
        o = N.spire(ice, sides=rnd.choice((4, 5, 6)))
        a = j / n * math.tau + rnd.uniform(-0.3, 0.3)
        d = 0 if j == 0 else rnd.uniform(0.25, 0.55)
        out.append((o, math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.18, 0.3) * (1.4 if j == 0 else 1), rnd.uniform(1.6, 2.4) * (1.5 if j == 0 else 1), (0.0 if j == 0 else 0.35) * math.sin(a), (0.0 if j == 0 else 0.35) * math.cos(a), a))
    return out


def icewall():
    """A piece of the ring's wall: jagged spires bursting up (frames 0 to 5), standing and glinting (6 to 11)."""
    import nivra_parts as N
    sc, n = scene('icewall')
    N.lights(sc)
    ice = N.ice_mat()
    cl = ice_cluster(N, ice)

    def step(i):
        up = out3(clamp(i / 5))
        for o, x, y, r, h, lx, ly, t in cl:
            N.stand(o, x, y, r, h * up * (1 + 0.04 * math.sin(i * 1.3 + t)), lx, ly, t + 0.03 * i)

    render(sc, 'icewall', n, step)


def iceshatter():
    """The wall breaking: the spires crack apart and are eaten away while shards are thrown up and out and fall; a puff of mist."""
    import nivra_parts as N
    sc, n = scene('iceshatter')
    N.lights(sc)
    ice = N.ice_mat()
    cl = ice_cluster(N, ice)
    bits = N.shards(ice, 26, (1.0, 2.6), (1.5, 3.5), (0.06, 0.16))
    mist, clock = N.mist_mat()
    puffs = [ball(None, mist, sub=3) for _ in range(6)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        g = i / (n - 1)
        for o, x, y, r, h, lx, ly, t in cl:
            N.stand(o, x * (1 + g), y * (1 + g), r, h * (1 - 0.5 * g), lx * (1 + 2 * g), ly * (1 + 2 * g), t)
            tint(o, clamp(g * 1.4))
        for o, vx, vy, vz, sz, sp in bits:
            tt = g * 1.1
            o.location = (vx * tt, vy * tt, 0.8 + vz * tt - 4.5 * tt * tt)
            o.scale = (sz, sz, sz)
            o.rotation_euler = (sp * tt * 3, sp * tt * 2, sp)
            tint(o, clamp((g - 0.6) * 2.5))
            o.hide_render = o.location.z < -0.2
        for j, o in enumerate(puffs):
            a = j / 6 * math.tau
            r = 0.4 + 0.9 * g
            o.location = (math.cos(a) * r, math.sin(a) * r, 0.5 + 0.6 * g)
            o.scale = (0.5 + 0.5 * g,) * 3
            tint(o, clamp(0.2 + g ** 1.5))

    render(sc, 'iceshatter', n, step)


def iceburst():
    """The eruption: a cold white core (frames 0 to 2), spires driven up from the middle out (1 to 6), shards thrown wide, then the spires
    breaking and the mist rolling out (7 to 15)."""
    import nivra_parts as N
    sc, n = scene('iceburst')
    N.lights(sc)
    ice = N.ice_mat()
    core_m, core_clock = light_mat(stops=[(0.2, (0.05, 0.25, 0.7, 1)), (0.45, (0.4, 0.75, 1.0, 1)), (0.7, (0.85, 0.96, 1.0, 1)), (0.9, (1, 1, 1, 1))], threads=False)
    core = ball(None, core_m, (0, 0, 0.8), sub=3)
    spires = []
    for j in range(18):
        o = N.spire(ice, sides=rnd.choice((4, 5, 6)))
        a = rnd.uniform(0, math.tau)
        d = rnd.uniform(0, 1.6) * (0.3 if j < 4 else 1)
        spires.append((o, math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.2, 0.42), rnd.uniform(2.0, 4.2) * (1.3 if j < 4 else 1) * (1 - d / 3), a, d))
    bits = N.shards(ice, 40, (1.5, 3.8), (2.5, 5.5), (0.07, 0.2))
    mist, clock = N.mist_mat()
    puffs = [ball(None, mist, sub=3) for _ in range(10)]

    def step(i):
        core_clock.outputs[0].default_value = clock.outputs[0].default_value = i * 0.3
        c = clamp(1 - i / 4)
        core.scale = (0.4 + 1.6 * (1 - c),) * 3
        tint(core, 1 - c, 1.0)
        core.hide_render = i > 4
        for o, x, y, r, h, a, d in spires:
            up = out3(clamp((i - d * 1.5) / 3))
            brk = seg(i, 8, 15)
            N.stand(o, x * (1 + 0.3 * brk), y * (1 + 0.3 * brk), r, h * up * (1 - 0.3 * brk), 0.25 * d * math.sin(a), 0.25 * d * math.cos(a), a)
            tint(o, clamp(brk * 1.2))
        g = i / (n - 1)
        for o, vx, vy, vz, sz, sp in bits:
            tt = g * 1.3
            o.location = (vx * tt, vy * tt, 0.6 + vz * tt - 5.0 * tt * tt)
            o.scale = (sz,) * 3
            o.rotation_euler = (sp * tt * 3, sp * tt * 2, sp)
            o.hide_render = o.location.z < -0.2
            tint(o, clamp((g - 0.6) * 2.5))
        for j, o in enumerate(puffs):
            a = j / 10 * math.tau
            m = seg(i, 5, 15)
            r = 0.6 + 2.2 * m
            o.location = (math.cos(a) * r, math.sin(a) * r, 0.4 + 0.5 * m)
            o.scale = (0.6 + 0.6 * m,) * 3
            tint(o, 1 if i < 5 else clamp(0.15 + m ** 1.4))

    render(sc, 'iceburst', n, step)


def steam():
    """Cold steam curling up off ice: pale wisps rising slowly and thinning, a loop."""
    import nivra_parts as N
    sc, n = scene('steam')
    m, clock = N.mist_mat(STEAM)
    k = 12
    wisps = [(ball(None, m, sub=3), j / k, rnd.uniform(0.8, 1.2)) for j in range(k)]

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.15
        for o, ph, s in wisps:
            d = (ph + t) % 1.0
            sway = 0.3 * math.sin(d * math.tau + ph * 4)
            o.location = (sway * ACROSS[0], sway * ACROSS[1], 0.2 + 3.8 * d)
            r = s * (0.25 + 0.6 * d)
            o.scale = (r, r, r * 1.3)
            tint(o, 0.2 + 0.8 * d ** 1.2 + 0.5 * (1 - seg(d, 0.0, 0.1)))

    render(sc, 'steam', n, step)


ALL = {'flamejet': flamejet, 'shimmer': shimmer, 'dust': dust, 'smoulder': smoulder, 'column': column, 'lightwave': lightwave, 'emblem': emblem,
       'icewave': icewave, 'icewall': icewall, 'iceshatter': iceshatter, 'iceburst': iceburst, 'steam': steam}

if __name__ == '__main__':
    for key in (os.environ.get('PART') or ','.join(ALL)).split(','):
        ALL[key]()
