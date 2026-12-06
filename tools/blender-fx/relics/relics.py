"""RELIC-FX (docs/notes/relic-fx.md): the kept relics' animated rarity frames and their moments, staged in Blender. The owner: "Make them
visually interesting and animated wherever possible."

Run: python3 tools/blender-fx/relics/relics.py <out dir> [names...]      (then pack.py beside it)

Seen from straight above (an orthographic camera looking down), one unit is PX kept pixels, a cell CELL kept pixels square, rendered at
twice that, see-through, to <out>/<name>/NNN.png. A frame is a rounded square ring round the relic's picture (its window is the middle
WINDOW of the cell); everything that moves stays inside the cell.

The five frames, each one seamless loop of LOOP frames:
  common      worn bronze and an amber, a glint sweeping across it now and then
  rare        silver and a sapphire, its inner rim breathing blue, motes rising slowly round it
  epic        dark iron and an amethyst, runes carved round the band glowing as they march
  legendary   gold, a ruby and three small ones, a ghostly gold-white flame licking up from the whole rim (WAR-TABLE-RANKS' ghost flame)
  Each is an ornate reliquary frame in the menus' brass: a bevelled band between a beaded rim and a stepped lip, filigree at its corners,
  a set gem at the top's middle, a shadow inside the window so the relic sits recessed.
  unique      obsidian, a living prismatic eclipse halo behind it and three sparks orbiting it

The moments, each played once:
  pulse       a ring of light swelling out from the frame (a socket's set-flash, a medallion's trigger)
  ring        the same round the Unique's round frame
  burst       a star of light and thrown sparks (a rank-up; the game scales it by the rank)
  crack       glowing cracks running across the window (an unlock: the silhouette cracks to colour)
  ripple      rings of sand-gold drawing inward, as time running back (Karnok's Hourglass)
  wisp        a pale green shade rising and curling away (the Lich King's Phylactery)
  flare       two crowns of gold light, one after the other (the Crown of the First King's second Decree)
"""
import math, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eidolons'))
import bpy
import bmesh
from askel import glow, mat, mth, ramp, value

ARGS = [a for a in sys.argv[1:] if not a.startswith('-')]
OUT = ARGS[0] if ARGS else 'out/relic-fx'
ONLY = set(ARGS[1:])
os.makedirs(OUT, exist_ok=True)
SS = 2.0
CELL = 144          # kept px a frame
PX = 100            # kept px a unit: the cell is 1.44 units across, -0.72 to 0.72
LOOP = 16
OUTER = 0.54        # the ring's outer half-width (units): 18 kept px of the cell round it for what moves
INNER = 0.45        # its inner half-width: the picture's window is 90 of the cell's 144 px
WINDOW = INNER * 2 * PX / CELL


def lin(c):
    return tuple(x ** 2.2 for x in c)


RARITY = {
    'common': lin((0.80, 0.52, 0.26)),
    'rare': lin((0.36, 0.66, 1.0)),
    'epic': lin((0.70, 0.40, 1.0)),
    'legendary': lin((1.0, 0.80, 0.34)),
    'unique': lin((0.92, 0.92, 1.0)),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('SAMPLES', '20'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 2
    sc.cycles.transparent_max_bounces = 64
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = round(CELL * SS)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.05, 0.06, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    sc.world = w
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = CELL / PX
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    ob.location = (0, 0, 10)
    sc.camera = ob
    # (a key light from the top left, so a metal frame has a lit edge and a shaded one)
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3.2
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (math.radians(38), math.radians(-30), math.radians(20))
    sc.collection.objects.link(so)
    return sc


def ring_mesh(name, outer, inner, z=0.0, depth=0.07, bevel=0.025, corner=0.12):
    """A rounded square ring, `outer` to `inner` half-widths, raised `depth`, its edges bevelled."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    def rounded(h, r, n=6):
        pts = []
        for cx, cy, a0 in ((h - r, h - r, 0), (-(h - r), h - r, 90), (-(h - r), -(h - r), 180), (h - r, -(h - r), 270)):
            for k in range(n + 1):
                a = math.radians(a0 + 90 * k / n)
                pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        return pts
    o = [bm.verts.new((x, y, z)) for x, y in rounded(outer, corner)]
    i = [bm.verts.new((x, y, z)) for x, y in rounded(inner, max(0.02, corner - (outer - inner)))]
    n = len(o)
    for k in range(n):
        bm.faces.new((o[k], o[(k + 1) % n], i[(k + 1) % n], i[k]))
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    so = ob.modifiers.new('solid', 'SOLIDIFY')
    so.thickness = depth
    so.offset = 1
    bv = ob.modifiers.new('bevel', 'BEVEL')
    bv.width = bevel
    bv.segments = 3
    return ob


def metal_mat(colour, rough=0.32, glint=None, emit=0.0):
    """A metal: Principled, its own colour, a little self-light so it reads on a dark page; with a glint, a bright band crossing it
    diagonally at the Value `glint` (its place along x + y)."""
    m, nt = mat('metal')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = colour + (1,)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    add = nt.nodes.new('ShaderNodeAddShader')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = colour + (1,)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    if glint is not None:
        # (the band: bright where x + y is near the glint's place)
        d = mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', mth(nt, 'ADD', sep.outputs['X'], sep.outputs['Y'], False), glint, False), None, False)
        band = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', d, 0.07, False)), 2.0)
        strength = mth(nt, 'ADD', mth(nt, 'MULTIPLY', band, 1.6, False), emit, False)
        nt.links.new(strength.outputs[0], em.inputs['Strength'])
        em.inputs['Color'].default_value = (1.0, 0.8, 0.5, 1)
    else:
        em.inputs['Strength'].default_value = emit
    nt.links.new(p.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return m


def flat_glow(colour, strength=1.0, alpha=1.0):
    m, nt = mat('glow')
    a = value(nt, alpha)
    # (the Standard view clips past 1 to white: a strength over 1 only lifts the colour a little, so a glow keeps its hue)
    em = glow(nt, colour + (1,), a, strength if strength <= 1 else 1 + 0.06 * (strength - 1))
    return m, a, em


def ball(r, m, loc):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=12, ring_count=8)
    ob = bpy.context.object
    ob.data.materials.append(m)
    return ob


def disc_mesh(name, r0, r1, z, seg=96):
    """A flat annulus r0 to r1 (r0 = 0: a disc), its UVs: u round it (0 to 1), v across it (0 at r0, 1 at r1)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    for k in range(seg):
        a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
        vs = [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, a in ((r0, a0), (r1, a0), (r1, a1), (r0, a1))]
        f = bm.faces.new(vs)
        for loop, (u, v) in zip(f.loops, ((k / seg, 0), (k / seg, 1), ((k + 1) / seg, 1), ((k + 1) / seg, 0))):
            loop[uv].uv = (u, v)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def render(sc, name, frames, pose):
    d = os.path.join(OUT, name)
    os.makedirs(d, exist_ok=True)
    for i in range(frames):
        pose(i / frames, i)
        sc.render.filepath = os.path.join(d, f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
    print('rendered', name, frames, flush=True)


# ------------------------------------------------------------------ the frames

def track(h, r, t):
    """A point and its heading a share `t` (0 to 1) of the way round a rounded square of half-width `h` and corner radius `r`,
    anticlockwise from the middle of its right side."""
    side = 2 * (h - r)
    arc = math.pi * r / 2
    per = 4 * (side + arc)
    d = (t % 1) * per
    # (the right side's upper half first, then each corner and side in turn)
    segs = []
    cx = [(h - r, h - r), (-(h - r), h - r), (-(h - r), -(h - r)), (h - r, -(h - r))]
    for k in range(4):
        a0 = math.pi / 2 * k
        segs.append(('line', side, k))
        segs.append(('arc', arc, k))
    d += side / 2  # start at the right side's middle
    d %= per
    for kind, ln, k in segs:
        if d <= ln:
            a0 = math.pi / 2 * k
            if kind == 'line':
                # (side k runs from the end of corner k-1 to the start of corner k)
                ox, oy = cx[k]
                ux, uy = math.cos(a0), math.sin(a0)       # the outward normal
                tx, ty = -uy, ux                          # along it
                sx, sy = ox + ux * r - tx * side, oy + uy * r - ty * side
                return (sx + tx * d, sy + ty * d, a0 + math.pi / 2)
            ox, oy = cx[k]
            a = a0 + d / r
            return (ox + r * math.cos(a), oy + r * math.sin(a), a + math.pi / 2)
        d -= ln
    return (h, 0, math.pi / 2)


def flame_mat(seed, strength, colour):
    """A ghost flame on a sheet facing up the screen: tongues climbing through it, the climb looping (two noises a whole rise apart,
    cross-faded), white at the heart and `colour` at the edges (the ranks' ghost flame, `ranks/flame.py`)."""
    m, nt = mat('flame')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    phase = value(nt)
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    def noise_at(shift):
        c = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(mth(nt, 'MULTIPLY', u, 3.2, False).outputs[0], c.inputs['X'])
        nt.links.new(mth(nt, 'SUBTRACT', mth(nt, 'MULTIPLY', v, 1.2, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', phase, shift, False), 1.2, False), False).outputs[0], c.inputs['Y'])
        c.inputs['Z'].default_value = seed
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 2.2
        n.inputs['Detail'].default_value = 3
        nt.links.new(c.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    n0, n1 = noise_at(0.0), noise_at(1.0)
    noise = mth(nt, 'ADD', mth(nt, 'MULTIPLY', n0, mth(nt, 'SUBTRACT', 1.0, phase)), mth(nt, 'MULTIPLY', n1, phase))
    half = mth(nt, 'MULTIPLY', mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, v), 0.55), 0.46)
    off = mth(nt, 'ABSOLUTE', mth(nt, 'ADD', mth(nt, 'SUBTRACT', u, 0.5, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, 0.5, False), mth(nt, 'MULTIPLY', v, 0.5, False), False), False))
    inside = mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', off, mth(nt, 'ADD', half, 0.001, False)))
    foot = mth(nt, 'MULTIPLY', v, 8.0)
    licks = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, mth(nt, 'MULTIPLY', v, 0.36, False), False), 2.4)
    heat = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'POWER', inside, 0.8), licks), foot)
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', heat, 0.36), 2.0)
    c = colour
    col = ramp(nt, heat, [(0.3, (c[0] * 0.6, c[1] * 0.5, c[2] * 0.3, 1)), (0.7, (c[0], c[1], c[2], 1)), (1.0, (1.0, 0.97, 0.88, 1))])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', alpha, strength), 1.05)
    return m, phase


def prism_mat(phase_node=None, strength=3.0, width=1.0):
    """The eclipse halo: an annulus whose colour runs the whole spectrum round it, turned by the Value phase; bright at its inner edge,
    fading out to its outer, with a slow corona of rays (noise round it, also turned)."""
    m, nt = mat('prism')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    phase = value(nt)
    hue = mth(nt, 'FRACT', mth(nt, 'ADD', u, phase, False), None, False)
    hsv = nt.nodes.new('ShaderNodeCombineColor')
    hsv.mode = 'HSV'
    nt.links.new(hue.outputs[0], hsv.inputs[0])
    hsv.inputs[1].default_value = 0.8
    hsv.inputs[2].default_value = 1.0
    # (rays: a noise along u, the angle, scrolled with the phase; seamless as u wraps at 0 and 1 by a sine pair)
    su = mth(nt, 'SINE', mth(nt, 'MULTIPLY', mth(nt, 'ADD', u, phase, False), 2 * math.pi * 7, False), None, False)
    cu = mth(nt, 'COSINE', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', u, phase, False), 2 * math.pi * 5, False), None, False)
    rays = mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', su, cu, False), 0.35, False), 0.65, False)
    fade = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, v), 1.6)
    alpha = mth(nt, 'MULTIPLY', fade, rays)
    glow(nt, hsv.outputs[0], alpha, strength)
    return m, phase


def unique():
    sc = reset()
    # (the one round frame: an obsidian ring with a pale edge, the eclipse's dark disc; its corona the spectrum turning round it)
    fr = disc_mesh('frame', INNER, OUTER - 0.02, 0.0, seg=128)
    so = fr.modifiers.new('solid', 'SOLIDIFY')
    so.thickness = 0.07
    so.offset = 1
    bv = fr.modifiers.new('bevel', 'BEVEL')
    bv.width = 0.02
    bv.segments = 3
    fr.data.materials.append(metal_mat(lin((0.2, 0.17, 0.26)), 0.16, emit=0.05))
    edge, _, _ = flat_glow(lin((0.98, 0.96, 1.0)), 1.0)
    disc_mesh('edge', OUTER - 0.028, OUTER - 0.012, 0.08, seg=128).data.materials.append(edge)
    inner, _, _ = flat_glow(lin((0.98, 0.96, 1.0)), 1.0, 0.7)
    disc_mesh('inner', INNER - 0.004, INNER + 0.008, 0.08, seg=128).data.materials.append(inner)
    m, ph = prism_mat(strength=1.05)
    disc_mesh('halo', OUTER - 0.04, 0.72, -0.05, seg=128).data.materials.append(m)
    sparks = []
    for k in range(3):
        sm, sa, sem = flat_glow(lin((1.0, 0.98, 0.92)), 2.0)
        sparks.append((ball(0.024, sm, (0, 0, 0.2)), k, 0.0))
        # (each spark's short tail: fainter, smaller balls a step behind)
        for j in (1, 2, 3):
            tm, ta, tem = flat_glow(lin((0.86, 0.8, 1.0)), 1.0, 0.75 - 0.2 * j)
            sparks.append((ball(0.02 - 0.004 * j, tm, (0, 0, 0.19)), k, 0.035 * j))
    def pose(t, i):
        ph.outputs[0].default_value = t
        for ob, k, lag in sparks:
            # (three sparks a third of the way apart on a tilted orbit round the frame, once round a loop; over the frame on its near
            # half, behind it on its far half)
            a = 2 * math.pi * (t + k / 3 - lag)
            x, y = 0.66 * math.cos(a), 0.3 * math.sin(a)
            c, s_ = math.cos(math.radians(35)), math.sin(math.radians(35))
            ob.location = (x * c - y * s_, x * s_ + y * c, 0.2 if math.sin(a) < 0 else -0.1)
    render(sc, 'unique', LOOP, pose)


# ------------------------------------------------------------------ the moments

def pulse():
    sc = reset()
    gm, ga, gem = flat_glow(lin((1.0, 0.95, 0.8)), 4.0)
    ob = ring_mesh('pulse', 0.61, 0.56, z=0.1, depth=0.002, bevel=0.0, corner=0.13)
    ob.data.materials.append(gm)
    fm, fa, fem = flat_glow(lin((1.0, 0.86, 0.55)), 1.0)
    bpy.ops.mesh.primitive_plane_add(size=INNER * 2)
    fl = bpy.context.object
    fl.location = (0, 0, 0.09)
    fl.data.materials.append(fm)
    def pose(t, i):
        s = 1.0 + 0.18 * (1 - (1 - t) ** 2)
        ob.scale = (s, s, 1)
        ga.outputs[0].default_value = (1 - t) ** 1.4
        fa.outputs[0].default_value = 0.35 * max(0.0, 1 - t * 2.4)
    render(sc, 'pulse', 10, pose)


def ring():
    """The pulse for the Unique's round frame: a ring of light swelling out from it, a flash in its window."""
    sc = reset()
    gm, ga, gem = flat_glow(lin((1.0, 0.95, 0.8)), 4.0)
    ob = disc_mesh('ring', OUTER - 0.05, OUTER, 0.1, seg=128)
    ob.data.materials.append(gm)
    fm, fa, fem = flat_glow(lin((1.0, 0.86, 0.55)), 1.0)
    disc_mesh('flash', 0.0, INNER, 0.09, seg=96).data.materials.append(fm)
    def pose(t, i):
        s = 1.0 + 0.2 * (1 - (1 - t) ** 2)
        ob.scale = (s, s, 1)
        ga.outputs[0].default_value = (1 - t) ** 1.4
        fa.outputs[0].default_value = 0.35 * max(0.0, 1 - t * 2.4)
    render(sc, 'ring', 10, pose)


def burst():
    sc = reset()
    gm, ga, gem = flat_glow(lin((1.0, 0.86, 0.45)), 5.0)
    rays = []
    for k in range(10):
        a = 2 * math.pi * k / 10 + 0.15
        bpy.ops.mesh.primitive_plane_add(size=1)
        p = bpy.context.object
        p.rotation_euler = (0, 0, a)
        p.data.materials.append(gm)
        rays.append((p, a, 0.8 + 0.25 * (k % 3)))
    cm, ca, cem = flat_glow(lin((1.0, 0.98, 0.9)), 6.0)
    core = ball(0.1, cm, (0, 0, 0.2))
    sparks = []
    for k in range(14):
        sm, sa, _ = flat_glow(lin((1.0, 0.9, 0.6)), 5.0)
        sparks.append((ball(0.016, sm, (0, 0, 0.2)), sa, 2 * math.pi * k / 14 + 0.3 * (k % 2), 0.45 + 0.22 * ((k * 5) % 7) / 6))
    def pose(t, i):
        e = 1 - (1 - t) ** 3
        for p, a, l in rays:
            ln = l * 0.7 * e
            p.scale = (ln, 0.03 * (1 - t) + 0.006, 1)
            p.location = (math.cos(a) * ln / 2, math.sin(a) * ln / 2, 0.15)
        ga.outputs[0].default_value = (1 - t) ** 1.2
        s = 0.4 + 1.6 * e
        core.scale = (s, s, s)
        ca.outputs[0].default_value = max(0.0, 1 - t * 1.6)
        for ob, sa, a, r in sparks:
            d = r * e
            ob.location = (math.cos(a) * d, math.sin(a) * d - 0.08 * t * t, 0.2)
            sa.outputs[0].default_value = max(0.0, 1 - t ** 1.5)
    render(sc, 'burst', 14, pose)


def crack():
    sc = reset()
    # (cracks: jagged lines from the middle out to the window's edge, each drawn in over the strip, glowing white-gold)
    import random
    rnd = random.Random(7)
    segs = []
    for k in range(7):
        a = 2 * math.pi * k / 7 + rnd.uniform(-0.25, 0.25)
        x, y, l = 0.0, 0.0, 0.0
        steps = 5
        for s in range(steps):
            a2 = a + rnd.uniform(-0.5, 0.5)
            dl = INNER * 1.05 / steps
            nx, ny = x + math.cos(a2) * dl, y + math.sin(a2) * dl
            segs.append((x, y, nx, ny, s / steps, 0.022 * (1 - s / steps) + 0.006))
            x, y = nx, ny
    objs = []
    for (x0, y0, x1, y1, at, w) in segs:
        gm, ga, gem = flat_glow(lin((1.0, 0.93, 0.7)), 5.0)
        bpy.ops.mesh.primitive_plane_add(size=1)
        p = bpy.context.object
        p.location = ((x0 + x1) / 2, (y0 + y1) / 2, 0.1)
        p.rotation_euler = (0, 0, math.atan2(y1 - y0, x1 - x0))
        p.scale = (math.hypot(x1 - x0, y1 - y0) * 1.08, w, 1)
        p.data.materials.append(gm)
        objs.append((ga, at))
    fm, fa, _ = flat_glow(lin((1.0, 0.97, 0.88)), 2.0)
    bpy.ops.mesh.primitive_plane_add(size=INNER * 2)
    fl = bpy.context.object
    fl.location = (0, 0, 0.12)
    fl.data.materials.append(fm)
    def pose(t, i):
        # (the cracks run out over the first two thirds; then light floods the window and fades, revealing what is under it)
        for ga, at in objs:
            ga.outputs[0].default_value = 1.0 if t * 1.5 >= at else 0.0
        fa.outputs[0].default_value = max(0.0, min(1.0, (t - 0.62) * 5)) * max(0.0, 1 - (t - 0.8) * 5) if t > 0.62 else 0.0
    render(sc, 'crack', 12, pose)


def ripple():
    sc = reset()
    rings = []
    for k in range(4):
        gm, ga, gem = flat_glow(lin((1.0, 0.82, 0.5)), 3.2)
        ob = disc_mesh(f'r{k}', 0.0, 1.0, 0.1 + 0.001 * k, seg=96)
        ob.data.materials.append(gm)
        rings.append((ob, ga, k))
    # (each ring is a thin annulus: the disc's mesh scaled, its hole cut by a second, dark-free trick: two discs; simpler, an annulus mesh)
    for ob, ga, k in rings:
        bpy.data.objects.remove(ob, do_unlink=True)
    rings = []
    for k in range(4):
        gm, ga, gem = flat_glow(lin((1.0, 0.82, 0.5)), 3.2)
        ob = disc_mesh(f'r{k}', 0.94, 1.0, 0.1 + 0.001 * k, seg=96)
        ob.data.materials.append(gm)
        rings.append((ob, ga, k))
    sand = []
    for k in range(10):
        sm, sa, _ = flat_glow(lin((1.0, 0.88, 0.6)), 4.0)
        sand.append((ball(0.012, sm, (0, 0, 0.15)), sa, 2 * math.pi * k / 10))
    def pose(t, i):
        # (rings drawing inward from beyond the frame to its middle, one after another: time running back)
        for ob, ga, k in rings:
            p = min(1.0, max(0.0, t * 1.6 - k * 0.2))
            r = 0.72 * (1 - p) + 0.04
            ob.scale = (r, r, 1)
            ga.outputs[0].default_value = math.sin(math.pi * p) ** 0.8 if 0 < p < 1 else 0.0
        for ob, sa, a in sand:
            # (grains spiralling in, backwards round)
            r = 0.7 * (1 - t)
            ob.location = (r * math.cos(a - 3 * t), r * math.sin(a - 3 * t), 0.15)
            sa.outputs[0].default_value = math.sin(math.pi * t)
    render(sc, 'ripple', 14, pose)


def wisp():
    sc = reset()
    phases = []
    sheets = []
    for k, (x, w, tall) in enumerate(((0.0, 0.5, 1.0), (-0.2, 0.32, 0.7), (0.21, 0.3, 0.66))):
        bpy.ops.mesh.primitive_plane_add(size=1)
        f = bpy.context.object
        f.scale = (w, tall, 1)
        m, ph = flame_mat(4.1 + k * 3.3, 1.0, lin((0.55, 1.0, 0.72)))
        f.data.materials.append(m)
        phases.append(ph)
        sheets.append((f, x, tall, k))
    eye_m, eye_a, _ = flat_glow(lin((0.8, 1.0, 0.85)), 2.0)
    eyes = [ball(0.024, eye_m, (0, 0, 0.2)), ball(0.024, eye_m, (0, 0, 0.2))]
    def pose(t, i):
        for ph in phases:
            ph.outputs[0].default_value = t
        # (the shade grows from the frame's foot, rises, curls and thins away)
        rise = 0.3 * t
        fade = math.sin(math.pi * min(1.0, t * 1.15)) if t < 0.87 else 0.0
        grow = (0.5 + 0.5 * min(1.0, t * 3)) * (0.3 + 0.7 * fade)
        for f, x, tall, k in sheets:
            sway = 0.06 * math.sin(2 * math.pi * (t + k * 0.3))
            h = tall * grow + 0.01
            f.scale = (f.scale[0], h, 1)
            f.location = (x + sway, -0.42 + h / 2 + rise, 0.1 + 0.01 * k)
        eye_a.outputs[0].default_value = fade
        for j, e in enumerate(eyes):
            e.location = (-0.07 + 0.14 * j + 0.06 * math.sin(2 * math.pi * t), -0.42 + 0.62 * grow + rise, 0.2)
    render(sc, 'wisp', 14, pose)


def flare():
    sc = reset()
    flares = []
    for k in range(2):
        gm, ga, gem = flat_glow(lin((1.0, 0.85, 0.42)), 5.0)
        spikes = []
        # (a crown of light: five spikes rising from an arc, the middle tallest)
        for j in range(5):
            bpy.ops.mesh.primitive_plane_add(size=1)
            p = bpy.context.object
            p.data.materials.append(gm)
            spikes.append((p, j))
        bpy.ops.mesh.primitive_plane_add(size=1)
        band = bpy.context.object
        band.data.materials.append(gm)
        flares.append((spikes, band, ga, k))
    def pose(t, i):
        for spikes, band, ga, k in flares:
            # (the first flares in the strip's first half, the second, larger, in its second)
            p = min(1.0, max(0.0, (t - 0.45 * k) / 0.55))
            e = 1 - (1 - p) ** 3
            s = (0.8 + 0.3 * k) * (0.4 + 0.6 * e)
            for p_, j in spikes:
                hgt = (0.22 + 0.16 * (2 - abs(j - 2)) / 2) * s
                p_.scale = (0.05 * s, hgt, 1)
                p_.rotation_euler = (0, 0, math.radians((j - 2) * -9))
                p_.location = ((j - 2) * 0.17 * s, 0.3 + 0.05 * s + hgt / 2, 0.1 + 0.01 * k)
            band.scale = (0.78 * s, 0.07 * s, 1)
            band.location = (0, 0.3 + 0.02 * s, 0.1 + 0.01 * k)
            ga.outputs[0].default_value = math.sin(math.pi * p) if 0 < p < 1 else 0.0
    render(sc, 'flare', 16, pose)



# ------------------------------------------------------------------ the ornate frames (Common to Legendary)
# Reliquary frames in the ornate menus' brass: a bevelled band between a beaded outer rim and a stepped inner lip, filigree scrolls and a
# plate at each corner, a set gem at the top's middle in the rarity's colour, and a shadow inside the window so the relic sits recessed.
# Each rarity steps up: worn bronze; silver and sapphire; dark iron and amethyst with runes carved in it; gold and ruby in a ghost flame.

# (the square frames are wider than the round Unique's ring: their band is 20 px, their corners and crest reach a little further)
SQ = 0.59
MID = (SQ + INNER) / 2

METALS = {
    # (base colour, roughness, wear: how much the patina's noise darkens and roughens it, self-light)
    'common': (lin((0.70, 0.45, 0.24)), 0.42, 0.75, 0.05),
    'rare': (lin((0.86, 0.88, 0.92)), 0.22, 0.25, 0.05),
    'epic': (lin((0.46, 0.42, 0.52)), 0.28, 0.35, 0.07),
    'legendary': (lin((1.0, 0.78, 0.38)), 0.2, 0.2, 0.08),
}
GEMS = {
    'common': lin((0.95, 0.62, 0.25)),   # an amber
    'rare': lin((0.25, 0.5, 1.0)),       # a sapphire
    'epic': lin((0.68, 0.32, 1.0)),      # an amethyst
    'legendary': lin((1.0, 0.16, 0.2)),  # a ruby
}


def ornate_metal(rarity, glint=False):
    """The frame's metal: Principled, worn by a patina noise (darker and rougher in its hollows), a bump of fine hammer marks, a little
    self-light; with `glint`, a bright band crossing it diagonally at a Value's place (returned)."""
    base, rough, wear, emit = METALS[rarity]
    m, nt = mat('ornate')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Metallic'].default_value = 1.0
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 9.0
    nz.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    dark = tuple(c * 0.45 for c in base)
    col = ramp(nt, nz.outputs['Fac'], [(0.35, dark + (1,)), (0.35 + 0.4 * (1 - wear) + 0.01, base + (1,))])
    nt.links.new(col.outputs['Color'], p.inputs['Base Color'])
    rr = ramp(nt, nz.outputs['Fac'], [(0.3, (min(1, rough + 0.35 * wear),) * 3 + (1,)), (0.7, (rough,) * 3 + (1,))])
    nt.links.new(rr.outputs['Color'], p.inputs['Roughness'])
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 60.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.15 + 0.25 * wear
    nt.links.new(fine.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    add = nt.nodes.new('ShaderNodeAddShader')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = base + (1,)
    g = None
    if glint:
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        g = value(nt, 9.0)
        d = mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', mth(nt, 'ADD', sep.outputs['X'], sep.outputs['Y'], False), g, False), None, False)
        band = mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', d, 0.07, False)), 2.0)
        nt.links.new(mth(nt, 'ADD', mth(nt, 'MULTIPLY', band, 1.5, False), emit, False).outputs[0], em.inputs['Strength'])
        em.inputs['Color'].default_value = (1.0, 0.82, 0.55, 1)
    else:
        em.inputs['Strength'].default_value = emit
    nt.links.new(p.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return m, g


def inner_shadow(strength=0.8, reach=0.075):
    """A shadow over the window's edge, darkest at the lip and gone `reach` in, so the relic's picture sits recessed in the frame."""
    m, nt = mat('shade')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    # (its distance in from the lip: the window's half-width less the larger of |x| and |y|)
    edge = mth(nt, 'MAXIMUM', mth(nt, 'ABSOLUTE', sep.outputs['X'], None, False), mth(nt, 'ABSOLUTE', sep.outputs['Y'], None, False), False)
    d = mth(nt, 'SUBTRACT', INNER, edge, False)
    a = mth(nt, 'MULTIPLY', mth(nt, 'POWER', mth(nt, 'SUBTRACT', 1.0, mth(nt, 'DIVIDE', d, reach, False)), 2.0), strength)
    glow(nt, (0.0, 0.0, 0.0, 1), a, 0.0)
    bpy.ops.mesh.primitive_plane_add(size=INNER * 2)
    pl = bpy.context.object
    pl.location = (0, 0, 0.02)
    pl.data.materials.append(m)
    return pl


def scroll_curve(name, pts, m, depth=0.009):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = depth
    cu.bevel_resolution = 3
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for k, (x, y) in enumerate(pts):
        sp.points[k].co = (x, y, 0.105, 1)
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(m)
    return ob


def filigree(m, rich):
    """At each corner a raised plate (a diamond with a rivet) and, for `rich` frames, a scroll running out along each edge from it: a vine
    curling in on itself, lying on the band."""
    c = SQ - 0.05
    for q in range(4):
        rot = math.pi / 2 * q
        cs, sn = math.cos(rot), math.sin(rot)
        R = lambda x, y: (x * cs - y * sn, x * sn + y * cs)
        bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.075, depth=0.03, location=(*R(c, c), 0.085))
        pl = bpy.context.object
        pl.rotation_euler = (0, 0, rot + math.pi / 4)
        bv = pl.modifiers.new('bevel', 'BEVEL')
        bv.width = 0.012
        bv.segments = 3
        pl.data.materials.append(m)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(*R(c, c), 0.1), segments=12, ring_count=8)
        bpy.context.object.data.materials.append(m)
        if not rich:
            continue
        for flip in (False, True):
            pts = []
            # (a vine along the band's middle from the plate, waving, then a curl at its end)
            L = 0.15
            for k in range(13):
                u = k / 12
                pts.append((c - 0.06 - L * u, MID + 0.022 * math.sin(math.pi * 2 * u)))
            ex, ey = pts[-1]
            cx, cy = ex, ey - 0.022
            for k in range(1, 15):
                a = math.pi / 2 + 1.7 * math.pi * k / 14
                r = 0.022 * (1 - 0.6 * k / 14)
                pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
            if flip:
                pts = [(y, x) for x, y in pts]
            scroll_curve('scroll', [R(x, y) for x, y in pts], m)


def gem(rarity, x, y, r, setting_m, z=0.1):
    """A set gem: a faceted stone in the rarity's colour, lit from within, in a ring of the frame's metal."""
    g = GEMS[rarity]
    m, nt = mat('gem')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = g + (1,)
    p.inputs['Roughness'].default_value = 0.05
    p.inputs['Coat Weight'].default_value = 1.0
    add = nt.nodes.new('ShaderNodeAddShader')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = g + (1,)
    em.inputs['Strength'].default_value = 0.55
    nt.links.new(p.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(x, y, z))
    st = bpy.context.object
    st.scale = (1, 1, 0.6)
    st.data.materials.append(m)
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.05, minor_radius=r * 0.22, location=(x, y, z - 0.005))
    bpy.context.object.data.materials.append(setting_m)
    # (a fleck of light on the stone's upper left)
    hm, _, _ = flat_glow((1.0, 1.0, 1.0), 1.0, 0.85)
    ball(r * 0.18, hm, (x - r * 0.35, y + r * 0.35, z + r))
    return em


def ornate_body(rarity, glint=False, rich=True, side_gems=False):
    """The frame without its life: the band, its rims, the corners, the gem, the inner shadow. Returns the metal's glint Value (or None)
    and the top gem's light."""
    m, g = ornate_metal(rarity, glint)
    band = ring_mesh('band', SQ - 0.012, INNER + 0.012, depth=0.06, bevel=0.03, corner=0.1)
    band.data.materials.append(m)
    # (the beaded outer rim and the stepped inner lip, standing proud of the band)
    ring_mesh('rimOut', SQ, SQ - 0.026, z=0.0, depth=0.085, bevel=0.012, corner=0.12).data.materials.append(m)
    ring_mesh('rimIn', INNER + 0.022, INNER, z=0.0, depth=0.075, bevel=0.01, corner=0.03).data.materials.append(m)
    filigree(m, rich)
    # (the crest: a pointed plate at the top's middle, standing a little above the frame, holding the gem)
    bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.08, depth=0.03, location=(0, MID + 0.025, 0.09))
    cr = bpy.context.object
    cr.scale = (0.95, 1.2, 1)
    bv = cr.modifiers.new('bevel', 'BEVEL')
    bv.width = 0.014
    bv.segments = 3
    cr.data.materials.append(m)
    em = gem(rarity, 0, MID + 0.025, 0.052, m, z=0.125)
    if side_gems:
        for x, y in ((0, -MID), (MID, 0), (-MID, 0)):
            gem(rarity, x, y, 0.03, m, z=0.1)
    inner_shadow()
    return g, em, m


def common():
    sc = reset()
    g, gem_em, _ = ornate_body('common', glint=True, rich=False)
    def pose(t, i):
        # (the glint sweeps from the bottom left to the top right between a fifth and a half of the loop; else it is off the frame)
        k = (t - 0.2) / 0.3
        g.outputs[0].default_value = -1.3 + 2.6 * k if 0 <= k <= 1 else 9.0
        gem_em.inputs['Strength'].default_value = 0.45 + (0.5 if 0.3 <= t <= 0.45 else 0.0)
    render(sc, 'common', LOOP, pose)


def rare():
    sc = reset()
    _, gem_em, _ = ornate_body('rare')
    # (the inner rim's breath: a thin blue glow along the lip, and a soft halo behind the frame)
    rim, a, em = flat_glow(RARITY['rare'], 3.0)
    ring_mesh('breath', INNER + 0.008, INNER - 0.006, z=0.08, depth=0.004, bevel=0.002, corner=0.03).data.materials.append(rim)
    halo, ha, hem = flat_glow(RARITY['rare'], 1.0, 0.35)
    ring_mesh('halo', SQ + 0.06, SQ - 0.01, z=-0.02, depth=0.002, bevel=0.0, corner=0.16).data.materials.append(halo)
    motes = []
    for k in range(7):
        mm, ma, _ = flat_glow(lin((0.7, 0.88, 1.0)), 4.0)
        motes.append((ball(0.012 + 0.005 * (k % 3), mm, (0, 0, 0.14)), ma, k))
    def pose(t, i):
        b = 0.5 - 0.5 * math.cos(2 * math.pi * t)
        a.outputs[0].default_value = 0.35 + 0.65 * b
        ha.outputs[0].default_value = 0.1 + 0.35 * b
        gem_em.inputs['Strength'].default_value = 0.4 + 0.6 * b
        for ob, ma, k in motes:
            # (each rises once a loop, at its own place round the frame and its own phase)
            p = (t + k / 7) % 1
            side = k % 4
            s = -0.5 + 1.0 * ((k * 0.37) % 1)
            x, y = [(s, SQ + 0.03), (SQ + 0.03, s), (s, -SQ - 0.03), (-SQ - 0.03, s)][side]
            ob.location = (x + 0.04 * math.sin(2 * math.pi * (p + k * 0.3)), y + 0.14 * p - 0.05, 0.14)
            ma.outputs[0].default_value = math.sin(math.pi * p) ** 1.5
    render(sc, 'rare', LOOP, pose)


def epic():
    sc = reset()
    _, gem_em, m = ornate_body('epic')
    # (a groove carved round the band's middle, and runes cut in it that glow amethyst as they march round, one step a loop; they pass
    # under the corner plates and the gem)
    groove, _, _ = flat_glow((0.02, 0.01, 0.03), 1.0, 0.85)
    ring_mesh('groove', MID + 0.03, MID - 0.03, z=0.06, depth=0.002, bevel=0.0, corner=0.1).data.materials.append(groove)
    n = 18
    r = 0.11
    runes = []
    for k in range(n):
        gm, ga, _ = flat_glow(lin((0.86, 0.6, 1.0)), 2.0)
        parts = []
        for (w, hh, off) in ((0.013, 0.05, 0.0), (0.034, 0.011, 0.01 * (1 if k % 2 else -1) + (0.008 if k % 3 == 0 else 0))):
            bpy.ops.mesh.primitive_plane_add(size=1)
            pp = bpy.context.object
            pp.scale = (w, hh, 1)
            pp.data.materials.append(gm)
            parts.append((pp, off))
        runes.append((parts, ga, k))
    def pose(t, i):
        gem_em.inputs['Strength'].default_value = 0.5 + 0.3 * math.sin(2 * math.pi * t)
        for parts, ga, k in runes:
            x, y, head = track(MID, r, (k + t) / n)
            for pp, off in parts:
                pp.location = (x + off * math.cos(head), y + off * math.sin(head), 0.07)
                pp.rotation_euler = (0, 0, head)
            # (a slow wave of light runs round with them)
            ga.outputs[0].default_value = 0.45 + 0.55 * (0.5 + 0.5 * math.cos(2 * math.pi * ((k + t) / n * 2 - t)))
    render(sc, 'epic', LOOP, pose)


def rim_flame_mat(colour, seed=0.0):
    """A ghost flame standing out from a rim: a band whose u runs round the rim (0 to 1) and v out from it (0 at the rim). Its noise is read
    on a circle (cos and sin of u), so it has no seam round the rim, and climbed by the phase through two noises a whole climb apart,
    cross-faded, so the loop has no seam either. Taller over the top (the object's y), white at the heart, `colour` at its licks."""
    m, nt = mat('rimflame')
    phase = value(nt)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    uvs = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], uvs.inputs[0])
    ob = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], ob.inputs[0])
    u, v = uvs.outputs['X'], uvs.outputs['Y']
    ang = mth(nt, 'MULTIPLY', u, 2 * math.pi, False)
    cx = mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'COSINE', ang, None, False), 9.0, False), seed, False)
    sy = mth(nt, 'MULTIPLY', mth(nt, 'SINE', ang, None, False), 9.0, False)
    def noise_at(shift):
        c = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(cx.outputs[0], c.inputs['X'])
        nt.links.new(sy.outputs[0], c.inputs['Y'])
        nt.links.new(mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', v, mth(nt, 'SUBTRACT', phase, shift, False), False), 1.0, False).outputs[0], c.inputs['Z'])
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 1.3
        n.inputs['Detail'].default_value = 4
        nt.links.new(c.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    n0, n1 = noise_at(0.0), noise_at(1.0)
    noise = mth(nt, 'ADD', mth(nt, 'MULTIPLY', n0, mth(nt, 'SUBTRACT', 1.0, phase)), mth(nt, 'MULTIPLY', n1, phase))
    # (taller over the top: v counted shorter where the object's y is high)
    reach = mth(nt, 'ADD', 0.85, mth(nt, 'MULTIPLY', ob.outputs['Y'], 0.7, False), False)
    vv = mth(nt, 'DIVIDE', v, mth(nt, 'MAXIMUM', reach, 0.3, False), False)
    heat = mth(nt, 'ADD', mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', 1.0, vv, False), 1.2, False), mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', noise, 0.5, False), 2.4, False), False)
    alpha = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', heat, 0.5), 3.2)
    c = colour
    col = ramp(nt, heat, [(0.5, (c[0], c[1] * 0.75, c[2] * 0.5, 1)), (0.8, (c[0], c[1], c[2], 1)), (1.1, (1.0, 0.97, 0.88, 1))])
    glow(nt, col.outputs['Color'], mth(nt, 'MULTIPLY', alpha, 0.9), 1.05)
    return m, phase


def rim_band(name, h, r, out, seg=192):
    """A band standing out from a rounded square (half-width `h`, corner radius `r`) by `out`, its UVs: u round it, v out from it."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    ring = []
    for k in range(seg + 1):
        x, y, head = track(h, r, k / seg)
        nx, ny = math.cos(head - math.pi / 2), math.sin(head - math.pi / 2)
        ring.append(((x, y), (x + nx * out, y + ny * out), k / seg))
    for k in range(seg):
        (a0, a1, u0), (b0, b1, u1) = ring[k], ring[k + 1]
        vs = [bm.verts.new((*a0, 0)), bm.verts.new((*a1, 0)), bm.verts.new((*b1, 0)), bm.verts.new((*b0, 0))]
        f = bm.faces.new(vs)
        for loop, t in zip(f.loops, ((u0, 0), (u0, 1), (u1, 1), (u1, 0))):
            loop[uv].uv = t
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def legendary():
    sc = reset()
    _, gem_em, _ = ornate_body('legendary', side_gems=True)
    # (the ghost flame licks up from the whole rim: one band of flame all round it, behind the frame, its foot hidden under the rim; it
    # reaches the cell's edge over the top and stays low at the foot. Two bands, offset, so the tongues overlap)
    phases = []
    for k, (off, z) in enumerate(((0.0, -0.03), (0.37, -0.035))):
        band = rim_band(f'flame{k}', SQ - 0.05, 0.1, 0.19)
        band.location = (0, 0, z)
        fm, ph = rim_flame_mat(lin((1.0, 0.8, 0.4)), seed=11.0 * k)
        band.data.materials.append(fm)
        phases.append((ph, off))
    hm, ha, _ = flat_glow(RARITY['legendary'], 0.9, 0.18)
    ring_mesh('halo', SQ + 0.04, SQ - 0.02, z=-0.06, depth=0.002, bevel=0.0, corner=0.17).data.materials.append(hm)
    def pose(t, i):
        for ph, off in phases:
            ph.outputs[0].default_value = (t + off) % 1
        gem_em.inputs['Strength'].default_value = 0.55 + 0.25 * math.sin(2 * math.pi * t)
    render(sc, 'legendary', LOOP, pose)


BUILDERS = {'common': common, 'rare': rare, 'epic': epic, 'legendary': legendary, 'unique': unique,
            'pulse': pulse, 'ring': ring, 'burst': burst, 'crack': crack, 'ripple': ripple, 'wisp': wisp, 'flare': flare}
for name, fn in BUILDERS.items():
    if not ONLY or name in ONLY:
        fn()
