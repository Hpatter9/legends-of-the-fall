"""WARLORD-FILMS-1 (docs/notes/warlord-films-1.md): the warlord's arrival for three armies, the first time a save meets each army's last
boss, as three short films shot in Blender on the owner's paintings: the Orc Warband's Warlord (a warcamp at dusk, war drums, banners,
smoke), the Undead Legion's Lich King (a graveyard at night, a tolling bell, green ghost-light, mist, frost) and the Beast Packs' Boar King
(autumn plains at dusk, eyes in the grass, a howling pack, a stampede). Built on the shared kit (`tools/eidolon-film/stage.py`), imported and
never edited; the set pieces are `sets.py`.

Run (tools/warlord-films-1/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/warlord-films-1/film.py <film> <out dir>
    film     warlord-orcs | warlord-undead | warlord-beasts
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=8; RESUME=1 keeps frames on disk;
    CHUNK=60 stops (code 3) after sixty frames, so the software driver never runs long in one process
The frames land in <out dir>/<film>/f0000.png ...; post.py grades them, lays the captions and the sound and makes the mp4.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from stage import (FPS, Embers, Fire, aim, camera, clamp, crack_mat, ease, flame_mat, flicker, hash1, lerp, lerpv, light, plane,
                   render_frame, reset, seg, set_emit, stone_mat, tick_cracks, tick_flame, tick_volume, volume_box, volume_mat, wobble)
from props import worn_metal
from sets import (Banner, Eyes, Grass, Leaves, Wisps, backdrop, bell, belfry, carved_grave_mat, figure, grass_mat, grave_mat, gravestone, halo, stand,
                  war_drum)

FILM, OUT = sys.argv[-2], sys.argv[-1]


def ground(name, mat, w=60, d=70, z=0.0, y=25):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


def pulse(t, hits, decay=0.18):
    """How hard a beat is ringing at `t` (1 at a hit, dying away), from the hits' times."""
    v = 0.0
    for h in hits:
        if h <= t:
            v = max(v, math.exp(-(t - h) / decay))
    return v


HIDE = dict(colour=(0.36, 0.28, 0.17), mark_colour=(0.4, 0.025, 0.015))
RED = dict(colour=(0.3, 0.018, 0.012), mark_colour=(0.012, 0.008, 0.006), trim=(0.03, 0.02, 0.015))


def mud_mat(name, colour=(0.018, 0.012, 0.008), wet=0.0):
    """Trodden mud: dark, lumpy, with puddles (`wet`, the share of it) that catch the fires."""
    m = stone_mat(name, colour, rough=0.95, bump=0.8)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    if wet > 0:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        big = nt.nodes.new('ShaderNodeTexNoise')
        big.inputs['Scale'].default_value = 0.6
        big.inputs['Detail'].default_value = 4.0
        nt.links.new(tc.outputs['Object'], big.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.62 - wet * 0.3
        ramp.color_ramp.elements[0].color = (0.95, 0.95, 0.95, 1)
        ramp.color_ramp.elements[1].position = 0.66 - wet * 0.3
        ramp.color_ramp.elements[1].color = (0.28, 0.28, 0.28, 1)
        nt.links.new(big.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], p.inputs['Roughness'])
    return m


class BlueFlame:
    """A cold flame (the Lich King's staff, a grave's corpse-light): the kit's flame cards in ghost colours, with a light."""

    def __init__(self, name, loc, w=0.4, h=0.8, cards=2, energy=200, colour=(0.45, 0.75, 1.0), hot=(0.75, 0.92, 1.0), mid=(0.2, 0.5, 1.0), cool=(0.03, 0.08, 0.35), seed=0.0):
        self.mats, self.obs = [], []
        x, y, z = loc
        for i in range(cards):
            m = flame_mat(f'{name}{i}', seed=seed + i * 5.1, hot=hot, mid=mid, cool=cool, strength=3.0)
            ob = plane(f'{name}{i}', w * (1 - 0.2 * i), h * (1 - 0.15 * i), m)
            ob.location = (x, y + 0.01 * i, z + h * (1 - 0.15 * i) / 2)
            ob.rotation_euler = (0, 0, math.radians((i - (cards - 1) / 2) * 35))
            ob.visible_shadow = False
            self.mats.append(m)
            self.obs.append(ob)
        self.light = light(name + 'L', loc=(x, y - 0.2, z + h * 0.4), energy=energy, colour=colour, radius=0.2)

    def update(self, t, scale=1.0):
        for i, m in enumerate(self.mats):
            tick_flame(m, t * (1 + 0.1 * i), rise=1.4)
        for ob in self.obs:
            ob.scale = (scale, scale, scale) if scale > 0.001 else (0, 0, 0)
        flicker(self.light, t, 0.2, 1.2, 4.0, scale)


# ======================================================================================================================================
# The Orc Warband: "The Red Tusk Rides". A warcamp at dusk, war drums and banners in the smoke; the horde coming on; the Warlord.
# ======================================================================================================================================

# (the drums' beats in each shot, seconds from its start: a war rhythm, the same the sound lays, script.py)
ORC_BEATS_1 = [0.3, 0.9, 1.2, 1.5, 2.1, 2.7, 3.0, 3.3, 3.9, 4.2]
ORC_BEATS_2 = [0.0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6, 4.2]


def warcamp(t, sc):
    """Orcs 1 (4.5 s): the warcamp at dusk under a red sky; the camera trucks low past a war drum booming in the foreground, through banners
    rippling in the fires' heat, to orcs round a bonfire, the smoke of the camp rolling up behind them."""
    reset(world_colour=(0.01, 0.003, 0.002), fog=0.004, fog_colour=(0.6, 0.3, 0.16))
    backdrop('camp', 'warcamp', 48, (0, 40, 9.0), emit=0.6, tint=(1.0, 0.72, 0.58))
    ground('mud', mud_mat('mud'))
    drum, skin = war_drum('drum', (-1.5, 2.4, 0), r=0.75, h=1.15)
    drum2, skin2 = war_drum('drum2', (2.6, 6.0, 0), r=0.6, h=0.95)
    banners = [Banner('b0', (-3.4, 7.5, 0), h=6.5, seed=0.3, glow=0.38, **HIDE), Banner('b1', (3.6, 10.5, 0), h=7.0, seed=1.7, face=math.radians(-15), **RED),
               Banner('b2', (-0.6, 15.0, 0), h=7.5, cw=1.6, ch=3.0, seed=3.1, **HIDE), Banner('b3', (6.5, 17.0, 0), h=7.0, seed=4.4, **RED)]
    fire = Fire('bon', (0.6, 11.0, 0), w=2.4, h=3.8, cards=4, energy=4200, seed=1.0)
    fires = [Fire(f'f{i}', (x, y, 0), w=w, h=w * 1.7, cards=3, energy=2400, seed=2 + i * 2.7) for i, (x, y, w) in enumerate([(-5.5, 18, 3.0), (5.0, 21, 3.4), (-1.5, 24, 2.6)])]
    orcs = []
    for i, (key, x, y, h, mir) in enumerate([('orcGrunt', -1.4, 9.4, 2.5, False), ('orcChieftain', 2.5, 9.8, 2.6, True), ('orcGrunt', 4.4, 12.6, 2.4, True),
                                             ('orcGorrak', -3.4, 11.8, 2.5, False)]):
        ob, m = figure(f'orc{i}', key, h, (x, y, 0), emit=0.04, mirror=mir, tint=(0.8, 0.62, 0.55))
        orcs.append((ob, x, y))
    smoke = volume_box('smoke', (24, 14, 16), (0, 19, 8), volume_mat('smoke', 'smoke', density=1.1, colour=(0.06, 0.04, 0.035), scale=1.1, rise=0.5))
    haze = volume_box('haze', (26, 22, 2.5), (0, 12, 0.4), volume_mat('haze', 'fog', density=0.04, colour=(0.3, 0.16, 0.1), scale=1.0, rise=0.03))
    emb = Embers('emb', 110, (-7, 3, 0), (7, 18, 9), size=0.035, colour=(1.0, 0.35, 0.05), strength=16, speed=0.8, seed=11)
    # (the drum's face caught by the bonfire and by a low warm light from the camera's side)
    light('drumKey', kind='AREA', loc=(-3.5, -0.5, 2.6), energy=90, colour=(1.0, 0.5, 0.25), size=2.0, look=(-1.5, 2.4, 1.0))
    cam = camera(lens=22, fstop=2.2, focus=10)

    def at(t):
        k = ease(t / 4.5)
        p = pulse(t, ORC_BEATS_1)
        s = shake(t * 3, 0.012 * p)
        aim(cam, (lerp(-3.4, 0.4, k) + s[0], lerp(-1.8, 0.2, k), lerp(1.0, 1.35, k) + s[2]), (lerp(-0.6, 0.8, k), 12, lerp(2.1, 2.6, k)))
        cam.data.dof.focus_distance = lerp(9.5, 11.5, k)
        skin.location.z = 0.012 * p
        skin2.location.z = 0.01 * pulse(t, [b + 0.3 for b in ORC_BEATS_1])
        fire.update(t, scale=1.0 + 0.08 * p)
        fire.light.data.energy *= 1 + 0.35 * p
        for i, f in enumerate(fires):
            f.update(t + i * 0.9)
        for i, b in enumerate(banners):
            b.update(t + i * 0.7, wind=0.9)
        for i, (ob, x, y) in enumerate(orcs):
            # (they rock to the drum)
            stand(ob, x, y, 0.03 * pulse(t + i * 0.05, ORC_BEATS_1, 0.12))
        tick_volume(smoke.data.materials[0], t, drift=(0.15, 0))
        tick_volume(haze.data.materials[0], t)
        emb.update(t, density=0.85, wind=(0.12, 0))
    return at, 4.5


HORDE = [('orcGrunt', -2.6, 6.0, 2.5, False), ('orcChieftain', 0.2, 6.6, 2.7, True), ('orcGrunt', 2.8, 6.2, 2.5, True),
         ('orcGorrak', -4.6, 8.6, 2.6, False), ('orcGrunt', -1.3, 9.2, 2.5, True), ('orcGrunt', 1.6, 9.0, 2.5, False), ('orcChieftain', 4.4, 8.8, 2.6, True),
         ('orcGrunt', -3.2, 11.8, 2.5, True), ('orcGorrak', 0.0, 12.4, 2.6, False), ('orcGrunt', 3.0, 12.0, 2.5, False),
         ('orcGrunt', -5.6, 14.6, 2.5, False), ('orcGrunt', -1.6, 15.2, 2.5, False), ('orcChieftain', 1.8, 15.0, 2.6, True), ('orcGrunt', 5.4, 14.8, 2.5, True)]


def horde(t, sc):
    """Orcs 2 (4.5 s): the horde coming on through the smoke, rank after rank, the fires of the camp behind them and their banners over
    them, every step on the drum; the camera low before them, giving ground."""
    reset(world_colour=(0.01, 0.003, 0.002), fog=0.004, fog_colour=(0.6, 0.3, 0.16))
    backdrop('camp', 'warcamp', 48, (0, 42, 9.0), emit=0.38, tint=(1.0, 0.6, 0.45))
    ground('mud', mud_mat('mud'))
    orcs = []
    for i, (key, x, y, h, mir) in enumerate(HORDE):
        ob, m = figure(f'orc{i}', key, h, (x, y, 0), emit=0.1, mirror=mir, tint=(0.85, 0.7, 0.62))
        orcs.append((ob, x, y, i))
    banners = [Banner('b0', (-1.8, 10.5, 0), h=6.0, seed=0.9, **HIDE), Banner('b1', (3.4, 13.5, 0), h=6.6, seed=2.2, **RED), Banner('b2', (-4.6, 16, 0), h=7.0, seed=3.9, **HIDE)]
    fires = [Fire(f'f{i}', (x, y, 0), w=w, h=w * 1.8, cards=3, energy=3600, seed=i * 2.3) for i, (x, y, w) in enumerate([(-6, 21, 3.6), (1.5, 23, 4.4), (7.5, 20, 3.4), (-2.5, 26, 3.0)])]
    back = light('back', kind='AREA', loc=(0, 18, 3), energy=7000, colour=(1.0, 0.4, 0.12), size=10, look=(0, 0, 2), volume=0.15)
    back.data.specular_factor = 0.15
    key = light('key', kind='AREA', loc=(-5, -2, 3), energy=500, colour=(1.0, 0.55, 0.3), size=4, look=(0, 8, 1.5), volume=0.1)
    smoke = volume_box('smoke', (22, 16, 10), (0, 15, 4), volume_mat('smoke', 'smoke', density=0.7, colour=(0.06, 0.04, 0.035), scale=1.2, rise=0.35))
    emb = Embers('emb', 90, (-7, 2, 0), (7, 18, 8), size=0.04, colour=(1.0, 0.35, 0.05), strength=16, speed=0.7, seed=12)
    cam = camera(lens=24, fstop=2.0, focus=7)

    def at(t):
        k = ease(t / 4.5)
        march = t * 1.1
        p = pulse(t, ORC_BEATS_2, 0.15)
        s = shake(t * 2, 0.02 * p)
        aim(cam, (0.4 + s[0], lerp(-1.0, -2.2, k), 0.55 + s[2]), (0.0, 9, lerp(2.0, 2.3, k)))
        cam.data.dof.focus_distance = 6.6 - march * 0.4
        for ob, x, y, i in orcs:
            # (each step lands on a beat; the ranks a half-step apart)
            ph = (t / 0.6 + (i % 2) * 0.5) % 1.0
            stand(ob, x + 0.05 * math.sin(t * 5.2 + i), y - march, 0.07 * abs(math.sin(ph * math.pi)))
        for i, b in enumerate(banners):
            b.root.location.y = [10.5, 13.5, 16][i] - march
            b.root.location.z = 0.05 * abs(math.sin(t / 0.6 * math.pi + i))
            b.update(t + i, wind=1.1)
        for i, f in enumerate(fires):
            f.update(t + i * 1.3)
        flicker(back, t, 0.2, 0.8, 2.0)
        tick_volume(smoke.data.materials[0], t, drift=(0.1, -0.15))
        emb.update(t, density=0.8, wind=(0.1, -0.05))
    return at, 4.5


def warlord(t, sc):
    """Orcs 3 (6 s): the drums stop. The horde stands aside in two lines; pillars of fire roar up behind the smoke, and out of it walks the
    Warlord, step by heavy step, to stand over the camera; the earth jolts as he stops."""
    reset(world_colour=(0.01, 0.003, 0.002), fog=0.004, fog_colour=(0.6, 0.3, 0.16))
    backdrop('camp', 'warcamp', 48, (0, 42, 9.0), emit=0.3, tint=(1.0, 0.55, 0.4))
    ground('mud', mud_mat('mud'))
    for i, (key, x, y, h, mir) in enumerate([('orcGrunt', -3.4, 4.5, 2.5, False), ('orcGrunt', 3.5, 4.8, 2.5, True), ('orcChieftain', -4.2, 7.5, 2.6, False),
                                             ('orcGorrak', 4.4, 7.8, 2.6, True), ('orcGrunt', -5.0, 10.5, 2.5, False), ('orcGrunt', 5.2, 10.8, 2.5, True)]):
        figure(f'guard{i}', key, h, (x, y, 0), emit=0.06, mirror=mir, face=math.radians(25 if x < 0 else -25), tint=(0.8, 0.62, 0.55))
    banners = [Banner('b0', (-3.0, 9.0, 0), h=6.8, seed=1.3, glow=0.4, **HIDE), Banner('b1', (2.6, 9.4, 0), h=6.8, seed=2.6, glow=0.4, **HIDE)]
    boss, bm = figure('warlord', 'orcWarlord', 3.5, (0.2, 13, 0), emit=0.02)
    columns = [Fire(f'col{i}', (x, 14.5, 0), w=3.0, h=7.0, cards=4, energy=0, seed=7 + i * 3) for i, x in enumerate((-2.6, 2.8))]
    back = light('back', kind='AREA', loc=(0, 15, 4), energy=0, colour=(1.0, 0.38, 0.1), size=8, look=(0, 0, 2), volume=0.15)
    back.data.specular_factor = 0.15
    key = light('key', kind='AREA', loc=(-3, 1.0, 3.2), energy=0, colour=(1.0, 0.6, 0.35), size=3, look=(0, 6, 1.8), volume=0.1)
    smoke = volume_box('smoke', (18, 7, 9), (0, 11.5, 3.5), volume_mat('smoke', 'smoke', density=0.9, colour=(0.03, 0.022, 0.018), scale=1.3, rise=0.4))
    dust = volume_box('dust', (5, 4, 2.2), (0.2, 5.5, 0.6), volume_mat('dust', 'smoke', density=0.0, colour=(0.35, 0.22, 0.14), scale=2.0, rise=0.3))
    emb = Embers('emb', 120, (-6, 2, 0), (6, 16, 10), size=0.04, colour=(1.0, 0.35, 0.05), strength=16, speed=0.9, seed=13)
    cam = camera(lens=21, fstop=2.2, focus=9)
    steps = [1.3, 1.9, 2.5, 3.1, 3.7]

    def at(t):
        walk = ease(seg(t, 1.0, 3.9))
        y = lerp(13.0, 5.4, walk)
        lift = 0.1 * abs(math.sin(seg(t, 1.0, 3.9) * math.pi * 5)) * (1 - seg(t, 3.6, 3.9))
        stand(boss, 0.2, y, lift)
        set_emit(bm, lerp(0.02, 0.3, ease(seg(t, 1.2, 3.8))))
        roar = ease(seg(t, 0.6, 1.4))
        for i, c in enumerate(columns):
            c.update(t + i, scale=roar * (1 - 0.3 * seg(t, 4, 5.5)), rise=2.6)
        back.data.energy = 9000 * roar * (1 + 0.15 * wobble(t, 3))
        key.data.energy = 1400 * ease(seg(t, 1.8, 3.8))
        hit = pulse(t, steps, 0.12) * seg(t, 1.0, 3.9) + 2.2 * pulse(t, [3.9], 0.25)
        s = shake(t * 3, 0.025 * hit)
        k = ease(seg(t, 0.0, 5.5))
        aim(cam, (s[0], lerp(-2.6, -1.4, k), lerp(0.7, 0.55, k) + s[2]), (0.15, 6, lerp(2.0, 2.9, ease(seg(t, 1.5, 4.5)))))
        cam.data.dof.focus_distance = max(3.0, y - cam.location.y)
        smoke.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 0.9 * 3.0 * (1 - 0.45 * walk)
        tick_volume(smoke.data.materials[0], t, drift=(0.1, 0))
        dust.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 2.0 * pulse(t, [3.9], 0.6) * (t >= 3.9)
        tick_volume(dust.data.materials[0], t)
        for i, b in enumerate(banners):
            b.update(t + i, wind=0.8 + roar * 0.6)
        emb.update(t, density=0.5 + 0.5 * roar, burst=0.4 * roar * (1 - seg(t, 1.5, 3)), wind=(0.1, -0.1))
    return at, 6.0


# ======================================================================================================================================
# The Undead Legion: "The Graves Open". A belfry's bell tolling over a graveyard at night; the dead rising in green ghost-light; the Lich
# King in the mist as the frost spreads.
# ======================================================================================================================================

def graves(rng_seed, n, lo, hi, mat, avoid=None):
    """`n` gravestones scattered (fixed by `rng_seed`) over `lo` to `hi`, leaning this way and that, none within `avoid` (x, y, r)."""
    out = []
    for i in range(n * 3):
        if len(out) >= n:
            break
        h = lambda k: hash1(i, rng_seed + k)
        x = lerp(lo[0], hi[0], h(1))
        y = lerp(lo[1], hi[1], h(2))
        if avoid and (x - avoid[0]) ** 2 + (y - avoid[1]) ** 2 < avoid[2] ** 2:
            continue
        out.append(gravestone(f'g{rng_seed}_{i}', (x, y, 0), kind=int(h(3) * 3) % 3, h=lerp(0.8, 1.6, h(4)), mat=mat,
                              tilt=((h(5) - 0.5) * 0.35, (h(6) - 0.5) * 0.3), face=(h(7) - 0.5) * 0.6))
    return out


def earth_mat(name):
    return stone_mat(name, (0.01, 0.013, 0.012), rough=0.95, bump=0.7)


def belltower(t, sc):
    """Undead 1 (4.5 s): night. High in a ruined belfry the old bell swings and tolls; the camera sinks past it, down to the graveyard
    below, its stones leaning in the mist, green ghost-lights drifting between them, the moon over the chapel."""
    reset(world_colour=(0.004, 0.01, 0.012), fog=0.014, fog_colour=(0.35, 0.6, 0.6), fog_aniso=0.5)
    backdrop('yard', 'graveyardTop', 44, (0, 32, 13.4), emit=0.55, tint=(0.75, 0.95, 0.92))
    ground('earth', earth_mat('earth'))
    bronze = worn_metal('bronze', (0.32, 0.24, 0.1), rough=0.4, grime=0.7, scale=8.0)
    b = bell('bell', bronze, scale=0.9)
    b.location = (0.0, 2.2, 5.0)
    belfry('frame', (0.0, 2.2, 5.0), h=5.0, w=2.6)
    gm = grave_mat('stone', colour=(0.16, 0.17, 0.16))
    graves(1, 70, (-9, 4), (9, 29), gm)
    light('moon', kind='SUN', loc=(-8, 30, 14), energy=2.2, colour=(0.6, 0.85, 1.0), look=(0, 0, 0))
    light('fill', kind='SUN', loc=(-6, -20, 12), energy=1.4, colour=(0.45, 0.75, 0.7), look=(0, 0, 0))
    light('bellRim', kind='AREA', loc=(2.5, 5.5, 6.5), energy=900, colour=(0.55, 0.9, 1.0), size=2.5, look=(0, 2.2, 4.4))
    light('bellKey', kind='AREA', loc=(-2.0, -1.0, 4.5), energy=260, colour=(0.6, 1.0, 0.7), size=2.0, look=(0, 2.2, 4.4))
    mist = volume_box('mist', (30, 46, 3.0), (0, 26, 0.8), volume_mat('mist', 'fog', density=0.045, colour=(0.45, 0.7, 0.66), scale=1.0, rise=0.05))
    wisps = Wisps('wisp', 26, (-6, 6, 0.3), (6, 22, 2.2), strength=3, size=0.06, lights=3, energy=160, seed=1)
    cam = camera(lens=24, fstop=2.0, focus=3)

    def at(t):
        k = ease(seg(t, 0.3, 4.5))
        # (the bell's swing, toward the camera and back; it tolls at each end, 0.5 s and 2.5 s)
        b.rotation_euler.x = 0.42 * math.sin(math.pi * (t - 0.5) / 2.0 + math.pi / 2) * (1 - 0.25 * seg(t, 2.5, 4.5))
        aim(cam, (lerp(1.6, 0.4, k), lerp(-1.4, -2.6, k), lerp(5.2, 1.6, k)), lerpv((0.0, 2.2, 4.2), (0.0, 16, 1.5), k))
        cam.data.dof.focus_distance = lerp(3.4, 13.0, ease(seg(t, 1.2, 4.2)))
        tick_volume(mist.data.materials[0], t, drift=(0.08, 0))
        wisps.update(t)
    return at, 4.5


def rising(t, sc):
    """Undead 2 (4.5 s): low among the graves; the earth cracks with green light, and the dead climb out of it, the skeletons and their
    captain, bones clattering, the ghost-light pouring up past them."""
    reset(world_colour=(0.003, 0.008, 0.009), fog=0.014, fog_colour=(0.3, 0.6, 0.5), fog_aniso=0.4)
    backdrop('yard', 'graveyardTop', 44, (0, 32, 13.4), emit=0.4, tint=(0.65, 0.92, 0.85))
    floor = ground('earth', crack_mat('earth', colour=(0.03, 0.035, 0.03), scale=2.6, glow=(0.25, 1.0, 0.45), seam=0.035, rough=0.95), y=20)
    gm = grave_mat('stone')
    for i, (x, y, kind, h, tl) in enumerate([(-2.6, 2.6, 0, 1.3, (0.12, 0.05)), (2.4, 3.4, 1, 1.5, (-0.1, -0.12)), (-4.0, 7.0, 2, 1.6, (0.0, 0.1)),
                                             (3.8, 8.0, 0, 1.2, (0.15, 0.0)), (-1.2, 13.0, 1, 1.4, (0, -0.1)), (5.5, 12.5, 2, 1.5, (0.1, 0.1))]):
        gravestone(f'near{i}', (x, y, 0), kind, h, gm, tl)
    graves(5, 24, (-8, 14), (8, 26), gm)
    dead = []
    for i, (key, x, y, h, mir, at_) in enumerate([('skeleton', -1.4, 5.4, 2.3, False, 0.4), ('skeleton', 1.5, 6.8, 2.3, True, 0.9),
                                                  ('skeleton', -3.0, 9.6, 2.2, True, 1.5), ('boneCaptain', 0.4, 10.6, 2.7, False, 1.9),
                                                  ('skeleton', 3.2, 11.4, 2.2, False, 2.3)]):
        ob, m = figure(f'dead{i}', key, h, (x, y, -h), emit=0.1, mirror=mir, tint=(0.75, 0.95, 0.85))
        glow = light(f'under{i}', loc=(x, y - 0.6, 0.15), energy=0, colour=(0.3, 1.0, 0.5), radius=0.6)
        dead.append((ob, m, x, y, h, at_, glow))
    mist = volume_box('mist', (22, 24, 1.8), (0, 12, 0.5), volume_mat('mist', 'fog', density=0.06, colour=(0.45, 0.8, 0.65), scale=1.4, rise=0.06))
    wisps = Wisps('wisp', 60, (-5, 3, 0), (5, 13, 4), strength=3, size=0.04, lights=0, seed=2)
    light('moon', kind='SUN', loc=(-8, 30, 14), energy=1.8, colour=(0.6, 0.85, 1.0), look=(0, 0, 0))
    light('fill', kind='AREA', loc=(-3, -2, 2.5), energy=260, colour=(0.4, 0.9, 0.6), size=4, look=(0, 6, 0.5), volume=0.1)
    cam = camera(lens=22, fstop=1.9, focus=7)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(0.6, -0.2, k), lerp(-2.6, -0.6, k), lerp(0.55, 0.9, k)), (0, 8, lerp(0.9, 1.8, k)))
        cam.data.dof.focus_distance = lerp(8.0, 8.5, k)
        tick_cracks(floor.data.materials[0], ease(seg(t, 0.0, 3.5)), reach=14.0, bright=9)
        for i, (ob, m, x, y, h, at_, glow) in enumerate(dead):
            r = ease(seg(t, at_, at_ + 1.6))
            # (clawing up: a lurch on the way, a sway once out)
            stand(ob, x + 0.05 * math.sin(t * 3 + i), y, lerp(-h, 0.0, r) - 0.06 * math.sin(r * math.pi * 3) * (1 - r))
            ob.rotation_euler.y = 0.08 * math.sin(r * math.pi * 2 + i) * (1 - 0.6 * r)
            set_emit(m, 0.08 + 0.22 * r)
            glow.data.energy = 700 * math.sin(math.pi * clamp(r * 1.2)) + 150 * r
        tick_volume(mist.data.materials[0], t, drift=(0.06, 0))
        wisps.update(t, density=0.4 + 0.6 * seg(t, 0.3, 3.0))
    return at, 4.5


def lich(t, sc):
    """Undead 3 (6 s): the frost runs over the ground towards the camera; the mist parts, and between two great stones stands the Lich King,
    his staff's cold flame catching, the ghost-lights circling him; the camera low, easing in and up to him."""
    reset(world_colour=(0.003, 0.006, 0.012), fog=0.012, fog_colour=(0.35, 0.55, 0.75), fog_aniso=0.4)
    backdrop('yard', 'graveyardTop', 44, (0, 32, 13.4), emit=0.32, tint=(0.55, 0.8, 1.0))
    floor = ground('frost', crack_mat('frost', colour=(0.02, 0.025, 0.035), scale=2.4, glow=(0.45, 0.8, 1.0), seam=0.025, rough=0.75), y=20)
    gm = grave_mat('stone', colour=(0.08, 0.09, 0.1))
    # (the two great stones either side of him: carved, chipped and mossed, and kept dark, so the Lich is the brightest thing there)
    gravestone('pillarL', (-2.5, 7.5, 0), 2, 3.0, carved_grave_mat('carvedL', 3.0 * 0.55, 3.0, colour=(0.028, 0.032, 0.034), moss=(0.012, 0.026, 0.01)), (0.0, 0.08), chip=0.05)
    gravestone('pillarR', (2.7, 7.8, 0), 2, 2.7, carved_grave_mat('carvedR', 2.7 * 0.55, 2.7, colour=(0.028, 0.032, 0.034), moss=(0.012, 0.026, 0.01)), (0.0, -0.1), chip=0.05)
    graves(9, 26, (-8, 10), (8, 26), gm, avoid=(0, 9, 3))
    boss, bm = figure('lich', 'lichKing', 3.7, (0, 6.5, 0), emit=0.05)
    w = 3.7 * 981 / 1529
    # (the staff's head in the painting, where its blue fire is: 78% across, 7% down)
    sx, sz = -w / 2 + w * 0.78, 3.7 * (1 - 0.07)
    staff = BlueFlame('staff', (sx, 6.45, sz - 0.25), w=0.5, h=0.9, energy=0, seed=2.0)
    rim = light('rim', kind='AREA', loc=(0, 11, 3.2), energy=0, colour=(0.5, 0.8, 1.0), size=5, look=(0, 0, 3.0), volume=0.2)
    key = light('key', kind='AREA', loc=(2.5, 2.0, 3.0), energy=0, colour=(0.55, 0.85, 1.0), size=2.5, look=(0, 6.5, 2.0), volume=0.1)
    light('green', loc=(-1.5, 9, 1.2), energy=600, colour=(0.3, 1.0, 0.5), radius=1.0)
    mist = volume_box('mist', (16, 9, 4.0), (0, 6.6, 1.6), volume_mat('mist', 'fog', density=0.5, colour=(0.35, 0.5, 0.6), scale=1.3, rise=0.08))
    low = volume_box('low', (24, 20, 1.2), (0, 10, 0.3), volume_mat('low', 'fog', density=0.05, colour=(0.3, 0.42, 0.55), scale=1.6, rise=0.03))
    wisps = Wisps('wisp', 40, (-4, 3, 0.2), (4, 10, 4), colour=(0.45, 1.0, 0.75), strength=3, size=0.035, lights=2, energy=120, seed=3)
    cam = camera(lens=24, fstop=2.0, focus=7)

    def at(t):
        k = ease(t / 5.5)
        aim(cam, (lerp(-0.5, 0.0, k), lerp(-2.8, -0.6, k), lerp(0.45, 0.75, k)), (0, 6.5, lerp(1.4, 2.7, ease(seg(t, 0.8, 5.0)))))
        cam.data.dof.focus_distance = 6.5 - cam.location.y
        tick_cracks(floor.data.materials[0], ease(seg(t, 0.0, 2.6)), reach=12.0, bright=1.0)
        reveal = ease(seg(t, 1.2, 3.4))
        mist.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 0.6 * 3.0 * (1 - 0.8 * reveal)
        tick_volume(mist.data.materials[0], t, drift=(0.25, 0))
        tick_volume(low.data.materials[0], t, drift=(0.1, 0))
        set_emit(bm, lerp(0.05, 0.34, reveal))
        ignite = ease(seg(t, 2.6, 3.2))
        staff.update(t, scale=ignite)
        staff.light.data.energy = 650 * ignite * (1 + 0.2 * wobble(t, 5))
        rim.data.energy = 1800 * (0.2 + 0.8 * reveal)
        key.data.energy = 500 * reveal
        wisps.update(t, swirl=(0, 6.2, 0.4, 1.6, 3.5), scale=0.6 + 0.4 * reveal)
    return at, 6.0


# ======================================================================================================================================
# The Beast Packs: "The Thundering Herd". Autumn plains at dusk; eyes in the tall grass; the pack howling on a ridge at moonrise; the
# stampede, and the Boar King out of its dust.
# ======================================================================================================================================

EYES = [(-1.4, 5.5, 0.95, 0.9), (1.7, 7.0, 1.0, 1.4), (-3.4, 8.5, 1.05, 1.8), (0.3, 10.0, 1.0, 2.2), (3.0, 10.5, 1.1, 2.5), (-2.0, 12.0, 1.05, 2.8),
        (4.8, 13.0, 1.15, 3.1), (-4.8, 12.5, 1.1, 3.3), (1.1, 14.0, 1.15, 3.5)]


def grassland(t, sc):
    """Beasts 1 (4.5 s): the autumn plains as the sun goes, the camera skimming the tops of the tall grass, leaves blowing through it; one
    pair of eyes opens in the dark of it, then another, and another."""
    reset(world_colour=(0.02, 0.01, 0.006), fog=0.008, fog_colour=(0.85, 0.5, 0.28), fog_aniso=0.6)
    backdrop('sky', 'autumnSky', 64, (0, 48, 13.5), emit=0.7, tint=(1.0, 0.8, 0.6))
    ground('soil', mud_mat('soil', (0.03, 0.02, 0.01), wet=0))
    grass = Grass('grass', 30000, (-10, -0.5), (10, 26), h=(0.7, 1.2), seed=1,
                  mat=grass_mat('grassM', root=(0.012, 0.009, 0.005), tip=(0.5, 0.33, 0.1), h=1.2, glow=1.4))
    eyes = Eyes('eye', EYES, strength=60, size=0.05)
    leaves = Leaves('leaf', 70, (-4, 0.5, 0.6), (4, 9, 4.5), size=0.07, seed=1)
    light('sun', kind='SUN', loc=(0, 40, 6), energy=2.6, colour=(1.0, 0.55, 0.25), look=(0, 0, 0))
    light('fill', kind='SUN', loc=(-6, -10, 8), energy=0.35, colour=(0.55, 0.5, 0.75), look=(0, 0, 0))
    haze = volume_box('haze', (30, 34, 3), (0, 18, 1.2), volume_mat('haze', 'fog', density=0.06, colour=(0.85, 0.5, 0.3), scale=1.0, rise=0.03))
    cam = camera(lens=30, fstop=2.4, focus=8)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(-0.4, 0.3, k), lerp(-2.0, 0.2, k), lerp(1.45, 1.3, k)), (lerp(-0.3, 0.4, k), 14, lerp(1.6, 1.3, k)))
        cam.data.dof.focus_distance = lerp(9.0, 9.5, k)
        grass.update(t, wind=0.9, gust=(0.9, -0.2))
        eyes.update(t)
        leaves.update(t, wind=(1.0, 0.2), speed=1.0)
        tick_volume(haze.data.materials[0], t)
    return at, 4.5


def ridge_mesh(name, mat):
    """A long hill's crest across the frame: a grid raised into a ridge, its top line wandering, its slope towards the camera. Returns it,
    the crest's place (y) and height at x, and the ground's height at (x, y)."""
    crest = lambda x: 9.0 + 0.8 * math.sin(x * 0.25) + 0.4 * math.sin(x * 0.7 + 1)
    top = lambda x: 3.2 + 0.5 * math.sin(x * 0.3 + 2) + 0.25 * math.sin(x * 1.1)

    def height(x, y):
        c, tp = crest(x), top(x)
        z = tp * math.exp(-((y - c) / 3.2) ** 2) if y < c else tp * math.exp(-((y - c) / 5.0) ** 2)
        return z + 0.06 * math.sin(x * 2.3 + y * 1.7)
    nx, ny = 90, 40
    vs = []
    for j in range(ny):
        for i in range(nx):
            x = -22 + 44 * i / (nx - 1)
            y = 0 + 18 * j / (ny - 1)
            vs.append((x, y, height(x, y)))
    fs = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    from stage import link
    return link(bpy.data.objects.new(name, me)), crest, top, height


def howl(t, sc):
    """Beasts 2 (4.5 s): moonrise over a ridge; the pack stands black against the sky along its crest, the wind in its grass; the alpha
    throws back its head and howls, and the others answer."""
    reset(world_colour=(0.012, 0.01, 0.02), fog=0.004, fog_colour=(0.55, 0.45, 0.6))
    # (the plains' sky, its moon risen over the ridge just right of the alpha)
    backdrop('sky', 'plainsSky', 64, (-6.9, 46, 22.6), emit=0.75, tint=(0.8, 0.75, 0.95))
    hill, crest, top, height = ridge_mesh('ridge', mud_mat('hill', (0.012, 0.01, 0.008), wet=0))
    grass = Grass('grass', 26000, (-14, 1.0), (14, 11.5), h=(0.35, 0.8), seed=2, zf=height,
                  mat=grass_mat('grassM', root=(0.008, 0.008, 0.01), tip=(0.22, 0.2, 0.24), h=4.0))
    pack = []
    for i, (key, x, h, mir, tint) in enumerate([('wolfWhite', -2.3, 2.2, False, (0.6, 0.6, 0.75)), ('alphaWolf', 0.1, 2.8, False, (0.7, 0.68, 0.85)),
                                                ('alphaWolf', 1.9, 2.1, True, (0.35, 0.32, 0.42)), ('wolfWhite', 3.4, 1.9, True, (0.6, 0.38, 0.35))]):
        y = crest(x) - 0.4
        ob, m = figure(f'wolf{i}', key, h, (x, y, top(x) - 0.25), emit=0.34, mirror=mir, tint=tint)
        # (the moon behind them: a cold rim of light round each, so they read as wolves, not shapes)
        halo(f'wolfRim{i}', key, ob, colour=(0.62, 0.72, 1.0), strength=1.5, grow=7, soft=6, lift=0.05)
        pack.append((ob, m, x, y, top(x) - 0.25))
    rim = light('rim', kind='AREA', loc=(-1, 15, 5), energy=2500, colour=(0.75, 0.8, 1.0), size=10, look=(0, 0, 3), volume=0.2)
    light('moon', kind='SUN', loc=(0, 30, 10), energy=0.4, colour=(0.7, 0.75, 1.0), look=(0, 0, 0))
    light('fill', kind='SUN', loc=(0, -20, 4), energy=0.2, colour=(0.5, 0.5, 0.8), look=(0, 0, 0))
    leaves = Leaves('leaf', 40, (-5, 0, 0.5), (5, 8, 6), size=0.08, seed=2)
    haze = volume_box('haze', (34, 10, 3), (0, 14, 3.0), volume_mat('haze', 'fog', density=0.06, colour=(0.6, 0.6, 0.8), scale=1.0, rise=0.03))
    cam = camera(lens=30, fstop=2.8, focus=10)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(-0.5, 0.2, k), lerp(-3.2, -2.0, k), lerp(0.9, 1.1, k)), (0.2, 9, lerp(3.8, 4.2, k)))
        cam.data.dof.focus_distance = 8.8 - cam.location.y
        grass.update(t, wind=0.8, gust=(1.0, 0.1))
        for i, (ob, m, x, y, z) in enumerate(pack):
            # (the alpha rears into its howl at 1.0 s; the others lift their heads after it)
            lift = ease(seg(t, 1.0 + 0.5 * i, 1.6 + 0.5 * i)) * (1 - 0.6 * ease(seg(t, 3.8, 4.5)))
            stand(ob, x, y, z + 0.1 * lift)
            ob.rotation_euler.y = (-0.06 if i % 2 else 0.06) * lift
            set_emit(m, 0.34 + 0.08 * lift)
        flicker(rim, t, 0.05, 0.3, 2.0)
        leaves.update(t, wind=(1.3, 0.3), speed=0.9)
        tick_volume(haze.data.materials[0], t, drift=(0.1, 0))
    return at, 4.5


HERD = [('boarKing', -4.5, 2.8, False), ('boarKing', 3.8, 3.0, True), ('alphaWolf', -1.8, 2.6, False), ('wolfWhite', 2.0, 2.5, True),
        ('boarKing', -7.0, 2.7, True), ('boarKing', 6.8, 2.7, False), ('boarKing', 0.6, 3.1, False), ('alphaWolf', -3.2, 2.4, True)]


def stampede(t, sc):
    """Beasts 3 (6 s): the ground shakes; a wall of dust rolls over the plain towards the camera, the herd dark inside it, beasts and
    the pack at a gallop; out of it bursts the Boar King, and skids to a stop over the camera, leaves and dust whirling round him."""
    reset(world_colour=(0.02, 0.012, 0.007), fog=0.008, fog_colour=(0.85, 0.55, 0.32), fog_aniso=0.6)
    backdrop('sky', 'autumnSky', 72, (0, 50, 19.0), emit=0.6, tint=(1.0, 0.72, 0.5))
    ground('soil', mud_mat('soil', (0.03, 0.02, 0.01), wet=0))
    grass = Grass('grass', 26000, (-10, -0.5), (10, 22), h=(0.4, 0.8), seed=3,
                  mat=grass_mat('grassM', root=(0.012, 0.009, 0.005), tip=(0.5, 0.33, 0.1), h=0.8, glow=1.2))
    herd = []
    for i, (key, x, h, mir) in enumerate(HERD):
        ob, m = figure(f'herd{i}', key, h, (x, 30, 0), emit=0.06, mirror=mir, tint=(0.3, 0.2, 0.14))
        herd.append((ob, x, i))
    boss, bm = figure('boar', 'boarKing', 3.4, (0.0, 20, 0), emit=0.02)
    dust = volume_box('dust', (30, 10, 8), (0, 26, 3.5), volume_mat('dust', 'smoke', density=2.0, colour=(0.95, 0.68, 0.42), scale=0.9, rise=0.25))
    glow = light('dustGlow', loc=(0, 30, 3), energy=0, colour=(1.0, 0.6, 0.3), radius=3.0)
    puff = volume_box('puff', (6, 4, 2.6), (0, 5.2, 0.9), volume_mat('puff', 'smoke', density=0.0, colour=(0.75, 0.55, 0.35), scale=1.8, rise=0.5))
    leaves = Leaves('leaf', 80, (-5, 0.5, 0.3), (5, 9, 4.5), size=0.075, seed=3)
    light('sun', kind='SUN', loc=(-10, 40, 5), energy=2.6, colour=(1.0, 0.55, 0.25), look=(0, 0, 0))
    light('fill', kind='SUN', loc=(-6, -10, 8), energy=0.35, colour=(0.55, 0.5, 0.75), look=(0, 0, 0))
    key = light('key', kind='AREA', loc=(-3, 1.0, 3.5), energy=0, colour=(1.0, 0.62, 0.35), size=3, look=(0, 5, 1.8), volume=0.1)
    cam = camera(lens=24, fstop=2.4, focus=10)
    stop = 3.6

    def at(t):
        roll = ease(seg(t, 0.0, 2.4))
        dust.location.y = lerp(27, 17, roll)
        dust.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 2.0 * 3.0 * (1 - 0.3 * seg(t, 3.0, 5.5))
        glow.location.y = dust.location.y + 3
        glow.data.energy = 30000 * (0.6 + 0.4 * roll)
        tick_volume(dust.data.materials[0], t, rise=0.4, drift=(0, -0.8))
        for ob, x, i in herd:
            # (at a gallop inside the dust, never quite out of it)
            yy = lerp(30, 19.0 + (i % 3) * 1.3, roll) - 0.4 * math.sin(t * 2 + i)
            stand(ob, x, yy, 0.25 * abs(math.sin(t * 7.5 + i * 1.3)))
        charge = seg(t, 1.6, stop)
        y = lerp(19.0, 5.6, 1 - (1 - charge) ** 1.6)
        stand(boss, 0.0, y, 0.22 * abs(math.sin(t * 7.0)) * (1 - seg(t, stop - 0.3, stop)))
        boss.rotation_euler.y = 0.05 * math.sin(t * 7.0) * (1 - seg(t, stop - 0.3, stop))
        set_emit(bm, lerp(0.02, 0.3, ease(seg(t, 2.0, stop))))
        key.data.energy = 1300 * ease(seg(t, 2.2, stop))
        skid = pulse(t, [stop], 0.7) * (t >= stop - 0.1)
        puff.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 2.4 * skid
        puff.location.y = y - 0.3
        tick_volume(puff.data.materials[0], t, rise=0.6, drift=(0.6, 0.5))
        rumble = 0.012 + 0.03 * seg(t, 0.5, 3.0) * (1 - seg(t, stop + 0.2, 5.0))
        s = shake(t * 3, rumble + 0.06 * pulse(t, [stop], 0.3))
        k = ease(t / 5.5)
        aim(cam, (s[0], lerp(-2.4, -1.4, k), lerp(1.05, 0.95, k) + s[2]), (0, 8, lerp(1.8, 2.6, ease(seg(t, 2.0, 4.5)))))
        cam.data.dof.focus_distance = max(3.0, y - cam.location.y)
        grass.update(t, wind=0.9 + 0.6 * roll, gust=(0.4, -0.9), part=(0.0, y - 0.3, 2.2, 1.0))
        leaves.update(t, wind=(0.6, -1.2), speed=1.2, gust=skid)
    return at, 6.0


FILMS = {
    'warlord-orcs': [warcamp, horde, warlord],
    'warlord-undead': [belltower, rising, lich],
    'warlord-beasts': [grassland, howl, stampede],
}
SECONDS = {f.__name__: s for f, s in [(warcamp, 4.5), (horde, 4.5), (warlord, 6.0), (belltower, 4.5), (rising, 4.5), (lich, 6.0),
                                      (grassland, 4.5), (howl, 4.5), (stampede, 6.0)]}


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
        want = lambda f, i: (f in only) if only else (i % step == 0)
        todo = [i for i in range(n) if want(start + i, i) and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))]
        if not todo:
            start += n
            continue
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
