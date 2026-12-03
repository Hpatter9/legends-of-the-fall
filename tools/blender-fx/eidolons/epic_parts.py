"""EIDOLON-EPIC's effects, rendered in Blender (docs/notes/eidolon-epic.md): the pieces the six new calls are laid from, over the painted
creatures. Askel's first; the rest follow in the same file.

Run: python3 tools/blender-fx/eidolons/epic_parts.py <out dir>          (PART=flamejet,dust picks some; then epic_finish.py)

  flamejet   Askel's flamethrower: one solid torrent of fire pouring out along the ground from a point at its left end (the mouth), a
             loop; the page turns it to aim and stretches it to reach (seen from the game's camera, running across the screen)
  shimmer    heat haze: faint wavering bands of warm light rising off hot ground, a loop
  dust       a puff of dust kicked up where feet strike or skid, or something lands: billowing out low and thinning away
  smoulder   a thin wisp of smoke curling up off burnt ground, a loop

Each is rendered from the game's camera at 1.5 times the heroes' pixels, see-through, to <out>/<part>/NNN.png (the scene, camera and
looks are askel.py's and parts.py's).
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import askel as A
from askel import ball, clamp, glow, mat, mth, ramp, seg, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(41)

# Each piece: its frame in hero pixels, how many frames, and where the camera looks (tiles above the ground point; for the jet, along it).
PARTS = {
    'flamejet': (448, 176, 16, 0.9),
    'shimmer': (96, 176, 16, 2.3),
    'dust': (176, 104, 14, 0.7),
    'smoulder': (64, 160, 16, 2.0),
}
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


ALL = {'flamejet': flamejet, 'shimmer': shimmer, 'dust': dust, 'smoulder': smoulder}

if __name__ == '__main__':
    for key in (os.environ.get('PART') or ','.join(ALL)).split(','):
        ALL[key]()
