"""INTRO-FILM (docs/notes/intro-film.md): the game's intro, shot in Blender on the EIDOLON-FILM stage (`tools/eidolon-film/stage.py`,
used as it is) with the owner's paintings: the fallen realm, the last keep standing alone, the dark closing in on the war table, the
armies' lords, the king's plea, the ravens flying out with it, the heroes who answer, and the title.

Run (tools/intro-film/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/intro-film/film.py intro <out dir>
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; SHOTS=keep,ravens only those shots; W=360 H=640 a small look; RESUME=1 keeps
    the frames already rendered; CHUNK=60 stops after sixty frames (code 3), so the software driver never runs long in one process
The frames land in <out dir>/intro/f0000.png ... (numbered through the whole film, whichever shots are rendered).
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
sys.path.insert(0, HERE)
import bpy
from stage import (FPS, Embers, Fire, aim, camera, card_mat, clamp, crack_mat, ease, tick_cracks, flicker, lerp, lerpv, light, plane, render_frame, reset, seg,
                   set_emit, stone_mat, tick_volume, volume_box, volume_mat, wobble)
from prep import art, size
from props import Ash, Raven, broken_column, dark_map_mat, raven_mat, rough_ground, tick_dark

FILM, OUT = sys.argv[-2], sys.argv[-1]


# ---- placing paintings (as the Eidolon films do) --------------------------------------------------------------------------------------

def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    """A painting far back, filling the frame behind everything (a card, lit a little by the scene and mostly by itself)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0, tint=(1, 1, 1)):
    """A cut-out painting standing in the scene, `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7, tint=tint)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def flat(name, key, w, loc, emit=0.3, alpha=True, rot=0.0):
    """A painting lying flat (the table, the map, the letter), `w` wide, its top edge away from the camera."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=alpha, rough=0.75)
    ob = plane(name, w, w * ih / iw, m)
    ob.rotation_euler = (math.radians(-90), 0, rot)
    ob.location = loc
    return ob, m


def face_camera(ob, cam):
    """Turn a standing card about its upright to face the camera (a piece on the table seen from a moving camera)."""
    d = cam.location - ob.location
    ob.rotation_euler = (0, 0, math.atan2(d.x, -d.y))


def floor(name, mat, w=60, d=80, z=-4.5, y=20):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def dark_ground(name, colour):
    """Ground that stays dark under a light grazing it from behind: rough, with no shine and only a whisper of bump (a fine bump on a
    shiny ground sparkles at four samples a pixel)."""
    m = stone_mat(name, colour, rough=1.0, bump=0.08)
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.0
    return m


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


# ---- 1. the fallen realm --------------------------------------------------------------------------------------------------------------

def ruins(t, sc):
    """(4.5 s) The fallen realm at dusk: the camera craning down through a ruined hall of the old kings, past broken columns, fires
    burning in the rubble, smoke rolling up and ash falling."""
    reset(world_colour=(0.012, 0.006, 0.004), fog=0.003, fog_colour=(0.7, 0.42, 0.28))
    backdrop('ruins', 'ruins', 32, (0, 34, 7.0), emit=0.5, tint=(1.0, 0.82, 0.7))
    fl = floor('floor', crack_mat('floor', colour=(0.014, 0.011, 0.009), scale=1.4, glow=(1.0, 0.3, 0.04), seam=0.03, rough=0.9))
    tick_cracks(fl.data.materials[0], 1.0, reach=14.0, bright=1.2)
    fl.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.0
    # (one broken column close on the left and a fallen drum at the right, both near the lens and soft in its focus: dark shapes with
    #  the fires' light on their edges, framing the ruined hall)
    stone = stone_mat('col', (0.035, 0.03, 0.026), rough=0.8, bump=0.15)
    stone.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.2
    c1 = broken_column('c1', stone, r=0.95, h=8.0, seed=1)
    c1.location = (-2.9, 3.2, -4.5)
    c3 = broken_column('c3', stone, r=0.9, h=3.0, seed=3)
    c3.rotation_euler = (math.radians(88), 0, math.radians(-25))
    c3.location = (2.4, 2.6, -3.7)
    fires = [Fire(f'f{i}', (x, y, -4.5), w=w, h=w * 1.6, cards=3, energy=e, seed=i * 2.3)
             for i, (x, y, w, e) in enumerate([(-0.6, 9.5, 3.2, 2600), (3.6, 14, 3.8, 2800), (-4.4, 15, 3.0, 2000), (1.8, 20, 2.6, 1400)])]
    smoke = volume_box('smoke', (18, 12, 14), (0, 16, 3), volume_mat('smoke', 'smoke', density=0.1, colour=(0.16, 0.12, 0.1), scale=1.3, rise=0.5))
    light('key', kind='AREA', loc=(0.5, 6.0, -1.0), energy=700, colour=(1.0, 0.45, 0.18), size=3, look=(-2.9, 3.2, -1.0))
    ash = Ash('ash', 110, (-5, -1, -4.5), (5, 12, 5), size=0.035, hot=0.3, seed=1)
    emb = Embers('emb', 60, (-5, 2, -4.5), (6, 18, 6), size=0.03, colour=(1.0, 0.34, 0.05), strength=14, speed=0.7, seed=4)
    light('dusk', kind='AREA', loc=(0, 26, 10), energy=6000, colour=(1.0, 0.45, 0.25), size=14, look=(0, 0, -4))
    cam = camera(lens=22, fstop=2.2, focus=10)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, lerpv((-1.6, -6.5, 1.4), (0.6, -3.2, -2.1), k), lerpv((0.0, 30, 3.5), (0.0, 30, 4.0), k))
        cam.data.dof.focus_distance = lerp(12, 9.5, k)
        for i, f in enumerate(fires):
            f.update(t + i * 0.7, rise=1.8)
        tick_volume(smoke.data.materials[0], t)
        ash.update(t, wind=(0.6, 0), fall=0.7)
        emb.update(t, density=0.7)
    return at, 4.5


# ---- 2. the last keep -----------------------------------------------------------------------------------------------------------------

def keep(t, sc):
    """(5 s) The last keep on its crag under a burning sky, mist in the valley, a few ravens circling its towers; lightning breaks behind
    it as the camera pushes in and up."""
    reset(world_colour=(0.004, 0.004, 0.008), fog=0.0015, fog_colour=(0.5, 0.45, 0.55))
    bd, bm = backdrop('keep', 'keep', 34, (0, 30, 9.0), emit=0.5)
    mist = volume_box('mist', (30, 16, 4), (0, 18, -1.5), volume_mat('mist', 'fog', density=0.14, colour=(0.55, 0.55, 0.65), scale=1.2, rise=0.05))
    mist2 = volume_box('mist2', (30, 8, 3), (0, 6, -3.5), volume_mat('mist2', 'fog', density=0.1, colour=(0.5, 0.5, 0.6), scale=1.6, rise=0.04))
    emb = Embers('emb', 40, (-4, -2, -4), (4, 10, 6), size=0.025, colour=(1.0, 0.4, 0.08), strength=12, speed=0.5, seed=6)
    sky = light('flash', kind='AREA', loc=(-2, 22, 26), energy=0, colour=(0.75, 0.8, 1.0), size=20, look=(0, 0, 8))
    torch = light('torch', loc=(-1.5, 26, 20), energy=1200, colour=(1.0, 0.55, 0.2), radius=2.0)
    mat = raven_mat()
    ravens = [Raven(f'r{i}', size=1.3, mat=mat, rate=2.2 + 0.3 * i, phase=i * 1.7) for i in range(3)]
    cam = camera(lens=30, fstop=4.0, focus=30)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.2, -9.0, 1.0), (-0.4, -3.0, 3.6), k), lerpv((-0.3, 30, 11.0), (-1.0, 30, 15.0), k))
        # (lightning: two quick strokes, the painting lit with it)
        f = max(0.0, 1 - abs(t - 2.55) / 0.08) + 0.6 * max(0.0, 1 - abs(t - 2.8) / 0.06)
        sky.data.energy = 90000 * f
        set_emit(bm, 0.5 + 0.9 * f)
        flicker(torch, t, 0.3, 1.0, 4.0)
        tick_volume(mist.data.materials[0], t, drift=(0.08, 0))
        tick_volume(mist2.data.materials[0], t, drift=(-0.1, 0))
        emb.update(t, density=0.6)
        for i, r in enumerate(ravens):
            a = t * (0.5 + 0.12 * i) + i * 2.1
            rad = 2.2 + 0.8 * i
            loc = (-1.5 + math.cos(a) * rad, 27.5 + math.sin(a) * rad * 0.6, 22.5 + i * 0.9 + 0.3 * math.sin(a * 2))
            r.place(loc, (-math.sin(a), math.cos(a) * 0.6, 0.0), t, glide=0.5 + 0.4 * math.sin(a), bank=0.5)
    return at, 5.0


# ---- 3. the war table: the dark closing in --------------------------------------------------------------------------------------------

ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems']


def table(t, sc):
    """(5.5 s) The war table by candlelight: the map of the realm, the keep's piece at its heart, and the nine armies' pieces closing in
    on it while the dark spreads over the map from its edges, a rim of embers burning before it; the camera sinking towards the keep."""
    reset(world_colour=(0.004, 0.003, 0.002), fog=0.02, fog_colour=(0.6, 0.45, 0.3))
    tw = 10.0
    tb, _ = flat('table', 'table', tw, (0, 2.0, 0.0), emit=0.08, alpha=False)
    mw = 4.4
    iw, ih = size('map')
    mp = plane('map', mw, mw * ih / iw, dark_map_mat('map', art('map'), aspect=mw / (mw * ih / iw), emit=0.25))
    mp.rotation_euler = (math.radians(-90), 0, 0)
    mp.location = (0, 2.0, 0.01)
    base, _ = figure('base', 'keep-base', 0.55, (0, 2.0, 0.0), emit=0.3)
    kp, km = figure('keepPiece', 'keep-piece', 1.25, (0, 2.0, 0.26), emit=0.4)
    pieces = []
    angles = [-20, 12, 38, 64, 90, 116, 142, 168, 200]
    for i, (name, a) in enumerate(zip(ARMIES, angles)):
        ob, m = figure(f'army{i}', f'army-{name}', 0.72, (0, 0, 0.0), emit=0.32)
        pieces.append((ob, math.radians(a), i))
    candle, _ = figure('candle', 'candle', 1.15, (-2.4, 0.2, 0.0), emit=0.25)
    flame = Fire('flame', (-2.47, 0.2, 1.08), w=0.16, h=0.36, cards=2, energy=260, colour=(1.0, 0.6, 0.25), seed=3.0, strength=3.0)
    light('candle2', loc=(3.2, 1.0, 1.6), energy=160, colour=(1.0, 0.55, 0.25), radius=0.3)
    light('moon', kind='AREA', loc=(0, 8, 6), energy=120, colour=(0.45, 0.5, 0.8), size=6, look=(0, 2, 0))
    emb = Embers('emb', 40, (-2.2, -0.5, 0.0), (2.2, 5.0, 1.6), size=0.008, colour=(1.0, 0.35, 0.05), strength=12, speed=0.15, seed=8)
    haze = volume_box('haze', (8, 8, 2.5), (0, 2.5, 1.0), volume_mat('haze', 'smoke', density=0.05, colour=(0.3, 0.25, 0.2), scale=1.4, rise=0.08))
    cam = camera(lens=30, fstop=1.6, focus=6)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, lerpv((0.4, -5.2, 3.5), (1.0, -2.3, 1.05), k), lerpv((0.0, 1.8, 0.2), (0.0, 2.2, 0.62), k))
        cam.data.dof.focus_distance = (cam.location - kp.location).length
        tick_dark(mp.data.materials[0], lerp(0.62, 0.2, ease(seg(t, 0.2, 5.5))))
        for ob, a, i in pieces:
            # (each piece slides in on its own beat, a little after the one before)
            s = ease(seg(t, 0.2 + 0.25 * (i % 4), 4.0 + 0.2 * (i % 3)))
            rx, ry = lerp(1.95, 0.95, s), lerp(3.2, 1.2, s)
            ob.location = (math.cos(a) * rx, 2.0 + math.sin(a) * ry, 0.36)
            face_camera(ob, cam)
        face_camera(kp, cam)
        face_camera(base, cam)
        face_camera(candle, cam)
        flame.update(t, rise=1.2)
        tick_volume(haze.data.materials[0], t)
        emb.update(t, density=0.6)
    return at, 5.5


# ---- 4. the armies' lords: three quick cuts --------------------------------------------------------------------------------------------

def lord(land, foe, rim, key, fires=(), ash=False, mist=(0.4, 0.5, 0.45), seed=0):
    """One of the armies' lords striding out of the haze in its own land, lit from behind, the camera low and pushing in (1.75 s)."""
    def shot(t, sc):
        reset(world_colour=(0.004, 0.003, 0.003), fog=0.0015, fog_colour=mist)
        backdrop(land, land, 36, (0, 28, 9.0), emit=0.38, tint=(0.85, 0.8, 0.8))
        rough_ground('ground', dark_ground('ground', (0.012, 0.01, 0.009)), w=40, d=40, res=50, amp=0.35, seed=seed,
                     loc=(0, 14, -4.7))
        fig, fm = figure('lord', foe, 7.2, (0, 8.0, -4.5), emit=0.3)
        back = light('rim', kind='AREA', loc=(0, 10.0, 2.5), energy=2600, colour=rim, size=4, look=(0, 7, -1), volume=0.2)
        light('key', kind='AREA', loc=(-3, 1.0, -1.0), energy=500, colour=key, size=4, look=(0, 8, -1), volume=0.1)
        fs = [Fire(f'f{i}', (x, y, -4.6), w=w, h=w * 1.6, cards=3, energy=1800, seed=seed + i * 2.1) for i, (x, y, w) in enumerate(fires)]
        emb = (Ash('ash', 70, (-5, 0, -4.5), (5, 10, 5), size=0.035, hot=0.4, seed=seed) if ash else
               Embers('emb', 60, (-5, 0, -4.5), (5, 12, 5), size=0.03, colour=(1.0, 0.35, 0.05), strength=14, speed=0.9, seed=seed))
        cam = camera(lens=21, fstop=2.0, focus=10)

        def at(t):
            k = ease(t / 1.75)
            s = shake(t + seed, 0.04 * (1 - k))
            aim(cam, (s[0], lerp(-3.4, -1.2, k), -3.55 + s[2]), (0, 8, lerp(-0.4, 0.4, k)))
            # (the lord strides out of the haze towards the lens)
            fig.location.y = lerp(9.0, 7.2, k)
            cam.data.dof.focus_distance = fig.location.y - cam.location.y
            set_emit(fm, lerp(0.15, 0.34, k))
            back.data.energy = 2600 * (1 + 0.12 * wobble(t, 2 + seed))
            for i, f in enumerate(fs):
                f.update(t + i)
            if ash:
                emb.update(t, wind=(0.4, 0), fall=0.6)
            else:
                emb.update(t, density=0.8)
        return at, 1.75
    shot.__name__ = 'lord_' + foe
    return shot


lich = lord('graveyard', 'foe-lichKing', (0.3, 1.0, 0.55), (0.5, 0.55, 0.8), ash=True, mist=(0.4, 0.55, 0.5), seed=1)
demon = lord('volcano', 'foe-demonLord', (1.0, 0.3, 0.06), (1.0, 0.5, 0.3), fires=[(-4.5, 12, 2.6), (4.2, 11, 3.0), (0.8, 15, 2.2)], mist=(0.6, 0.3, 0.2), seed=2)
warlord = lord('warcamp', 'foe-orcWarlord', (1.0, 0.5, 0.15), (0.9, 0.55, 0.35), fires=[(-3.8, 11, 2.4), (4.6, 13, 2.8)], mist=(0.55, 0.4, 0.3), seed=3)


# ---- 5. the king's plea ---------------------------------------------------------------------------------------------------------------

def plea(t, sc):
    """(4.5 s) Night in the keep: on the war table, by the one candle, the king's letter lies sealed in red wax; the camera sinks towards
    the seal, still warm, as the candle gutters."""
    reset(world_colour=(0.003, 0.002, 0.0015), fog=0.02, fog_colour=(0.6, 0.45, 0.3))
    flat('table', 'table', 10.0, (0, 1.5, 0.0), emit=0.06, alpha=False)
    iw, ih = size('map')
    mp = plane('map', 4.4, 4.4 * ih / iw, dark_map_mat('map', art('map'), aspect=iw / ih, emit=0.15))
    mp.rotation_euler = (math.radians(-90), 0, math.radians(8))
    mp.location = (0.6, 3.2, 0.005)
    tick_dark(mp.data.materials[0], 2.0)
    flat('letter', 'letter', 2.3, (0, 0.2, 0.02), emit=0.22, rot=math.radians(-6))
    candle, _ = figure('candle', 'candle', 1.3, (1.5, 1.3, 0.0), emit=0.25, face=math.radians(-15))
    flame = Fire('flame', (1.43, 1.29, 1.22), w=0.18, h=0.42, cards=2, energy=320, colour=(1.0, 0.58, 0.24), seed=5.0, strength=3.0)
    # (the seal still warm: a red glow over it, breathing)
    warm = light('warm', loc=(0.0, -0.02, 0.35), energy=6, colour=(1.0, 0.25, 0.08), radius=0.15)
    light('moon', kind='AREA', loc=(-3, 4, 5), energy=90, colour=(0.45, 0.5, 0.8), size=5, look=(0, 0.5, 0))
    smoke = volume_box('wisp', (0.8, 0.8, 2.5), (1.43, 1.29, 2.6), volume_mat('wisp', 'smoke', density=0.35, colour=(0.4, 0.35, 0.32), scale=3.0, rise=0.4))
    emb = Embers('emb', 18, (1.2, 1.1, 1.3), (1.7, 1.5, 2.8), size=0.006, colour=(1.0, 0.45, 0.1), strength=12, speed=0.25, seed=9)
    cam = camera(lens=34, fstop=1.4, focus=3.0)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, lerpv((-0.7, -2.9, 3.2), (-0.15, -1.25, 1.7), k), lerpv((0.15, 0.6, 0.0), (0.0, 0.05, 0.0), k))
        cam.data.dof.focus_distance = (cam.location - warm.location).length
        flame.update(t, rise=1.3)
        warm.data.energy = 6 * (1 + 0.3 * math.sin(t * 2.2))
        tick_volume(smoke.data.materials[0], t)
        emb.update(t, density=0.8)
    return at, 4.5


# ---- 6. the ravens fly out ------------------------------------------------------------------------------------------------------------

def ravens(t, sc):
    """(5 s) High over the keep at dusk: the ravens burst up past the lens from below and away over the realm, fanning out to every
    land, the lands below them fading into the haze."""
    reset(world_colour=(0.02, 0.012, 0.012), fog=0.004, fog_colour=(0.8, 0.55, 0.45))
    backdrop('sky', 'highlands-sky', 130, (0, 60, 7.5), emit=0.95)
    light('sun', kind='SUN', energy=3.5, colour=(1.0, 0.62, 0.38), look=(0, -1, -0.35), loc=(0, 50, 10))
    light('fill', kind='AREA', loc=(0, -5, 2), energy=400, colour=(0.5, 0.55, 0.8), size=6, look=(0, 2, 0))
    haze = volume_box('haze', (60, 30, 6), (0, 32, -2), volume_mat('haze', 'fog', density=0.05, colour=(0.8, 0.6, 0.55), scale=0.6, rise=0.02))
    mat = raven_mat()
    flock = []
    for i in range(14):
        h = lambda k: (math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1.0
        start = (lerp(-2.4, 2.4, h(1)), lerp(0.2, 2.4, h(2)), lerp(-3.4, -2.7, h(3)))
        # (each heading out to its own land: spread across the horizon, climbing)
        aim_at = (lerp(-26, 26, (i + 0.5 * h(4)) / 14), 40 + 10 * h(5), lerp(14, 26, h(6)))
        delay = 0.22 * i * (0.7 + 0.6 * h(7))
        flock.append((Raven(f'r{i}', size=1.0, mat=mat, rate=lerp(3.0, 3.8, h(9)), phase=h(10) * 6), start, aim_at, delay,
                      lerp(4.5, 6.5, h(11)), lerp(1.5, 1.9, h(8))))
    cam = camera(lens=24, fstop=5.6, focus=12)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0, -3.8, 0.0), (0, -4.6, 0.4), k), lerpv((0, 40, -2.0), (0, 40, 7.0), k))
        tick_volume(haze.data.materials[0], t, drift=(0.05, 0))
        for r, start, to, delay, speed, big in flock:
            u = max(0.0, t - delay)
            d = (to[0] - start[0], to[1] - start[1], to[2] - start[2])
            length = math.sqrt(sum(c * c for c in d))
            # (quick from the wall, slowing as they climb away; a little rise and sway on the way)
            s = min(1.0, speed * (u + 0.6 * u * u) / length)
            loc = (start[0] + d[0] * s + 0.3 * math.sin(u * 2 + delay), start[1] + d[1] * s, start[2] + d[2] * s + 1.2 * math.sin(math.pi * s))
            if t < delay:
                r.root.scale = (0, 0, 0)
                continue
            r.root.scale = (big, big, big)
            r.place(loc, (d[0], d[1], d[2] + 6 * (1 - s)), u, glide=0.15 * s, bank=0.2 * math.sin(u + delay))
    return at, 5.0


# ---- 7. the heroes answer -------------------------------------------------------------------------------------------------------------

HEROES = [('knight', (0.0, 5.5), 3.6), ('samurai', (-1.8, 8.0), 3.0), ('archer', (1.9, 9.0), 3.4), ('paladin', (-3.4, 11.0), 3.5),
          ('ranger', (3.6, 12.0), 3.4)]


def heroes(t, sc):
    """(5.5 s) Dawn on a ridge above the realm: the heroes who answered stand in the first light, the sun behind them breaking through the
    mist in beams, dust drifting; the camera trucks low along them."""
    reset(world_colour=(0.02, 0.014, 0.012), fog=0.0008, fog_colour=(0.9, 0.7, 0.55), fog_aniso=0.6)
    backdrop('sky', 'highlands-sky', 120, (0, 60, 12.0), emit=1.0, tint=(1.05, 0.9, 0.8))
    rough_ground('ridge', dark_ground('ridge', (0.02, 0.018, 0.012)), w=40, d=26, res=60, amp=0.25, seed=4, loc=(0, 8, -1.6))
    cards = []
    for name, (x, y), h in HEROES:
        ob, m = figure(name, f'hero-{name}', h, (x, y, -1.6), emit=0.32)
        cards.append((ob, m))
    light('rim', kind='AREA', loc=(0, 15, 3), energy=12000, colour=(1.0, 0.68, 0.4), size=10, look=(0, 6, 0), volume=0.0)
    light('fill', kind='AREA', loc=(0, -6, 1), energy=700, colour=(0.6, 0.65, 0.9), size=8, look=(0, 6, 0), volume=0.0)
    mist = volume_box('mist', (30, 14, 2.5), (0, 12, -1.2), volume_mat('mist', 'fog', density=0.03, colour=(0.9, 0.75, 0.62), scale=1.2, rise=0.03))
    dust = Embers('dust', 70, (-6, 1, -1.6), (6, 12, 4), size=0.018, colour=(1.0, 0.8, 0.5), strength=6, speed=0.15, seed=11)
    cam = camera(lens=26, fstop=2.2, focus=9)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, lerpv((-3.0, -2.6, -1.25), (2.2, -1.4, -1.35), k), lerpv((-0.8, 9, 1.3), (0.5, 9, 1.6), k))
        cam.data.dof.focus_distance = (cam.location - cards[0][0].location).length
        tick_volume(mist.data.materials[0], t, drift=(0.15, 0))
        dust.update(t, density=0.9, wind=(0.4, 0))
    return at, 5.5


# ---- 8. the title ---------------------------------------------------------------------------------------------------------------------

def title(t, sc):
    """(7 s) The keep again at first light, its beacons lit, ravens wheeling about its towers, embers and motes rising; the camera pulls
    back and down to the whole of it as the title comes up."""
    reset(world_colour=(0.01, 0.008, 0.01), fog=0.0015, fog_colour=(0.8, 0.6, 0.5))
    bd, bm = backdrop('keep', 'keep', 34, (0, 30, 9.0), emit=0.62, tint=(1.08, 0.96, 0.86))
    mist = volume_box('mist', (30, 16, 4), (0, 18, -1.5), volume_mat('mist', 'fog', density=0.12, colour=(0.85, 0.7, 0.62), scale=1.2, rise=0.05))
    light('beacon', loc=(-1.5, 26, 20), energy=2500, colour=(1.0, 0.6, 0.25), radius=2.0)
    light('dawn', kind='AREA', loc=(6, 20, 30), energy=30000, colour=(1.0, 0.7, 0.45), size=18, look=(-1, 28, 14))
    emb = Embers('emb', 90, (-6, -2, -4), (6, 12, 10), size=0.03, colour=(1.0, 0.55, 0.15), strength=12, speed=0.6, seed=12)
    mat = raven_mat()
    flock = [Raven(f'r{i}', size=1.4, mat=mat, rate=2.4 + 0.25 * i, phase=i * 1.3) for i in range(5)]
    cam = camera(lens=30, fstop=4.0, focus=30)

    def at(t):
        k = ease(t / 7.0)
        aim(cam, lerpv((-0.6, -2.0, 4.6), (0.0, -11.0, 1.0), k), lerpv((-1.2, 30, 17.0), (-0.8, 30, 12.5), k))
        tick_volume(mist.data.materials[0], t, drift=(0.06, 0))
        emb.update(t, density=0.8)
        for i, r in enumerate(flock):
            a = t * (0.45 + 0.08 * i) + i * 1.25
            rad = 2.5 + 0.9 * i
            loc = (-1.5 + math.cos(a) * rad, 27 + math.sin(a) * rad * 0.6, 21.5 + i * 0.8)
            r.place(loc, (-math.sin(a), math.cos(a) * 0.6, 0.0), t, glide=0.4 + 0.4 * math.sin(a * 1.3), bank=0.5)
    return at, 7.0


SHOTS = [ruins, keep, table, lich, demon, warlord, plea, ravens, heroes, title]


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
        at0, secs = None, None
        # (each shot's length without building it: the shot is built only if it has frames to render)
        secs = {'ruins': 4.5, 'keep': 5.0, 'table': 5.5, 'plea': 4.5, 'ravens': 5.0, 'heroes': 5.5, 'title': 7.0}.get(shot.__name__, 1.75)
        n = int(round(secs * FPS))
        name = shot.__name__
        want = lambda i: not ((only and start + i not in only) or (not only and i % step)) and not (pick and name not in pick and name.replace('lord_foe-', '') not in pick)
        todo = [i for i in range(n) if want(i) and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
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
