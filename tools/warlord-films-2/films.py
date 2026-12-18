"""WARLORD-FILMS-2 (docs/notes/warlord-films-2.md): the warlord's arrival for three armies, the first time a save meets each army's last
boss: the Wildwood's Grove Spearlord, the Labyrinth's Minotaur Champion and the Ogre Clans' Horned Ogre. Shot in Blender on EIDOLON-FILM's
stage (`tools/eidolon-film/stage.py`) with this folder's additions (`kit.py`), each film three shots, each shot building its own scene and
moving everything by its time `t`.

Run (make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/warlord-films-2/films.py <film> <out dir>
    film     wildwood-warlord | labyrinth-warlord | ogres-warlord
    FRAMES=0,30,60   only those frames; STEP=6 every sixth; W=360 H=640 a quick small look; SAMPLES=8; RESUME=1 keeps frames on disk;
    CHUNK=60 stops after sixty frames (code 3), so make.sh runs each film as several short processes
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(1, os.path.join(HERE, '..', 'eidolon-film'))
import bpy
from stage import (FPS, Embers, Fire, aim, box, camera, clamp, ease, flicker, glow_mat, lerp, lerpv, light, mesh_op, metal_mat, plane,
                   render_frame, reset, seg, set_emit, stone_mat, tick_volume, volume_box, volume_mat, wobble, hash1)
from kit import (bonfire_wood, Burst, Drift, Root, floor_mat, leaf_litter, wet_bark_mat, arc_wall, sconce, backdrop, beam, tick_beam, size, bark_mat, block_mat, figure, ground_mat, rock, rock_mat, set_tint, snow_mat, tick_water,
                 water_mat)

FILM, OUT = sys.argv[-2], sys.argv[-1]
_light = light
_reset = reset


def reset(*a, **kw):
    """The kit's empty scene, but without the volume's shadows: with them, a sun's light is lost crossing the whole depth of a scene's fog
    and the ground under the moon goes black."""
    sc = _reset(*a, **kw)
    sc.eevee.use_volumetric_shadows = False
    return sc


def light(name, kind='POINT', **kw):
    """The kit's light; a broad (area) light lights the set without a glare of its own on the wet ground and water."""
    ob = _light(name, kind, **kw)
    if kind == 'AREA':
        ob.data.specular_factor = 0.0
    return ob


def floor(name, mat, w=60, d=80, z=0.0, y=20.0):
    ob = plane(name, w, d, mat)
    ob.rotation_euler = (math.radians(-90), 0, 0)
    ob.location = (0, y, z)
    return ob


def mist_box(name, size, loc, **kw):
    """A volume of mist or smoke in a box whose faces are see-through: with ray-traced reflections on, a volume's box is otherwise
    reflected in the water as a solid white slab."""
    m = volume_mat(name, **kw)
    nt = m.node_tree
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    nt.links.new(tr.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    ob = volume_box(name, size, loc, m)
    ob.visible_glossy = False
    return ob


def quiet(*fires, volume=0.12, spec=None):
    """Fires whose lights scatter little in the fog (a strongly lit volume comes out in a checker on the software driver); `spec` 0 keeps
    a fire's light from shining as a disc in water."""
    for f in fires:
        f.light.data.volume_factor = volume
        if spec is not None:
            f.light.data.specular_factor = spec
    return fires


def shake(t, amount, seed=3.0):
    return (wobble(t, seed, 2.5) * amount, 0.0, wobble(t, seed + 4.0, 2.2) * amount)


def raytrace(on=True):
    """EEVEE's ray-traced reflections (the black water, the wet stone), at the cheapest settings that hold."""
    ee = bpy.context.scene.eevee
    ee.use_raytracing = on
    try:
        ee.ray_tracing_method = 'SCREEN'
        ee.ray_tracing_options.resolution_scale = '2'
    except Exception:
        pass


# ======================================================================================================================================
# THE WILDWOOD. Eerie and alive: the mire at dusk, the roots that move, spores and fireflies in a green-gold gloom; the grove parts and the
# Grove Spearlord stands in its heart.
# ======================================================================================================================================

GLOOM = (0.32, 0.42, 0.16)
GOLD = (1.0, 0.78, 0.32)


def arch_root(i, x0, y0, x1, y1, h, sway=0.15, seed=0.0, sink=-0.6):
    """A root arching out of the water and back into it (`x0, y0` to `x1, y1`, `h` high), stirring a little as if breathing."""
    def path(s, t):
        w = wobble(t * 0.35, seed + i, 0.6) * sway
        x = lerp(x0, x1, s) + math.sin(s * math.pi * 2 + seed) * 0.4
        y = lerp(y0, y1, s) + math.sin(s * 5 + seed) * 0.3
        z = sink + math.sin(s * math.pi) * h * (1 + w) + math.sin(s * 9 + t * 0.8 + seed) * 0.05
        return (x, y, z)
    return path


def hang(x, y, top, length, seed):
    """A strand of moss hanging from a bough, swaying."""
    def path(s, t):
        sw = math.sin(t * 0.7 + seed) * 0.25 * s * s
        return (x + sw, y + math.sin(t * 0.5 + seed * 2) * 0.1 * s, top - length * s)
    return path


def trunk(name, x, y, r, mat, lean=0.0, z0=-0.5, h=18.0):
    """A great tree trunk, near the lens and out of focus: the frame's dark edges, what the camera moves past."""
    return Root(name, lambda s, t: (x + math.sin(s * 3 + y) * 0.35 + lean * s * h, y + math.sin(s * 2 + x) * 0.3, z0 + s * h), n=6, r0=r, r1=r * 0.55, mat=mat)


def mire(t, sc):
    """Wildwood 1 (4.5 s): low over the black water of the mire at dusk, gliding under a root that arches out of it, between hanging moss;
    fireflies blink, spores drift up; far off, shafts of gold fall where the grove is."""
    reset(world_colour=(0.004, 0.006, 0.003), fog=0.006, fog_colour=(0.45, 0.55, 0.25), fog_aniso=0.5)
    raytrace()
    backdrop('swamp', 'swamp', 26, (0, 30, 5.0), emit=0.55, tint=(0.8, 0.95, 0.65))
    water = floor('water', water_mat('water'), y=14, d=34)
    bark = bark_mat('bark', mossy=0.6)
    roots = [Root(f'r{i}', arch_root(i, x0, y0, x1, y1, h, seed=i * 1.7, sink=-0.4), n=9, r0=r, r1=r * 0.5, mat=bark)
             for i, (x0, y0, x1, y1, h, r) in enumerate([(-2.6, 6.0, 2.4, 6.6, 3.1, 0.34), (-1.4, 2.2, -2.6, 4.0, 1.2, 0.22), (2.9, 10.5, 0.8, 12.5, 1.6, 0.26),
                                                          (-3.4, 13.0, -0.6, 15.0, 2.4, 0.3), (0.5, 18.0, 3.6, 19.0, 1.8, 0.28)])]
    moss = bark_mat('moss', colour=(0.03, 0.045, 0.015), moss=(0.08, 0.12, 0.03), mossy=1.0)
    strands = [Root(f'm{i}{j}', hang(x + 0.12 * (j - 1), y + 0.07 * j, 8.0, l * (1 - 0.15 * j), i * 2.3 + j), n=7, r0=0.09, r1=0.02, mat=moss, res=2)
               for j in range(3) for i, (x, y, l) in enumerate([(-1.5, 3.5, 5.6), (-1.1, 4.2, 4.6), (1.7, 4.0, 6.2), (1.2, 7.5, 5.0), (-2.2, 9.0, 6.0), (0.9, 11.0, 4.8),
                                             (-0.6, 13.5, 4.4), (2.4, 14.0, 5.6), (-2.6, 16.0, 4.0), (0.2, 17.5, 4.8)])]
    trunks = [trunk(f't{i}', x, y, r, bark) for i, (x, y, r) in enumerate([(-2.3, 1.0, 0.8), (2.6, 2.0, 0.9), (-3.4, 9.5, 1.0), (3.8, 12.0, 1.1)])]
    beams = [beam(f'b{i}', (x + 3, 24, 16), (x, 21, -0.3), width=w, colour=GOLD, strength=1.2, seed=i) for i, (x, w) in enumerate([(-1.5, 2.4), (1.4, 1.6), (0.2, 1.0)])]
    light('rimL', kind='AREA', loc=(0, 20, 3.5), energy=4000, colour=GOLD, size=6, look=(0, 6, 1), volume=0.0)
    # (the near root and trunks lit from the camera's side, so the arch reads as a root, not a black cut-out)
    light('near', kind='AREA', loc=(1.2, 1.0, 3.2), energy=700, colour=(0.85, 0.95, 0.55), size=4, look=(-0.3, 6.3, 1.6), volume=0.0)
    light('fill', kind='AREA', loc=(0, -2, 6), energy=700, colour=GLOOM, size=10, look=(0, 10, 0), volume=0.0)
    mist = mist_box('mist', (9, 30, 1.6), (0, 15, 0.2), kind='fog', density=0.16, colour=(0.55, 0.65, 0.4), scale=1.3, rise=0.03)
    flies = Drift('fly', 60, (-2.6, 2, 0.3), (2.6, 22, 4.5), size=0.03, colour=(0.75, 1.0, 0.25), strength=40, wander=0.6, blink=0.9, seed=1)
    spores = Drift('spore', 70, (-2.4, 1, -0.3), (2.4, 14, 6), size=0.014, colour=(0.95, 0.9, 0.6), strength=6, fall=-0.18, wander=0.3, seed=2)
    cam = camera(lens=24, fstop=2.2, focus=8)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(-0.2, 0.3, k), lerp(-2.0, 6.5, k), lerp(0.7, 1.0, k) + 0.04 * math.sin(t * 1.3)), (lerp(0.2, 0.0, k), 30, lerp(2.6, 3.4, k)))
        cam.data.dof.focus_distance = lerp(8, 6, k)
        for r in roots + strands:
            r.update(t)
        for b, m in beams:
            tick_beam(m, t)
        tick_water(water.data.materials[0], t)
        tick_volume(mist.data.materials[0], t, drift=(0.05, 0))
        flies.update(t)
        spores.update(t)
    return at, 4.5


def roots(t, sc):
    """Wildwood 2 (4 s): on the forest floor the roots wake and crawl forward, reaching up the path towards the grove like feelers; between
    the trunks the grove's satyrs watch from the gloom; spores puff up where the roots pass."""
    reset(world_colour=(0.003, 0.005, 0.002), fog=0.006, fog_colour=(0.45, 0.55, 0.25), fog_aniso=0.5)
    backdrop('forest', 'forest', 24, (0, 26, 6.0), emit=0.5, tint=(0.75, 0.9, 0.55))
    floor('ground', floor_mat('ground'), y=12, d=30)
    leaf_litter('leaves', 2200, (-3.2, -1.5), (3.2, 12.0), seed=2)
    bark = bark_mat('bark', mossy=0.5)
    live = wet_bark_mat('live')
    crawl = []
    for i, (x, y0, y1, side, r) in enumerate([(-0.5, -5, 8, 1, 0.26), (0.7, -5, 9.5, -1, 0.22), (-1.6, -4, 9, 1, 0.18), (1.6, -4, 10, -1, 0.24), (0.1, -3, 12, 1, 0.16)]):
        def path(s, t, x=x, y0=y0, y1=y1, side=side, i=i):
            # (reaching forward along the ground, its tip lifting and curling like a feeler as it goes)
            reach = ease(seg(t, 0.1 + i * 0.2, 3.6))
            ss = s * (0.3 + 0.7 * reach)
            y = lerp(y0, y1, ss)
            xx = x + side * (math.sin(ss * 5 + t * 1.5 + i) * 0.55 + math.sin(ss * 13 + i * 2) * 0.12)
            lift = max(0.0, s - 0.8) * 5 * (0.6 + 0.3 * math.sin(t * 3 + i))
            # (half sunk in the moss and the leaves while it lies, its back breaking the surface)
            return (xx, y, 0.02 + lift + 0.04 * math.sin(ss * 20 + t * 4) + 0.05 * max(0.0, math.sin(ss * 17 + i)) ** 4)
        crawl.append(Root(f'c{i}', path, n=24, r0=r, r1=0.006, mat=live, knots=0.45, seed=i))
        # (its tendrils: thin rootlets leaving it along its length, curling off to the side and feeling the ground)
        for j, s0 in enumerate((0.35, 0.55, 0.72)):
            def tendril(s, t, parent=path, s0=s0, j=j, side=side, i=i):
                px, py, pz = parent(s0, t)
                grow = ease(seg(t, 0.6 + i * 0.2 + j * 0.3, 3.4))
                ss = s * grow
                d = (1 if (j + i) % 2 else -1)
                return (px + d * ss * (0.55 + 0.25 * math.sin(t * 2 + j)) + 0.06 * math.sin(ss * 14 + t * 3),
                        py + ss * 0.45, max(0.03, pz * (1 - ss) + 0.04 + ss * ss * 0.25 * (0.5 + 0.5 * math.sin(t * 3 + j))))
            crawl.append(Root(f'c{i}t{j}', tendril, n=8, r0=r * 0.28, r1=0.004, mat=live, res=2))
    trunks = [trunk(f't{i}', x, y, r, bark) for i, (x, y, r) in enumerate([(-2.2, 2.5, 0.9), (2.4, 3.5, 0.8), (-2.6, 10, 1.0), (2.8, 11, 1.1), (-3.4, 16, 1.2), (3.2, 18, 1.2)])]
    stone = bark_mat('stones', colour=(0.03, 0.03, 0.025), moss=(0.04, 0.07, 0.015), mossy=0.8)
    for i, (x, y, r) in enumerate([(-1.9, 1.0, 0.45), (2.1, 4.0, 0.6), (-1.4, 6.5, 0.35), (1.3, 8.5, 0.5), (-2.4, 9.5, 0.7), (0.6, -0.5, 0.3)]):
        rock(f'st{i}', (x, y, 0.0), r=r, mat=stone, seed=i + 1, squash=(1, 1, 0.55))
    satyrs = [figure(f's{i}', 'satyr', 2.6, (x, y, 0), emit=0.02, face=f, tint=(0.55, 0.65, 0.4)) for i, (x, y, f) in enumerate([(-1.6, 12.2, 0.15), (1.9, 13.4, -0.2)])]
    beams = [beam(f'b{i}', (x + 2, 18, 14), (x, 14, -0.2), width=w, colour=GOLD, strength=1.0, seed=i + 5) for i, (x, w) in enumerate([(-0.6, 2.0), (1.2, 1.2)])]
    light('rim', kind='AREA', loc=(0, 16, 3), energy=2500, colour=GOLD, size=6, look=(0, 5, 0.5), volume=0.0)
    light('rake', kind='AREA', loc=(2.8, 1.5, 0.7), energy=2600, colour=(0.75, 0.9, 0.45), size=3, look=(-0.5, 6, 0), volume=0.0)
    light('fill', kind='AREA', loc=(-4, -1, 5), energy=650, colour=GLOOM, size=8, look=(0, 8, 0), volume=0.0)
    # (the trunks at the frame's sides caught from the front, so the edges are bark, not a black void)
    light('sides', kind='AREA', loc=(0, -3.5, 1.8), energy=700, colour=(0.8, 0.9, 0.55), size=7, look=(0, 6, 1.2), volume=0.0)
    # (the satyrs caught at their edges by a green-gold light behind them, and a little from the front, so they read in the gloom)
    light('srim', kind='AREA', loc=(0.2, 16.5, 2.6), energy=900, colour=(0.8, 1.0, 0.45), size=3, look=(0, 12.5, 1.4), volume=0.0)
    light('sfront', kind='AREA', loc=(0.3, 6.0, 2.4), energy=260, colour=(0.75, 0.9, 0.5), size=2, look=(0, 13, 1.4), volume=0.0)
    mist = mist_box('mist', (10, 30, 1.6), (0, 13, 0.2), kind='fog', density=0.14, colour=(0.55, 0.65, 0.4), scale=1.4, rise=0.03)
    flies = Drift('fly', 40, (-2.4, 3, 0.3), (2.4, 16, 3.5), size=0.028, colour=(0.75, 1.0, 0.25), strength=40, wander=0.6, blink=0.9, seed=3)
    spores = Drift('spore', 110, (-1.8, 0, 0), (1.8, 10, 2.5), size=0.016, colour=(0.95, 0.9, 0.6), strength=7, fall=-0.35, wander=0.35, seed=4)
    cam = camera(lens=26, fstop=1.8, focus=5)

    def at(t):
        k = ease(t / 4.0)
        aim(cam, (lerp(-0.6, 0.4, k), lerp(-2.6, -0.6, k), lerp(0.75, 1.1, k)), (lerp(-0.2, 0.2, k), 12, lerp(-0.2, 1.2, k)))
        cam.data.dof.focus_distance = lerp(5, 8, k)
        for r in crawl:
            r.update(t)
        for i, (ob, m) in enumerate(satyrs):
            set_emit(m, 0.06 + 0.12 * seg(t, 1.2 + i * 0.4, 3.0))
        for b, m in beams:
            tick_beam(m, t)
        tick_volume(mist.data.materials[0], t, drift=(0.05, 0))
        flies.update(t)
        spores.update(t, density=0.4 + 0.6 * seg(t, 0.5, 2.5))
    return at, 4.0


def spearlord(t, sc):
    """Wildwood 3 (6 s): roots curled across the way like a gate draw apart; gold light pours through, and in the grove's heart the Grove
    Spearlord stands on his mound of knotted roots; the fireflies gather to his spear's head, which flares; the camera pushes in low."""
    reset(world_colour=(0.004, 0.006, 0.002), fog=0.006, fog_colour=(0.55, 0.6, 0.28), fog_aniso=0.6)
    backdrop('forest', 'forest', 26, (0, 26, 5.5), emit=0.3, tint=(0.7, 0.8, 0.45))
    floor('ground', ground_mat('ground', colour=(0.022, 0.026, 0.01)), y=12, d=30)
    bark = bark_mat('bark', mossy=0.55)
    lh, foot = 4.6, (0, 12.0, 0.45)
    iw, ih = size('spearlord')
    lord, lm = figure('lord', 'spearlord', lh, foot, emit=0.05)
    tip_at = (foot[0] - lh * iw / ih / 2 + 0.98 * lh * iw / ih, foot[1] - 0.05, foot[2] + lh * 0.99)
    # (his mound: roots knotted about his feet, over a heap of earth)
    rock('heap', (0, 12.1, -0.25), r=1.6, mat=bark_mat('heap', colour=(0.025, 0.02, 0.012), moss=(0.05, 0.08, 0.02), mossy=0.9), squash=(1.2, 0.9, 0.45))
    mound = [Root(f'k{j}', (lambda a: lambda s, t: (math.cos(a + s * 2.4) * (1.5 - s * 0.7), 12.0 + math.sin(a + s * 2.4) * (0.9 - s * 0.4), 0.1 + s * 0.45 + 0.08 * math.sin(s * 7 + a)))(a), n=8, r0=0.26, r1=0.04, mat=bark)
             for j, a in enumerate((0.2, 1.7, 3.3, 4.6, 5.6))]
    # (the gate: three roots from each side curled across the way, drawn back to their trunks as it opens)
    gate = []
    for i, side in enumerate((-1, 1)):
        for j in range(3):
            def path(s, t, side=side, j=j):
                open_ = ease(seg(t, 0.5, 2.8))
                reach = lerp(1.0, 0.25, open_)
                x = side * (2.6 - 2.6 * 1.25 * s * reach)
                return (x + side * 0.12 * math.sin(s * 8 + t), 3.6 + j * 0.4 + math.sin(s * 4 + j) * 0.25,
                        0.4 + j * 1.0 + math.sin(s * math.pi) * (0.9 + j * 0.25) * (1 - open_ * 0.5) - s * open_ * 1.2)
            gate.append(Root(f'g{i}{j}', path, n=10, r0=0.42 - j * 0.08, r1=0.05, mat=bark))
    trunks = [trunk(f't{i}', x, y, r, bark) for i, (x, y, r) in enumerate([(-2.7, 3.4, 1.0), (2.8, 3.8, 1.1), (-3.4, 13.5, 1.2), (3.6, 14.5, 1.3)])]
    glory, gm = beam('glory', (1.5, 14, 14), (0, 12.2, -0.2), width=3.2, colour=GOLD, strength=0.0, seed=9)
    back = light('back', kind='AREA', loc=(0.5, 15.5, 4.5), energy=0, colour=(0.95, 1.0, 0.5), size=4, look=(0, 11, 2.5), volume=0.0)
    key = light('key', kind='AREA', loc=(-2.0, 7.0, 3.5), energy=0, colour=(1.0, 0.85, 0.5), size=3, look=(0, 12, 2.5), volume=0.0)
    light('gfront', kind='AREA', loc=(1.8, -0.5, 1.8), energy=260, colour=(0.75, 0.9, 0.45), size=3, look=(0, 4, 1), volume=0.0)
    tip = light('tip', loc=(tip_at[0], tip_at[1] - 0.3, tip_at[2]), energy=0, colour=(1.0, 0.85, 0.35), radius=0.1)
    from stage import glow_mat
    star = mesh_op(bpy.ops.mesh.primitive_ico_sphere_add, 'star', glow_mat('starm', (1.0, 0.9, 0.5), 30), subdivisions=2, radius=0.06, location=tip_at)
    light('fill', kind='AREA', loc=(-4, 0, 4), energy=300, colour=GLOOM, size=8, look=(0, 6, 0), volume=0.0)
    mist = mist_box('mist', (10, 28, 1.6), (0, 12, 0.3), kind='fog', density=0.16, colour=(0.6, 0.65, 0.4), scale=1.3, rise=0.03)
    flies = Drift('fly', 80, (-2.6, 5, 0.5), (2.6, 15, 6), size=0.03, colour=(0.8, 1.0, 0.3), strength=45, wander=0.7, blink=0.8, seed=5)
    spores = Drift('spore', 70, (-2.4, 3, 0), (2.4, 14, 6), size=0.015, colour=(1.0, 0.9, 0.55), strength=7, fall=-0.2, wander=0.4, seed=6)
    cam = camera(lens=24, fstop=2.2, focus=10)

    def at(t):
        k = ease(t / 6.0)
        open_ = ease(seg(t, 0.5, 2.8))
        aim(cam, (0.15, lerp(-2.5, 4.0, k), lerp(1.5, 0.7, k)), (0, 12, lerp(1.0, 3.0, ease(seg(t, 1.0, 5.0)))))
        cam.data.dof.focus_distance = 12 - cam.location.y
        for r in gate:
            r.update(t)
        tick_beam(gm, t, strength=0.5 + 1.7 * open_)
        back.data.energy = 700 + 1800 * open_
        key.data.energy = 700 * ease(seg(t, 1.6, 3.6))
        set_emit(lm, 0.04 + 0.32 * ease(seg(t, 1.4, 3.6)))
        flare = ease(seg(t, 3.4, 4.4))
        tip.data.energy = 300 * flare * (1 + 0.25 * math.sin(t * 9))
        r = 0.02 + 0.12 * flare * (1 + 0.2 * math.sin(t * 11))
        star.scale = (r / 0.06,) * 3
        tick_volume(mist.data.materials[0], t, drift=(0.05, 0))
        flies.update(t, pull=tip_at, pull_k=0.9 * ease(seg(t, 2.4, 4.4)))
        spores.update(t)
    return at, 6.0


# ======================================================================================================================================
# THE LABYRINTH. Ancient and mythic: torchlit stone corridors, a petrified hero of the maze, the Gorgon Queen gliding past at a junction,
# the maze itself turning; in its heart, torches catching one by one round the Minotaur Champion.
# ======================================================================================================================================

TORCH = (1.0, 0.55, 0.2)
STONE = (0.11, 0.09, 0.07)


def torch(name, loc, iron, face=0.0, energy=260, seed=0.0, scale=1.0):
    sconce(name, loc, iron, face=face, scale=scale)
    return Fire(name + '_f', (loc[0], loc[1], loc[2] + 0.08 * scale), w=0.36 * scale, h=0.75 * scale, cards=2, energy=energy, seed=seed, strength=2.4)


def corridor(t, sc):
    """Labyrinth 1 (5 s): down a torchlit corridor of the maze, the stone dressed and carved with a meander; a minotaur of the maze turned
    to stone stands against the wall; at the junction ahead the Gorgon Queen glides across in her own green light, and is gone."""
    reset(world_colour=(0.004, 0.005, 0.009), fog=0.008, fog_colour=(0.6, 0.45, 0.3), fog_aniso=0.4)
    raytrace()
    backdrop('temple', 'temple', 34, (0, 46, 14.0), emit=0.5, tint=(0.75, 0.75, 0.9))
    wall = block_mat('wall', STONE, scale=1.2, gold=0.5)
    floor('floor', stone_mat('flags', (0.035, 0.03, 0.026), rough=0.3, bump=0.25), y=14, d=40)
    box('wallL', (0.8, 22, 6), (-2.0, 9, 3), wall)
    box('wallR', (0.8, 22, 6), (2.0, 9, 3), wall)
    box('wallE', (16, 0.8, 6), (0, 24.6, 3), wall)
    box('wallL2', (6, 0.8, 6), (-5.0, 20.4, 3), wall)
    box('wallR2', (6, 0.8, 6), (5.0, 20.4, 3), wall)
    iron = metal_mat('iron', (0.05, 0.045, 0.04), rough=0.5)
    torches = quiet(*[torch(f'tc{i}', (x, y, 2.5), iron, seed=i * 1.9) for i, (x, y) in enumerate([(-1.45, 3.0), (1.45, 6.5), (-1.45, 11.5), (1.45, 15.0), (-1.45, 19.0), (0.0, 24.05)])], volume=0.3)
    stat, stm = figure('statue', 'statue', 2.7, (-1.1, 9.4, 0), emit=0.04, face=0.35)
    gor, gm = figure('gorgon', 'gorgon', 3.0, (3.5, 22.4, 0), emit=0.1, tint=(0.75, 1.0, 0.8))
    gor.scale.x = -1
    eye = light('gaze', loc=(3.5, 21.6, 2.0), energy=0, colour=(0.3, 1.0, 0.45), radius=0.3)
    dust = Drift('dust', 80, (-1.4, 0, 0.3), (1.4, 22, 5), size=0.012, colour=(1.0, 0.75, 0.45), strength=4, fall=0.05, wander=0.3, seed=11)
    cam = camera(lens=20, fstop=2.4, focus=10)

    def at(t):
        k = ease(t / 5.0)
        aim(cam, (lerp(0.2, -0.1, k), lerp(-1.5, 12.5, k), lerp(1.5, 1.8, k) + 0.03 * math.sin(t * 2.1)), (lerp(0.0, 0.6, ease(seg(t, 3.0, 5.0))), 24, lerp(2.4, 2.0, k)))
        cam.data.dof.focus_distance = lerp(10, 9, k)
        for i, f in enumerate(torches):
            f.update(t + i * 0.7, rise=1.4)
        g = ease(seg(t, 2.0, 4.9))
        gor.location.x = lerp(3.8, -3.8, g)
        gor.location.z = 1.5 + 0.05 * math.sin(t * 3)
        eye.location.x = gor.location.x
        eye.data.energy = 900 * math.sin(math.pi * g)
        set_emit(gm, 0.05 + 0.25 * math.sin(math.pi * g))
        dust.update(t)
    return at, 5.0


def maze(t, sc):
    """Labyrinth 2 (4 s): from high over the maze by moonlight: its rings of wall grinding round, each against the next, dust spilling
    from their tops; in its heart a round court where fires burn; the camera sinking and turning."""
    reset(world_colour=(0.006, 0.008, 0.014))
    wall = block_mat('wall', (0.16, 0.12, 0.085), scale=1.0, gold=0.12)
    floor('floor', stone_mat('flags', (0.09, 0.075, 0.06), rough=0.7, bump=0.3), w=300, d=300, y=0)
    rings = []
    for i, r in enumerate((3.2, 6.0, 8.8, 11.6, 14.4)):
        gaps = 3 if i % 2 else 2
        parts = []
        for j in range(gaps):
            a0 = j / gaps * math.tau + i * 0.9
            a1 = a0 + math.tau / gaps - (1.6 / r)
            parts.append(arc_wall(f'ring{i}{j}', r, 0.7, 2.6, a0, a1, wall))
        # (spokes between the rings: short walls joining a ring to the next)
        if i < 4:
            for j in range(2):
                a = i * 1.7 + j * math.pi + 0.5
                parts.append(arc_wall(f'spoke{i}{j}', r + 0.7, 2.1, 2.6, a, a + 0.6 / r, wall))
        rings.append(parts)
    disk = mesh_op(bpy.ops.mesh.primitive_cylinder_add, 'court', stone_mat('court', (0.05, 0.045, 0.04), rough=0.4), vertices=48, radius=2.6, depth=0.3, location=(0, 0, 0.15))
    fires = quiet(*[Fire(f'cf{i}', (math.cos(a) * 1.9, math.sin(a) * 1.9, 0.3), w=0.5, h=0.9, cards=2, energy=700, seed=i * 2.2) for i, a in enumerate((0.7, 2.3, 3.9, 5.5))])
    sun = light('moon', 'SUN', energy=1.8, colour=(0.62, 0.7, 1.0), loc=(0, 0, 12), look=(-7, 16, 0))
    mist = mist_box('mist', (70, 70, 1.6), (0, 0, 0.6), kind='fog', density=0.16, colour=(0.6, 0.64, 0.78), scale=0.5, rise=0.02)
    spill = Drift('spill', 160, (-15, -15, 0.2), (15, 15, 2.6), size=0.03, colour=(0.8, 0.75, 0.65), strength=1.5, fall=1.2, wander=0.05, seed=12, stretch=3.0)
    cam = camera(lens=26, fstop=4.0, focus=24)

    def at(t):
        k = ease(t / 4.0)
        a = math.radians(lerp(-18, 6, k))
        r, h = lerp(20, 14, k), lerp(25, 17, k)
        s = shake(t, 0.06)
        aim(cam, (math.sin(a) * r + s[0], -math.cos(a) * r, h + s[2]), (0, 1.0, 0))
        cam.data.dof.focus_distance = math.hypot(r, h)
        for i, parts in enumerate(rings):
            turn = (0.11 if i % 2 else -0.09) * t + (0.3 * i)
            for p in parts:
                p.rotation_euler.z = turn
        for i, f in enumerate(fires):
            f.update(t + i)
        tick_volume(mist.data.materials[0], t, drift=(0.1, 0.05))
        spill.update(t)
    return at, 4.0


def champion(t, sc):
    """Labyrinth 3 (6 s): the court at the maze's heart in the dark; round its wall the torches catch one by one, from the back round to
    the front, and show the Minotaur Champion standing on the steps; he stamps, dust leaps from the stones and every flame flares; the
    camera low, pushing in."""
    reset(world_colour=(0.003, 0.004, 0.007), fog=0.008, fog_colour=(0.6, 0.45, 0.3), fog_aniso=0.4)
    raytrace()
    backdrop('temple', 'temple', 40, (0, 40, 12.0), emit=0.22, tint=(0.6, 0.6, 0.8))
    wall = block_mat('wall', STONE, scale=1.0, gold=0.4)
    floor('floor', stone_mat('flags', (0.035, 0.03, 0.026), rough=0.28, bump=0.25), y=10, d=40)
    arc_wall('court', 7.0, 0.8, 5.0, math.radians(-60), math.radians(240), wall)
    stone = stone_mat('steps', (0.05, 0.045, 0.04), rough=0.5, bump=0.3)
    for i, (r, z) in enumerate(((2.6, 0.15), (2.0, 0.45))):
        mesh_op(bpy.ops.mesh.primitive_cylinder_add, f'step{i}', stone, vertices=48, radius=r, depth=0.3, location=(0, 1.5, z))
    mh = 4.4
    champ, cm = figure('champ', 'champion', mh, (0, 1.6, 0.6), emit=0.0)
    iron = metal_mat('iron', (0.05, 0.045, 0.04), rough=0.5)
    ring = []
    for i in range(10):
        a = math.radians(90 + (i - 4.5) * 30)
        pos = (math.cos(a) * 6.75, math.sin(a) * 6.75, 3.4)
        order = abs(i - 4.5)
        ring.append((order, quiet(torch(f'rt{i}', pos, iron, face=a, energy=500, seed=i * 1.3, scale=1.3), volume=0.3)[0]))
    key = light('key', kind='AREA', loc=(-2.6, -3.0, 3.2), energy=0, colour=(1.0, 0.7, 0.45), size=3, look=(0, 1.6, 3), volume=0.0)
    dust_m = glow_mat('dustm', (0.55, 0.45, 0.35), 1.2)
    stomp = Burst('stomp', 90, (0, 1.4, 0.65), dust_m, size=0.05, speed=4.0, up=0.6, life=1.8, seed=3, spread=1.3)
    dust = Drift('dust', 60, (-3, -2, 0.3), (3, 5, 5), size=0.012, colour=(1.0, 0.75, 0.45), strength=4, fall=0.05, wander=0.3, seed=13)
    cam = camera(lens=22, fstop=2.2, focus=8)
    STOMP = 3.7

    def at(t):
        k = ease(t / 6.0)
        s = shake(t, 0.08 * math.exp(-max(0.0, t - STOMP) * 3.0) * (t >= STOMP))
        aim(cam, (0.1 + s[0], lerp(-9.5, -5.0, k), lerp(1.0, 0.9, k) + s[2]), (0, 1.6, lerp(3.0, 3.3, k)))
        cam.data.lens = lerp(15, 22, ease(seg(t, 1.5, 6.0)))
        cam.data.dof.focus_distance = 1.6 - cam.location.y
        flare = 1 + 0.6 * math.exp(-max(0.0, t - STOMP) * 2.0) * (t >= STOMP)
        lit = 0
        for order, f in ring:
            on = ease(seg(t, 0.3 + order * 0.42, 0.6 + order * 0.42))
            lit += on
            f.update(t + order, scale=on * (1 + 0.25 * (flare - 1)), rise=1.4)
            f.light.data.energy = f.light['base'] * on * flare * (1 + 0.2 * wobble(t, order))
        set_emit(cm, 0.03 + 0.25 * lit / 10)
        key.data.energy = 300 * ease(seg(t, 2.0, 3.6)) * flare
        stomp.update(t, [STOMP])
        dust.update(t)
    return at, 6.0


# ======================================================================================================================================
# THE OGRE CLANS. Huge and crude: the highlands at night under snow, the clans' bonfires down the valley; the ground shakes under each
# step; out of the blizzard and the smoke, against a great fire, a hulking silhouette walks into the light.
# ======================================================================================================================================

NIGHT = (0.5, 0.62, 1.0)
BONFIRE = (1.0, 0.5, 0.18)


def snowfall(name, n, lo, hi, size=0.03, fall=1.4, seed=0, bright=0.6):
    m = glow_mat(name + '_m', (0.85, 0.9, 1.0), bright)
    return Drift(name, n, lo, hi, size=size, fall=fall, wander=0.25, seed=seed, mat=m)


def highland(t, sc):
    """Ogre Clans 1 (4.5 s): night on a snowy ridge of the highlands, snow driving in the wind; down the valley the clans' bonfires burn
    one after another into the distance, ogres standing round the nearest, black against it; the camera trucks along the ridge."""
    reset(world_colour=(0.006, 0.009, 0.02))
    backdrop('highlands', 'highlands', 60, (0, 80, -3.5), emit=0.45, tint=(0.55, 0.65, 0.95))
    floor('ground', snow_mat('snow'), w=120, d=120, y=40)
    rmat = rock_mat('rock', snow=1.0)
    for i, (x, y, r) in enumerate([(-1.6, 2.2, 1.3), (1.7, 3.0, 1.0), (-0.6, 1.4, 0.7), (2.4, 5.0, 1.5), (-2.8, 5.5, 1.8)]):
        rock(f'rk{i}', (x, y, 0.2), r=r, mat=rmat, seed=i + 1)
    fires = []
    for i, (x, y, w) in enumerate([(0.4, 13, 2.0), (-3.5, 24, 2.4), (5.0, 32, 2.6), (-1.5, 42, 3.0), (7.0, 52, 3.0), (-6, 60, 3.4)]):
        fires.append(quiet(Fire(f'bf{i}', (x, y, 0), w=w, h=w * 1.6, cards=3, energy=260 * w * w, seed=i * 2.7, strength=2.6))[0])
    ogres = [figure(f'og{i}', key, h, (x, y, 0), emit=0.0, face=f) for i, (key, h, x, y, f) in
             enumerate([('clan-ogre', 3.4, -0.9, 12.0, 0.2), ('shaman', 3.0, 1.9, 12.4, -0.2), ('clan-ogre', 3.2, 0.9, 14.4, 0.1)])]
    light('moon', 'SUN', energy=0.9, colour=NIGHT, loc=(0, 0, 30), look=(6, 30, 0))
    smoke = mist_box('smoke', (6, 4, 8), (0.4, 13.5, 5), kind='smoke', density=0.35, colour=(0.1, 0.09, 0.09), scale=1.3, rise=0.6)
    haze = mist_box('haze', (40, 50, 8), (0, 42, 2), kind='fog', density=0.05, colour=(0.6, 0.7, 0.9), scale=0.6, rise=0.02)
    emb = Embers('emb', 50, (-1, 12, 0.5), (2, 14, 7), size=0.04, colour=(1.0, 0.4, 0.08), strength=16, speed=0.9, seed=14)
    snow = snowfall('snow', 160, (-4, 1, 0), (5, 16, 8), size=0.025, fall=1.6, seed=15)
    cam = camera(lens=24, fstop=3.2, focus=12)

    def at(t):
        k = ease(t / 4.5)
        aim(cam, (lerp(-1.2, 1.2, k), lerp(-3.5, -2.5, k), lerp(3.2, 3.0, k)), (lerp(-0.4, 0.8, k), 30, lerp(1.2, 1.6, k)))
        for i, f in enumerate(fires):
            f.update(t + i * 0.8, rise=1.8)
        tick_volume(smoke.data.materials[0], t, drift=(0.3, 0))
        tick_volume(haze.data.materials[0], t, drift=(0.6, 0))
        emb.update(t, density=0.8, wind=(0.4, 0))
        snow.update(t, wind=(0.7, 0.2))
    return at, 4.5


def tremor(t, sc):
    """Ogre Clans 2 (4 s): low by a pool of meltwater among the snowy stones, the camp's fire behind; a step far off, then nearer: rings run
    across the water, the stones jump, snow shakes off them, the fire's sparks leap; the camera shakes with each step."""
    reset(world_colour=(0.006, 0.009, 0.02))
    raytrace()
    backdrop('highlands', 'highlands', 40, (0, 50, 4.0), emit=0.3, tint=(0.5, 0.6, 0.9))
    floor('ground', snow_mat('snow'), w=80, d=80, y=30)
    pool = mesh_op(bpy.ops.mesh.primitive_circle_add, 'pool', water_mat('pool', colour=(0.004, 0.006, 0.01), ripple=0.02, scale=4.0),
                   vertices=48, radius=1.0, fill_type='NGON', location=(0, 2.2, 0.03))
    pool.scale = (1.9, 1.5, 1)
    # (a planar probe on the pool: true reflections of the fire, the stones and the night sky, where screen-space ones find nothing)
    bpy.ops.object.lightprobe_add(type='PLANE', location=(0, 2.2, 0.035))
    probe = bpy.context.object
    probe.scale = (2.0, 1.6, 1)
    rmat = rock_mat('rock', snow=1.0)
    stones = [rock(f'st{i}', (x, y, 0.05), r=r, mat=rmat, seed=i + 3, squash=(1, 1, 0.8), detail=4) for i, (x, y, r) in
              enumerate([(-1.7, 1.8, 0.45), (1.6, 2.4, 0.38), (-0.9, 3.9, 0.3), (1.0, 4.2, 0.5), (0.2, 0.3, 0.16), (-0.5, 0.6, 0.1), (0.6, 0.8, 0.12)])]
    base = [s.location.z for s in stones]
    coals = bonfire_wood('camp', (0.6, 8.0, 0.0), size=1.25, seed=3)
    fire = quiet(Fire('camp', (0.6, 8.0, 0.15), w=1.5, h=2.4, cards=3, energy=380, seed=4.0, strength=2.6))[0]
    fire.light.data.shadow_soft_size = 0.15
    smoke = mist_box('smoke', (3, 3, 6), (0.8, 8.3, 4.5), kind='smoke', density=0.3, colour=(0.12, 0.11, 0.11), scale=1.4, rise=0.6)
    light('moon', 'SUN', energy=0.8, colour=NIGHT, loc=(0, 0, 30), look=(6, 30, 0))
    snow_m = glow_mat('puffm', (0.8, 0.85, 0.95), 0.6)
    puffs = [Burst(f'puff{i}', 24, (s.location.x, s.location.y, s.location.z + 0.3), snow_m, size=0.03, speed=1.2, up=1.4, life=1.2, seed=i + 20) for i, s in enumerate(stones[:4])]
    emb = Embers('emb', 60, (-0.3, 7.5, 0.5), (1.5, 8.5, 5), size=0.035, colour=(1.0, 0.4, 0.08), strength=16, speed=0.9, seed=16)
    snow = snowfall('snow', 90, (-2.5, 0, 0), (2.5, 8, 4), size=0.018, fall=1.2, seed=17)
    cam = camera(lens=30, fstop=1.8, focus=3)
    STEPS = [0.45, 1.55, 2.55, 3.4]
    POWER = [0.35, 0.6, 0.85, 1.0]

    def at(t):
        past = [(s, p) for s, p in zip(STEPS, POWER) if t >= s]
        last, power = past[-1] if past else (-9.0, 0.0)
        dt = t - last
        hit = power * math.exp(-dt * 5.0)
        s = shake(t * 3, 0.05 * hit)
        aim(cam, (0.0 + s[0], lerp(-1.6, -1.0, ease(t / 4)), lerp(1.25, 1.1, ease(t / 4)) + s[2]), (0.1, 3.2, 0.1))
        for st, z0 in zip(stones, base):
            jump = power * 0.08 * max(0.0, math.sin(min(dt, 0.35) / 0.35 * math.pi)) if dt < 0.35 else 0
            st.location.z = z0 + jump
        tick_water(pool.data.materials[0], t, ring_at=(0.0, 0.0), ring_k=dt * 1.3 if past else 0, ring_a=0.3 * power * math.exp(-dt * 1.2) if past else 0)
        for p in puffs:
            p.update(t, [s_ for s_, pw in zip(STEPS, POWER) if pw >= 0.6])
        fire.update(t, rise=1.8)
        coals.node_tree.nodes['Emission'].inputs['Strength'].default_value = 5.0 * (1 + 0.25 * wobble(t, 5.0)) * (1 + hit)
        tick_volume(smoke.data.materials[0], t, drift=(0.25, 0))
        emb.update(t, density=0.8, burst=hit)
        snow.update(t, wind=(0.4, 0.1))
    return at, 4.0


def mountain(t, sc):
    """Ogre Clans 3 (5.5 s): through the blizzard and the smoke, black against a great bonfire, a hulking horned shape walks forward, the
    ground shaking at each step; it stops at the camp's fire and its light takes him: the Horned Ogre; the camera low, tilting up."""
    reset(world_colour=(0.006, 0.009, 0.02))
    backdrop('highlands', 'highlands', 80, (0, 70, 2.0), emit=0.3, tint=(0.45, 0.55, 0.85))
    floor('ground', snow_mat('snow'), w=120, d=120, y=40)
    rmat = rock_mat('rock', snow=1.0)
    for i, (x, y, r) in enumerate([(-2.2, 3.0, 0.9), (2.4, 4.0, 1.1), (-3.2, 9, 1.6), (3.4, 11, 1.8)]):
        rock(f'rk{i}', (x, y, 0.1), r=r, mat=rmat, seed=i + 7)
    oh = 7.0
    ogre, om = figure('ogre', 'horned', oh, (0, 16, 0), emit=0.0)
    great = quiet(Fire('great', (0.3, 21, 0), w=6.0, h=7.5, cards=4, energy=9000, seed=7.0, strength=2.8))[0]
    near = quiet(Fire('near', (-1.6, 1.0, 0), w=1.3, h=2.0, cards=3, energy=500, seed=8.0, strength=2.6))[0]
    key = light('key', kind='AREA', loc=(-2.5, 3.5, 3.0), energy=0, colour=BONFIRE, size=3, look=(0, 9, 4), volume=0.0)
    light('moon', 'SUN', energy=0.9, colour=NIGHT, loc=(0, 40, 30), look=(-4, 10, 0))
    smoke = mist_box('smoke', (12, 6, 12), (0, 18, 5), kind='smoke', density=0.35, colour=(0.12, 0.1, 0.1), scale=1.2, rise=0.5)
    blizzard = mist_box('blizzard', (18, 14, 10), (0, 15, 3.5), kind='fog', density=0.09, colour=(0.6, 0.7, 0.9), scale=0.9, rise=0.02)
    emb = Embers('emb', 120, (-4, 14, 0.5), (4, 22, 12), size=0.05, colour=(1.0, 0.4, 0.08), strength=16, speed=1.1, seed=18)
    snow = snowfall('snow', 220, (-4, 0, 0), (4, 16, 10), size=0.03, fall=1.8, seed=19)
    cam = camera(lens=22, fstop=2.4, focus=14)
    STEPS = [0.6, 1.5, 2.4, 3.3]

    def at(t):
        walk = ease(seg(t, 0.2, 3.6))
        past = [s for s in STEPS if t >= s]
        dt = t - past[-1] if past else 9.0
        hit = math.exp(-dt * 5.0) if past else 0
        ogre.location.y = lerp(16.0, 8.5, walk)
        ogre.location.z = oh / 2 - 0.12 * hit + 0.1 * abs(math.sin(walk * math.pi * 4)) * (1 - walk)
        s = shake(t * 2, 0.07 * hit)
        aim(cam, (0.3 + s[0], lerp(-5.0, -3.6, ease(t / 5.5)), 0.7 + s[2]), (0, 9, lerp(2.4, 4.6, ease(seg(t, 0.5, 5.0)))))
        cam.data.dof.focus_distance = ogre.location.y - cam.location.y
        lit = ease(seg(t, 2.8, 4.4))
        set_emit(om, 0.0 + 0.28 * lit)
        key.data.energy = 1400 * lit * (1 + 0.15 * wobble(t, 9))
        great.update(t, rise=2.2)
        near.update(t, rise=1.8)
        tick_volume(smoke.data.materials[0], t, drift=(0.3, 0))
        tick_volume(blizzard.data.materials[0], t, drift=(0.8, 0))
        emb.update(t, density=0.8, wind=(0.4, 0), burst=hit * 0.5)
        snow.update(t, wind=(0.9, 0.2))
    return at, 5.5


# ======================================================================================================================================
SECONDS = {'mire': 4.5, 'roots': 4.0, 'spearlord': 6.0, 'corridor': 5.0, 'maze': 4.0, 'champion': 6.0, 'highland': 4.5, 'tremor': 4.0, 'mountain': 5.5}

FILMS = {
    'wildwood-warlord': [mire, roots, spearlord],
    'labyrinth-warlord': [corridor, maze, champion],
    'ogres-warlord': [highland, tremor, mountain],
}


def main():
    shots = FILMS[FILM]
    out = os.path.join(OUT, FILM)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    resume = os.environ.get('RESUME')
    chunk = int(os.environ.get('CHUNK', '0'))
    start, done = 0, 0
    for shot in shots:
        n = int(round(SECONDS[shot.__name__] * FPS))

        def wanted(i):
            f = start + i
            if (only and f not in only) or (not only and i % step):
                return False
            return not (resume and os.path.exists(os.path.join(out, f'f{f:04d}.png')))
        todo = [i for i in range(n) if wanted(i)]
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
