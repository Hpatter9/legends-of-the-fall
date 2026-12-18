"""ENDING-ROAD-FILMS (docs/notes/ending-road-films.md): two films shot in Blender on the owner's paintings, in EIDOLON-FILM's style.
  the-ending     (36 s) the last of the nine armies beaten: the siege lifted, the banners laid down, the heroes on the walls, the king, dawn.
  the-long-road  (16 s) the first walk of the Long Road: the warband setting out, the lands of every army, waystones lit into the dark.

Run (tools/ending-road-films/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/ending-road-films/films.py <film> <out dir>
    FRAMES=0,30,60 only those; STEP=6 every sixth; W=360 H=640 small; SAMPLES=8; RESUME=1 keeps frames rendered; CHUNK=60 stops after 60
Each shot builds its own scene and moves everything by its time `t`: any frame renders alone and the same every time.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from stage import reset as stage_reset
from stage import (FPS, Embers, Fire, aim, box, camera, clamp, ease, flicker, glow_mat, hash1, lerp, lerpv, light, mesh_op, new_mat, plane,
                   render_frame, seg, set_emit, stone_mat, tick_volume, volume_box, volume_mat, wobble)
from props import wood_mat, worn_metal
from kit import (Cloth, backdrop, cloth_mat, figure, flag_mat, flying, hanging, lying, masonry_mat, road_mat, road_x, set_tint, waystone,
                 waystone_mat, world_colour, world_fog)
from emblems import ARMY_ORDER

FILM, OUT = sys.argv[-2], sys.argv[-1]
# (a ruler's own cut of the ending, `the-ending-<ruler>`: the same film with that ruler on the tower; RULER= picks it too)
RULER = FILM[len('the-ending-'):] if FILM.startswith('the-ending-') else os.environ.get('RULER', 'iron_stag')
BASE = 'the-ending' if FILM.startswith('the-ending') else FILM

NIGHT = (0.32, 0.38, 0.62)
DAWN = (1.0, 0.78, 0.62)
GOLD = (1.0, 0.86, 0.7)


def reset(**kw):
    """The kit's empty scene, its fog not shadowing the light through it: a low sun crossing a fogged world in EEVEE goes black (the
    volume's shadow of a whole valley of fog), so the fog here only scatters and glows."""
    sc = stage_reset(**kw)
    sc.eevee.use_volumetric_shadows = False
    return sc


def ground(name, mat, w=80, d=120, z=0.0, y=40, x=0.0):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (x, y, z)
    return ob


def pole(name, a, b, r=0.045, mat=None):
    """A wooden pole from `a` to `b`."""
    from mathutils import Vector
    va, vb = Vector(a), Vector(b)
    d = vb - va
    ob = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name, mat or wood_mat(name + '_w'), vertices=12, radius=r, depth=d.length, location=(va + vb) / 2)
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return ob


def finial(name, loc, mat):
    """A spear-head finial on a banner pole (a turned point of old brass)."""
    from props import lathe
    ob = lathe(name, [(0.0, 0.0), (0.05, 0.0), (0.07, 0.04), (0.03, 0.08), (0.06, 0.16), (0.0, 0.36)], mat, steps=16)
    ob.location = loc
    return ob


def char_mat(name):
    """Charred wood: near black, its cracks glowing orange (a Voronoi's edges, broken by a noise)."""
    from kit import _math
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.02, 0.015, 0.012, 1)
    p.inputs['Roughness'].default_value = 0.95
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = 14.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 5.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    crack = _math(nt, 'MULTIPLY', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', vo.outputs['Distance'], 0.06), True), _math(nt, 'SUBTRACT', noise.outputs['Fac'], 0.35, True))
    p.inputs['Emission Color'].default_value = (1.0, 0.35, 0.06, 1)
    nt.links.new(_math(nt, 'MULTIPLY', crack, 14.0), p.inputs['Emission Strength'])
    return m


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


# ======================================================================================================================================
# THE ENDING
# ======================================================================================================================================

def siege(t, sc):
    """1 (6.5 s): before dawn on the field below the keep. The siege's fires burn down among broken stakes, smoke rolling up; the keep on
    its hill turns from night blue to gold as the sun comes up behind the camera's shoulder; the camera pushes in and rises."""
    reset(world_colour=(0.004, 0.005, 0.01), fog=0.012, fog_colour=(0.45, 0.5, 0.65))
    keep, km = backdrop('keep', 'keep', 40, (0, 46, 12.0), emit=0.5, tint=NIGHT)
    field = ground('field', road_mat('mud', amp=2.0, freq=0.1, width=1.2, dirt=(0.09, 0.065, 0.045), grass=(0.04, 0.045, 0.025)), y=20)
    wood = wood_mat('stake', (0.06, 0.035, 0.02))
    stakes = [(-3.4, 6.5, 2.4, 0.35, 0.2), (-2.6, 7.1, 1.6, -0.4, 0.5), (3.6, 9.0, 2.8, 0.25, -0.3), (4.4, 8.6, 1.9, -0.6, 0.1), (-5.8, 13, 3.0, 0.2, 0.4),
              (1.4, 5.2, 1.2, 1.2, 0.0), (6.5, 14, 2.6, -0.3, -0.2)]
    for i, (x, y, h, tilt, turn) in enumerate(stakes):
        s = mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'stake{i}', wood, vertices=7, radius=0.07, depth=h, location=(x, y, h / 2 * math.cos(tilt)))
        s.rotation_euler = (tilt, 0, turn)
    # (the besiegers' camp fires, near and far across the field, burning down)
    spots = [(-2.9, 7.0, 1.4, 900), (3.9, 9.2, 1.8, 1100), (-6.0, 13.5, 2.2, 1300), (1.0, 18, 1.6, 900), (-3.5, 22, 1.4, 700), (6.5, 24, 1.8, 800),
             (-9.0, 27, 1.6, 700), (3.0, 30, 1.3, 600), (9.5, 17, 1.5, 700)]
    fires = [Fire(f'f{i}', (x, y, 0), w=w, h=w * 1.5, cards=3 if y < 15 else 2, energy=e, seed=i * 2.7) for i, (x, y, w, e) in enumerate(spots)]
    # (each fire on a bed of charred logs, crossed, their cracks still glowing)
    char = char_mat('char')
    for i, (x, y, w, e) in enumerate(spots):
        for j in range(3):
            a = math.radians(60 * j + 40 * hash1(i, j))
            log = mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'log{i}{j}', char, vertices=8, radius=0.07 * w, depth=w * 0.95, location=(x, y, 0.06 * w))
            log.rotation_euler = (math.pi / 2, 0.08 * (hash1(i, j + 4) - 0.5), a)
    # (a low mist where the field meets the painted hill, so the seam is lost in it)
    volume_box('seam', (60, 14, 4), (0, 27, 1.2), volume_mat('seam', 'fog', density=0.12, colour=(0.6, 0.55, 0.6), scale=0.6, rise=0.02))
    smoke = volume_box('smoke', (22, 16, 14), (0, 14, 6.5), volume_mat('smoke', 'smoke', density=0.2, colour=(0.2, 0.19, 0.2), scale=1.2, rise=0.35))
    sun = light('sun', kind='SUN', energy=0.0, colour=(1.0, 0.72, 0.45), look=(0.3, 1.0, -0.25), loc=(-10, -20, 8))
    sun.data.angle = math.radians(3)
    sky = light('skyfill', kind='AREA', loc=(0, 2, 14), energy=0, colour=(0.7, 0.8, 1.0), size=30, look=(0, 6, 0))
    emb = Embers('emb', 60, (-7, 4, 0.2), (7, 18, 7), size=0.03, colour=(1.0, 0.4, 0.08), strength=14, speed=0.45, seed=4)
    cam = camera(lens=26, fstop=2.2, focus=9)

    def at(t):
        k = ease(t / 6.5)
        dawn = ease(seg(t, 0.8, 6.5))
        aim(cam, lerpv((0.6, -4.0, 1.2), (0.0, 1.0, 2.2), k), lerpv((0.0, 30, 8.0), (0.0, 30, 10.0), k))
        cam.data.dof.focus_distance = lerp(9, 8, k)
        set_tint(km, lerpv(NIGHT, DAWN, dawn))
        set_emit(km, lerp(0.35, 0.8, dawn))
        sun.data.energy = 3.2 * dawn
        sky.data.energy = 900 * (0.2 + 0.8 * dawn)
        world_fog(colour=lerpv((0.45, 0.5, 0.65), (1.0, 0.75, 0.55), dawn))
        world_colour(lerpv((0.004, 0.005, 0.01), (0.05, 0.03, 0.02), dawn))
        for i, f in enumerate(fires):
            f.update(t + i * 0.7, scale=lerp(1.0, 0.45, seg(t, 0, 6.5)))
        tick_volume(smoke.data.materials[0], t)
        emb.update(t, density=lerp(0.9, 0.35, seg(t, 0, 6.5)))
    return at, 6.5


def banners(t, sc):
    """2 (7 s): the keep's courtyard at sunrise. The nine armies' banners lie where they were thrown down on the flagstones, side by side,
    each on its fallen pole, the low sun raking across their folds; the camera glides over them, one emblem after another, from the Orc
    Warband's to the Golem Forge's."""
    reset(world_colour=(0.03, 0.022, 0.018))
    ground('yard', flag_mat('flags', (0.36, 0.29, 0.22), scale=1.7), y=12)
    wood = wood_mat('pole', (0.09, 0.05, 0.025))
    brass = worn_metal('brass', (0.72, 0.52, 0.22), rough=0.4, grime=0.4)
    cloths = []
    for i, army in enumerate(ARMY_ORDER):
        # (laid side by side in a loose row across the courtyard, heads away from the camera, each a little turned and staggered)
        x = (i - 4) * 1.55 + 0.2 * (hash1(i, 9) - 0.5)
        y = 0.3 * (hash1(i, 4) - 0.5) + (0.25 if i % 2 else 0.0)
        turn = math.radians(12 * (hash1(i, 5) - 0.5) + (5 if i % 2 else -5))
        c = Cloth(f'banner{i}', cloth_mat(f'banner{i}', f'banner-{army}', emit=0.22), lying(1.2, 2.4, i), nx=18, ny=36)
        c.ob.location = (x, y, 0)
        c.ob.rotation_euler = (0, 0, turn)
        c.update(0)
        # (its pole lies across its head, the finial at one end; the cross-bar it hung from beside it)
        from mathutils import Matrix, Vector
        rot = Matrix.Rotation(turn, 4, 'Z')
        a = Vector((x, y, 0.045)) + rot @ Vector((-0.75, 2.4, 0))
        b = Vector((x, y, 0.045)) + rot @ Vector((0.75, 2.4, 0))
        pole(f'bar{i}', tuple(a), tuple(b), r=0.03, mat=wood)
        foot = Vector((x, y, 0.05)) + rot @ Vector((-0.2, 2.45, 0))
        tip = foot + rot @ Vector((-1.2, 0.9 + 0.3 * hash1(i, 2), 0))
        pole(f'pole{i}', tuple(foot), tuple(tip), r=0.045, mat=wood)
        f = finial(f'fin{i}', tuple(tip), brass)
        d = (tip - foot).normalized()
        f.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        cloths.append(c)
    sun = light('sun', kind='SUN', energy=4.0, colour=(1.0, 0.7, 0.42), look=(-1.0, 0.35, -0.16), loc=(10, 0, 3))
    sun.data.angle = math.radians(2)
    fill = light('fill', kind='AREA', loc=(-4, -4, 6), energy=500, colour=(0.6, 0.7, 1.0), size=10, look=(0, 8, 0))
    dust = Embers('dust', 90, (-8, -1, 0.1), (8, 4, 2.0), size=0.008, colour=(1.0, 0.85, 0.6), strength=3, speed=0.08, seed=7)
    cam = camera(lens=24, fstop=2.8, focus=3.6)

    def at(t):
        k = t / 7.0
        x = lerp(-6.8, 5.6, ease(k) * 0.4 + k * 0.6)
        aim(cam, (x, -1.4, lerp(2.7, 2.4, k)), (x + 0.6, 1.5, 0.0))
        cam.data.dof.focus_distance = 3.9
        dust.update(t, density=0.8, wind=(0.15, 0.05))
    return at, 7.0


def walls(t, sc):
    """3 (7.5 s): the keep's wall from below at sunrise, the heroes who answered the ravens standing along the wall-walk between the
    merlons, the dawn on their faces, the king's banners stirring down the stones; the camera trucks along the wall's foot, looking up."""
    # (no world fog: with it, EEVEE leaves stone lit by a low sun black, whatever its volume shadows are set to)
    reset(world_colour=(0.06, 0.045, 0.04))
    backdrop('sky', 'sky', 260, (0, 80, 34.0), emit=0.9, tint=(1.0, 0.9, 0.82))
    stone = masonry_mat('wall', (0.31, 0.25, 0.19), scale=2.4, streaks=True)
    dressed = masonry_mat('dressed', (0.36, 0.3, 0.23), scale=3.2, streaks=True)
    slit = new_mat('slit')
    slit.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.005, 0.004, 0.004, 1)
    top = 0.0

    def worn(ob, w=0.035):
        bv = ob.modifiers.new('worn', 'BEVEL')
        bv.width = w
        bv.segments = 2
        return ob
    # (the curtain wall; a string course and a row of corbels carrying the parapet out over its face, so the sun throws their shadows down
    #  the stones; the parapet's breastwork; the wall-walk behind it)
    box('wall', (60, 2.6, 22), (0, 11.4, top - 12.2), stone)
    worn(box('course', (60, 0.55, 0.28), (0, 10.0, top - 1.06), dressed))
    for i in range(-36, 37):
        worn(box(f'corbel{i}', (0.32, 0.42, 0.5), (i * 0.85, 10.05, top - 1.42), dressed), 0.04)
    worn(box('breast', (60, 0.7, 1.0), (0, 10.1, top - 0.4), stone))
    box('walk', (60, 2.6, 0.3), (0, 11.75, top - 0.15), stone)
    # (the merlons, each capped with a coping stone and pierced by an arrow slit; a sill stone along each crenel the heroes stand in)
    merlons = []
    for i in range(-24, 25):
        x = i * 1.7
        merlons.append(worn(box(f'm{i}', (1.0, 0.7, 1.05), (x, 10.1, top + 0.625), stone)))
        worn(box(f'cap{i}', (1.12, 0.84, 0.12), (x, 10.1, top + 1.21), dressed), 0.03)
        box(f'slit{i}', (0.07, 0.04, 0.5), (x, 9.74, top + 0.66), slit)
        worn(box(f'sill{i}', (0.72, 0.84, 0.1), (x + 0.85, 10.1, top + 0.15), dressed), 0.025)
    # (two towers breaking the wall's line, one either side)
    for sx in (-1, 1):
        tw = mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'tower{sx}', masonry_mat(f'tw{sx}', (0.26, 0.22, 0.18), scale=2.4), vertices=48, radius=3.2, depth=30, location=(sx * 13.0, 11.2, -6))
        for j in range(12):
            a = math.pi * (j / 11)
            box(f'tm{sx}{j}', (1.0, 0.8, 1.2), (sx * 13.0 + math.cos(a) * 3.0, 11.2 - math.sin(a) * 3.0, 9.6), stone)
    heroes = ['knight', 'archer', 'paladin', 'wizard', 'ranger', 'cleric', 'lancer', 'banneret', 'samurai']
    figs = []
    for i, hkey in enumerate(heroes):
        x = (i - 4) * 1.7 + 0.85
        h = 2.3 + 0.15 * hash1(i, 3)
        ob, m = figure(f'h{i}', f'hero-{hkey}', h, (x, 10.55, top + 0.2), emit=0.42)
        figs.append((ob, m))
    bans = []
    for i, x in enumerate((-8.5, -0.0, 8.5)):
        c = Cloth(f'kb{i}', cloth_mat(f'kb{i}', 'king-banner', emit=0.2), hanging(1.6, 4.4, seed=i * 1.3), nx=10, ny=24)
        c.ob.location = (x + 0.85, 9.62, top - 1.75)
        bans.append(c)
        pole(f'rod{i}', (x + 0.85 - 0.95, 9.6, top - 1.73), (x + 0.85 + 0.95, 9.6, top - 1.73), r=0.04)
    sun = light('sun', kind='SUN', energy=4.0, colour=(1.0, 0.74, 0.48), look=(0, 0, 0), loc=(-14, -12, 3))
    sun.data.angle = math.radians(2)
    rim = light('rim', kind='AREA', loc=(0, 16, 6), energy=6000, colour=(1.0, 0.7, 0.45), size=40, look=(0, 10, 1))
    motes = Embers('motes', 60, (-10, 4, -6), (10, 10, 3), size=0.015, colour=(1.0, 0.85, 0.55), strength=4, speed=0.12, seed=8)
    cam = camera(lens=36, fstop=2.8, focus=12)

    def at(t):
        k = ease(t / 7.5)
        x = lerp(-3.4, 3.4, k)
        aim(cam, (x, lerp(-1.6, -0.8, k), -3.2), (x + 0.6, 11, lerp(1.1, 1.5, k)))
        cam.data.dof.focus_distance = 12.6
        for i, c in enumerate(bans):
            c.update(t + i)
        for i, (ob, m) in enumerate(figs):
            # (a breath: each stands and settles, out of step)
            ob.scale = (1, 1, 1 + 0.006 * math.sin(t * 1.6 + i * 1.9))
        motes.update(t, density=0.8, wind=(0.1, 0))
    return at, 7.5


def king(t, sc):
    """4 (6 s): the top of the keep's tower: the king stands at its edge against the sunrise, a hand raised over the field, the royal flag
    streaming behind; the camera cranes up the tower's stones to him."""
    reset(world_colour=(0.06, 0.045, 0.04))
    backdrop('sky', 'sky', 200, (0, 70, 12.0), emit=1.0, tint=(1.0, 0.92, 0.85))
    stone = masonry_mat('stone', (0.26, 0.22, 0.18), scale=2.4)
    cx, cy, r = 0.0, 8.0, 3.6
    mesh_op(bpy.ops.mesh.primitive_cylinder_add, 'tower', stone, vertices=64, radius=r, depth=30, location=(cx, cy, -15))
    box('ledge', (8.2, 0.5, 0.25), (cx, cy - r - 0.05, -0.6), stone)
    for j in range(18):
        a = math.pi * 2 * (j / 18)
        # (the merlons all round but for the gap at the front where the king stands)
        if math.sin(a) < -0.9:
            continue
        m = box(f'tm{j}', (0.95, 0.7, 1.1), (cx + math.cos(a) * (r - 0.3), cy + math.sin(a) * (r - 0.3), 0.55), stone)
        m.rotation_euler = (0, 0, a + math.pi / 2)
    ob, km = figure('king', f'king-{RULER}', 2.5, (0.15, cy - r + 0.75, 0.0), emit=0.42)
    wood = wood_mat('mast', (0.08, 0.045, 0.025))
    pole('mast', (-1.6, cy + 1.2, 0), (-1.6, cy + 1.2, 6.4), r=0.07, mat=wood)
    flag = Cloth('flag', cloth_mat('flag', 'king-flag', emit=0.25), flying(3.0, 2.0, amp=0.35, speed=0.9), nx=24, ny=16)
    flag.ob.location = (-1.6, cy + 1.2, 6.2)
    brass = worn_metal('brass', (0.72, 0.52, 0.22), rough=0.4, grime=0.4)
    finial('fin', (-1.6, cy + 1.2, 6.4), brass)
    sun = light('sun', kind='SUN', energy=3.0, colour=(1.0, 0.74, 0.5), look=(0, 0, 0), loc=(-6, -10, 3))
    back = light('back', kind='SPOT', loc=(4, 30, 6), energy=90000, colour=(1.0, 0.7, 0.4), spot=24, look=(0, cy - r, 1.6), radius=1.0)
    rim = light('rim', kind='AREA', loc=(1.5, cy, 3.5), energy=1500, colour=(1.0, 0.75, 0.5), size=3, look=(0, cy - r, 1.4))
    motes = Embers('motes', 50, (-4, 0, -2), (4, 8, 5), size=0.01, colour=(1.0, 0.85, 0.55), strength=4, speed=0.15, seed=9)
    cam = camera(lens=35, fstop=2.4, focus=7)

    def at(t):
        k = ease(t / 6.0)
        aim(cam, (lerp(1.6, 0.9, k), lerp(-3.6, -2.4, k), lerp(-3.2, 1.0, k)), (0.1, cy - r + 0.75, lerp(0.4, 1.9, k)))
        cam.data.dof.focus_distance = lerp(8.6, 7.0, k)
        flag.update(t)
        motes.update(t, density=0.8, wind=(0.2, 0))
    return at, 6.0


def dawn(t, sc):
    """5 (9 s): full dawn over the Last Keep, gold on its towers, the mist burning off the valley, the sun's shafts through it; the camera
    draws back and up from the road to the whole keep on its hill. The title."""
    reset(world_colour=(0.06, 0.04, 0.03), fog=0.008, fog_colour=(1.0, 0.78, 0.55))
    keep, km = backdrop('keep', 'keep', 40, (0, 46, 12.0), emit=0.85, tint=DAWN)
    mist = volume_box('mist', (50, 30, 6), (0, 30, 0.5), volume_mat('mist', 'fog', density=0.08, colour=(1.0, 0.88, 0.75), scale=0.9, rise=0.03))
    shafts = light('shafts', kind='SPOT', loc=(16, 34, 30), energy=250000, colour=(1.0, 0.72, 0.42), spot=22, look=(-2, 12, 0), radius=1.0)
    fill = light('fill', kind='AREA', loc=(0, -6, 10), energy=1500, colour=(1.0, 0.85, 0.7), size=20, look=(0, 20, 4))
    motes = Embers('motes', 70, (-8, 2, -1), (8, 16, 9), size=0.02, colour=(1.0, 0.85, 0.55), strength=5, speed=0.12, seed=10)
    cam = camera(lens=30, fstop=3.5, focus=20)

    def at(t):
        k = ease(t / 9.0)
        aim(cam, lerpv((0.0, 8.0, 5.0), (0.0, -6.0, 3.5), k), lerpv((0.0, 40, 10.0), (0.0, 40, 12.0), k))
        set_emit(km, lerp(0.8, 0.95, k))
        shafts.data.energy = 250000 * (0.85 + 0.15 * math.sin(t * 0.7))
        tick_volume(mist.data.materials[0], t, drift=(0.08, 0))
        motes.update(t, density=0.8, wind=(0.1, 0))
    return at, 9.0


# ======================================================================================================================================
# THE LONG ROAD
# ======================================================================================================================================

WARBAND = ['knight', 'ranger', 'wizard', 'cleric', 'archer']
LANDS = ['warcamp', 'graveyard', 'plains', 'forest', 'temple', 'highlands', 'volcano', 'shrine', 'forge']


def stones(mat, n=40, gap=9.0, start=6.0, side=3.4):
    """The waystones along the road: one every `gap` metres from `start`, on alternate sides of its winding middle."""
    out = []
    for i in range(n):
        y = start + i * gap
        s = 1 if i % 2 else -1
        x = road_x(y) + s * (side + 0.6 * hash1(i, 6))
        out.append(waystone(f'ws{i}', mat, (x, y, 0), h=2.2 + 0.5 * hash1(i, 7), seed=i))
    return out


def light_stone(ob, lamp, k, t, i):
    """A waystone's runes lit to `k` (0 to 1), its lamp with it: a flare as it catches, then a steady glow that breathes."""
    flare = 1 + 1.5 * max(0.0, 1 - abs(k - 0.6) / 0.4) * (k < 1)
    ob['lit'] = k * flare * (1 + 0.08 * math.sin(t * 2.3 + i))
    lamp.data.energy = lamp['base'] * k * flare


def setout(t, sc):
    """1 (5 s): the warband sets out from the keep at evening: five heroes walking down the road towards the camera, the keep on its hill
    behind them, the first waystone beside the road catching light as they pass; the camera walks backwards ahead of them."""
    sc = reset(world_colour=(0.02, 0.015, 0.02), fog=0.01, fog_colour=(0.8, 0.6, 0.5))
    # (the thin haze over the keep, at the kit's volume grid, showed a mottle as the camera drew back: a finer grid and more samples here,
    #  at about twice the time a frame)
    sc.eevee.volumetric_tile_size = '2'
    sc.eevee.volumetric_samples = 64
    keep, km = backdrop('keep', 'keep', 60, (0, 70, 16.0), emit=0.6, tint=(1.0, 0.85, 0.8))
    ground('road', road_mat('road', amp=1.5, freq=0.08, width=1.9), w=60, d=120, y=40)
    wm = waystone_mat('ws')
    ws = waystone('ws0', wm, (-2.1, 9.8, 0), h=2.4, seed=3)
    lamp = light('wsl', loc=(-1.6, 9.3, 1.6), energy=600, colour=(1.0, 0.7, 0.3), radius=0.4)
    figs = []
    for i, k in enumerate(WARBAND):
        ob, m = figure(f'h{i}', f'hero-{k}', 1.85, (0, 0, 0), emit=0.35)
        figs.append(ob)
    sun = light('sun', kind='SUN', energy=3.5, colour=(1.0, 0.62, 0.38), look=(0, 0, 0), loc=(6, 12, 3))
    sun.data.angle = math.radians(3)
    fill = light('fill', kind='AREA', loc=(0, -6, 5), energy=1400, colour=(0.75, 0.7, 0.9), size=10, look=(0, 6, 1))
    motes = Embers('motes', 50, (-5, 0, 0.2), (5, 14, 4), size=0.014, colour=(1.0, 0.8, 0.5), strength=4, speed=0.1, seed=11)
    cam = camera(lens=30, fstop=2.0, focus=6)
    # (where each hero walks: a loose wedge, the knight leading)
    slots = [(0.0, 0.0), (-1.4, 1.0), (1.4, 0.9), (-0.8, 2.3), (0.9, 2.4)]

    def at(t):
        walk = 1.15 * t
        for i, (ob, (dx, dy)) in enumerate(zip(figs, slots)):
            y = 8.0 - walk + dy
            ph = t * 2 * math.pi * 1.7 + i * 1.3
            x = road_x(y, 1.5, 0.08) + dx
            ob.location = (x, y, ob['h'] / 2 + 0.035 * abs(math.sin(ph)))
            ob.rotation_euler = (0, 0.02 * math.sin(ph), 0)
        cy = 1.6 - 1.05 * t
        aim(cam, (0.5, cy - 2.6, 1.25), (0.0, cy + 12, 2.2))
        cam.data.dof.focus_distance = (8.0 - walk) - (cy - 2.6)
        light_stone(ws, lamp, ease(seg(t, 0.7, 1.7)), t, 0)
        motes.update(t, density=0.8)
    return at, 5.0


def lands(t, sc):
    """2 (6.5 s): the road onward through every army's land: the camera flies low along it as the lands go by beyond (each army's land in
    the war table's order, one into the next), and the waystones ahead light one after another, racing away into the distance."""
    reset(world_colour=(0.02, 0.015, 0.02), fog=0.005, fog_colour=(0.7, 0.55, 0.5))
    cards = []
    for i, land in enumerate(LANDS):
        ob, m = backdrop(f'land{i}', f'land-{land}', 80, (0, 0, 0), emit=1.0)
        m.surface_render_method = 'BLENDED'
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Alpha'].default_value = 0.0
        cards.append((ob, m, p))
    rd = ground('road', road_mat('road', width=1.5), w=60, d=360, y=170)
    # (a low mist where the ground meets the painted land, moving with the camera, so the seam is lost in it)
    mist = volume_box('mist', (90, 50, 7), (0, 0, 2.0), volume_mat('mist', 'fog', density=0.12, colour=(0.85, 0.7, 0.6), scale=0.6, rise=0.02))
    wm = waystone_mat('ws')
    ws = stones(wm, n=34)
    lamps = [light(f'wl{i}', loc=(o.location.x, o.location.y - 0.5, 1.5), energy=700, colour=(1.0, 0.7, 0.3), radius=0.5, shadow=False) for i, o in enumerate(ws)]
    sun = light('sun', kind='SUN', energy=2.5, colour=(1.0, 0.6, 0.4), look=(0, 0, 0), loc=(4, 10, 2))
    motes = Embers('motes', 60, (-6, 0, 0.3), (6, 30, 4), size=0.016, colour=(1.0, 0.75, 0.4), strength=6, speed=0.1, seed=12)
    cam = camera(lens=26, fstop=4.0, focus=20)
    T = 6.5

    def at(t):
        y = 4.0 + 7.5 * t
        ahead = y + 6
        aim(cam, (road_x(y), y, 1.7 + 0.05 * math.sin(t * 4.0)), (road_x(ahead + 20) * 0.7, ahead + 20, 3.4), roll=0.03 * math.cos(0.045 * y))
        for ob, m, p in cards:
            ob.location = (road_x(y) * 0.5, y + 75, 22.0)
        mist.location = (road_x(y) * 0.5, y + 52, 2.0)
        tick_volume(mist.data.materials[0], t, drift=(0.1, 0))
        # (each land in turn, a crossfade into the next)
        pos = (t / T) * (len(LANDS) - 1)
        for i, (ob, m, p) in enumerate(cards):
            p.inputs['Alpha'].default_value = clamp(1 - abs(pos - i))
            ob.hide_render = p.inputs['Alpha'].default_value <= 0.001
        for i, (o, l) in enumerate(zip(ws, lamps)):
            # (the stones light in order, the light running ahead of the camera faster than it flies)
            light_stone(o, l, ease(seg(t, 0.3 + i * 0.17, 0.75 + i * 0.17)), t, i)
        motes.lo.y, motes.hi.y = y - 2, y + 30
        motes.update(t, density=0.8, wind=(0, -0.4))
    return at, T


def unknown(t, sc):
    """3 (4.5 s): the road goes on. The camera stops and rises; the road winds away into the dusk and the fog, the waystones lit along it
    one after another until the last ones are only sparks in the dark, and the far land fades to nothing. The title."""
    reset(world_colour=(0.012, 0.012, 0.02), fog=0.022, fog_colour=(0.45, 0.45, 0.6))
    far, fm = backdrop('far', 'land-plains', 260, (0, 300, 60.0), emit=0.5, tint=(0.55, 0.55, 0.75))
    ground('road', road_mat('road', width=1.5), w=120, d=400, y=180)
    wm = waystone_mat('ws')
    ws = stones(wm, n=40, start=4.0)
    lamps = [light(f'wl{i}', loc=(o.location.x, o.location.y - 0.5, 1.5), energy=700 + 30 * i, colour=(1.0, 0.7, 0.3), radius=0.5, shadow=False) for i, o in enumerate(ws)]
    moon = light('moon', kind='SUN', energy=0.4, colour=(0.6, 0.7, 1.0), look=(0.2, 1.0, -0.5), loc=(0, -10, 5))
    cam = camera(lens=30, fstop=5.6, focus=40)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (road_x(0) + lerp(0.0, 1.0, k), lerp(-2.0, -6.0, k), lerp(2.0, 9.0, k)), (road_x(60), 70, lerp(2.0, 1.0, k)))
        set_emit(fm, lerp(0.5, 0.25, k))
        for i, (o, l) in enumerate(zip(ws, lamps)):
            light_stone(o, l, ease(seg(t, -0.6 + i * 0.1, -0.3 + i * 0.1)) * (1 if i < 34 else 0.5 + 0.5 * math.sin(t * 9 + i)), t, i)
    return at, 4.5


SECONDS = {'siege': 6.5, 'banners': 7.0, 'walls': 7.5, 'king': 6.0, 'dawn': 9.0, 'setout': 5.0, 'lands': 6.5, 'unknown': 4.5}

FILMS = {
    'the-ending': [siege, banners, walls, king, dawn],
    'the-long-road': [setout, lands, unknown],
}


def main():
    shots = FILMS[BASE]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    resume = os.environ.get('RESUME')
    chunk = int(os.environ.get('CHUNK', '0'))
    start, done = 0, 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        want = [i for i in range(n) if (start + i in only if only else i % step == 0)]
        todo = [i for i in want if not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if todo:
            at, _ = shot(0, None)
            for i in todo:
                at(i / FPS)
                render_frame(os.path.join(out, f'f{start + i:04d}.png'))
                print('frame', start + i, flush=True)
                done += 1
                if chunk and done >= chunk:
                    print('chunk done', flush=True)
                    sys.exit(3)
        start += n
    print('frames', start)


main()
