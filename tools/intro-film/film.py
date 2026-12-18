"""INTRO-FILM (docs/notes/intro-film.md, its second cut docs/notes/intro-film-v2.md): the game's intro, shot in Blender on the
EIDOLON-FILM stage (`tools/eidolon-film/stage.py` and `props.py`, used as they are) with the owner's paintings: the last keep under siege,
the nine armies closing on the war table, three of their warlords, the king's plea taken by a raven, the ravens flying out to every land,
the five heroes who answer at dawn, and the title.

The second cut's places are paintings given depth (`layers.py`), so the camera moves through them; its warlords and heroes are paintings
that move (`sway.py`): cloaks and capes in the wind, breath, glints in their eyes and on their weapons; its fires are real volumes.

Run (tools/intro-film/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/intro-film/film.py intro <out dir>
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; SHOTS=siege,ravens only those shots (lichKing for a lord, beats for the five
    beats); W=180 H=320 a small look; RESUME=1 keeps the frames already rendered; CHUNK=60 stops after sixty frames (code 3), so the
    software driver never runs long in one process; VTILE=2 the volumes' fine grid (as the film is rendered)
The frames land in <out dir>/intro/f0000.png ... (numbered through the whole film, whichever shots are rendered).
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector
from stage import (FPS, Embers, Fire, aim, camera, card_mat, dark_ground, ease, face_camera, flicker, glow_mat, hash1, lerp, lerpv,
                   light, link, plane, render_frame, reset, seg, set_emit, stone_mat, tick_volume, volume_box, volume_mat, wobble)
from prep import art, size
from props import Ash, Raven, broken_column, dark_map_mat, raven_mat, rough_ground, tick_dark
from layers import relief
from feathers import FeatherRaven
from sway import Figure, Glint, cloth_mask
from script import SHOTS as LENGTHS

FILM, OUT = sys.argv[-2], sys.argv[-1]


# ---- placing paintings ----------------------------------------------------------------------------------------------------------------

def figure(name, key, h, loc, emit=0.35, face=0.0):
    """A cut-out painting standing still in the scene, `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def flat(name, key, w, loc, emit=0.3, alpha=True, rot=0.0):
    """A painting lying flat (the table, the letter), `w` wide, its top edge away from the camera."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=alpha, rough=0.75)
    ob = plane(name, w, w * ih / iw, m)
    ob.rotation_euler = (math.radians(-90), 0, rot)
    ob.location = loc
    return ob, m


def shake(t, amount):
    return Vector((wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount))


def thin(end=60.0):
    """The volumes' depth for a shot: a near shot's fires sampled finely over a short reach, a wide one's over a long."""
    bpy.context.scene.eevee.volumetric_end = end


# ---- fire as volumes ------------------------------------------------------------------------------------------------------------------

def lit_raven_mat(name='raven'):
    """The kit's raven feathers, a shade less black and glossier, so a rim light behind a raven draws its wings' edges and its feathers."""
    m = raven_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.03, 0.03, 0.036, 1)
    p.inputs['Roughness'].default_value = 0.32
    p.inputs['Specular IOR Level'].default_value = 0.85
    p.inputs['Coat Weight'].default_value = 0.6
    return m


def flame_volume(name, scale=2.0, density=4.0, emission=14.0, reach=1.0, hot=(1.0, 0.55, 0.12), cool=(0.6, 0.08, 0.01)):
    """A tall flame for a box (the kit's `volume_mat` fire stays low in its box, a bed of coals): tongues licking up the whole box, the
    noise stretched upwards so they read as flames, hot and dense at the foot, thinning to wisps at the top. `reach` (0 to 1): how high
    the tongues get. Animated as the kit's volumes are (`tick_volume`)."""
    m = volume_mat(name, 'fire', density=density, scale=scale, emission=emission, rise=1.6, hot=hot, cool=cool)
    nt = m.node_tree
    # (the noise stretched up: tall tongues, not round puffs)
    nt.nodes['flow'].inputs['Scale'].default_value = (1.0, 1.0, 0.45)
    # (the flame's body: in from the box's sides, thinning upwards only gently; the tongues pushed up through it)
    sep = next(n for n in nt.nodes if n.type == 'SEPXYZ')
    for n in nt.nodes:
        if n.type == 'MATH' and n.operation == 'POWER' and n.inputs[1].default_value == 1.6:
            n.inputs[1].default_value = 0.55 / max(0.2, reach)
        if n.type == 'MATH' and n.operation == 'SUBTRACT' and n.use_clamp and abs(n.inputs[1].default_value - 0.95) < 1e-6:
            n.inputs[1].default_value = 0.78
    return m


class Blaze:
    """A fire as a real volume: a box of flame `w` wide and `h` tall standing at `loc`, its smoke rising out of it in a taller box, its
    light flickering (a strong light, so it lights the ground and faces round it but never the fog: `volume=0`). Inside the volume, crossed
    flame cards (`cards`, the kit's `Fire`, without its own light) give its tongues a crisp edge that a volume alone cannot."""

    def __init__(self, name, loc, w=1.5, h=2.5, energy=1500, smoke=0.5, colour=(1.0, 0.5, 0.18), hot=(1.0, 0.55, 0.12),
                 cool=(0.6, 0.08, 0.01), seed=0.0, emission=6.0, density=1.0, cards=3):
        x, y, z = loc
        self.fire = volume_box(name, (w, w * 0.8, h), (x, y, z + h / 2),
                               flame_volume(name, scale=3.2 / max(0.4, w), density=4.0 * density, emission=emission * 2.0, hot=hot,
                                            cool=cool))
        self.smoke = None
        if smoke > 0:
            self.smoke = volume_box(name + 's', (w * 1.8, w * 1.6, h * 3.0), (x, y + 0.2, z + h * 0.8 + h * 1.5),
                                    volume_mat(name + 's', 'smoke', density=smoke, colour=(0.08, 0.065, 0.06), scale=1.6 / max(0.4, w), rise=0.8))
        self.light = light(name + 'L', loc=(x, y - 0.3 * w, z + h * 0.45), energy=energy, colour=colour, radius=w * 0.4, volume=0.0)
        self.seed = seed
        self.cards = None
        if cards:
            self.cards = Fire(name + 'c', (x, y, z), w=w * 0.75, h=h * 0.8, cards=cards, energy=0, seed=seed * 3.1, strength=2.5)

    def update(self, t, scale=1.0):
        tick_volume(self.fire.data.materials[0], t + self.seed, churn=0.9)
        if self.smoke:
            tick_volume(self.smoke.data.materials[0], t + self.seed, drift=(0.15, 0))
        s = max(0.0, scale)
        self.fire.scale = (1, 1, s) if s > 0.01 else (0, 0, 0)
        flicker(self.light, t, 0.3, 1.6, self.seed + 1, s)
        if self.cards:
            self.cards.update(t, scale=s, rise=1.8)


class Missile:
    """A burning missile flung over the walls: a ball of flame (a small volume) on an arc from `a` to `b` between `t0` and `t1`, a trail of
    sparks behind it, and a burst of light where it lands."""

    def __init__(self, name, a, b, t0, t1, peak=4.0, size=0.7, seed=0):
        self.a, self.b, self.t0, self.t1, self.peak = Vector(a), Vector(b), t0, t1, peak
        self.head = volume_box(name, (size, size, size), a, volume_mat(name, 'fire', density=2.0, scale=3.0, emission=9.0, rise=2.5, taper=False))
        mat = glow_mat(name + 'trail', (1.0, 0.42, 0.08), 18.0)
        me = bpy.data.meshes.new(name + 't')
        me.from_pydata([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], [],
                       [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        me.materials.append(mat)
        self.trail = []
        for i in range(26):
            ob = bpy.data.objects.new(f'{name}t{i}', me)
            bpy.context.scene.collection.objects.link(ob)
            ob.visible_shadow = False
            self.trail.append(ob)
        self.size, self.seed = size, seed
        self.glow = light(name + 'L', loc=a, energy=0, colour=(1.0, 0.5, 0.15), radius=0.5, volume=0.0)
        self.burst = light(name + 'B', loc=b, energy=0, colour=(1.0, 0.45, 0.12), radius=4.0, volume=0.0)

    def pos(self, k):
        p = self.a.lerp(self.b, k)
        p.z += self.peak * 4 * k * (1 - k)
        return p

    def update(self, t):
        k = (t - self.t0) / (self.t1 - self.t0)
        on = 0.0 <= k <= 1.0
        tick_volume(self.head.data.materials[0], t, churn=1.4)
        if on:
            self.head.location = self.pos(k)
            self.head.scale = (1, 1, 1)
            self.glow.location = self.head.location
            self.glow.data.energy = 300
        else:
            self.head.scale = (0, 0, 0)
            self.glow.data.energy = 0
        for i, ob in enumerate(self.trail):
            kk = k - (i + 1) * 0.012
            if on and kk >= 0:
                p = self.pos(kk)
                j = Vector((hash1(i, self.seed) - 0.5, hash1(i, self.seed + 1) - 0.5, hash1(i, self.seed + 2) - 0.5)) * 0.25 * i / 26
                ob.location = p + j
                r = self.size * 0.12 * (1 - i / 26)
                ob.scale = (r, r, r)
            else:
                ob.scale = (0, 0, 0)
        # (the burst where it lands, a flash fading quickly)
        self.burst.data.energy = 15000 * math.exp(-(t - self.t1) / 0.18) if t >= self.t1 else 0


# ---- 1. the keep's last light ---------------------------------------------------------------------------------------------------------

def siege():
    """Black, thunder: lightning shows the last keep on its crag under siege for a heartbeat; then the camera pushes through drifting smoke
    past burning rubble towards it, burning missiles arcing in over its walls, ash in the air, its beacon flickering."""
    reset(world_colour=(0.003, 0.003, 0.006), fog=0.0012, fog_colour=(0.45, 0.42, 0.55))
    thin(70.0)
    rel, rm = relief('keep', 'keep', (0.0, 0.0, 0.0), lens=30, emit=0.42, tint=(0.9, 0.88, 0.98))
    rough_ground('ground', dark_ground('ground', (0.014, 0.012, 0.011)), w=24, d=10, res=60, amp=0.25, seed=5, loc=(0, 3.5, -2.45))
    stone = stone_mat('col', (0.035, 0.03, 0.026), rough=0.85, bump=0.15)
    c1 = broken_column('c1', stone, r=0.55, h=4.2, seed=2)
    c1.location = (-1.55, 5.0, -2.5)
    c2 = broken_column('c2', stone, r=0.5, h=1.6, seed=5)
    c2.rotation_euler = (math.radians(84), 0, math.radians(30))
    c2.location = (2.2, 5.2, -2.1)
    fires = [Blaze('fa', (1.15, 6.4, -2.45), w=1.3, h=2.0, energy=900, smoke=0.6, seed=0.0),
             Blaze('fb', (-0.9, 7.6, -2.45), w=1.0, h=1.6, energy=600, smoke=0.5, seed=2.0),
             Blaze('beacon', (-2.5, 32.5, 10.6), w=0.9, h=1.4, energy=0, smoke=0.0, seed=4.0, emission=10.0)]
    beacon = light('beaconL', loc=(-2.5, 31.5, 11.4), energy=350, colour=(1.0, 0.55, 0.2), radius=1.0, volume=0.0)
    smoke = volume_box('smoke', (12, 5, 5), (0, 3.2, -0.5), volume_mat('smoke', 'smoke', density=0.12, colour=(0.16, 0.14, 0.14), scale=1.0, rise=0.25))
    mist = volume_box('mist', (40, 14, 6), (0, 26, 1.5), volume_mat('mist', 'fog', density=0.05, colour=(0.5, 0.5, 0.6), scale=0.8, rise=0.04))
    sky = light('flash', kind='AREA', loc=(-2, 50, 30), energy=0, colour=(0.75, 0.8, 1.0), size=30, look=(0, 0, 0), volume=0.0)
    missiles = [Missile('m0', (6.0, 10.0, -1.0), (-1.4, 31.0, 6.5), 1.1, 2.6, peak=6.0, seed=1),
                Missile('m1', (-7.0, 14.0, 0.0), (-3.4, 31.5, 7.8), 2.0, 3.4, peak=5.0, seed=2),
                Missile('m2', (5.0, 18.0, 2.0), (-2.0, 32.0, 9.0), 3.1, 4.3, peak=4.0, seed=3)]
    ash = Ash('ash', 120, (-3, 0.5, -2.4), (3, 9, 3), size=0.03, hot=0.35, seed=1)
    emb = Embers('emb', 70, (-3, 4, -2.4), (4, 9, 3), size=0.03, colour=(1.0, 0.38, 0.06), strength=16, speed=0.8, seed=4)
    cam = camera(lens=30, fstop=2.8, focus=12)
    secs = LENGTHS['siege']

    def at(t):
        k = ease(t / secs)
        aim(cam, Vector(lerpv((0.3, -1.4, -0.9), (-0.7, 4.0, 0.3), k)) + shake(t, 0.03), lerpv((-0.6, 40, 1.5), (-2.3, 32, 6.2), ease(seg(t, 0.6, secs))))
        cam.data.dof.focus_distance = (Vector((-2.4, 32, 7.5)) - cam.location).length
        # (black, then lightning twice: the keep shown for a heartbeat; then the fires take over)
        f = max(0.0, 1 - abs(t - 0.35) / 0.07) + 0.7 * max(0.0, 1 - abs(t - 0.55) / 0.05) + 0.5 * max(0.0, 1 - abs(t - 3.9) / 0.06)
        sky.data.energy = 140000 * f
        up = ease(seg(t, 0.6, 1.6))
        set_emit(rm, 0.06 + 0.52 * up + 1.2 * f)
        for i, b in enumerate(fires):
            b.update(t, scale=up if i < 2 else 1.0)
        flicker(beacon, t, 0.3, 2.0, 4.0, 0.3 + 0.7 * up)
        tick_volume(smoke.data.materials[0], t, drift=(0.2, 0.3))
        tick_volume(mist.data.materials[0], t, drift=(0.1, 0))
        for m in missiles:
            m.update(t)
        ash.update(t, wind=(0.5, 0), fall=0.6)
        emb.update(t, density=0.8 * up, wind=(0.3, 0))
    return at


# ---- 2. the war table: the nine armies close in ---------------------------------------------------------------------------------------

ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']


def table():
    """Low at the war table's edge between candles: the nine armies' pieces slide in across the map towards the keep at its heart, each
    with a lurch, the dark spreading over the land behind them; the last slams down beside the keep, the table shakes and a candle
    gutters out."""
    reset(world_colour=(0.003, 0.0025, 0.002), fog=0.03, fog_colour=(0.6, 0.45, 0.3))
    thin(14.0)
    flat('table', 'table', 10.0, (0, 2.0, 0.0), emit=0.06, alpha=False)
    iw, ih = size('map')
    mp = plane('map', 4.4, 4.4 * ih / iw, dark_map_mat('map', art('map'), aspect=iw / ih, emit=0.22))
    mp.rotation_euler = (math.radians(-90), 0, 0)
    mp.location = (0, 2.0, 0.01)
    base, _ = figure('base', 'keep-base', 0.55, (0, 2.0, 0.0), emit=0.3)
    kp, km = figure('keepPiece', 'keep-piece', 1.25, (0, 2.0, 0.26), emit=0.4)
    pieces = []
    angles = [-25, 205, 12, 168, 40, 140, 66, 114, 250]
    for i, (name, a) in enumerate(zip(ARMIES, angles)):
        ob, m = figure(f'army{i}', f'army-{name}', 0.72, (0, 0, 0.0), emit=0.3)
        pieces.append((ob, math.radians(a), i))
    candles = []
    for i, (x, y, h) in enumerate([(-0.95, -0.9, 0.95), (1.2, -0.2, 1.15), (-1.9, 3.8, 1.25)]):
        c, _ = figure(f'candle{i}', 'candle', h, (x, y, 0.0), emit=0.25)
        fl = Fire(f'flame{i}', (x - 0.06 * h, y, h * 0.94), w=0.14 * h, h=0.32 * h, cards=2, energy=90 * h, colour=(1.0, 0.6, 0.25),
                  seed=3.0 + i, strength=3.0)
        candles.append((c, fl))
    light('moon', kind='AREA', loc=(0, 8, 6), energy=90, colour=(0.45, 0.5, 0.8), size=6, look=(0, 2, 0), volume=0.0)
    dust = volume_box('dust', (1.6, 1.6, 0.8), (0.0, 1.2, 0.35), volume_mat('dust', 'smoke', density=0.0, colour=(0.5, 0.42, 0.34), scale=4.0, rise=0.3))
    haze = volume_box('haze', (8, 8, 2.0), (0, 2.5, 0.9), volume_mat('haze', 'smoke', density=0.04, colour=(0.3, 0.25, 0.2), scale=1.4, rise=0.08))
    emb = Embers('emb', 50, (-2.2, -0.5, 0.0), (2.2, 5.0, 1.4), size=0.007, colour=(1.0, 0.35, 0.05), strength=12, speed=0.15, seed=8)
    cam = camera(lens=19, fstop=1.8, focus=3.2)
    secs = LENGTHS['table']
    SLAM = secs - 0.95

    def at(t):
        k = ease(t / secs)
        jolt = math.exp(-(t - SLAM) / 0.12) if t >= SLAM else 0.0
        aim(cam, Vector(lerpv((0.15, -2.4, 0.5), (0.1, -1.0, 0.4), k)) + shake(t * 3, 0.05 * jolt), lerpv((0.0, 2.6, 0.45), (0.0, 2.1, 0.62), k))
        cam.data.dof.focus_distance = (cam.location - kp.location).length
        tick_dark(mp.data.materials[0], lerp(0.75, 0.2, ease(seg(t, 0.1, SLAM + 0.2))))
        for ob, a, i in pieces:
            # (each piece in on its own beat, sliding with a lurch; the last up in the air and slammed down at the keep's foot)
            if i == 8:
                s1 = ease(seg(t, SLAM - 0.45, SLAM))
                r = lerp(1.4, 0.75, s1)
                z = 0.36 + 0.8 * (1 - s1) ** 2
            else:
                t0 = 0.15 + 0.3 * i
                s1 = ease(seg(t, t0, t0 + 0.7))
                s1 = s1 + 0.05 * math.sin(seg(t, t0, t0 + 0.7) * math.pi * 3) * (1 - s1)
                r = lerp(2.4, 0.85 + 0.12 * (i % 2), s1)
                z = 0.36
            ob.location = (math.cos(a) * r, 2.0 + math.sin(a) * r * 1.2, z)
            face_camera(ob, cam)
        face_camera(kp, cam)
        face_camera(base, cam)
        for i, (c, fl) in enumerate(candles):
            face_camera(c, cam)
            gutter = 1.0 - (ease(seg(t, SLAM + 0.1, SLAM + 0.55)) if i == 0 else 0.0)
            fl.update(t, scale=max(0.0, gutter), rise=1.2)
        dm = dust.data.materials[0]
        dm.node_tree.nodes['thick'].inputs[1].default_value = 3.0 * 1.6 * jolt
        tick_volume(dm, t, rise=0.6)
        tick_volume(haze.data.materials[0], t)
        emb.update(t, density=0.6)
    return at


# ---- 3-5. the warlords ----------------------------------------------------------------------------------------------------------------

LORDS = {
    # land, cloth (hues, areas), eyes, the weapon's glint (from, to), the lights' colours, fires behind, ash or embers, the haze's colour
    'lichKing': dict(land='graveyard', hues=[(170, 215, 40, 30)], areas=[(0.45, 0.8, 0.4, 0.25)], eyes=[(0.48, 0.095), (0.525, 0.095)],
                     blade=((0.83, 0.12), (0.83, 0.04)), rim=(0.3, 1.0, 0.55), key=(0.5, 0.55, 0.8), eye=(0.4, 1.0, 0.6),
                     fires=[], ash=True, mist=(0.4, 0.55, 0.5), flame=(0.83, 0.05), seed=1),
    'demonLord': dict(land='volcano', hues=[(245, 12, 110, 40)], areas=[(0.12, 0.25, 0.14, 0.22), (0.88, 0.22, 0.14, 0.22)],
                      eyes=[(0.488, 0.098), (0.528, 0.098)], blade=((0.3, 0.47), (0.68, 0.88)), rim=(1.0, 0.3, 0.06), key=(1.0, 0.5, 0.3),
                      eye=(1.0, 0.45, 0.1), fires=[(-4.0, 13, 3.0), (3.8, 12, 3.4), (0.6, 16, 2.6)], ash=False, mist=(0.6, 0.3, 0.2), seed=2),
    'orcWarlord': dict(land='warcamp', hues=[(245, 12, 110, 40)], areas=[(0.12, 0.55, 0.12, 0.35)], eyes=[(0.5, 0.108), (0.56, 0.108)],
                       blade=((0.8, 0.58), (0.93, 0.86)), rim=(1.0, 0.5, 0.15), key=(0.9, 0.55, 0.35), eye=(1.0, 0.3, 0.1),
                       fires=[(-3.8, 11, 2.6), (4.4, 13, 3.0)], ash=False, mist=(0.55, 0.4, 0.3), seed=3),
}


def lord(name):
    """One of the armies' warlords in its own land, cut in hard: the camera snaps in from its waist to its face, its cloak and banners
    swaying, its breath, a light in its eyes, a glint running along its weapon; fire and smoke behind it, embers past the lens."""
    L = LORDS[name]

    def shot():
        secs = LENGTHS['lord_' + name]
        reset(world_colour=(0.004, 0.003, 0.003), fog=0.0012, fog_colour=L['mist'])
        thin(50.0)
        relief('land', L['land'], (0.0, -1.6, -3.3), lens=24, emit=0.36, tint=(0.82, 0.78, 0.78), scale=1.7, lift=0.32)
        rough_ground('ground', dark_ground('ground', (0.012, 0.01, 0.009)), w=40, d=26, res=50, amp=0.35, seed=L['seed'], loc=(0, 12, -4.7))
        key = 'foe-' + name
        fig = Figure('lord', key, 7.2, (0, 8.0, -4.55), emit=0.3, mask=cloth_mask(key, L['hues'], L['areas']), pin=0.22, amp=0.16,
                     rate=0.55, breath=0.006, seed=L['seed'])
        back = light('rim', kind='AREA', loc=(0, 10.5, 2.5), energy=3000, colour=L['rim'], size=4, look=(0, 7, -1), volume=0.0)
        light('key', kind='AREA', loc=(-3, 2.0, -0.5), energy=650, colour=L['key'], size=4, look=(0, 8, -1), volume=0.0)
        fs = [Blaze(f'f{i}', (x, y, -4.6), w=w * 0.7, h=w * 1.4, energy=2200, smoke=0.5, seed=L['seed'] + i * 2.1)
              for i, (x, y, w) in enumerate(L['fires'])]
        smoke = volume_box('smoke', (20, 8, 10), (0, 13, 0), volume_mat('smoke', 'smoke', density=0.07, colour=(0.12, 0.1, 0.09), scale=0.9, rise=0.35))
        if L.get('flame'):
            p = fig.at(*L['flame'])
            fs.append(Blaze('staff', (p.x, p.y + 0.05, p.z - 0.35), w=0.45, h=0.9, energy=500, smoke=0.0, colour=(0.4, 0.7, 1.0),
                            hot=(0.55, 0.85, 1.0), cool=(0.05, 0.2, 0.9), emission=9.0))
        eyes = [Glint(f'eye{i}', 0.32, L['eye'], 16.0) for i in range(len(L['eyes']))]
        blade = Glint('blade', 1.1, (1.0, 0.92, 0.8), 14.0)
        near = (Ash('ash', 60, (-1.6, 1.0, -3.8), (1.6, 3.5, -1.0), size=0.018, hot=0.5, seed=L['seed']) if L['ash'] else
                Embers('emb', 50, (-1.8, 1.0, -4.0), (1.8, 4.0, -0.5), size=0.012, colour=(1.0, 0.32, 0.04), strength=7, speed=0.9, seed=L['seed']))
        far = Embers('far', 70, (-5, 5, -4.5), (5, 14, 4), size=0.035, colour=(1.0, 0.35, 0.05), strength=14, speed=0.9, seed=L['seed'] + 5)
        cam = camera(lens=20, fstop=2.0, focus=9.6)
        face = fig.at(0.5, 0.11)

        def at(t):
            # (the snap: most of the way in the first third of a second, then a slow creep)
            k = 0.85 * (1 - math.exp(-t / 0.16)) + 0.15 * (t / secs)
            cam.data.lens = lerp(20, 58, k)
            aim(cam, Vector((0.0, -1.6, -3.3)) + shake(t + L['seed'], 0.05 * math.exp(-t / 0.25)),
                lerpv((0, 8, -0.6), (face.x, face.y, face.z - 0.25), k))
            cam.data.dof.focus_distance = fig.ob.location.y - cam.location.y
            fig.update(t + L['seed'] * 3)
            back.data.energy = 3000 * (1 + 0.12 * wobble(t, 2 + L['seed']))
            for i, f in enumerate(fs):
                f.update(t + i)
            tick_volume(smoke.data.materials[0], t, drift=(0.3, 0))
            for g, (u, v) in zip(eyes, L['eyes']):
                g.update(fig.at(u, v) - Vector((0, 0.06, 0)), 0.55 + 0.45 * ease(seg(t, 0.15, 0.5)) * (0.8 + 0.2 * math.sin(t * 9)), cam)
            a, b = L['blade']
            kk = seg(t, 0.25, secs - 0.1)
            blade.update(fig.at(lerp(a[0], b[0], kk), lerp(a[1], b[1], kk)) - Vector((0, 0.08, 0)), math.sin(math.pi * kk), cam)
            if L['ash']:
                near.update(t, wind=(0.6, -0.4), fall=0.9)
            else:
                near.update(t, density=0.9, wind=(0.6, -0.4))
            far.update(t, density=0.8)
        return at
    shot.__name__ = 'lord_' + name
    return shot


# ---- 6. the plea ----------------------------------------------------------------------------------------------------------------------

def plea():
    """Silence, a single candle: the king's letter lies sealed on the map; the camera moves in on the seal. A raven swoops down out of the
    dark, takes the letter and beats away, its wings passing across the lens."""
    reset(world_colour=(0.003, 0.002, 0.0015), fog=0.025, fog_colour=(0.6, 0.45, 0.3))
    thin(18.0)
    flat('table', 'table', 10.0, (0, 1.5, 0.0), emit=0.06, alpha=False)
    iw, ih = size('map')
    mp = plane('map', 4.4, 4.4 * ih / iw, dark_map_mat('map', art('map'), aspect=iw / ih, emit=0.15))
    mp.rotation_euler = (math.radians(-90), 0, math.radians(8))
    mp.location = (0.6, 3.2, 0.005)
    tick_dark(mp.data.materials[0], 0.32)
    letter, _ = flat('letter', 'letter', 2.3, (0, 0.2, 0.02), emit=0.22, rot=math.radians(-6))
    figure('candle', 'candle', 1.3, (1.5, 1.3, 0.0), emit=0.25, face=math.radians(-15))
    flame = Fire('flame', (1.43, 1.29, 1.22), w=0.18, h=0.42, cards=2, energy=320, colour=(1.0, 0.58, 0.24), seed=5.0, strength=3.0)
    warm = light('warm', loc=(0.0, -0.02, 0.35), energy=6, colour=(1.0, 0.25, 0.08), radius=0.15)
    light('moon', kind='AREA', loc=(-3, 4, 5), energy=110, colour=(0.45, 0.5, 0.8), size=5, look=(0, 0.5, 0), volume=0.0)
    wisp = volume_box('wisp', (0.8, 0.8, 2.5), (1.43, 1.29, 2.6), volume_mat('wisp', 'smoke', density=0.35, colour=(0.4, 0.35, 0.32), scale=3.0, rise=0.4))
    emb = Embers('emb', 18, (1.2, 1.1, 1.3), (1.7, 1.5, 2.8), size=0.006, colour=(1.0, 0.45, 0.1), strength=12, speed=0.25, seed=9)
    raven = FeatherRaven('raven', size=2.2, mat=lit_raven_mat(), rate=2.6, phase=0.4)
    # (a candle-warm rim from behind the raven, so its wings' edges and feathers read against the dark)
    light('rim', kind='AREA', loc=(0.6, 5.5, 4.6), energy=1700, colour=(1.0, 0.62, 0.3), size=2.0, look=(0, -1.5, 2.6), volume=0.0)
    # (and a soft key on the raven alone, from above the candle's side, so its feathers' sheen and shape read on the side we see)
    raven.lit_by(light('rkey', kind='AREA', loc=(2.2, -2.6, 4.2), energy=700, colour=(1.0, 0.8, 0.6), size=2.5, look=(0, 0.4, 1.2), volume=0.0))
    cam = camera(lens=34, fstop=1.6, focus=3.0)
    secs = LENGTHS['plea']
    TAKE = 2.15

    def path(t):
        # (in from the dark at the upper left, down to the letter, then up and over the lens)
        if t < TAKE:
            k = ease(seg(t, 0.9, TAKE))
            return Vector(lerpv((-6.0, 5.0, 4.5), (0.0, 0.35, 0.75), k)), Vector((6.0, -4.6, -3.8 * (1 - k) - 0.2))
        k = seg(t, TAKE, secs)
        return Vector(lerpv((0.0, 0.35, 0.75), (2.4, -1.2, 4.3), k * (0.6 + 0.4 * k))), Vector((2.4, -1.6, 2.0 + 1.5 * k))

    def at(t):
        k = ease(t / secs)
        aim(cam, lerpv((-0.9, -3.8, 3.5), (-0.3, -2.3, 2.2), k), lerpv((0.0, 0.9, 0.2), (0.0, 0.3, 0.3), k))
        cam.data.dof.focus_distance = (cam.location - Vector((0, 0.2, 0.1))).length
        flame.update(t, rise=1.3)
        warm.data.energy = 6 * (1 + 0.3 * math.sin(t * 2.2))
        tick_volume(wisp.data.materials[0], t)
        emb.update(t, density=0.8)
        if t < 0.9:
            raven.root.scale = (0, 0, 0)
        else:
            raven.root.scale = (2.2, 2.2, 2.2)
            p, d = path(t)
            flare = math.exp(-((t - TAKE) / 0.3) ** 2)
            raven.place(p, d, t, glide=0.5 * (1 - flare) if t < TAKE else 0.0, bank=0.25 * math.sin(t * 2), pitch=0.6 * flare)
        if t >= TAKE:
            p, d = path(t)
            letter.location = p + Vector((0.0, 0.0, -0.45))
            letter.rotation_euler = (math.radians(-90 + 40 * seg(t, TAKE, 3.0)), 0, math.radians(-6 + 30 * seg(t, TAKE, secs)))
            warm.data.energy = 0
    return at


# ---- 7. the ravens fly out ------------------------------------------------------------------------------------------------------------

def ravens():
    """From the keep's highest tower at the turn of the night: dozens of ravens burst from behind the camera and past it, some within an
    arm's length, out over the lands towards the first grey of dawn; the camera tilts up after them through the clouds."""
    reset(world_colour=(0.02, 0.015, 0.018), fog=0.0018, fog_colour=(0.65, 0.55, 0.6))
    thin(80.0)
    relief('sky', 'highlands-sky', (0.0, 0.0, 0.0), lens=26, emit=1.5, tint=(0.9, 0.84, 0.92), lift=0.2, cover=2.3)
    light('dawn', kind='SUN', energy=2.5, colour=(1.0, 0.72, 0.55), look=(0, -1, -0.3), loc=(0, 50, 10), volume=0.0)
    light('back', kind='AREA', loc=(0, -6, 2), energy=400, colour=(0.75, 0.8, 1.0), size=8, look=(0, 6, 1), volume=0.0)
    clouds = [volume_box(f'cloud{i}', (80, 6, 5), (0, y, z), volume_mat(f'cloud{i}', 'fog', density=d, colour=(0.75, 0.68, 0.72), scale=0.5, rise=0.02))
              for i, (y, z, d) in enumerate([(14, 7, 0.05), (28, 13, 0.06), (48, 22, 0.05)])]
    light('rimL', kind='AREA', loc=(-6, 30, 14), energy=1050, colour=(0.82, 0.86, 0.95), size=20, look=(0, 0, 0), volume=0.0)
    light('rimR', kind='AREA', loc=(8, 26, 4), energy=680, colour=(0.95, 0.8, 0.7), size=16, look=(0, 0, 0.5), volume=0.0)
    mat = lit_raven_mat()
    flock = []
    for i in range(30):
        h = lambda k: hash1(i, 40 + k)
        near = i < 6
        start = Vector((lerp(-1.4, 1.4, h(1)) * 1.6, lerp(-3.5, -1.5, h(2)), lerp(-1.0, 0.8, h(3)) + (0.3 if near else -0.8)))
        if near:
            # (the near ones pass the lens by an arm's length, either side)
            start.x = (0.45 + 0.35 * h(1)) * (1 if i % 2 else -1)
            start.z = lerp(0.15, 0.55, h(3)) * (1 if i % 3 else -1)
        to = Vector((lerp(-30, 30, (i + 0.5 * h(4)) / 30), 55 + 15 * h(5), lerp(8, 30, h(6))))
        delay = (0.08 * i if near else 0.2 + 0.11 * i) * (0.7 + 0.6 * h(7))
        flock.append((FeatherRaven(f'r{i}', size=1.0, mat=mat, rate=lerp(2.4, 3.2, h(9)), phase=h(10) * 6, own=True), start, to, delay, lerp(7, 9, h(11)),
                      lerp(1.3, 1.7, h(8))))
    # (a dawn-grey key from behind the camera on the flock alone, so the sheen on their backs and wings shows as they fly off)
    near_key = light('nkey', kind='AREA', loc=(1.5, -5.0, 4.0), energy=700, colour=(0.85, 0.88, 1.0), size=6, look=(0, 6, 2.0), volume=0.0)
    for r, *_ in flock:
        r.lit_by(near_key)
    cam = camera(lens=24, fstop=4.0, focus=6.0)
    secs = LENGTHS['ravens']

    def at(t):
        k = ease(t / secs)
        aim(cam, lerpv((0, 0.0, 0.0), (0, 1.5, 0.6), k), lerpv((0, 40, 2.0), (0, 40, 16.0), ease(seg(t, 0.8, secs))))
        for c in clouds:
            tick_volume(c.data.materials[0], t, drift=(0.06, 0))
        for r, start, to, delay, speed, big in flock:
            u = t - delay
            if u < 0:
                r.root.scale = (0, 0, 0)
                continue
            d = to - start
            s = min(1.0, speed * (u + 0.3 * u * u) / d.length)
            loc = start + d * s
            loc.z += 1.0 * math.sin(math.pi * s) + 0.2 * math.sin(u * 2 + delay)
            r.root.scale = (big, big, big)
            # (a black silhouette once it is some way off: no sheen, no shine, its wings one dark shape, held out in a glide more often
            # the further it goes, banking, and climbing nose up, so the camera below sees its wings spread and not edge on)
            r.far(((loc - cam.location).length - 3.0) / 4.0)
            r.place(loc, d + Vector((0, 0, 2.0 * (1 - s))), u, glide=0.15 + 0.45 * s, bank=0.5 * math.sin(u * 1.3 + delay),
                    pitch=0.15 + 0.75 * min(1.0, 4 * s))
    return at


# ---- 8. the heroes answer -------------------------------------------------------------------------------------------------------------

HEROES = [
    # name, x, y, height, cloth hues, cloth areas, the beat's point (u, v), its glint (u, v, colour)
    ('ranger', -3.7, 9.6, 3.3, [(50, 115, 50, 25)], [(0.5, 0.08, 0.2, 0.07)], (0.6, 0.22), (0.86, 0.3, (1.0, 0.85, 0.6))),
    ('barbarian', -1.85, 9.15, 3.55, [(245, 12, 110, 40)], [(0.45, 0.1, 0.12, 0.08)], (0.48, 0.17), (0.75, 0.06, (1.0, 0.95, 0.85))),
    ('knight', 0.0, 8.8, 3.45, [(240, 14, 120, 40)], [], (0.5, 0.27), (0.4, 0.68, (1.0, 0.95, 0.85))),
    ('lightningMage', 1.85, 9.15, 3.4, [(175, 215, 50, 40)], [(0.62, 0.22, 0.14, 0.14)], (0.42, 0.17), (0.25, 0.05, (0.55, 0.8, 1.0))),
    ('cleric', 3.7, 9.6, 3.3, [(95, 140, 60, 30)], [(0.5, 0.78, 0.45, 0.22)], (0.52, 0.17), (0.12, 0.68, (1.0, 0.9, 0.6))),
]

# (how much light each hero's close beat takes, by how pale its cloth is)
BEAT_GAIN = {'ranger': 1.0, 'barbarian': 0.55, 'knight': 0.85, 'lightningMage': 0.6, 'cleric': 0.55}
# (each beat's glint runs from one point of the painting to another (u0, v0, u1, v1): up the ranger's bow, over the barbarian's axe
# head, down the knight's blade, held on the mage's crystal, over the cleric's book)
BEAT_SWEEP = {'ranger': (0.9, 0.08, 0.84, 0.4), 'barbarian': (0.86, 0.05, 0.76, 0.13), 'knight': (0.3, 0.545, 0.52, 0.7),
              'lightningMage': (0.23, 0.07, 0.23, 0.07), 'cleric': (0.9, 0.25, 0.9, 0.3)}


class Crackle:
    """Lightning crackling round a point: `n` jagged threads of blue-white light, drawn afresh each frame from a hash of the frame (so a
    frame is the same every time), some frames dark, and a light that flickers with them."""

    def __init__(self, name, n=4):
        self.mat = glow_mat(name, (0.4, 0.66, 1.0), 60.0)
        self.obs = []
        for i in range(n):
            me = bpy.data.meshes.new(f'{name}{i}')
            me.materials.append(self.mat)
            ob = link(bpy.data.objects.new(f'{name}{i}', me))
            ob.visible_shadow = False
            self.obs.append(ob)
        self.lamp = light(name + '_l', loc=(0, 0, 0), energy=0, colour=(0.55, 0.75, 1.0), radius=0.05, volume=0.0)

    def update(self, c, t):
        f = int(round(t * FPS))
        lit = 0
        for i, ob in enumerate(self.obs):
            h = lambda k: hash1(f * 13 + i, k + 70)
            verts, faces = [], []
            if h(0) < 0.7:
                lit += 1
                a = h(1) * math.tau
                reach = 0.15 + 0.3 * h(2)
                end = c + Vector((math.cos(a) * reach, -0.04, math.sin(a) * reach * 1.3))
                pts = []
                for s_ in range(10):
                    u = s_ / 9
                    q = c.lerp(end, u)
                    if 0 < s_ < 9:
                        q = q + Vector((h(10 + s_) - 0.5, 0, h(30 + s_) - 0.5)) * 0.1
                    pts.append(q)
                for j, q in enumerate(pts):
                    nxt = pts[min(j + 1, 9)] - pts[max(j - 1, 0)]
                    perp = Vector((-nxt.z, 0, nxt.x)).normalized() * 0.013 * (1.2 - 0.8 * j / 9)
                    verts += [tuple(q + perp), tuple(q - perp)]
                faces = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(9)]
            me = ob.data
            me.clear_geometry()
            me.from_pydata(verts, [], faces)
        self.lamp.location = c + Vector((0, -0.15, 0))
        self.lamp.data.energy = 25 + 70 * lit * (0.6 + 0.4 * hash1(f, 99))


def ridge(beat=None):
    """Dawn on a ridge above the realm: the five heroes who answered side by side, each lit (the sun behind them, warm, and the sky's cool
    light on their faces), their cloaks and capes in the wind, the sun breaking through the mist in beams. `beat` None: the wide shot,
    pushing slowly in; else one hero's beat, close on its face or weapon."""
    close = beat is not None
    # (the close beats graded as the warlords are: no haze over the heroes, deep blacks, the sky darker behind them)
    reset(world_colour=(0.004, 0.003, 0.003) if close else (0.03, 0.022, 0.02), fog=0.00015 if close else 0.0012,
          fog_colour=(0.95, 0.75, 0.6), fog_aniso=0.65)
    thin(70.0)
    relief('sky', 'highlands-sky', (0, -7.0, -0.6), lens=24, emit=0.55 if close else 1.0, tint=(1.0, 0.8, 0.68) if close else (1.05, 0.9, 0.82),
           lift=0.18, scale=0.9)
    rough_ground('ridge', dark_ground('ridge', (0.07, 0.05, 0.032)), w=50, d=44, res=70, amp=0.2, seed=4, loc=(0, 10, -1.6))
    figs = []
    for i, (name, x, y, h, hues, areas, focus, glint) in enumerate(HEROES):
        key = 'hero-' + name
        figs.append(Figure(name, key, h, (x, y, -1.62), emit=0.16 if close else 0.42, mask=cloth_mask(key, hues, areas), pin=0.18, amp=0.09, rate=0.5,
                           breath=0.005, seed=hash1(i, 3) * 6, tex=key + '-hd' if close else None))
    if close:
        # (a warm dawn key from the side the camera stands off to, low; a gold rim from behind; a whisper of cool fill)
        # (the heroes in white and pale cloth, the barbarian's furs, the mage's hair, the cleric's robes, take less light, or the grade's
        # glow blows them out)
        hx = HEROES[beat][1]
        side = (-1) ** beat
        g = BEAT_GAIN[HEROES[beat][0]]
        set_emit(figs[beat].mat, 0.16 * g)
        light('key', kind='AREA', loc=(hx + side * 3.2, 6.2, 1.6), energy=2400 * g, colour=(1.0, 0.72, 0.45), size=2.5, look=(hx, 9.2, 0.8), volume=0.0)
        light('rim', kind='AREA', loc=(hx - side * 1.5, 12.0, 2.6), energy=5000 * g, colour=(1.0, 0.68, 0.28), size=2.0, look=(hx, 9.2, 1.0), volume=0.0)
        light('fill', kind='AREA', loc=(hx - side * 3.0, 4.0, 1.0), energy=180, colour=(0.55, 0.62, 0.9), size=4, look=(hx, 9.2, 0.6), volume=0.0)
        # (each hero's own moment: the mage's staff crackling, the cleric's light rising up her with motes of gold)
        who = HEROES[beat][0]
        crackle = Crackle('crackle') if who == 'lightningMage' else None
        if who == 'cleric':
            rising = light('rising', loc=(hx, 8.3, -1.2), energy=0, colour=(1.0, 0.82, 0.5), radius=0.25, volume=0.0)
            motes = Embers('motes', 45, (hx - 0.9, 8.9, -1.6), (hx + 0.9, 9.5, 2.0), size=0.012, colour=(1.0, 0.8, 0.45), strength=16,
                           speed=0.55, seed=21)
    else:
        light('sun', kind='AREA', loc=(0, 20, 3.5), energy=16000, colour=(1.0, 0.68, 0.4), size=12, look=(0, 8, 0), volume=0.0)
        light('key', kind='AREA', loc=(-4, 1.0, 2.5), energy=2600, colour=(1.0, 0.82, 0.68), size=8, look=(0, 9, 0.2), volume=0.0)
        light('sky', kind='AREA', loc=(5, 2.0, 4.0), energy=1300, colour=(0.6, 0.7, 1.0), size=10, look=(0, 9, 0), volume=0.0)
        light('beams', kind='SPOT', loc=(1.5, 30, 6.0), energy=60000, colour=(1.0, 0.72, 0.45), radius=1.5, spot=40, look=(0, 0, -1.5), volume=0.6)
    # (the mist far behind them)
    mist = volume_box('mist', (34, 12, 2.5), (0, 16 if not close else 24, -1.3), volume_mat('mist', 'fog', density=0.05, colour=(0.95, 0.8, 0.65), scale=1.0, rise=0.03))
    dust = Embers('dust', 80, (-6, 3, -1.6), (6, 12, 3), size=0.016, colour=(1.0, 0.82, 0.55), strength=6, speed=0.12, seed=11)
    # (smaller on the close beats: with no glow in the finish there, a big star reads as a grey cross)
    glints = [Glint(f'g{i}', 0.24 if close else 0.5, g[7][2], 22.0 if close else 14.0) for i, g in enumerate(HEROES)]
    cam = camera(lens=24, fstop=2.8, focus=16)

    def at(t):
        for f in figs:
            f.update(t + (beat or 0) * 0.7)
        tick_volume(mist.data.materials[0], t, drift=(0.15, 0))
        dust.update(t, density=0.9, wind=(0.4, 0))
        if beat is None:
            k = ease(t / LENGTHS['heroes'])
            aim(cam, lerpv((0.0, -7.6, -1.15), (0.0, -6.2, -1.0), k), lerpv((0.0, 9, 2.3), (0.0, 9, 2.0), k))
            cam.data.dof.focus_distance = (cam.location - figs[2].ob.location).length
            cam.data.dof.aperture_fstop = 5.6
            for g in glints:
                g.ob.scale = (0, 0, 0)
            return
        fg = figs[beat]
        focus = HEROES[beat][6]
        p = fg.at(*focus)
        secs = LENGTHS['beat']
        k = ease(t / secs)
        side = (-1) ** beat
        # (a slow push in, the hero pin-sharp: the depth of field only softens the far sky)
        aim(cam, p + Vector((side * lerp(0.55, 0.3, k), lerp(-4.4, -3.8, k), lerp(-0.3, -0.2, k))), p + Vector((0, 0, lerp(-0.05, 0.05, k))))
        if who == 'barbarian':
            # (the axe settling on his shoulder: the frame lands with a jolt and settles)
            cam.location.z += 0.07 * math.exp(-t / 0.2) * math.cos(t * 22)
            cam.rotation_euler.y += 0.012 * math.exp(-t / 0.25) * math.sin(t * 19)
        cam.data.lens = 50
        cam.data.dof.focus_distance = (cam.location - p).length
        cam.data.dof.aperture_fstop = 8.0
        u0, v0, u1, v1 = BEAT_SWEEP[who]
        r = ease(seg(t, 0.1, secs - 0.15))
        for j, g in enumerate(glints):
            if j == beat:
                g.update(fg.at(lerp(u0, u1, r), lerp(v0, v1, r)) - Vector((0, 0.06, 0)), math.sin(math.pi * seg(t, 0.05, secs - 0.05)) * 1.2, cam)
            else:
                g.ob.scale = (0, 0, 0)
        if crackle:
            crackle.update(fg.at(0.23, 0.07) - Vector((0, 0.05, 0)), t)
        if who == 'cleric':
            q = ease(seg(t, 0.0, secs))
            rising.location = fg.at(0.5, lerp(0.95, 0.25, q)) - Vector((0, 0.6, 0))
            rising.data.energy = 220 * math.sin(math.pi * min(1.0, 0.15 + 0.85 * q)) + 60
            motes.update(t, density=1.0)
    return at


def heroes():
    return ridge()


def beat_shot(i):
    def shot():
        return ridge(beat=i)
    shot.__name__ = 'beat_' + HEROES[i][0]
    return shot


# ---- 9. the title ---------------------------------------------------------------------------------------------------------------------

def title():
    """The keep at full dawn, its beacons lit and the smoke clearing, ravens wheeling about its towers; the camera rises and pulls back as
    the title comes up."""
    reset(world_colour=(0.012, 0.009, 0.01), fog=0.0012, fog_colour=(0.85, 0.65, 0.55))
    thin(70.0)
    relief('keep', 'keep', (0, 0, 0), lens=30, emit=0.95, tint=(1.15, 1.0, 0.86), cover=1.5)
    light('dawn', kind='AREA', loc=(10, 30, 30), energy=40000, colour=(1.0, 0.7, 0.45), size=20, look=(-2, 32, 8), volume=0.0)
    beacons = [Blaze(f'b{i}', p, w=0.8, h=1.2, energy=1500, smoke=0.25, seed=i * 1.7, emission=9.0)
               for i, p in enumerate([(-2.5, 32.5, 10.6), (-6.4, 33, 7.3), (1.2, 33, 7.0)])]
    smoke = volume_box('smoke', (30, 10, 12), (-2, 30, 8), volume_mat('smoke', 'smoke', density=0.06, colour=(0.5, 0.42, 0.4), scale=0.8, rise=0.3))
    mist = volume_box('mist', (40, 14, 5), (0, 22, -1.0), volume_mat('mist', 'fog', density=0.06, colour=(0.9, 0.72, 0.62), scale=1.0, rise=0.04))
    emb = Embers('emb', 80, (-5, 2, -3), (5, 12, 6), size=0.03, colour=(1.0, 0.55, 0.15), strength=12, speed=0.5, seed=12)
    mat = raven_mat()
    flock = [Raven(f'r{i}', size=2.2, mat=mat, rate=2.3 + 0.2 * i, phase=i * 1.3) for i in range(7)]
    cam = camera(lens=30, fstop=5.6, focus=30)
    secs = LENGTHS['title']

    def at(t):
        k = ease(t / secs)
        aim(cam, lerpv((-0.8, 6.0, 2.2), (0.0, -1.5, 0.0), k), lerpv((-2.0, 32, 9.5), (-1.2, 40, 6.0), k))
        cam.data.dof.focus_distance = (cam.location - Vector((-2.4, 32, 8))).length
        for b in beacons:
            b.update(t)
        sm = smoke.data.materials[0]
        sm.node_tree.nodes['thick'].inputs[1].default_value = 3.0 * 0.06 * (1 - 0.7 * k)
        tick_volume(sm, t, drift=(0.25, 0))
        tick_volume(mist.data.materials[0], t, drift=(0.06, 0))
        emb.update(t, density=0.8)
        for i, r in enumerate(flock):
            a = t * (0.42 + 0.07 * i) + i * 0.9
            rad = 4.0 + 1.3 * i
            loc = (-2.4 + math.cos(a) * rad, 30 + math.sin(a) * rad * 0.7, 13.0 + i * 0.9 + 0.4 * math.sin(a * 2))
            r.place(loc, (-math.sin(a), math.cos(a) * 0.7, 0.05 * math.cos(a * 2)), t, glide=0.4 + 0.4 * math.sin(a * 1.3), bank=0.45)
    return at


SHOTS = [siege, table, lord('lichKing'), lord('demonLord'), lord('orcWarlord'), plea, ravens, heroes, *[beat_shot(i) for i in range(5)], title]


def length(shot):
    n = shot.__name__
    return LENGTHS['beat'] if n.startswith('beat_') else LENGTHS[n]


def main():
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    pick = {x for x in os.environ.get('SHOTS', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    resume = os.environ.get('RESUME')
    done, start = 0, 0
    for shot in SHOTS:
        n = int(round(length(shot) * FPS))
        name = shot.__name__
        picked = not pick or name in pick or name.replace('lord_', '') in pick or (name.startswith('beat_') and 'beats' in pick)
        todo = [i for i in range(n) if picked and ((start + i in only) if only else (i % step == 0))
                and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if todo:
            at = shot()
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
