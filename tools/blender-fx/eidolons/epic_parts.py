"""EIDOLON-EPIC's effects, rendered in Blender (docs/notes/eidolon-epic.md): the pieces the six new calls are laid from, over the painted
creatures. Askel's first; the rest follow in the same file.

Run: python3 tools/blender-fx/eidolons/epic_parts.py <out dir>          (PART=flamejet,dust picks some; then epic_finish.py)

  flamejet   Askel's flamethrower: one solid torrent of fire pouring out along the ground from a point at its left end (the mouth), a
             loop; the page turns it to aim and stretches it to reach (seen from the game's camera, running across the screen)
  plume      Askel's howl (EIDOLON-EPIC 3): embers and little tongues of fire rising from his throat in a column, a loop
  indraw     Askel's in-breath (EIDOLON-EPIC 3): embers and wisps of fire drawn in from all round, spiralling into his mouth at the middle, a loop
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
  icesplash  EIDOLON-EPIC 3: the splash as she dives through the ring: a crown of spray and ice shards thrown up and out, a column of
             spray up the middle, frost mist rolling out wide and low
  icefloor   EIDOLON-EPIC 4: on the ground: a sheet of glassy ice over a tile, the sky mirrored in it, freezing on (0 to 3), a glint sweeping
             across it and sparkles twinkling (4 to 11, a loop), melting off (12 to 15)
  steam      cold steam curling up off the ice, a loop
  pylon      Voltara's brass coil-pylon: dropping from above, hammered into the ground, then humming (its last frames a loop)
  arc        an arc of lightning leaping across the frame from side to side, a loop (the page stretches it pylon to pylon)
  bolt       the colossal bolt out of the sky down into her staff: forming, blazing and flickering, gone
  sparks     small sparks crawling along the ground and dying, a loop
  motes      static motes rising off the charged ground, a loop
  discharge  the cage's discharge at its middle: forks of lightning thrown out from a blue-white core
  fern       on the ground: a lightning-fern burn, branching out white-hot, then cooling to a dark scar and fading
  mound      Gorm's mound: the ground heaving up and boulders grinding up out of it into a heap, dust pouring off
  rockring   EIDOLON-EPIC 3: Gorm's gathering: a ring of stones bursting up out of the ground with dust (0 to 5), hanging (6, 7), then flying
             in together and piling into a heap at the middle (8 to 15), where the build strip's first frame takes over
  gpillar    a stone pillar bursting up abruptly, gravel thrown, standing, then sinking back
  gravel     gravel and grit thrown up off a blow and falling
  grit       grit falling through the air, a loop
  crumble    the titan's stones tumbling down into a heap of rubble and settling, dust rolling off
  spot       Vaelkhar's night: a cold spotlight falling on a foe from above, flickering a little, a loop
  chain      a black shadow chain rising out of the ground in coils round a foe (0 to 7), then taut and glowing violet (8 to 11, a loop)
  hookchain  EIDOLON-EPIC 3: Vaelkhar's hooked chain, lying straight across the frame, its barbed hook at the right end (the page stretches
             it from the dark to the foe it latches on to): plain shadow iron (0 to 3, a glint running along it), glowing violet (4 to 7)
  tear       EIDOLON-EPIC 3: on the ground: a rip in the world under a foe, looking into starlit space: tearing open (0 to 3), its stars
             twinkling (4 to 11, a loop), sealing shut (12 to 15)
  darkpuff   a puff of black-violet mist (a chain's snap, the dark's breath)
  eyes       two huge violet eyes opening in the dark (0 to 8) and burning (9 to 11)
  mistring   the roar's ring of dust and black mist blowing outward over the ground
  voidglow   violet light gathering into his throat: motes drawn in to a swelling orb
  blackfire  his breath: a torrent of black fire with violet edges pouring along, a loop
  blackburst a foe bursting in black flame where it stands
  ash        the chains' ash drifting up, a loop
  darkring   on the ground: a scorched black ring, violet embers glowing in it, cooling and fading

Each is rendered from the game's camera at 1.5 times the heroes' pixels, see-through, to <out>/<part>/NNN.png (the scene, camera and
looks are askel.py's and parts.py's).
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import askel as A
from askel import ball, clamp, ease, glow, mat, mth, out3, ramp, seg, sock, value

OUT = sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(41)

# Each piece: its frame in hero pixels, how many frames, and where the camera looks (tiles above the ground point; for the jet, along it).
PARTS = {
    'flamejet': (448, 176, 16, 0.9),
    'plume': (112, 256, 16, 2.9),
    'indraw': (192, 192, 16, 0.6),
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
    'icesplash': (384, 352, 16, 1.8),
    'icefloor': (88, 48, 16, 0.0),
    'steam': (72, 160, 16, 2.0),
    'pylon': (80, 208, 14, 1.9),
    'arc': (256, 64, 8, 0.0),
    'bolt': (160, 560, 10, 8.0),
    'sparks': (96, 56, 10, 0.3),
    'motes': (160, 224, 12, 2.6),
    'discharge': (224, 224, 10, 1.2),
    'fern': (88, 48, 8, 0.0),
    'mound': (224, 176, 14, 1.0),
    'rockring': (352, 272, 16, 1.2),
    'gpillar': (128, 288, 16, 2.4),
    'gravel': (128, 128, 10, 1.0),
    'grit': (128, 192, 12, 2.4),
    'crumble': (224, 224, 16, 1.6),
    'spot': (112, 256, 8, 2.8),
    'chain': (112, 160, 12, 0.9),
    'hookchain': (320, 48, 8, 0.0),
    'tear': (112, 64, 16, 0.0),
    'darkpuff': (128, 96, 10, 0.6),
    'eyes': (256, 112, 12, 0.0),
    'mistring': (480, 272, 12, 0.0),
    'voidglow': (128, 128, 12, 0.0),
    'blackfire': (448, 176, 16, 0.9),
    'blackburst': (160, 192, 12, 1.3),
    'ash': (128, 192, 12, 2.4),
    'darkring': (88, 48, 8, 0.0),
}
VIOLET = [(0.2, (0.05, 0.0, 0.1, 1)), (0.35, (0.25, 0.04, 0.45, 1)), (0.55, (0.55, 0.15, 0.95, 1)), (0.75, (0.8, 0.5, 1.0, 1)), (0.92, (1.0, 0.9, 1.0, 1))]
COLD = [(0.2, (0.2, 0.3, 0.5, 1)), (0.5, (0.6, 0.75, 0.95, 1)), (0.85, (0.92, 0.96, 1.0, 1))]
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


def plume():
    """The howl's plume: little tongues of fire licking up out of his throat (the bottom of the frame) and a column of embers rising off
    them, swaying and thinning as they climb; a loop."""
    sc, n = scene('plume')
    fire, clock = A.fire_mat()
    hot, _ = A.flat_mat((1.0, 0.42, 0.06, 1), 1.3)
    warm, _ = A.flat_mat((0.9, 0.16, 0.02, 1), 1.0)
    tongues = [(ball(None, fire, sub=3), j / 7, rnd.uniform(0.8, 1.2)) for j in range(7)]
    embers = []
    for k in range(44):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(hot if k % 3 == 0 else warm)
        embers.append((o, rnd.uniform(0, 1), rnd.uniform(-0.5, 0.5), rnd.uniform(0, math.tau), rnd.uniform(0.035, 0.07)))

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.3
        for o, ph, s_ in tongues:
            d = (ph + t) % 1.0
            sway = 0.18 * math.sin(d * math.tau + ph * 5)
            o.location = (sway * ACROSS[0], sway * ACROSS[1], 0.2 + 1.6 * d)
            r = s_ * (0.26 - 0.2 * d)
            o.scale = (r, r, r * 2.0)
            tint(o, 0.35 + 0.65 * d, 0.15 * (1 - seg(d, 0.0, 0.3)))
        for o, ph, x, a, r in embers:
            d = (ph + t) % 1.0
            sway = x * (0.4 + d) + 0.3 * math.sin(d * math.tau * 1.5 + a)
            o.location = (sway * ACROSS[0], sway * ACROSS[1], 0.4 + 5.0 * d)
            k_ = r * min(1.0, d / 0.08, (1.0 - d) / 0.35)
            o.scale = (k_, k_, k_)

    render(sc, 'plume', n, step)


def indraw():
    """His in-breath (EIDOLON-EPIC 3, the reverse of the howl's plume): embers and small tongues of fire drawn in from all round, spiralling
    in faster and faster to the middle (his mouth), shrinking and brightening as they go; a loop."""
    sc, n = scene('indraw')
    fire, clock = A.fire_mat()
    hot, _ = A.flat_mat((1.0, 0.42, 0.06, 1), 1.3)
    warm, _ = A.flat_mat((0.9, 0.16, 0.02, 1), 1.0)
    bits = []
    for k in range(48):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(hot if k % 3 == 0 else warm)
        bits.append((o, rnd.uniform(0, 1), rnd.uniform(0, math.tau), rnd.uniform(3.2, 4.2), rnd.uniform(0.045, 0.085), rnd.uniform(-0.6, 0.6)))
    wisps = [(ball(None, fire, sub=3), j / 8, j / 8 * math.tau) for j in range(8)]

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.3
        for o, ph, a0, R, r, z0 in bits:
            d = (ph + t) % 1.0
            rr = R * (1 - d) ** 1.4
            a = a0 + d * math.tau * 1.3
            o.location = (math.cos(a) * rr, math.sin(a) * rr * 0.8, z0 * (1 - d))
            k_ = r * min(1.0, d / 0.1) * (0.6 + 0.6 * d)
            o.scale = (k_, k_, k_)
        for o, ph, a0 in wisps:
            d = (ph + t) % 1.0
            rr = 3.0 * (1 - d) ** 1.3
            a = a0 + d * math.tau
            o.location = (math.cos(a) * rr, math.sin(a) * rr * 0.8, 0)
            s_ = 0.22 * (1 - d) * min(1.0, d / 0.15)
            o.scale = (s_ * 1.4, s_, s_)
            tint(o, 0.3 + 0.5 * (1 - d), 0.6 * d)

    render(sc, 'indraw', n, step)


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


def shiny_ice(sc):
    """EIDOLON-EPIC 3's ice (the owner's "better ice"): glassy and reflective. Deep clear blue where a face looks at the camera, a bright cold
    rim where it turns away, sharp highlights from a sky of bright bands mirrored in its facets, faint veins inside, and a glint: a band
    of white light sweeping across the crystals (its place along them is the returned clock). An object's red is how far it has broken
    away, as `nivra_parts.ice_mat`'s."""
    import nivra_parts as N
    N.lights(sc)
    for o in sc.objects:
        if o.type == 'LIGHT' and o.name.startswith('rim'):
            o.data.energy = 4.5
            o.data.color = (0.45, 0.8, 1.0)
    w = sc.world.node_tree
    for nd in list(w.nodes):
        w.nodes.remove(nd)
    wc = w.nodes.new('ShaderNodeTexCoord')
    wz = w.nodes.new('ShaderNodeSeparateXYZ')
    w.links.new(wc.outputs['Generated'], wz.inputs[0])
    up = mth(w, 'MULTIPLY', mth(w, 'ADD', wz.outputs['Z'], 1.0, False), 0.5)
    sky = ramp(w, up, [(0.0, (0.01, 0.03, 0.08, 1)), (0.5, (0.12, 0.26, 0.5, 1)), (0.56, (0.95, 0.99, 1.0, 1)), (0.6, (0.25, 0.45, 0.75, 1)), (0.8, (0.7, 0.85, 1.0, 1)), (1.0, (0.2, 0.32, 0.6, 1))])
    bgn = w.nodes.new('ShaderNodeBackground')
    bgn.inputs[1].default_value = 1.1
    w.links.new(sky.outputs['Color'], bgn.inputs[0])
    wo = w.nodes.new('ShaderNodeOutputWorld')
    w.links.new(bgn.outputs[0], wo.inputs[0])

    m, nt = mat('shinyice')
    pb = nt.nodes.new('ShaderNodeBsdfPrincipled')
    pb.inputs['Roughness'].default_value = 0.07
    pb.inputs['Metallic'].default_value = 0.7
    pb.inputs['IOR'].default_value = 1.5
    pb.inputs['Coat Weight'].default_value = 1.0
    pb.inputs['Coat Roughness'].default_value = 0.02
    pb.inputs['Specular IOR Level'].default_value = 1.0
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    face = lw.outputs['Facing']
    body = ramp(nt, face, [(0.0, (0.005, 0.06, 0.3, 1)), (0.4, (0.03, 0.3, 0.8, 1)), (0.85, (0.5, 0.85, 1.0, 1))])
    nt.links.new(body.outputs['Color'], pb.inputs['Base Color'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 2.6
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    vein = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 0.05, vor.outputs['Distance']), 10.0)
    rim = mth(nt, 'MULTIPLY', mth(nt, 'POWER', face, 2.6), 1.4, False)
    clock = value(nt, -3.0)
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    nt.links.new(tc.outputs['Object'], dot.inputs[0])
    dot.inputs[1].default_value = (0.55, 0.2, 0.8)
    band = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'MULTIPLY', mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', dot.outputs['Value'], clock, False), None, False), 3.2, False)), 2.0)

    def scale(colour, k):
        v = nt.nodes.new('ShaderNodeVectorMath')
        v.operation = 'SCALE'
        v.inputs[0].default_value = colour
        nt.links.new(sock(k), v.inputs['Scale'])
        return v

    def add(a, b):
        v = nt.nodes.new('ShaderNodeVectorMath')
        v.operation = 'ADD'
        nt.links.new(a.outputs[0], v.inputs[0])
        nt.links.new(b.outputs[0], v.inputs[1])
        return v

    em = add(add(scale((0.55, 0.9, 1.0), rim), scale((0.4, 0.7, 1.0), mth(nt, 'MULTIPLY', vein, 0.35))), scale((1.0, 1.0, 1.0), mth(nt, 'MULTIPLY', band, 2.6, False)))
    nt.links.new(em.outputs[0], pb.inputs['Emission Color'])
    pb.inputs['Emission Strength'].default_value = 1.0
    info = nt.nodes.new('ShaderNodeObjectInfo')
    rgb = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(info.outputs['Color'], rgb.inputs[0])
    eat = nt.nodes.new('ShaderNodeTexNoise')
    eat.inputs['Scale'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], eat.inputs['Vector'])
    keep = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', mth(nt, 'ADD', eat.outputs['Fac'], 0.32, False), mth(nt, 'MULTIPLY', rgb.outputs['Red'], 1.45, False), False), 14.0)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(keep.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(pb.outputs[0], mix.inputs[2])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m, clock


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


def ice_cluster(N, ice, n=5, dense=False):
    """A cluster of jagged spires: the tallest in the middle, the others leaning out. `dense` (EIDOLON-EPIC 4, the owner's "more spikes"):
    eleven, taller, jagged, at many angles."""
    if dense:
        out = []
        for j in range(11):
            o = N.spire(ice, sides=rnd.choice((4, 5, 6)))
            a = j / 11 * math.tau + rnd.uniform(-0.4, 0.4)
            d = 0 if j == 0 else rnd.uniform(0.15, 0.7)
            lean = 0.0 if j == 0 else rnd.uniform(0.15, 0.6)
            out.append((o, math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.14, 0.26) * (1.4 if j == 0 else 1), rnd.uniform(1.8, 3.4) * (1.45 if j == 0 else 1), lean * math.sin(a), lean * math.cos(a), a))
        return out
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
    ice, glint = shiny_ice(sc)
    cl = ice_cluster(N, ice, dense=True)

    def step(i):
        # (the glint sweeps up and across the spires while they stand, frames 6 to 11, and is gone as the loop comes round)
        glint.outputs[0].default_value = -3.0 if i < 6 else -1.3 + (i - 6) * 0.45
        up = out3(clamp(i / 5))
        for o, x, y, r, h, lx, ly, t in cl:
            N.stand(o, x, y, r, h * up * (1 + 0.04 * math.sin(i * 1.3 + t)), lx, ly, t + 0.03 * i)

    render(sc, 'icewall', n, step)


def iceshatter():
    """The wall breaking: the spires crack apart and are eaten away while shards are thrown up and out and fall; a puff of mist."""
    import nivra_parts as N
    sc, n = scene('iceshatter')
    ice, _ = shiny_ice(sc)
    cl = ice_cluster(N, ice, dense=True)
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
    ice, _ = shiny_ice(sc)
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


def icesplash():
    """The dive's splash (EIDOLON-EPIC 3, the owner's "a bigger splash of ice"): a crown of spray and glinting shards thrown up and out from
    the middle and falling back, a column of spray shooting up the middle, and frost mist rolling out wide and low; nothing left by the end."""
    import nivra_parts as N
    sc, n = scene('icesplash')
    ice, glint = shiny_ice(sc)
    spray_m, _ = A.flat_mat((0.8, 0.94, 1.0, 1), 1.6)
    bits = N.shards(ice, 40, (1.0, 3.2), (4.0, 7.0), (0.16, 0.32))
    drops = []
    for k in range(90):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(spray_m)
        a = rnd.uniform(0, math.tau)
        col = k < 22
        drops.append((o, a, rnd.uniform(0.0, 0.5) if col else rnd.uniform(1.2, 3.0), rnd.uniform(6.0, 8.0) if col else rnd.uniform(4.0, 6.0), rnd.uniform(0.09, 0.17), col))
    mist, clock = N.mist_mat()
    puffs = [(ball(None, mist, sub=3), j / 14 * math.tau + rnd.uniform(-0.15, 0.15), rnd.uniform(0.8, 1.2)) for j in range(14)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        glint.outputs[0].default_value = -1.5 + i * 0.25
        g = i / (n - 1)
        tt = g * 1.25
        for o, vx, vy, vz, sz, sp in bits:
            o.location = (vx * tt, vy * tt, 0.4 + vz * tt - 3.6 * tt * tt)
            o.scale = (sz,) * 3
            o.rotation_euler = (sp * tt * 3, sp * tt * 2, sp)
            o.hide_render = o.location.z < -0.1
            tint(o, clamp((g - 0.7) * 3))
        for o, a, sp, up, r, col in drops:
            t2 = g * 1.15
            d = sp * t2
            o.location = (math.cos(a) * d, math.sin(a) * d, 0.3 + up * t2 - 3.4 * t2 * t2)
            k_ = r * (1 - seg(g, 0.75, 1.0))
            o.scale = (k_, k_, k_ * (1.6 if col else 1.0))
            o.hide_render = o.location.z < -0.05 or k_ <= 0.001
        for o, a, s_ in puffs:
            m = out3(seg(g, 0.05, 0.9))
            rr = 0.5 + 3.4 * m
            o.location = (math.cos(a) * rr, math.sin(a) * rr, 0.25 + 0.35 * m)
            o.scale = (s_ * (0.5 + 0.7 * m), s_ * (0.5 + 0.7 * m), s_ * (0.35 + 0.4 * m))
            tint(o, clamp(0.1 + g ** 1.5))

    render(sc, 'icesplash', n, step)


def icefloor():
    """The ice over the ground in Nivra's ring (EIDOLON-EPIC 4, the owner's "shiny and reflective"): drawn flat, seen from the game's camera
    (a patch twice as wide as deep): glassy blue, the sky mirrored in it (pale at its far edge, deep blue at its near), thin white cracks,
    a band of light sweeping across it (frames 4 to 11, a loop: the page starts each tile's loop a little later than the last, so the glint
    travels over the field) and sparkles twinkling on it; freezing on from the middle (0 to 3), melting off wet and dark (12 to 15).
    Made as pictures (no scene: it lies flat under every fighter)."""
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np
    W, H = 352, 192
    r = random.Random(23)
    edge = [1 + 0.12 * math.sin(k / 24 * math.tau * 3 + 0.7) + r.uniform(-0.05, 0.05) for k in range(24)]
    cracks = [[(r.uniform(-0.8, 0.8), r.uniform(-0.8, 0.8)) for _ in range(3)] for _ in range(5)]
    sparks = [(r.uniform(-0.6, 0.6), r.uniform(-0.5, 0.5), r.uniform(0, math.tau)) for _ in range(7)]
    os.makedirs(os.path.join(OUT, 'icefloor'), exist_ok=True)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx, ny = (xx - W / 2) / (W * 0.42), (yy - H / 2) / (H * 0.42)
    for i in range(16):
        grow = out3(clamp((i + 1) / 4)) if i < 4 else 1.0 if i < 12 else 1 - 0.35 * clamp((i - 11) / 4)
        wet = clamp((i - 11) / 4) if i >= 12 else 0.0
        m = Image.new('L', (W, H), 0)
        pts = [(W / 2 + math.cos(k / 24 * math.tau) * W * 0.42 * edge[k] * grow, H / 2 + math.sin(k / 24 * math.tau) * H * 0.42 * edge[k] * grow) for k in range(24)]
        ImageDraw.Draw(m).polygon(pts, fill=255)
        a = np.asarray(m.filter(ImageFilter.GaussianBlur(3)), dtype=np.float32) / 255
        # (the sky in it: pale at the far edge (the top), deep blue at the near, mirrored streaks across)
        sky = np.clip(0.5 - ny * 0.5, 0, 1)
        col = np.dstack([0.18 + 0.6 * sky, 0.42 + 0.48 * sky, 0.78 + 0.22 * sky])
        streak = 0.08 * (np.sin((nx * 3 + ny * 6) * 2.2) > 0.85)
        col += streak[..., None]
        # (the glint: a bright band sweeping across, frames 4 to 11)
        if 4 <= i < 12:
            pos = -1.3 + (i - 4) / 7 * 2.6
            d = np.abs(nx * 0.8 + ny * 0.6 - pos)
            col += (np.clip(1 - d / 0.18, 0, 1) ** 2 * 0.7)[..., None]
        col = col * (1 - 0.45 * wet)
        im = Image.fromarray((np.dstack([np.clip(col, 0, 1), a * (0.88 - 0.4 * wet)]) * 255).astype(np.uint8), 'RGBA')
        d_ = ImageDraw.Draw(im)
        for c in cracks:
            d_.line([(W / 2 + x * W * 0.3 * grow, H / 2 + y * H * 0.3 * grow) for x, y in c], fill=(235, 248, 255, 200), width=2)
        if i < 12:
            for sx, sy, ph in sparks:
                b = 0.5 + 0.5 * math.sin(i * 1.7 + ph)
                if b < 0.45:
                    continue
                x, y, L = W / 2 + sx * W * 0.4 * grow, H / 2 + sy * H * 0.4 * grow, 4 + 7 * b
                d_.line([(x - L, y), (x + L, y)], fill=(255, 255, 255, 255), width=2)
                d_.line([(x, y - L * 0.7), (x, y + L * 0.7)], fill=(255, 255, 255, 255), width=2)
        im.save(os.path.join(OUT, 'icefloor', f'{i:03d}.png'))
    print('done icefloor', flush=True)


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


def brass_mat():
    """Polished brass and copper: warm, metallic, a little worn."""
    m, nt = mat('brass')
    pb = nt.nodes.new('ShaderNodeBsdfPrincipled')
    pb.inputs['Base Color'].default_value = (0.78, 0.45, 0.18, 1)
    pb.inputs['Metallic'].default_value = 0.95
    pb.inputs['Roughness'].default_value = 0.32
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(pb.outputs[0], out.inputs['Surface'])
    return m


def warm_lights(sc):
    """A warm sun from the upper left and a cool fill, for metal and stone."""
    import gorm_parts as G
    G.lights(sc)


def pylon():
    """A coil-pylon: a brass post wound with copper coils, a glass ball on top. It drops out of the sky (frames 0 to 3), is driven into the
    ground (4, the post shuddering, 5), then hums: blue light flickering in the ball and along the coils (6 to 13, a loop)."""
    import voltara_parts as V
    sc, n = scene('pylon')
    warm_lights(sc)
    brass = brass_mat()
    hum, clock = light_mat(stops=[(0.2, (0.1, 0.2, 0.7, 1)), (0.45, (0.4, 0.75, 1.0, 1)), (0.75, (0.9, 0.97, 1.0, 1)), (0.95, (1, 1, 1, 1))], threads=False, strength=1.4)
    root = A.empty('pylon')
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.09, depth=2.6)
    post = bpy.context.object
    post.data.materials.append(brass)
    post.parent = root
    post.location = (0, 0, 1.3)
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.3, radius2=0.1, depth=0.35)
    foot = bpy.context.object
    foot.data.materials.append(brass)
    foot.parent = root
    foot.location = (0, 0, 0.17)
    coils = []
    for j in range(5):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.2 - 0.015 * j, minor_radius=0.035, major_segments=24, minor_segments=8)
        o = bpy.context.object
        o.data.materials.append(brass)
        o.parent = root
        o.location = (0, 0, 1.0 + 0.28 * j)
        coils.append(o)
    ballo = ball(root, hum, (0, 0, 2.75), (0.2, 0.2, 0.2), sub=3)
    glowc = [ball(root, hum, (0, 0, 1.0 + 0.28 * j), (0.24, 0.24, 0.05), sub=2) for j in range(5)]

    def step(i):
        clock.outputs[0].default_value = i * 0.4
        fall = clamp(1 - i / 4)
        root.location = (0, 0, 6.0 * fall ** 2 - (0.12 if i == 4 else 0.04 if i == 5 else 0))
        on = 0.0 if i < 5 else 0.55 + 0.45 * abs(math.sin(i * 1.9))
        tint(ballo, 1 - on, on)
        for j, o in enumerate(glowc):
            f = 0.0 if i < 6 else 0.35 * abs(math.sin(i * 1.3 + j))
            tint(o, 1 - f, 0.5)

    render(sc, 'pylon', n, step)


def arc():
    """An arc leaping across the frame: a jagged strand from the left edge to the right, a thinner one beside it, new kinks each frame."""
    import voltara_parts as V
    fw, fh, n, lift = PARTS['arc']
    sc = A.reset(fw, fh, (0, 0, 0))
    m = V.bolt_mat()
    bolts = [V.Bolt(m, 22) for _ in range(3)]
    r = random.Random(5)
    L = fw / A.PX

    def step(i):
        bolts[0].draw(r, -L / 2, 0, L / 2, 0, 0.07, 0.28)
        bolts[1].draw(r, -L / 2, 0.05, L / 2, -0.05, 0.03, 0.4, 0.0, 0.3)
        if i % 2:
            bolts[2].draw(r, -L * 0.2, 0, L * 0.15, -0.3, 0.025, 0.25, 0.0, 0.5)
        else:
            bolts[2].hide()

    render(sc, 'arc', n, step)


def bolt():
    """The colossal bolt: a fork of light from the top of the frame down to the ground point, forming (0 to 1), blazing and flickering
    with its forks (2 to 6), thinning away (7 to 9)."""
    import voltara_parts as V
    sc, n = scene('bolt')
    m = V.bolt_mat()
    bolts = [V.Bolt(m, 26) for _ in range(5)]
    r = random.Random(9)
    halo, clock = light_mat(stops=[(0.2, (0.1, 0.2, 0.7, 1)), (0.5, (0.5, 0.8, 1.0, 1)), (0.9, (1, 1, 1, 1))], threads=False, strength=1.2)
    foot = ball(None, halo, (0, 0, 0.1), (1, 1, 0.2), sub=3)

    def step(i):
        clock.outputs[0].default_value = i * 0.4
        top = 17.0
        if i < 2:
            # (it forms from the sky down)
            V.strike(r, bolts, 0.0, top, 0.22, 0.6, forks=1, fade=0.3)
            for b in bolts:
                for v in b.ob.data.vertices:
                    if v.co.z < top * (1 - (i + 1) / 2.2):
                        v.co.z = top * (1 - (i + 1) / 2.2)
                b.ob.data.update()
        else:
            fade = clamp((i - 6) / 3.5)
            V.strike(r, bolts, 0.0, top, 0.34 * (1 - 0.6 * fade), 0.7, forks=4 if i < 7 else 2, fade=fade)
        # (the strike's foot: a small hot spot, no disc)
        on = 1.0 if 2 <= i <= 6 else 0.0
        foot.scale = (0.18 * on + 0.01, 0.18 * on + 0.01, 0.08)
        tint(foot, 1 - on, 0.8)

    render(sc, 'bolt', n, step)


def sparks():
    """Little sparks crawling along the ground and dying: short jagged strands near the ground, a few at a time, a loop."""
    import voltara_parts as V
    sc, n = scene('sparks')
    m = V.bolt_mat()
    bolts = [V.Bolt(m, 6) for _ in range(5)]
    r = random.Random(13)
    places = [(r.uniform(-1.2, 1.2), r.uniform(0, n)) for _ in bolts]

    def step(i):
        for b, (a, ph) in zip(bolts, places):
            life = ((i - ph) % n) / n
            if life > 0.45:
                b.hide()
                continue
            x = a + life * 1.4
            b.draw(r, x, 0.08, x + r.uniform(0.35, 0.7), 0.05 + r.uniform(-0.05, 0.15), 0.055, 0.12, 0.0, life * 1.6)

    render(sc, 'sparks', n, step)


def motes():
    """Static motes rising off charged ground: small blue-white points drifting up, flickering, a loop."""
    sc, n = scene('motes')
    em, _ = A.flat_mat((0.55, 0.8, 1.0, 1), 2.4)
    hot, _ = A.flat_mat((0.95, 0.98, 1.0, 1), 3.0)
    bits = [(ball(None, hot if k % 3 == 0 else em, sub=1, smooth=False), rnd.uniform(-2.0, 2.0), rnd.uniform(0, 5.5), rnd.uniform(0, math.tau), rnd.uniform(0.025, 0.05)) for k in range(36)]

    def step(i):
        t = i / n
        for o, x, z0, ph, r in bits:
            z = (z0 + 5.5 * t) % 5.5
            sway = 0.15 * math.sin(math.tau * t * 2 + ph)
            o.location = ((x + sway) * ACROSS[0], (x + sway) * ACROSS[1], z)
            k = r * min(1.0, z / 0.5, (5.5 - z) / 0.8) * (0.6 + 0.4 * abs(math.sin(i * 2.1 + ph)))
            o.scale = (k, k, k)

    render(sc, 'motes', n, step)


def discharge():
    """The cage's discharge: a blue-white core flares and forks of lightning are thrown out from it every way, then thin away."""
    import voltara_parts as V
    sc, n = scene('discharge')
    m = V.bolt_mat()
    bolts = [V.Bolt(m, 12) for _ in range(9)]
    r = random.Random(21)
    core_m, clock = light_mat(stops=[(0.2, (0.1, 0.2, 0.7, 1)), (0.5, (0.5, 0.8, 1.0, 1)), (0.85, (1, 1, 1, 1))], threads=False, strength=1.8)
    core = ball(None, core_m, (0, 0, 1.2), sub=3)

    def step(i):
        clock.outputs[0].default_value = i * 0.4
        g = i / (n - 1)
        core.scale = ((0.1 + 0.18 * clamp(i / 2)) * (1 - 0.8 * g),) * 3
        tint(core, clamp(g * 1.3), 1.0)
        for j, b in enumerate(bolts):
            a = j / len(bolts) * math.tau + r.uniform(-0.2, 0.2)
            ln = (1.4 + 2.4 * clamp(i / 3)) * r.uniform(0.75, 1.1)
            b.draw(r, 0, 1.2, math.cos(a) * ln, 1.2 + math.sin(a) * ln * 0.8, 0.16 * (1 - 0.6 * g), 0.4, 0.0, clamp(g * 1.1))

    render(sc, 'discharge', n, step)


def fern_image(path, size=256, seed=3):
    """A lightning-fern (a Lichtenberg figure): white branches out from the middle, drawn into a picture once."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(im)
    r = random.Random(seed)

    def branch(x, y, a, ln, w, depth):
        if depth > 6 or ln < 3:
            return
        for _ in range(r.randint(3, 6)):
            nx, ny = x + math.cos(a) * ln / 4, y + math.sin(a) * ln / 4
            d.line((x, y, nx, ny), fill=255, width=max(1, int(w)))
            x, y, a = nx, ny, a + r.uniform(-0.5, 0.5)
            if r.random() < 0.45:
                branch(x, y, a + r.choice((-1, 1)) * r.uniform(0.4, 1.0), ln * 0.6, w * 0.7, depth + 1)
        branch(x, y, a, ln * 0.7, w * 0.8, depth + 1)

    for k in range(7):
        branch(size / 2, size / 2, k / 7 * math.tau + r.uniform(-0.2, 0.2), size * 0.42, 4, 0)
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    im.save(path)


def fern():
    """On the ground: a lightning-fern burn, its branches white-hot (frames 0 to 2), cooling through orange to a dark scar (3 to 5), fading
    (6, 7)."""
    sc, n = scene('fern')
    path = os.path.join(OUT, 'fern-mask.png')
    fern_image(path)
    m, nt = mat('fern')
    img = A.image_node(nt, path)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    heat = value(nt)
    fade = value(nt)
    lit = mth(nt, 'MULTIPLY', img.outputs['Color'], heat)
    col = ramp(nt, lit, [(0.0, (0.05, 0.03, 0.03, 1)), (0.3, (0.45, 0.12, 0.02, 1)), (0.6, (1.0, 0.55, 0.15, 1)), (0.85, (0.85, 0.92, 1.0, 1)), (1.0, (1, 1, 1, 1))])
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', img.outputs['Color'], 2.5), fade)
    glow(nt, col.outputs['Color'], alpha, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=2.6)
    o = bpy.context.object
    o.data.materials.append(m)

    def step(i):
        heat.outputs[0].default_value = 1.0 if i < 2 else max(0.0, 1.0 - (i - 1) * 0.3)
        fade.outputs[0].default_value = 1.0 if i < 6 else 1.0 - (i - 5) * 0.4

    render(sc, 'fern', n, step)


def gorm_rock():
    import gorm_parts as G
    return G, G.rock_mat()


def mound():
    """The ground heaving: a low heap rising, boulders grinding up out of it one after another into a pile, dust pouring off."""
    sc, n = scene('mound')
    G, rock = gorm_rock()
    G.lights(sc)
    dust, clock = dust_mat()
    stones = []
    for j in range(14):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(rock)
        for v in o.data.vertices:
            v.co *= rnd.uniform(0.75, 1.15)
        a = rnd.uniform(0, math.tau)
        d = rnd.uniform(0, 0.9) * (1 - j / 18)
        stones.append((o, math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.3, 0.55) * (1.3 - j / 20), 0.2 + j * 0.09, j / 14 * 0.75))
    puffs = [ball(None, dust, sub=3) for _ in range(8)]

    def step(i):
        clock.outputs[0].default_value = i * 0.25
        g = i / (n - 1)
        for o, x, y, r, z, lag in stones:
            up = out3(clamp((g - lag) / 0.25))
            o.scale = (r, r, r * 0.8)
            o.location = (x, y, -r + (z + r) * up)
            G.heat(o, 0.0 if up > 0 else 1.0, 0.3 * (1 - up))
        for j, o in enumerate(puffs):
            a = j / 8 * math.tau
            k = seg(g, 0.1, 1.0)
            o.location = (math.cos(a) * (0.6 + 0.9 * k), math.sin(a) * (0.6 + 0.9 * k), 0.2 + 0.4 * k)
            o.scale = (0.45 + 0.35 * k,) * 3
            tint(o, 1.0 if g < 0.1 else clamp(0.2 + 0.7 * k ** 1.5))

    render(sc, 'mound', n, step)


def rockring():
    """Gorm's gathering (EIDOLON-EPIC 3): the owner's "rocks pop up out of the earth first, a ring of stones bursting up with dust, then they
    fly together and gather into Gorm". Twelve boulders burst up in a ring (0 to 5), hang turning (6, 7), and fly in to pile into a heap
    at the middle (8 to 15), each shrinking into the pile's place as the painted build strip's heap takes over."""
    sc, n = scene('rockring')
    G, rock = gorm_rock()
    G.lights(sc)
    dust, clock = dust_mat()
    stones = []
    for j in range(12):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(rock)
        for v in o.data.vertices:
            v.co *= rnd.uniform(0.75, 1.15)
        a = j / 12 * math.tau + rnd.uniform(-0.12, 0.12)
        # (its place in the heap at the middle: a low mound of stones, the bigger ones low)
        pa = rnd.uniform(0, math.tau)
        pd = rnd.uniform(0.2, 1.0) * (1 - j / 20)
        heap = (math.cos(pa) * pd, math.sin(pa) * pd, 0.3 + 0.2 * (j % 4) + (0.5 if j > 8 else 0))
        stones.append((o, a, rnd.uniform(2.0, 2.5), rnd.uniform(0.32, 0.5), rnd.uniform(0.9, 1.6), rnd.uniform(0, 0.12), rnd.uniform(0, math.tau), heap))
    puffs = []
    for j in range(16):
        a = j / 16 * math.tau
        puffs.append((ball(None, dust, sub=3), a, rnd.uniform(0.85, 1.2)))

    def step(i):
        clock.outputs[0].default_value = i * 0.25
        for o, a, d, r, h, lag, spin, heap in stones:
            up = out3(clamp((i - lag * 10) / 4))
            fly = ease(clamp((i - 8) / 6))
            x0, y0, z0 = math.cos(a) * d, math.sin(a) * d, -r + (r + h) * up
            # (an arc in: up a little, then down onto its place in the heap)
            o.location = (x0 + (heap[0] - x0) * fly, y0 + (heap[1] - y0) * fly, z0 + (heap[2] - z0) * fly + 0.9 * math.sin(math.pi * fly))
            k_ = r * (1 - 0.05 * fly)
            o.scale = (k_, k_, k_ * 0.85)
            o.rotation_euler = (spin + min(i, 14) * 0.25, spin * 0.5 + min(i, 14) * 0.18, spin)
            G.heat(o, 0.0, 0.25 * up)
        for o, a, s_ in puffs:
            k_ = seg(i, 0, 9)
            rr = 2.2 + 0.9 * k_
            o.location = (math.cos(a) * rr, math.sin(a) * rr, 0.2 + 0.5 * k_)
            o.scale = (s_ * (0.4 + 0.45 * k_),) * 3
            tint(o, 1.0 if i < 1 else clamp(0.15 + 0.85 * seg(i, 2, 15) ** 1.3))

    render(sc, 'rockring', n, step)


def gpillar():
    """A stone pillar: bursting up out of the ground in two frames (0, 1), gravel thrown (to 6), standing (to 9), sinking back (10 to 15)."""
    sc, n = scene('gpillar')
    G, rock = gorm_rock()
    G.lights(sc)
    col = G.slab(rock, 0.55)
    cap = G.slab(rock, 0.3)
    bits = G.rocks(rock, 12, (0.6, 1.6), (2.0, 4.0), (0.06, 0.14))
    dust, clock = dust_mat()
    puffs = [ball(None, dust, sub=3) for _ in range(6)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        up = 1.0 if 1 <= i <= 9 else (0.55 if i == 0 else 1 - ease(seg(i, 9, 15)))
        h = 3.4 * up
        col.scale = (0.55, 0.5, max(0.01, h))
        col.location = (0, 0, h / 2)
        col.rotation_euler = (0.06, -0.05, 0.4)
        cap.scale = (0.42, 0.38, max(0.01, 0.6 * up))
        cap.location = (0.05, 0.0, h + 0.3 * up)
        cap.rotation_euler = (0.1, 0.12, 0.7)
        G.heat(col, 0.0, 0.5 * clamp(1 - i / 5))
        G.heat(cap, 0.0, 0.5 * clamp(1 - i / 5))
        tt = i / 6
        for o, vx, vy, vz, sz, sp in bits:
            o.location = (vx * tt, vy * tt, 0.4 + vz * tt - 5.0 * tt * tt)
            o.scale = (sz,) * 3
            o.rotation_euler = (sp * tt * 4, sp * tt * 3, sp)
            o.hide_render = i > 6 or o.location.z < -0.1
        for j, o in enumerate(puffs):
            a = j / 6 * math.tau
            k = seg(i, 0, 8) if i < 10 else seg(i, 9, 15)
            o.location = (math.cos(a) * (0.5 + 0.8 * k), math.sin(a) * (0.5 + 0.8 * k), 0.2 + 0.3 * k)
            o.scale = (0.35 + 0.3 * k,) * 3
            tint(o, clamp(0.25 + 0.75 * k ** 1.3))

    render(sc, 'gpillar', n, step)


def gravel():
    """Gravel and grit thrown up off a blow, falling back, a little dust."""
    sc, n = scene('gravel')
    G, rock = gorm_rock()
    G.lights(sc)
    bits = G.rocks(rock, 18, (0.4, 1.4), (2.0, 4.5), (0.04, 0.11))

    def step(i):
        tt = i / (n - 1) * 1.1
        for o, vx, vy, vz, sz, sp in bits:
            o.location = (vx * tt, vy * tt, 0.2 + vz * tt - 6.0 * tt * tt)
            o.scale = (sz,) * 3
            o.rotation_euler = (sp * tt * 4, sp * tt * 3, sp)
            o.hide_render = o.location.z < -0.05

    render(sc, 'gravel', n, step)


def grit():
    """Grit falling through the air: small stones and dust specks dropping, a loop."""
    sc, n = scene('grit')
    G, rock = gorm_rock()
    G.lights(sc)
    bits = []
    for k in range(30):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object
        o.data.materials.append(rock)
        o.color = (0, 0, 0, 1)                                              # (whole: the rock's red is how far it has crumbled)
        bits.append((o, rnd.uniform(-1.8, 1.8), rnd.uniform(0, 5.5), rnd.uniform(0.06, 0.12), rnd.choice((1, 1, 2))))

    def step(i):
        t = i / n
        for o, x, z0, r, turns in bits:
            z = (z0 - 5.5 * t * turns) % 5.5
            o.location = (x * ACROSS[0], x * ACROSS[1], z)
            k = r * min(1.0, z / 0.4, (5.5 - z) / 0.4)
            o.scale = (k, k, k)

    render(sc, 'grit', n, step)


def crumble():
    """The titan crumbling: his stones tumbling down from where they stood into a heap of rubble, bouncing and settling, dust rolling
    out from the foot of it."""
    sc, n = scene('crumble')
    G, rock = gorm_rock()
    G.lights(sc)
    dust, clock = dust_mat()
    stones = []
    for j in range(16):
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.object
        o.data.materials.append(rock)
        for v in o.data.vertices:
            v.co *= rnd.uniform(0.8, 1.1)
        o.color = (0, 0, 0, 1)
        a = rnd.uniform(0, math.tau)
        stones.append((o, rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), 0.6 + j * 0.22, math.cos(a) * rnd.uniform(0.3, 1.1), math.sin(a) * rnd.uniform(0.3, 1.1), rnd.uniform(0.28, 0.48), j / 16 * 0.35))
    puffs = [ball(None, dust, sub=3) for _ in range(10)]

    def step(i):
        clock.outputs[0].default_value = i * 0.25
        g = i / (n - 1)
        for o, x, y, z0, hx, hy, sz, lag in stones:
            k = ease(clamp((g - lag) / 0.45))
            zr = sz * 0.5 + 0.25 * (1 - abs(hx))
            o.location = (x + (hx - x) * k, y + (hy - y) * k, z0 + (zr - z0) * k)
            o.scale = (sz, sz * 0.9, sz * 0.8)
            o.rotation_euler = (k * 1.3 + lag * 5, k * 0.8, lag * 9)
        for j, o in enumerate(puffs):
            a = j / 10 * math.tau
            m = seg(g, 0.2, 1.0)
            o.location = (math.cos(a) * (0.6 + 1.4 * m), math.sin(a) * (0.6 + 1.4 * m), 0.25 + 0.5 * m)
            o.scale = (0.5 + 0.4 * m,) * 3
            tint(o, 1.0 if g < 0.2 else clamp(0.15 + 0.8 * m ** 1.4))

    render(sc, 'crumble', n, step)


def dark_fire_mat():
    """Black fire: Askel's flame turned inside out, black at its heart with violet at its edges and tips."""
    m, clock = A.fire_mat()
    r = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB')
    cols = [(0.02, 0.0, 0.04, 1), (0.04, 0.0, 0.08, 1), (0.25, 0.04, 0.45, 1), (0.6, 0.2, 1.0, 1), (0.92, 0.75, 1.0, 1)]
    for e, c in zip(r.color_ramp.elements, cols):
        e.color = c
    return m, clock


def spot():
    """A cold spotlight: a soft cone of pale light from high above down onto a pool on the ground, a little flicker, a loop."""
    sc, n = scene('spot')
    m, clock = light_mat(stops=COLD, threads=False, strength=0.7)
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.62, radius2=0.12, depth=5.6, end_fill_type='NOTHING')
    cone = bpy.context.object
    cone.data.materials.append(m)
    for p_ in cone.data.polygons:
        p_.use_smooth = True
    cone.location = (0, 0, 2.8)
    pool, pc = light_mat(stops=COLD, threads=False, strength=1.1)
    disc = ball(None, pool, (0, 0, 0.03), (0.6, 0.6, 0.04), sub=3)

    def step(i):
        clock.outputs[0].default_value = pc.outputs[0].default_value = i * 0.3
        f = 0.15 + 0.1 * math.sin(i / n * math.tau)
        tint(cone, f, 0.2)
        tint(disc, f * 0.6, 0.4)

    render(sc, 'spot', n, step)


def chain_mat():
    """Shadow iron: near-black, a dull violet sheen, and a violet glow in it as it goes taut (an object's green)."""
    m, nt = mat('chain')
    pb = nt.nodes.new('ShaderNodeBsdfPrincipled')
    pb.inputs['Base Color'].default_value = (0.03, 0.02, 0.05, 1)
    pb.inputs['Metallic'].default_value = 0.8
    pb.inputs['Roughness'].default_value = 0.4
    info = nt.nodes.new('ShaderNodeObjectInfo')
    rgb = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(info.outputs['Color'], rgb.inputs[0])
    pb.inputs['Emission Color'].default_value = (0.6, 0.2, 1.0, 1)
    nt.links.new(mth(nt, 'MULTIPLY', rgb.outputs['Green'], 3.0, False).outputs[0], pb.inputs['Emission Strength'])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(pb.outputs[0], out.inputs['Surface'])
    return m


def chain():
    """A shadow chain: links coiling up out of the ground round where a foe stands (frames 0 to 7, link by link), then drawn taut and
    glowing violet (8 to 11, a loop)."""
    sc, n = scene('chain')
    import gorm_parts as G
    G.lights(sc)
    m = chain_mat()
    links = []
    k = 30
    for j in range(k):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.022, major_segments=12, minor_segments=6)
        o = bpy.context.object
        o.data.materials.append(m)
        a = j * 0.55
        links.append((o, a, j / k))
    for o, a, h in links:
        o.location = (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.05 + h * 1.5)
        o.rotation_euler = (math.pi / 2 * (1 if int(a / 0.55) % 2 else 0), 0, a + math.pi / 2)

    def step(i):
        up = clamp((i + 1) / 8)
        taut = i >= 8
        for o, a, h in links:
            o.hide_render = h > up
            r = 0.42 if not taut else 0.34
            o.location = (math.cos(a) * r, math.sin(a) * r, 0.05 + h * 1.5 * (0.95 if taut else 1))
            o.color = (0, (0.6 + 0.4 * math.sin(i * 1.7 + a)) if taut else 0.05, 0, 1)

    render(sc, 'chain', n, step)


def hookchain():
    """Vaelkhar's hooked chain (EIDOLON-EPIC 3): a straight run of shadow-iron links across the frame, a barbed hook at its right end. Frames 0
    to 3: plain, a glint of light running down it; 4 to 7: glowing violet as he draws breath, pulsing."""
    fw, fh, n, lift = PARTS['hookchain']
    L = fw / A.PX * 0.95
    sc = A.reset(fw, fh, (0, 0, 0.4))
    m = chain_mat()
    root = A.empty('chain')
    root.rotation_euler = (0, 0, math.atan2(ACROSS[1], ACROSS[0]))
    root.location = (-ACROSS[0] * L / 2, -ACROSS[1] * L / 2, 0.4)
    links = []
    step_ = 0.34
    k = int((L - 0.6) / step_)
    for j in range(k):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.055, major_segments=12, minor_segments=6)
        o = bpy.context.object
        o.data.materials.append(m)
        o.parent = root
        o.location = (j * step_, 0, 0)
        o.scale = (1.0, 0.62, 1.0)
        o.rotation_euler = (math.pi / 2 if j % 2 else 0, 0, 0)
        links.append(o)
    # (the hook: a curved barb, a cone bent back on itself, and a spike)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.12, radius2=0.0, depth=0.55)
    barb = bpy.context.object
    barb.data.materials.append(m)
    barb.parent = root
    barb.location = (k * step_ + 0.25, 0, 0.0)
    barb.rotation_euler = (0, math.pi / 2, 0)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.08, radius2=0.0, depth=0.4)
    hook = bpy.context.object
    hook.data.materials.append(m)
    hook.parent = root
    hook.location = (k * step_ + 0.2, 0, -0.2)
    hook.rotation_euler = (0, -math.pi * 0.75, 0)
    parts = links + [barb, hook]

    def step(i):
        for j, o in enumerate(parts):
            if i < 4:
                # (a glint running down the chain to the hook)
                g = max(0.0, 1 - abs(j - (i + 0.5) * len(parts) / 4) / 2.5)
                o.color = (0, 0.25 * g, 0, 1)
            else:
                o.color = (0, 0.22 + 0.14 * math.sin((i - 4) / 4 * math.tau + j * 0.6), 0, 1)

    render(sc, 'hookchain', n, step)


def tear_image(path, open_, t, seed=11, size=256):
    """A rip in the world, seen from above: a jagged slit `open_` (0 to 1) wide, deep space in it (a dark violet-blue nebula, stars that
    twinkle with `t`), a violet rim of light at its torn edge."""
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np
    r = random.Random(seed)
    w = size
    # (the torn edge: an ellipse whose radius wanders, wider across than deep)
    pts = []
    for k in range(48):
        a = k / 48 * math.tau
        jag = 1 + 0.22 * math.sin(a * 5 + 1.3) + 0.12 * math.sin(a * 11 + 0.4) + r.uniform(-0.08, 0.08)
        pts.append((w / 2 + math.cos(a) * w * 0.42 * jag * open_, w / 2 + math.sin(a) * w * 0.28 * jag * open_ ** 0.8))
    mask = Image.new('L', (w, w), 0)
    if open_ > 0.01:
        ImageDraw.Draw(mask).polygon(pts, fill=255)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255
    rim = np.asarray(mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3)), dtype=np.float32) / 255 - m
    rim = np.clip(rim * 1.6, 0, 1)
    yy, xx = np.mgrid[0:w, 0:w].astype(np.float32) / w
    neb = 0.5 + 0.25 * np.sin(xx * 13 + yy * 7 + 1.7) * np.sin(yy * 17 - xx * 5) + 0.25 * np.sin(xx * 29 - yy * 23 + 0.5)
    col = np.zeros((w, w, 3), np.float32)
    col[..., 0] = 0.03 + 0.16 * neb ** 2
    col[..., 1] = 0.02 + 0.05 * neb
    col[..., 2] = 0.08 + 0.25 * neb ** 1.5
    stars = random.Random(seed + 1)
    for _ in range(26):
        sx, sy = stars.randrange(w), stars.randrange(w)
        b = 0.5 + 0.5 * math.sin(t * 2.4 + stars.uniform(0, math.tau))
        rr = 3 if stars.random() < 0.7 else 5
        col[max(0, sy - rr):sy + rr + 1, max(0, sx - rr):sx + rr + 1] = np.maximum(col[max(0, sy - rr):sy + rr + 1, max(0, sx - rr):sx + rr + 1], 0.55 + 0.45 * b)
    col = col * m[..., None] + np.array([0.75, 0.35, 1.0], np.float32) * rim[..., None]
    a = np.clip(m + rim, 0, 1)
    Image.fromarray((np.dstack([np.clip(col, 0, 1), a]) * 255).astype(np.uint8), 'RGBA').save(path)


def tear():
    """The rip under a foe (EIDOLON-EPIC 3): a flat plane on the ground showing `tear_image`, tearing open, twinkling, sealing."""
    sc, n = scene('tear')
    m, nt = mat('tear')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    img = nt.nodes.new('ShaderNodeTexImage')
    img.extension = 'CLIP'
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    glow(nt, img.outputs['Color'], img.outputs['Alpha'], 1.0)
    bpy.ops.mesh.primitive_plane_add(size=3.0)
    o = bpy.context.object
    o.data.materials.append(m)
    o.rotation_euler = (0, 0, math.atan2(ACROSS[1], ACROSS[0]))

    def step(i):
        open_ = out3(clamp((i + 1) / 4)) if i < 4 else 1.0 if i < 12 else 1 - ease(clamp((i - 11) / 4))
        path = os.path.join(OUT, f'tear-{i:02d}.png')
        tear_image(path, open_, i * 0.9)
        if img.image:
            bpy.data.images.remove(img.image)
        img.image = bpy.data.images.load(path)

    render(sc, 'tear', n, step)


def darkpuff():
    """A puff of black-violet mist: billowing out low and thinning."""
    sc, n = scene('darkpuff')
    m, clock = dust_mat(dark=(0.02, 0.0, 0.04), light=(0.32, 0.12, 0.45))
    puffs = [(ball(None, m, sub=3), math.cos(j / 9 * math.tau), math.sin(j / 9 * math.tau), rnd.uniform(0.7, 1.2)) for j in range(9)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        g = i / (n - 1)
        out = 1 - (1 - g) ** 2.2
        for o, cx, cy, s_ in puffs:
            o.location = (cx * (0.2 + 1.1 * out), cy * (0.2 + 1.1 * out), 0.25 + 0.4 * out)
            o.scale = (s_ * (0.25 + 0.4 * out),) * 3
            tint(o, 0.1 + 0.9 * g ** 1.5)

    render(sc, 'darkpuff', n, step)


def eyes():
    """Two huge eyes opening in the dark: violet slits widening into burning almond eyes with slit pupils, a soft halo round each."""
    fw, fh, n, lift = PARTS['eyes']
    sc = A.reset(fw, fh, (0, 0, 0))
    cam = sc.camera
    hub = A.empty('eyes')
    hub.rotation_euler = cam.rotation_euler
    iris, clock = light_mat(stops=VIOLET, threads=False, strength=2.0)
    halo, hc = light_mat(stops=VIOLET, threads=False, strength=0.6)
    pupil_m, _ = A.flat_mat((0.0, 0.0, 0.0, 1), 0.0)
    parts = []
    for side in (-1, 1):
        e = ball(hub, iris, (side * 1.6, 0, 0), (0.95, 0.4, 0.05), sub=3)
        h = ball(hub, halo, (side * 1.6, 0, -0.1), (1.4, 0.75, 0.05), sub=3)
        p_ = ball(hub, pupil_m, (side * 1.6, 0, 0.08), (0.09, 0.34, 0.03), sub=2)
        parts.append((e, h, p_))

    def step(i):
        clock.outputs[0].default_value = hc.outputs[0].default_value = i * 0.3
        o = ease(clamp(i / 8))
        for e, h, p_ in parts:
            e.scale = (0.95, 0.02 + 0.38 * o, 0.05)
            h.scale = (1.4, 0.1 + 0.65 * o, 0.05)
            p_.scale = (0.09, 0.01 + 0.33 * o, 0.03)
            tint(e, 0, 0.3 + 0.3 * o)
            tint(h, 0.5 - 0.3 * o, 0)

    render(sc, 'eyes', n, step)


def mistring():
    """The roar's ring: dust and black mist blown outward over the ground from under him, thinning as it spreads."""
    sc, n = scene('mistring')
    m, clock = dust_mat(dark=(0.03, 0.01, 0.05), light=(0.35, 0.25, 0.4))
    k = 28
    puffs = [(ball(None, m, sub=2), j / k * math.tau, rnd.uniform(0.8, 1.2)) for j in range(k)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        g = out3(i / (n - 1))
        R = 0.6 + 5.0 * g
        for o, a, s_ in puffs:
            o.location = (math.cos(a) * R, math.sin(a) * R, 0.25 + 0.3 * g)
            o.scale = (s_ * (0.35 + 0.35 * g),) * 3
            tint(o, 0.1 + 0.85 * (i / (n - 1)) ** 1.5)

    render(sc, 'mistring', n, step)


def voidglow():
    """Violet light gathering: motes drawn in from all round to a swelling orb, its light pulsing."""
    fw, fh, n, lift = PARTS['voidglow']
    sc = A.reset(fw, fh, (0, 0, 0))
    orb_m, clock = light_mat(stops=VIOLET, threads=False, strength=1.6)
    orb = ball(None, orb_m, (0, 0, 0), sub=3)
    mote_m, _ = A.flat_mat((0.75, 0.45, 1.0, 1), 2.6)
    motes = [(ball(None, mote_m, sub=1, smooth=False), rnd.uniform(0, math.tau), rnd.uniform(-1, 1), rnd.uniform(0, 1)) for _ in range(18)]

    def step(i):
        clock.outputs[0].default_value = i * 0.3
        g = i / (n - 1)
        r = 0.15 + 0.55 * g + 0.04 * math.sin(i * 1.3)
        orb.scale = (r, r, r)
        tint(orb, 0.2 * (1 - g), 0.5 * g)
        for o, a, z, ph in motes:
            d = 1.9 * (1 - ((g + ph) % 1.0))
            o.location = (math.cos(a) * d * ACROSS[0], math.cos(a) * d * ACROSS[1], math.sin(a) * d * 0.7 + z * 0.2)
            o.scale = (0.04,) * 3

    render(sc, 'voidglow', n, step)


def blackfire():
    """His breath: the flamethrower's torrent in black fire, violet at its edges and tips, a loop."""
    fw, fh, n, lift = PARTS['blackfire']
    L = fw / A.PX * 0.92
    sc = A.reset(fw, fh, (0, 0, lift))
    fire, clock = dark_fire_mat()
    root = A.empty('jet')
    root.rotation_euler = (0, 0, math.atan2(ACROSS[1], ACROSS[0]))
    root.location = (-ACROSS[0] * L / 2, -ACROSS[1] * L / 2, 0)
    tongues = [(ball(root, fire, sub=3), j / 80, rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.8, 1.2)) for j in range(80)]

    def step(i):
        t = i / n
        clock.outputs[0].default_value = i * 0.3
        for o, ph, sy, sz, s_ in tongues:
            d = (ph + t) % 1.0
            w = 0.25 + d * 1.2
            o.location = (d * L, sy * w * 0.5, 0.3 + d * 0.4 + sz * w * 0.25)
            r = s_ * (0.3 + 0.9 * d) * (1 - 0.3 * seg(d, 0.85, 1.0))
            o.scale = (r * (1.6 - 0.4 * d), r, r * 0.8)
            tint(o, 0.12 + 0.7 * seg(d, 0.6, 1.0) + 0.6 * (1 - seg(d, 0.0, 0.06)), 0.4 * (1 - seg(d, 0.0, 0.3)))

    render(sc, 'blackfire', n, step)


def blackburst():
    """A foe bursting in black flame: tongues of black fire roaring up from its feet, violet at their tips, then guttering out."""
    sc, n = scene('blackburst')
    fire, clock = dark_fire_mat()
    tongues = [(ball(None, fire, sub=3), rnd.uniform(0, math.tau), rnd.uniform(0, 0.4), rnd.uniform(0.8, 1.25), rnd.uniform(0, 0.25)) for _ in range(16)]

    def step(i):
        clock.outputs[0].default_value = i * 0.35
        g = i / (n - 1)
        for o, a, d, s_, lag in tongues:
            k = clamp((g - lag) / 0.5)
            up = out3(k)
            o.location = (math.cos(a) * d * (1 + up), math.sin(a) * d * (1 + up), 0.3 + 1.6 * up * s_)
            r = s_ * (0.25 + 0.35 * up)
            o.scale = (r, r, r * 1.6)
            tint(o, 1.0 if k <= 0 else 0.1 + 0.9 * seg(g, 0.45, 1.0), 0.3 * (1 - up))

    render(sc, 'blackburst', n, step)


def ash():
    """Ash drifting up: grey-black flakes rising and turning, a loop."""
    sc, n = scene('ash')
    em, _ = A.flat_mat((0.12, 0.1, 0.14, 1), 0.4)
    glowing, _ = A.flat_mat((0.6, 0.3, 0.9, 1), 1.6)
    bits = []
    for k in range(34):
        bpy.ops.mesh.primitive_plane_add(size=1)
        o = bpy.context.object
        o.data.materials.append(glowing if k % 6 == 0 else em)
        bits.append((o, rnd.uniform(-1.4, 1.4), rnd.uniform(0, 5.0), rnd.uniform(0, math.tau), rnd.uniform(0.05, 0.1)))

    def step(i):
        t = i / n
        for o, x, z0, ph, r in bits:
            z = (z0 + 5.0 * t) % 5.0
            sway = 0.25 * math.sin(math.tau * t + ph)
            o.location = ((x + sway) * ACROSS[0], (x + sway) * ACROSS[1], z)
            k = r * min(1.0, z / 0.5, (5.0 - z) / 0.7)
            o.scale = (k, k * 0.7, 1)
            o.rotation_euler = (ph + t * 6, ph * 2 + t * 4, ph)

    render(sc, 'ash', n, step)


def ring_image(path, size=256):
    """A scorched ring: a dark band round a burnt middle, ragged at its edges, sparks of light in it."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(im)
    r = random.Random(7)
    c = size / 2
    for k in range(900):
        a = r.uniform(0, math.tau)
        rr = r.gauss(size * 0.33, size * 0.05)
        x, y = c + math.cos(a) * rr, c + math.sin(a) * rr
        w = r.uniform(3, 9)
        d.ellipse((x - w, y - w, x + w, y + w), fill=int(r.uniform(150, 255)))
    d.ellipse((c - size * 0.24, c - size * 0.24, c + size * 0.24, c + size * 0.24), fill=110)
    im.filter(ImageFilter.GaussianBlur(2)).save(path)


def darkring():
    """On the ground: the scorched black ring a foe burnt in, violet embers glowing in it (frames 0 to 2), cooling (3 to 5), fading
    (6, 7)."""
    sc, n = scene('darkring')
    path = os.path.join(OUT, 'ring-mask.png')
    ring_image(path)
    m, nt = mat('ring')
    img = A.image_node(nt, path)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(tc.outputs['UV'], img.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 18.0
    nt.links.new(tc.outputs['UV'], noise.inputs['Vector'])
    heat = value(nt)
    fade = value(nt)
    ember = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise.outputs['Fac'], 0.55), 6.0), heat)
    col = ramp(nt, ember, [(0.0, (0.03, 0.02, 0.04, 1)), (0.4, (0.35, 0.08, 0.6, 1)), (0.8, (0.8, 0.5, 1.0, 1)), (1.0, (1, 0.9, 1, 1))])
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', img.outputs['Color'], 1.6), fade)
    glow(nt, col.outputs['Color'], alpha, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=2.6)
    o = bpy.context.object
    o.data.materials.append(m)

    def step(i):
        heat.outputs[0].default_value = 1.0 if i < 3 else max(0.0, 1.0 - (i - 2) * 0.35)
        fade.outputs[0].default_value = 1.0 if i < 6 else 1.0 - (i - 5) * 0.4

    render(sc, 'darkring', n, step)


ALL = {'flamejet': flamejet, 'plume': plume, 'indraw': indraw, 'shimmer': shimmer, 'dust': dust, 'smoulder': smoulder, 'column': column, 'lightwave': lightwave, 'emblem': emblem,
       'icewave': icewave, 'icewall': icewall, 'iceshatter': iceshatter, 'iceburst': iceburst, 'icesplash': icesplash, 'icefloor': icefloor, 'steam': steam,
       'pylon': pylon, 'arc': arc, 'bolt': bolt, 'sparks': sparks, 'motes': motes, 'discharge': discharge, 'fern': fern,
       'mound': mound, 'rockring': rockring, 'gpillar': gpillar, 'gravel': gravel, 'grit': grit, 'crumble': crumble,
       'spot': spot, 'chain': chain, 'hookchain': hookchain, 'tear': tear, 'darkpuff': darkpuff, 'eyes': eyes, 'mistring': mistring, 'voidglow': voidglow,
       'blackfire': blackfire, 'blackburst': blackburst, 'ash': ash, 'darkring': darkring}

if __name__ == '__main__':
    for key in (os.environ.get('PART') or ','.join(ALL)).split(','):
        ALL[key]()
