"""EIDOLON-FILM-Gorm (docs/notes/eidolon-film-gorm.md): Gorm's chain, the Quarry Titan's, told as three short films, shot in Blender on
the shared stage (`../stage.py`) and Gorm's own (`gstage.py`). Stone: heavy, earthy and a little funny. Low cameras, warm torchlight,
dust and falling grit, quakes that shake the frame, slow massive movement; Duchess, the goat of consequence, gets one deadpan beat and
Gorm himself is vast and grave.

Run (gorm/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/eidolon-film/gorm/gfilm.py <film> <out dir>
    film     gorm-prologue | gorm-trial | gorm-binding
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=; RESUME=1; CHUNK=60 (see ../film.py)
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
from stage import (FPS, Embers, Fire, aim, glow_mat, camera, clamp, crack_mat, ease, flicker, light, lerp, lerpv, metal_mat, plane, render_frame,
                   reset, seg, tick_cracks, tick_volume, volume_box, volume_mat, wobble)
from gstage import (Grit, Motes, block, boulder, carved_text, dust_burst_mat, ember_seam_mat, flagstones, kindle, molten_card, painted,
                    quake, rock_mat, seam_glow, set_thick, torch, wall, quarry_mat, kindle_cracks, hewn, rubble, quarry_face, carve,
                    text_mesh, carved_altar)

FILM, OUT = sys.argv[-2], sys.argv[-1]

# The palette: stone grey, moss green, ember orange; the torches warm, the world's air a dusty umber.
TORCH = (1.0, 0.52, 0.2)
EMBER = (1.0, 0.36, 0.05)
DUST = (0.36, 0.3, 0.24)


def ground(name, mat, w=60, d=80, z=0.0, y=20):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def shaken(cam, t, loc, look, hits, amount=1.0, roll=0.0):
    """The camera at `loc` looking at `look`, shaken by the quake's `hits`."""
    dx, dz, r = quake(t, hits, amount)
    aim(cam, (loc[0] + dx * 0.12, loc[1], loc[2] + dz * 0.12), (look[0] + dx * 0.05, look[1], look[2] + dz * 0.05), roll + r)


def show(ob, on):
    ob.scale = (1, 1, 1) if on else (0, 0, 0)


# ======================================================================================================================================
# The prologue: "A Goat of Consequence". At dawn Duchess butts the round stone at the corner of the keep, as she has every dawn for a
# month; it knocks back. Under the keep, in the hill's roots, the dust comes down; and the hill opens its eyes.
# ======================================================================================================================================

def knock(t, sc):
    """Prologue 1 (6.5 s): the keep's foundation at dawn, from the grass: a wall of great dressed blocks, a torch guttering on its bracket,
    the round knocking-stone at its foot. Duchess walks in, lowers her head and butts it; nothing; then the stone knocks back, the wall
    shrugs its dust, and she steps back and looks at it."""
    reset(world_colour=(0.012, 0.014, 0.02), fog=0.018, fog_colour=(0.55, 0.6, 0.7))
    painted('sky', 'gorm-ruins', 46, (-10, 40, 10.0), emit=0.7, tint=(0.8, 0.75, 0.95), alpha=False)
    grass = rock_mat('turf', (0.07, 0.08, 0.04), moss=1.0, moss_colour=(0.08, 0.12, 0.03), scale=1.2, bump=0.8, lichen=0)
    ground('turf', grass)
    keep = rock_mat('keepstone', (0.2, 0.18, 0.16), moss=0.7, scale=2.6, bump=1.6, lichen=0.5)
    # (the keep's corner: its face running off to the right, its side turning away into the dawn; a buttress of bigger blocks at the
    # corner itself, where the stone sits)
    wall('w', 0.6, 12.0, 5.0, 0.0, 9, keep, course_h=0.95, depth=1.2, seed=1)
    for c in range(9):
        block(f'quoin{c}', (1.5 if c % 2 else 1.1, 1.3 if c % 2 else 1.6, 0.92), (0.55, 4.9 + (0.15 if c % 2 else 0), c * 0.95 + 0.475), keep, bevel=0.08)
    # (the hills beyond the corner, under the dawn: a few far boulders on the slope)
    for i, (x, y, r) in enumerate([(-7, 22, 2.4), (-12, 30, 3.0), (-4, 34, 2.0)]):
        boulder(f'far{i}', (x, y, 0.2), radius=r, mat=keep, seed=i + 9, squash=(1.4, 1, 0.5))
    # (the round knocking-stone, half sunk in the turf at the wall's foot, mossy on top)
    stone_m = rock_mat('knocker', (0.26, 0.24, 0.22), moss=0.5, scale=2.4, bump=0.5)
    stone = boulder('stone', (0.95, 3.65, 0.32), radius=0.62, mat=stone_m, squash=(1, 0.95, 0.82), rough=0.18, chips=0.55)
    for i, (x, y, r) in enumerate([(-2.6, 4.1, 0.34), (2.4, 4.3, 0.28), (-1.4, 4.4, 0.2), (3.6, 3.4, 0.4)]):
        boulder(f'pebble{i}', (x, y, r * 0.3), radius=r, mat=keep, seed=i + 3, squash=(1, 0.9, 0.6))
    walk_ob, walk_m = painted('dw', 'gorm-duchess-walk', 1.05, (-3.0, 3.35, 0.0), emit=0.22)
    stand_ob, stand_m = painted('ds', 'gorm-duchess-stand', 1.08, (-0.35, 3.35, 0.0), emit=0.22)
    butt_ob, butt_m = painted('db', 'gorm-duchess-butt', 0.8, (-0.35, 3.35, 0.0), emit=0.22)
    tr = torch('torch', (2.4, 4.25, 2.3), energy=900, seed=2.0)
    # (the dawn low on the left, grazing along the wall's face so every block's edge catches it; the sky's cold fill on the shadows)
    light('dawn', kind='SUN', loc=(0, 0, 10), energy=3.0, colour=(1.0, 0.72, 0.55), look=(10, 8, -1.2))
    light('fill', kind='AREA', loc=(-3, -2, 2.5), energy=160, colour=(0.6, 0.7, 1.0), size=5, look=(1, 4, 0.8))
    mist = volume_box('mist', (24, 16, 1.4), (0, 6, 0.5), volume_mat('mist', 'fog', density=0.12, colour=(0.65, 0.7, 0.8), scale=1.2, rise=0.03))
    grit = Grit('grit', 120, (-0.5, 4.0, 0.0), (5, 4.4, 8.4), size=0.045, seed=1)
    puff_m = dust_burst_mat('puff')
    puff = volume_box('puff', (4.0, 1.6, 2.2), (0.6, 4.0, 1.0), puff_m)
    motes = Motes('motes', 50, (-3, 1, 0.2), (4, 5, 3.5), size=0.01, seed=1)
    cam = camera(lens=26, fstop=1.6, focus=4.2)
    hits = [(4.55, 1.0), (4.95, 0.35)]

    def at(t):
        # (the camera low in the grass, easing along the wall to the stone)
        k = ease(seg(t, 0, 3.0))
        loc = lerpv((-2.0, -2.0, 0.32), (-1.3, -0.6, 0.38), k)
        look = lerpv((1.6, 6.5, 2.6), (0.6, 3.8, 0.95), k)
        shaken(cam, t, loc, look, hits, 1.0)
        cam.data.dof.focus_distance = lerp(6.6, 4.7, k)
        # (Duchess: walks in, lowers her head and butts; after the knock back she has hopped back a step and simply looks)
        walk = ease(seg(t, 1.4, 2.9))
        lunge = seg(t, 3.2, 3.42)
        recoil = ease(seg(t, 4.6, 4.9))
        show(walk_ob, t < 2.9)
        show(butt_ob, 2.9 <= t < 3.9)
        show(stand_ob, t >= 3.9)
        walk_ob.location = (lerp(-3.4, -0.5, walk), 3.35, 0.52 + abs(math.sin(walk * math.pi * 5)) * 0.03)
        bx = lerp(-0.55, -0.32, seg(t, 2.9, 3.2)) + 0.16 * math.sin(lunge * math.pi)
        butt_ob.location = (bx, 3.35, 0.4)
        hop = math.sin(recoil * math.pi) * 0.22
        stand_ob.location = (lerp(-0.42, -0.62, recoil), 3.35, 0.54 + hop)
        # (the stone: still at the butt; at the knock back it jumps, once, and settles)
        jolt = math.exp(-max(0.0, t - 4.55) * 9) * (t >= 4.55)
        stone.location = (0.95 - 0.06 * jolt, 3.65 + 0.06 * jolt, 0.32 + 0.16 * jolt)
        stone.rotation_euler = (0.1 * jolt, 0, -0.08 * jolt)
        grit.update(t, release=0.85 * clamp((t - 4.55) * 4) * (1 - 0.6 * seg(t, 5.6, 6.5)))
        set_thick(puff_m, 1.6 * math.exp(-max(0, t - 4.6) * 1.4) * (t >= 4.55) + 0.05)
        tick_volume(puff_m, t, rise=0.4)
        tick_volume(mist.data.materials[0], t)
        tr.update(t)
        motes.update(t, stir=0.6 * jolt)
    return at, 6.5


def roots(t, sc):
    """Prologue 2 (5 s): under the keep, in the hill's roots: a low cavern whose roof is the keep's foundation blocks, tree-roots hanging
    between them, torches on old masons' poles; the knock still ringing down, grit and dust streaming from the roof in the torchlight, and
    the camera creeping forward, low, under it all."""
    reset(world_colour=(0.002, 0.0018, 0.0015), fog=0.02, fog_colour=(0.6, 0.45, 0.3))
    painted('deep', 'gorm-cavern', 34, (0, 36, 4.0), emit=0.3, tint=(0.85, 0.55, 0.38), alpha=False)
    floor_m = rock_mat('floor', (0.06, 0.05, 0.04), moss=0.2, scale=1.4, bump=1.2)
    ground('floor', floor_m)
    roof = rock_mat('roof', (0.09, 0.08, 0.07), moss=0.0, scale=1.6, bump=0.8)
    for c in range(3):
        for i in range(9):
            y = 2.5 + i * 2.6
            x = -4 + c * 4 + (0.9 if i % 2 else 0)
            block(f'roof{c}_{i}', (3.6 + 0.4 * ((i + c) % 3), 2.3, 1.0), (x, y, 5.2 - 0.12 * ((i * 7 + c) % 3)), roof, bevel=0.08)
    rock = rock_mat('rock', (0.14, 0.12, 0.1), moss=0.15, scale=1.1, bump=1.0)
    for i in range(10):
        side = -1 if i % 2 else 1
        boulder(f'wall{i}', (side * (4.4 + (i % 3) * 0.8), 1.5 + i * 2.4, 1.2 + (i % 4) * 0.3), radius=1.6 + (i % 3) * 0.5, mat=rock, seed=i, squash=(1, 1.2, 1.4))
    for i in range(7):
        boulder(f'rub{i}', ((i - 3) * 1.2 + 0.3, 3 + i * 1.9, 0.1), radius=0.25 + 0.2 * ((i * 5) % 3), mat=rock, seed=i + 20, squash=(1, 1, 0.6))
    # (roots hanging from between the roof blocks: tapered curves of bark)
    bark = rock_mat('bark', (0.08, 0.05, 0.03), scale=6.0, bump=0.9, lichen=0)
    for i in range(9):
        cu = bpy.data.curves.new(f'root{i}', 'CURVE')
        cu.dimensions = '3D'
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(2)
        x, y = -3.2 + (i % 5) * 1.6, 3.0 + i * 2.1
        for j, bp in enumerate(sp.bezier_points):
            bp.co = (x + math.sin(i + j) * 0.3, y + j * 0.2, 4.8 - j * (1.0 + 0.4 * (i % 3)))
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
            bp.radius = 1.0 - j * 0.4
        cu.bevel_depth = 0.16
        cu.bevel_resolution = 3
        ob = bpy.data.objects.new(f'root{i}', cu)
        bpy.context.scene.collection.objects.link(ob)
        cu.materials.append(bark)
    torches = [torch(f't{i}', (x, y, 2.0), energy=650, seed=i * 1.7) for i, (x, y) in enumerate([(-2.6, 4.0), (2.8, 9.5), (-2.2, 15.0)])]
    wood = rock_mat('pole', (0.1, 0.07, 0.04), scale=8.0, bump=0.4, lichen=0)
    for i, (x, y) in enumerate([(-2.6, 4.0), (2.8, 9.5), (-2.2, 15.0)]):
        block(f'pole{i}', (0.14, 0.14, 2.0), (x, y + 0.1, 0.95), wood, bevel=0.02)
    deep_glow = light('below', kind='AREA', loc=(0, 24, 0.5), energy=2600, colour=EMBER, size=6, look=(0, 30, 0))
    grit = Grit('grit', 110, (-3.5, 2.0, 0.0), (3.5, 16, 4.6), size=0.03, seed=2, fall=6.0)
    motes = Motes('motes', 90, (-3.5, 0.5, 0.2), (3.5, 14, 4.4), size=0.012, seed=2)
    haze = volume_box('haze', (12, 26, 5), (0, 12, 2.4), volume_mat('haze', 'fog', density=0.1, colour=DUST, scale=1.2, rise=0.12))
    light('cool', kind='AREA', loc=(0, -3, 4.5), energy=90, colour=(0.55, 0.65, 0.9), size=6, look=(0, 6, 1))
    cam = camera(lens=21, fstop=2.2, focus=7)
    hits = [(0.3, 0.45), (2.6, 0.3)]

    def at(t):
        k = ease(t / 5.0)
        shaken(cam, t, (lerp(0.4, 0.1, k), lerp(-2.0, 2.2, k), lerp(0.55, 0.4, k)), (0, 14, lerp(2.6, 2.0, k)), hits, 1.0)
        for i, tc in enumerate(torches):
            tc.update(t + i)
        deep_glow.data.energy = 2600 * (0.8 + 0.25 * wobble(t, 3, 0.3))
        grit.update(t, release=0.9 - 0.4 * seg(t, 1.0, 4.5) + 0.3 * seg(t, 2.6, 3.0))
        motes.update(t)
        tick_volume(haze.data.materials[0], t)
    return at, 5.0


def wakes(t, sc):
    """Prologue 3 (6 s): deeper in, the cavern's far wall is a face. In the dark the eyes kindle first, then the seams of the stone catch
    like a forge going a long way down; the hill shakes twice and the dust comes down in sheets; the camera low and pushing in, tilting up
    at him."""
    reset(world_colour=(0.002, 0.0015, 0.001), fog=0.02, fog_colour=(0.55, 0.35, 0.2))
    face_m = molten_card('face', 'gorm-face', emit=0.02, tint=(0.8, 0.75, 0.7), alpha=False)
    face = plane('face', 9.5, 9.5, face_m)
    face.location = (0, 9.0, 4.4)
    # (his face is part of the cavern wall: rocks heaped round it, close to the lens)
    rock = rock_mat('rock', (0.12, 0.1, 0.085), moss=0.25, scale=1.2, bump=1.0)
    # (the brow of the cavern heaped over the card's top edge, and the rock wall behind it, so no edge of the painting shows)
    for i, (x, y, z, r) in enumerate([(-4.6, 7.0, 1.0, 2.4), (4.8, 7.2, 0.6, 2.6), (-5.2, 8.2, 6.0, 2.4), (5.4, 8.0, 6.4, 2.2), (-1.6, 3.4, -0.2, 1.1), (2.4, 2.6, -0.4, 1.3), (0.4, 1.4, -0.6, 0.8),
                                      (0.2, 8.3, 10.0, 2.6), (-3.4, 8.1, 9.4, 2.3), (3.6, 8.2, 9.6, 2.4), (-6.4, 8.6, 10.5, 2.6), (6.6, 8.6, 10.8, 2.6)]):
        boulder(f'heap{i}', (x, y, z), radius=r, mat=rock, seed=i + 40, squash=(1, 0.8, 1.0))
    back = plane('back', 40, 30, rock)
    back.location = (0, 9.4, 8.0)
    ground('floor', rock_mat('floor', (0.1, 0.08, 0.06), moss=0.1, scale=1.4, bump=0.9))
    eyes = light('eyes', kind='AREA', loc=(0, 6.2, 6.4), energy=0, colour=EMBER, size=3.0, look=(0, -2, 2))
    under = light('under', kind='AREA', loc=(0, 4.0, -0.2), energy=0, colour=EMBER, size=6.0, look=(0, 9, 4))
    tc = torch('torch', (-3.2, 3.0, 1.6), energy=420, seed=4.0)
    grit = Grit('grit', 150, (-4.5, 2.0, 0.0), (4.5, 8.0, 9.5), size=0.04, seed=3, fall=7.0)
    sheet = volume_box('sheet', (12, 6, 10), (0, 6.0, 4.5), dust_burst_mat('sheet', colour=(0.3, 0.25, 0.2)))
    motes = Motes('motes', 70, (-4, 1, 0.2), (4, 7, 7), size=0.014, colour=(1.0, 0.6, 0.3), strength=3.0, seed=3)
    emb = Embers('emb', 40, (-3, 4, -0.5), (3, 8, 6), size=0.02, colour=EMBER, strength=10, speed=0.4, seed=3)
    cam = camera(lens=24, fstop=1.8, focus=8)
    hits = [(2.0, 1.0), (3.7, 1.3)]

    def at(t):
        k = ease(t / 6.0)
        shaken(cam, t, (0.0, lerp(-3.6, -1.6, k), lerp(0.6, 1.0, k)), (0, 9, lerp(3.2, 5.0, ease(seg(t, 0.5, 5.5)))), hits, 1.1)
        cam.data.dof.focus_distance = 9.0 - cam.location.y
        eyes_k = ease(seg(t, 0.6, 1.8))
        seams = ease(seg(t, 2.0, 4.4))
        # (kept short of full: lit all the way the painting washes out and the face's stone is lost)
        kindle(face_m, 0.15 * eyes_k + 0.5 * seams, base=0.012 + 0.015 * seams)
        eyes.data.energy = 400 * eyes_k + 250 * seams
        under.data.energy = 650 * seams * (1 + 0.15 * wobble(t, 5))
        tc.update(t)
        dust = 0.0
        for at_, s in hits:
            if t >= at_:
                dust += s * math.exp(-(t - at_) * 1.1)
        set_thick(sheet.data.materials[0], 0.9 * dust)
        tick_volume(sheet.data.materials[0], t, rise=-0.3)
        grit.update(t, release=clamp(0.15 + 0.85 * dust))
        motes.update(t, stir=dust)
        emb.update(t, density=seams)
    return at, 6.0


# ======================================================================================================================================
# The trial: "The Old Quarry". The quarry a mile below the keep, cut in great steps, moss on every ledge; a part of the hillside stands
# up and turns round; and stone rises out of the floor to ask whether the party has the weight.
# ======================================================================================================================================

def terraces(name, side, mat, steps=6, y0=-4, y1=46, x0=1.9, rise=2.0, run=1.25):
    """One side of the quarry: great steps cut back into the hill, each a raw cut face of the hill's stone `rise` high (long uneven
    stretches, some proud and some shy, with the beds and the tool marks in them), set back `run` from the one below, its ledge a rough
    mossy shelf."""
    ledge = quarry_mat(name + '_ledge', (0.2, 0.19, 0.16), moss=0.85, scale=1.1, bump=1.2, marks=None)
    quarry_face(name, side, mat, steps=steps, y0=y0, y1=y1, x0=x0, rise=rise, run=run, seed=1 if side > 0 else 3, ledge_mat=ledge)


def quarry(t, sc):
    """The trial 1 (5.5 s): the Old Quarry at dusk, from its floor: grey walls cut in great steps on both sides, moss on every ledge,
    braziers on the ledges, rubble on the floor; the camera low, craning slowly forward and up between the walls."""
    reset(world_colour=(0.02, 0.012, 0.008), fog=0.012, fog_colour=(0.75, 0.48, 0.3))
    painted('sky', 'gorm-ruins', 70, (0, 64, 14.0), emit=0.32, tint=(0.95, 0.66, 0.52), alpha=False)
    q = quarry_mat('quarry', (0.23, 0.21, 0.19), moss=0.35, scale=1.3, bump=1.8, marks='Y')
    terraces('L', -1, q)
    terraces('R', 1, q)
    ground('floor', quarry_mat('qfloor', (0.16, 0.14, 0.12), moss=0.3, scale=0.8, bump=0.9, strata=0.3, cracks=0.25, marks=None))
    # (the floor strewn with what the quarrymen broke off: angular rubble, heaped at the walls' feet)
    rub = quarry_mat('rubble', (0.22, 0.2, 0.18), moss=0.2, scale=2.2, bump=1.0, strata=0.4, marks='DIAGONAL', world=False)
    rubble('r', 40, (-2.3, -1.0), (2.3, 34.0), rub, seed=1, big=0.8)
    rubble('rl', 34, (-2.9, -3.0), (-2.0, 34.0), rub, seed=2, big=1.1)
    rubble('rr', 34, (2.0, -3.0), (2.9, 34.0), rub, seed=3, big=1.1)
    fires = [torch(f'b{i}', (x, y, z), energy=1500, scale=1.6, seed=i * 2.3) for i, (x, y, z) in enumerate([(-3.6, 8, 2.4), (3.6, 14, 2.4), (-4.9, 20, 4.4), (4.9, 26, 4.4), (-3.6, 30, 2.4)])]
    light('dusk', kind='SUN', loc=(0, 0, 10), energy=2.6, colour=(1.0, 0.58, 0.38), look=(-6, 10, -3))
    haze = volume_box('haze', (20, 50, 3), (0, 24, 1.2), volume_mat('haze', 'fog', density=0.06, colour=(0.7, 0.55, 0.42), scale=0.9, rise=0.04))
    light('bounce', kind='AREA', loc=(0, 6, 9), energy=1600, colour=(1.0, 0.7, 0.5), size=14, look=(0, 14, 0))
    motes = Motes('motes', 70, (-4, 0, 0.3), (4, 14, 5), size=0.014, seed=4)
    cam = camera(lens=19, fstop=3.2, focus=14)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, (lerp(-1.4, 0.4, k), lerp(-5.0, 1.0, k), lerp(0.6, 1.9, k)), (lerp(2.5, 1.2, k), 26, lerp(6.5, 5.2, k)))
        for i, f in enumerate(fires):
            f.update(t + i)
        tick_volume(haze.data.materials[0], t)
        motes.update(t)
    return at, 5.5


def hillside(t, sc):
    """The trial 2 (5.5 s): the quarry's far end, where the steps climb into the hill. Each heavy step shakes the frame; a part of the
    hillside stands up behind the ridge, rubble sliding off its shoulders, his seams kindling, and he turns to look down at the party; the
    camera low, tilting up."""
    reset(world_colour=(0.016, 0.01, 0.007), fog=0.016, fog_colour=(0.7, 0.45, 0.3))
    painted('sky', 'gorm-ruins', 70, (0, 64, 14.0), emit=0.28, tint=(0.9, 0.6, 0.48), alpha=False)
    q = quarry_mat('quarry', (0.23, 0.21, 0.19), moss=0.35, scale=1.3, bump=1.8, marks='Y')
    terraces('L', -1, q, y0=-4, y1=30)
    terraces('R', 1, q, y0=-4, y1=30)
    ground('floor', quarry_mat('qfloor', (0.16, 0.14, 0.12), moss=0.3, scale=0.8, bump=0.9, strata=0.3, cracks=0.25, marks=None))
    gorm_m = molten_card('gorm', 'gorm-figure', emit=0.06, tint=(0.85, 0.8, 0.75))
    gorm = plane('gorm', 16.6, 16.0, gorm_m)
    gorm.location = (0, 22, -9)
    # (the ridge he rises behind: great boulders, and those that tumble off it towards the lens as he stands)
    rock = quarry_mat('ridge', (0.2, 0.18, 0.16), moss=0.55, scale=1.0, bump=1.2, marks=None)
    for i in range(9):
        r = 1.7 + (i % 3) * 0.4
        hewn(f'ridge{i}', (2.6 * r, 1.8 * r, 1.4 * r), ((i - 4) * 2.2, 18.5 + (i % 2) * 0.8, 0.6 + (i % 3) * 0.4), rock, seed=i + 60, rough=0.7 * r,
             cuts=6, facets=0.3, rot=(0, 0, 0.4 * i))
    fall_m = quarry_mat('fallm', (0.22, 0.2, 0.18), moss=0.3, scale=2.0, bump=1.0, world=False, marks=None)
    fallers = [hewn(f'fall{i}', ((1.0 + 0.5 * (i % 3)),) * 3, (0, 0, 0), fall_m, seed=i + 80, rough=0.35 + 0.15 * (i % 3), cuts=4, facets=0.25)
               for i in range(6)]
    rubble('hr', 18, (-2.4, 2.0), (2.4, 16.0), fall_m, seed=5, big=0.5)
    fires = [torch(f'b{i}', (x, y, z), energy=1300, scale=1.5, seed=i * 2.1) for i, (x, y, z) in enumerate([(-3.6, 10, 2.4), (3.6, 12, 2.4)])]
    rim = light('rim', kind='AREA', loc=(0, 30, 8), energy=0, colour=(1.0, 0.5, 0.25), size=10, look=(0, 18, 6))
    light('bounce', kind='AREA', loc=(0, 4, 8), energy=1400, colour=(1.0, 0.7, 0.5), size=12, look=(0, 12, 0))
    hot = light('hot', kind='AREA', loc=(0, 14, 3), energy=0, colour=EMBER, size=6, look=(0, 24, 9))
    dust = volume_box('dust', (22, 8, 9), (0, 18, 3.5), dust_burst_mat('dust'))
    grit = Grit('grit', 80, (-6, 16, 0), (6, 20, 12), size=0.06, seed=5, fall=8)
    cam = camera(lens=20, fstop=2.6, focus=16)
    hits = [(0.6, 0.6), (1.9, 0.9), (3.2, 1.2)]

    def at(t):
        k = ease(t / 5.5)
        shaken(cam, t, (0.0, lerp(-1.0, 1.0, k), 0.35), (0, 20, lerp(3.0, 9.5, ease(seg(t, 0.4, 4.8)))), hits, 1.1)
        cam.data.dof.focus_distance = 20 - cam.location.y
        stand = ease(seg(t, 0.4, 4.2))
        gorm.location.z = lerp(-9.0, 7.6, stand)
        seams = ease(seg(t, 1.8, 4.6))
        kindle(gorm_m, 0.95 * seams, base=0.05 + 0.08 * stand)
        rim.data.energy = 4000 * stand
        hot.data.energy = 1400 * seams
        for i, b in enumerate(fallers):
            # (each slides off the ridge as he rises, at its own moment, and bounces down the near side)
            start = 1.0 + i * 0.45
            u = max(0.0, t - start)
            x = (i - 2.5) * 2.4
            y = 18.0 - u * 3.2
            z = max(0.5, 3.4 + u * 1.5 - 4.9 * u * u)
            b.location = (x, y, z if t >= start else -20)
            b.rotation_euler = (-u * 3.0, u * 0.7, 0)
        d = 0.0
        for at_, s in hits:
            if t >= at_:
                d += s * math.exp(-(t - at_) * 0.9)
        set_thick(dust.data.materials[0], 0.7 * d)
        tick_volume(dust.data.materials[0], t, rise=0.2)
        grit.update(t, release=clamp(0.2 + d))
        for i, f in enumerate(fires):
            f.update(t + i)
    return at, 5.5


def pillars(t, sc):
    """The trial 3 (5 s): Rising Pillars: stone columns burst up out of the quarry floor one after another, each nearer the lens than the
    last, each with a thud and a cloud of dust; Gorm stands beyond them, his fist raised; the last one rises right before the lens."""
    reset(world_colour=(0.014, 0.009, 0.006), fog=0.018, fog_colour=(0.7, 0.45, 0.3))
    painted('sky', 'gorm-ruins', 70, (0, 64, 14.0), emit=0.22, tint=(0.85, 0.55, 0.45), alpha=False)
    q = quarry_mat('quarry', (0.23, 0.21, 0.19), moss=0.35, scale=1.3, bump=1.8, marks='Y')
    terraces('L', -1, q, y0=-4, y1=34)
    terraces('R', 1, q, y0=-4, y1=34)
    ground('floor', quarry_mat('qfloor', (0.16, 0.14, 0.12), moss=0.3, scale=0.8, bump=0.9, strata=0.3, cracks=0.25, marks=None))
    gorm_m = molten_card('gorm', 'gorm-figure', emit=0.08, tint=(0.85, 0.8, 0.75))
    gorm = plane('gorm', 17.3, 16.6, gorm_m)
    gorm.location = (0.6, 26, 8.0)
    kindle(gorm_m, 1.0, base=0.12)
    spots = [(-1.8, 15.0, 1.1), (2.2, 10.5, 1.0), (-1.2, 6.5, 0.9), (0.9, 3.2, 0.9)]
    cols, col_ms, falls = [], [], []
    for i, (x, y, r) in enumerate(spots):
        # (a column of the quarry's own stone torn up out of the floor: its beds standing out in steps, split and faceted, cracks through
        # it that run with fire as it heaves up, and grit and chips pouring off it)
        cm = quarry_mat(f'column{i}', (0.25, 0.22, 0.19), moss=0.25, scale=1.6, bump=1.8, strata=1.4, cracks=1.0, marks='DIAGONAL', ember=True,
                        world=False, crack_w=0.016)
        ob = hewn(f'col{i}', (2 * r, 2 * r, 12.0), (x, y, -6.0), cm, seed=i + 30, rough=0.55 * r, cuts=24, facets=0.35, strata=0.32,
                  rot=(0, 0, i * 0.5))
        cols.append(ob)
        col_ms.append(cm)
        falls.append(Grit(f'cgrit{i}', 36, (x - r, y - r, 0.0), (x + r, y + r, 4.0), size=0.06, seed=20 + i, fall=9))
    puffs = [volume_box(f'puff{i}', (r * 4, r * 4, 2.6), (x, y, 1.2), dust_burst_mat(f'puff{i}')) for i, (x, y, r) in enumerate(spots)]
    fires = [torch(f'b{i}', (x, y, z), energy=1300, scale=1.5, seed=i * 2.1) for i, (x, y, z) in enumerate([(-3.6, 9, 2.4), (3.6, 13, 2.4)])]
    rim = light('rim', kind='AREA', loc=(0, 34, 10), energy=4500, colour=(1.0, 0.5, 0.25), size=12, look=(0, 22, 6))
    light('bounce', kind='AREA', loc=(0, 4, 8), energy=1400, colour=(1.0, 0.7, 0.5), size=12, look=(0, 12, 0))
    light('hot', kind='AREA', loc=(0, 18, 3), energy=2200, colour=EMBER, size=6, look=(0, 26, 8))
    # (a low torchlight from the camera's side, so the near columns show their stone and are not black slabs)
    light('near', kind='AREA', loc=(-2.5, -1.5, 1.2), energy=900, colour=TORCH, size=3, look=(0, 6, 2))
    grit = Grit('grit', 90, (-5, 2, 0), (5, 16, 7), size=0.05, seed=6, fall=8)
    cam = camera(lens=21, fstop=2.4, focus=12)
    times = [0.5, 1.4, 2.3, 3.3]
    hits = [(a, 0.7 + 0.2 * i) for i, a in enumerate(times)]

    def at(t):
        k = ease(t / 5.0)
        shaken(cam, t, (0.2, lerp(-2.6, -2.0, k), 0.6), (0, 20, lerp(4.0, 5.0, k)), hits, 1.2)
        cam.data.dof.focus_distance = lerp(14, 6, seg(t, 2.4, 3.6))
        d_all = 0.0
        for i, (ob, p, a) in enumerate(zip(cols, puffs, times)):
            u = t - a
            up = 0.0 if u < 0 else min(1.0, 1 - math.exp(-u * 10)) * (1 + 0.06 * math.exp(-u * 5) * math.sin(u * 30))
            hgt = 3.4 + 1.4 * i
            ob.location.z = -6.0 + up * hgt
            # (fire in its cracks as it tears up, cooling to a glow; its grit pouring off its top while it rises and a little after)
            kindle_cracks(col_ms[i], (u >= 0) * (0.35 + 2.6 * math.exp(-max(0, u) * 1.6)))
            falls[i].hi.z = max(0.3, up * hgt)
            falls[i].update(t, release=0.0 if u < 0 else clamp(1.0 - max(0.0, u - 0.6) * 0.5))
            d = (u >= 0) * math.exp(-max(0, u) * 1.2)
            d_all += d
            set_thick(p.data.materials[0], 1.4 * d)
            tick_volume(p.data.materials[0], t, rise=0.5)
        grit.update(t, release=clamp(0.2 + 0.5 * d_all))
        gorm.location.z = 8.0 + 0.15 * math.sin(t * 0.8)
        for i, f in enumerate(fires):
            f.update(t + i)
    return at, 5.0


# ======================================================================================================================================
# The binding: "Bound". The flake, the mark and the stone on the altar; the Rookery's floor lifts the way a hill does, its seams running
# orange, every brazier nudged half a pace to the left; and the Quarry Titan gets up off the hill.
# ======================================================================================================================================

def iron_brazier(name, loc, energy=1200, seed=0.0):
    """A brazier on three legs: an iron bowl and the shared flame cards in it."""
    x, y, z = loc
    iron = metal_mat(name + '_iron', (0.05, 0.045, 0.04), rough=0.5)
    parts = []
    for i in range(3):
        a = i / 3 * math.tau
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.04, depth=1.0, location=(x + math.cos(a) * 0.22, y + math.sin(a) * 0.22, z + 0.5))
        leg = bpy.context.object
        leg.rotation_euler = (math.sin(a) * 0.2, -math.cos(a) * 0.2, 0)
        leg.data.materials.append(iron)
        parts.append(leg)
    bpy.ops.mesh.primitive_cone_add(vertices=18, radius1=0.18, radius2=0.42, depth=0.32, location=(x, y, z + 1.1))
    bowl = bpy.context.object
    bowl.data.materials.append(iron)
    parts.append(bowl)
    f = Fire(name + '_fire', (x, y, z + 1.2), w=0.8, h=1.3, energy=energy, seed=seed, colour=TORCH)
    return parts, f


def pieces(t, sc):
    """The binding 1 (5.5 s): the Rookery's altar, low and close, in torchlight: the Ember-Crack (a flake of quarry stone with one crack of
    fire through it, pulsing), the Mason's Mark (a dressed block with a great G cut in its face and "built this" under it) and the
    Knocking-Stone (round, mossy); the camera trucking slowly along them at the altar's height."""
    reset(world_colour=(0.004, 0.004, 0.003), fog=0.014, fog_colour=(0.55, 0.42, 0.3))
    painted('hall', 'gorm-sanctum', 30, (0, 26, 7.0), emit=0.14, tint=(0.75, 0.6, 0.45), alpha=False)
    floor = quarry_mat('flags', (0.2, 0.185, 0.17), scale=1.8, bump=0.9, strata=0.25, cracks=0.7, marks='DIAGONAL', world=False)
    flagstones('fl', 10, 1.4, 0.0, floor)
    granite = quarry_mat('altar', (0.19, 0.17, 0.15), moss=0.1, scale=1.6, bump=0.8, strata=0.2, cracks=0.4, marks=None, world=False)
    # (its motto cut but not lit here: this close to the lens, out of focus at the frame's foot, lit letters only blur)
    carved_altar('altar', (0, 0, 0.06), granite)
    # (the Ember-Crack: a flake of grey quarry stone, a crack of fire through it)
    flake_m = crack_mat('flake', colour=(0.2, 0.19, 0.18), scale=3.0, glow=EMBER, seam=0.04, rough=0.7)
    flake = boulder('flake', (-0.95, -0.05, 1.3), radius=0.34, mat=flake_m, seed=5, squash=(1.1, 0.8, 0.32), rough=0.15, chips=0.4)
    # (the Mason's Mark: a block of the quarry's stone, rough-cut, a great G cut deep in its face and "built this" under it, both lit from
    # inside like his seams)
    dressed = quarry_mat('dressed', (0.27, 0.25, 0.22), scale=3.0, bump=0.9, strata=0.35, cracks=0.3, marks='DIAGONAL', world=False)
    mark = hewn('mark', (0.8, 0.56, 0.6), (0.05, 0.05, 1.48), dressed, seed=7, rough=0.07, cuts=10, facets=0.45)
    face_y = 0.05 - 0.28
    carve(mark, text_mesh('Gcut', 'G', 0.4, (0.05, face_y, 1.55), extrude=0.09))
    carve(mark, text_mesh('bcut', 'built this', 0.11, (0.05, face_y, 1.29), extrude=0.035, face='im-fell-english-400-italic'))
    mark_glow = glow_mat('markglow', EMBER, 1.5)
    text_mesh('Glit', 'G', 0.4, (0.05, face_y + 0.075, 1.55), extrude=0.003, mat=mark_glow)
    text_mesh('blit', 'built this', 0.11, (0.05, face_y + 0.028, 1.29), extrude=0.002, face='im-fell-english-400-italic', mat=glow_mat('bglow', EMBER, 1.6))
    # (the Knocking-Stone: Duchess's own, round and mossy)
    knock_m = rock_mat('knocker', (0.26, 0.24, 0.22), moss=0.6, scale=2.4, bump=0.5)
    boulder('knocker', (1.05, 0.0, 1.43), radius=0.3, mat=knock_m, squash=(1, 0.95, 0.85), rough=0.18, chips=0.55)
    pulse_l = light('pulse', loc=(-0.95, -0.4, 1.5), energy=0, colour=EMBER, radius=0.2)
    torches = [torch(f't{i}', (x, y, 2.4), energy=900, seed=i * 1.9) for i, (x, y) in enumerate([(-2.8, 1.4), (2.9, 1.6)])]
    light('fill', kind='AREA', loc=(0, -3.5, 1.4), energy=60, colour=(1.0, 0.7, 0.45), size=3, look=(0, 0, 1.2))
    motes = Motes('motes', 60, (-2.5, -1.5, 0.8), (2.5, 2, 3), size=0.008, seed=5)
    cam = camera(lens=20, fstop=2.2, focus=3.0)

    def at(t):
        # (wide enough that each piece is whole in the frame: the flake and the Mark first, then the Mark and the Knocking-Stone)
        k = ease(t / 5.5)
        x = lerp(-0.45, 0.5, k)
        aim(cam, (x, -2.4, 1.7), (x * 0.95, 0.0, 1.36))
        cam.data.dof.focus_distance = 2.42
        mark_glow.node_tree.nodes['Emission'].inputs['Strength'].default_value = 1.3 + 0.9 * max(0.0, math.sin(t * 1.3 - 0.6)) ** 6
        pulse = max(0.0, math.sin(t * 1.3 - 0.6)) ** 6
        tick_cracks(flake_m, 1.0, reach=1.0, bright=4 + 10 * pulse)
        pulse_l.data.energy = 15 + 90 * pulse
        for i, tc in enumerate(torches):
            tc.update(t + i)
        motes.update(t)
    return at, 5.5


def lifts(t, sc):
    """The binding 2 (5 s): the Rookery's floor, wide and low: the flagstones lift ring by ring, quite slowly, the way a hill does, orange
    running along their seams; and every brazier is nudged half a pace to the left."""
    reset(world_colour=(0.004, 0.004, 0.003), fog=0.012, fog_colour=(0.55, 0.42, 0.3))
    painted('hall', 'gorm-sanctum', 34, (0, 28, 8.0), emit=0.12, tint=(0.75, 0.6, 0.45), alpha=False)
    floor = quarry_mat('flags', (0.2, 0.185, 0.17), scale=1.8, bump=0.9, strata=0.25, cracks=0.7, marks='DIAGONAL', world=False)
    seam_m = ember_seam_mat('seams')
    stones = flagstones('fl', 12, 1.3, 0.0, floor, seam_m, origin=(0, 4.5))
    ground('hallfloor', floor, z=-0.3, y=24)
    granite = quarry_mat('altar', (0.19, 0.17, 0.15), moss=0.1, scale=1.6, bump=0.8, strata=0.2, cracks=0.4, marks=None, world=False)
    altar = carved_altar('altar', (0, 4.5, 0.0), granite, glow=glow_mat('motto', EMBER, 1.2))
    for a in altar:
        a['base_z'] = a.location.z
    braziers = [iron_brazier(f'br{i}', (x, y, 0.0), seed=i * 3.1) for i, (x, y) in enumerate([(-3.2, 2.4), (3.4, 2.8), (-3.0, 7.6), (3.2, 7.2)])]
    # (the fire under the floor, between the hall's floor and the seams, lighting the stones from below as they part)
    under = light('under', kind='AREA', loc=(0, 4.5, -0.24), energy=0, colour=EMBER, size=8, look=(0, 4.5, 3))
    # (a low warm light from the lens's side, so the lifted stones' near faces are stone and not black)
    light('front', kind='AREA', loc=(0.5, -2.8, 0.9), energy=320, colour=TORCH, size=4, look=(0, 4, 0.4), shadow=False)
    grit = Grit('grit', 60, (-5, 1, 0.1), (5, 9, 2.2), size=0.03, seed=7, fall=5)
    motes = Motes('motes', 70, (-5, 0, 0.3), (5, 9, 3.5), size=0.01, seed=7)
    cam = camera(lens=20, fstop=3.0, focus=8)
    hits = [(0.4, 0.25), (1.6, 0.3), (2.9, 0.6), (3.15, 0.45)]

    def at(t):
        k = ease(t / 5.0)
        shaken(cam, t, (lerp(-0.6, 0.6, k), lerp(-4.2, -3.6, k), lerp(1.1, 1.6, k)), (0, 5, 0.9), hits, 0.8)
        lift = ease(seg(t, 0.3, 4.6))
        for ob in stones:
            r = ob['ring']
            # (a hill rising: highest in the middle, the rise spreading outwards ring by ring)
            h = max(0.0, 1.3 * lift - r * 0.17) * (1 + 0.04 * math.sin(r * 3 + t))
            ob.location.z = ob['base_z'] + h
            ob.rotation_euler = (0.04 * h * math.sin(r), 0.04 * h * math.cos(r), 0)
        for a in altar:
            a.location.z = a['base_z'] + max(0.0, 1.3 * lift)
        seam_glow(seam_m, 1.1 * ease(seg(t, 0.4, 2.4)) * (1 + 0.12 * wobble(t, 9)))
        under.data.energy = 2600 * lift
        # (every brazier nudged half a pace to the left, all at once, gravely)
        nudge = ease(seg(t, 2.9, 3.25))
        for i, (parts, f) in enumerate(braziers):
            for ob in parts + f.obs + [f.light]:
                if 'base_x' not in ob:
                    ob['base_x'] = ob.location.x
                ob.location.x = ob['base_x'] - 0.45 * nudge
            f.update(t + i)
        grit.update(t, release=0.3 + 0.5 * lift)
        motes.update(t, stir=lift)
    return at, 5.0


def getsup(t, sc):
    """The binding 3 (6.5 s): behind the altar the lifted floor breaks open and Gorm gets up out of it, slowly, moss and turf sliding off
    his shoulders, his seams kindling; the hall shakes with each part of him that rises; the camera low by the altar, tilting up to him.
    Then he is up, and still."""
    reset(world_colour=(0.004, 0.004, 0.003), fog=0.014, fog_colour=(0.55, 0.42, 0.3))
    painted('hall', 'gorm-sanctum', 34, (0, 30, 8.0), emit=0.1, tint=(0.7, 0.55, 0.42), alpha=False)
    floor = quarry_mat('flags', (0.2, 0.185, 0.17), scale=1.8, bump=0.9, strata=0.25, cracks=0.7, marks='DIAGONAL', world=False)
    seam_m = ember_seam_mat('seams')
    flagstones('fl', 10, 1.4, 0.0, floor, seam_m, origin=(0, 2.0))
    seam_glow(seam_m, 2.4)
    # (the hall's floor running on past the flagstones to the far wall, so the lifted floor has no edge over nothing; under the seams' plane)
    ground('hallfloor', floor, z=-0.3, y=24)
    granite = quarry_mat('altar', (0.19, 0.17, 0.15), moss=0.1, scale=1.6, bump=0.8, strata=0.2, cracks=0.4, marks=None, world=False)
    carved_altar('altar', (0, 0.0, 0.0), granite, glow=glow_mat('motto', EMBER, 1.2))
    rock = rock_mat('rubble', (0.17, 0.15, 0.13), moss=0.5, scale=1.2, bump=0.9)
    for i in range(8):
        a = i / 8 * math.pi
        boulder(f'brk{i}', (math.cos(a) * 3.6, 6.0 + math.sin(a) * 1.0, 0.3), radius=0.6 + 0.3 * (i % 3), mat=rock, seed=i + 90, squash=(1.2, 1, 0.7))
    gorm_m = molten_card('gorm', 'gorm-figure', emit=0.05, tint=(0.85, 0.8, 0.75))
    gorm = plane('gorm', 13.5, 13.0, gorm_m)
    gorm.location = (0, 7.0, -7.0)
    moss_m = rock_mat('turfbits', (0.08, 0.12, 0.03), moss=1.0, moss_colour=(0.1, 0.15, 0.03), scale=6, bump=0.3, lichen=0)
    turf = Grit('turf', 50, (-3.5, 6.2, 0.2), (3.5, 6.8, 11.0), size=0.09, mat=moss_m, seed=8, fall=6)
    grit = Grit('grit', 90, (-4, 1, 0.0), (4, 7, 9), size=0.035, seed=9, fall=7)
    torches = [torch(f't{i}', (x, y, 2.4), energy=900, seed=i * 1.9) for i, (x, y) in enumerate([(-3.0, 1.2), (3.1, 1.4)])]
    rim = light('rim', kind='AREA', loc=(0, 13, 7), energy=0, colour=(1.0, 0.55, 0.3), size=8, look=(0, 7, 4))
    hot = light('hot', kind='AREA', loc=(0, 4.0, 0.4), energy=0, colour=EMBER, size=6, look=(0, 7, 5))
    dust = volume_box('dust', (12, 5, 6), (0, 6.5, 2.4), dust_burst_mat('dust'))
    # (torchlight on the altar's near face, close to the lens, so it is stone and not a black slab across the frame's foot)
    light('near', kind='AREA', loc=(-1.6, -2.6, 0.5), energy=420, colour=TORCH, size=2.5, look=(0, 0, 0.6))
    cam = camera(lens=19, fstop=2.4, focus=7)
    hits = [(0.5, 0.8), (1.5, 0.9), (2.5, 1.1), (3.4, 0.6)]

    def at(t):
        k = ease(t / 6.5)
        up = ease(seg(t, 0.4, 3.8))
        shaken(cam, t, (0.2, lerp(-3.4, -3.9, k), lerp(1.3, 0.9, k)), (0, 7, lerp(2.2, 7.6, ease(seg(t, 0.4, 4.4)))), hits, 1.0)
        cam.data.dof.focus_distance = 7.0 - cam.location.y
        gorm.location.z = lerp(-7.0, 6.4, up)
        seams = ease(seg(t, 1.2, 4.0))
        kindle(gorm_m, 1.0 * seams, base=0.04 + 0.1 * up)
        rim.data.energy = 3500 * up
        hot.data.energy = 2200 * seams * (1 - 0.3 * seg(t, 4.5, 6.5))
        d = 0.0
        for at_, s in hits:
            if t >= at_:
                d += s * math.exp(-(t - at_) * 1.0)
        set_thick(dust.data.materials[0], 0.6 * d)
        tick_volume(dust.data.materials[0], t, rise=0.3)
        turf.update(t, release=clamp(0.9 * up * (1 - seg(t, 4.2, 5.5))))
        grit.update(t, release=clamp(0.15 + 0.6 * d))
        for i, tc in enumerate(torches):
            tc.update(t + i)
    return at, 6.5


SECONDS = {'knock': 6.5, 'roots': 5.0, 'wakes': 6.0, 'quarry': 5.5, 'hillside': 5.5, 'pillars': 5.0, 'pieces': 5.5, 'lifts': 5.0, 'getsup': 6.5}

FILMS = {
    'gorm-prologue': [knock, roots, wakes],
    'gorm-trial': [quarry, hillside, pillars],
    'gorm-binding': [pieces, lifts, getsup],
}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    resume = os.environ.get('RESUME')
    start = done = 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        want = [start + i for i in range(n) if (f := start + i) is not None and not ((only and f not in only) or (not only and i % step))
                and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not want:
            start += n
            continue
        at, _ = shot(0, None)
        for f in want:
            at((f - start) / FPS)
            render_frame(os.path.join(out, f'f{f:04d}.png'))
            print('frame', f, flush=True)
            done += 1
            if chunk and done >= chunk:
                print('chunk done', flush=True)
                sys.exit(3)
        start += n
    print('frames', start)


if __name__ == '__main__':
    main()
