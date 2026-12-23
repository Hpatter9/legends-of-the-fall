"""THE CATHEDRAL IS HIM: the nave, built from code in Blender (Cycles, on the processor). Metres; +y goes up the nave to the altar, +z up. Its pillars are forelegs, its
capitals and vaults are bone: everything that will turn out to be him is hung with the same scales from the first."""
import math
import os
import bpy
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(HERE, 'work')
PI, TAU = math.pi, math.tau
BAY, HALF, SPRING, APEX, BAYS = 15.0, 11.0, 30.0, 47.0, 7
R = np.random.default_rng(7)


def reset(w=720, h=1280, spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.volume_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 0; c.use_light_tree = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = 'AgX' if False else 'Standard'; s.render.film_transparent = False
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (0.010, 0.004, 0.020, 1); bg.inputs[1].default_value = 1.0
    return s


# ---- matter ---------------------------------------------------------------------------------------------------------------------------------------
def mat(name, build):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); N = lambda t, **k: _node(nt, t, k); L = nt.links.new; build(N, L, out); return m


def _node(nt, t, k):
    n = nt.nodes.new('ShaderNode' + t)
    for a, v in k.items():
        if a.startswith('i_'): n.inputs[a[2:].replace('_', ' ')].default_value = v
        else: setattr(n, a, v)
    return n


def bsdf(N, base=(0.02, 0.018, 0.024), rough=0.5, metal=0.0, spec=0.5):
    b = N('BsdfPrincipled'); b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec; return b


def scale_mat(seam=0.0, name='scale'):
    """Scales, and stone that is scales: near black, a violet sheen on it, worn and pitted; `seam`: how much violet burns up between them (told by each mesh's `heat`)."""
    def b(N, L, out):
        p = bsdf(N, rough=0.42, spec=0.55); tc = N('TexCoord'); n1 = N('TexNoise', i_Scale=0.55, i_Detail=6.0, i_Roughness=0.65); n2 = N('TexNoise', i_Scale=6.0, i_Detail=8.0, i_Roughness=0.7); L(tc.outputs['Object'], n1.inputs['Vector']); L(tc.outputs['Object'], n2.inputs['Vector'])
        r = N('ValToRGB'); r.color_ramp.elements[0].color = (0.012, 0.010, 0.016, 1); r.color_ramp.elements[1].color = (0.072, 0.058, 0.082, 1); r.color_ramp.elements[0].position = 0.35; r.color_ramp.elements[1].position = 0.72; L(n1.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color'])
        q = N('MapRange', i_From_Min=0.3, i_From_Max=0.7, i_To_Min=0.26, i_To_Max=0.62); L(n2.outputs[0], q.inputs[0]); L(q.outputs[0], p.inputs['Roughness']); bu = N('Bump', i_Strength=0.45, i_Distance=0.05); L(n2.outputs[0], bu.inputs['Height']); L(bu.outputs[0], p.inputs['Normal'])
        L(p.outputs[0], out.inputs[0])
    return mat(name, b)


def stone_mat():
    def b(N, L, out):
        p = bsdf(N, rough=0.75); tc = N('TexCoord'); n = N('TexNoise', i_Scale=0.8, i_Detail=9.0, i_Roughness=0.68); L(tc.outputs['Object'], n.inputs['Vector']); r = N('ValToRGB'); r.color_ramp.elements[0].color = (0.018, 0.014, 0.024, 1); r.color_ramp.elements[1].color = (0.105, 0.085, 0.110, 1); r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[1].position = 0.75; L(n.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color']); bu = N('Bump', i_Strength=0.6, i_Distance=0.12); L(n.outputs[0], bu.inputs['Height']); L(bu.outputs[0], p.inputs['Normal']); L(p.outputs[0], out.inputs[0])
    return mat('stone', b)


def floor_mat():
    """Old polished flags, wet with light: the windows lie down in them."""
    def b(N, L, out):
        p = bsdf(N, base=(0.03, 0.025, 0.034), rough=0.2, spec=0.7); tc = N('TexCoord'); br = N('TexBrick', i_Scale=1.0, offset=0.5); br.inputs['Color1'].default_value = (0.040, 0.034, 0.046, 1); br.inputs['Color2'].default_value = (0.018, 0.015, 0.022, 1); br.inputs['Mortar'].default_value = (0.003, 0.003, 0.004, 1); br.inputs['Mortar Size'].default_value = 0.02; br.inputs['Brick Width'].default_value = 2.4; br.inputs['Row Height'].default_value = 1.6
        L(tc.outputs['Object'], br.inputs['Vector']); L(br.outputs[0], p.inputs['Base Color']); n = N('TexNoise', i_Scale=0.9, i_Detail=8.0, i_Roughness=0.7); L(tc.outputs['Object'], n.inputs['Vector']); q = N('MapRange', i_From_Min=0.35, i_From_Max=0.7, i_To_Min=0.10, i_To_Max=0.45); L(n.outputs[0], q.inputs[0]); L(q.outputs[0], p.inputs['Roughness'])
        bu = N('Bump', i_Strength=0.35, i_Distance=0.03); L(br.outputs[1], bu.inputs['Height']); bu.invert = True; L(bu.outputs[0], p.inputs['Normal']); L(p.outputs[0], out.inputs[0])
    return mat('floor', b)


def glass_mat(i, glow=2.2, through=1.0):
    def b(N, L, out):
        t = N('TexImage'); t.image = bpy.data.images.load(os.path.join(WORK, f'lancet-{i}.png'), check_existing=True); t.extension = 'EXTEND'; uv = N('UVMap'); L(uv.outputs[0], t.inputs[0]); e = N('Emission', i_Strength=glow); L(t.outputs[0], e.inputs[0]); tr = N('BsdfTransparent'); mx = N('MixRGB', blend_type='MULTIPLY') if False else None
        sc = N('VectorMath', operation='SCALE'); sc.inputs['Scale'].default_value = through; L(t.outputs[0], sc.inputs[0]); L(sc.outputs[0], tr.inputs[0]); a = N('AddShader'); L(e.outputs[0], a.inputs[0]); L(tr.outputs[0], a.inputs[1]); L(a.outputs[0], out.inputs[0])
    return mat(f'glass{i}-{glow}-{through}', b)


def black_mat():
    return mat('black', lambda N, L, out: L(bsdf(N, base=(0.004, 0.003, 0.005), rough=0.85, spec=0.2).outputs[0], out.inputs[0]))


def emit_mat(name, col, k):
    return mat(name, lambda N, L, out: L(N('Emission', i_Color=(*col, 1), i_Strength=k).outputs[0], out.inputs[0]))


# ---- making things ----------------------------------------------------------------------------------------------------------------------------------
def mesh(name, v, f, m=None, smooth=False, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v] if not isinstance(v, np.ndarray) else v.tolist(), [], f if isinstance(f, list) else f.tolist())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None: l = me.uv_layers.new(name='uv'); co = np.asarray(uv, float)[np.array([x.vertex_index for x in me.loops])]; l.data.foreach_set('uv', co.ravel())
    if m: me.materials.append(m)
    me.update(); return me


def put(me, loc=(0, 0, 0), rot=(0, 0, 0), s=(1, 1, 1), M=None):
    o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o)
    if M is not None: o.matrix_world = M
    else: o.location, o.rotation_euler, o.scale = loc, rot, s
    return o


def plate():
    """One scale: a shield, its point down (-y), its root under the one above; bellied, a ridge down it. About 1 by 1; +z is out."""
    v, f = [], []; nx, ny = 6, 6
    for j in range(ny + 1):
        t = j / ny; y = 0.62 - 1.24 * t; w = 0.56 * (1 - max(0, (t - 0.45) / 0.55) ** 1.7) * (0.90 + 0.10 * math.sin(t * PI)) + 0.012
        for i in range(nx + 1):
            q = i / nx * 2 - 1; x = q * w; z = 0.20 * (1 - q * q) * (0.35 + 0.65 * t) + 0.10 * (1 - abs(q)) ** 3 * (0.4 + t) + 0.16 * t
            v.append((x, y, z))
    n = len(v); v += [(x * 0.96, y, z - 0.09) for x, y, z in v]
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + nx + 1, a + nx + 2, a + 1)); f.append((n + a, n + a + 1, n + a + nx + 2, n + a + nx + 1))
    ring = [i for i in range(nx + 1)] + [j * (nx + 1) + nx for j in range(1, ny + 1)] + [ny * (nx + 1) + i for i in range(nx - 1, -1, -1)] + [j * (nx + 1) for j in range(ny - 1, 0, -1)]
    for a, b in zip(ring, ring[1:] + ring[:1]): f.append((a, b, n + b, n + a))
    return np.array(v), f


PLATE = plate()


def hung(frames, name='scales', m=None):
    """A mesh of many plates: `frames` an array of (n, 4, 4)."""
    pv, pf = PLATE; F = np.asarray(frames, float); n = len(F); h = np.c_[pv, np.ones(len(pv))]; V = np.einsum('nij,kj->nki', F, h)[..., :3].reshape(-1, 3); k = len(pv); fs = [tuple(x + i * k for x in q) for i in range(n) for q in pf]
    return mesh(name, V, fs, m or scale_mat(), smooth=False)


def frame(p, out, up, sx, sy, sz=1.0, tilt=0.0, roll=0.0):
    """A plate's frame at `p`: its belly to `out`, its root to `up`; tilted off the body by `tilt`."""
    o = np.asarray(out, float); o /= np.linalg.norm(o); u = np.asarray(up, float); u = u - o * u.dot(o); u /= np.linalg.norm(u) or 1; c, s = math.cos(tilt), math.sin(tilt); u, o = u * c + o * -s * -1 * 0 + u * 0 - o * 0 if tilt == 0 else u * c + -o * s, o * c + u * s
    r = np.cross(u, o); c, s = math.cos(roll), math.sin(roll); r, u = r * c + u * s, u * c - r * s; M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = r * sx, u * sy, o * sz, p; return M


def limb(path, radius, size=1.0, squash=1.0, seed=1, spine=None, name='limb', m=None, cover=1.42):
    """A limb hung with scales along `path` (a function of 0..1 to a point), `radius` a function of 0..1; its scales point back down the path. `size`: how wide one is, of the radius' round."""
    r = np.random.default_rng(seed); fr = []; N = 260; P = np.array([path(i / N) for i in range(N + 1)]); D = np.linalg.norm(np.diff(P, axis=0), axis=1); S = np.r_[0, np.cumsum(D)]; Ltot = S[-1]; at = 0.0; ref = np.array([0.0, 1.0, 0.0]); row = 0
    while at < Ltot:
        t = np.interp(at, S, np.linspace(0, 1, N + 1)); i = min(N - 1, int(t * N)); p = P[i] + (P[i + 1] - P[i]) * (t * N - i); d = P[i + 1] - P[i]; d /= np.linalg.norm(d); rad = radius(t); a1 = ref - d * ref.dot(d); a1 /= np.linalg.norm(a1); a2 = np.cross(d, a1); n = max(5, round(TAU * rad / (0.86 * size))); w = TAU * rad / n
        for k in range(n):
            a = (k + 0.5 * (row % 2) + 0.10 * (r.random() - 0.5)) / n * TAU; o = a1 * math.cos(a) + a2 * math.sin(a) * squash; o = o / np.linalg.norm(o); q = p + (a1 * math.cos(a) + a2 * math.sin(a) * squash) * rad; j = 0.90 + 0.22 * r.random(); fr.append(frame(q, o, d, w * 1.16 * j, w * cover * j, w * 1.0, tilt=0.16 + 0.10 * r.random(), roll=0.10 * (r.random() - 0.5)))
        at += w * 0.72; row += 1
    return hung(fr, name, m)


def tube(path, radius, n=10, seg=90, name='tube', m=None, knuckle=0.0, freq=0.0, squash=1.0, ref=(0, 1, 0), smooth=True):
    """Bone: a round along `path`, swelling at its knuckles."""
    v, f = [], []; ref = np.array(ref, float); P = np.array([path(i / seg) for i in range(seg + 1)])
    for i in range(seg + 1):
        d = P[min(seg, i + 1)] - P[max(0, i - 1)]; d /= np.linalg.norm(d); a1 = ref - d * ref.dot(d); a1 /= np.linalg.norm(a1); a2 = np.cross(d, a1); t = i / seg; k = radius(t) * (1 + knuckle * max(0, math.cos(t * freq * TAU)) ** 6)
        for j in range(n): a = j / n * TAU; v.append(P[i] + (a1 * math.cos(a) * squash + a2 * math.sin(a)) * k)
    for i in range(seg):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    f += [tuple(range(n - 1, -1, -1)), tuple(seg * n + j for j in range(n))]; return mesh(name, np.array(v), f, m or bone_mat(), smooth)


def bone_mat():
    def b(N, L, out):
        p = bsdf(N, rough=0.5, spec=0.5); tc = N('TexCoord'); n = N('TexNoise', i_Scale=2.2, i_Detail=8.0, i_Roughness=0.7); L(tc.outputs['Object'], n.inputs['Vector']); r = N('ValToRGB'); r.color_ramp.elements[0].color = (0.020, 0.015, 0.024, 1); r.color_ramp.elements[1].color = (0.130, 0.098, 0.110, 1); r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[1].position = 0.75; L(n.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color']); bu = N('Bump', i_Strength=0.7, i_Distance=0.12); L(n.outputs[0], bu.inputs['Height']); L(bu.outputs[0], p.inputs['Normal']); L(p.outputs[0], out.inputs[0])
    return mat('bone', b)


def spike(l=1.0, r=0.2, bend=0.35, name='spike', m=None):
    return tube(lambda t: np.array([bend * l * t * t, 0, l * t]), lambda t: r * (1 - t) ** 0.8 + 0.004, n=8, seg=14, name=name, m=m or scale_mat())


def arch(x0, x1, y0, y1, spring, apex, sharp=1.0):
    """A pointed arch from one side to the other, as a path of 0..1."""
    def p(t):
        s = -1 if t < 0.5 else 1; q = 1 - abs(t - 0.5) * 2; a = q * PI / 2 * 0.92; r = 1 / (1 - math.cos(PI / 2 * 0.92)); k = 1 - (1 - math.cos(a)) * r; z = math.sin(a) / math.sin(PI / 2 * 0.92); m = (x0 + x1) / 2; x = m + s * (x1 - x0) / 2 * k; return np.array([x, y0 + (y1 - y0) * t, spring + (apex - spring) * z])
    return p


def lancet_pts(w, z0, spring, apex, n=14):
    """The outline of a window, from the sill's left round over the point."""
    a = [(-w / 2, z0)]; ar = arch(-w / 2, w / 2, 0, 0, spring, apex); a += [(p[0], p[2]) for p in (ar(i / n) for i in range(n + 1))]; a.append((w / 2, z0)); return a


# ---- the nave ---------------------------------------------------------------------------------------------------------------------------------------
WIN = dict(w=8.2, z0=4.0, spring=23.0, apex=33.0)
WALL = 0.7      # (how far behind the pillars' middles the walls stand: near, so the windows are seen between them)


def wall_mesh():
    """A bay of wall with its window cut out of it: in its own x (along the nave), z; thick inwards."""
    p = lancet_pts(**WIN); hw, top = BAY / 2, APEX + 2; v = [(x, 0, z) for x, z in p]; n = len(p); outer = []
    for x, z in p:
        i = len(outer); t = i / (n - 1); outer.append((-hw, 0, min(top, WIN['z0'] + (top - WIN['z0']) * min(1, t * 2.4))) if t < 0.42 else (hw, 0, min(top, WIN['z0'] + (top - WIN['z0']) * min(1, (1 - t) * 2.4))) if t > 0.58 else (-hw + BAY * (t - 0.42) / 0.16, 0, top))
    v += outer; f = [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)]; b = len(v); v += [(-hw, 0, 0), (hw, 0, 0)]; f += [(0, b, n), (0, n - 1, b + 1, b), (n - 1, 2 * n - 1, b + 1)]
    c = len(v); v += [(x * 1.16, -1.3, z if z == WIN['z0'] else z + 0.45) for x, z in p]; f += [(i, i + 1, c + i + 1, c + i) for i in range(n - 1)] + [(n - 1, 0, c, c + n - 1)]
    return mesh('wall', np.array(v, float), f, stone_mat())


def window_mesh(i, glow):
    p = lancet_pts(**WIN, n=24); zs = [z for _, z in p]; h = max(zs) - WIN['z0']; v = [(x, 0, z) for x, z in p]; uv = [(x / WIN['w'] + 0.5, (z - WIN['z0']) / h) for x, z in p]; v.append((0, 0, WIN['z0'] + h * 0.4)); uv.append((0.5, 0.4)); n = len(p); return mesh(f'win{i}', np.array(v), [(k, (k + 1) % n, n) for k in range(n)], glass_mat(i, glow), uv=uv)


def seam_mat(k=3.0, name='seam'):
    """What burns under his scales: violet, in patches that breathe."""
    def b(N, L, out):
        tc = N('TexCoord'); n = N('TexNoise', i_Scale=0.8, i_Detail=4.0); L(tc.outputs['Object'], n.inputs['Vector']); q = N('MapRange', i_From_Min=0.43, i_From_Max=0.72, i_To_Min=0.0, i_To_Max=k); L(n.outputs[0], q.inputs[0]); e = N('Emission', i_Color=(0.36, 0.05, 1.0, 1)); L(q.outputs[0], e.inputs['Strength']); L(e.outputs[0], out.inputs[0])
    return mat(f'{name}{k}', b)


def leg_core(k=3.0):
    return tube(lambda t: np.array([0.0, 0.0, SPRING * 0.86 * t]), lambda t: 1.47 + 0.68 * math.exp(-t * 14), n=24, seg=30, name='core', m=seam_mat(k))


def leg(seed=1, detail=1.0):
    """A pillar that is a foreleg, standing at the origin: an ankle, a long shin of scales, a knee where the capital is."""
    rad = lambda t: 1.45 + 0.70 * math.exp(-t * 16) - 0.22 * math.sin(t * PI) + 1.15 * max(0, (t - 0.86) / 0.14) ** 1.6 + 0.30 * math.exp(-((t - 0.80) / 0.03) ** 2)
    return limb(lambda t: np.array([0.0, 0.0, SPRING * t + 0.4]), rad, size=1.05 / detail, seed=seed, name=f'leg{seed}')


def horn_mat():
    def b(N, L, out):
        p = bsdf(N, base=(0.012, 0.009, 0.014), rough=0.2, spec=0.9); tc = N('TexCoord'); m = N('Mapping'); m.inputs['Scale'].default_value = (0.5, 6, 6); n = N('TexNoise', i_Scale=1.4, i_Detail=7.0, i_Roughness=0.6); L(tc.outputs['Object'], m.inputs[0]); L(m.outputs[0], n.inputs['Vector']); q = N('MapRange', i_From_Min=0.3, i_From_Max=0.75, i_To_Min=0.14, i_To_Max=0.5); L(n.outputs[0], q.inputs[0]); L(q.outputs[0], p.inputs['Roughness']); bu = N('Bump', i_Strength=0.5, i_Distance=0.05); L(n.outputs[0], bu.inputs['Height']); L(bu.outputs[0], p.inputs['Normal']); L(p.outputs[0], out.inputs[0])
    return mat('horn', b)


def talon(l, r, name='talon', hook=1.0):
    """A hooked blade of horn, from its root at the origin out along +x and down."""
    def path(t): a = t * 1.75 * hook; return np.array([l * 0.62 * math.sin(a), 0, l * 0.62 * (math.cos(a) - 1) + l * 0.16 * math.sin(t * PI)])
    return tube(path, lambda t: r * (1 - t) ** 0.62 * (1 - 0.12 * t) + 0.004, n=16, seg=44, name=name, m=horn_mat(), squash=0.62)


def toe(l, r, arch_=0.9, seed=1, size=0.40, name='toe'):
    """One toe along +x from the origin: two joints, their knuckles high, hung with scales, a crest of spikes on it; (its meshes, where its talon goes, how that is turned)."""
    P = [np.array(p, float) for p in ((0, 0, r * 0.9), (l * 0.34, 0, r * 0.9 + l * 0.30 * arch_), (l * 0.66, 0, r * 0.75 + l * 0.22 * arch_), (l * 0.98, 0, r * 0.62))]
    def path(t):
        q = [P[0] * 2 - P[1]] + P + [P[3] * 2 - P[2]]; k = min(2, int(t * 3)); u = t * 3 - k; a, b, c, d = q[k:k + 4]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
    rad = lambda t: r * (1.0 - 0.34 * t + 0.20 * math.exp(-((t - 0.36) / 0.08) ** 2) + 0.18 * math.exp(-((t - 0.69) / 0.07) ** 2)); out = [limb(lambda t: path(1 - t), lambda t: rad(1 - t), size=size, seed=seed, name=name)]
    out.append(tube(path, lambda t: rad(t) * 0.97, n=14, seg=30, name=name + 'core', m=scale_mat()))
    tip = path(1.0); return out, tip, rad(1.0)


def claw(k=1.0, seed=3, spread=(-0.78, -0.27, 0.24, 0.74), arch_=0.9, hook=1.0):
    """His foot, as large as a cart: four toes, each with its talon. Forward is +x. A list of (mesh, turn, how far out, how high)."""
    out = []
    for i, a in enumerate(spread):
        l, r = (3.3, 4.1, 4.0, 3.1, 2.6)[i] * k, (0.78, 0.88, 0.86, 0.74, 0.80)[i] * k; ms, tip, tr = toe(l, r, arch_, seed + i, size=0.42 * k, name=f'toe{seed}{i}'); out += [(m, a, 0, 0) for m in ms]; out.append((talon(2.9 * k, tr * 0.98, name=f'talon{seed}{i}', hook=hook), a, tip[0] - 0.25 * k, tip[2] + 0.15 * k))
        for h in range(3): out.append((spike(0.62 * k * (1 - 0.18 * h), 0.17 * k, -0.5, name='crest'), a, l * (0.20 + 0.20 * h), r * 1.75 + l * 0.24 * arch_ * math.sin((0.3 + 0.2 * h) * PI)))
    return out


def lay(parts, at, turn=0.0, M=None):
    """Set a claw's pieces down at `at`, turned (or by a whole frame)."""
    for me, a, l, z in parts:
        q = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((l, 0, z)); put(me, M=(M or Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')) @ q)


def host(rows, torch_every=3, seed=5, flame=True):
    """The men: cloaks, helms, spears; some with a torch. `rows`: (x, y, facing, size). Hands back where the torches burn."""
    r = np.random.default_rng(seed); bm = black_mat(); kinds = []
    for k in range(5):
        prof = [(0.40, 0.0), (0.36, 0.2), (0.30, 0.6), (0.27, 0.95), (0.275, 1.2), (0.26, 1.34), (0.19, 1.43), (0.09, 1.50)]; v, f = [], []; n = 44; lean = 0.06 * (r.random() - 0.3)
        for ra, z in prof: v += [(ra * (1 + 0.13 * (1 - z / 1.5) * math.cos(9 * j / n * TAU + 1.3 * z)) * math.cos(j / n * TAU) * 1.05, ra * (1 + 0.13 * (1 - z / 1.5) * math.cos(9 * j / n * TAU + 1.3 * z)) * math.sin(j / n * TAU) * 0.8 + lean * z, z) for j in range(n)]
        for i in range(len(prof) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
        def add(vv, ff): b = len(v); v.extend(vv); f.extend([tuple(b + q for q in x) for x in ff])
        b = [(0.135 * math.cos(a / 8 * TAU) * math.sin((c + 0.5) / 6 * PI), 0.14 * math.sin(a / 8 * TAU) * math.sin((c + 0.5) / 6 * PI) + lean * 1.6, 1.64 + 0.17 * math.cos((c + 0.5) / 6 * PI)) for c in range(6) for a in range(8)]; add(b, [(c * 8 + a, c * 8 + (a + 1) % 8, c * 8 + 8 + (a + 1) % 8, c * 8 + 8 + a) for c in range(5) for a in range(8)])
        add([(-0.02, lean * 1.7, 1.78), (0.02, lean * 1.7, 1.78), (0, -0.10 + lean, 1.98), (0, 0.10 + lean, 1.80)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)])
        if k % 5 != 4:
            sx = 0.36 if k % 2 else -0.36; t = 0.16 * (r.random() - 0.5); add([(sx + dx + z * t * 0.3, 0.12 + dy, z) for z in (0.1, 2.75) for dx, dy in ((-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); zt = 2.72; add([(sx + zt * t * 0.3 - 0.07, 0.12, zt), (sx + zt * t * 0.3 + 0.07, 0.12, zt), (sx + 3.15 * t * 0.3, 0.12, 3.15), (sx + zt * t * 0.3, 0.17, zt)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)])
        kinds.append(mesh(f'man{k}', np.array(v, float), f, bm))
    arm = tube(lambda t: np.array([0.24 + 0.16 * t, 0.10 + 0.22 * t, 1.30 + 0.95 * t]), lambda t: 0.055 - 0.02 * t, n=6, seg=5, name='arm', m=bm); fl = flame_mesh(); at = []
    for i, (x, y, a, s) in enumerate(rows):
        k = i % 5; put(kinds[k], (x, y, 0), (0, 0, a), (s, s, s))
        if i % torch_every == 0: put(arm, (x, y, 0), (0, 0, a), (s, s, s)); q = Matrix.Rotation(a, 3, 'Z') @ Vector((0.41, 0.33, 2.36)); p = Vector((x, y, 0)) + q * s; flame and put(fl, p, (0, 0, r.random() * 6), (s, s, s)); at.append(p)
    return at


def flame_mesh(k=26.0, name='flame'):
    v, f = [], []; n = 8; prof = [(0.03, 0), (0.085, 0.08), (0.10, 0.17), (0.075, 0.30), (0.035, 0.44), (0.004, 0.58)]
    for i, (r, z) in enumerate(prof): v += [(r * math.cos(j / n * TAU) + 0.03 * math.sin(i * 1.3), r * math.sin(j / n * TAU), z) for j in range(n)]
    for i in range(len(prof) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    return mesh(name, np.array(v), f, emit_mat(name, (1.0, 0.33, 0.055), k))


def lamp(p, col=(1.0, 0.45, 0.14), w=300, r=0.12):
    l = bpy.data.lights.new('lamp', 'POINT'); l.color, l.energy, l.shadow_soft_size = col, w, r; o = bpy.data.objects.new('lamp', l); o.location = p; bpy.context.scene.collection.objects.link(o); return o


def sun(d, col=(1.0, 0.86, 0.70), k=30.0, soft=0.6):
    l = bpy.data.lights.new('sun', 'SUN'); l.color, l.energy, l.angle = col, k, math.radians(soft); o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o


def haze(density=0.006, box=(30, 150, 60), at=(0, 45, 28), col=(0.75, 0.62, 0.9), g=0.45):
    def b(N, L, out): L(N('VolumeScatter', i_Color=(*col, 1), i_Density=density, i_Anisotropy=g).outputs[0], out.inputs['Volume'])
    x, y, z = (q / 2 for q in box); me = mesh('haze', np.array([(i, j, k) for i in (-x, x) for j in (-y, y) for k in (-z, z)], float), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat(f'haze{density}', b)); return put(me, at)


def camera(eye, at, fov=70, roll=0.0, dof=None):
    c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 4000; o = bpy.data.objects.new('cam', c); o.location = eye; o.rotation_euler = ((Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(roll, 3, 'Z')).to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance, c.dof.aperture_fstop = dof
    return o


def nave(glow=2.2, close=0.0, bays=BAYS, windows=True, apse=True, floor=True, first=-1):
    """All of it. `close`: how far the ribs have drawn in (0 to 1)."""
    legs = [leg(i + 1) for i in range(3)]; wall = wall_mesh(); wins = [window_mesh(i, glow) for i in range(4)]; bm = bone_mat()
    if floor: put(mesh('floor', np.array([(-40, -40, 0), (40, -40, 0), (40, 160, 0), (-40, 160, 0)], float), [(0, 1, 2, 3)], floor_mat()))
    ap = APEX - 13 * close; hx = HALF - 5.0 * close
    rib = tube(arch(-HALF, HALF, 0, 0, SPRING, APEX) if close == 0 else (lambda t: _drawn(t, close)), lambda t: 0.78, n=10, seg=90, name='rib', m=bm, knuckle=0.45, freq=9); ribs = limb((lambda t: arch(-HALF, HALF, 0, 0, SPRING, APEX)(t)) if close == 0 else (lambda t: _drawn(t, close)), lambda t: 0.84 + 0.22 * max(0, math.cos(t * 9 * TAU)) ** 4, size=0.62, seed=9, name='ribscale'); diag = [tube(lambda t, s=s: (arch(-HALF, HALF, -BAY / 2 * s, BAY / 2 * s, SPRING, APEX)(t) if close == 0 else _drawn(t, close) + np.array([0, BAY * s * (t - 0.5), 0])), lambda t: 0.40, n=8, seg=60, name='diag', m=bm, knuckle=0.5, freq=7) for s in (1, -1)]
    web = web_mesh(close); boss = spike(3.4, 0.55, 0.25, 'boss')
    for b in range(first, bays):
        y = b * BAY
        for s in (-1, 1):
            put(legs[(b * 2 + (s > 0)) % 3], (s * HALF, y, 0), (0, 0, b * 2.1 + s)); put(wall, (s * (HALF + WALL), y + BAY / 2, 0), (0, 0, PI / 2 * s))
            if windows: put(wins[(b + (s > 0) * 2) % 4], (s * (HALF + WALL), y + BAY / 2, 0), (0, 0, PI / 2 * s))
        put(ribs, (0, y, 0)); put(boss, (0, y, (APEX if not close else _drawn(0.5, close)[2]) - 0.4), (PI, 0, 0.4)); [put(d, (0, y + BAY / 2, 0)) for d in diag]; put(web, (0, y + BAY / 2, 0))
    if apse:
        y = bays * BAY - BAY / 2 + 4; put(mesh('end', np.array([(-40, 0, 0), (40, 0, 0), (40, 0, 70), (-40, 0, 70)], float), [(0, 1, 2, 3)], stone_mat()), (0, y + 0.4, 0))
        if windows:
            for x, k, w in ((-8.6, 0.92, 0), (8.6, 0.92, 2)): put(wins[w], (x, y, 2), (0, 0, 0), (0.55 * k, 1, 1.05 * k))
        put(mesh('dark', np.array([(x * 1.02, 0, z * 1.22 - 3) for x, z in lancet_pts(**WIN)], float), [tuple(range(len(lancet_pts(**WIN))))], mat('nothing', lambda N, L, out: L(N('Emission', i_Strength=0.0).outputs[0], out.inputs[0]))), (0, y - 0.1, 0))


def _drawn(t, k):
    p = arch(-HALF, HALF, 0, 0, SPRING, APEX)(t); q = 1 - abs(t - 0.5) * 2; p[0] *= 1 - 0.42 * k * math.sin(min(1, q * 1.5) * PI / 2); p[2] -= 15 * k * q ** 1.4; return p


def web_mesh(close=0.0):
    """The vault's skin between two ribs, slack as a wing's."""
    v, f = [], []; nx, ny = 40, 10; A = arch(-HALF, HALF, 0, 0, SPRING, APEX) if not close else (lambda t: _drawn(t, close))
    for j in range(ny + 1):
        q = j / ny * 2 - 1
        for i in range(nx + 1): p = A(i / nx); e = 1 - q * q; v.append((p[0] * (1 + 0.05 * e), q * BAY / 2, p[2] + 0.5 + 2.2 * e))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + 1, a + nx + 2, a + nx + 1))
    return mesh('web', np.array(v, float), f, stone_mat(), smooth=True)


# ---- him ---------------------------------------------------------------------------------------------------------------------------------------------
def card(name, at, w, k=1.0, face=None, flip=False, tint=(1, 1, 1), crop=(0, 0, 1, 1), alpha=1.0):
    """A painting of his, stood up in the world: its foot's middle at `at`, `w` wide, lit as it was painted (`k`)."""
    img = bpy.data.images.load(os.path.join(WORK, name + '.png'), check_existing=True); iw, ih = img.size; u0, v0, u1, v1 = crop; h = w * ih * (v1 - v0) / (iw * (u1 - u0)); u = (u1, u0) if flip else (u0, u1)
    def b(N, L, out):
        t = N('TexImage'); t.image = img; t.extension = 'CLIP'; uv = N('UVMap'); L(uv.outputs[0], t.inputs[0]); m = N('VectorMath', operation='MULTIPLY'); m.inputs[1].default_value = tint; L(t.outputs[0], m.inputs[0]); e = N('Emission', i_Strength=k); L(m.outputs[0], e.inputs[0]); tr = N('BsdfTransparent'); mx = N('MixShader'); a = N('Math', operation='MULTIPLY'); a.inputs[1].default_value = alpha; L(t.outputs[1], a.inputs[0]); L(a.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(e.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])
    o = put(mesh(f'card-{name}', np.array([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], float), [(0, 1, 2, 3)], mat(f'card-{name}-{k}-{tint}-{alpha}', b), uv=[(u[0], v0), (u[1], v0), (u[1], v1), (u[0], v1)]), at)
    o.visible_shadow = False; o.visible_diffuse = False
    if face: o.rotation_euler = face
    return o


def finger(a, b, bow, up):
    """A bone of his wing: from `a` to `b`, bowed `bow` along `up`, as an arch is."""
    a, b, up = (np.array(q, float) for q in (a, b, up)); return lambda t: a + (b - a) * t + up * bow * math.sin(PI * t ** 0.8)


def glass_uv_mat(i, k, name='wing', dark=0.0):
    def b(N, L, out):
        t = N('TexImage'); t.image = bpy.data.images.load(os.path.join(WORK, f'lancet-{i}.png'), check_existing=True); t.extension = 'REPEAT'; uv = N('UVMap'); L(uv.outputs[0], t.inputs[0]); e = N('Emission', i_Strength=k); L(t.outputs[0], e.inputs[0]); g = N('BsdfGlossy', i_Roughness=0.25); g.inputs[0].default_value = (0.25, 0.2, 0.3, 1); a = N('AddShader'); L(e.outputs[0], a.inputs[0]); L(g.outputs[0], a.inputs[1]); L(a.outputs[0], out.inputs[0])
    return mat(f'{name}{i}-{k}', b)


def wing(side, root, k=1.6, open_=1.0, size=1.0, seed=2):
    """A wing that was a row of arches: bones of the vaults, hung with scales at the arm, and the windows for its skin. Its fingers fan out from the wrist."""
    root = np.array(root, float); X = lambda x, y, z: np.array([side * x, y, z], float) * size; wrist = root + X(13 + 3 * open_, -3, 24 * open_ + 4); r = np.random.default_rng(seed)
    arm = finger(root, wrist, 5 * size, X(0.5, 0, 0.9)); put(limb(arm, lambda t: (2.3 - 0.9 * t) * size, size=1.3 * size, seed=seed, name='arm')); put(spike(6.5 * size, 0.9 * size, 0.5, 'thumb'), wrist, (0, 0.5 * side, 0 if side > 0 else PI))
    tips = [X(27, -8, 78), X(44, -5, 56), X(50, -2, 28), X(44, 1, -2), X(24, 3, -30)]; F = [finger(wrist, root + tip * (0.45 + 0.55 * open_), b * size, X(0.35, 0, 0.9)) for tip, b in zip(tips, (5, 9, 10, 8, 4))]
    for i, p in enumerate(F): put(tube(p, lambda t: (0.95 * (1 - t) ** 0.7 + 0.12) * size, n=10, seg=60, name='bone', m=bone_mat(), knuckle=0.35, freq=3)); put(spike(4.2 * size, 0.42 * size, 0.6, 'hook'), p(0.995), (0, side * (1.9 + 0.25 * i), 0))
    for i in range(len(F) - 1):   # (each skin between two bones: a window, its panes drawn out to the tips; its edge hung in points)
        a, b = F[i], F[i + 1]; n, m = 34, 14; v, f, uv = [], [], []
        for j in range(n + 1):
            t = j / n
            for q in range(m + 1): s = q / m; e = t * (1 - 0.20 * math.sin(PI * s) * t ** 3); p = a(e) * (1 - s) + b(e) * s; v.append(p + X(0, 2.6 * math.sin(PI * s) * t, 0)); uv.append((s, 0.05 + 0.92 * t))
        for j in range(n):
            for q in range(m):
                c = j * (m + 1) + q
                if r.random() > 0.035 + 0.10 * (j / n) ** 5: f.append((c, c + 1, c + m + 2, c + m + 1))
        put(mesh(f'skin{side}{i}', np.array(v), f, glass_uv_mat(i % 4, k), uv=uv))


def shards(n, seed, place, size=(0.4, 1.8), k=2.2):
    """Broken window: pieces of the glass itself, turning; `place(i, r)` where each is."""
    r = np.random.default_rng(seed)
    for g in range(4):
        v, f, uv = [], [], []
        for i in range(n // 4):
            p = np.array(place(i * 4 + g, r), float); s = r.uniform(*size) * (0.5 + r.random()); m = 3 + r.integers(0, 3); u = r.normal(size=3); u /= np.linalg.norm(u); w = np.cross(u, r.normal(size=3)); w /= np.linalg.norm(w); a0 = r.random() * TAU; b = len(v); c = r.random(2) * np.array([0.7, 0.9]) + 0.1
            for j in range(m): a = a0 + j / m * TAU + 0.5 * (r.random() - 0.5); q = s * (0.55 + 0.6 * r.random()); v.append(p + (u * math.cos(a) + w * math.sin(a)) * q); uv.append((c[0] + 0.16 * math.cos(a), c[1] + 0.04 * math.sin(a)))
            f.append(tuple(range(b, b + m)))
        put(mesh(f'shards{seed}{g}', np.array(v), f, glass_uv_mat(g, k, 'shard'), uv=uv))


def sky(at=(0, 170, 60), w=330, k=1.0, name='sky'):
    """What is over him when the roof has gone: a violet storm with fire at its heart (`sky.png`, `glass.py`)."""
    img = bpy.data.images.load(os.path.join(WORK, 'sky.png'), check_existing=True); h = w * img.size[1] / img.size[0]
    def b(N, L, out): t = N('TexImage'); t.image = img; uv = N('UVMap'); L(uv.outputs[0], t.inputs[0]); m = N('VectorMath', operation='MULTIPLY'); m.inputs[1].default_value = (1.10, 0.75, 0.62); L(t.outputs[0], m.inputs[0]); g = N('Gamma', i_Gamma=1.35); L(m.outputs[0], g.inputs[0]); e = N('Emission', i_Strength=k); L(g.outputs[0], e.inputs[0]); L(e.outputs[0], out.inputs[0])
    return put(mesh(name, np.array([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], float), [(0, 1, 2, 3)], mat(f'sky{k}', b), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]), at)


def ball(r=1.0, flat=0.8):
    """The palm of his hand: a round hung with small scales."""
    fr = []; n = 260
    for i in range(n): z = 1 - 2 * (i + 0.5) / n; a = i * 2.39996; o = np.array([math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z]); fr.append(frame(o * r * np.array([1, 1, flat]), o, np.array([0.01, 1, 0.3]), 0.34 * r, 0.42 * r, 0.3 * r, tilt=0.16))
    return hung(fr, 'palm')


def pit(at, r):
    """What is at the bottom: violet fire, white-gold at its heart."""
    def b(N, L, out):
        tc = N('TexCoord'); ln = N('VectorMath', operation='LENGTH'); L(tc.outputs['Object'], ln.inputs[0]); n = N('TexNoise', i_Scale=0.35, i_Detail=6.0); L(tc.outputs['Object'], n.inputs['Vector']); ad = N('Math', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = 1 / r; L(ln.outputs['Value'], ad.inputs[0]); sb = N('Math', operation='MULTIPLY_ADD'); sb.inputs[1].default_value = 0.7; sb.inputs[2].default_value = -0.35; L(n.outputs[0], sb.inputs[0]); L(sb.outputs[0], ad.inputs[2]); c = N('ValToRGB'); e = c.color_ramp.elements; e[0].position, e[0].color = 0.0, (1.0, 0.62, 0.20, 1); e[1].position, e[1].color = 1.0, (0.02, 0.0, 0.06, 1)
        for p, q in ((0.22, (1.0, 0.30, 0.10, 1)), (0.42, (0.55, 0.06, 0.95, 1)), (0.72, (0.16, 0.01, 0.42, 1))): x = c.color_ramp.elements.new(p); x.color = q
        L(ad.outputs[0], c.inputs[0]); em = N('Emission', i_Strength=2.6); L(c.outputs[0], em.inputs[0]); L(em.outputs[0], out.inputs[0])
    return put(mesh('pit', np.array([(math.cos(a / 48 * TAU) * r, math.sin(a / 48 * TAU) * r, 0) for a in range(48)]), [tuple(range(48))], mat('pit', b)), at)


def glow(at, w, h, col, k):
    """Light standing in the dust: a soft round of it on a sheet that hides nothing, so what is before it stands black."""
    def b(N, L, out):
        tc = N('TexCoord'); mp = N('Mapping'); mp.inputs['Scale'].default_value = (1 / w, 1, 1 / h); L(tc.outputs['Object'], mp.inputs['Vector']); g = N('TexGradient', gradient_type='SPHERICAL'); L(mp.outputs[0], g.inputs[0]); p = N('Math', operation='POWER'); p.inputs[1].default_value = 2.2; L(g.outputs[1], p.inputs[0]); m = N('Math', operation='MULTIPLY'); m.inputs[1].default_value = k; L(p.outputs[0], m.inputs[0]); e = N('Emission', i_Color=(*col, 1)); L(m.outputs[0], e.inputs[1]); t = N('BsdfTransparent'); a = N('AddShader'); L(e.outputs[0], a.inputs[0]); L(t.outputs[0], a.inputs[1]); L(a.outputs[0], out.inputs[0])
    o = put(mesh('glow', np.array([(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], float), [(0, 1, 2, 3)], mat(f'glow{w}{col}', b)), at); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o


def slab(k):
    """One of the floor's flags, broken out: six kinds."""
    me = bpy.data.meshes.get(f'slab{k}')
    if me: return me
    r = np.random.default_rng(40 + k); n = 5 + k % 3; a = np.sort((np.arange(n) + 0.5 * r.random(n)) / n * TAU); p = np.c_[np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.6 * 1.05, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.6 * 0.86] * (0.9 + 0.2 * r.random((n, 1))); v = [(x, y, 0.2) for x, y in p] + [(x * 0.92, y * 0.92, -0.25 - 0.2 * r.random()) for x, y in p]
    return mesh(f'slab{k}', np.array(v), [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], floor_mat())


def chain(path, link=0.9, m=None):
    """A chain along `path`, link by link."""
    m = m or mat('iron', lambda N, L, out: L(bsdf(N, base=(0.05, 0.045, 0.06), rough=0.3, metal=0.9).outputs[0], out.inputs[0])); N_ = 400; P = np.array([path(i / N_) for i in range(N_ + 1)]); S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    key = f'link{link}'; me = bpy.data.meshes.get(key) or tube(lambda t: np.array([0, 0.30 * link * math.sin(t * TAU), 0.62 * link * math.cos(t * TAU)]), lambda t: 0.105 * link, n=7, seg=22, name=key, m=m, ref=(1, 0, 0)); n = int(S[-1] / (0.92 * link))
    for i in range(n): t = (i + 0.5) / n; at = t * S[-1]; p = np.array([np.interp(at, S, P[:, c]) for c in range(3)]); q = np.array([np.interp(at + 0.1, S, P[:, c]) for c in range(3)]) - p; R_ = Vector(q).to_track_quat('Z', 'Y').to_matrix().to_4x4(); put(me, M=Matrix.Translation(p) @ R_ @ Matrix.Rotation((i % 2) * PI / 2 + 0.2 * math.sin(i), 4, 'Z'))


def render(path, spp=None):
    s = bpy.context.scene
    if spp: s.cycles.samples = spp
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
