"""EIDOLON-FILM-Vaelkhar (docs/notes/eidolon-film-vaelkhar.md): Vaelkhar's chain told as three short films, shot in Blender on the shared
kit (`../stage.py`) and his paintings. His own feel: shadow and majesty, void purple and black; darkness that swallows the light, violet
fire, a vast shape behind the fog, near-silence and then a deep sting. He is a guest come back for his things, so the words keep their wit.

Run (make.sh beside this does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/vaelkhar/films.py <film> <out dir>
    film     vaelkhar-prologue | vaelkhar-guestwing | vaelkhar-binding
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; RESUME=1 keeps the frames already rendered;
    CHUNK=60 stops after sixty frames (make.sh runs it again)
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(1, os.path.dirname(HERE))
import bpy
from stage import (FPS, Embers, aim, box, camera, clamp, ease, flicker, glow_mat, lerp, lerpv, light, mesh_op, plane, render_frame, reset,
                   seg, set_emit, stone_mat, tick_volume, volume_box, volume_mat, wobble, Fire)
from props import worn_metal, parent_all
from kit import (stone, VIOLET, VFire, Lancet, backdrop, black_scale, crack_wall_mat, crown_tine, cushion, door, door_frame, dust_floor_mat, eyes,
                 figure, floor, ledger_page, letter, niche, paper_mat, seal, set_glow, tick_crack, tint_mat, velvet_mat, wax_mat)

FILM, OUT = sys.argv[-2], sys.argv[-1]


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


# ======================================================================================================================================
# The prologue: "The Guest's Things". The Pact Gallery at night, five Eidolons in their alcoves, turned east; the sixth alcove, empty
# since the pacts broke; the Summoner before it as it cracks with violet light; through the crack, fog, and something vast moving in it.
# ======================================================================================================================================

GALLERY = [('askel', (1.0, 0.45, 0.12)), ('nivra', (0.45, 0.75, 1.0)), ('aurelan', (1.0, 0.82, 0.4)), ('voltara', (0.55, 0.65, 1.0)),
           ('gorm', (0.9, 0.6, 0.25))]
NICHE_GAP = 3.6


def gallery_set(crack_run=0.0, crack_open=0.0, figures=True):
    """The Pact Gallery: a long wall (facing -y at y 0) of six pointed alcoves along x, the five Eidolons' paintings standing in the
    first five, each lit in its own colour from above with a votive flame at its foot, and the sixth empty, its back wall the crack.
    Returns the crack's material, the sixth alcove's x, the alcoves' lights and their flames."""
    stone_ = stone('gal', (0.06, 0.054, 0.062), rough=0.65, bump=0.5)
    wall_m = stone('wall', (0.035, 0.032, 0.04), rough=0.8, bump=0.6)
    wall = plane('wall', 40, 14, wall_m)
    wall.location = (8, 0.02, 7)
    floor('floor', stone('flags', (0.022, 0.02, 0.026), rough=0.3, bump=0.3), w=40, d=20, y=-6, x=8)
    lights, flames = [], []
    for i in range(6):
        x = i * NICHE_GAP
        niche(f'n{i}', x, smat=stone_)
        if i < 5 and figures:
            key, col = GALLERY[i]
            figure(f'eid{i}', key, 2.9, (x, -0.3, 0.0), emit=0.3, face=math.radians(-12), tint=tuple(0.6 + 0.4 * c for c in col))
            lights.append(light(f'u{i}', kind='SPOT', loc=(x, -2.2, 4.6), energy=1600, colour=col, spot=42, look=(x, -0.3, 1.2), radius=0.2))
            flames.append(Fire(f'v{i}', (x - 1.05, -0.95, 0.0), w=0.14, h=0.3, cards=2, energy=25, seed=i * 1.9))
    cx = 5 * NICHE_GAP
    m = crack_wall_mat('crack', see_through=False)
    back = plane('crackwall', 2.6, 4.6, m)
    back.location = (cx, -0.02, 2.3)
    tick_crack(m, crack_run, crack_open)
    # (a cold, faint light along the gallery from the west, so the stone reads between the alcoves' lights)
    light('west', kind='AREA', loc=(-6, -5, 5), energy=700, colour=(0.5, 0.5, 0.8), size=6, look=(cx, 0, 1))
    return m, cx, lights, flames


def gallery(t, sc):
    """Prologue 1 (5 s): the Pact Gallery at night, seen along its wall: five alcoves receding east, an Eidolon in each in its own light;
    the camera trucks east past them, motes in their light drifting east (every one of them is looking that way), and comes to the sixth
    alcove, empty and dark, as a hairline of violet runs down its back wall."""
    reset(world_colour=(0.0008, 0.0006, 0.0012), fog=0.018, fog_colour=(0.5, 0.45, 0.6))
    cm, cx, lights, flames = gallery_set()
    motes = Embers('motes', 110, (-1.5, -2.5, 0.2), (cx + 1.0, -0.4, 4.0), size=0.012, colour=(0.85, 0.75, 1.0), strength=8, speed=0.12, seed=11)
    vio = light('vio', loc=(cx, -0.5, 2.0), energy=0, colour=(0.6, 0.25, 1.0), radius=0.4)
    cam = camera(lens=22, fstop=2.4, focus=6)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((-3.6, -4.2, 1.5), (cx - 5.2, -4.6, 1.6), k), lerpv((cx - 6, 0, 1.7), (cx, 0, 1.9), k))
        cam.data.dof.focus_distance = lerp(6.5, 7.0, k)
        tick_crack(cm, run=lerp(0.05, 1.0, seg(t, 2.4, 4.6)), open_=0.0, bright=lerp(3, 12, seg(t, 2.6, 5.0)), margin=0.006)
        vio.data.energy = 140 * seg(t, 3.0, 5.0)
        for i, l in enumerate(lights):
            flicker(l, t, 0.08, 0.4, i)
        for i, f in enumerate(flames):
            f.update(t + i * 0.7, rise=1.0)
        motes.update(t, density=0.9, wind=(1.4, 0.0))
    return at, 5.0


def alcove(t, sc):
    """Prologue 2 (5 s): the Summoner beside the sixth alcove, staff in hand, the last of the five's light behind her; the crack down its
    back wall runs open with violet light, which falls over her; the camera easing in. Near silence."""
    reset(world_colour=(0.0008, 0.0006, 0.0012), fog=0.022, fog_colour=(0.5, 0.42, 0.62))
    cm, cx, lights, flames = gallery_set()
    fig, fm = figure('summoner', 'summoner', 2.5, (cx + 1.05, -1.9, 0.0), emit=0.14, face=math.radians(-10))
    vio = light('vio', kind='AREA', loc=(cx, -0.4, 2.4), energy=0, colour=(0.6, 0.22, 1.0), size=1.0, look=(cx + 1.2, -3, 1.4))
    vio2 = light('vio2', loc=(cx, -0.6, 1.0), energy=0, colour=(0.55, 0.2, 1.0), radius=0.2)
    light('moon', kind='AREA', loc=(cx + 3, -6, 5), energy=120, colour=(0.55, 0.6, 0.9), size=4, look=(cx + 1.05, -1.9, 1.2))
    motes = Embers('motes', 60, (cx - 1.5, -3, 0.2), (cx + 2.5, -0.3, 4), size=0.01, colour=(0.8, 0.6, 1.0), strength=8, speed=0.15, seed=12)
    cam = camera(lens=30, fstop=2.0, focus=5)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, lerpv((cx + 1.2, -7.4, 1.5), (cx + 0.9, -5.6, 1.6), k), lerpv((cx + 0.4, 0, 2.0), (cx + 0.3, 0, 2.2), k))
        cam.data.dof.focus_distance = lerp(5.6, 3.8, k)
        opn = ease(seg(t, 1.2, 4.6))
        tick_crack(cm, run=1.0, open_=0.002 + 0.01 * opn, bright=lerp(6, 9, opn), margin=0.004 + 0.005 * opn)
        vio.data.energy = 30 + 420 * opn * (1 + 0.15 * wobble(t, 2, 0.6))
        vio2.data.energy = 20 + 200 * opn
        set_emit(fm, 0.14 + 0.1 * opn)
        tint_mat(fm, lerpv((0.85, 0.85, 0.95), (0.85, 0.72, 1.0), opn))
        for i, l in enumerate(lights):
            flicker(l, t, 0.08, 0.4, i)
        for i, f in enumerate(flames):
            f.update(t + i * 0.7, rise=1.0)
        motes.update(t, density=0.5 + 0.5 * opn, wind=(-0.2, 0.3))
    return at, 5.0


def shape(t, sc):
    """Prologue 3 (5.5 s): the camera pushes in to the crack, now a rift edged with violet fire; beyond it a fog lit violet from deep
    within, and something vast moves across it, right to left, a black shape against the glow, slows, and stops; two gold eyes open in
    the dark. Vaelkhar, the Dragon King."""
    reset(world_colour=(0.0006, 0.0003, 0.001), fog=0.002, fog_colour=(0.4, 0.2, 0.6))
    m = crack_wall_mat('crack', see_through=True)
    wall = plane('crackwall', 9, 14, m)
    wall.location = (0, 0, 4.5)
    floor('floor', stone('flags', (0.022, 0.02, 0.024), rough=0.35, bump=0.3), w=20, d=10, y=-4, z=-2.5)
    light('fill', kind='AREA', loc=(2, -6, 4), energy=200, colour=(0.5, 0.45, 0.8), size=4, look=(0, 0, 3))
    # (the rift's own light on the stone round it)
    lips = [light(f'lip{i}', loc=(0, -0.6, z), energy=0, colour=(0.5, 0.15, 1.0), radius=0.3) for i, z in enumerate((-0.5, 2.0, 4.5))]
    flames = [VFire(f'cf{i}', (0, -0.1, z), w=0.6, h=1.0, cards=2, energy=0, seed=i * 2.1) for i, z in enumerate([-1.8, -0.6, 0.6, 1.8, 3.0, 4.2, 5.4, 6.6])]
    # (beyond: a haze round him, and behind him a deep glowing fog he stands against)
    haze = volume_box('haze', (30, 14, 24), (0, 10, 5), volume_mat('haze', 'fog', density=0.05, colour=(0.4, 0.25, 0.6), scale=0.9, rise=0.03))
    glowfog = volume_box('glowfog', (40, 10, 30), (0, 26, 6), volume_mat('glowfog', 'fog', density=0.5, colour=(0.5, 0.3, 0.8), scale=0.7, rise=0.02))
    deep = light('deep', loc=(0, 28, 6), energy=0, colour=(0.55, 0.2, 1.0), radius=6)
    deep2 = light('deep2', loc=(-8, 27, 12), energy=0, colour=(0.4, 0.15, 0.9), radius=6)
    dragon, dm = figure('vaelkhar', 'vaelkhar', 18.0, (10, 16, -8.0), emit=0.04, tint=(0.25, 0.2, 0.35))
    em, _ = eyes('eyes', dragon, 'vaelkhar', strength=0.0, r=0.006)
    cam = camera(lens=26, fstop=2.8, focus=6)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, (0.1, lerp(-9.0, -4.2, k), lerp(1.2, 1.8, k)), (0, 10, lerp(2.4, 4.6, k)))
        cam.data.dof.focus_distance = lerp(9.0, 4.2, k)
        opn = 0.015 + 0.075 * ease(seg(t, 0.0, 2.8))
        tick_crack(m, run=1.0, open_=opn, bright=8, margin=0.008)
        for l in lips:
            l.data.energy = 260 * (1 + 0.2 * wobble(t, l.location.z, 0.7))
        for i, f in enumerate(flames):
            f.update(t + i * 0.4, scale=0.4 + 0.7 * ease(seg(t, 0, 1.5)), rise=1.4)
            side = -1 if i % 2 else 1
            for ob in f.obs:
                ob.location.x = side * (opn * 9 + 0.12)
        mv = ease(seg(t, 0.0, 3.6))
        dragon.location.x = lerp(11.0, 0.4, mv)
        dragon.location.z = -8.0 + 18.0 / 2 + 0.4 * math.sin(t * 0.9)
        deep.data.energy = 60000 * (0.5 + 0.5 * seg(t, 0.3, 3.0)) * (1 + 0.1 * wobble(t, 3, 0.3))
        deep2.data.energy = 30000 * (0.5 + 0.5 * seg(t, 0.3, 3.0))
        set_glow(em, 200 * ease(seg(t, 3.6, 4.2)))
        tick_volume(haze.data.materials[0], t, drift=(0.1, 0))
        tick_volume(glowfog.data.materials[0], t, drift=(0.05, 0))
    return at, 5.5


# ======================================================================================================================================
# The Guest Wing: the keep's oldest wing, a corridor of shut doors, one perfectly straight line in its dust; the Chamberlain at the
# last door, who has not been told the guest checked out; the last door opening on a letter sealed in violet wax.
# ======================================================================================================================================

CORRIDOR_END = 22.0


def corridor(chamberlain=True, door_open=None):
    """The guest wing: a corridor along +y, 5 m wide and 7 tall, its walls lined with shut oak doors in stone frames, high windows on the
    left letting the moon in, a dusty floor with one clean line down it, and at its end the last door, double height, violet light
    leaking round its edges. Returns what the shots move."""
    wall = stone('wall', (0.05, 0.046, 0.05), rough=0.8, bump=0.7)
    frame = stone('frame', (0.07, 0.065, 0.068), rough=0.7, bump=0.5)
    import dressing as dr
    # (the floor dusty all over; the clean line runs down the rug)
    floor('floor', dust_floor_mat('dust', stripe=-1.0, dust=(0.16, 0.15, 0.14)), w=5.2, d=CORRIDOR_END + 6, y=CORRIDOR_END / 2 - 2)
    rug = floor('rug', dr.rug_mat('rug', stripe=0.6, half=0.75), w=1.5, d=CORRIDOR_END + 1.6, y=CORRIDOR_END / 2 - 1.0)
    rug.location.z = 0.006
    box('wallL', (0.4, CORRIDOR_END + 8, 8), (-2.7, CORRIDOR_END / 2, 4), wall)
    box('wallR', (0.4, CORRIDOR_END + 8, 8), (2.7, CORRIDOR_END / 2, 4), wall)
    box('ceil', (6, CORRIDOR_END + 8, 0.4), (0, CORRIDOR_END / 2, 7.2), wall)
    # (the end wall in three pieces round the last door's opening, 3.2 wide and 3.6 tall, so the room behind it can be seen once it opens)
    box('endwallL', (1.4, 0.4, 8), (-2.3, CORRIDOR_END + 0.4, 4), wall)
    box('endwallR', (1.4, 0.4, 8), (2.3, CORRIDOR_END + 0.4, 4), wall)
    box('endwallT', (3.2, 0.4, 4.4), (0, CORRIDOR_END + 0.4, 5.8), wall)
    wood = None
    iron = worn_metal('iron', (0.06, 0.058, 0.055), rough=0.55, grime=0.6)
    from kit import plank_mat
    wood = plank_mat('oak')
    fluted = dr.fluted_mat('fluted')
    gilt = worn_metal('gilt', (0.72, 0.5, 0.2), rough=0.35, grime=0.55)
    brass = worn_metal('brass', (0.6, 0.42, 0.18), rough=0.4, grime=0.5)
    panel = plank_mat('panel', colour=(0.06, 0.03, 0.018))
    paper = dr.wallpaper_mat('paper')
    doors_y = list(range(3, int(CORRIDOR_END) - 2, 5))
    pil_y = [y + 0.5 for y in range(0, int(CORRIDOR_END) + 1, 5)]
    P = dr.PORTRAITS
    dr.dress_wall('wl', -1, CORRIDOR_END + 1.0, -1.5, doors_y, pil_y, paper, panel, frame, gilt, panel, brass,
                  [(4.5, P[0]), (9.6, P[2]), (14.5, P[4]), (19.6, P[6])], [4.5, 14.5])
    dr.dress_wall('wr', 1, CORRIDOR_END + 1.0, -1.5, doors_y, pil_y, paper, panel, frame, gilt, panel, brass,
                  [(6.5, P[1]), (11.5, P[3]), (16.5, P[5])], [11.5])
    for i, y in enumerate(range(3, int(CORRIDOR_END) - 2, 5)):
        for side in (-1, 1):
            d = door(f'd{i}{side}', w=1.3, h=2.6, wood=wood, iron=iron)
            d.location = (side * 2.48, y + (0.65 if side < 0 else -0.65), 0)
            d.rotation_euler = (0, 0, math.radians(-90 if side < 0 else 90))
            dr.carved_frame(f'df{i}{side}', 1.3, 2.6, frame, fluted, (side * 2.5, y, 0), face=math.radians(-90 if side < 0 else 90))
    # (the ribs of the vault, every five metres)
    for i, y in enumerate(range(0, int(CORRIDOR_END) + 1, 5)):
        box(f'rib{i}', (5.2, 0.35, 0.5), (0, y + 0.5, 6.8), frame)
        box(f'pl{i}L', (0.3, 0.4, 7), (-2.45, y + 0.5, 3.5), frame)
        box(f'pl{i}R', (0.3, 0.4, 7), (2.45, y + 0.5, 3.5), frame)
    # (the last door, twice the others, its own frame, violet leaking round it)
    last = door('last', w=1.6, h=3.6, wood=wood, iron=iron)
    last.location = (-1.6, CORRIDOR_END + 0.15, 0)
    rest = door('last2', w=1.6, h=3.6, wood=wood, iron=iron)
    rest.location = (1.6, CORRIDOR_END + 0.15, 0)
    rest.rotation_euler = (0, 0, math.pi)
    rest.scale = (1, -1, 1)
    dr.carved_frame('lastF', 3.2, 3.6, frame, fluted, (0, CORRIDOR_END + 0.1, 0), gilt=gilt, crest=True)
    leak = glow_mat('leak', (0.6, 0.2, 1.0), 6.0)
    leaks = []
    for i, (sz, loc) in enumerate([((3.2, 0.05, 0.03), (0, CORRIDOR_END + 0.12, 0.02)), ((0.03, 0.05, 3.5), (-1.62, CORRIDOR_END + 0.12, 1.8)), ((0.03, 0.05, 3.5), (1.62, CORRIDOR_END + 0.12, 1.8)), ((0.025, 0.05, 3.5), (0, CORRIDOR_END + 0.12, 1.8))]):
        s = box(f'leak{i}', sz, loc, leak)
        s.visible_shadow = False
        leaks.append(s)
    # (the moon through the high windows on the left: cold shafts slanting down across the floor)
    moons = [light(f'moon{i}', kind='SPOT', loc=(-2.3, y, 6.6), energy=5000, colour=(0.55, 0.65, 1.0), spot=20, look=(1.4, y + 1.5, 0), radius=0.25) for i, y in enumerate(range(1, int(CORRIDOR_END) - 2, 5))]
    # (a cold fill from the vault, so the doors and the dust read between the shafts)
    for i, y in enumerate((4.0, 12.0, 19.0)):
        light(f'fill{i}', kind='AREA', loc=(0.5, y, 6.6), energy=220, colour=(0.5, 0.55, 0.85), size=3.5, look=(0, y, 0), shadow=False)
    # (sconces by the last door: two small warm flames, the only warmth in the wing)
    sconces = []
    for i, x in enumerate((-2.15, 2.15)):
        box(f'sc{i}', (0.14, 0.14, 0.3), (x, CORRIDOR_END - 1.0, 2.6), iron)
        sconces.append(Fire(f'sf{i}', (x, CORRIDOR_END - 1.05, 2.75), w=0.22, h=0.45, cards=2, energy=160, seed=i * 3.0))
    ch = None
    if chamberlain:
        ch = figure('chamberlain', 'chamberlain', 3.0, (1.25, CORRIDOR_END - 1.6, 0.0), emit=0.1, face=math.radians(-10))
    return dict(last=last, rest=rest, leak=leak, leaks=leaks, moons=moons, sconces=sconces, chamberlain=ch)


def wing(t, sc):
    """The Guest Wing 1 (5 s): the corridor of shut doors by moonlight, the camera low and gliding down the clean line in the dust towards
    the last door, dust hanging in the moon's shafts; at the far end a figure in rusted mail by the door."""
    reset(world_colour=(0.002, 0.0025, 0.004), fog=0.016, fog_colour=(0.55, 0.6, 0.75))
    c = corridor()
    dust = Embers('dust', 140, (-2.2, 0, 0.3), (2.2, 20, 6), size=0.008, colour=(0.75, 0.8, 0.95), strength=5, speed=0.04, seed=21)
    cam = camera(lens=22, fstop=2.8, focus=12)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, (0.0, lerp(-1.5, 9.0, k), lerp(0.5, 0.9, k)), (0, CORRIDOR_END, lerp(1.4, 1.9, k)))
        cam.data.dof.focus_distance = lerp(14, 10, k)
        for i, f in enumerate(c['sconces']):
            f.update(t + i)
        dust.update(t, density=0.9, wind=(0.05, 0.02))
    return at, 5.0


def chamberlain(t, sc):
    """The Guest Wing 2 (5 s): the Chamberlain at the last door, polishing nothing; the camera low and pushing in; then he shouts (the
    flames gutter, dust shakes down, the frame jolts): THE GUEST HAS NOT CHECKED OUT."""
    reset(world_colour=(0.002, 0.0025, 0.004), fog=0.012, fog_colour=(0.55, 0.6, 0.75))
    c = corridor()
    fig, fm = c['chamberlain']
    fig.location.x = 0.6
    fig.rotation_euler.z = 0
    key = light('key', kind='AREA', loc=(-1.5, CORRIDOR_END - 5, 2.4), energy=160, colour=(0.7, 0.75, 1.0), size=2, look=(0.6, CORRIDOR_END - 1.6, 1.6))
    warm = light('warm', loc=(2.0, CORRIDOR_END - 2.4, 2.8), energy=60, colour=(1.0, 0.6, 0.3), radius=0.2)
    fall = Embers('fall', 80, (-1.5, CORRIDOR_END - 4, 0.1), (2.5, CORRIDOR_END - 0.5, 6.5), size=0.009, colour=(0.75, 0.8, 0.95), strength=5, speed=0.05, seed=22)
    cam = camera(lens=24, fstop=2.0, focus=5)
    SHOUT = 2.4

    def at(t):
        k = ease(t / 5.0)
        jolt = seg(t, SHOUT, SHOUT + 0.15) * (1 - seg(t, SHOUT + 0.4, SHOUT + 1.6))
        s = shake(t, 0.05 * jolt)
        aim(cam, (0.1 + s[0], lerp(CORRIDOR_END - 8.0, CORRIDOR_END - 6.0, k), 0.8 + s[2]), (0.55, CORRIDOR_END - 1.6, lerp(1.9, 2.3, k)))
        cam.data.dof.focus_distance = (cam.location - fig.location).length
        gut = 1 - 0.7 * jolt
        for i, f in enumerate(c['sconces']):
            f.update(t * (1 + jolt) + i, scale=gut)
        set_emit(fm, 0.1 + 0.2 * jolt)
        warm.data.energy = 60 * gut
        set_glow(c['leak'], 6.0 + 14.0 * jolt)
        # (dust shaken down from the vault: it falls, so its time runs backwards and faster once he has shouted)
        fall.update(-t * (0.3 + 2.5 * seg(t, SHOUT, SHOUT + 0.5)), density=0.4 + 0.6 * seg(t, SHOUT, SHOUT + 0.3))
    return at, 5.0


def letter_shot(t, sc):
    """The Guest Wing 3 (4.5 s): the last door swings open on violet light; the camera moves through it to a velvet cushion on a plinth,
    and on it a letter sealed in violet wax: "To the Keep. Re: my things.\""""
    reset(world_colour=(0.002, 0.001, 0.004), fog=0.012, fog_colour=(0.55, 0.45, 0.7))
    c = corridor(chamberlain=False)
    pm = stone('plinth', (0.06, 0.055, 0.06), rough=0.6, bump=0.4)
    box('room', (8, 0.3, 8), (0, CORRIDOR_END + 6.5, 4), pm)
    box('roomL', (0.3, 6.5, 8), (-3.0, CORRIDOR_END + 3.4, 4), pm)
    box('roomR', (0.3, 6.5, 8), (3.0, CORRIDOR_END + 3.4, 4), pm)
    box('roomT', (6.5, 6.5, 0.3), (0, CORRIDOR_END + 3.4, 6.0), pm)
    floor('roomfloor', stone('rf', (0.03, 0.025, 0.035), rough=0.3, bump=0.2), w=8, d=6, y=CORRIDOR_END + 3.5, z=0.01)
    Y = CORRIDOR_END + 3.0
    import dressing as dr
    from kit import cushion_top, plank_mat
    # (the guest's room: papered, his own portrait on its far wall in a gilt frame, and the letter on a velvet-draped table)
    paper = dr.wallpaper_mat('roompaper')
    gilt = worn_metal('rgilt', (0.72, 0.5, 0.2), rough=0.35, grime=0.5)
    back = plane('roomback', 6.0, 6.0, paper)
    back.location = (0, CORRIDOR_END + 6.33, 3.0)
    for s_ in (-1, 1):
        sw = plane(f'roomside{s_}', 6.5, 6.0, paper)
        sw.location = (s_ * 2.83, CORRIDOR_END + 3.4, 3.0)
        sw.rotation_euler = (0, 0, math.radians(90 if s_ < 0 else -90))
    prep_key = 'vaelkhar-head'
    dr.portrait('guestPortrait', prep_key, 1.3, (0, CORRIDOR_END + 6.25, 2.9), 0.0, gilt, dust=(0.75, 0.72, 0.8))
    TH = 0.95
    tb = dr.draped_table('table', plank_mat('tw', colour=(0.07, 0.035, 0.02)), velvet_mat('drape', colour=(0.1, 0.012, 0.16)), gilt, r=0.45, h=TH)
    tb.location = (0, Y, 0)
    cu = cushion('cushion', velvet_mat('velvet'), w=0.6, d=0.46, h=0.1)
    cu.location = (0, Y, TH + 0.012)
    let = letter('letter', w=0.34, h=0.24)
    let.location = (0, Y - 0.02, TH + 0.012 + cushion_top(0.1) - 0.025)
    let.rotation_euler = (0, 0, math.radians(8))
    glow = light('within', loc=(0, Y + 1.6, 3.0), energy=0, colour=(0.6, 0.25, 1.0), radius=0.6)
    rimL = light('rimL', loc=(-1.6, Y + 1.0, 1.8), energy=0, colour=(0.55, 0.2, 1.0), radius=0.3)
    key = light('key', kind='SPOT', loc=(0.4, Y - 1.2, 3.4), energy=0, colour=(1.0, 0.88, 0.75), spot=25, look=(0, Y, 1.1), radius=0.1)
    light('portraitLight', kind='SPOT', loc=(0, CORRIDOR_END + 4.5, 5.2), energy=400, colour=(0.85, 0.7, 1.0), spot=30, look=(0, CORRIDOR_END + 6.25, 2.9), radius=0.1)
    motes = Embers('motes', 60, (-1.5, Y - 1.1, 0.5), (1.5, Y + 2, 3.5), size=0.008, colour=(0.85, 0.7, 1.0), strength=7, speed=0.08, seed=23)
    cam = camera(lens=26, fstop=2.0, focus=5)

    def at(t):
        op = ease(seg(t, 0.2, 2.0))
        c['last'].rotation_euler.z = math.radians(100) * op
        c['rest'].rotation_euler.z = math.pi - math.radians(100) * op
        k = ease(seg(t, 0.6, 4.5))
        aim(cam, lerpv((0, CORRIDOR_END - 4.5, 1.6), (0.3, Y - 2.0, 1.7), k), lerpv((0, CORRIDOR_END + 2, 1.6), (0, Y, 1.2), k))
        cam.data.dof.focus_distance = max(0.5, (cam.location - let.location).length)
        glow.data.energy = 900 * op
        rimL.data.energy = 300 * op
        key.data.energy = 900 * ease(seg(t, 1.0, 3.0))
        set_glow(c['leak'], 6.0 * (1 - op))
        for o in c['leaks']:
            o.hide_render = op > 0.04
        for i, f in enumerate(c['sconces']):
            f.update(t + i)
        motes.update(t, density=0.3 + 0.7 * op)
    return at, 4.5


# ======================================================================================================================================
# The binding: the five pieces on the altar in the dark sanctum; the windows going dark, one pane at a time; a ring of violet fire; and in
# the dark behind the altar, the Dragon King, revealed by it.
# ======================================================================================================================================

SHAFTS = []


def shafts_lit(lit):
    """The coloured shafts' strength, with the windows' light still lit (0 to 1)."""
    for sp in SHAFTS:
        sp.data.energy = sp['base'] * lit


def sanctum_set(windows=True):
    """The Rookery's sanctum at night for his binding: three tall lancet windows behind the altar (their panes alight with the night), the
    altar, a dark floor; the sanctum's painting far behind and very dim. Returns the windows and the altar's top."""
    reset(world_colour=(0.001, 0.0008, 0.0015), fog=0.02, fog_colour=(0.5, 0.45, 0.65))
    smat = stone('stone', (0.04, 0.036, 0.042), rough=0.7, bump=0.5)
    wall = plane('wall', 30, 16, stone('wall', (0.025, 0.022, 0.028), rough=0.85, bump=0.6))
    wall.location = (0, 7.0, 7)
    floor('floor', stone('floor', (0.018, 0.017, 0.022), rough=0.25, bump=0.3), w=30, d=24, y=0)
    wins = []
    from kit import JewelLancet, carved_altar, art as _art
    import dressing as dr
    gal = stone('gal', (0.06, 0.054, 0.062), rough=0.65, bump=0.5)
    if windows:
        for i, (x, w, hj, motif) in enumerate([(-3.7, 1.8, 4.6, 'summoner'), (0, 2.5, 5.6, 'vaelkhar'), (3.7, 1.8, 4.6, 'aurelan')]):
            wins.append(JewelLancet(f'win{i}', (x, 6.9, 1.6), w=w, hj=hj, smat=gal, motif=_art(motif), seed=i, strength=1.7))
    # (the altar carved, in the alcoves' stone)
    carved_altar('altar', gal, dr.fluted_mat('afluted', colour=(0.07, 0.063, 0.07)), worn_metal('agilt', (0.72, 0.5, 0.2), rough=0.35, grime=0.5), 'vaelkhar-head')
    # (the windows' light falling in coloured shafts across the altar: violet, crimson, gold and blue, dimming as the panes go out)
    from kit import JEWELS
    shafts = []
    for i, (x, w, hj, _) in enumerate([(-3.7, 1.8, 4.6, 0), (0, 2.5, 5.6, 0), (3.7, 1.8, 4.6, 0)]):
        for j, dx in enumerate((-0.45, 0.0, 0.45)):
            col = [JEWELS[0], JEWELS[1], JEWELS[2], JEWELS[3]][(i + j) % 4]
            sp = light(f'shaft{i}{j}', kind='SPOT', loc=(x + dx * w, 7.3, 1.6 + hj * 0.8), energy=1400, colour=tuple(min(1.0, c * 1.3 + 0.05) for c in col),
                       spot=14, look=(x * 0.35 + dx * 1.5, -0.2, 1.0), radius=0.15)
            shafts.append(sp)
    SHAFTS[:] = shafts
    return wins, 1.16


def altar_things(top):
    """The five pieces on the altar: the Black Scale, the Unanswered Letter, the Crown-Tine, the Violet Seal and the Open Ledger's page.
    Returns the materials that glow (the scale's cracks and the wax)."""
    scale, sm = black_scale('scale', size_=0.42)
    scale.location = (-1.05, 0.15, top + 0.02)
    scale.rotation_euler = (math.radians(-8), 0, math.radians(20))
    wax = wax_mat('wax', glow=0.8)
    lt = letter('letter', w=0.5, h=0.34, wax=wax)
    lt.location = (-0.25, -0.35, top)
    lt.rotation_euler = (0, 0, math.radians(-10))
    gold = worn_metal('gold', (0.85, 0.6, 0.22), rough=0.3, grime=0.35)
    tine = crown_tine('tine', gold, h=0.62)
    tine.location = (0.45, 0.2, top + 0.06)
    tine.rotation_euler = (0, math.radians(78), math.radians(-25))
    s = seal('violetSeal', wax, r=0.12)
    s.location = (1.15, -0.35, top)
    page = ledger_page('ledger', w=0.46, h=0.6)
    page.location = (1.0, 0.25, top + 0.01)
    page.rotation_euler = (0, 0, math.radians(14))
    return sm, wax


def pieces(t, sc):
    """The binding 1 (6 s): the altar in the dark, the five pieces on it, candle flames at its corners; behind it the three windows full of
    the night, and they begin to go dark, one pane at a time, from the top; the camera circling slowly in."""
    wins, top = sanctum_set()
    sm, wax = altar_things(top)
    candles = [Fire(f'c{i}', (x, y, top), w=0.16, h=0.36, cards=2, energy=45, seed=i * 2.0) for i, (x, y) in enumerate([(-1.6, -0.8), (1.6, -0.8), (-1.6, 0.8), (1.6, 0.8)])]
    light('front', kind='AREA', loc=(0, -4.0, 2.4), energy=90, colour=(0.75, 0.65, 1.0), size=3.0, look=(0, 0, 1.0))
    motes = Embers('motes', 50, (-3, -1.5, 0.5), (3, 6, 6), size=0.008, colour=(0.8, 0.8, 1.0), strength=5, speed=0.08, seed=31)
    cam = camera(lens=24, fstop=2.0, focus=5)

    def at(t):
        k = ease(t / 6.0)
        a = math.radians(lerp(-18, 8, k))
        r = lerp(8.0, 4.8, k)
        # (it opens on the windows' pointed heads and the figures in their glass, and tilts down to the altar as the panes go out)
        tilt = ease(seg(t, 0.4, 4.2))
        aim(cam, (math.sin(a) * r, -math.cos(a) * r, lerp(2.2, 2.5, k)), (0, lerp(4.0, 0.4, tilt), lerp(6.8, 1.5, tilt)))
        cam.data.dof.focus_distance = lerp(r + 6.0, r, tilt)
        dark = 0.62 * seg(t, 1.6, 6.0)
        lit = sum(w.update(dark, t) for w in wins) / len(wins)
        shafts_lit(lit)
        pulse = 0.5 + 0.5 * math.sin(t * 2.4)
        from stage import tick_cracks
        tick_cracks(sm, 1.0, reach=6.0, bright=4 + 5 * pulse)
        wax.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.5 + 0.6 * pulse
        for i, cnd in enumerate(candles):
            cnd.update(t + i * 0.3, rise=1.2)
        motes.update(t, density=0.7)
    return at, 6.0


def circle(t, sc):
    """The binding 2 (4.5 s): the last panes go out and the sanctum is black but for the candles; they go out too; a beat of nothing; then
    a ring of violet fire stands up round the altar on the floor, all at once, and the camera rises to show the whole crown of it."""
    wins, top = sanctum_set()
    sm, wax = altar_things(top)
    candles = [Fire(f'c{i}', (x, y, top), w=0.16, h=0.36, cards=2, energy=45, seed=i * 2.0) for i, (x, y) in enumerate([(-1.6, -0.8), (1.6, -0.8), (-1.6, 0.8), (1.6, 0.8)])]
    n = 32
    ring = []
    for i in range(n):
        a = i / n * math.tau
        # (the flames' heights rise and fall round the ring, so it reads as a crown's points)
        hh = 2.4 + 1.8 * (0.5 + 0.5 * math.cos(a * 6))
        near = max(0.0, -math.sin(a))
        f = VFire(f'r{i}', (math.cos(a) * 4.0, math.sin(a) * 4.0, 0.0), w=1.3, h=hh * (1 - 0.5 * near), cards=2, energy=0, seed=i * 1.7, face=-a + math.pi / 2)
        ring.append((a, f))
    glow = light('glow', kind='AREA', loc=(0, -1.5, 5.0), energy=0, colour=(0.6, 0.25, 1.0), size=8.0, look=(0, 0, 0))
    under = light('under', loc=(0, 0, 0.4), energy=0, colour=(0.55, 0.2, 1.0), radius=3.0)
    # (a faint violet underlight on the altar's front, so the beat of dark between the candles and the ring is never an empty screen)
    keep = light('keepLit', kind='AREA', loc=(0, -2.6, 0.5), energy=0, colour=(0.5, 0.2, 1.0), size=2.5, look=(0, 0, 0.9), shadow=False)
    emb = Embers('emb', 90, (-4.5, -4.5, 0), (4.5, 4.5, 5), size=0.015, colour=(0.7, 0.4, 1.0), strength=14, speed=0.6, seed=32)
    cam = camera(lens=20, fstop=3.2, focus=8)
    RING = 1.75

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (0, lerp(-6.5, -10.0, ease(seg(t, 1.6, 4.5))), lerp(2.4, 5.2, ease(seg(t, 1.6, 4.5)))), (0, 0.3, lerp(1.3, 0.8, ease(seg(t, 1.6, 4.5)))))
        cam.data.dof.focus_distance = cam.location.length
        dark = 0.62 + 0.38 * seg(t, 0.0, 1.0)
        shafts_lit(sum(w.update(dark, t) for w in wins) / len(wins))
        # (the candles out, one after another, before the ring)
        for i, cnd in enumerate(candles):
            out = seg(t, 0.9 + i * 0.13, 1.02 + i * 0.13)
            cnd.update(t + i * 0.3, scale=1 - out, rise=1.2)
        on = ease(seg(t, RING, RING + 0.5))
        for a, f in ring:
            f.update(t + a, scale=(0.25 + 0.75 * on) * (on > 0.001) * (1 + 0.15 * (1 - seg(t, RING + 0.4, RING + 1.3))), rise=2.4)
        glow.data.energy = 3000 * on * (1 + 0.12 * wobble(t, 4))
        keep.data.energy = 70 * seg(t, 0.6, 1.2) * (1 - on)
        under.data.energy = 2000 * on
        from stage import tick_cracks
        tick_cracks(sm, 1.0, reach=6.0, bright=2 + 10 * on)
        wax.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.3 + 1.5 * on
        emb.update(t, density=on, burst=0.5 * on * (1 - seg(t, RING + 0.5, RING + 1.6)))
    return at, 4.5


def king(t, sc):
    """The binding 3 (8 s): in the dark behind the altar, two gold eyes open, high up; then the ring of violet fire leans in towards him and
    he is lit from below, the Dragon King, wings spread, his crown of violet fire burning; the camera low, easing in and tilting up. The
    flames dim as he takes their light: the darkness is his."""
    wins, top = sanctum_set()
    sm, wax = altar_things(top)
    for w in wins:
        w.update(1.0, 0)
    shafts_lit(0.0)
    n = 32
    ring = []
    for i in range(n):
        a = i / n * math.tau
        hh = 2.4 + 1.8 * (0.5 + 0.5 * math.cos(a * 6))
        # (the near side of the ring kept lower, so it frames the altar rather than hides it)
        near = max(0.0, -math.sin(a))
        f = VFire(f'r{i}', (math.cos(a) * 4.0, math.sin(a) * 4.0, 0.0), w=1.3, h=hh * (1 - 0.45 * near), cards=2, energy=0, seed=i * 1.7, face=-a + math.pi / 2)
        ring.append((a, f))
    dragon, dm = figure('vaelkhar', 'vaelkhar', 11.0, (0, 5.4, -0.6), emit=0.0, tint=(0.6, 0.5, 0.75))
    em, _ = eyes('eyes', dragon, 'vaelkhar', strength=0.0, r=0.006)
    up = light('up', kind='AREA', loc=(0, 3.0, 0.3), energy=0, colour=(0.6, 0.25, 1.0), size=5.0, look=(0, 5.4, 6))
    rim = light('rim', kind='AREA', loc=(0, 9, 9), energy=0, colour=(0.5, 0.2, 1.0), size=8.0, look=(0, 5, 4))
    # (the altar's front in the ring's light, so it is not a black block before him)
    afront = light('afront', kind='AREA', loc=(0, -3.0, 1.6), energy=0, colour=(0.6, 0.35, 1.0), size=3.0, look=(0, 0, 0.8))
    smoke = volume_box('smoke', (14, 6, 12), (0, 5.0, 5), volume_mat('smoke', 'smoke', density=0.12, colour=(0.12, 0.08, 0.16), scale=1.2, rise=0.25))
    emb = Embers('emb', 110, (-4.5, -4.5, 0), (4.5, 6, 9), size=0.018, colour=(0.7, 0.4, 1.0), strength=14, speed=0.5, seed=33)
    cam = camera(lens=19, fstop=2.6, focus=9)

    def at(t):
        k = ease(t / 9.0)
        reveal = ease(seg(t, 1.6, 3.4))
        tilt = ease(seg(t, 1.2, 4.0))
        aim(cam, (0, lerp(-8.6, -6.6, k), lerp(1.2, 1.5, k)), (0, 5.4, lerp(2.4, 6.3, tilt)))
        cam.data.dof.focus_distance = 12.0
        set_glow(em, 120 * ease(seg(t, 0.4, 1.0)))
        # (the ring burns low at first, then leans and flares as it lights him, then sinks back: the darkness is his)
        fl = (0.85 + 0.3 * reveal) * (1 - 0.3 * seg(t, 4.5, 8.0))
        for a, f in ring:
            f.update(t + a, scale=fl, rise=2.0 + 1.5 * reveal)
            for ob in f.obs:
                ob.rotation_euler.x = math.radians(-14 * reveal) * (1 if math.sin(a) > 0 else 0.5)
        up.data.energy = 5000 * reveal * (1 + 0.1 * wobble(t, 5))
        rim.data.energy = 3500 * reveal
        afront.data.energy = 40 + 200 * reveal
        set_emit(dm, 0.02 + 0.32 * reveal)
        tint_mat(dm, lerpv((0.35, 0.3, 0.45), (0.85, 0.8, 0.95), reveal))
        from stage import tick_cracks
        tick_cracks(sm, 1.0, reach=6.0, bright=4 + 6 * reveal)
        tick_volume(smoke.data.materials[0], t)
        emb.update(t, density=0.4 + 0.6 * reveal, burst=0.2 * reveal)
    return at, 9.0


SECONDS = {'gallery': 5.0, 'alcove': 5.0, 'shape': 5.5, 'wing': 5.0, 'chamberlain': 5.0, 'letter_shot': 4.5, 'pieces': 6.0, 'circle': 4.5, 'king': 9.0}

FILMS = {
    'vaelkhar-prologue': [gallery, alcove, shape],
    'vaelkhar-guestwing': [wing, chamberlain, letter_shot],
    'vaelkhar-binding': [pieces, circle, king],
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
        want = lambda f, i: not ((only and f not in only) or (not only and i % step)) and not (resume and os.path.exists(os.path.join(out, f'f{f:04d}.png')))
        if not any(want(start + i, i) for i in range(n)):
            start += n
            continue
        at, _ = shot(0, None)
        for i in range(n):
            f = start + i
            if not want(f, i):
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
