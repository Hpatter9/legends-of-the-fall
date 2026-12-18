"""EIDOLON-FILM, Nivra (docs/notes/eidolon-film-nivra.md): the Rime Wyrm's chain as three short films, shot in Blender on the owner's
paintings with the shared stage (`../stage.py`) and Nivra's own ice (`ice.py`). Her films are cold, slow and hushed: blue-white, long slow
glides that barely move, snow at every depth, breath fogging, ice that creaks, cracks and blooms; one sharp crack in each film and silence
round it. (Askel's are firelit, pushed in and shaken.)

Run (tools/eidolon-film/nivra/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/nivra/film.py <film> <out dir>
    film     nivra-prologue | nivra-trial | nivra-binding
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=8; RESUME=1, CHUNK=60 as the shared kit
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..'))
import bpy
from stage import (FPS, aim, box, camera, card_mat, clamp, ease, lerp, lerpv, light as _light, mesh_op, plane, render_frame, reset, seg, set_emit,
                   stone_mat, tick_volume, volume_box, volume_mat, wobble)
from ice import (BlueFire, Snow, breath, frost_floor_mat, glass_mat, ice_mat, mere_pearl, phial, rime_scale, shard, tick_breath,
                 tick_frost_floor, tick_ice, tick_pearl, tick_phial, tick_water, water_mat)
from art import art, size


def light(*a, spec=0.0, **k):
    """The shared `light`, but by default with no highlight of its own: on glossy ice a lamp's highlight reads as a second moon. Only
    the moon and the sky's sheen (`spec`) are mirrored by the ice."""
    ob = _light(*a, **k)
    ob.data.specular_factor = spec
    return ob

FILM, OUT = sys.argv[-2], sys.argv[-1]
COLD_SKY = (0.004, 0.008, 0.016)


def cold(world_colour=COLD_SKY, fog=0.004, fog_colour=(0.6, 0.7, 0.85), fog_aniso=0.5):
    """A shot's empty scene, Nivra's way: the shared `reset` (EEVEE, AgX, a dark world, an even fog), then ray tracing on, so the ice
    mirrors the sky and the shards bend the light through them like the glass they are."""
    # (the even fog thinner than the shots ask: a thick one draws a grid in the sky at few samples)
    sc = reset(world_colour=world_colour, fog=fog * 0.5, fog_colour=fog_colour, fog_aniso=fog_aniso)
    ee = sc.eevee
    ee.use_raytracing = os.environ.get('RT', '1') == '1'
    ee.ray_tracing_method = 'SCREEN'
    ee.ray_tracing_options.resolution_scale = '2'
    ee.ray_tracing_options.screen_trace_quality = 0.5
    ee.use_shadows = True
    # (finer, steadier fog and breath: the shared coarse tiles draw a grid of dots in a breath at few samples)
    ee.volumetric_tile_size = os.environ.get('VTILE', '4')
    ee.volumetric_samples = int(os.environ.get('VSAMPLES', '64'))
    return sc


def backdrop(name, key, w, loc, emit=0.45, tint=(1, 1, 1)):
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    ob = plane(name, w, w * ih / iw, m)
    ob.location = loc
    # (the far painting is the sky, not a wall: it must not shade the ice from a low moon behind it)
    ob.visible_shadow = False
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0):
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.6)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def flat(name, mat, w, d, loc):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = loc
    return ob


def glide(t, secs):
    """Nivra's camera: a slow, even glide with the softest start and stop, never a push (a long breath out)."""
    k = clamp(t / secs)
    return k * k * (3 - 2 * k) * 0.25 + k * 0.75


def moon(loc=(-14, -10, 22), energy=7.0, colour=(0.62, 0.78, 1.0)):
    """The cold key: a moon low over the ice, raking (a sun light: parallel, sharp, blue-white)."""
    sun = bpy.data.lights.new('moon', 'SUN')
    sun.energy = energy
    sun.color = colour
    sun.angle = math.radians(1.2)
    ob = bpy.data.objects.new('moon', sun)
    bpy.context.scene.collection.objects.link(ob)
    from mathutils import Vector
    d = Vector((0, 0, 0)) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


# ======================================================================================================================================
# The prologue: "Under the Mere". Snow on the Rookery's road in spring; the frozen mere at night, where the hunter's pack ran from; under
# the ice, the long pale shape coiled; the ice cracks once.
# ======================================================================================================================================

def road(t, sc):
    """Prologue 1 (5.5 s): snow on the Rookery's road, in spring. The snowy road up to the keep, its torches the only warmth; snow falling
    at every depth, thick near the lens; the camera drifting down and on, very slowly, as if settling."""
    cold(world_colour=COLD_SKY, fog=0.012, fog_colour=(0.6, 0.7, 0.85), fog_aniso=0.5)
    backdrop('road', 'nivra-road', 36, (0, 30, 6.0), emit=0.6, tint=(0.82, 0.9, 1.08))
    moon(energy=4.0)
    near = Snow('snear', 90, (-3, -2.5, -4.5), (3, 3, 4), size=0.03, speed=0.5, wind=(0.25, 0.05), seed=1, strength=1.2)
    mid = Snow('smid', 160, (-8, 3, -4.5), (8, 16, 8), size=0.035, speed=0.6, wind=(0.3, 0.0), seed=2, strength=1.6)
    haze = volume_box('haze', (30, 30, 3), (0, 16, -3.4), volume_mat('haze', 'fog', density=0.08, colour=(0.75, 0.82, 0.95), scale=1.0, rise=0.02))
    cam = camera(lens=24, fstop=2.0, focus=14)

    def at(t):
        k = glide(t, 5.5)
        aim(cam, lerpv((0.6, -9.0, 4.0), (0.2, -5.5, 1.5), k), lerpv((0.0, 30, 5.0), (0.0, 30, 3.0), k))
        near.update(t)
        mid.update(t)
        tick_volume(haze.data.materials[0], t, rise=0.0, drift=(0.05, 0.0))
    return at, 5.5


def mere(t, sc):
    """Prologue 2 (5 s): the frozen mere at night, where the pack ran from. Black ice out to the far mountains, old plates and seams in it
    catching the moon; mist lying on it; the camera gliding low and sideways over the ice, the hunter's words over it."""
    # (no even fog here: a world fog under a low moon leaves the ice unlit; the mist lying on the ice is the air)
    cold(world_colour=COLD_SKY, fog=0.0)
    backdrop('far', 'nivra-peaks', 80, (0, 60, 14), emit=0.5, tint=(0.7, 0.82, 1.05))
    # (the ice solid and glassy here, a dark mirror: the shore, the peaks and the shards stand in it upside down)
    icem = ice_mat('ice', scale=0.5, alpha=1.0, tint=(0.07, 0.13, 0.22), dust=0.4, size=(120, 120), px=4096)
    ice = flat('ice', icem, 120, 120, (0, 30, -4.5))
    tick_ice(icem, crack=0.0, frost=0.0)
    moon(loc=(-20, 40, 14), energy=6.0)
    # (the sky low over the far shore, caught as a long sheen across the ice)
    light('sheen', kind='AREA', loc=(0, 55, 0), energy=2500, colour=(0.55, 0.7, 1.0), size=30, look=(0, 0, -4.5), volume=0.0, spec=1.0)
    # (old shards heaved up by the cold, standing in the ice the camera glides past)
    gm = glass_mat('shardm', frost=0.5, glow=0.15)
    for i, (x, y, hh, lx, ly) in enumerate([(-2.6, 5.5, 1.1, 0.25, -0.1), (-3.3, 6.6, 0.7, -0.2, 0.15), (-1.2, 11.0, 0.6, 0.1, 0.1),
                                             (2.9, 8.0, 1.5, -0.15, 0.2), (3.6, 9.2, 0.8, 0.3, -0.2), (1.4, 15.0, 1.2, -0.1, -0.1),
                                             (-4.5, 14.0, 1.6, 0.2, 0.1), (5.5, 16.0, 1.1, -0.2, 0.0)]):
        shard(f'sh{i}', (x, y, -4.55), h=hh, w=0.3, lean=(lx, ly), turn=i, seed=i + 3, mat=gm)
    snow = Snow('snow', 140, (-8, -2, -4.5), (8, 18, 5), size=0.03, speed=0.35, wind=(0.4, 0.0), seed=4, strength=1.4)
    cam = camera(lens=28, fstop=2.4, focus=10)

    def at(t):
        k = glide(t, 5.0)
        aim(cam, lerpv((-2.4, -3.0, -3.6), (2.0, -2.0, -3.5), k), lerpv((-1.0, 30, -1.8), (2.2, 30, -1.9), k))
        snow.update(t, density=0.8)
    return at, 5.0


def under(t, sc):
    """Prologue 3 (6 s): looking down through the ice. Under it, far down in the dark water, the long pale shape coiled, lit faintly from
    within; the camera sinks slowly towards it. Silence; then the ice cracks once, white lines racing out from the middle, and frost
    blooms across the cracks."""
    cold(world_colour=(0.002, 0.004, 0.009), fog=0.0)
    icem = ice_mat('ice', scale=0.9, alpha=0.38, tint=(0.06, 0.14, 0.26), size=(90, 90))
    ice = flat('ice', icem, 90, 90, (0, 0, 0))
    ice.rotation_euler = (0, 0, 0)
    wyrm, wm = figure('wyrm', 'nivra', 7.0, (0, 0, -7.5), emit=0.55)
    wyrm.rotation_euler = (math.radians(90), 0, math.radians(25))
    wyrm.location = (0.2, 0.0, -5.5)
    murk = volume_box('murk', (30, 30, 5), (0, 0, -3.0), volume_mat('murk', 'fog', density=0.35, colour=(0.2, 0.4, 0.7), scale=1.2, rise=0.02))
    glow = light('heart', loc=(0.3, 0.2, -4.6), energy=900, colour=(0.45, 0.75, 1.0), radius=1.5)
    top = light('sky', kind='AREA', loc=(0, 0, 8), energy=300, colour=(0.6, 0.75, 1.0), size=20, look=(0, 0, 0))
    snow = Snow('snow', 80, (-4, -4, 0.0), (4, 4, 8), size=0.03, speed=0.3, wind=(0.2, 0.1), seed=6, strength=1.2)
    cam = camera(lens=30, fstop=3.2, focus=9)

    def at(t):
        k = glide(t, 6.0)
        aim(cam, lerpv((0.0, -6.0, 9.0), (0.0, -3.2, 6.4), k), (0.2, 0.3, -4.5))
        cam.data.dof.focus_distance = lerp(9.5, 7.2, k)
        crack = seg(t, 2.6, 3.1)
        tick_ice(icem, crack=ease(crack) * 9.0, frost=ease(seg(t, 3.0, 6.0)) * 7.0, glow=lerp(16.0, 5.0, seg(t, 3.0, 4.5)))
        glow.data.energy = 900 * (0.6 + 0.4 * math.sin(t * 0.8)) * (1 + 1.5 * seg(t, 2.6, 3.4) * (1 - seg(t, 3.4, 6.0)))
        set_emit(wm, 0.4 + 0.35 * seg(t, 2.6, 4.0))
        tick_volume(murk.data.materials[0], t, rise=0.0, drift=(0.03, 0.02))
        snow.update(t, density=0.6)
    return at, 6.0


# ======================================================================================================================================
# The trial: "The Glass Mere". The mere again, its ice broken open in the middle and the water moving; Nivra rising out of it; her breath
# going out over the ice, and frost closing on everything.
# ======================================================================================================================================

def hole(t, sc):
    """Trial 1 (5 s): the Glass Mere at the blue hour, the ice broken open in its middle, black water moving in the hole, shards of ice
    standing round it; mist; the camera gliding low across the ice towards the hole, the near shards drifting past."""
    cold(world_colour=(0.006, 0.012, 0.024), fog=0.0)
    backdrop('far', 'nivra-peaks', 80, (0, 60, 13), emit=0.55, tint=(0.75, 0.85, 1.05))
    water = flat('water', water_mat('water'), 80, 80, (0, 30, -4.8))
    icem = ice_mat('ice', scale=0.6, centre=(0.0, -8.0), hole=3.0, alpha=0.8, size=(80, 80))
    ice = flat('ice', icem, 80, 80, (0, 22, -4.5))
    tick_ice(icem, crack=6.5, frost=3.0, glow=1.5)
    moon(loc=(18, 40, 10), energy=5.0)
    gm = glass_mat('shardm', frost=0.6, glow=0.2)
    rim = [(-3.2, 13.0, 1.6), (-2.4, 15.6, 2.3), (2.9, 12.6, 1.4), (3.4, 15.2, 2.0), (0.4, 17.0, 2.6), (-1.1, 11.6, 0.9), (1.5, 11.8, 1.0)]
    for i, (x, y, hh) in enumerate(rim):
        shard(f'r{i}', (x, y, -4.6), h=hh, w=0.38, lean=((y - 14) * -0.08, x * 0.07), turn=i * 1.3, seed=10 + i, mat=gm)
    for i, (x, y, hh) in enumerate([(-1.6, 1.5, 1.4), (1.9, 4.0, 1.1)]):
        shard(f'n{i}', (x, y, -4.6), h=hh, w=0.3, lean=(0.1, -x * 0.05), turn=i, seed=30 + i, mat=gm)
    under = light('under', loc=(0, 14.2, -5.4), energy=1200, colour=(0.35, 0.7, 1.0), radius=1.5)
    mist = volume_box('mist', (40, 40, 0.9), (0, 18, -4.2), volume_mat('mist', 'fog', density=0.25, colour=(0.8, 0.88, 1.0), scale=0.9, rise=0.01))
    snow = Snow('snow', 150, (-6, -2, -4.5), (6, 20, 5), size=0.03, speed=0.3, wind=(-0.3, 0.0), seed=7, strength=1.4)
    cam = camera(lens=26, fstop=2.0, focus=12)

    def at(t):
        k = glide(t, 5.0)
        aim(cam, lerpv((0.6, -4.0, -3.6), (0.1, 2.5, -3.7), k), lerpv((0.0, 14, -3.8), (0.0, 14, -3.4), k))
        cam.data.dof.focus_distance = lerp(15, 11, k)
        tick_water(water.data.materials[0], t, 0.5)
        under.data.energy = 1200 * (0.75 + 0.25 * math.sin(t * 1.1))
        tick_volume(mist.data.materials[0], t, rise=0.0, drift=(-0.06, 0.0))
        snow.update(t, density=0.7)
    return at, 5.0


def rises(t, sc):
    """Trial 2 (6 s): Nivra rises out of the hole, slowly, water sheeting off her into the black; her breath fogging white; the camera low on
    the ice, looking up, barely moving (it is she who moves). Her challenge."""
    cold(world_colour=(0.006, 0.012, 0.024), fog=0.012, fog_colour=(0.6, 0.72, 0.9), fog_aniso=0.6)
    backdrop('far', 'nivra-peaks', 80, (0, 60, 12), emit=0.45, tint=(0.7, 0.8, 1.0))
    water = flat('water', water_mat('water'), 80, 80, (0, 30, -4.8))
    icem = ice_mat('ice', scale=0.6, centre=(0.0, -2.0), hole=3.2, alpha=0.8, size=(60, 60))
    ice = flat('ice', icem, 60, 60, (0, 10, -4.5))
    tick_ice(icem, crack=8.0, frost=4.0, glow=1.2)
    moon(loc=(-14, 30, 8), energy=6.0)
    wyrm, wm = figure('wyrm', 'nivra', 10.0, (0.3, 8.0, -14.0), emit=0.45)
    gm = glass_mat('shardm', frost=0.6, glow=0.2)
    for i, (x, y, hh) in enumerate([(-3.4, 7.0, 1.8), (3.6, 7.4, 2.2), (-4.4, 9.5, 1.2), (4.6, 9.0, 1.4)]):
        shard(f'r{i}', (x, y, -4.6), h=hh, w=0.42, lean=(0.0, x * 0.06), turn=i * 1.7, seed=50 + i, mat=gm)
    key = light('key', kind='AREA', loc=(-5, 2, 4), energy=2200, colour=(0.7, 0.85, 1.0), size=6, look=(0.3, 8, 1))
    rimL = light('rim', loc=(3, 12, 6), energy=2500, colour=(0.45, 0.7, 1.0), radius=2)
    drips = Snow('drips', 90, (-2.6, 7.2, -4.8), (3.2, 8.8, 4), size=0.03, speed=1.8, wind=(0.0, 0.0), seed=9, strength=2.6, colour=(0.7, 0.88, 1.0))
    bre, brm = breath('breath', (2.4, 7.6, 2.6), size=(2.4, 1.4, 1.2), density=0.9)
    mist = volume_box('mist', (30, 30, 1.4), (0, 10, -3.9), volume_mat('mist', 'fog', density=0.3, colour=(0.8, 0.88, 1.0), scale=0.9, rise=0.01))
    snow = Snow('snow', 110, (-6, -2, -4.5), (6, 14, 8), size=0.03, speed=0.3, wind=(0.25, 0.0), seed=8, strength=1.3)
    cam = camera(lens=22, fstop=2.6, focus=9)

    def at(t):
        k = glide(t, 6.0)
        aim(cam, lerpv((-0.6, -2.5, -4.0), (-0.3, -1.8, -4.05), k), lerpv((0.3, 8, -1.5), (0.3, 8, 1.8), ease(seg(t, 0.5, 5.5))))
        up = ease(seg(t, 0.3, 4.6))
        wyrm.location.z = lerp(-14.0, -5.6, up) + 5.0
        set_emit(wm, 0.3 + 0.3 * up)
        drips.update(t, density=0.9 * (1 - seg(t, 3.5, 6.0)))
        tick_breath(bre, brm, t, period=3.0, phase=1.2 - 3.0, reach=1.0)
        bre.location.z = wyrm.location.z + 2.1
        tick_water(water.data.materials[0], t, 0.9)
        tick_volume(mist.data.materials[0], t, rise=0.0, drift=(0.05, 0.0))
        snow.update(t, density=0.6)
    return at, 6.0


def closes(t, sc):
    """Trial 3 (4.5 s): her breath goes out over the ice towards us, a white wall rolling low; frost races across the ice ahead of it and
    climbs the shards; the camera holds, then is swallowed in white. The answer, and one crack."""
    cold(world_colour=(0.006, 0.012, 0.024), fog=0.012, fog_colour=(0.6, 0.72, 0.9), fog_aniso=0.6)
    backdrop('far', 'nivra-peaks', 80, (0, 60, 12), emit=0.4, tint=(0.7, 0.8, 1.0))
    icem = ice_mat('ice', scale=0.6, centre=(0.0, 8.0), alpha=0.85, size=(60, 60))
    ice = flat('ice', icem, 60, 60, (0, 10, -4.5))
    moon(loc=(-14, 30, 8), energy=5.0)
    wyrm, wm = figure('wyrm', 'nivra', 10.0, (0.6, 14.0, -5.6), emit=0.4)
    gm = glass_mat('shardm', frost=0.9, glow=0.25)
    for i, (x, y, hh) in enumerate([(-1.6, 3.0, 1.2), (2.2, 5.0, 1.6), (-3.0, 7.0, 1.9)]):
        shard(f'n{i}', (x, y, -4.6), h=hh, w=0.35, lean=(0.05, x * 0.05), turn=i * 2.1, seed=70 + i, mat=gm)
    wall_m = volume_mat('wall', 'fog', density=4.0, colour=(0.9, 0.95, 1.0), scale=1.4, rise=0.0)
    wall = volume_box('wall', (18, 7, 4.5), (0, 16, -2.6), wall_m)
    light('wallglow', loc=(0, 10, 2), energy=2500, colour=(0.75, 0.88, 1.0), radius=3)
    key = light('key', kind='AREA', loc=(0, 6, 4), energy=1600, colour=(0.7, 0.85, 1.0), size=10, look=(0, 10, -4))
    snow = Snow('snow', 120, (-5, -2, -4.5), (5, 14, 5), size=0.03, speed=0.25, wind=(0.0, -0.9), seed=12, strength=1.4)
    cam = camera(lens=26, fstop=2.2, focus=6)

    def at(t):
        k = glide(t, 4.5)
        aim(cam, lerpv((0.0, -3.0, -3.7), (0.0, -2.6, -3.7), k), (0.2, 10, -2.6))
        roll = ease(seg(t, 0.2, 4.2))
        wall.location.y = lerp(16.0, -1.5, roll)
        tick_volume(wall_m, t, rise=0.0, drift=(0.0, 0.6))
        tick_ice(icem, crack=0.0, frost=lerp(0.0, 30.0, ease(seg(t, 0.0, 3.6))), glow=0.5)
        set_emit(wm, 0.4 * (1 - 0.6 * roll))
        snow.update(t, density=0.8)
    return at, 4.5


# ======================================================================================================================================
# The binding. The three pieces on the altar in the Rookery's sanctum; the phial unstopped and frost running out across the floor in a
# ring, every brazier guttering blue; the floor's ice cracking once and the wyrm bursting up through it, towering over the altar.
# ======================================================================================================================================

def altar_set(sc, tint=(0.8, 0.88, 1.05), emit=0.3):
    backdrop('sanctum', 'sanctum', 30, (0, 30, 8.0), emit=emit, tint=tint)
    stone = stone_mat('altar', (0.06, 0.06, 0.07), rough=0.5, bump=0.3)
    box('altar', (3.2, 1.6, 1.6), (0, 6, -3.7), stone)
    box('altarTop', (3.5, 1.85, 0.16), (0, 6, -2.82), stone_mat('altarTop', (0.08, 0.08, 0.09), rough=0.35, bump=0.2))
    box('step', (5.2, 3.2, 0.3), (0, 6, -4.35), stone)
    # (worn edges, not a box's: every block bevelled)
    for nm in ('altar', 'altarTop', 'step'):
        bv = bpy.data.objects[nm].modifiers.new('worn', 'BEVEL')
        bv.width = 0.06
        bv.segments = 3


def pieces(t, sc):
    """Binding 1 (5 s): the altar in the sanctum, the braziers still warm; on it the three pieces: the Rime Scale standing against a
    stand, the Mere-Pearl turning with its slow light, the phial of the Held Breath frosted from within. The camera glides slowly along
    them at the altar's height, its focus passing from one to the next."""
    cold(world_colour=(0.002, 0.003, 0.004), fog=0.01, fog_colour=(0.5, 0.55, 0.6))
    altar_set(sc, tint=(0.95, 0.95, 1.0), emit=0.28)
    floor = flat('floor', frost_floor_mat('floor'), 40, 40, (0, 10, -4.5))
    tick_frost_floor(floor.data.materials[0], 0.0)
    rime_scale('scale', (-0.9, 6.1, -2.4), r=0.4, turn=0.2, tilt=0.25)
    pearl, pm = mere_pearl('pearl', (0.05, 5.9, -2.47), r=0.22)
    ph, mist, mist_m, cork = phial('phial', (0.95, 5.95, -2.74), h=0.75, r=0.17)
    b1 = BlueFire('bL', (-3.4, 7.5, -2.6), seed=1)
    b2 = BlueFire('bR', (3.4, 7.5, -2.6), seed=2)
    for i, x in enumerate((-3.4, 3.4)):
        stem = mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'stem{i}', stone_mat(f'stem{i}', (0.05, 0.05, 0.05), rough=0.5, bump=0.2), vertices=12, radius=0.1, depth=1.9, location=(x, 7.5, -3.55))
    chill = light('cold', kind='AREA', loc=(0, 2.5, 1.5), energy=500, colour=(0.6, 0.78, 1.0), size=4, look=(0, 6, -2.5))
    mist_room = volume_box('mist', (16, 16, 1.6), (0, 8, -3.9), volume_mat('mistr', 'fog', density=0.1, colour=(0.6, 0.65, 0.7), scale=1.2, rise=0.02))
    cam = camera(lens=35, fstop=2.2, focus=5)

    def at(t):
        k = glide(t, 5.0)
        aim(cam, lerpv((-1.9, 0.6, -1.75), (1.7, 0.8, -1.8), k), lerpv((-0.35, 6.0, -2.45), (0.35, 6.0, -2.5), k))
        # (the focus walks the pieces: scale, pearl, phial)
        cam.data.dof.focus_distance = (cam.location - __import__('mathutils').Vector(lerpv((-0.95, 6.1, -2.2), (0.95, 5.95, -2.4), k))).length
        tick_pearl(pm, t)
        tick_phial(mist, mist_m, cork, -2.74, 0.75, t, 0.0)
        b1.update(t)
        b2.update(t + 0.7)
        tick_volume(mist_room.data.materials[0], t)
    return at, 5.0


def ring(t, sc):
    """Binding 2 (4.5 s): the cork drawn from the phial; the breath goes out of it, and frost runs out across the sanctum's floor in a
    ring, its bright edge racing away from the altar; the braziers gutter, and burn blue. The camera rises slowly, looking down, to show
    the whole ring."""
    cold(world_colour=(0.002, 0.003, 0.005), fog=0.01, fog_colour=(0.5, 0.6, 0.75))
    altar_set(sc, tint=(0.75, 0.85, 1.1), emit=0.25)
    floor = flat('floor', frost_floor_mat('floor'), 50, 50, (0, 6, -4.5))
    rime_scale('scale', (-0.9, 6.1, -2.4), r=0.4, turn=0.2, tilt=0.25)
    pearl, pm = mere_pearl('pearl', (0.05, 5.9, -2.47), r=0.22)
    ph, mist, mist_m, cork = phial('phial', (0.95, 5.95, -2.74), h=0.75, r=0.17)
    out_m = volume_mat('out', 'fog', density=0.8, colour=(0.85, 0.92, 1.0), scale=2.2, rise=0.0)
    out = volume_box('out', (1.0, 1.0, 0.8), (0.95, 5.95, -1.6), out_m)
    fires = [BlueFire(f'b{i}', (x, y, -2.6), seed=i) for i, (x, y) in enumerate([(-4.0, 3.0), (4.0, 3.0), (-4.5, 9.5), (4.5, 9.5)])]
    for i, (x, y) in enumerate([(-4.0, 3.0), (4.0, 3.0), (-4.5, 9.5), (4.5, 9.5)]):
        mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'stem{i}', stone_mat(f'stem{i}', (0.05, 0.05, 0.05), rough=0.5, bump=0.2), vertices=12, radius=0.1, depth=1.9, location=(x, y, -3.55))
    chill = light('cold', loc=(0, 6, 3), energy=0, colour=(0.55, 0.8, 1.0), radius=3)
    cam = camera(lens=24, fstop=4.0, focus=10)

    def at(t):
        k = glide(t, 4.5)
        aim(cam, lerpv((0.0, -1.5, 0.2), (0.0, 0.5, 5.4), k), lerpv((0.0, 6.0, -2.6), (0.0, 6.5, -4.2), k))
        cam.data.dof.focus_distance = (cam.location - __import__('mathutils').Vector((0, 6, -4.2))).length
        op = ease(seg(t, 0.2, 1.0))
        tick_phial(mist, mist_m, cork, -2.74, 0.75, t, op)
        out.scale = (1 + 4 * seg(t, 0.5, 2.5),) * 2 + (1 + 1.5 * seg(t, 0.5, 2.5),)
        out.location.z = -1.6 - 1.6 * seg(t, 0.6, 2.2)
        out_m.node_tree.nodes['thick'].inputs[1].default_value = 2.4 * seg(t, 0.4, 0.9) * (1 - seg(t, 2.2, 3.6))
        tick_volume(out_m, t, rise=0.0)
        r = ease(seg(t, 0.7, 4.2)) * 13.0
        tick_frost_floor(floor.data.materials[0], r)
        tick_pearl(pm, t, wake=1.0 + 2.0 * seg(t, 0.7, 2.0))
        for i, f in enumerate(fires):
            # (each brazier turns as the ring's edge reaches it)
            reach = math.dist((0, 6), (f.light.location.x, f.light.location.y))
            turn = seg(r, reach - 1.0, reach + 0.8)
            f.update(t + i * 0.5, blue=ease(turn), gutter=turn * (1 - turn) * 4)
        chill.data.energy = 1500 * seg(t, 1.0, 4.0)
    return at, 4.5


def wake(t, sc):
    """Binding 3 (6.5 s): the floor's new ice cracks once, sharply, and shards burst up round the altar; behind it the Rime Wyrm rises
    through the ice, towering, snow whirling up past her; cold light; the camera tilts slowly up from the altar to her."""
    cold(world_colour=(0.003, 0.005, 0.01), fog=0.012, fog_colour=(0.55, 0.7, 0.9), fog_aniso=0.5)
    altar_set(sc, tint=(0.6, 0.75, 1.1), emit=0.2)
    icem = ice_mat('floorice', scale=0.8, centre=(0.0, -8.0), alpha=0.92, tint=(0.18, 0.3, 0.45), size=(50, 50))
    floor = flat('floor', icem, 50, 50, (0, 8, -4.5))
    wyrm, wm = figure('wyrm', 'nivra', 12.0, (0.2, 9.5, -18.0), emit=0.5)
    gm = glass_mat('shardm', frost=0.7, glow=0.35)
    burst = []
    for i in range(9):
        a = math.radians(-70 + i * 140 / 8)
        x, y = math.sin(a) * (3.2 + (i % 3) * 0.6), 7.5 + math.cos(a) * 2.4
        burst.append((shard(f'b{i}', (x, y, -6.0), h=1.4 + (i % 4) * 0.5, w=0.36, lean=(math.cos(a) * -0.3, math.sin(a) * 0.3), turn=i, seed=90 + i, mat=gm), -6.0))
    fires = [BlueFire(f'f{i}', (x, y, -2.6), seed=i) for i, (x, y) in enumerate([(-4.2, 4.0), (4.2, 4.0)])]
    key = light('key', kind='AREA', loc=(-4, 2, 6), energy=2600, colour=(0.65, 0.82, 1.0), size=8, look=(0, 9, 2))
    back = light('back', loc=(0, 14, 4), energy=3500, colour=(0.4, 0.7, 1.0), radius=3)
    flash = light('flash', loc=(0, 5, -3.6), energy=0, colour=(0.85, 0.95, 1.0), radius=0.5)
    snow = Snow('snow', 180, (-6, 1, -4.5), (6, 14, 10), size=0.035, speed=0.3, wind=(0.1, 0.0), seed=14, strength=1.6)
    bre, brm = breath('breath', (2.2, 9.2, 4.0), size=(2.6, 1.4, 1.4), density=0.8)
    cam = camera(lens=22, fstop=2.8, focus=8)

    def at(t):
        crack = seg(t, 0.6, 1.0)
        tick_ice(icem, crack=ease(crack) * 16.0, frost=ease(seg(t, 1.0, 5.0)) * 10.0, glow=lerp(12.0, 3.0, seg(t, 1.0, 3.0)))
        flash.data.energy = 1200 * seg(t, 0.6, 0.66) * (1 - seg(t, 0.66, 1.1))
        for i, (ob, z0) in enumerate(burst):
            ob.location.z = lerp(z0, -4.7, ease(seg(t, 0.62 + i * 0.03, 1.3 + i * 0.03)))
        up = ease(seg(t, 1.2, 5.2))
        wyrm.location.z = lerp(-18.0, -5.0, up) + 6.0
        set_emit(wm, 0.35 + 0.35 * up)
        k = glide(t, 6.5)
        look_z = lerp(-2.6, 3.2, ease(seg(t, 1.4, 6.0)))
        aim(cam, lerpv((0.4, -2.2, -2.2), (0.2, -3.4, -1.6), k), (0.2, 8.0, look_z))
        cam.data.dof.focus_distance = lerp(8.4, 11.0, k)
        tick_breath(bre, brm, t, period=3.2, phase=-3.6, reach=1.2)
        bre.location.z = wyrm.location.z + 3.0
        for i, f in enumerate(fires):
            f.update(t + i, blue=1.0, gutter=0.2 * seg(t, 0.6, 1.4) * (1 - seg(t, 1.4, 3)))
        snow.update(t, density=0.8, swirl=0.6 * up, up=0.9 * seg(t, 1.0, 2.5) * (1 - seg(t, 2.5, 5)))
    return at, 6.5


SECONDS = {'road': 5.5, 'mere': 5.0, 'under': 6.0, 'hole': 5.0, 'rises': 6.0, 'closes': 4.5, 'pieces': 5.0, 'ring': 4.5, 'wake': 6.5}

FILMS = {
    'nivra-prologue': [road, mere, under],
    'nivra-trial': [hole, rises, closes],
    'nivra-binding': [pieces, ring, wake],
}


HALF_SAMPLES = {'mere', 'hole', 'rises', 'closes', 'wake'}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    start = 0
    chunk = int(os.environ.get('CHUNK', '0'))
    done = 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        todo = [i for i in range(n) if not ((only and start + i not in only) or (not only and i % step)) and not (os.environ.get('RESUME') and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not todo:
            start += n
            continue
        at, _ = shot(0, None)
        # (the shots that are ice and mist from edge to edge cost eight seconds a sample a frame on the software driver: they take half
        # the samples, and post.py's denoise over neighbouring frames makes up the difference; the slow glides hide it)
        if shot.__name__ in HALF_SAMPLES:
            bpy.context.scene.eevee.taa_render_samples = max(1, bpy.context.scene.eevee.taa_render_samples // 2)
        for i in todo:
            f = start + i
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
