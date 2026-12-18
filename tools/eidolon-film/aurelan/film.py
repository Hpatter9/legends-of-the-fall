"""EIDOLON-FILM, Aurelan (docs/notes/eidolon-film-aurelan.md): Aurelan's chain told as three short films, shot in Blender on the shared stage
(`../stage.py`, read only) with Aurelan's own pieces (`kit.py`).

Aurelan is light, where Askel is fire in the dark: every shot is warm and bright, the camera rises (a crane up a hall, a tilt up into the
light, a climb up a hill), and the light itself is the effect: shafts of dawn through high windows, a sun lifting behind the Lion, a ring of
gold and rose running out across a floor, petals and feathers drifting down through the beams.

Run (make.sh beside this does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/aurelan/film.py <film> <out dir>
    film     aurelan-prologue | aurelan-trial | aurelan-binding
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=8; RESUME=1 keeps frames on disk;
    CHUNK=60 at most sixty frames a process (the software graphics driver tires after a hundred or so)
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector
from stage import FPS, aim, camera, ease, lerp, lerpv, light, render_frame, reset, seg, tick_volume, volume_box, volume_mat, wobble, flicker
from kit import (CREAM, GOLD, ROSE, Drift, Shaft, altar, card, column, crown, emit_glow, floor, halo, haze_box, lantern, motes, ring_floor_mat,
                 set_value, size_of, thread, marble_mat)

FILM, OUT = sys.argv[-2], sys.argv[-1]

WARM_WORLD = (0.32, 0.24, 0.16)


def dawn_world(fog=0.007, colour=(1.0, 0.86, 0.66), world=WARM_WORLD, aniso=0.55, box=((90, 90, 110), (0, 15, 25))):
    """Every one of Aurelan's shots: a warm world (never black) lighting everything softly, and a fine haze round the set that the light
    shows in, scattering forwards so the beams read against the camera (in a box: `haze_box` says why not in the world)."""
    sc = reset(world_colour=world)
    if fog:
        haze_box('haze_world', box[0], box[1], density=fog, colour=colour, aniso=aniso)
    return sc


def hall_backdrop(name='hall', y=32.0, h=66.0, z=21.0, emit=0.55, tint=(1, 1, 1)):
    """The Rookery's hall at dawn (its painting re-lit gold, prep.py), deep behind everything."""
    return card(name, 'hall', h, (0, y, z), emit=emit, alpha=False, tint=tint)


def layered(key, cam0, base_y=40.0, base_h=62.0, base_z=10.0, layers=((0.6, 1.0, 0.0), (0.28, 0.66, 22.0), (0.0, 0.34, 9.0)), emit=0.6, prefix='L'):
    """A painting cut into depth layers (its sky and far hills, its middle ground, its near ground), each a card at its own depth scaled so
    that from `cam0` they line up into the whole painting; when the camera moves they part, as real distance would. A layer's tuple is
    (v0, v1, y): the slice of the painting (0 its foot, 1 its top) and its depth (0: the painting's own depth, at the back)."""
    iw, ih = size_of(key)
    W = base_h * iw / ih
    cx, cy, cz = cam0
    out = []
    for i, (v0, v1, y) in enumerate(layers):
        y = y or base_y
        k = (y - cy) / (base_y - cy)
        h = base_h * (v1 - v0)
        zc = base_z - base_h / 2 + base_h * (v0 + v1) / 2
        ob, m = card(f'{prefix}{key}{i}', key, h * k, (cx + 0 * k, y, cz + (zc - cz) * k), emit=emit, alpha=False,
                     crop=(0.0, v0, 1.0, v1) if (v0, v1) != (0.0, 1.0) else None)
        ob.scale = (1.0 + 0.04 * i, 1, 1)
        out.append((ob, m))
    return out


# =====================================================================================================================================
# The prologue, "The Late Dawn": the Rookery before sunrise, the light late and thin in its windows; Gwen Tallow at the altar with her
# lamp guttering; then the dawn breaks through the high windows and the Lion of Dawn comes down the light.
# =====================================================================================================================================

def hall(t, sc):
    """Prologue 1 (5.5 s): the Rookery's hall before sunrise. The camera rises from the floor of the aisle between marble pillars, tilting
    slowly up towards the high windows, where thin, late shafts of grey-gold light slant down through the haze and the dust hangs in them."""
    dawn_world(fog=0.008, colour=(0.95, 0.85, 0.72))
    hall_backdrop(emit=0.5)
    floor('floor', ring_floor_mat('floor', base=(0.24, 0.19, 0.15), rough=0.35), y=12)
    mm = marble_mat('pillars', (0.74, 0.64, 0.52), rough=0.35)
    for i, (sx, y) in enumerate([(-1, 1.0), (1, 1.0), (-1, 9.0), (1, 9.0), (-1, 17.0), (1, 17.0)]):
        column(f'c{i}', (sx * 4.4, y, -4.5), h=15.0, mat=mm)
    shafts = [Shaft(f's{i}', (-11 + i * 2.2, 26 - i * 3.0, 28), (-1.6 + i * 1.6, 8 - i * 2.2, -4.5), w=1.6 + 0.4 * i, strength=2.4,
                    energy=9000, seed=i * 3.1, spot=6) for i in range(3)]
    light('candles', kind='AREA', loc=(0, 22, 0), energy=1800, colour=(1.0, 0.7, 0.4), size=10, look=(0, 8, -4.5))
    light('sky', kind='SUN', energy=0.6, colour=(0.75, 0.82, 1.0), look=(0.3, 1, -1.5))
    dust = motes('dust', 110, (-5, 0, -4.5), (5, 22, 12), seed=1, strength=6, size=0.02, speed=0.12)
    haze = volume_box('haze', (16, 30, 2.4), (0, 14, -3.4), volume_mat('haze', 'fog', density=0.018, colour=(0.95, 0.85, 0.7), scale=1.2, rise=0.03))
    cam = camera(lens=21, fstop=2.8, focus=20)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, lerpv((0.9, -7.5, -3.7), (0.2, -6.0, 3.4), k), lerpv((0.2, 30, 3.5), (0, 30, 19.0), k))
        cam.data.dof.focus_distance = lerp(22, 30, k)
        for i, s in enumerate(shafts):
            s.update(t, cam, (0.32 + 0.12 * ease(seg(t, 0.5, 5.0))) * (1 + 0.06 * wobble(t, i, 0.2)))
        dust.update(t, density=0.85)
        tick_volume(haze.data.materials[0], t)
    return at, 5.5


def gwen(t, sc):
    """Prologue 2 (5 s): Gwen Tallow behind the altar, her tavern lantern on it guttering low; the camera rises slowly from the little flame
    to her face, the hall's gold soft behind her."""
    dawn_world(fog=0.01, colour=(1.0, 0.86, 0.68))
    hall_backdrop(emit=0.45, y=30)
    floor('floor', ring_floor_mat('floor', base=(0.34, 0.28, 0.22), rough=0.3), z=-3.7, y=8)
    top = altar('altar', (0, 2.4, -3.7), scale=1.0, runner=False)
    g, gm = card('gwen', 'gwen', 3.3, (0.55, 4.2, top + 1.35), emit=0.32, rough=0.75)
    fm, li, flame = lantern('lamp', (-0.95, 2.1, top), s=1.15)
    key = light('key', kind='AREA', loc=(-3.5, -1.5, 1.5), energy=380, colour=(1.0, 0.8, 0.6), size=3.0, look=(0.5, 4.2, top + 1.2))
    rim = light('rim', kind='AREA', loc=(2.5, 7.0, 2.5), energy=900, colour=(1.0, 0.82, 0.5), size=3.0, look=(0.5, 4.2, top + 1.2))
    dust = motes('dust', 50, (-2.5, 1, top), (3, 6, top + 4), seed=2, strength=4, size=0.012, speed=0.06)
    cam = camera(lens=42, fstop=1.8, focus=5)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((-0.7, -2.6, top + 0.25), (0.15, -3.4, top + 1.55), k), lerpv((-0.9, 2.1, top + 0.3), (0.5, 4.2, top + 1.7), k))
        cam.data.dof.focus_distance = lerp(4.9, 7.6, ease(seg(t, 1.0, 4.0)))
        # (the lantern gutters: dimming and catching again, lower each time)
        g_ = 0.55 + 0.25 * math.sin(t * 9.0) * math.sin(t * 3.1) - 0.08 * t
        fm.node_tree.nodes['Emission'].inputs['Strength'].default_value = max(1.2, 6.0 * g_)
        li.data.energy = max(8, 70 * g_)
        flame.scale = (1, 1, max(0.8, 2.1 * (0.7 + 0.3 * g_)))
        dust.update(t, density=0.8)
    return at, 5.0


def dawn(t, sc):
    """Prologue 3 (5.5 s): the dawn breaks. The rose window flares; shafts of gold pour down through the hall; petals and feathers drift
    down through them; and high in the light the Lion of Dawn appears, haloed, coming down. The camera tilts up from the floor to him."""
    dawn_world(fog=0.009, colour=(1.0, 0.85, 0.62))
    # (the camera tilts high here: a slightly longer lens keeps the hall's top out of the frame, and the pillars rise out of it)
    hb, hm = hall_backdrop(emit=0.5)
    floor('floor', ring_floor_mat('floor', base=(0.24, 0.19, 0.15), rough=0.35), y=12)
    mm = marble_mat('pillars', (0.76, 0.66, 0.54), rough=0.35)
    for i, (sx, y) in enumerate([(-1, 2.0), (1, 2.0), (-1, 11.0), (1, 11.0)]):
        column(f'c{i}', (sx * 4.6, y, -4.5), h=34.0, mat=mm)
    win, winm = halo('window', 18, (0, 31.0, 27.5), colour=(1.0, 0.85, 0.55), rays=20, strength=3.5, core=0.18)
    shafts = [Shaft(f's{i}', (-3 + i * 1.5, 30, 27.5), (-6 + i * 3.0, 6 + (i % 2) * 3, -4.5), w=2.2, strength=2.8, energy=14000,
                    seed=i * 2.3, spot=7) for i in range(5)]
    lion, lm = card('aurelan', 'aurelan', 10.0, (0, 15, 9), emit=0.9, rough=0.6)
    lh, lhm = halo('lionHalo', 16, (0, 16.5, 9.5), colour=GOLD, rays=14, strength=2.2, core=0.22)
    fall = Drift('fall', 70, (-6, -2, -4.5), (6, 14, 15), size=0.22, speed=0.55, seed=3)
    dust = motes('dust', 120, (-6, 0, -4.5), (6, 22, 16), seed=4, strength=8, size=0.022, speed=0.15)
    under = light('lionLight', kind='AREA', loc=(0, 9, 5), energy=0, colour=(1.0, 0.85, 0.55), size=6, look=(0, 15, 9))
    cam = camera(lens=22, fstop=3.2, focus=20)

    def at(t):
        k = ease(t / 5.5)
        up = ease(seg(t, 0.2, 2.6))
        aim(cam, lerpv((0.3, -6.0, -3.6), (0.0, -5.0, -1.0), k), lerpv((0.0, 20, 2.0), (0, 15, 9.0), ease(seg(t, 0.4, 4.6))))
        cam.data.dof.focus_distance = lerp(18, 25, k)
        set_value(winm, 'opacity', 0.25 + 1.1 * up)
        set_value(winm, 'spin', t * 0.15)
        for i, s in enumerate(shafts):
            s.update(t, cam, (0.15 + 0.95 * ease(seg(t, 0.2 + i * 0.15, 2.2 + i * 0.15))) * (1 + 0.05 * wobble(t, i, 0.3)))
        come = ease(seg(t, 1.6, 4.4))
        lion.location = (0, 15, lerp(12.5, 8.5, come))
        set_value(lm, 'opacity', come)
        emit_glow(lm, 0.5 + 0.6 * come)
        lh.location = (0, 16.5, lion.location.z + 0.8)
        set_value(lhm, 'opacity', 0.55 * come)
        set_value(lhm, 'spin', -t * 0.3)
        under.data.energy = 1800 * come
        fall.update(t, density=0.3 + 0.7 * up)
        dust.update(t, density=0.6 + 0.4 * up)
    return at, 5.5


# =====================================================================================================================================
# The trial, "The Dawn Hill": the hill above the Rookery an hour before sunrise, the east grey and a warmth waiting in it; Kwame climbing
# to meet the Lion; then the sun comes up behind Aurelan on the crest.
# =====================================================================================================================================

CAM0 = (0.0, -6.0, 0.0)


def grass_mat(name):
    """Dark grass under the near layer, where the camera might see past the painting's foot: a cool green-brown, mottled."""
    from stage import stone_mat
    return stone_mat(name, (0.05, 0.06, 0.04), rough=0.9, bump=0.8)


def hill(t, sc):
    """Trial 1 (5 s): the hill before sunrise. The painting in three depth layers; the camera climbs up the slope through the low mist, the
    layers parting; along the eastern hills a warmth gathering where the sun will come."""
    dawn_world(fog=0.006, colour=(0.8, 0.82, 0.95), world=(0.05, 0.055, 0.07), aniso=0.4)
    lay = layered('hill', CAM0)
    glow, gm = halo('east', 34, (0, 39.0, 29.0), colour=(1.0, 0.66, 0.36), rays=0, strength=1.3, core=0.4)
    floor('ground', grass_mat('ground'), w=80, d=60, z=-6.6, y=20)
    mist = volume_box('mist', (40, 30, 3.0), (0, 16, -3.0), volume_mat('mist', 'fog', density=0.06, colour=(0.85, 0.85, 0.95), scale=1.0, rise=0.02))
    light('sky', kind='SUN', energy=1.0, colour=(0.75, 0.82, 1.0), look=(0, 1, -0.6))
    dust = motes('dust', 50, (-6, 0, -4), (6, 16, 4), seed=5, strength=3, size=0.015, speed=0.05)
    cam = camera(lens=28, fstop=4.0, focus=25)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.0, -6.0, 0.4), (0.3, -2.5, 4.0), k), lerpv((0.0, 40, 13.0), (0.0, 40, 19.0), k))
        set_value(gm, 'opacity', 0.25 + 0.45 * ease(seg(t, 0.5, 5.0)))
        set_value(gm, 'spin', t * 0.05)
        tick_volume(mist.data.materials[0], t, drift=(0.15, 0.0))
        dust.update(t, density=0.7)
    return at, 5.0


def kwame(t, sc):
    """Trial 2 (5 s): Kwame on the hillside, sword low, looking up the slope at what waits on the crest; the warmth of the coming dawn
    growing on his face and armour. The camera rises from the grass at his boots to his face."""
    dawn_world(fog=0.006, colour=(0.8, 0.82, 0.95), world=(0.05, 0.055, 0.07), aniso=0.4)
    layered('hill', CAM0, base_z=-14.0, layers=((0.0, 1.0, 0.0),), emit=0.85)
    near = card('grass', 'hill', 3.0, (0.0, 1.2, -4.6), emit=0.75, alpha=False, crop=(0.0, 0.0, 1.0, 0.22))
    kw, km = card('kwame', 'kwame', 4.2, (0.2, 4.0, -2.3), emit=0.22, rough=0.65)
    key = light('dawnKey', kind='AREA', loc=(1.5, -3.0, 3.0), energy=0, colour=(1.0, 0.72, 0.4), size=4.0, look=(0.2, 4.0, -1.0))
    fill = light('sky', kind='AREA', loc=(-2.5, 9.0, 3.0), energy=600, colour=(0.6, 0.7, 1.0), size=5.0, look=(0.2, 4.0, -1.0))
    dust = motes('dust', 50, (-3, 1, -4), (3, 6, 1), seed=6, strength=4, size=0.012, speed=0.05)
    cam = camera(lens=38, fstop=2.0, focus=6)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.8, -2.0, -3.0), (0.35, -2.6, -0.7), k), lerpv((0.2, 4.0, -2.4), (0.2, 4.0, -0.75), k))
        cam.data.dof.focus_distance = lerp(5.8, 6.6, k)
        key.data.energy = 300 + 1600 * ease(seg(t, 0.3, 5.0))
        emit_glow(km, 0.18 + 0.12 * ease(seg(t, 0.3, 5.0)))
        dust.update(t, density=0.7)
    return at, 5.0


def sunrise(t, sc):
    """Trial 3 (5 s): the sun comes up behind the Lion. Aurelan on the crest, huge; the sun lifting out of the hills behind him, its rays
    wheeling; the grey hill going gold; the camera low below him, rising and tilting up."""
    dawn_world(fog=0.01, colour=(1.0, 0.82, 0.6), world=(0.07, 0.05, 0.035), aniso=0.6)
    pre = layered('hill', CAM0, layers=((0.0, 1.0, 0.0),), emit=0.55, prefix='P')
    gold = layered('hill-dawn', CAM0, layers=((0.0, 1.0, 39.9),), emit=0.7, prefix='G')
    sun_halo, shm = halo('sun', 30, (0, 30, 6.0), colour=(1.0, 0.82, 0.5), rays=18, strength=3.4, core=0.1)
    lion, lm = card('aurelan', 'aurelan', 9.0, (0, 18.0, 4.0), emit=1.0, rough=0.6)
    back = light('sunBack', kind='AREA', loc=(0, 26, 6), energy=0, colour=(1.0, 0.75, 0.4), size=8, look=(0, 0, 0))
    front = light('front', kind='AREA', loc=(0, 4, 2), energy=0, colour=(1.0, 0.8, 0.55), size=6, look=(0, 18, 4))
    dust = motes('dust', 90, (-7, 4, -3), (7, 20, 9), seed=7, strength=7, size=0.022, speed=0.1)
    cam = camera(lens=22, fstop=3.5, focus=20)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.0, -5.0, -3.2), (0.0, -4.0, 0.2), k), lerpv((0.0, 18, 2.0), (0.0, 18, 5.6), k))
        rise_ = ease(seg(t, 0.2, 4.2))
        # (the sun gathers behind his body and climbs to blaze behind his head)
        sun_halo.location = (0, 30, lerp(1.5, 8.5, rise_))
        set_value(shm, 'opacity', 0.1 + 1.1 * rise_)
        set_value(shm, 'spin', t * 0.25)
        set_value(gold[0][1], 'opacity', ease(seg(t, 0.8, 4.0)))
        back.data.energy = 3000 + 9000 * rise_
        front.data.energy = 800 * rise_
        emit_glow(lm, 0.9 + 0.5 * rise_)
        dust.update(t, density=0.5 + 0.5 * rise_)
    return at, 5.0


# =====================================================================================================================================
# The binding: the three pieces on the altar in a shaft of dawn; the lamp flares and a ring of gold and rose runs out across the floor;
# the Lion of Dawn walks out of the light.
# =====================================================================================================================================

def pieces(t, sc):
    """The binding 1 (5 s): on the altar, in a shaft of early light, the thread of his mane, the crown of beaten gold, Gwen's lantern; the
    camera rising slowly from the altar's edge to look down on them, the dust turning in the beam."""
    dawn_world(fog=0.012, colour=(1.0, 0.86, 0.66))
    hall_backdrop(emit=0.4, y=26, h=34, z=8)
    floor('floor', ring_floor_mat('floor', base=(0.34, 0.28, 0.22), rough=0.3), z=-1.5, y=6)
    top = altar('altar', (0, 0, -1.5), scale=1.0, runner=False)
    # (the three in depth, as an upright frame holds them: the thread nearest, the crown, the lantern behind)
    crown('crown', (0.05, 0.05, top), r=0.36, glow=0.15)
    fm, li, flame = lantern('lamp', (0.5, 0.6, top), s=1.0)
    th, thm = thread('thread', (-0.4, -0.5, top), s=0.55, glow=0.9)
    beam = Shaft('beam', (-6.0, 6.0, 9.0), (0.0, 0.0, top), w=2.4, strength=1.8, energy=5000, seed=1.0, spot=10)
    light('fill', kind='AREA', loc=(2.5, -3.0, 2.5), energy=300, colour=(1.0, 0.85, 0.7), size=3, look=(0, 0, top))
    dust = motes('dust', 80, (-2.5, -1, top), (1.5, 2, top + 4), seed=8, strength=6, size=0.01, speed=0.05)
    glint = light('glint', loc=(-1.2, -1.6, top + 1.4), energy=40, colour=(1.0, 0.9, 0.75), radius=0.05)
    cam = camera(lens=34, fstop=2.4, focus=4.2)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.45, -3.6, top + 0.5), (0.15, -2.6, top + 2.6), k), lerpv((0.05, 0.05, top + 0.3), (0.05, 0.05, top + 0.05), k))
        cam.data.dof.focus_distance = (Vector(cam.location) - Vector((0.1, 0.1, top))).length
        beam.update(t, cam, 0.7 + 0.05 * wobble(t, 2, 0.2))
        flicker(li, t, 0.15, 1.0, 3)
        thm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.7 + 0.5 * (0.5 + 0.5 * math.sin(t * 2.2))
        dust.update(t, density=0.9)
    return at, 5.0


def ring(t, sc):
    """The binding 2 (4.5 s): seen from high above the altar, the lantern flares and a ring of gold and rose runs out across the floor from
    it; as it reaches each candle-lantern round the hall the lantern blazes and a pool of light opens on the floor round it; the camera
    rising and turning slowly, looking straight down."""
    dawn_world(fog=0.003, colour=(1.0, 0.86, 0.66))
    # (a darker floor than the hall's elsewhere, so the light running across it reads)
    fmat = ring_floor_mat('floor', base=(0.17, 0.13, 0.1), rough=0.3)
    fl = floor('floor', fmat, w=60, d=60, z=-1.5, y=0)
    top = altar('altar', (0, 0, -1.5), scale=1.0, runner=False)
    crown('crown', (0.05, 0.05, top), r=0.36, glow=0.2)
    fm, li, flame = lantern('lamp', (0.5, 0.6, top), s=1.0)
    thread('thread', (-0.4, -0.5, top), s=0.55, glow=2.0)
    stands, pools = [], []
    for i in range(10):
        a = i / 10 * math.tau
        x, y = math.cos(a) * 5.6, math.sin(a) * 5.6
        sfm, sli, sfl = lantern(f'stand{i}', (x, y, -1.5), s=2.2)
        # (the lanterns' own lights are left out: ten of them in the haze made every frame slow; their pools of light stand for them)
        sli.hide_render = True
        stands.append((sfm, sfl))
        pool, pm = halo(f'pool{i}', 4.2, (x, y, -1.48), colour=(1.0, 0.66, 0.3), rays=8, strength=2.6, core=0.22)
        pool.rotation_euler = (math.radians(-90), 0, a)
        pools.append(pm)
    flare = light('flare', loc=(0.5, 0.6, top + 1.0), energy=0, colour=(1.0, 0.78, 0.45), radius=0.4)
    light('amb', kind='SUN', energy=0.3, colour=(1.0, 0.9, 0.8), look=(0.2, 0.3, -1))
    dust = motes('dust', 60, (-6, -6, -1.5), (6, 6, 3), seed=9, strength=6, size=0.03, speed=0.1)
    cam = camera(lens=24, fstop=5.0, focus=10)

    def at(t):
        k = ease(t / 4.5)
        z = lerp(7.5, 15.0, k)
        # (tilted a little off straight down, so the lanterns' glass and flames show, not only their roofs)
        aim(cam, (0.0, lerp(-3.2, -4.6, k), z), (0.0, 0.6, -1.5), roll=math.radians(lerp(0, 20, k)))
        cam.data.dof.focus_distance = z + 1.5
        go = ease(seg(t, 0.4, 3.6))
        r = lerp(0.6, 11.0, go)
        set_value(fmat, 'radius', r)
        set_value(fmat, 'width', 0.9 + 0.8 * go)
        set_value(fmat, 'bright', 4.5 * ease(seg(t, 0.2, 0.8)) * (1 - 0.3 * seg(t, 3.6, 4.5)))
        flare.data.energy = 900 * ease(seg(t, 0.1, 0.6)) * (1 - 0.4 * seg(t, 1.5, 4.5))
        fm.node_tree.nodes['Emission'].inputs['Strength'].default_value = 6 + 30 * ease(seg(t, 0.1, 0.6))
        on = ease(seg(r, 5.0, 6.4))
        for (sfm, sfl), pm, i in zip(stands, pools, range(10)):
            sfm.node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.4 + 12 * on
            bpy.data.materials[f'stand{i}_capglass'].node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.2 + 4.5 * on
            sfl.scale = (1, 1, 0.6 + 1.8 * on)
            set_value(pm, 'opacity', 1.1 * on * (1 + 0.08 * wobble(t, i, 0.6)))
            set_value(pm, 'spin', t * 0.2 + i)
        dust.update(t, density=0.8, burst=0.4 * go)
    return at, 4.5


def lion(t, sc):
    """The binding 3 (6.5 s): behind the altar the light gathers into a blaze, and the Lion of Dawn walks out of it, coming forward and
    growing; petals and feathers pour past; the camera tilts up from the altar to him, and the light settles: bound."""
    dawn_world(fog=0.008, colour=(1.0, 0.85, 0.62))
    hall_backdrop(emit=0.5, y=30)
    floor('floor', ring_floor_mat('floor', base=(0.36, 0.3, 0.22), rough=0.3), z=-1.5, y=8)
    top = altar('altar', (0, -1.0, -1.5), scale=1.0)
    crown('crown', (0.1, -0.85, top), r=0.36, glow=0.4)
    lantern('lamp', (1.05, -0.75, top), s=1.0)
    thread('thread', (-0.95, -1.1, top), s=0.75, glow=2.0)
    blaze, bm = halo('blaze', 24, (0, 12, 5.5), colour=(1.0, 0.84, 0.55), rays=22, strength=3.6, core=0.16)
    shafts = [Shaft(f's{i}', (-4 + i * 2.0, 12, 9), (-8 + i * 4.0, -3, -1.5), w=2.0, strength=2.0, energy=8000, seed=i * 1.7, spot=8)
              for i in range(5)]
    lion_c, lm = card('aurelan', 'aurelan', 8.0, (0, 11, 4.0), emit=0.6, rough=0.6)
    front = light('front', kind='AREA', loc=(0, 0, 5), energy=0, colour=(1.0, 0.8, 0.55), size=6, look=(0, 8, 4))
    fall = Drift('fall', 90, (-7, -2, -1.5), (7, 12, 14), size=0.24, speed=0.7, seed=10)
    dust = motes('dust', 120, (-7, -2, -1.5), (7, 12, 14), seed=11, strength=8, size=0.022, speed=0.18)
    cam = camera(lens=19, fstop=3.2, focus=12)

    def at(t):
        k = ease(t / 6.5)
        aim(cam, lerpv((0.0, -7.8, 0.6), (0.0, -8.6, 0.2), k), lerpv((0.0, 0.0, 0.3), (0.0, 8, 5.2), ease(seg(t, 0.6, 3.8))))
        cam.data.dof.focus_distance = lerp(8.0, 15.5, ease(seg(t, 0.6, 3.8)))
        gather = ease(seg(t, 0.0, 1.6))
        set_value(bm, 'opacity', 0.3 + 1.0 * gather * (1 - 0.35 * seg(t, 4.5, 6.5)))
        set_value(bm, 'spin', t * 0.2)
        for i, s in enumerate(shafts):
            s.update(t, cam, (0.1 + 0.7 * gather) * (1 - 0.3 * seg(t, 4.5, 6.5)))
        walk = ease(seg(t, 1.0, 4.2))
        lion_c.location = (0, lerp(12.0, 7.5, walk), lerp(4.0, 4.4, walk))
        lion_c.scale = (lerp(0.85, 1.05, walk),) * 3
        set_value(lm, 'opacity', ease(seg(t, 0.9, 2.4)))
        emit_glow(lm, 0.4 + 0.5 * walk)
        front.data.energy = 2200 * walk
        fall.update(t, density=0.4 + 0.6 * gather, speed=1.0)
        dust.update(t, density=0.6 + 0.4 * gather)
    return at, 6.5


SECONDS = {'hall': 5.5, 'gwen': 5.0, 'dawn': 5.5, 'hill': 5.0, 'kwame': 5.0, 'sunrise': 5.0, 'pieces': 5.0, 'ring': 4.5, 'lion': 6.5}

FILMS = {
    'aurelan-prologue': [hall, gwen, dawn],
    'aurelan-trial': [hill, kwame, sunrise],
    'aurelan-binding': [pieces, ring, lion],
}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    resume = os.environ.get('RESUME')
    start, done = 0, 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        want = [i for i in range(n) if not ((only and start + i not in only) or (not only and i % step))
                and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if want:
            at, _ = shot(0, None)
            for i in want:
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
