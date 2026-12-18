"""EIDOLON-FILM, Voltara (docs/notes/eidolon-film-voltara.md): Voltara's chain told as three short films in the storm's own manner: fast
cuts on the lightning, a restless handheld camera, wind and driving rain, a violet-blue night split by white-hot bolts. Shot in Blender on
the shared stage (`../stage.py`, imported, not changed) with Voltara's own kit (`storm.py`), on the owner's paintings.

Run (tools/eidolon-film/voltara/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/voltara/film.py <film> <out dir>
    film     voltara-prologue | voltara-trial | voltara-binding
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=; RESUME=1 keeps the frames rendered;
    CHUNK=n stop (code 3) after n frames, so a long render runs as several short processes
The frames land in <out dir>/<film>/f0000.png ...; post.py grades them, lays the rain, the flashes and the captions, and encodes the film.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector
from stage import (FPS, box, camera, metal_mat, glow_mat, card_mat, ease, lerp, lerpv, light, mesh_op, plane, render_frame, reset, seg, set_emit, stone_mat,
                   tick_volume, volume_box, volume_mat, wobble, hash1)
from storm import (BOLT, Bolt, Sky, marble_mat, slab, Rain3D, Sparks, StormFire, StormGlass, bolt_seed, clock_face, coil, copper_mat, crystal, crystal_mat,
                   flash, held, wet_rock_mat, world_flash)
from vprep import art, fonts, size
from vscript import timeline

FILM, OUT = sys.argv[-2], sys.argv[-1]
fonts()


def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    """A painting far back, filling the frame behind everything."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, tint=(1, 1, 1)):
    """A cut-out painting standing in the scene, `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7, tint=tint)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    return ob, m


def on_card(ob, key, u, v):
    """The world point of a painting's pixel share (u across, v down from its top) on its card."""
    iw, ih = size(key)
    w = ob.dimensions.x if ob.dimensions.x else 1
    h = w * ih / iw
    return (ob.location.x + (u - 0.5) * w * ob.scale.x, ob.location.y - 0.05, ob.location.z + (0.5 - v) * h * ob.scale.z)


def floor(name, mat, w=60, d=60, z=-3.0, y=18):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


# The Goddess's painting: her raised hands, as shares of the trimmed figure (the left high, the right lower), where her bolts leave her.
V_LEFT, V_RIGHT, V_HEART = (0.16, 0.03), (0.82, 0.25), (0.47, 0.5)


def goddess_point(ob, h, share):
    iw, ih = size('voltara')
    w = h * iw / ih
    return Vector((ob.location.x + (share[0] - 0.5) * w * ob.scale.x, ob.location.y - 0.1, ob.location.z + (0.5 - share[1]) * h * ob.scale.z))


# ======================================================================================================================================
# The prologue: "The Dry Storm". A week of lightning and no rain. The keep on its hill under a bruised sky, one tower struck night after
# night; the Summoner names what is looking for a house; the clouds tear open on Voltara.
# ======================================================================================================================================

# The keep painting made taller with sky (vprep `_keep_tall`): its card placed so the painting itself sits where it did (its foot at
# z -14.5), and the tower's spire found in the taller picture.
KEEP_H = 30 * (1536 + 700) / 1024
KEEP_Z = -14.5 + KEEP_H / 2
KEEP_TOWER = (0.389, (700 + 0.122 * 1536) / (1536 + 700))


def keep(strikes):
    """The keep on its hill (the owner's painting), a dry storm rolling over it: dust driven across, cloud lit from inside; a far fork;
    then the bolt finds the tower again, and the film cuts on it."""
    reset(world_colour=(0.004, 0.004, 0.012), fog=0.003, fog_colour=(0.4, 0.38, 0.6))
    bd, bm = backdrop('keep', 'last-keep-tall', 30, (0, 34, KEEP_Z), emit=0.32, tint=(0.55, 0.55, 0.95))
    tower = Vector(on_card(bd, 'last-keep-tall', *KEEP_TOWER))
    clouds = Sky('sky', 44, 20, (0, 29.5, 33), layers=3, depth=1.4, cover=0.6, seed=2)
    low = volume_box('low', (40, 20, 4), (0, 18, 2), volume_mat('low', 'fog', density=0.08, colour=(0.5, 0.48, 0.65), scale=0.9, rise=0.02))
    far = Bolt('far', (9, 30, 40), (7.5, 31, 12), seed=4, branches=3, width=0.07, energy=40000)
    hit = Bolt('hit', (tower.x + 2.5, tower.y - 0.5, tower.z + 26), (tower.x, tower.y - 0.3, tower.z), seed=9, branches=5, width=0.12, energy=160000)
    sp = Sparks('sp', 40, tuple(tower), speed=5.0, size=0.08, seed=1)
    cam = camera(lens=22, fstop=5.6, focus=40)

    def at(t):
        k = ease(t / 4.6)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0.0, -7.0, 5.0), (-0.9, 3.0, 9.0), k), lerpv((-0.6, 34, 14), (-2.4, 34, 20.5), k), amount=1.3, seed=1, jolt=flash(t, strikes[2:]))
        clouds.update(t, flash(t, strikes[:1]) + 0.6 * fl, wind=(0.025, 0))
        tick_volume(low.data.materials[0], t, drift=(0.8, 0))
        far.set(flash(t, strikes[1:2]), reach=ease(seg(t, 2.42, 2.5)), seed=bolt_seed(t, 10, 4))
        hit.set(flash(t, strikes[2:3]), reach=ease(seg(t, 4.3, 4.4)), seed=bolt_seed(t, 12, 9))
        sp.update(t, 4.4)
        set_emit(bm, 0.32 + 1.6 * fl)
        world_flash(fl, 1.0, 4.0)
    return at


def tower(strikes):
    """Close on the keep's tower, long lens, the hands shaking: the bolt strikes it again and again, never the rod, sparks pouring off the
    spire; dust driving past."""
    reset(world_colour=(0.004, 0.004, 0.012), fog=0.004, fog_colour=(0.42, 0.4, 0.62))
    bd, bm = backdrop('keep', 'last-keep-tall', 30, (0, 34, KEEP_Z), emit=0.45, tint=(0.5, 0.52, 0.95))
    top = Vector(on_card(bd, 'last-keep-tall', *KEEP_TOWER))
    clouds = Sky('sky', 26, 12, (top.x, 31.0, top.z + 8.5), layers=2, depth=1.2, cover=0.62, scale=2.5, seed=5)
    bolts = [Bolt(f'b{i}', (top.x + dx, top.y - 0.6, top.z + 16), (top.x, top.y - 0.35, top.z - 0.1), seed=11 + i * 5, branches=4, width=0.06, energy=90000)
             for i, dx in enumerate((-2.0, 3.0, 0.8))]
    sps = [Sparks(f'sp{i}', 36, tuple(top), speed=3.2, size=0.035, gravity=6.0, seed=3 + i) for i in range(3)]
    rod = light('rod', loc=(top.x, top.y - 2, top.z + 0.5), energy=0, colour=BOLT, radius=0.5)
    cam = camera(lens=55, fstop=2.8, focus=35)

    def at(t):
        k = ease(t / 3.6)
        fl = flash(t, strikes)
        held(cam, t, lerpv((top.x + 1.5, -1.0, top.z - 3.0), (top.x + 0.8, 3.0, top.z - 2.2), k), (top.x, top.y, top.z + lerp(-1.6, -0.6, k)), amount=2.2, seed=3, jolt=fl)
        cam.data.dof.focus_distance = (Vector(cam.location) - top).length
        clouds.update(t, fl, wind=(0.030, 0))
        for i, (b, s) in enumerate(zip(bolts, sps)):
            st, sk = strikes[i]
            b.set(flash(t, [strikes[i]]), reach=ease(seg(t, st - 0.08, st + 0.02)) if st > 0 else 1.0, seed=bolt_seed(t, 14, i * 3))
            s.update(t, st)
        rod.data.energy = 4000 * fl
        set_emit(bm, 0.45 + 1.2 * fl)
        world_flash(fl, 1.0, 3.0)
    return at


def sanctum(strikes):
    """The Summoner at the altar steps, the sanctum dark; the lightning comes in at the high windows in beams through the haze and lights
    her face from the side, a flash at a time."""
    reset(world_colour=(0.002, 0.002, 0.006), fog=0.02, fog_colour=(0.55, 0.55, 0.8), fog_aniso=0.6)
    bd, bm = backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.16, tint=(0.55, 0.6, 1.0))
    floor('floor', wet_rock_mat('floor', (0.03, 0.03, 0.04)), z=-4.5, y=12)
    fig, fm = figure('summoner', 'summoner', 5.6, (0.4, 6.0, -4.5), emit=0.3, tint=(0.8, 0.85, 1.0))
    beam = light('beam', kind='SPOT', loc=(-9, 4, 9), energy=0, colour=(0.78, 0.74, 1.0), spot=26, look=(0.4, 6.0, -2.0), radius=0.3)
    beam2 = light('beam2', kind='SPOT', loc=(8, 12, 10), energy=0, colour=(0.6, 0.6, 1.0), spot=20, look=(0, 6.5, -3), radius=0.4)
    fill = light('fill', kind='AREA', loc=(2, 1.0, 0), energy=60, colour=(0.4, 0.45, 1.0), size=4, look=(0.4, 6, -1.5))
    haze = volume_box('haze', (16, 16, 8), (0, 8, -1), volume_mat('haze', 'fog', density=0.06, colour=(0.6, 0.6, 0.8), scale=1.2, rise=0.05))
    cam = camera(lens=32, fstop=1.8, focus=8)

    def at(t):
        k = ease(t / 3.4)
        fl = flash(t, strikes)
        a = math.radians(lerp(14, -6, k))
        r = lerp(8.6, 7.2, k)
        held(cam, t, (0.4 + math.sin(a) * r, 6.0 - math.cos(a) * r, -1.9), (0.4, 6.0, -1.2), amount=1.0, seed=5, jolt=0.6 * fl)
        cam.data.dof.focus_distance = r
        beam.data.energy = 90000 * flash(t, strikes[:1]) + 30000 * fl
        beam2.data.energy = 60000 * flash(t, strikes[1:])
        set_emit(fm, 0.3 + 0.6 * fl)
        set_emit(bm, 0.24 + 0.6 * fl)
        tick_volume(haze.data.materials[0], t)
        world_flash(fl, 1.0, 4.0)
    return at


def goddess(strikes):
    """The sky tears open: in the flashes the clouds light from inside and Voltara hangs in the middle of them, copper and masked, the
    storm running off her raised hands in arcs that never hold a shape; the camera thrown up towards her."""
    reset(world_colour=(0.004, 0.003, 0.014), fog=0.004, fog_colour=(0.45, 0.4, 0.7))
    H = 15.0
    fig, fm = figure('voltara', 'voltara', H, (0, 22, 2), emit=0.08)
    front = Sky('front', 44, 10, (0, 16, 0.5), layers=1, cover=0.45, scale=2.5, seed=7)
    back = Sky('back', 70, 44, (0, 30, 12), layers=3, depth=3.0, cover=0.7, scale=3.5, seed=8)
    hl, hr, heart = goddess_point(fig, H, V_LEFT), goddess_point(fig, H, V_RIGHT), goddess_point(fig, H, V_HEART)
    arcs = [Bolt('arcL', tuple(hl), tuple(hl + Vector((-9, -2, 6))), seed=1, branches=3, width=0.05, energy=20000),
            Bolt('arcR', tuple(hr), tuple(hr + Vector((9, -2, 4))), seed=2, branches=3, width=0.05, energy=20000),
            Bolt('arcD', tuple(heart), tuple(heart + Vector((2, -3, -16))), seed=3, branches=4, width=0.06, energy=30000)]
    core = light('core', loc=tuple(heart + Vector((0, -2, 0))), energy=0, colour=(0.5, 0.6, 1.0), radius=1.0)
    rim = light('rim', kind='AREA', loc=(0, 30, 14), energy=0, colour=(0.7, 0.65, 1.0), size=14, look=(0, 22, 9))
    cam = camera(lens=24, fstop=2.8, focus=24)

    def at(t):
        k = ease(t / 4.6)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0, -5.0, -1.0), (0, 2.0, 3.0), k), lerpv((0, 22, 6.0), (0, 22, 9.8), k), amount=1.6, seed=7, jolt=fl)
        cam.data.dof.focus_distance = 22 - cam.location.y
        front.update(t, fl, wind=(0.040, 0))
        back.update(t, fl, wind=(0.020, 0))
        reveal = ease(seg(t, 0.0, 1.2))
        set_emit(fm, 0.06 + 0.34 * reveal + 0.6 * fl)
        live = 0.25 + 0.75 * fl
        for i, b in enumerate(arcs):
            on = hash1(int(t * 11) + i * 3, 5) > 0.3
            b.set(live * (1.0 if on else 0.35) * reveal, seed=bolt_seed(t, 16, i * 5))
        core.data.energy = (500 + 2500 * fl) * reveal * (1 + 0.3 * wobble(t, 2, 3))
        rim.data.energy = 30000 * (0.2 + fl) * reveal
        world_flash(fl, 1.0, 3.0)
    return at


# ======================================================================================================================================
# The trial: "The Lightning Heights". Rain driven sideways over the crystals; Voltara turning slowly in the middle of the sky; Kwame
# answers her; she strikes, and the shield holds; the storm breaks into an ordinary rain.
# ======================================================================================================================================

def heights_set(seed=0, near=True, tint=(0.6, 0.55, 1.0), emit=0.45):
    """The Lightning Heights: the crystal land's painting far back, wet black rock running with rain, storm crystals jutting out of it,
    near and far."""
    bd, bm = backdrop('crystal', 'crystal', 40, (0, 36, 12.0), emit=emit, tint=tint)
    floor('rock', wet_rock_mat('rock', seed=seed), z=-3.0, y=16)
    mats = [crystal_mat(f'cm{i}', colour=c, glow=g, seed=i * 3.3) for i, (c, g) in enumerate([((0.55, 0.3, 1.0), 2.5), ((0.35, 0.5, 1.0), 2.0), ((0.7, 0.4, 1.0), 3.0)])]
    spots = [(-4.2, 5.0, 3.2, 0.5), (-3.3, 6.2, 2.2, 0.35), (-5.4, 7.5, 4.0, 0.6), (4.0, 6.0, 3.6, 0.55), (5.1, 4.6, 2.0, 0.32), (3.0, 8.5, 2.6, 0.4),
             (-1.8, 15, 3.0, 0.5), (2.2, 17, 4.2, 0.6), (-6.5, 16, 5.0, 0.8), (7.0, 18, 5.5, 0.8), (0.4, 22, 3.0, 0.5)]
    if near:
        spots += [(-2.4, 1.6, 1.4, 0.22), (2.6, 2.2, 1.8, 0.28)]
    # (the storm's own dim light on the near rock, so the ground between strikes is wet stone, not a void)
    fill = light('groundFill', kind='AREA', loc=(0, 3.0, 5.0), energy=900, colour=(0.42, 0.4, 0.9), size=14, look=(0, 6.0, -3.0), shadow=False)
    fill.data.specular_factor = 1.6
    cr = []
    for i, (x, y, h, r) in enumerate(spots):
        for j in range(3):
            hh = h * (1.0 - 0.3 * j)
            cr.append(crystal(f'cr{i}_{j}', (x + (hash1(i * 3 + j, 1) - 0.5) * r * 2, y + (hash1(i * 3 + j, 2) - 0.5) * r, -3.1), hh, r * (1 - 0.25 * j),
                              mats[(i + j) % 3], tilt=((hash1(i * 3 + j, 3) - 0.5) * 0.7, (hash1(i * 3 + j, 4) - 0.5) * 0.7), spin=hash1(i, 5) * 6))
    return bm, mats, cr


def glow_crystals(mats, k):
    for m in mats:
        m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = m['glow'] * (0.6 + 4 * k)


def heights(strikes):
    """The Heights in the rain: the camera low and running forward over the wet rock between the crystals, the rain driven past it,
    bolts coming down on the far crystals."""
    reset(world_colour=(0.004, 0.003, 0.012), fog=0.012, fog_colour=(0.45, 0.42, 0.7))
    bm, mats, _ = heights_set(1)
    clouds = Sky('sky', 64, 28, (0, 32, 24), layers=3, depth=1.0, cover=0.78, scale=3.0, seed=3)
    b1 = Bolt('b1', (7, 24, 26), (7.0, 18, -1.5), seed=21, branches=4, width=0.07, energy=60000)
    b2 = Bolt('b2', (-8, 20, 26), (-6.5, 16, 1.5), seed=33, branches=5, width=0.08, energy=80000)
    b3 = Bolt('b3', (1, 30, 30), (0.4, 22, 0), seed=45, branches=3, width=0.07, energy=50000)
    rain = Rain3D('rain', 190, (-5, -2, -3), (5, 8, 5), length=0.5, width=0.0025, speed=16, wind=(-6, 0), seed=1)
    cam = camera(lens=18, fstop=4.0, focus=14)

    def at(t):
        k = ease(t / 4.2)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0.2, -5.5, -2.1), (-0.2, 1.0, -1.7), k), lerpv((1.0, 30, 1.5), (-0.5, 30, 3.0), k), amount=1.8, seed=11, jolt=0.5 * fl)
        clouds.update(t, fl, wind=(0.045, 0))
        for b, (st, _), sd in ((b1, strikes[0], 21), (b2, strikes[1], 33), (b3, strikes[2], 45)):
            b.set(flash(t, [(st, 1.0)]), reach=ease(seg(t, st - 0.08, st)), seed=bolt_seed(t, 12, sd))
        glow_crystals(mats, fl)
        rain.update(t, fl, cam=cam)
        set_emit(bm, 0.45 + 0.8 * fl)
        world_flash(fl, 1.0, 3.0)
    return at


def hanging(strikes):
    """Voltara hangs over the Heights, turning slowly, the storm held in her hands: arcs run from her fingers to the crystals; the camera
    low among the rocks, looking up through the rain."""
    reset(world_colour=(0.004, 0.003, 0.014), fog=0.01, fog_colour=(0.45, 0.42, 0.7))
    bm, mats, _ = heights_set(2, near=False, emit=0.35)
    H = 11.0
    fig, fm = figure('voltara', 'voltara', H, (0, 12, 2.0), emit=0.45)
    clouds = Sky('sky', 64, 30, (0, 30, 22), layers=3, depth=1.4, cover=0.78, scale=3.0, seed=4)
    hl, hr, heart = goddess_point(fig, H, V_LEFT), goddess_point(fig, H, V_RIGHT), goddess_point(fig, H, V_HEART)
    # (their lights kept low: they hang between the lens and her painting, and a strike's worth of light there burns her out to white)
    arcs = [Bolt('aL', tuple(hl), (-5.2, 7.5, 0.6), seed=5, branches=3, width=0.04, energy=4000, light_at=0.85),
            Bolt('aR', tuple(hr), (4.0, 6.0, 0.4), seed=6, branches=3, width=0.04, energy=4000, light_at=0.85),
            Bolt('aU', tuple(hl), tuple(hl + Vector((-3, 1, 12))), seed=7, branches=2, width=0.05, energy=2000)]
    halo = light('halo', loc=tuple(heart + Vector((0, 1.5, 0))), energy=0, colour=(0.6, 0.6, 1.0), radius=1.0)
    key = light('key', kind='AREA', loc=(3, 6, -1), energy=0, colour=(0.65, 0.7, 1.0), size=4, look=tuple(heart))
    rain = Rain3D('rain', 190, (-4, -2, -3), (4, 6, 5), length=0.5, width=0.0025, speed=16, wind=(-6, 0), seed=2)
    cam = camera(lens=20, fstop=2.8, focus=14)

    def at(t):
        k = ease(t / 3.6)
        fl = flash(t, strikes)
        held(cam, t, lerpv((1.2, -2.5, -2.4), (0.6, -0.5, -2.2), k), (0.2, 12, lerp(6.4, 7.4, k)), amount=1.4, seed=13, jolt=0.5 * fl)
        cam.data.dof.focus_distance = 12 - cam.location.y
        fig.rotation_euler = (0, 0, math.sin(t * 0.9) * 0.18)
        fig.location.z = 2.0 + H / 2 + math.sin(t * 1.3) * 0.15
        set_emit(fm, 0.3 + 0.4 * fl)
        live = 0.35 + 0.65 * fl
        for i, b in enumerate(arcs):
            on = hash1(int(t * 12) + i * 7, 3) > 0.35
            b.set(live if on else live * 0.2, seed=bolt_seed(t, 15, i * 9))
        halo.data.energy = 900 * (0.5 + fl)
        key.data.energy = 350 * (0.3 + fl)
        glow_crystals(mats, 0.3 + fl)
        clouds.update(t, fl, wind=(0.045, 0))
        rain.update(t, fl, cam=cam)
        set_emit(bm, 0.35 + 0.8 * fl)
        world_flash(fl, 1.0, 3.0)
    return at


def kwame(strikes):
    """Kwame on the Heights, soaked, the rain streaming past: he looks up at her and does not step back. Lit by the storm from behind and
    above, a flash at a time; the camera pushing in on him."""
    reset(world_colour=(0.004, 0.003, 0.012), fog=0.01, fog_colour=(0.45, 0.42, 0.7))
    bm, mats, _ = heights_set(3, near=False, emit=0.3)
    fig, fm = figure('kwame', 'kwame', 5.0, (0, 6.0, -3.0), emit=0.12, tint=(0.82, 0.85, 1.0))
    rim = light('rim', kind='AREA', loc=(-2, 9, 4), energy=0, colour=BOLT, size=3, look=(0, 6, -1))
    top = light('top', kind='SPOT', loc=(1.5, 4, 8), energy=0, colour=(0.65, 0.68, 1.0), spot=35, look=(0, 6, -1))
    fill = light('fill', kind='AREA', loc=(2.5, 1, -1), energy=180, colour=(0.45, 0.5, 1.0), size=3, look=(0, 6, -1))
    clouds = Sky('sky', 64, 30, (0, 32, 24), layers=3, depth=1.0, cover=0.78, scale=3.0, seed=6)
    rain = Rain3D('rain', 210, (-3, 0, -3), (3, 5.5, 3.5), length=0.45, width=0.0022, speed=16, wind=(-6, 0), seed=3)
    cam = camera(lens=35, fstop=2.0, focus=6)

    def at(t):
        k = ease(t / 2.6)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0.5, -2.0, -1.4), (0.3, 0.6, -0.9), k), (0.0, 6.0, lerp(-0.6, -0.2, k)), amount=1.2, seed=17, jolt=0.4 * fl)
        cam.data.dof.focus_distance = 6.0 - cam.location.y
        rim.data.energy = 4000 * (0.15 + fl)
        top.data.energy = 30000 * fl
        set_emit(fm, 0.12 + 0.35 * fl)
        glow_crystals(mats, fl)
        clouds.update(t, fl, wind=(0.045, 0))
        rain.update(t, fl, cam=cam)
        set_emit(bm, 0.3 + 0.6 * fl)
        world_flash(fl, 1.0, 5.0)
    return at


def strike(strikes):
    """She strikes: the bolt comes straight down on Kwame's shield; the light goes white, sparks burst off the steel, the strike runs on
    over the wet rock to the crystals in a chain; and again; the camera thrown about."""
    reset(world_colour=(0.004, 0.003, 0.012), fog=0.012, fog_colour=(0.45, 0.42, 0.7))
    bm, mats, cr = heights_set(4, near=False, emit=0.3)
    fig, fm = figure('kwame', 'kwame', 5.0, (0, 6.0, -3.0), emit=0.12, tint=(0.82, 0.85, 1.0))
    shield = Vector((0.9, 5.7, -0.6))
    main = Bolt('main', (shield.x + 1.0, 5.5, 26), tuple(shield), seed=50, branches=6, width=0.07, energy=60000)
    chain = [Bolt(f'ch{i}', tuple(shield), end, seed=60 + i, branches=2, width=0.04, energy=20000)
             for i, end in enumerate([(-4.0, 5.2, -2.6), (4.2, 6.2, -2.7), (2.6, 8.6, -2.5), (-3.2, 6.4, -2.4)])]
    sp = Sparks('sp', 90, tuple(shield), speed=7.0, size=0.04, seed=8, up=0.5, gravity=8.0)
    sp2 = Sparks('sp2', 60, tuple(shield), speed=6.0, size=0.035, seed=9, up=0.5, gravity=8.0)
    front = light('front', kind='AREA', loc=(0.5, 2.0, 0), energy=0, colour=BOLT, size=2, look=(0, 6, -1))
    rain = Rain3D('rain', 190, (-4, -1, -3), (4, 6, 5), length=0.45, width=0.0022, speed=16, wind=(-6, 0), seed=4)
    cam = camera(lens=24, fstop=2.8, focus=8)

    def at(t):
        k = ease(t / 2.2)
        fl = flash(t, strikes)
        held(cam, t, lerpv((2.4, -2.5, -1.8), (2.0, -1.4, -1.5), k), (0.2, 6.0, lerp(1.0, 0.0, k)), amount=1.4, seed=19, jolt=min(1.0, 1.6 * fl))
        cam.data.dof.focus_distance = 7.5
        hit = flash(t, strikes[1:])
        main.set(hit, reach=ease(seg(t, 0.18, 0.3)) if t < 1.0 else ease(seg(t, 1.17, 1.25)), seed=bolt_seed(t, 14, 50))
        for i, c in enumerate(chain):
            c.set(flash(t, [(0.36 + i * 0.05, 0.8), (1.3 + i * 0.04, 0.6)]), seed=bolt_seed(t, 18, i * 4))
        sp.update(t, 0.3)
        sp2.update(t, 1.25)
        front.data.energy = 6000 * hit
        set_emit(fm, 0.12 + 1.2 * hit)
        glow_crystals(mats, fl)
        rain.update(t, fl, cam=cam)
        set_emit(bm, 0.3 + 0.6 * fl)
        world_flash(fl, 1.0, 4.0)
    return at


def rain_shot(strikes):
    """After: she comes down out of the storm, slowly, and the light softens; the clouds thin, the arcs are gone, and what is left is
    rain, ordinary and falling straight; the camera drifting back and up, almost still."""
    reset(world_colour=(0.012, 0.012, 0.024), fog=0.016, fog_colour=(0.5, 0.52, 0.7))
    bm, mats, _ = heights_set(5, near=False, emit=0.32, tint=(0.62, 0.62, 0.92))
    fig, fm = figure('kwame', 'kwame', 5.0, (-1.6, 7.0, -3.0), emit=0.16, tint=(0.82, 0.85, 1.0))
    H = 8.0
    vol, vm = figure('voltara', 'voltara', H, (1.6, 13, 6.0), emit=0.4)
    clouds = Sky('sky', 64, 30, (0, 32, 24), layers=2, depth=1.0, cover=0.6, scale=3.0, seed=9, idle=0.1)
    soft = light('soft', kind='AREA', loc=(0, 4, 10), energy=4000, colour=(0.7, 0.72, 0.9), size=12, look=(0, 10, 0))
    glowv = light('glowv', loc=(1.6, 11.5, 9), energy=400, colour=(1.0, 0.6, 0.35), radius=1.0)
    rain = Rain3D('rain', 150, (-5, 0, -3), (5, 8, 6), length=0.35, width=0.002, speed=12, wind=(-1.0, 0), seed=5)
    cam = camera(lens=24, fstop=4.0, focus=10)

    def at(t):
        k = ease(t / 3.4)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0.3, -3.0, -1.6), (0.6, -5.0, -0.6), k), lerpv((0.0, 10, 1.8), (0.2, 10, 3.2), k), amount=0.6, seed=23)
        down = ease(seg(t, 0.0, 3.4))
        vol.location.z = lerp(6.0, 2.2, down) + H / 2
        glowv.location.z = vol.location.z
        set_emit(vm, 0.3 + 0.3 * fl)
        glow_crystals(mats, 0.1 - 0.1 * k)
        clouds.update(t, fl * 0.5, wind=(0.010, 0))
        rain.update(t, 0.2 * fl, cam=cam)
        world_flash(fl, 1.0, 2.0)
    return at


# ======================================================================================================================================
# The binding: the coil, the clock and the glass on the altar; the glass uncorked, the storm out of it; copper and blue racing round the
# floor in a ring, the braziers standing on end; a bolt down on the altar, and the Goddess stepping down on it.
# ======================================================================================================================================

GLASS_AT = (0.05, 0.42, 0.16)
NECK = Vector((GLASS_AT[0], GLASS_AT[1], GLASS_AT[2] + 0.74 * 0.72))


def altar_set(tint=(0.5, 0.55, 1.0), emit=0.12):
    """The sanctum at night in the storm: its painting far back, the floor of polished stone, the altar of dark stone, and on it the three
    pieces: the coil, the clock-face and the storm-glass."""
    # (no screen-space ray tracing indoors: on polished stone at four samples it shows as a noisy weave; the stone's gloss comes from the
    #  lights' own highlights instead)
    bpy.context.scene.eevee.use_raytracing = False
    bd, bm = backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=emit, tint=tint)
    floor('floor', marble_mat('floorM', colour=(0.012, 0.012, 0.02), vein=(0.06, 0.06, 0.08), rough=0.42), z=-1.0, y=10)
    mb = marble_mat('altar', rough=0.38)
    slab('plinth', (3.6, 2.0, 0.2), (0, 0, -0.9), mb, 0.04)
    slab('altar', (3.0, 1.5, 0.82), (0, 0, -0.39), mb, 0.03)
    slab('altarTop', (3.4, 1.85, 0.16), (0, 0, 0.08), mb, 0.035)
    gold = metal_mat('trim', (0.75, 0.52, 0.2), rough=0.3)
    slab('trimF', (3.0, 0.03, 0.05), (0, -0.765, -0.06), gold, 0.01)
    slab('trimB', (3.0, 0.03, 0.05), (0, 0.765, -0.06), gold, 0.01)
    # (the three pieces laid out for an upright frame: the glass at the back, the clock-face and the coil before it)
    cl = coil('coil', (0.42, -0.2, 0.17), turns=6, r=0.15, pitch=0.028, wire=0.013, mat=copper_mat('coilCu', glow=0.0), lean=0.08)
    clock, hand = clock_face('clock', (-0.36, -0.26, 0.17), r=0.3, rot=(math.radians(-4), 0, math.radians(10)))
    glass = StormGlass('glass', GLASS_AT, h=0.72)
    return bm, cl, clock, glass


def window_beams(strikes):
    a = light('winA', kind='SPOT', loc=(-8, 6, 9), energy=0, colour=(0.78, 0.74, 1.0), spot=24, look=(0, 0, 0), radius=0.3)
    b = light('winB', kind='SPOT', loc=(7, 9, 10), energy=0, colour=(0.6, 0.62, 1.0), spot=22, look=(0, 0.5, 0), radius=0.4)

    def set_(t):
        a.data.energy = 30000 * flash(t, strikes[::2])
        b.data.energy = 25000 * flash(t, strikes[1::2])
    return set_


def altar(strikes):
    """The three pieces on the altar in the dark, the copper catching what little light there is, the storm in the glass turning; the
    lightning comes in at the windows in beams through the haze; the camera close, circling, not steady."""
    reset(world_colour=(0.002, 0.002, 0.006), fog=0.005, fog_colour=(0.55, 0.55, 0.8), fog_aniso=0.6)
    bm, cl, clock, glass = altar_set()
    beams = window_beams(strikes)
    warm = light('warm', kind='AREA', loc=(0.4, -2.6, 2.2), energy=90, colour=(1.0, 0.6, 0.35), size=2.5, look=(0, 0, 0), shadow=False)
    top = light('top', kind='AREA', loc=(-0.5, 0.5, 3.5), energy=60, colour=(0.55, 0.6, 1.0), size=2, look=(0, 0, 0), shadow=False)
    cool = light('cool', loc=(0.4, 0.9, 0.9), energy=25, colour=(0.45, 0.6, 1.0), radius=0.2, shadow=False)
    # (the fills light the pieces but are not seen mirrored in the polished stone)
    for l in (warm, top, cool):
        l.data.specular_factor = 0.0
    candles = [StormFire(f'c{i}', (x, y, 0.16), w=0.14, h=0.32, cards=2, energy=25, seed=i * 2.0) for i, (x, y) in enumerate([(-1.55, -0.78), (1.6, -0.75), (-1.55, 0.76), (1.55, 0.76)])]
    cam = camera(lens=30, fstop=2.2, focus=3)

    def at(t):
        k = ease(t / 4.4)
        fl = flash(t, strikes)
        a = math.radians(lerp(-24, 10, k))
        r = lerp(2.9, 2.35, k)
        held(cam, t, (math.sin(a) * r, 0.05 - math.cos(a) * r, lerp(2.0, 1.6, k)), (0.02, 0.06, 0.18), amount=0.6, seed=29, jolt=0.4 * fl)
        cam.data.dof.focus_distance = r
        beams(t)
        glass.update(t, 0.35 + 0.4 * fl)
        for i, c in enumerate(candles):
            c.update(t + i * 0.3, stand=0.2 * fl)
        set_emit(bm, 0.12 + 0.5 * fl)
        world_flash(fl, 1.0, 3.0)
    return at


def cork(strikes):
    """Close on the storm-glass: the storm inside it thrashing, the cork working loose; it shoots out, and the storm comes up out of the
    neck in arcs, crackling up into the dark."""
    reset(world_colour=(0.002, 0.002, 0.006), fog=0.005, fog_colour=(0.55, 0.55, 0.8))
    bm, cl, clock, glass = altar_set(emit=0.08)
    neck = NECK
    out = [Bolt(f'out{i}', tuple(neck), tuple(neck + Vector(d)), seed=70 + i, branches=2, depth=5, width=0.0006, energy=800)
           for i, d in enumerate([(-0.35, -0.1, 0.9), (0.3, 0.2, 1.0), (0.05, -0.3, 1.1), (0.45, -0.05, 0.7)])]
    sp = Sparks('sp', 50, tuple(neck), speed=1.6, size=0.0035, gravity=3.0, seed=12, up=0.9)
    burst = light('burst', loc=tuple(neck + Vector((0, -0.3, 0.3))), energy=0, colour=(0.55, 0.65, 1.0), radius=0.15, shadow=False)
    warm = light('warm', kind='AREA', loc=(0.6, -1.5, 1.2), energy=40, colour=(1.0, 0.6, 0.35), size=1.5, look=tuple(neck))
    rimL = light('rimL', kind='AREA', loc=(-1.0, 1.4, 1.2), energy=40, colour=(0.55, 0.6, 1.0), size=1.0, look=tuple(neck), shadow=False)
    cam = camera(lens=50, fstop=2.4, focus=1.5)

    def at(t):
        k = ease(t / 2.4)
        fl = flash(t, strikes)
        pop = ease(seg(t, 0.9, 1.4))
        held(cam, t, lerpv((0.55, -0.95, 0.72), (0.5, -0.8, 0.85), k), (0.05, 0.42, lerp(0.52, 0.82, pop)), amount=0.4 + 0.8 * pop, seed=31, jolt=fl)
        cam.data.dof.focus_distance = (Vector(cam.location) - neck).length
        rattle = (1 - pop) * seg(t, 0.2, 0.9)
        glass.uncork(pop, spin=0.0)
        glass.cork.location.x += math.sin(t * 70) * 0.004 * rattle
        glass.update(t, 0.5 + 0.5 * seg(t, 0.0, 0.9))
        for i, b in enumerate(out):
            on = hash1(int(t * 14) + i * 3, 9) > 0.35
            b.set(pop * (1.0 if on else 0.3), reach=ease(seg(t, 0.95 + i * 0.06, 1.25 + i * 0.06)), seed=bolt_seed(t, 16, 70 + i))
        sp.update(t, 0.95)
        burst.data.energy = 120 * pop + 300 * fl
        set_emit(bm, 0.08 + 0.3 * fl)
        world_flash(fl, 1.0, 0.8)
    return at


def ring(strikes):
    """From high above: copper and blue run across the floor round the altar in a ring of crackling arcs, racing round both ways from the
    front to meet behind; every brazier in the sanctum stands on end."""
    reset(world_colour=(0.002, 0.002, 0.006), fog=0.004, fog_colour=(0.5, 0.5, 0.8))
    bm, cl, clock, glass = altar_set(emit=0.1)
    n = 16
    R = 2.5
    pts = [(math.cos(i / n * math.tau - math.pi / 2) * R, math.sin(i / n * math.tau - math.pi / 2) * R, -0.96) for i in range(n)]
    arcs = [Bolt(f'r{i}', pts[i], pts[(i + 1) % n], seed=80 + i, branches=1, depth=5, width=0.01, energy=120,
                 colour=(0.6, 0.7, 1.0), jag=0.12) for i in range(n)]
    # (the copper: two bright wires drawn round the floor from the front, both ways, under the blue arcs)
    rings = []
    for side in (1, -1):
        cu = bpy.data.curves.new(f'copper{side}', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 0.012
        sp_ = cu.splines.new('POLY')
        m = 64
        sp_.points.add(m)
        for j in range(m + 1):
            a = -math.pi / 2 + side * j / m * math.pi
            sp_.points[j].co = (math.cos(a) * R, math.sin(a) * R, -0.985, 1)
        cu.materials.append(glow_mat(f'copperM{side}', (1.0, 0.55, 0.25), 12.0))
        ob = bpy.data.objects.new(f'copper{side}', cu)
        bpy.context.scene.collection.objects.link(ob)
        rings.append(cu)
    braziers = [StormFire(f'br{i}', (x, y, -1.0), w=0.7, h=1.1, cards=3, energy=110, seed=i * 3.0) for i, (x, y) in enumerate([(-2.1, 3.2), (2.1, 3.2)])]
    glow = light('glow', kind='AREA', loc=(0, 0, 5.0), energy=0, colour=(0.55, 0.6, 1.0), size=8.0, look=(0, 0, -1))
    beams = window_beams(strikes)
    cam = camera(lens=16, fstop=4.0, focus=9)

    def at(t):
        k = ease(t / 3.0)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0, -4.2, 5.0), (0, -4.6, 8.0), k), (0, 0.4, -0.9), amount=1.1, seed=37, jolt=0.5 * fl)
        cam.data.dof.focus_distance = cam.location.length
        lit = seg(t, 0.1, 1.6)
        for i, b in enumerate(arcs):
            # (from the front, both ways round, to meet behind the altar)
            d = min(i, n - i) / (n / 2)
            on = ease(seg(lit, d * 0.85, d * 0.85 + 0.1))
            b.set(on * (0.6 + 0.4 * (hash1(int(t * 15) + i, 4) > 0.3)), seed=bolt_seed(t, 15, 80 + i))
        for cu in rings:
            cu.bevel_factor_end = max(0.001, ease(seg(lit, 0.0, 0.95)))
        stand = ease(seg(t, 0.4, 1.8))
        for i, br in enumerate(braziers):
            br.update(t + i * 0.7, scale=1.0, stand=stand)
        glass.update(t, 0.6 + 0.4 * lit)
        glow.data.energy = 600 * ease(lit) * (1 + 0.2 * wobble(t, 4, 2))
        beams(t)
        set_emit(bm, 0.1 + 0.5 * fl)
        world_flash(fl, 1.0, 3.0)
    return at


def descent(strikes):
    """A bolt comes down on the altar and does not stop: and down it, as down a stair, Voltara steps out of the storm, the column of
    lightning crawling round her, sparks pouring off the stone; the camera low, tilting up after her as she comes."""
    reset(world_colour=(0.002, 0.002, 0.008), fog=0.005, fog_colour=(0.5, 0.5, 0.8))
    bm, cl, clock, glass = altar_set(emit=0.08)
    H = 5.5
    fig, fm = figure('voltara', 'voltara', H, (0, 2.0, 12.0), emit=0.6)
    # (one column straight down, the stair she comes down, and a thin second strand wound round it)
    col = [Bolt(f'col{i}', (dx, 1.7, 22), (dx * 0.1, 0.25, 0.2), seed=90 + i, branches=3 if i == 0 else 1, width=0.024 if i == 0 else 0.009, energy=7000 if i == 0 else 1000, jag=0.1 if i == 0 else 0.14) for i, dx in enumerate((0.15, -0.5))]
    sp = Sparks('sp', 70, (0, 0.1, 0.25), speed=4.5, size=0.03, seed=14, up=0.6, gravity=8.0)
    sp2 = Sparks('sp2', 50, (0, 0.1, 0.25), speed=4.0, size=0.025, seed=15, up=0.6, gravity=8.0)
    back = light('back', kind='AREA', loc=(0, 4, 6), energy=0, colour=(0.6, 0.6, 1.0), size=3, look=(0, 2, 4), shadow=False)
    back.data.volume_factor = 0.0
    copperL = light('copperL', loc=(-2, -2, 4), energy=0, colour=(1.0, 0.55, 0.3), radius=1.0)
    cam = camera(lens=20, fstop=2.8, focus=7)

    def at(t):
        k = ease(t / 3.2)
        fl = flash(t, strikes)
        step = ease(seg(t, 0.25, 2.6))
        fig.location.z = lerp(12.0, 1.0, step) + H / 2
        set_emit(fm, 0.34 + 0.45 * fl)
        held(cam, t, lerpv((0.4, -7.5, 0.2), (0.2, -8.6, 0.6), k), (0, 1.6, lerp(2.6, 3.4, k) + 2.5 * (1 - step)), amount=1.5, seed=41, jolt=fl)
        cam.data.dof.focus_distance = 9.8
        live = (1 - 0.8 * seg(t, 2.4, 3.2))
        for i, b in enumerate(col):
            b.set(live * (0.5 + 0.5 * fl) * (1.0 if i == 0 or hash1(int(t * 12) + i, 6) > 0.4 else 0.0), reach=1.0, seed=bolt_seed(t, 14, 90 + i))
        sp.update(t, 0.0)
        sp2.update(t, 0.5)
        back.data.energy = 2500 * (0.3 + fl) * live
        copperL.data.energy = 1000 * step
        glass.update(t, 0.8)
        set_emit(bm, 0.08 + 0.4 * fl)
        world_flash(fl, 1.0, 1.5)
    return at


def bound(strikes):
    """Bound: she hangs over the altar at rest, copper-warm, the storm gone quiet in her hands; the three pieces glowing under her; the
    camera, for once, almost still, easing back."""
    reset(world_colour=(0.004, 0.003, 0.008), fog=0.005, fog_colour=(0.6, 0.5, 0.7))
    bm, cl, clock, glass = altar_set(emit=0.18, tint=(0.7, 0.65, 0.95))
    H = 5.5
    fig, fm = figure('voltara', 'voltara', H, (0, 2.0, 1.0), emit=0.7)
    hl, hr = goddess_point(fig, H, V_LEFT), goddess_point(fig, H, V_RIGHT)
    arcs = [Bolt('kL', tuple(hl), tuple(hl + Vector((-0.8, -0.2, 1.0))), seed=3, branches=1, depth=4, width=0.015, energy=800),
            Bolt('kR', tuple(hr), tuple(hr + Vector((0.9, -0.2, 0.9))), seed=4, branches=1, depth=4, width=0.015, energy=800)]
    warm = light('warm', kind='AREA', loc=(0, -3, 3.5), energy=1100, colour=(1.0, 0.62, 0.38), size=5, look=(0, 2, 3))
    blue = light('blue', kind='AREA', loc=(0, 5, 6), energy=5000, colour=(0.5, 0.58, 1.0), size=6, look=(0, 2, 3))
    braziers = [StormFire(f'br{i}', (x, y, -1.0), w=0.7, h=1.1, cards=3, energy=100, seed=i * 3.0) for i, (x, y) in enumerate([(-2.4, 3.0), (2.4, 3.0)])]
    cam = camera(lens=24, fstop=2.8, focus=8)

    def at(t):
        k = ease(t / 4.4)
        fl = flash(t, strikes)
        held(cam, t, lerpv((0.0, -7.8, 1.2), (0.0, -9.6, 1.7), k), (0, 1.6, lerp(2.9, 2.7, k)), amount=0.4, seed=43)
        cam.data.dof.focus_distance = 9.8 + 1.8 * k
        fig.location.z = 1.0 + H / 2 + math.sin(t * 1.1) * 0.08
        set_emit(fm, 0.38 + 0.3 * fl)
        for i, b in enumerate(arcs):
            b.set(0.6 * (hash1(int(t * 10) + i, 8) > 0.5), seed=bolt_seed(t, 12, i))
        for i, br in enumerate(braziers):
            br.update(t + i, scale=1.0, stand=0.15 * (1 - k))
        glass.update(t, 0.2)
        set_emit(bm, 0.18 + 0.3 * fl)
        world_flash(fl, 1.0, 2.0)
    return at


SHOTS = {'keep': keep, 'tower': tower, 'sanctum': sanctum, 'goddess': goddess, 'heights': heights, 'hanging': hanging, 'kwame': kwame,
         'strike': strike, 'rain': rain_shot, 'altar': altar, 'cork': cork, 'ring': ring, 'descent': descent, 'bound': bound}


def main():
    shots, _, _ = timeline(FILM)
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    resume = os.environ.get('RESUME')
    chunk = int(os.environ.get('CHUNK', '0'))
    done = 0
    for name, start_s, secs, film_strikes in shots:
        start = int(round(start_s * FPS))
        n = int(round((start_s + secs) * FPS)) - start
        local = [(s - start_s, k) for s, k in film_strikes]
        todo = [i for i in range(n) if not ((only and start + i not in only) or (not only and (start + i) % step))
                and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not todo:
            continue
        at = SHOTS[name](local)
        for i in todo:
            at(i / FPS)
            render_frame(os.path.join(out, f'f{start + i:04d}.png'))
            print('frame', start + i, flush=True)
            done += 1
            if chunk and done >= chunk:
                print('chunk done', flush=True)
                sys.exit(3)
    print('frames', int(round(timeline(FILM)[2] * FPS)))


main()
