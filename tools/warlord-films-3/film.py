"""WARLORD-FILMS-3 (docs/notes/warlord-films-3.md): the warlord's arrival for three armies, the first time a save meets each army's last
boss: the Infernal Host's Demon Lord, the Yokai Night Parade's Oni King and the Golem Forge's Forge Titan. Shot in Blender on EIDOLON-FILM's
stage (`tools/eidolon-film/stage.py`) with this folder's own pieces (`kit3.py`) and paintings (`prep3.py`). Three shots a film; each shot
builds its own scene and moves everything by its time `t`.

Run (make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/warlord-films-3/film.py <film> <out dir>
    film     infernal-warlord | yokai-warlord | golems-warlord
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=; RESUME=1; CHUNK=60
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(1, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from stage import (FPS, Embers, Fire, aim, box, camera, card_mat, clamp, crack_mat, ease, flame_mat, flicker, glow_mat, lerp, lerpv, light,
                   new_mat, plane, render_frame, reset, seg, set_emit, stone_mat, tick_cracks, tick_flame, tick_volume, volume_box, volume_mat,
                   wobble)
from props import worn_metal
from kit3 import (Flakes, Sparks, card_fade, card_tint, crucible, crystal, crystal_mat, gear, lantern_glow, lantern_halo, lantern_sway,
                  lava_mat, paper_lantern, petal_mat, petal_mesh, ribbon, set_fade, set_glow, tick_lava)
from prep3 import art, size

FILM, OUT = sys.argv[-2], sys.argv[-1]


# ---- the set's common pieces ----------------------------------------------------------------------------------------------------------

def backdrop(name, key, w, x=0.0, y=40.0, bottom=-1.0, emit=0.5, tint=(1, 1, 1)):
    """A land's painting far back, `w` wide, its foot at `bottom` (hidden behind the ground and the haze)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint)
    h = w * ih / iw
    ob = plane(name, w, h, m)
    ob.location = (x, y, bottom + h / 2)
    return ob, m


def figure(name, key, h, loc, emit=0.35, face=0.0, tint=(1, 1, 1)):
    """A painted figure standing in the set, `h` tall, its feet at `loc`; its see-through adjustable (`set_fade`) and its colour
    (`card_tint`)."""
    iw, ih = size(key)
    m, _ = card_mat(name, art(key), emit=emit, alpha=True, rough=0.7, tint=tint)
    card_fade(m)
    ob = plane(name, h * iw / ih, h, m)
    ob.location = (loc[0], loc[1], loc[2] + h / 2)
    ob.rotation_euler = (0, 0, face)
    return ob, m


def ground(name, mat, w=60, d=80, y=30, z=0.0):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def rocks(name, size_, loc, mat, strength=1.2, scale=0.35, seed=0):
    """Broken ground: a plane cut fine and pushed up by a noise (a ridge, the banks of a lava river)."""
    ob = plane(name, size_[0], size_[1], mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = loc
    sub = ob.modifiers.new('cut', 'SUBSURF')
    sub.subdivision_type = 'SIMPLE'
    sub.levels = sub.render_levels = 6
    tex = bpy.data.textures.new(name + '_tex', 'CLOUDS')
    tex.noise_scale = scale
    tex.noise_depth = 4
    tex.noise_basis = 'VORONOI_F1' if seed % 2 else 'BLENDER_ORIGINAL'
    d = ob.modifiers.new('push', 'DISPLACE')
    d.texture = tex
    d.strength = strength
    d.mid_level = 0.55
    d.direction = 'Y'
    bpy.ops.object.select_all(action='DESELECT')
    return ob


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


def thump(t, at, length=0.6):
    """A blow's shake: sharp at `at`, dying over `length`."""
    if t < at:
        return 0.0
    return math.exp(-(t - at) / (length / 4)) if t - at < length * 1.5 else 0.0


def basalt(name, glow=(1.0, 0.3, 0.04), scale=2.6, seam=0.012, k=1.0, reach=12.0, bright=4.0):
    m = crack_mat(name, colour=(0.012, 0.009, 0.008), scale=scale, glow=glow, seam=seam, rough=0.9)
    tick_cracks(m, k, reach=reach, bright=bright)
    return m


# ======================================================================================================================================
# The Infernal Host: a red sky over the volcano and the burnt desert, rivers of lava, an ash storm; the imps on the ridge; the Demon Lord
# walks out through a wall of fire.
# ======================================================================================================================================

def ash_flakes(name, n, lo, hi, seed=0, size=0.016, fall=0.9):
    m = new_mat(name + '_m')
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.16, 0.14, 0.13, 1)
    p.inputs['Roughness'].default_value = 1.0
    return Flakes(name, n, lo, hi, m, size=size, fall=fall, seed=seed, tumble=3.0)


def lava_rivers(seed=0, bright=4.0):
    """The rivers of lava winding down from the volcano towards the lens, with lights over them so the ground round them is lit."""
    mat = lava_mat('lava', scale=0.9, strength=bright, crusted=0.62, white=(1.0, 0.62, 0.22), seams=0.45)
    a = ribbon('riverA', [(-14, 46, 0.03), (-9, 34, 0.03), (-2, 26, 0.03), (-4, 16, 0.03), (1.5, 8, 0.03), (0.5, 0, 0.03), (-1.0, -8, 0.03)], 2.0, mat,
               widths=[1.2, 1.6, 2.2, 2.4, 2.6, 2.8, 3.0])
    b = ribbon('riverB', [(16, 44, 0.03), (11, 32, 0.03), (7, 22, 0.03), (9, 13, 0.03), (6, 4, 0.03), (7.5, -6, 0.03)], 1.4, mat, widths=[0.8, 1.0, 1.4, 1.6, 1.8, 2.0])
    lights = []
    for i, (x, y) in enumerate([(-6, 30), (-3, 19), (1.2, 9), (0.6, 1), (8, 18), (6.5, 6)]):
        lights.append(light(f'lavaL{i}', loc=(x, y, 1.2), energy=900, colour=(1.0, 0.35, 0.08), radius=1.5))
    return mat, lights


def ash_plain(t, sc):
    """Infernal 1 (4.5 s): the burnt plain under a red sky, the volcano and the Host's fortress far off, rivers of lava winding down to
    the lens; an ash storm blowing across; the camera gliding low over the river."""
    reset(world_colour=(0.02, 0.004, 0.002), fog=0.012, fog_colour=(0.8, 0.3, 0.12), fog_aniso=0.5)
    backdrop('sky', 'volcano-sky', 64, y=52, bottom=-3.0, emit=0.75)
    ground('ground', basalt('ground', scale=3.2, k=1.0, reach=60, bright=0.9))
    rocks('bankL', (18, 50), (-13, 22, -0.4), stone_mat('rockL', (0.02, 0.014, 0.012), rough=0.9, bump=0.8), strength=2.2, scale=0.5, seed=1)
    rocks('bankR', (18, 50), (15, 22, -0.4), stone_mat('rockR', (0.02, 0.014, 0.012), rough=0.9, bump=0.8), strength=2.6, scale=0.45, seed=2)
    lava, lights = lava_rivers()
    vents = [Fire(f'v{i}', (x, y, 0), w=w, h=w * 1.9, cards=3, energy=900, seed=i * 2.7) for i, (x, y, w) in enumerate([(-5.5, 22, 1.4), (4.2, 15, 1.1), (10.5, 30, 1.8), (-10, 36, 2.2)])]
    storm = volume_box('storm', (40, 40, 10), (0, 22, 4), volume_mat('storm', 'smoke', density=0.32, colour=(0.22, 0.12, 0.09), scale=0.7, rise=0.05))
    ash = ash_flakes('ash', 220, (-8, -4, -0.5), (8, 14, 7), seed=1)
    emb = Embers('emb', 90, (-8, 2, 0), (8, 18, 6), size=0.02, colour=(1.0, 0.35, 0.05), strength=18, speed=0.7, seed=11)
    sunset = light('sunset', kind='SUN', loc=(0, 40, 20), energy=1.4, colour=(1.0, 0.35, 0.15), look=(0, 0, 0))
    cam = camera(lens=22, fstop=5.6, focus=14)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, lerpv((-1.6, -9.0, 4.2), (0.6, -3.5, 2.4), k), lerpv((-1.0, 40, 6.5), (0.0, 40, 5.0), k), roll=math.radians(lerp(-2.5, 1.0, k)))
        tick_lava(lava, t, speed=0.35)
        for i, l in enumerate(lights):
            flicker(l, t, 0.12, 0.5, i)
        for i, v in enumerate(vents):
            v.update(t + i * 0.7)
        tick_volume(storm.data.materials[0], t, drift=(0.9, 0.0))
        ash.update(t, wind=(1.6, 0.2))
        emb.update(t, density=0.8, wind=(0.8, 0.0))
    return at, 4.5


def imp_ridge(t, sc):
    """Infernal 2 (4 s): on a ridge against the glow of the lava beyond it, the Host waits, imps by the dozen with their wings up, the
    devil among them; a river of lava across the foreground; the camera trucking low along it."""
    reset(world_colour=(0.012, 0.003, 0.002), fog=0.004, fog_colour=(0.9, 0.3, 0.1), fog_aniso=0.6)
    backdrop('sky', 'desert-sky', 56, y=46, bottom=-2.0, emit=0.7)
    ground('ground', basalt('ground', scale=3.2, k=1.0, reach=60, bright=0.7))
    feet = volume_box('feet', (40, 6, 1.2), (0, 15.0, 0.2), volume_mat('feet', 'fog', density=0.2, colour=(0.5, 0.2, 0.1), scale=1.4, rise=0.03))
    lava = lava_mat('lava', scale=1.1, strength=6.0, crusted=0.62, white=(1.0, 0.62, 0.22), seams=0.45)
    ribbon('river', [(-9, 16, 0.03), (-4, 11, 0.03), (-1.5, 7, 0.03), (1.2, 3.5, 0.03), (0.4, 0.5, 0.03), (1.4, -3, 0.03)], 1.6, lava, widths=[1.0, 1.3, 1.6, 1.8, 2.0, 2.2])
    river_l = light('riverL', kind='AREA', loc=(0, 5, 1.4), energy=600, colour=(1.0, 0.35, 0.08), size=6, look=(0, 5, 0))
    # (the glow beyond the ridge: a sea of fire behind it, rimming every figure on it red)
    beyond = light('beyond', kind='AREA', loc=(0, 24, 3.0), energy=9000, colour=(1.0, 0.3, 0.06), size=30, look=(0, 0, 2.0))
    host = []
    places = [(-7.2, 14.4, 2.3), (-5.6, 15.4, 2.0), (-3.9, 13.6, 2.5), (-2.1, 14.9, 2.1), (2.4, 14.6, 2.2), (4.1, 13.4, 2.6), (5.9, 15.2, 2.0), (7.6, 14.0, 2.4),
              (-9.0, 15.8, 1.9), (9.4, 15.6, 1.8), (-0.9, 16.6, 1.8), (1.2, 16.4, 1.8)]
    for i, (x, y, h) in enumerate(places):
        f, m = figure(f'imp{i}', 'imp' if i % 2 else 'imp-r', h, (x, y, 0.0), emit=0.08, tint=(0.55, 0.32, 0.28))
        host.append((f, m, hash1_(i), h))
    devil, dm = figure('devil', 'devil', 3.4, (0.2, 13.2, 0.0), emit=0.1, tint=(0.6, 0.38, 0.32))
    fires = [Fire(f'f{i}', (x, 15.8, 0.0), w=w, h=w * 2.0, cards=3, energy=0, seed=i * 3.3) for i, (x, w) in enumerate([(-11, 2.4), (-4.8, 1.6), (3.3, 1.8), (10.5, 2.6)])]
    storm = volume_box('storm', (40, 20, 8), (0, 12, 3), volume_mat('storm', 'smoke', density=0.12, colour=(0.2, 0.1, 0.07), scale=0.8, rise=0.05))
    ash = ash_flakes('ash', 180, (-6, -1, -0.5), (6, 10, 6), seed=2)
    emb = Embers('emb', 80, (-8, 4, 0), (8, 10, 5), size=0.02, colour=(1.0, 0.35, 0.05), strength=18, speed=0.9, seed=12)
    key = light('key', kind='AREA', loc=(0, 9, 3.5), energy=500, colour=(1.0, 0.45, 0.2), size=8, look=(0, 14, 2))
    cam = camera(lens=30, fstop=2.8, focus=13)

    def at(t):
        k = ease(t / 4.0)
        aim(cam, (lerp(3.2, -2.6, k), lerp(-1.5, -0.6, k), lerp(0.7, 0.9, k)), (lerp(2.0, -1.6, k), 14, lerp(1.8, 2.2, k)))
        cam.data.dof.focus_distance = 14.5 - cam.location.y
        tick_lava(lava, t, speed=0.25, bright=6.0)
        for i, (f, m, h, hh) in enumerate(host):
            # (the imps restless: a wing-beat's bob, a hop)
            f.location.z = hh / 2 + abs(math.sin(t * (2.5 + h * 2) + h * 9)) * 0.08
        for i, fi in enumerate(fires):
            fi.update(t + i, scale=1.0)
        flicker(beyond, t, 0.15, 0.6, 2)
        tick_volume(storm.data.materials[0], t, drift=(0.7, 0.0))
        tick_volume(feet.data.materials[0], t, drift=(0.3, 0.0))
        ash.update(t, wind=(1.4, 0.2))
        emb.update(t, density=0.8, wind=(0.6, 0.0))
    return at, 4.0


def hash1_(i):
    from stage import hash1
    return hash1(i, 5)


def demon_lord(t, sc):
    """Infernal 3 (5.5 s): a wall of fire springs up across the plain from its middle outwards; the Demon Lord walks out through it,
    the ground shaking at his steps, lava flaring at his feet; the camera low, pushing in and tilting up to him as the ash swirls."""
    reset(world_colour=(0.012, 0.003, 0.002), fog=0.005, fog_colour=(0.9, 0.3, 0.1), fog_aniso=0.6)
    backdrop('sky', 'volcano-sky', 84, y=48, bottom=-6.0, emit=0.55, tint=(1.0, 0.75, 0.7))
    ground('ground', basalt('ground', scale=3.2, k=1.0, reach=60, bright=0.9))
    lava = lava_mat('lava', scale=1.0, strength=4.0, crusted=0.62, white=(1.0, 0.62, 0.22), seams=0.45)
    ribbon('riverA', [(-10, 20, 0.03), (-4, 14, 0.03), (-2.6, 9.5, 0.03), (-3.4, 4, 0.03), (-2.0, -4, 0.03)], 1.6, lava, widths=[1.0, 1.4, 1.6, 1.8, 2.0])
    ribbon('riverB', [(9, 22, 0.03), (5, 15, 0.03), (3.0, 10, 0.03), (3.6, 4, 0.03), (2.6, -4, 0.03)], 1.4, lava, widths=[0.8, 1.2, 1.4, 1.6, 1.8])
    wall = []
    for i in range(13):
        x = (i - 6) * 1.9
        f = Fire(f'w{i}', (x + math.sin(i * 1.7) * 0.4, 12.5 + math.cos(i * 2.3) * 0.5, 0), w=2.8, h=6.5, cards=3, energy=0 if i % 3 else 2500, seed=i * 1.9)
        wall.append((abs(i - 6) / 6, f))
    lord, lm = figure('lord', 'demon-lord', 7.2, (0, 14.0, 0), emit=0.05, tint=(0.35, 0.2, 0.18))
    back = light('back', kind='AREA', loc=(0, 18, 4), energy=0, colour=(1.0, 0.32, 0.06), size=14, look=(0, 0, 2))
    keyl = light('key', kind='AREA', loc=(-3.0, 4.0, 2.0), energy=0, colour=(1.0, 0.5, 0.25), size=4, look=(0, 10, 3.5))
    under = light('under', kind='AREA', loc=(0, 7, 0.4), energy=0, colour=(1.0, 0.35, 0.08), size=5, look=(0, 9, 5))
    storm = volume_box('storm', (30, 26, 12), (0, 16, 5), volume_mat('storm', 'smoke', density=0.14, colour=(0.2, 0.1, 0.07), scale=0.8, rise=0.2))
    ash = ash_flakes('ash', 200, (-5, -1, -0.5), (5, 12, 8), seed=3)
    emb = Embers('emb', 150, (-7, 4, 0), (7, 14, 10), size=0.04, colour=(1.0, 0.35, 0.05), strength=18, speed=1.0, seed=13)
    cam = camera(lens=21, fstop=2.4, focus=12)

    def at(t):
        k = ease(t / 5.5)
        ign = seg(t, 0.2, 1.4)
        walk = ease(seg(t, 1.2, 4.4))
        lord.location.y = lerp(14.0, 8.6, walk)
        steps = [1.7, 2.7, 3.7]
        bob = sum(thump(t, s, 0.4) for s in steps)
        lord.location.z = 3.6 + 0.06 * abs(math.sin(walk * math.pi * 3))
        lit = ease(seg(t, 1.6, 3.6))
        card_tint(lm, lerpv((0.35, 0.2, 0.18), (1.0, 0.86, 0.8), lit))
        set_emit(lm, lerp(0.05, 0.4, lit))
        s = shake(t, 0.05 * bob + 0.02 * seg(t, 0.2, 0.6) * (1 - seg(t, 1.0, 1.6)))
        aim(cam, (s[0], lerp(-4.5, -1.8, k), lerp(0.8, 1.0, k) + s[2]), (0, 9.5, lerp(2.0, 5.4, ease(seg(t, 1.6, 5.0)))))
        cam.data.dof.focus_distance = lord.location.y - cam.location.y
        for d, f in wall:
            on = ease(seg(ign, d * 0.7, d * 0.7 + 0.3))
            f.update(t + d * 3, scale=on * (1 - 0.25 * seg(t, 4.0, 5.5)), rise=2.4)
        back.data.energy = 5000 * ease(ign) * (1 + 0.15 * wobble(t, 3))
        keyl.data.energy = 2600 * lit
        under.data.energy = 3000 * (0.3 + 0.7 * ease(seg(t, 3.4, 4.4))) * ease(ign)
        tick_lava(lava, t, speed=0.3, bright=4.0 + 4.0 * thump(t, 3.7, 1.2))
        tick_volume(storm.data.materials[0], t, drift=(0.6, 0.0))
        ash.update(t, wind=(1.2, 0.3), swirl=0.15, centre=(0, 8))
        emb.update(t, density=0.5 + 0.5 * ign, burst=0.6 * bob)
    return at, 5.5


# ======================================================================================================================================
# The Yokai Night Parade: the moonlit shrine, its paper lanterns lighting themselves; the parade of spirits passing with foxfire as the
# lanterns go cold and the blossom darkens; the Oni King under the torii, every lantern flaring red.
# ======================================================================================================================================

def lacquer(name, colour=(0.45, 0.02, 0.012), rough=0.3):
    m = new_mat(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = 0.6
    return m


def petals(name, n, lo, hi, seed=0, size=0.07, fall=0.5):
    m = petal_mat(name + '_m')
    return Flakes(name, n, lo, hi, m, size=size, fall=fall, mesh=petal_mesh(name + '_me'), seed=seed, tumble=2.2), m


def set_dark(m, k, glow=None):
    m.node_tree.nodes['dark'].inputs['Factor'].default_value = k
    m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = (glow if glow is not None else m['glow']) * (1 - 0.8 * k)


def foxfire(name, loc, size_=0.5, seed=0.0, strength=3.0):
    """A wisp of foxfire: a small cold flame floating in the air, its light blue."""
    m = flame_mat(name, seed=seed, hot=(0.45, 0.8, 1.0), mid=(0.15, 0.4, 1.0), cool=(0.05, 0.05, 0.4), strength=strength, tongues=3.0)
    ob = plane(name, size_ * 0.6, size_, m)
    ob.location = loc
    ob.visible_shadow = False
    lt = light(name + '_l', loc=loc, energy=40, colour=(0.35, 0.6, 1.0), radius=0.2)
    return ob, m, lt


def shrine_steps(t, sc):
    """Yokai 1 (4.5 s): night at the shrine, the full moon over the torii; paper lanterns hang along the path, and one by one, with no
    hand to light them, they kindle, from the gate down towards us; cherry petals drift through the moonlight; the camera rising slowly."""
    reset(world_colour=(0.004, 0.006, 0.016), fog=0.008, fog_colour=(0.45, 0.55, 0.9), fog_aniso=0.4)
    # (the whole painting, its own steps and paving for the ground: the lanterns and the blossom in front of it give the depth)
    backdrop('shrine', 'shrine-full', 24, y=26, bottom=-6.5, emit=0.6)
    lans = []
    # (no pair right at the lens: the nearest hung five metres off, so none reads as a flat blot across the frame)
    for i in range(1, 6):
        y = 1.5 + i * 3.0
        for sx in (-1, 1):
            lan = paper_lantern(f'lan{i}{sx}', (sx * (2.2 + i * 0.15), y, 5.6 + 0.2 * math.sin(i * 1.3 + sx)), r=0.3, energy=70, seed=i * 2 + sx)
            lantern_halo(lan, 1.5, (1.0, 0.42, 0.12))
            lan['halo_k'] = 0.9
            lans.append(((5 - i) / 4, lan))
    moon = light('moon', kind='SUN', loc=(0, 40, 30), energy=0.8, colour=(0.55, 0.68, 1.0), look=(0, 0, 0))
    rim = light('rim', kind='AREA', loc=(0, 26, 8), energy=700, colour=(0.5, 0.65, 1.0), size=12, look=(0, 0, 1))
    mist = volume_box('mist', (16, 30, 2.2), (0, 14, 0.4), volume_mat('mist', 'fog', density=0.06, colour=(0.55, 0.65, 0.95), scale=1.2, rise=0.03))
    pet, pm = petals('pet', 160, (-4, -1, 0.5), (4, 12, 8), seed=1)
    cam = camera(lens=26, fstop=2.2, focus=9)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, lerpv((0.3, -6.0, 3.2), (0.0, -2.5, 4.2), k), lerpv((0.0, 26, 9.5), (0.0, 26, 10.5), k))
        for d, lan in lans:
            # (lit from the gate down towards the lens: a flare as each catches, then its steady glow)
            on = seg(t, 0.6 + d * 2.4, 0.6 + d * 2.4 + 0.35)
            flare = math.exp(-max(0.0, t - (0.6 + d * 2.4)) * 4) * on
            lantern_glow(lan, on * (1 + 0.8 * flare), t)
            lantern_sway(lan, t, 0.05)
        tick_volume(mist.data.materials[0], t, drift=(0.05, 0))
        set_dark(pm, 0.0)
        pet.update(t, wind=(0.35, -0.1))
    return at, 4.5


def parade(t, sc):
    """Yokai 2 (4.5 s): the parade passes along the shrine's terrace: fox spirits and the nine-tailed fox, pale as ghosts, foxfire floating
    round them; as they pass, the lanterns before us burn cold and blue, and the falling blossom darkens; the camera trucking with them."""
    reset(world_colour=(0.003, 0.004, 0.012), fog=0.01, fog_colour=(0.4, 0.5, 0.9), fog_aniso=0.4)
    backdrop('sky', 'shrine-sky', 44, y=36, bottom=-4.0, emit=0.5, tint=(0.8, 0.85, 1.0))
    ground('ground', stone_mat('terrace', (0.008, 0.009, 0.013), rough=0.6, bump=0.5))
    rail = lacquer('rail')
    for i in range(14):
        box(f'post{i}', (0.14, 0.14, 1.1), (-13 + i * 2.0, 10.2, 0.55), rail)
    box('railTop', (28, 0.16, 0.12), (0, 10.2, 1.1), rail)
    box('railMid', (28, 0.1, 0.08), (0, 10.2, 0.6), rail)
    walkers = []
    for i, (key, h, y, x0) in enumerate([('fox', 2.6, 8.4, -1.6), ('fox', 2.5, 8.9, 0.4), ('nine-tails', 3.0, 8.5, 2.6), ('fox', 2.4, 8.8, 4.6), ('fox', 2.6, 8.3, 6.4), ('nine-tails', 2.9, 8.7, 8.6), ('fox', 2.5, 8.5, 10.6)]):
        f, m = figure(f'spirit{i}', key, h, (x0, y, 0), emit=0.55, tint=(0.62, 0.75, 1.0))
        wisps = [foxfire(f'ff{i}{j}', (x0, y - 0.3, 1.0), size_=0.7, seed=i * 3 + j, strength=1.4) for j in range(2)]
        walkers.append((f, m, x0, h, wisps, i))
    lans = [paper_lantern(f'lan{i}', (x, 6.0 + 0.6 * math.sin(i * 2.1), 2.75 + 0.15 * math.cos(i * 1.7)), r=0.22, energy=70, seed=i) for i, x in enumerate([-4.2, -1.6, 1.0, 3.6, 6.0])]
    moon = light('moon', kind='SUN', loc=(0, 40, 30), energy=0.9, colour=(0.55, 0.68, 1.0), look=(0, 0, 0))
    rim = light('rim', kind='AREA', loc=(0, 16, 5), energy=900, colour=(0.5, 0.65, 1.0), size=16, look=(0, 8, 1.5))
    mist = volume_box('mist', (30, 10, 1.8), (0, 8.5, 0.4), volume_mat('mist', 'fog', density=0.18, colour=(0.55, 0.65, 0.95), scale=1.3, rise=0.03))
    pet, pm = petals('pet', 150, (-5, 3.5, -0.2), (5, 9, 5), seed=2)
    cam = camera(lens=32, fstop=2.0, focus=9)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(2.6, -0.4, k), 1.0, 1.3), (lerp(2.2, -0.8, k), 9, 1.8))
        cam.data.dof.focus_distance = 7.5
        for f, m, x0, h, wisps, i in walkers:
            x = x0 - 1.05 * t
            f.location.x = x
            f.location.z = h / 2 + 0.08 * math.sin(t * 2.2 + i * 1.7) + 0.15
            set_fade(m, 0.82 + 0.1 * math.sin(t * 3 + i))
            for j, (ob, fm, lt) in enumerate(wisps):
                a = t * 1.6 + j * math.pi + i
                ob.location = (x + math.cos(a) * 0.9, f.location.y - 0.4 + math.sin(a) * 0.3, 1.2 + 0.5 * j + 0.15 * math.sin(t * 3 + j))
                lt.location = ob.location
                tick_flame(fm, t + j, rise=1.2)
        # (the cold creeping along the lanterns as the parade passes them, right to left)
        for i, lan in enumerate(lans):
            x = lan['globe'].location.x
            cold = ease(seg(t, 0.4 + (6.5 - x) * 0.3, 1.2 + (6.5 - x) * 0.3))
            lantern_glow(lan, 1.0 - 0.25 * cold, t, cold=cold)
        set_dark(pm, ease(seg(t, 0.8, 4.0)) * 0.9)
        tick_volume(mist.data.materials[0], t, drift=(-0.2, 0))
        pet.update(t, wind=(-0.4, 0.0))
    return at, 4.5


def torii(name, loc, w=6.0, h=6.2, mat=None, black=None):
    """A torii, modelled: two round pillars leaning a little in, a tie-beam through them, and the great lintel on top, its ends swept up,
    capped in black."""
    x, y, z = loc
    obs = []
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.26, depth=h, location=(x + sx * w / 2, y, z + h / 2))
        p = bpy.context.object
        p.name = f'{name}_pillar{sx}'
        p.rotation_euler = (0, sx * math.radians(2.5), 0)
        p.data.materials.append(mat)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.34, depth=0.5, location=(x + sx * w / 2, y, z + 0.25))
        bpy.context.object.data.materials.append(black)
    box(name + '_nuki', (w + 1.6, 0.26, 0.36), (x, y, z + h * 0.78), mat)
    box(name + '_gakuzuka', (0.3, 0.24, h * 0.14), (x, y, z + h * 0.86), mat)
    # (the lintel: a beam bent up at its ends, in segments)
    n = 12
    span = w + 3.0
    for i in range(n):
        u = (i + 0.5) / n * 2 - 1
        lift = 0.35 * u ** 4
        sx = span / n
        box(f'{name}_kasagi{i}', (sx * 1.04, 0.5, 0.42), (x + u * span / 2, y, z + h + 0.15 + lift), mat).rotation_euler = (0, -math.atan(1.4 * u ** 3 * 0.35 * 4 / span * 2), 0)
        box(f'{name}_cap{i}', (sx * 1.04, 0.62, 0.16), (x + u * span / 2, y, z + h + 0.44 + lift), black).rotation_euler = (0, -math.atan(1.4 * u ** 3 * 0.35 * 4 / span * 2), 0)
    return obs


def oni_king(t, sc):
    """Yokai 3 (5 s): night at the shrine's gate, the land's painting behind, wet black stone under a lacquered torii hung with warm
    lanterns, the parade's foxfire and darkened petals carried on the air; beyond the gate the Oni King, a black shape against the lit
    shrine; a drum-beat, every lantern flares blood red and he is lit full by them, towering, the brightest thing in the night; the
    camera pushing in through the gate."""
    reset(world_colour=(0.002, 0.002, 0.006), fog=0.006, fog_colour=(0.35, 0.3, 0.5), fog_aniso=0.5)
    backdrop('shrine', 'shrine-full', 34, y=30, bottom=-9.5, emit=0.32, tint=(0.62, 0.62, 0.8))
    # (wet stone: dark and near-glassy, so the lanterns and the foxfire lie in it as streaks of light)
    ground('ground', stone_mat('path', (0.012, 0.011, 0.013), rough=0.14, bump=0.25))
    red = lacquer('red')
    black = lacquer('black', (0.01, 0.008, 0.008), 0.35)
    torii('gate', (0, 4.0, 0), w=5.4, h=5.6, mat=red, black=black)
    oni, om = figure('oni', 'oni-king', 6.4, (0, 10.0, 0), emit=0.0, tint=(0.02, 0.02, 0.03))
    lans = []
    for i, (x, z) in enumerate([(-2.0, 4.2), (2.0, 4.2), (-4.6, 3.2), (4.6, 3.2), (-6.8, 2.8), (6.8, 2.8)]):
        lan = paper_lantern(f'lan{i}', (x, 3.6, z), r=0.32, energy=110, seed=i, colour=(1.0, 0.3, 0.06))
        lantern_halo(lan, 1.7, (1.0, 0.45, 0.12))
        lan['halo_k'] = 0.8
        lans.append(lan)
    wisps = [foxfire(f'ff{j}', (0, 6, 1.5), size_=0.55, seed=j * 2.3, strength=1.4) for j in range(4)]
    moon = light('moonBack', kind='AREA', loc=(0, 24, 10), energy=900, colour=(0.5, 0.62, 1.0), size=10, look=(0, 10, 3))
    # (the drum's light: the lanterns' red from low in front, the warm key on his face and a red rim behind)
    blood = light('blood', kind='AREA', loc=(0, 6.2, 1.4), energy=0, colour=(1.0, 0.22, 0.08), size=4, look=(0, 10, 3.6))
    key = light('key', kind='AREA', loc=(-2.4, 5.4, 5.2), energy=0, colour=(1.0, 0.82, 0.66), size=3, look=(0, 10, 4.2))
    rimr = light('rimR', kind='AREA', loc=(2.6, 13.5, 6.0), energy=0, colour=(1.0, 0.25, 0.1), size=3, look=(0, 10, 3.5))
    # (the lanterns' warm spill on the gate's face and a pool of it on the wet stone)
    # (neither shows itself in the wet stone: only the lanterns and the foxfire should lie in it)
    front = light('front', kind='AREA', loc=(-2.5, -3.0, 3.6), energy=260, colour=(1.0, 0.55, 0.3), size=6, look=(0, 4, 3))
    pool = light('pool', kind='AREA', loc=(0, 2.2, 3.4), energy=380, colour=(1.0, 0.5, 0.2), size=5, look=(0, 2.6, 0))
    for lt_ in (front, pool):
        lt_.data.specular_factor = 0.0
    mist = volume_box('mist', (24, 20, 1.4), (0, 10, 0.3), volume_mat('mist', 'fog', density=0.08, colour=(0.45, 0.4, 0.6), scale=1.1, rise=0.03))
    pet, pm = petals('pet', 200, (-5, 2.5, -0.2), (5, 11, 7), seed=3)
    cam = camera(lens=24, fstop=2.4, focus=11)

    def at(t):
        k = ease(t / 5.0)
        beat = 1.6
        hit = thump(t, beat, 0.7) + 0.6 * thump(t, beat + 0.55, 0.5)
        s = shake(t, 0.05 * hit)
        aim(cam, (s[0], lerp(-9.5, -4.2, k), lerp(1.0, 1.3, k) + s[2]), (0, 10, lerp(3.0, 4.4, ease(seg(t, 1.6, 4.6)))))
        cam.data.dof.focus_distance = 10.0 - cam.location.y
        lit = ease(seg(t, beat, beat + 1.2))
        card_tint(om, lerpv((0.02, 0.02, 0.03), (1.1, 1.06, 1.04), lit))
        set_emit(om, 0.5 * lit)
        oni.location.z = 3.2 + 0.05 * hit
        for i, lan in enumerate(lans):
            # (warm until the drum, then blood red, the nearest first, a flare as each catches)
            on = t > beat + i * 0.08
            flare = math.exp(-(t - beat - i * 0.08) * 3.0) if on else 0.0
            lan['mat'].node_tree.nodes['hue'].inputs['A'].default_value = (1.0, 0.08, 0.04, 1) if on else (1.0, 0.3, 0.06, 1)
            lantern_glow(lan, 0.9 + 0.3 * on + 1.4 * flare, t, warm_light=(1.0, 0.18, 0.08) if on else (1.0, 0.55, 0.25))
            lantern_sway(lan, t, 0.04 + 0.05 * flare)
        for j, (ob, fm, lt) in enumerate(wisps):
            a = t * 0.9 + j * math.pi / 2
            ob.location = (math.cos(a) * (2.4 + 0.4 * j), 5.5 + math.sin(a) * 1.4, 1.2 + 0.4 * j + 0.2 * math.sin(t * 2.4 + j))
            lt.location = ob.location
            tick_flame(fm, t + j, rise=1.2)
        pool.data.energy = 380 * (1 + 0.6 * lit)
        blood.data.energy = 800 * lit * (1 + 0.1 * wobble(t, 4))
        key.data.energy = 1500 * lit
        rimr.data.energy = 1800 * lit
        tick_volume(mist.data.materials[0], t, drift=(0.1, 0))
        set_dark(pm, 0.9)
        pet.update(t, wind=(0.2, 0.0), swirl=0.35 * seg(t, beat, beat + 1.0), centre=(0, 6))
    return at, 5.0


# ======================================================================================================================================
# The Golem Forge: the forge, its great gears turning, a crucible pouring white-hot metal down a channel in a storm of sparks; the
# crystal deep, the dormant golems in its light; the Forge Titan waking, his furnace heart catching, the wheels behind him beginning to
# turn.
# ======================================================================================================================================

def iron():
    return worn_metal('iron', (0.09, 0.085, 0.08), rough=0.45, grime=0.6)


def forge_floor(name='floor'):
    # (rough, so the big warm lights make no pale glare of it: the floor stays iron-dark and the molten metal reads against it)
    m = crack_mat(name, colour=(0.016, 0.014, 0.013), scale=2.6, glow=(1.0, 0.45, 0.1), seam=0.012, rough=0.88)
    tick_cracks(m, 1.0, reach=60, bright=0.3)
    return m


def forge_hall(t, sc):
    """Golems 1 (4.5 s): the forge's hall, its great gears turning in the foreground; a crucible tipping, white-hot metal pouring down
    into a channel that runs towards us, sparks flying where it strikes; the camera gliding in past the wheels."""
    reset(world_colour=(0.004, 0.003, 0.003), fog=0.005, fog_colour=(0.8, 0.55, 0.35), fog_aniso=0.4)
    backdrop('forge', 'forge', 30, y=30, bottom=-2.5, emit=0.55)
    ground('floor', forge_floor())
    ir = iron()
    g1 = gear('g1', teeth=22, r=2.2, depth=0.3, mat=ir)
    g1.location = (-3.6, 3.0, 2.6)
    g2 = gear('g2', teeth=12, r=1.15, depth=0.3, mat=ir)
    g2.location = (-0.98, 3.0, 4.3)
    g3 = gear('g3', teeth=28, r=3.0, depth=0.4, mat=ir)
    g3.location = (5.2, 8.0, 4.2)
    molten = lava_mat('molten', scale=1.6, strength=6.0, crusted=0.1, hot=(1.0, 0.09, 0.0), white=(1.0, 0.36, 0.02), seams=0.2)
    melt_top = lava_mat('meltTop', scale=2.0, strength=12.0, crusted=0.15, hot=(1.0, 0.55, 0.1), white=(1.0, 0.92, 0.7), edge=False)
    pot = crucible('pot', (2.6, 12.0, 5.0), r=1.1, mat=ir, molten=melt_top, tilt=0.6)
    pour = ribbon('pour', [(1.55, 11.95, 5.7), (1.35, 11.95, 4.0), (1.25, 11.95, 2.0), (1.2, 11.95, 0.1)], 0.32, molten, widths=[0.36, 0.3, 0.26, 0.3])
    chan = ribbon('channel', [(1.2, 12.2, 0.04), (0.6, 9.0, 0.04), (-0.4, 5.0, 0.04), (0.2, 1.0, 0.04), (0.4, -3.0, 0.04)], 0.7, molten)
    splash = light('splash', loc=(1.2, 11.6, 0.6), energy=2500, colour=(1.0, 0.55, 0.2), radius=0.4)
    chan_l = light('chanL', kind='AREA', loc=(0, 5, 1.2), energy=500, colour=(1.0, 0.5, 0.15), size=6, look=(0, 5, 0))
    sparks = Sparks('sp', 140, (1.2, 11.9, 0.15), aim=(0, -0.4, 1), cone=1.0, speed=3.6, life=0.9, size=0.012, colour=(1.0, 0.7, 0.3), strength=60, seed=1)
    hammer = Sparks('hs', 60, (-4.5, 9.0, 1.1), aim=(0.3, -0.5, 1), cone=0.9, speed=3.0, life=0.7, size=0.01, colour=(1.0, 0.75, 0.35), strength=60, seed=2)
    steam = volume_box('steam', (10, 8, 8), (1, 11, 3.5), volume_mat('steam', 'smoke', density=0.08, colour=(0.35, 0.3, 0.28), scale=1.2, rise=0.5))
    warm = light('warm', kind='AREA', loc=(2, -2, 5), energy=500, colour=(1.0, 0.6, 0.35), size=6, look=(0, 6, 2))
    for lt_ in (chan_l, warm):
        lt_.data.specular_factor = 0.1
    cam = camera(lens=24, fstop=2.8, focus=9)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, lerpv((-1.8, -6.5, 2.6), (0.6, -1.8, 2.0), k), lerpv((0.0, 20, 4.4), (0.6, 20, 3.6), k))
        a = t * 0.35
        g1.rotation_euler.y = a
        g2.rotation_euler.y = -a * 22 / 12 + 0.13
        g3.rotation_euler.y = -t * 0.22
        tick_lava(molten, t, speed=0.9, bright=6.0)
        tick_lava(melt_top, t, speed=0.1)
        flicker(splash, t, 0.3, 2.0, 1)
        flicker(chan_l, t, 0.1, 0.8, 2)
        sparks.update(t, rate=0.9)
        # (a smith's hammer off in the dark, a shower of sparks on each blow)
        blow = (t % 1.1) / 1.1
        hammer.update(t, rate=1.0 if blow < 0.45 else 0.0)
        tick_volume(steam.data.materials[0], t)
    return at, 4.5


def crystal_deep(t, sc):
    """Golems 2 (4 s): the crystal deep under the forge, crystals crowding the foreground and pulsing in a slow wave of light; in their
    glow stand the golems, dormant, the colossus's veins answering; the camera sliding through the crystals."""
    reset(world_colour=(0.004, 0.004, 0.01), fog=0.012, fog_colour=(0.45, 0.5, 0.95), fog_aniso=0.4)
    backdrop('cave', 'crystal-cave', 34, y=30, bottom=-3.0, emit=0.5)
    ground('floor', stone_mat('floor', (0.01, 0.01, 0.016), rough=0.88, bump=0.5))
    blue = crystal_mat('blue', colour=(0.25, 0.55, 1.0), deep=(0.005, 0.01, 0.05))
    violet = crystal_mat('violet', colour=(0.65, 0.3, 1.0), deep=(0.02, 0.005, 0.05))
    cyan = crystal_mat('cyan', colour=(0.2, 0.95, 0.9), deep=(0.003, 0.03, 0.04))
    mats = [blue, violet, cyan]
    crys = []
    from stage import hash1
    for i in range(34):
        side = -1 if i % 2 else 1
        x = side * (1.6 + hash1(i, 1) * 5.0)
        y = 0.5 + hash1(i, 2) * 9.0
        h = 0.6 + hash1(i, 3) * 2.6
        m = mats[i % 3]
        c = crystal(f'c{i}', (x, y, -0.05), h=h, r=0.12 + h * 0.1, tilt=((hash1(i, 4) - 0.5) * 0.7, side * -(0.1 + hash1(i, 5) * 0.5)), turn=hash1(i, 6) * 3, mat=m)
        crys.append((c, y))
    lights = [light(f'cl{i}', loc=(x, y, 1.4), energy=300, colour=c, radius=0.5) for i, (x, y, c) in enumerate([(-3, 2, (0.3, 0.55, 1.0)), (3.5, 4, (0.65, 0.35, 1.0)), (-4, 7, (0.25, 0.9, 0.9)), (4, 9, (0.3, 0.55, 1.0))])]
    col, cm = figure('colossus', 'colossus', 5.2, (-1.6, 13.0, 0), emit=0.12, tint=(0.6, 0.65, 0.9))
    gol, gm = figure('golem', 'stone-golem', 4.6, (2.4, 15.0, 0), emit=0.08, tint=(0.38, 0.4, 0.6))
    rim = light('rim', kind='AREA', loc=(0, 19, 5), energy=1500, colour=(0.45, 0.55, 1.0), size=10, look=(0, 13, 2.5))
    rim.data.specular_factor = 0.15
    mist = volume_box('mist', (20, 20, 2.0), (0, 10, 0.5), volume_mat('mist', 'fog', density=0.14, colour=(0.5, 0.55, 1.0), scale=1.2, rise=0.03))
    motes = Embers('motes', 70, (-5, 0, 0), (5, 14, 5), size=0.018, colour=(0.45, 0.7, 1.0), strength=16, speed=0.25, seed=21)
    cam = camera(lens=28, fstop=1.8, focus=12)

    def at(t):
        k = ease(t / 4.0)
        aim(cam, (lerp(-1.2, 1.0, k), lerp(-3.2, -1.6, k), lerp(1.2, 1.6, k)), (lerp(-0.6, 0.4, k), 14, lerp(2.2, 2.6, k)))
        cam.data.dof.focus_distance = 14.0 - cam.location.y
        # (the wave of light rolling back through the crystals, away from the lens, and round again)
        for i, m in enumerate(mats):
            w = 0.5 + 0.5 * math.sin(t * 2.2 - i * 1.4)
            set_glow(m, 0.35 + 1.5 * w ** 2)
        for i, l in enumerate(lights):
            l.data.energy = 300 * (0.6 + 0.8 * (0.5 + 0.5 * math.sin(t * 2.2 - i * 0.9)))
        set_emit(cm, 0.12 + 0.22 * (0.5 + 0.5 * math.sin(t * 2.2 - 3.0)))
        tick_volume(mist.data.materials[0], t, drift=(0.05, 0))
        motes.update(t, density=0.9)
    return at, 4.0


def forge_titan(t, sc):
    """Golems 3 (5.5 s): the Forge Titan stands dark between the great wheels; his furnace heart catches, sparks bursting from it, the
    wheels behind him begin to turn and the molten channel at his feet flares; he is lit, towering; the camera low, pushing in and up."""
    reset(world_colour=(0.004, 0.003, 0.003), fog=0.005, fog_colour=(0.8, 0.5, 0.3), fog_aniso=0.4)
    backdrop('forge', 'forge', 34, y=32, bottom=-3.0, emit=0.3, tint=(0.8, 0.7, 0.65))
    ground('floor', forge_floor())
    ir = iron()
    wl = gear('wl', teeth=30, r=3.4, depth=0.45, mat=ir)
    wl.location = (-5.2, 12.5, 4.6)
    wr = gear('wr', teeth=26, r=2.9, depth=0.45, mat=ir)
    wr.location = (5.0, 12.0, 5.6)
    titan, tm = figure('titan', 'forge-titan', 8.0, (0, 9.0, 0), emit=0.0, tint=(0.05, 0.05, 0.07))
    molten = lava_mat('molten', scale=1.6, strength=4.0, crusted=0.2, hot=(1.0, 0.09, 0.0), white=(1.0, 0.36, 0.02))
    ribbon('channelL', [(-6, 8.0, 0.04), (-2.5, 7.6, 0.04), (-1.4, 4, 0.04), (-1.8, -3, 0.04)], 0.6, molten)
    ribbon('channelR', [(6, 8.0, 0.04), (2.5, 7.6, 0.04), (1.4, 4, 0.04), (1.8, -3, 0.04)], 0.6, molten)
    blue = crystal_mat('blue', colour=(0.3, 0.6, 1.0))
    from stage import hash1
    for i in range(10):
        side = -1 if i % 2 else 1
        crystal(f'c{i}', (side * (3.2 + hash1(i, 1) * 3), 2 + hash1(i, 2) * 6, -0.05), h=0.8 + hash1(i, 3) * 1.8, r=0.2, tilt=(0.2 * (hash1(i, 4) - 0.5), side * -0.3), mat=blue)
    heart = (0, 8.6, 4.6)
    furnace = light('furnace', loc=(heart[0], heart[1] - 0.6, heart[2]), energy=0, colour=(1.0, 0.5, 0.15), radius=0.6)
    key = light('key', kind='AREA', loc=(2.5, 3.0, 3.0), energy=0, colour=(1.0, 0.6, 0.3), size=5, look=(0, 9, 4))
    under = light('under', kind='AREA', loc=(0, 6.0, 0.5), energy=0, colour=(1.0, 0.45, 0.12), size=5, look=(0, 9, 6))
    back = light('back', kind='AREA', loc=(0, 16, 6), energy=1500, colour=(1.0, 0.5, 0.2), size=14, look=(0, 8, 3))
    burst = Sparks('burst', 160, heart, aim=(0, -1, 0.3), cone=1.2, speed=5.0, life=1.0, size=0.014, colour=(1.0, 0.7, 0.3), strength=70, seed=3)
    steam = volume_box('steam', (18, 12, 12), (0, 12, 5), volume_mat('steam', 'smoke', density=0.035, colour=(0.3, 0.26, 0.24), scale=1.1, rise=0.35))
    emb = Embers('emb', 90, (-6, 2, 0), (6, 12, 8), size=0.025, colour=(1.0, 0.55, 0.15), strength=18, speed=0.7, seed=31)
    for lt_ in (key, under, back):
        lt_.data.specular_factor = 0.15
    cam = camera(lens=21, fstop=2.4, focus=10)

    def at(t):
        k = ease(t / 5.5)
        wake = 1.4
        lit = ease(seg(t, wake, wake + 1.6))
        hit = thump(t, wake, 0.8) + 0.7 * thump(t, wake + 1.3, 0.6)
        s = shake(t, 0.06 * hit)
        aim(cam, (s[0], lerp(-5.5, -2.4, k), lerp(0.6, 0.9, k) + s[2]), (0, 9, lerp(2.8, 6.2, ease(seg(t, wake, 5.2)))))
        cam.data.dof.focus_distance = 9.0 - cam.location.y
        card_tint(tm, lerpv((0.05, 0.05, 0.07), (1.05, 1.0, 0.96), lit))
        set_emit(tm, lerp(0.0, 0.22, lit))
        titan.location.z = 4.0 + 0.05 * hit
        spin = ease(seg(t, wake + 0.3, wake + 2.4))
        # (the wheels: still, then winding up to speed; their angle the sum of the speed so far)
        ang = 0.0 if t < wake + 0.3 else (t - wake - 0.3) * 0.4 * spin
        wl.rotation_euler.y = ang
        wr.rotation_euler.y = -ang * 30 / 26
        furnace.data.energy = 2400 * ease(seg(t, wake - 0.3, wake + 0.4)) * (1 + 0.15 * wobble(t, 5))
        key.data.energy = 1500 * lit
        under.data.energy = 1100 * lit
        tick_lava(molten, t, speed=0.6, bright=lerp(2.5, 8.0, ease(seg(t, wake, wake + 1.0))))
        burst.update(t, rate=1.0 * ease(seg(t, wake, wake + 0.2)) * (1 - 0.7 * seg(t, wake + 1.2, wake + 2.4)), burst=0.8 * thump(t, wake, 1.0))
        tick_volume(steam.data.materials[0], t)
        emb.update(t, density=0.3 + 0.6 * lit, burst=0.6 * hit)
    return at, 5.5


SECONDS = {'ash_plain': 4.5, 'imp_ridge': 4.0, 'demon_lord': 5.5, 'shrine_steps': 4.5, 'parade': 4.5, 'oni_king': 5.0,
           'forge_hall': 4.5, 'crystal_deep': 4.0, 'forge_titan': 5.5}

FILMS = {
    'infernal-warlord': [ash_plain, imp_ridge, demon_lord],
    'yokai-warlord': [shrine_steps, parade, oni_king],
    'golems-warlord': [forge_hall, crystal_deep, forge_titan],
}


def main():
    """As EIDOLON-FILM's `film.py`: each frame rendered alone from its shot's time; RESUME keeps frames on disk, CHUNK stops after so many
    (the software graphics driver gives way after a hundred frames or so in one process)."""
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    resume = bool(os.environ.get('RESUME'))
    chunk = int(os.environ.get('CHUNK', '0'))
    start, done = 0, 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))
        want = lambda f, i: not ((only and f not in only) or (not only and i % step)) and not (resume and os.path.exists(os.path.join(out, f'f{f:04d}.png')))
        todo = [i for i in range(n) if want(start + i, i)]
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
