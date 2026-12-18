"""EIDOLON-FILM (docs/notes/eidolon-film.md): Askel's chain told as three short films, shot in Blender (`stage.py`) on the owner's
paintings. Each film is a few shots; each shot builds its own scene and moves everything by its time `t`.

Run (tools/eidolon-film/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/film.py <film> <out dir>
    film     askel-prologue | askel-trial | askel-binding
    FRAMES=0,30,60   only those frames of the film (a look); STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=8;
    RESUME=1 keeps the frames already rendered
The frames land in <out dir>/<film>/f0000.png ...; post.py then grades them, lays the captions and finishes the film with ffmpeg.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from stage import (FPS, Embers, Fire, aim, box, camera, card_mat, clamp, crack_mat, ease, flicker, glow_mat, lerp, lerpv, light, mesh_op,
                   metal_mat, plane, render_frame, reset, seg, set_emit, stone_mat, tick_cracks, tick_volume, volume_box, volume_mat, wobble)
from prep import size
from props import kennel_bell, kennel_collar, wood_mat, worn_metal
from prep import art

FILM, OUT = sys.argv[-2], sys.argv[-1]


# ======================================================================================================================================
# The prologue: "The Hearth Below". The Rookery's sanctum at night; the Summoner at the altar; under the stones something breathes;
# the floor cracks open on fire and Askel, the Cinderhound, rises out of it.
# ======================================================================================================================================

def pillar(name, loc, h=14.0, r=0.9):
    """A stone pillar near the lens (dark, its edge caught by the firelight): what the camera moves past gives the shot its depth."""
    ob = mesh_op(bpy.ops.mesh.primitive_cylinder_add, name, stone_mat(name, (0.05, 0.045, 0.04), rough=0.6, bump=0.6), vertices=16, radius=r, depth=h, location=loc)
    bpy.ops.object.shade_smooth()
    return ob


def brazier(name, loc, energy=1400, scale=1.0, seed=1.0):
    """A brazier: an iron bowl on a stem, a fire in it (flame cards), its light flickering."""
    x, y, z = loc
    iron = metal_mat(name + '_iron', (0.05, 0.045, 0.04), rough=0.5)
    mesh_op(bpy.ops.mesh.primitive_cylinder_add, name + '_stem', iron, vertices=12, radius=0.08 * scale, depth=2.0 * scale, location=(x, y, z - 1.0 * scale))
    mesh_op(bpy.ops.mesh.primitive_cone_add, name + '_bowl', iron, vertices=20, radius1=0.22 * scale, radius2=0.6 * scale, depth=0.4 * scale, location=(x, y, z + 0.1 * scale))
    return Fire(name + '_fire', (x, y, z + 0.2 * scale), w=1.0 * scale, h=1.7 * scale, energy=energy, seed=seed)


def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    """A painting far back, filling the frame behind everything (a card, lit a little by the scene and mostly by itself)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0):
    """A cut-out painting standing in the scene (a hero, the Summoner, a foe, the Eidolon), `h` tall, its feet at `loc`."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def altar_pieces(top=0.16):
    """EIDOLON-FILM-WIRE: Askel's three pieces on the altar (its top at `top`): the Ember Heart (the piece's painting, standing, glowing,
    to be turned to the camera), the Kennel Collar lying flat and the Kennel Bell standing on its mouth. Returns the heart, its material and
    the collar's crest's material (the shot pulses both)."""
    heart, heart_m = figure('heart', 'ember-heart', 0.62, (-1.0, 0.0, top), emit=1.4)
    iron = worn_metal('iron', (0.11, 0.1, 0.095), rough=0.5, grime=0.6, glow=(1.0, 0.25, 0.03), glow_strength=0.05)
    brass = worn_metal('brass', (0.7, 0.5, 0.22), rough=0.5, grime=0.35)
    collar, crest = kennel_collar('collar', iron, brass)
    collar.scale = (0.38, 0.38, 0.38)
    collar.location = (0.05, 0.1, top)
    collar.rotation_euler = (0, 0, math.radians(-12))
    silver = worn_metal('silver', (0.75, 0.74, 0.72), rough=0.25, grime=0.5, scale=10.0)
    bell = kennel_bell('bell', silver, wood_mat('handle'))
    bell.scale = (0.78, 0.78, 0.78)
    bell.location = (1.0, 0.05, top)
    bell.rotation_euler = (0, 0, math.radians(20))
    return heart, heart_m, crest


def floor_plane(name, mat, w=40, d=60, z=-4.5, y=18):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


# --------------------------------------------------------------------------------------------------------------------------- prologue

def sanctum(t, sc):
    """Prologue 1 (5 s): the sanctum at night, the camera gliding in down its aisle between dark pillars, past two braziers whose firelight
    flickers through a low haze; embers drifting up past the lens."""
    reset(world_colour=(0.0015, 0.002, 0.002), fog=0.01, fog_colour=(0.45, 0.5, 0.45))
    backdrop('sanctum', 'sanctum', 30, (0, 34, 7.0), emit=0.42)
    for i, (sx, y) in enumerate([(-1, 1.5), (1, 1.5), (-1, 9), (1, 9), (-1, 17), (1, 17)]):
        pillar(f'p{i}', (sx * 3.6, y, 2.5))
    floor_plane('floor', stone_mat('floor', (0.02, 0.022, 0.02), rough=0.7, bump=0.4))
    fl = brazier('bL', (-2.3, 5.0, -2.7), seed=1)
    fr = brazier('bR', (2.3, 12.0, -2.7), seed=2)
    light('altar', loc=(0, 26, 2), energy=5000, colour=(0.3, 1.0, 0.55), radius=2.0)
    mist = volume_box('mist', (16, 34, 2.0), (0, 16, -3.7), volume_mat('mist', 'fog', density=0.1, colour=(0.5, 0.55, 0.5), scale=1.4, rise=0.04))
    emb = Embers('emb', 70, (-4, -1, -3.5), (4, 14, 5), size=0.03, colour=(1.0, 0.32, 0.05), strength=14, speed=0.55, seed=1)
    cam = camera(lens=20, fstop=1.8, focus=12)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((0.9, -8.0, -1.4), (0.2, -2.5, -2.3), k), lerpv((0.0, 30, 3.0), (0, 30, 4.2), k))
        cam.data.dof.focus_distance = lerp(15, 12, k)
        fl.update(t)
        fr.update(t + 1.3)
        tick_volume(mist.data.materials[0], t)
        emb.update(t, density=0.8)
    return at, 5.0


def summoner(t, sc):
    """Prologue 2 (5 s): the Summoner at the altar steps, her staff's green light behind her and the braziers' fire on her face; the camera
    arcs slowly round her as the floor under her begins to glow."""
    reset(world_colour=(0.0015, 0.002, 0.002), fog=0.012, fog_colour=(0.45, 0.5, 0.45))
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.32)
    floor = floor_plane('floor', crack_mat('cracks', scale=1.6), y=10)
    fig, fm = figure('summoner', 'summoner', 5.6, (0.4, 6.0, -4.5), emit=0.28)
    b1 = brazier('bL', (-2.6, 4.0, -2.7), seed=3)
    b2 = brazier('bR', (3.2, 7.5, -2.7), seed=4)
    green = light('rim', loc=(1.5, 10, 1.5), energy=2600, colour=(0.3, 1.0, 0.55), radius=1.0)
    under = light('under', kind='AREA', loc=(0.4, 4.5, -4.3), energy=0, colour=(1.0, 0.35, 0.08), size=4.0, look=(0.4, 6.0, 0))
    mist = volume_box('mist', (14, 20, 1.6), (0, 8, -3.9), volume_mat('mist', 'fog', density=0.12, colour=(0.5, 0.55, 0.5), scale=1.6, rise=0.05))
    emb = Embers('emb', 60, (-3, 1, -4.2), (4, 9, 3), size=0.025, colour=(1.0, 0.32, 0.05), strength=14, speed=0.5, seed=2)
    cam = camera(lens=26, fstop=1.6, focus=9)

    def at(t):
        k = ease(t / 5.0)
        a = math.radians(lerp(-16, 10, k))
        r = lerp(9.5, 8.2, k)
        aim(cam, (0.4 + math.sin(a) * r, 6.0 - math.cos(a) * r, -1.6 + 0.3 * k), (0.4, 6.0, -1.4))
        cam.data.dof.focus_distance = r
        tick_cracks(floor.data.materials[0], seg(t, 1.5, 5.0), reach=3.0, bright=10)
        under.data.energy = 700 * seg(t, 2.0, 5.0)
        b1.update(t)
        b2.update(t + 0.7)
        tick_volume(mist.data.materials[0], t)
        emb.update(t, density=0.5 + 0.4 * seg(t, 2, 5))
    return at, 5.0


def rise(t, sc):
    """Prologue 3 (6 s): low on the floor, the cracks splitting open with fire; a burst of flame, and Askel the Cinderhound rises out of it,
    lit from below, embers pouring up past the lens; the camera shaken and pushing in."""
    reset(world_colour=(0.002, 0.0015, 0.0012), fog=0.008, fog_colour=(0.5, 0.32, 0.22))
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.18, tint=(1.0, 0.7, 0.55))
    floor = floor_plane('floor', crack_mat('cracks', scale=1.3), y=12)
    hound, hm = figure('askel', 'askel', 7.5, (0, 8.0, -12.0), emit=0.6)
    pit = Fire('pit', (0, 7.4, -4.5), w=6.5, h=5.5, cards=4, energy=0, seed=5.0)
    pit2 = Fire('pit2', (0, 9.0, -4.5), w=5.0, h=7.0, cards=3, energy=0, seed=9.0)
    up = light('up', kind='AREA', loc=(0, 6.5, -4.0), energy=0, colour=(1.0, 0.4, 0.1), size=5.0, look=(0, 8, 3))
    # The near floor in the fire's spill, so the bottom of the frame is lit ground rather than black.
    near = light('near', kind='AREA', loc=(0, 1.0, -1.5), energy=0, colour=(1.0, 0.42, 0.12), size=6.0, look=(0, 3.0, -4.5))
    smoke = volume_box('smoke', (12, 8, 10), (0, 10, 2), volume_mat('smoke', 'smoke', density=0.25, colour=(0.12, 0.1, 0.1), scale=1.6, rise=0.6))
    emb = Embers('emb', 140, (-4, 2, -4.5), (4, 10, 8), size=0.035, colour=(1.0, 0.35, 0.05), strength=16, speed=1.2, seed=3)
    cam = camera(lens=20, fstop=2.4, focus=10)

    def at(t):
        k = ease(t / 6.0)
        burst = seg(t, 1.4, 2.4)
        s = shake(t, 0.06 * seg(t, 1.2, 1.6) * (1 - seg(t, 3.5, 5)))
        aim(cam, (s[0], lerp(-5.0, -2.5, k), lerp(-2.2, -1.4, k) + s[2]), (0, 8, lerp(-2.6, 1.4, ease(seg(t, 1.5, 5.5)))))
        tick_cracks(floor.data.materials[0], 0.4 + 0.6 * seg(t, 0, 1.6), reach=10.0, bright=10)
        near.data.energy = 900 * (0.3 + 0.7 * burst)
        rise_k = ease(seg(t, 1.6, 4.4))
        hound.location.z = lerp(-12.0, -4.6, rise_k) + 7.5 / 2
        set_emit(hm, 0.25 + 0.5 * rise_k)
        pit.update(t, scale=lerp(0.2, 1.0, burst) * (1 - 0.35 * seg(t, 4.0, 6.0)), rise=2.2)
        pit2.update(t + 0.4, scale=lerp(0.0, 1.0, ease(seg(t, 1.6, 2.6))) * (1 - 0.5 * seg(t, 4.0, 6.0)), rise=2.6)
        up.data.energy = 9000 * (0.15 + 0.85 * burst) * (1 + 0.2 * wobble(t, 2))
        tick_volume(smoke.data.materials[0], t)
        emb.update(t, density=0.4 + 0.6 * burst, burst=burst * (1 - seg(t, 2.5, 4)))
    return at, 6.0


# --------------------------------------------------------------------------------------------------------------------------- the trial

def kennels(t, sc):
    """The Kennel Fires 1 (5 s): dusk over the autumn hills, the old kennels on the ridge still burning after three hundred years; fires
    along the hill, smoke rolling up into a red sky; the camera trucking slowly along the ridge."""
    reset(world_colour=(0.01, 0.004, 0.002), fog=0.006, fog_colour=(0.7, 0.36, 0.2))
    backdrop('autumn', 'autumn', 46, (0, 40, 6.0), emit=0.6, tint=(1.0, 0.6, 0.45))
    ground = floor_plane('ground', crack_mat('ground', colour=(0.012, 0.009, 0.007), scale=3.0, glow=(1.0, 0.3, 0.04), seam=0.03, rough=0.95), y=14)
    tick_cracks(ground.data.materials[0], 1.0, reach=9.0, bright=5)
    fires = [Fire(f'k{i}', (x, y, -4.5), w=w, h=w * 1.7, cards=4, energy=2600, seed=i * 3.1) for i, (x, y, w) in enumerate([(-5.5, 13, 4.0), (-1.8, 17, 5.0), (2.6, 11.5, 3.6), (6.4, 15, 4.6), (0.4, 8.5, 2.2), (-8.5, 18, 3.2), (9.0, 19, 3.6)])]
    # (the kennels' black timbers, standing in the fires: a few charred posts and a fallen beam)
    char = stone_mat('char', (0.015, 0.012, 0.01), rough=0.9, bump=1.0)
    for i, (x, y, h, tilt) in enumerate([(-6.2, 12.6, 4.4, 0.1), (-4.8, 12.5, 3.0, -0.2), (-2.6, 16.6, 5.4, 0.05), (-1.0, 16.4, 3.6, -0.15), (2.1, 11.1, 3.8, 0.2), (3.2, 11.0, 2.6, -0.3), (6.8, 14.6, 5.2, -0.08), (5.8, 14.5, 3.2, 0.25)]):
        post = mesh_op(bpy.ops.mesh.primitive_cube_add, f'post{i}', char, size=1, location=(x, y, -4.5 + h / 2))
        post.scale = (0.28, 0.28, h)
        post.rotation_euler = (0, tilt, 0)
    smoke = volume_box('smoke', (24, 14, 16), (0, 16, 5), volume_mat('smoke', 'smoke', density=0.7, colour=(0.09, 0.06, 0.05), scale=1.1, rise=0.5))
    haze = volume_box('haze', (26, 20, 3), (0, 12, -3.6), volume_mat('haze', 'fog', density=0.05, colour=(0.6, 0.32, 0.2), scale=1.0, rise=0.03))
    emb = Embers('emb', 110, (-9, 6, -4.5), (9, 22, 9), size=0.05, colour=(1.0, 0.35, 0.05), strength=16, speed=0.8, seed=4)
    cam = camera(lens=18, fstop=4.0, focus=18)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, (lerp(-2.5, 2.5, k), lerp(-6.0, -4.5, k), -3.6), (lerp(-1.0, 1.0, k), 20, 0.4))
        for i, f in enumerate(fires):
            f.update(t + i * 0.9)
        tick_volume(smoke.data.materials[0], t, drift=(0.15, 0))
        tick_volume(haze.data.materials[0], t)
        emb.update(t, density=0.9, wind=(0.15, 0))
    return at, 5.0


def ashmane(t, sc):
    """The Kennel Fires 2 (5 s): out of the smoke the Ash-Mane walks into the firelight, the fires behind him rimming him red, and stops
    to claim the kennel; the camera low, pushing in on him."""
    reset(world_colour=(0.01, 0.004, 0.002), fog=0.006, fog_colour=(0.7, 0.36, 0.2))
    backdrop('autumn', 'autumn', 46, (0, 40, 6.0), emit=0.24, tint=(1.0, 0.5, 0.38))
    ground = floor_plane('ground', crack_mat('ground', colour=(0.012, 0.009, 0.007), scale=3.0, glow=(1.0, 0.3, 0.04), seam=0.03, rough=0.95), y=14)
    tick_cracks(ground.data.materials[0], 1.0, reach=9.0, bright=5)
    fires = [Fire(f'k{i}', (x, y, -4.5), w=w, h=w * 1.8, energy=2600, seed=i * 2.3) for i, (x, y, w) in enumerate([(-4.5, 12, 2.6), (4.2, 13, 3.0), (0.3, 17, 3.4)])]
    wolf, wm = figure('ashmane', 'ashmane', 6.4, (0, 10.5, -4.5), emit=0.05)
    key = light('key', kind='AREA', loc=(-3.5, 3.0, 0.5), energy=0, colour=(1.0, 0.55, 0.3), size=3.0, look=(0, 8, -1.5))
    smoke = volume_box('smoke', (16, 6, 8), (0, 7.0, -1.0), volume_mat('smoke', 'smoke', density=0.6, colour=(0.12, 0.09, 0.08), scale=1.4, rise=0.35))
    emb = Embers('emb', 80, (-6, 2, -4.5), (6, 14, 6), size=0.04, colour=(1.0, 0.35, 0.05), strength=16, speed=0.8, seed=5)
    cam = camera(lens=22, fstop=2.0, focus=12)

    def at(t):
        k = ease(t / 5.0)
        walk = ease(seg(t, 0.4, 3.4))
        wolf.location.y = lerp(11.0, 6.5, walk)
        wolf.location.z = -4.5 + 3.2 + abs(math.sin(walk * math.pi * 3)) * 0.12 * (1 - walk)
        set_emit(wm, lerp(0.04, 0.32, walk))
        key.data.energy = 1500 * walk
        aim(cam, (0.3, lerp(-6.5, -3.5, k), lerp(-3.9, -3.6, k)), (0, 8, lerp(0.2, 1.2, k)))
        cam.data.dof.focus_distance = wolf.location.y - cam.location.y
        for i, f in enumerate(fires):
            f.update(t + i * 1.1)
        smoke.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 0.6 * 3.0 * (1 - 0.7 * walk)
        tick_volume(smoke.data.materials[0], t, drift=(0.1, 0))
        emb.update(t, density=0.8, wind=(0.1, 0))
    return at, 5.0


def collar(t, sc):
    """The Kennel Fires 3 (4 s): where the Ash-Mane fell, an iron collar lies in the embers, the keep's crest on its buckle, glowing like a
    hearth-stone; small flames lick round it; the camera eases in close."""
    reset(world_colour=(0.004, 0.002, 0.001), fog=0.003, fog_colour=(0.6, 0.35, 0.2))
    bed = floor_plane('embers', crack_mat('bed', colour=(0.02, 0.012, 0.008), scale=9.0, glow=(1.0, 0.3, 0.04), seam=0.02), w=16, d=16, z=0, y=0)
    tick_cracks(bed.data.materials[0], 1.0, reach=2.6, bright=4)
    # (EIDOLON-FILM-WIRE: the modelled collar, its iron heated at the rim by the embers it lies in, half sunk in them)
    iron = worn_metal('iron', (0.07, 0.065, 0.06), rough=0.5, grime=0.65, glow=(1.0, 0.25, 0.03), glow_strength=0.12)
    brass = worn_metal('brass', (0.7, 0.5, 0.22), rough=0.5, grime=0.35)
    ring, crest_m = kennel_collar('collar', iron, brass)
    ring.location = (0, 0, -0.03)
    ring.rotation_euler = (math.radians(3), 0, math.radians(8))
    light('rim', kind='AREA', loc=(1.5, 2.5, 2.0), energy=180, colour=(1.0, 0.55, 0.25), size=2.0, look=(0, 0, 0.1))
    light('key', kind='AREA', loc=(-1.2, -3.2, 1.0), energy=160, colour=(1.0, 0.62, 0.32), size=1.5, look=(0, -0.9, 0.1))
    fires = [Fire(f'f{i}', (x, y, 0), w=w, h=w * 1.9, energy=420, seed=i * 4.4) for i, (x, y, w) in enumerate([(-1.6, 1.2, 0.8), (1.4, 1.6, 1.0), (0.2, 2.6, 1.3), (-2.4, 3.2, 1.1)])]
    emb = Embers('emb', 70, (-2.5, -1.5, 0), (2.5, 3.5, 3.5), size=0.018, colour=(1.0, 0.4, 0.06), strength=18, speed=0.5, seed=6)
    cam = camera(lens=32, fstop=1.6, focus=4)

    def at(t):
        k = ease(t / 4.0)
        aim(cam, (lerp(-1.6, -0.8, k), lerp(-6.0, -4.4, k), lerp(2.4, 1.7, k)), (0, 0.2, 0.25))
        cam.data.dof.focus_distance = (cam.location - ring.location).length - 0.6
        crest_m.node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.6 + 0.5 * (0.5 + 0.5 * math.sin(t * 2.4))
        for i, f in enumerate(fires):
            f.update(t + i * 0.6)
        emb.update(t, density=0.8)
    return at, 4.0


# --------------------------------------------------------------------------------------------------------------------------- the binding

def pieces(t, sc):
    """The binding 1 (5 s): the altar in the dark sanctum, and on it the three pieces: the ember of his heart (pulsing), the collar and the
    kennel bell; candle-flames at its corners; the camera circling slowly in."""
    reset(world_colour=(0.0012, 0.0016, 0.0016), fog=0.01, fog_colour=(0.45, 0.5, 0.45))
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.2)
    floor_plane('floor', stone_mat('floor', (0.02, 0.022, 0.02), rough=0.3, bump=0.3), y=10, z=-1.0)
    stone = stone_mat('altar', (0.03, 0.028, 0.026), rough=0.7, bump=0.6)
    box('altar', (3.2, 1.6, 1.0), (0, 0, -0.5), stone)
    box('altarTop', (3.5, 1.9, 0.16), (0, 0, 0.08), stone)
    heart, heart_m, crest = altar_pieces()
    hl = light('heartLight', loc=(-1.0, -0.35, 0.5), energy=150, colour=(1.0, 0.4, 0.1), radius=0.2)
    # (a cool rim from behind, so the metal's edges catch against the dark)
    light('rim', kind='AREA', loc=(0, 3.0, 2.2), energy=260, colour=(0.55, 0.9, 0.75), size=2.5, look=(0, 0, 0.3))
    candles = [Fire(f'c{i}', (x, y, 0.16), w=0.18, h=0.4, cards=2, energy=60, seed=i * 2.0) for i, (x, y) in enumerate([(-1.55, -0.75), (1.55, -0.75), (-1.55, 0.75), (1.55, 0.75)])]
    green = light('green', loc=(0, 8, 4), energy=1800, colour=(0.3, 1.0, 0.55), radius=2.0)
    emb = Embers('emb', 30, (-2, -1, 0), (2, 2, 3), size=0.012, colour=(1.0, 0.4, 0.06), strength=14, speed=0.3, seed=7)
    # A warm light from the camera's side, so the altar's front and the floor before it are not a black half-frame.
    light('front', kind='AREA', loc=(0, -4.0, 1.2), energy=110, colour=(1.0, 0.6, 0.3), size=3.0, look=(0, 0, -0.3))
    cam = camera(lens=25, fstop=1.8, focus=5)

    def at(t):
        k = ease(t / 5.0)
        a = math.radians(lerp(-28, 8, k))
        r = lerp(5.6, 4.4, k)
        aim(cam, (math.sin(a) * r, -math.cos(a) * r, lerp(2.6, 2.0, k)), (0, 0, lerp(-0.35, -0.2, k)))
        cam.data.dof.focus_distance = r
        pulse = 0.5 + 0.5 * math.sin(t * 3.2)
        heart.rotation_euler.z = a
        set_emit(heart_m, 0.9 + 1.1 * pulse)
        crest.node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.7 + 0.5 * pulse
        hl.data.energy = 120 + 160 * pulse
        for i, c in enumerate(candles):
            c.update(t + i * 0.3, rise=1.2)
        emb.update(t, density=0.6)
    return at, 5.0


def circle(t, sc):
    """The binding 2 (4.5 s): the bell rung once; a ring of fire races round the altar on the floor, every flame leaning in, the light
    flaring; the camera pulling back and up to show the whole circle."""
    reset(world_colour=(0.0012, 0.0016, 0.0016), fog=0.007, fog_colour=(0.5, 0.36, 0.26))
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.18)
    floor_plane('floor', stone_mat('floor', (0.02, 0.022, 0.02), rough=0.3, bump=0.3), y=10, z=-1.0)
    stone = stone_mat('altar', (0.03, 0.028, 0.026), rough=0.7, bump=0.6)
    box('altar', (3.2, 1.6, 1.0), (0, 0, -0.5), stone)
    box('altarTop', (3.5, 1.9, 0.16), (0, 0, 0.08), stone)
    heart, heart_m, crest = altar_pieces()
    n = 22
    ring = []
    for i in range(n):
        a = i / n * math.tau
        f = Fire(f'r{i}', (math.cos(a) * 4.2, math.sin(a) * 4.2, -1.0), w=0.9, h=1.6, cards=2, energy=0, seed=i * 1.7, face=-a + math.pi / 2)
        ring.append((a, f))
    glow = light('glow', kind='AREA', loc=(0, -1.5, 4.0), energy=0, colour=(1.0, 0.45, 0.12), size=8.0, look=(0, 0, -1))
    emb = Embers('emb', 90, (-5, -5, -1), (5, 5, 4), size=0.02, colour=(1.0, 0.38, 0.06), strength=16, speed=0.8, seed=8)
    cam = camera(lens=20, fstop=2.8, focus=9)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (0, lerp(-7.0, -11.5, k), lerp(2.0, 7.0, k)), (0, 0.5, lerp(-0.2, -1.0, k)))
        cam.data.dof.focus_distance = (cam.location.length)
        # (the ring catches from the front, racing round both ways to meet behind the altar)
        lit = seg(t, 0.5, 2.6)
        for a, f in ring:
            d = abs(((a - 1.5 * math.pi) + math.pi) % math.tau - math.pi) / math.pi
            on = ease(seg(lit, d * 0.9, d * 0.9 + 0.12))
            f.update(t + a, scale=on, rise=2.0)
        glow.data.energy = 2500 * ease(lit) * (1 + 0.15 * wobble(t, 4))
        set_emit(heart_m, 1.2 + 2.5 * lit)
        crest.node_tree.nodes['Emission'].inputs['Strength'].default_value = 0.8 + 1.5 * lit
        emb.update(t, density=0.3 + 0.7 * lit, burst=0.3 * lit)
    return at, 4.5


def bound(t, sc):
    """The binding 3 (6.5 s): behind the altar a pillar of fire, and Askel rising in it, towering; the camera tilting up from the altar to
    him as the fire roars; then the light settles: bound."""
    reset(world_colour=(0.002, 0.0015, 0.0012), fog=0.007, fog_colour=(0.5, 0.34, 0.24))
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=0.15, tint=(1.0, 0.75, 0.6))
    floor = floor_plane('floor', crack_mat('cracks', scale=1.4), y=10, z=-1.0)
    stone = stone_mat('altar', (0.03, 0.028, 0.026), rough=0.7, bump=0.6)
    box('altar', (3.2, 1.6, 1.0), (0, -1.0, -0.5), stone)
    box('altarTop', (3.5, 1.9, 0.16), (0, -1.0, 0.08), stone)
    hound, hm = figure('askel', 'askel', 8.5, (0, 4.5, -9.0), emit=0.4)
    pillar_f = Fire('pillar', (0, 5.2, -1.0), w=6.0, h=9.0, cards=4, energy=0, seed=11.0)
    back = light('back', kind='AREA', loc=(0, 8.0, 2.0), energy=0, colour=(1.0, 0.45, 0.1), size=6.0, look=(0, 0, 1))
    front = light('front', kind='AREA', loc=(0, -1.0, 4.0), energy=0, colour=(1.0, 0.55, 0.25), size=4.0, look=(0, 4.5, 3))
    smoke = volume_box('smoke', (14, 8, 14), (0, 7, 5), volume_mat('smoke', 'smoke', density=0.22, colour=(0.12, 0.1, 0.1), scale=1.4, rise=0.7))
    emb = Embers('emb', 150, (-5, 0, -1), (5, 8, 12), size=0.04, colour=(1.0, 0.36, 0.05), strength=16, speed=1.3, seed=9)
    cam = camera(lens=17, fstop=2.6, focus=8)

    def at(t):
        k = ease(t / 6.5)
        rise_k = ease(seg(t, 0.4, 3.0))
        hound.location.z = lerp(-9.0, -0.4, rise_k) + 8.5 / 2
        set_emit(hm, 0.2 + 0.45 * rise_k)
        s = shake(t, 0.05 * seg(t, 0.3, 0.7) * (1 - seg(t, 2.6, 3.6)))
        aim(cam, (s[0], lerp(-7.5, -8.5, k), lerp(0.9, 0.4, k) + s[2]), (0, 4.5, lerp(0.8, 4.2, ease(seg(t, 0.4, 3.6)))))
        tick_cracks(floor.data.materials[0], 0.3 + 0.7 * rise_k, reach=7.0, bright=10 * (1 - 0.5 * seg(t, 4.5, 6.5)))
        roar = ease(seg(t, 0.2, 1.2)) * (1 - 0.55 * seg(t, 3.6, 6.0))
        pillar_f.update(t, scale=roar, rise=3.0)
        back.data.energy = 14000 * roar
        front.data.energy = 1800 * (0.3 + 0.7 * rise_k) * (1 + 0.15 * wobble(t, 6))
        tick_volume(smoke.data.materials[0], t)
        emb.update(t, density=0.5 + 0.5 * roar, burst=0.5 * roar * (1 - seg(t, 2, 4)))
    return at, 6.5


SECONDS = {'sanctum': 5.0, 'summoner': 5.0, 'rise': 6.0, 'kennels': 5.0, 'ashmane': 5.0, 'collar': 4.0, 'pieces': 5.0, 'circle': 4.5, 'bound': 6.5}

FILMS = {
    'askel-prologue': [sanctum, summoner, rise],
    'askel-trial': [kennels, ashmane, collar],
    'askel-binding': [pieces, circle, bound],
}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    start = 0
    # (CHUNK=n: render at most n frames, then stop with code 3, so a long render runs as several short processes: the software graphics
    #  driver gives way after a hundred frames or so in one process. make.sh runs it again with RESUME=1 until it is done)
    chunk = int(os.environ.get('CHUNK', '0'))
    done = 0
    for shot in shots:
        secs = SECONDS[shot.__name__]
        n = int(round(secs * FPS))
        todo = [i for i in range(n) if not ((only and start + i not in only) or (not only and i % step)) and not (os.environ.get('RESUME') and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not todo:
            start += n
            continue
        at, secs = shot(0, None)
        for i in range(n):
            f = start + i
            if (only and f not in only) or (not only and i % step):
                continue
            # (RESUME=1: a frame already rendered is kept, so a long render cut short carries on where it stopped)
            if os.environ.get('RESUME') and os.path.exists(os.path.join(out, f'f{f:04d}.png')):
                continue
            at(i / FPS)
            render_frame(os.path.join(out, f'f{f:04d}.png'))
            print('frame', f, flush=True)
            done += 1
            if chunk and done >= chunk:
                print('chunk done', flush=True)
                sys.exit(3)
        start += n
    print('frames', start)


main()
