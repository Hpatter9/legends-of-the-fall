"""KEEP-GROWS-FILMS (docs/notes/keep-grows-films.md): "the keep grows", five short films, one for each step up of the keep's look on the
Castle map (KEEP-MAP 3: `keepLookOf`, six stages). Film n shows the keep rising from stage n-1 to stage n: the map's own keep (build.py's
`keep_stage`, loaded through kit.py) on the map's own castle (castle.py), shot with a moving camera.

Three shots a film:
  A  the keep as it stands, the camera sweeping round it in a low gold sun; the builders' scaffolds climb its sides;
  B  the rise: the new keep's stone rises out of the ground round the old, past it and up, the scaffold climbing with it, dust boiling at
     its foot and pouring off the rising edge, the camera climbing with it;
  C  the crown: the scaffold drops away in a cloud of dust, the banners unfurl, the pennants fly, every window lights, a glint runs up the
     highest finial; then the camera backs away and up into the map's own view (a dolly zoom ending orthographic, the sun and the air eased
     to the map's), so the film hands over to the map.
Each film is longer and bigger than the one before (`SPEC`).

Everything moves by functions of the film's time: no keyframes and no simulation, so any frame renders alone and the same every time.

Run (make.sh runs it in chunks):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/keep-grows-films/film.py <film 1-5> <out dir>
    FRAMES=0,30,60  only those frames; STEP=6 every sixth; W=360 H=640 small; SAMPLES=4; RESUME=1 keep frames rendered; CHUNK=60
The frames land in <out dir>/keep-grows-<n>/f0000.png, with the glint's place on the screen in f0000.json; post.py finishes them.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
import kit, castle
from script import TIMES
from look import (FPS, aim, follow, horizon, clamp, ease, ease_out, film_set, hash1, haze_at, lerp, lerpv, map_view, seg, sun_at)

N = int(sys.argv[-2])
OUT = sys.argv[-1]
NAME = f'keep-grows-{N}'

# (each film bigger than the last: its length, and the three shots' shares of it; the dust, the birds and the gold at the top)
SPEC = {
    1: {'dust': 14, 'ravens': 0, 'motes': 0, 'orbit': 70, 'climb': 0.8},
    2: {'dust': 18, 'ravens': 0, 'motes': 0, 'orbit': 85, 'climb': 0.9},
    3: {'dust': 24, 'ravens': 3, 'motes': 0, 'orbit': 100, 'climb': 1.0},
    4: {'dust': 30, 'ravens': 5, 'motes': 40, 'orbit': 120, 'climb': 1.1},
    5: {'dust': 36, 'ravens': 7, 'motes': 80, 'orbit': 150, 'climb': 1.25, 'over': 1.1},
}[N]
# (the length and the cuts, shared with the words and the sound)
SPEC['secs'], *SPEC['cuts'] = TIMES[N]

import time
_t0 = time.time()
ns = kit.load()
C = castle.build(ns, N)
print(f'built in {time.time() - _t0:.0f}s', flush=True)
M = ns['M']
# (all that never moves made one mesh; the keep, old and new, stays in its parts, to rise)
_moving = set(map(id, C['old'] + C['new']))
STATIC = kit.freeze([o for o in list(ns['OBJS']) if id(o) not in _moving])
ns['OBJS'][:] = [o for o in C['old'] + C['new']]
print(f'frozen in {time.time() - _t0:.0f}s', flush=True)
sc = film_set(ns)
RING = horizon(ns)
cam = ns['cam']
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 5.6
ns['ravens'] = []

STAGE_W = [7.0, 8.0, 8.5, 9.0, 9.5, 10.0]
STAGE_H = [9.0, 11.0, 13.0, 14.5, 16.0, 18.0]
Y0 = 1.5
H_OLD, H_NEW = STAGE_H[N - 1], STAGE_H[N]
W_NEW = STAGE_W[N]
_, _, _, _, _, TOP = kit.box_of(C['new'])
KEEP = Vector((0.0, Y0, 0.0))


def mat_copy(m, name, emit=None):
    c = m.copy()
    c.name = name
    return c


# ---- the new keep: each part's base, so it can rise; its windows on materials of their own, so its lights come on alone ------------------
bpy.context.view_layer.update()
GLASS = {}
for key in ('glass', 'window'):
    GLASS[key] = mat_copy(M[key], 'keep_' + key)
RISE = []
for i, o in enumerate(C['new']):
    if o.type == 'LIGHT':
        continue
    for s in o.material_slots:
        if s.material is M['glass']:
            s.material = GLASS['glass']
        elif s.material is M['window']:
            s.material = GLASS['window']
    zs = [(o.matrix_world @ Vector(c)).z for c in o.bound_box]
    RISE.append((o, min(zs), max(zs), o.location.z, o.scale.z, hash1(i, 3)))


def glass_power(k):
    """The keep's windows: their day glow (k=0) to fully lit (k=1)."""
    for key, base, lit in (('glass', 0.7, 7.5), ('window', 0.6, 9.0)):
        p = GLASS[key].node_tree.nodes['Principled BSDF']
        p.inputs['Emission Strength'].default_value = lerp(base, lit, k)


def _schedule():
    """When each part of the new keep rises, as heights of the rising edge: each from its foot, a little behind or ahead of the edge (a ragged
    edge), but never before every part it stands on is up (a roof waits for its walls, a spire for its tower): a part's supports are the
    parts under its footprint whose tops reach its foot. Returns each part's (start, length) and the height at which all of it is up."""
    bpy.context.view_layer.update()
    boxes = []
    for o, z0, z1, lz, sz, h in RISE:
        ps = [o.matrix_world @ Vector(c) for c in o.bound_box]
        boxes.append((min(p.x for p in ps), max(p.x for p in ps), min(p.y for p in ps), max(p.y for p in ps)))
    order = sorted(range(len(RISE)), key=lambda i: RISE[i][1])
    plan = {}
    for i in order:
        o, z0, z1, lz, sz, h = RISE[i]
        x0, x1, y0, y1 = boxes[i]
        start = z0 + h * 0.9
        for j in order:
            if j == i or j not in plan:
                continue
            _, jz0, jz1, _, _, _ = RISE[j]
            a0, a1, b0, b1 = boxes[j]
            if jz0 < z0 - 0.05 and z0 - 0.6 <= jz1 <= z0 + 0.6 and a0 < x1 and x0 < a1 and b0 < y1 and y0 < b1:
                start = max(start, plan[j][0] + plan[j][1])
        plan[i] = (start, max(0.3, z1 - z0))
    full = max(a + b for a, b in plan.values()) + 0.2
    return [plan[i] for i in range(len(RISE))], full


PLAN, FULL = _schedule()


def rise(front):
    """The new keep up to the height `front` of its rising edge (`PLAN`; all of it is up at `FULL`), and the old keep's parts dropped as the
    new stone covers them."""
    for (o, z0, z1, lz, sz, h), (start, length) in zip(RISE, PLAN):
        f = clamp((front - start) / length)
        if f <= 0.0:
            o.hide_render = True
            continue
        o.hide_render = False
        o.scale.z = sz * max(0.001, f)
        o.location.z = z0 + (lz - z0) * f
    for o in C['old']:
        if o.type == 'LIGHT':
            continue
        zs = [(o.matrix_world @ Vector(c)).z for c in o.bound_box] if 'z1' not in o else None
        if zs:
            o['z1'] = max(zs)
        o.hide_render = front > o['z1'] + 0.4


def show(objs, on):
    for o in objs:
        o.hide_render = not on


# ---- banners: every heraldic banner and pennant on the new keep, unfurled from its rod ------------------------------------------------
BANNERS = []
for o, z0, z1, lz, sz, h in RISE:
    m = o.material_slots[0].material if o.material_slots else None
    if m in (M['banner'], M['blue']) and o.dimensions.z > 1.5 and min(o.dimensions.x, o.dimensions.y) < 0.12:
        top = z1
        group = [r for r in RISE if r[0] is o or (abs(r[0].location.x - o.location.x) < 0.8 and abs(r[0].location.y - o.location.y) < 0.3
                                                   and r[1] > z0 - 0.1 and r[2] < top + 0.2 and r[0].dimensions.z < 1.0 and min(r[0].dimensions.x, r[0].dimensions.y) < 0.12)]
        BANNERS.append((top, group))


def unfurl(k):
    """The banners let down from their rods (k 0 to 1), with a little swing as they drop."""
    for top, group in BANNERS:
        kk = ease_out(k)
        for o, z0, z1, lz, sz, h in group:
            if o.hide_render:
                continue
            # (a part hangs `top - z` below the rod: as the banner drops, everything below the rod comes down to its place from the rod)
            span = max(0.001, kk)
            o.scale.z = sz * span
            o.location.z = top - (top - lz) * span


# ---- pennants: a cloth flying from each flagpole on the new keep (the map draws its own over the picture) ------------------------------
cloth = M['banner']


def flag_mesh(name):
    me = bpy.data.meshes.new(name)
    cols, rows = 8, 2
    verts, faces = [], []
    for i in range(cols + 1):
        for j in range(rows + 1):
            verts.append((i / cols * 2.2, 0, (j / rows - 0.5) * 0.9 * (1 - i / cols * 0.85)))
    for i in range(cols):
        for j in range(rows):
            a = i * (rows + 1) + j
            faces.append((a, a + rows + 1, a + rows + 2, a + 1))
    me.from_pydata(verts, [], faces)
    me.materials.append(cloth)
    return me


def make_flags():
    """Flags at the new keep's flagpoles: the FX the kit noted while building it (the last that many entries)."""
    out = []
    for kind, x, y, z in C['fx_new']:
        if kind != 'flag':
            continue
        o = bpy.data.objects.new('flag', flag_mesh('flag'))
        sc.collection.objects.link(o)
        o.location = (x, y, z - 0.45)
        o.rotation_euler = (0, 0, math.radians(-30))
        out.append((o, len(out)))
    return out


FLAGS = make_flags()


def fly(t, k):
    """The pennants waving (and grown out from their poles by k)."""
    for o, i in FLAGS:
        o.hide_render = k < 0.03
        me = o.data
        cols, rows = 8, 2
        for vi, v in enumerate(me.vertices):
            ci = vi // (rows + 1)
            u = ci / cols
            base_z = ((vi % (rows + 1)) / rows - 0.5) * 0.9 * (1 - u * 0.85)
            v.co.x = u * 2.2 * max(0.02, k)
            v.co.y = math.sin(t * 7.0 - u * 5.0 + i) * 0.28 * u
            v.co.z = base_z + math.sin(t * 5.0 - u * 4.0 + i * 1.7) * 0.08 * u
        me.update()


# ---- the scaffold: timber poles, ledgers and boards round the new keep, shown up to a height ------------------------------------------
SCAF = []


def scaffold():
    half = W_NEW / 2 + 1.1
    timber = M['timber']
    step = 2.2
    n = max(3, int(round(2 * half / 2.4)))
    posts = []
    for side in range(4):
        for k in range(n + 1):
            u = -half + 2 * half * k / n
            x, y = [(u, -half), (half, u), (-u, half), (-half, -u)][side]
            posts.append((x, Y0 + y))
    posts = list(dict.fromkeys((round(x, 2), round(y, 2)) for x, y in posts))
    hmax = H_NEW + 2.5
    for x, y in posts:
        o = ns['box'](x, y, 0, 0.16, 0.16, hmax, timber, bevel=0)
        SCAF.append((o, 0.0, hmax, o.location.z, o.scale.z, 0.0))
    z = step
    while z < hmax:
        for side in range(4):
            if side == 0:
                o = ns['box'](0, Y0 - half, z, 2 * half, 0.12, 0.12, timber, bevel=0)
                b = ns['box'](0, Y0 - half + 0.5, z + 0.06, 2 * half, 1.0, 0.06, timber, bevel=0)
                SCAF.append((b, z, z + 0.1, b.location.z, b.scale.z, 0.0))
            elif side == 2:
                o = ns['box'](0, Y0 + half, z, 2 * half, 0.12, 0.12, timber, bevel=0)
            else:
                sx = half if side == 1 else -half
                o = ns['box'](sx, Y0, z, 0.12, 2 * half, 0.12, timber, bevel=0)
            SCAF.append((o, z, z + 0.12, o.location.z, o.scale.z, 0.0))
        # (a brace across the south face)
        br = ns['box'](0, Y0 - half - 0.05, 0, 0.1, 0.1, math.hypot(2 * half, step), timber, bevel=0)
        br.location.z = z - step / 2
        br.rotation_euler = (0, math.atan2(2 * half, step) * (1 if int(z / step) % 2 else -1), 0)
        SCAF.append((br, z - step, z, br.location.z, br.scale.z, 0.0))
        z += step


scaffold()


def scaf_to(height, drop=0.0):
    """The scaffold up to `height` (it rises a pole at a time); `drop` sinks it all away into the ground (0 to 1)."""
    for o, z0, z1, lz, sz, h in SCAF:
        if z0 > height or drop >= 1.0:
            o.hide_render = True
            continue
        o.hide_render = False
        top = min(z1, height)
        f = clamp((top - z0) / max(0.01, z1 - z0)) if z1 - z0 > 0.5 else 1.0
        o.scale.z = sz * max(0.001, f)
        o.location.z = z0 + (lz - z0) * f - drop * (H_NEW + 3)


# ---- dust: soft cards that boil up at the keep's foot and pour off the rising edge -----------------------------------------------------
def dust_mat():
    m = bpy.data.materials.new('dust')
    m.use_nodes = True
    m.surface_render_method = 'BLENDED'
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.62, 0.54, 0.42, 1)
    p.inputs['Roughness'].default_value = 1.0
    p.inputs['Emission Color'].default_value = (0.62, 0.52, 0.40, 1)
    p.inputs['Emission Strength'].default_value = 0.25
    tc = nt.nodes.new('ShaderNodeTexCoord')
    # (a soft round puff, torn at its edge by noise)
    grad = nt.nodes.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (-0.5, -0.5, 0)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    sc2 = nt.nodes.new('ShaderNodeVectorMath')
    sc2.operation = 'SCALE'
    sc2.inputs['Scale'].default_value = 2.0
    nt.links.new(mp.outputs['Vector'], sc2.inputs[0])
    nt.links.new(sc2.outputs['Vector'], grad.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4.0
    noise.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    nt.links.new(grad.outputs['Fac'], mul.inputs[0])
    nt.links.new(noise.outputs['Fac'], mul.inputs[1])
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'MULTIPLY'
    pw.inputs[1].default_value = 1.6
    nt.links.new(mul.outputs[0], pw.inputs[0])
    op = nt.nodes.new('ShaderNodeMath')
    op.operation = 'MULTIPLY'
    op.name = 'opacity'
    op.inputs[1].default_value = 1.0
    nt.links.new(pw.outputs[0], op.inputs[0])
    nt.links.new(op.outputs[0], p.inputs['Alpha'])
    return m


DUST_M = dust_mat()


def card(name, mat, size=1.0):
    me = bpy.data.meshes.new(name)
    s = size / 2
    me.from_pydata([(-s, 0, -s), (s, 0, -s), (s, 0, s), (-s, 0, s)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.visible_shadow = False
    return o


DUST = [card(f'dust{i}', DUST_M) for i in range(SPEC['dust'])]


def dust(t, foot, edge, front):
    """Puffs at the keep's foot (`foot`, 0 to 1) and along the rising edge (`edge`, 0 to 1, at height `front`), facing the camera."""
    rot = cam.rotation_euler.copy()
    n = len(DUST)
    for i, o in enumerate(DUST):
        h = lambda k: hash1(i, 40 + k)
        o.rotation_euler = rot
        o.rotation_euler.rotate_axis('X', math.pi / 2)
        a = h(1) * math.tau
        if i < n * 0.6:
            life = (h(2) + t * 0.35) % 1.0
            r = W_NEW / 2 + 1.5 + life * (3 + 5 * foot) * (0.6 + h(3))
            z = 0.5 + life * (2.5 + 3 * foot)
            size = (2.5 + 5 * life) * (0.7 + h(4)) * (0.5 + 0.8 * foot)
            k = foot * math.sin(math.pi * life)
        else:
            life = (h(2) + t * 0.6) % 1.0
            r = W_NEW / 2 + 0.6 + life * 3.0
            z = front - life * 4.0
            size = (1.5 + 3 * life) * (0.7 + h(4))
            k = edge * math.sin(math.pi * life) * 0.8
        o.location = (math.cos(a) * r, Y0 + math.sin(a) * r, z)
        o.scale = (size, size, size) if k > 0.01 else (0, 0, 0)
        o['k'] = k
    # (one material: the strongest puff's opacity is the shared one, so the puffs fade together; each one's own life is in its size)
    DUST_M.node_tree.nodes['opacity'].inputs[1].default_value = 0.9 * max([o['k'] for o in DUST] + [0.0])


# ---- the birds over the keep, and gold motes from its crown (the later films) ---------------------------------------------------------
RAVENS = []
for i in range(SPEC['ravens']):
    # (the kit's raven with its wings open, its parts held by one empty that flies it)
    holder = bpy.data.objects.new(f'raven{i}', None)
    sc.collection.objects.link(holder)
    for o in kit.built(ns, lambda: ns['raven'](0, 0, 0, 0.0, 1.0, 0.5)):
        o.parent = holder
    RAVENS.append(holder)
MOTE_M = bpy.data.materials.new('mote')
MOTE_M.use_nodes = True
_p = MOTE_M.node_tree.nodes['Principled BSDF']
_p.inputs['Base Color'].default_value = (1.0, 0.8, 0.4, 1)
_p.inputs['Emission Color'].default_value = (1.0, 0.75, 0.35, 1)
_p.inputs['Emission Strength'].default_value = 25.0
MOTES = []
for i in range(SPEC['motes']):
    o = ns['ball'](0, 0, 0, 0.06, MOTE_M, sub=1)
    o.visible_shadow = False
    MOTES.append(o)


def birds(t):
    for i, holder in enumerate(RAVENS):
        a = t * (0.45 + 0.2 * hash1(i)) + i * math.tau / max(1, len(RAVENS))
        r = 14 + 8 * hash1(i, 2)
        z = TOP * 0.75 + 5 * hash1(i, 3) + math.sin(t * 1.3 + i) * 0.6
        holder.location = (math.cos(a) * r, Y0 + math.sin(a) * r, z)
        # (flying round anticlockwise: facing along the circle, banked into the turn)
        holder.rotation_euler = (0, -0.35, a + math.pi)


def motes(t, k):
    for i, o in enumerate(MOTES):
        h = lambda q: hash1(i, 70 + q)
        life = (h(1) + t * 0.25) % 1.0
        a = h(2) * math.tau + t * 0.3
        r = 1.0 + life * 9 * h(3)
        o.location = (math.cos(a) * r, Y0 + math.sin(a) * r, TOP - 1 - life * TOP * 0.8)
        s = k * math.sin(math.pi * life) * (0.6 + h(4))
        o.scale = (s, s, s)


# ---- the shots ------------------------------------------------------------------------------------------------------------------------
SECS = SPEC['secs']
CUT1, CUT2 = SECS * SPEC['cuts'][0], SECS * SPEC['cuts'][1]
GLINT = []


def orbit(az, dist, z, look_z, lens):
    a = math.radians(az)
    loc = KEEP + Vector((math.sin(a) * dist, -math.cos(a) * dist, z))
    look = KEEP + Vector((0, 0, look_z))
    aim(cam, loc, look, lens)
    cam.data.dof.focus_distance = (look - loc).length
    return loc, look


def frame(t):
    """Everything set for the film's time `t`; returns where the glint is on the screen (or None)."""
    climb = SPEC['climb']
    sweep = SPEC['orbit']
    glass_power(0.0)
    haze_at(ns, 1.0)
    sun_at(ns, 0.0)
    birds(t)
    fly(t, 0.0)
    motes(t, 0.0)
    if t < CUT1:
        # A: the keep as it stands; the scaffold climbs its sides
        k = t / CUT1
        rise(0.0)
        show(C['old'], True)
        scaf_to(lerp(0.0, H_OLD + 1.0, ease(seg(k, 0.35, 1.0))))
        dist = lerp(2.5, 2.1, ease(k)) * TOP + 20
        orbit(-35 - sweep * 0.25 + sweep * 0.25 * ease(k), dist, lerp(0.75, 0.55, ease(k)) * TOP + 8, H_OLD * 0.55, 32)
        dust(t, 0.25 * seg(k, 0.4, 1.0), 0.0, 0.0)
        fly(t, 0.0)
        return None
    if t < CUT2:
        # B: the rise
        k = (t - CUT1) / (CUT2 - CUT1)
        front = lerp(0.0, FULL, ease(seg(k, 0.05, 0.92)))
        rise(front)
        scaf_to(min(H_NEW + 2.5, max(H_OLD + 1.0, front + 1.5)))
        dist = lerp(1.5, 1.85, ease(k)) * TOP + 5
        z = lerp(max(20.0, 0.6 * TOP), (0.65 + 0.25 * climb) * TOP + 6, ease(k))
        if SPEC.get('over'):
            # (the full castle's buildings stand tall round the keep: the rise is seen from over them, its whole height clear)
            z = lerp(SPEC['over'] * TOP, (SPEC['over'] + 0.2) * TOP, ease(k))
        look_z = clamp(front * 0.6, H_OLD * 0.45, TOP * 0.55)
        orbit(42 + sweep * 0.2 * ease(k), dist, z, look_z, 26)
        dust(t, 0.6 + 0.4 * climb * math.sin(math.pi * k), 1.0 if 0.05 < k < 0.95 else 0.0, front)
        unfurl(0.0)
        return None
    # C: the crown, and the settle into the map's view
    k = (t - CUT2) / (SECS - CUT2)
    rise(FULL + 1.0)
    for o in C['old']:
        o.hide_render = True
    scaf_to(H_NEW + 2.5, drop=ease(seg(k, 0.0, 0.22)))
    dust(t, 0.9 * (1 - seg(k, 0.15, 0.5)), 0.0, 0.0)
    unfurl(seg(k, 0.08, 0.32))
    fly(t, ease(seg(k, 0.1, 0.35)))
    lit = ease(seg(k, 0.15, 0.4)) * (1 - 0.85 * ease(seg(k, 0.6, 0.95)))
    glass_power(lit)
    motes(t, ease(seg(k, 0.15, 0.35)) * (1 - seg(k, 0.6, 0.9)))
    settle = seg(k, 0.42, 0.93)
    dist0 = 1.8 * TOP + 10
    a = math.radians(-62 + 22 * ease(seg(k, 0.0, 0.42)))
    start_loc = KEEP + Vector((math.sin(a) * dist0, -math.cos(a) * dist0, (0.35 + 0.15 * SPEC['climb']) * TOP + 6))
    start_look = KEEP + Vector((0, 0, TOP * 0.5))
    map_view(ns, cam, 1.0 if k >= 0.95 else settle, start_loc, start_look, 28)
    cam.data.dof.use_dof = settle < 0.5
    cam.data.dof.focus_distance = (start_look - start_loc).length
    sun_at(ns, ease(settle))
    haze_at(ns, 1.0 - ease(seg(settle, 0.0, 0.35)))
    # (the glint: on the highest finial, as the lights come on)
    g = seg(k, 0.2, 0.42)
    if 0 < g < 1:
        top_pt = Vector((0, Y0, TOP + 0.2))
        bpy.context.view_layer.update()
        p = world_to_camera_view(sc, cam, top_pt)
        return {'x': p.x, 'y': 1 - p.y, 'k': math.sin(math.pi * g)}
    return None


def main():
    out = os.path.join(OUT, NAME)
    os.makedirs(out, exist_ok=True)
    n = int(round(SECS * FPS))
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    done = 0
    for f in range(n):
        if (only and f not in only) or (not only and f % step):
            continue
        path = os.path.join(out, f'f{f:04d}.png')
        if os.environ.get('RESUME') and os.path.exists(path):
            continue
        g = frame(f / FPS)
        # (seen from high over the town the land's edge drops further below the eye: the horizon drops with it, so no sky shows between)
        follow(RING, cam, drop=85.0 if SPEC.get('over') and CUT1 <= f / FPS < CUT2 else 60.0)
        json.dump(g, open(path[:-4] + '.json', 'w'))
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print('frame', f, flush=True)
        done += 1
        if chunk and done >= chunk:
            sys.exit(3)
    print('frames', n)


main()
