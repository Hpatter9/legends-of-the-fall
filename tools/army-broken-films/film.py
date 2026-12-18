"""ARMY-BROKEN-FILMS (docs/notes/army-broken-films.md): "an army broken", nine short films, one per army, played the first time the
player beats it. Three shots each, the same for every army so the nine read as a set, each in its army's own land, colours and fall
(`armies.py`):

  1. the fall (2.5 s): the warlord in his land takes the last blow and falls: topples in a burst of dust, or comes apart where he stands;
  2. the banner (2.25 s): the army's banner on its pole, its crest the shield of its war-table piece, dies its army's way: burns, crumbles
     to dust or stone, is raked by claws, rots, cools and breaks, or goes down with its snapped pole;
  3. the table (2.75 s): the War Room's table by candlelight, the army's piece on the map; it rocks, and falls (the owner's painting of the
     piece toppled), the army's name over it.

Run (tools/army-broken-films/make.sh does all of it):
  VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python3 tools/army-broken-films/film.py <army> <out dir>
    FRAMES=0,30,60 only those frames; STEP=6 every sixth; W=360 H=640 small; SAMPLES=8; RESUME=1 keeps frames already rendered;
    CHUNK=n stops (code 3) after n frames, so a long render runs as several short processes (make.sh)
"""
import math, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from kit import Burst, Cloth, Drift, Flames, card, dissolve_mat, lit_mat, setv
from stage import (FPS, aim, camera, card_mat, clamp, ease, flicker, lerp, lerpv, light, mesh_op, metal_mat, plane, reset, seg, set_emit,
                   stone_mat, tick_volume, volume_box, volume_mat, wobble)
from armies import ARMIES, BANNER, FALL, ORDER, TABLE
from prep import art, aspect, size

ARMY, OUT = sys.argv[-2], sys.argv[-1]
A = ARMIES[ARMY]


def shake(t, amount):
    return (wobble(t, 3.0, 2.5) * amount, 0.0, wobble(t, 7.0, 2.2) * amount)


def land(emit=0.5, y=30.0, w=34.0, z=9.0):
    """The army's land, far back behind everything."""
    # (the highlands' vista is a dimmer painting than the cine lands: lifted to match)
    emit *= 1.6 if ARMY == 'ogres' else 1.0
    iw, ih = size(A['land'])
    m, _ = card_mat('land', art(A['land']), emit=emit, alpha=False, tint=A['tint'])
    ob = plane('land', w, w * ih / iw, m)
    ob.location = (0, y, z)
    return ob


def ground(z=-4.5):
    rough = 0.85
    col = A['ground'] if ARMY == 'ogres' else tuple(c * 0.45 for c in A['ground'])
    g = plane('ground', 60, 60, stone_mat('ground', col, rough=rough, bump=0.5))
    g.rotation_euler = (math.radians(-90), 0, 0)
    g.location = (0, 20, z)
    return g


def air(n, lo, hi, seed=1):
    return Drift('air', A['air'], n, lo, hi, seed=seed)


# ======================================================================================================================================
# 1. The fall
# ======================================================================================================================================

def fall(t, sc):
    F = A['fall']
    side = 1.0 if F.get('side', 0) >= 0 else -1.0
    reset(world_colour=A['sky'], fog=0.006, fog_colour=A['fog'])
    land()
    ground()
    key_name = f"foe-{A['boss']}"
    iw, ih = size(key_name)
    hgt = 6.4
    wid = hgt * iw / ih
    # (a toppled warlord does not lie there as a flat painting: he breaks up into the dust as he lands, in pieces (the director's note
    #  on the first cut); the Orc Warlord's film, approved before it, keeps him lying)
    crumbles = F['kind'] == 'topple' and ARMY != 'orcs'
    if F['kind'] == 'melt':
        field = F['way']
    elif crumbles:
        field = 'cells'
    else:
        field = 'up'
    edge = F.get('edge', (1.0, 0.9, 0.8))
    edge = F.get('dust', edge) if crumbles and not F.get('stone') else edge
    m = dissolve_mat('boss', art(key_name), emit=0.35, field=field, edge=edge, to=(0.36, 0.35, 0.33) if F.get('stone') else (0.12, 0.1, 0.1),
                     edge_width=0.06, cells=11.0 if crumbles and not F.get('stone') else 7.0)
    hinge, boss = card('boss', m, wid, hgt, foot=(0, 7.0, -4.5))
    key = light('key', kind='AREA', loc=(-3.5, 2.0, 0.0), energy=1300, colour=A['key'], size=3.0, look=(0, 7, -1.5))
    rim = light('rim', loc=(1.8, 10.0, 0.5), energy=3500, colour=A['rim'], radius=1.0)
    rim2 = light('rim2', loc=(-2.0, 10.5, 1.5), energy=2000, colour=A['rim'], radius=1.0)
    hit = light('hit', loc=(1.2, 4.2, -1.0), energy=0, colour=(1.0, 0.95, 0.85), radius=0.4)
    glowl = light('melt', loc=(0, 5.5, -2.0), energy=0, colour=edge, radius=0.8)
    drift = air(90, (-7, 0.5, -4.5), (7, 16, 6), seed=1)
    dust = Burst('dust', 170 if crumbles else 110, (side * 3.2, 8.0, -4.2), F.get('dust', (0.4, 0.35, 0.3)), size=0.14 if crumbles else 0.11, speed=4.0, spread=2.4, up=0.35, fall=2.0, life=1.6, seed=2)
    puff = volume_box('puff', (12, 6, 4), (side * 3.5, 8.5, -3.0), volume_mat('puff', 'smoke', density=0.0, colour=tuple(c * 0.6 for c in F.get('dust', (0.4, 0.35, 0.3))), scale=1.6, rise=0.25))
    rise = Drift('rise', 'motes', 120, (-1.6, 6.0, -4.5), (1.6, 8.0, 2.5), seed=3, colour=F.get('air', (1, 1, 1)), glow=10.0, size=0.045)
    cam = camera(lens=24, fstop=2.2, focus=10)
    LAND = 1.5

    def at(t):
        k = ease(t / FALL)
        topple = F['kind'] == 'topple'
        fk_cam = ease(seg(t, 0.5, 1.9)) if topple else 0.0
        # (the camera low on him, pushing in; as he goes over it eases back and pans after him, to hold him lying across the frame)
        base = lerpv((0.5, -4.6, -3.5), (0.1, -3.2, -3.7), k)
        base = lerpv(base, (side * 1.6, -5.6, -2.9), fk_cam)
        jolt = 0.14 * math.exp(-(t - LAND) * 4) if t > LAND and topple else 0.0
        jolt += 0.06 * math.exp(-(t - 0.2) * 6) if t > 0.2 else 0.0
        s = shake(t, jolt)
        look = lerpv((0, 8, 0.6), (side * 2.6, 8, -3.0), fk_cam)
        aim(cam, tuple(b + d for b, d in zip(base, s)), look)
        cam.data.dof.focus_distance = 7.6 - cam.location.y
        # (the last blow: a flash on him)
        hk = math.exp(-(t - 0.2) * 7) if t > 0.2 else 0.0
        hit.data.energy = 14000 * hk
        emit = 0.35 + 1.4 * hk
        if F['kind'] == 'topple':
            # (he reels from the blow, then goes over sideways, a little away from us, gathering speed as he falls; a small bounce)
            sway = 0.05 * math.sin(t * 10) * (1 - seg(t, 0.2, 0.6))
            fk = seg(t, 0.55, LAND) ** 2.2
            bounce = 0.035 * math.exp(-(t - LAND) * 7) * abs(math.sin((t - LAND) * 18)) if t > LAND else 0.0
            hinge.rotation_euler = (-math.radians(22) * fk - sway, side * (math.radians(86) * fk - bounce), side * abs(F['side']) * 0.3 * fk)
            if crumbles and not F.get('stone'):
                setv(m, cut=lerp(-0.05, 1.1, ease(seg(t, LAND - 0.05, LAND + 0.55))), edgek=1.5)
            if F.get('stone'):
                # (turned to stone by the last blow, he shatters where he lands)
                setv(m, tintk=ease(seg(t, 0.15, 0.6)), cut=lerp(-0.05, 1.1, ease(seg(t, LAND, 2.4))), edgek=3.0)
                emit *= 1 - 0.7 * seg(t, 0.15, 0.6)
            if F.get('cool'):
                # (his forge-light going out as he falls)
                emit = (0.35 + 1.4 * hk) * (1 - 0.85 * seg(t, 0.4, 1.4))
                setv(m, tintk=0.6 * seg(t, 0.4, 1.4))
            dust.update(t, LAND)
            puff.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = (0.7 if ARMY == 'ogres' else 2.2) * seg(t, LAND, LAND + 0.15) * (1 - 0.6 * seg(t, LAND + 0.3, FALL))
            rise.update(t, density=0.0)
            glowl.data.energy = 0
        else:
            ck = ease(seg(t, 0.45, 2.1))
            setv(m, cut=lerp(-0.08, 1.12, ck), edgek=12.0)
            hinge.rotation_euler = (0.03 * math.sin(t * 7) * (1 - ck), 0, 0)
            hinge.location.z = -4.5 + (0.4 * ck if F['way'] == 'up' else 0.0)
            rise.update(t, density=clamp(seg(t, 0.45, 0.8) * (1 - seg(t, 2.1, 2.5))), burst=0.4 * ck)
            glowl.data.energy = 3000 * math.sin(math.pi * ck)
            dust.update(t, 99)
            puff.data.materials[0].node_tree.nodes['thick'].inputs[1].default_value = 0.0
        setv(m, emitk=emit)
        tick_volume(puff.data.materials[0], t)
        flicker(rim, t, 0.15, 1.0, 2.0)
        drift.update(t, density=0.8, wind=(0.12, 0))
    return at, FALL


# ======================================================================================================================================
# 2. The banner
# ======================================================================================================================================

def pole_piece(name, z0, z1, mat, x=0.0, y=0.0, r=0.075):
    return mesh_op(bpy.ops.mesh.primitive_cylinder_add, name, mat, vertices=16, radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2))


def banner(t, sc):
    D = A['death']
    reset(world_colour=A['sky'], fog=0.005, fog_colour=A['fog'])
    land(emit=0.32, y=26)
    ground()
    asp = aspect(ARMY)
    bh = 4.3
    bw = bh * asp
    py, top = 6.0, 2.6
    bar = top - 0.35
    plate = A['shape'] == 'plate'
    # (the pole: dark wood or iron, a crossbar, collars and a spear's head)
    wood = metal_mat('iron', (0.06, 0.055, 0.05), rough=0.4) if plate or ARMY in ('golems', 'infernal') else stone_mat('wood', (0.06, 0.035, 0.02), rough=0.6, bump=0.8)
    brass = metal_mat('brass', tuple(c for c in A['trim']), rough=0.35)
    snap = D['kind'] == 'snap'
    snap_z = -0.6
    lower = pole_piece('pole_lo', -4.5, snap_z if snap else top, wood, y=py + 0.45)
    upper = link_empty('upper', (0, py + 0.45, snap_z))
    parts = []
    if snap:
        parts.append(pole_piece('pole_hi', snap_z, top, wood, y=py + 0.45))
    cross = mesh_op(bpy.ops.mesh.primitive_cylinder_add, 'bar', wood, vertices=12, radius=0.05, depth=bw + 0.5, location=(0, py + 0.2, bar), rotation=(0, math.radians(90), 0))
    parts.append(cross)
    for i, sx in enumerate((-1, 1)):
        parts.append(mesh_op(bpy.ops.mesh.primitive_uv_sphere_add, f'knob{i}', brass, segments=12, ring_count=8, radius=0.09, location=(sx * (bw / 2 + 0.27), py + 0.2, bar)))
    parts.append(mesh_op(bpy.ops.mesh.primitive_cone_add, 'tip', brass, vertices=8, radius1=0.12, radius2=0.0, depth=0.55, location=(0, py + 0.45, top + 0.27)))
    parts.append(mesh_op(bpy.ops.mesh.primitive_torus_add, 'collar', brass, major_radius=0.1, minor_radius=0.03, location=(0, py + 0.45, top - 0.05)))
    field = {'burn': D.get('way', 'up'), 'crumble': 'cells', 'slash': 'slash', 'rot': 'edges', 'snap': 'up'}[D['kind']]
    to = D.get('to', (0.3, 0.3, 0.3))
    if D.get('hot'):
        # (red heat in the iron: deeper than the edge's orange, so the plate glows and does not wash to white)
        to = (0.85, 0.2, 0.03)
    m = dissolve_mat('banner', art(f'banner-{ARMY}'), emit=0.25, field=field, edge=D['edge'], to=to, rough=0.35 if plate else 0.85,
                     edge_width=0.075 if D['kind'] != 'slash' else 0.02, slashes=[(0.5, 0.02), (0.5, 0.2), (0.5, 0.38)], cells=8.0)
    cloth = Cloth('cloth', bw, bh, m, nx=20 if plate else 24, ny=44, seed=len(ARMY))
    cloth.ob.location = (0, py + 0.12, bar - 0.03)
    for p in parts + [cloth.ob]:
        wpos = p.location.copy()
        p.parent = upper
        p.location = wpos - upper.location
    key = light('key', kind='AREA', loc=(-3.0, py - 5.0, 1.5), energy=900, colour=A['key'], size=3.0, look=(0, py, 0.2))
    rim = light('rim', loc=(1.6, py + 2.2, 2.0), energy=1600, colour=A['rim'], radius=0.8)
    front = light('front', loc=(0, py - 1.2, 0), energy=0, colour=D['edge'], radius=0.6)
    flames = []
    if D['kind'] == 'burn':
        fl = D['flame']
        n = 3 if D.get('way', 'up') == 'up' else 0  # (a hole burnt from the heart out: its own burning lip is the fire)
        for i in range(n):
            flames.append(Flames(f'fl{i}', (0, py - 0.1, 0), w=0.9 if n == 3 else 0.6, h=1.3 if n == 3 else 1.6, cards=3, energy=320, colours=fl, light_colour=D['edge'], seed=i * 2.7, strength=2.4))
    drift = air(70, (-5, py - 3, -4.5), (5, py + 6, 5), seed=4)
    up_air = {'burn': 'embers', 'crumble': 'ash', 'slash': 'grass', 'rot': 'leaves', 'snap': 'snow'}[D['kind']]
    shed_col = {'crumble': to if not D.get('hot') else (0.1, 0.09, 0.08), 'burn': D['edge']}.get(D['kind'])
    shed = Drift('shed', up_air if not D.get('hot') else 'sparks', 90, (-bw / 2, py - 0.3, bar - bh), (bw / 2, py + 0.2, bar), seed=5,
                 colour=shed_col if D['kind'] == 'burn' or D['kind'] == 'crumble' else None)
    # (the snap: splinters of the pole thrown from the break)
    snow = Burst('splinters', 50, (0, py + 0.4, snap_z), (0.22, 0.13, 0.07), size=0.06, speed=2.4, spread=1.2, up=0.5, fall=4.0, life=1.2, seed=6, flat=True)
    cam = camera(lens=33, fstop=2.8, focus=7)
    mid_z = bar - bh / 2

    def at(t):
        k = ease(t / BANNER)
        hitk = math.exp(-(t - 0.45) * 7) if t > 0.45 else 0.0
        s = shake(t, 0.05 * hitk)
        loc = lerpv((1.1, py - 8.2, mid_z - 0.3), (0.5, py - 6.6, mid_z + 0.1), k)
        aim(cam, tuple(a + b for a, b in zip(loc, s)), (0, py, mid_z + 0.15))
        cam.data.dof.focus_distance = py - cam.location.y
        amp, gust, stiff = 0.2, 0.0, 0.0
        emit = 0.25
        fk = 0.0
        if D['kind'] == 'burn':
            ck = seg(t, 0.15, 2.2) ** 1.15
            cut = lerp(-0.1, 1.08, ck)
            setv(m, cut=cut, edgek=6.0)
            live = 1.0 if 0.02 < ck < 0.97 else 0.0
            if D.get('way', 'up') == 'up':
                vz = clamp((cut - 0.15) / 0.7)
                z = bar - bh + bh * vz
                for i, f in enumerate(flames):
                    f.update(t + i * 0.7, scale=live * (0.8 + 0.3 * math.sin(t * 3 + i)), at=((i - 1) * bw * 0.32, py - 0.12, z - 0.25))
                front.location = (0, py - 1.0, z)
            else:
                z = bar - bh * 0.45
                # (hellfire licking up from the hole's lower lip as it widens)
                for i, f in enumerate(flames):
                    f.update(t + i * 0.7, scale=live * (0.45 + 0.4 * ck), at=((i - 0.5) * bw * 0.28, py - 0.15, z - 0.35 - 1.1 * ck))
                front.location = (0, py - 1.0, z)
            front.data.energy = 900 * live
            gust = 0.1 * ck
            shed.update(t, density=0.9 * live, wind=(0.1, 0))
        elif D['kind'] == 'crumble':
            if D.get('hot'):
                heat = ease(seg(t, 0.1, 0.7))
                cool = ease(seg(t, 0.8, 1.4))
                setv(m, tintk=heat * (1 - 0.6 * cool), cut=lerp(-0.05, 1.1, ease(seg(t, 1.0, 2.15))), edgek=4.0)
                emit = 0.25 + 1.1 * heat * (1 - cool)
                front.data.energy = 1100 * heat * (1 - cool)
                front.location = (0, py - 1.2, mid_z)
                stiff = 1.0
            else:
                stone = ease(seg(t, 0.1, 0.75))
                setv(m, tintk=stone, cut=lerp(-0.05, 1.1, ease(seg(t, 0.85, 2.15))), edgek=3.0)
                stiff = stone
                emit = 0.25 * (1 - 0.5 * stone)
            shed.update(t, density=clamp(seg(t, 0.9, 1.1)) * 0.9, wind=(0.05, 0))
        elif D['kind'] == 'slash':
            ck = ease(seg(t, 0.42, 0.62))
            setv(m, cut=lerp(-0.02, 0.16, ck), edgek=2.0)
            gust = 0.35 * hitk
            amp = 0.2 + 0.15 * ck
            shed.update(t, density=0.6 * clamp(seg(t, 0.45, 0.6)), burst=0.3 * hitk)
        elif D['kind'] == 'rot':
            rk = ease(seg(t, 0.1, 1.1))
            setv(m, tintk=rk, cut=lerp(-0.05, 0.85, ease(seg(t, 0.55, 2.15))), edgek=1.2)
            amp = 0.2 * (1 - 0.6 * rk)
            emit = 0.25 * (1 - 0.6 * rk)
            shed.update(t, density=0.9 * seg(t, 0.3, 0.8), wind=(0.1, 0))
        elif D['kind'] == 'snap':
            # (the pole cracks at the last blow, and the banner goes over into the snow)
            fk = seg(t, 0.5, 1.35) ** 2
            upper.rotation_euler = (-math.radians(72) * fk, -math.radians(28) * fk, 0)
            gust = 0.25 * seg(t, 0.5, 1.35)
            snow.update(t, 0.5)
            shed.update(t, density=0.0)
        if D['kind'] != 'snap':
            snow.update(t, 99)
        setv(m, emitk=emit)
        cloth.update(t, amp=amp, gust=gust, stiff=stiff, lift=0.25)
        flicker(rim, t, 0.12, 1.0, 3.0)
        drift.update(t, density=0.7, wind=(0.1, 0))
    return at, BANNER


def link_empty(name, loc):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    return ob


# ======================================================================================================================================
# 3. The table
# ======================================================================================================================================

# (one metre of the table for every this many pixels of a piece's painting: every piece at the size the War Room draws it)
PX = 1.45 / 406


def piece_card(name, key, x, y, yaw, emit=0.35):
    iw, ih = size(key)
    m = dissolve_mat(name, art(key), emit=emit, field='up')
    hinge, ob = card(name, m, iw * PX, ih * PX, foot=(x, y, 0.005), face=yaw)
    return hinge, ob, m


def table(t, sc):
    reset(world_colour=(0.004, 0.003, 0.002), fog=0.004, fog_colour=(0.6, 0.45, 0.3))
    tw, th = size('table')
    tm, _ = card_mat('table', art('table'), emit=0.08, alpha=False, rough=0.55, spec=0.3)
    top = plane('table', 9, 9 * th / tw, tm)
    top.rotation_euler = (math.radians(-90), 0, 0)
    top.location = (0, 3.0, -0.01)
    mw, mh = size('map')
    mm, _ = card_mat('map', art('map'), emit=0.12, alpha=True, rough=0.9)
    mp = plane('map', 5.6, 5.6 * mh / mw, mm)
    mp.rotation_euler = (math.radians(-90), 0, 0)
    mp.location = (0, 3.2, 0.0)
    cam = camera(lens=36, fstop=1.8, focus=4)
    cam_from, cam_to = (0.35, -4.4, 2.75), (0.15, -3.5, 2.2)
    look = (0, 0.45, 0.45)
    hinge, piece, pm = piece_card('piece', f'piece-{ARMY}', 0, 0, 0)
    fhinge, fallen, fm = piece_card('fallen', f'fallen-{ARMY}', 0, 0.02, 0)
    setv(fm, fade=0.0)
    # (its neighbours on the map, out of focus behind it: the armies either side of it, and the keep)
    i = ORDER.index(ARMY)
    others = [ORDER[(i - 1) % 9], ORDER[(i + 1) % 9]]
    for j, (o, x, y) in enumerate([(others[0], -1.7, 2.4), (others[1], 1.9, 3.1)]):
        piece_card(f'n{j}', f'piece-{o}', x, y, 0, emit=0.2)
    kw, kh = size('keep-3')
    keep_m = dissolve_mat('keep', art('keep-3'), emit=0.25, field='up')
    card('keep', keep_m, kw * PX * 1.3, kh * PX * 1.3, foot=(0.2, 4.6, 0.0))
    cw, ch = size('candle')
    cm = dissolve_mat('candle', art('candle'), emit=0.9, field='up')
    card('candle', cm, cw * PX * 1.1, ch * PX * 1.1, foot=(-0.95, 0.55, 0.0))
    candle = light('candle_l', loc=(-0.9, 0.35, 1.35), energy=180, colour=(1.0, 0.62, 0.3), radius=0.08)
    fill = light('fill', kind='AREA', loc=(2.5, -2.5, 3.0), energy=160, colour=(0.85, 0.75, 0.65), size=3.0, look=(0, 0.3, 0.3))
    rim = light('rim', loc=(0.8, 1.6, 1.8), energy=120, colour=A['rim'], radius=0.4)
    flash = light('flash', loc=(0.2, -0.6, 0.6), energy=0, colour=(1.0, 0.85, 0.6), radius=0.3)
    dust = Burst('dust', 60, (0.05, 0.1, 0.05), (0.55, 0.45, 0.32), size=0.018, glow=0.3, speed=0.9, spread=1.0, up=0.6, fall=1.2, life=1.3, seed=7)
    motes = Drift('motes', 'dust', 50, (-2.5, -1, 0), (2.5, 4, 2.5), seed=8, glow=2.0, size=0.012)
    FALLS = 1.1

    def at(t):
        k = ease(t / TABLE)
        jolt = 0.025 * math.exp(-(t - FALLS) * 5) if t > FALLS else 0.0
        loc = lerpv(cam_from, cam_to, k)
        aim(cam, tuple(a + b for a, b in zip(loc, shake(t, jolt))), look)
        cam.data.dof.focus_distance = (cam.location - hinge.location).length - 0.1
        # (it rocks on its plinth, once, twice, and goes over)
        rock = math.sin(seg(t, 0.55, FALLS) * math.pi * 3) * math.radians(5) * seg(t, 0.55, FALLS)
        hinge.rotation_euler = (0, rock, 0)
        swap = ease(seg(t, FALLS, FALLS + 0.12))
        setv(pm, fade=1 - swap)
        setv(fm, fade=swap)
        settle = math.exp(-(t - FALLS) * 6) * math.sin((t - FALLS) * 30) * 0.02 if t > FALLS else 0.0
        fhinge.location.z = 0.005 + abs(settle)
        fk = math.exp(-(t - FALLS) * 6) if t > FALLS else 0.0
        flash.data.energy = 120 * fk
        dust.update(t, FALLS)
        flicker(candle, t, 0.2, 1.4, 5.0)
        motes.update(t, density=0.8)
    return at, TABLE


SHOTS = [fall, banner, table]


def main():
    out = os.path.join(OUT, ARMY)
    os.makedirs(out, exist_ok=True)
    only = {int(x) for x in os.environ.get('FRAMES', '').split(',') if x}
    step = int(os.environ.get('STEP', '1'))
    chunk = int(os.environ.get('CHUNK', '0'))
    resume = os.environ.get('RESUME')
    start, done = 0, 0
    for shot in SHOTS:
        secs = {'fall': FALL, 'banner': BANNER, 'table': TABLE}[shot.__name__]
        n = int(round(secs * FPS))
        want = lambda i: not ((only and start + i not in only) or (not only and i % step)) and not (resume and os.path.exists(os.path.join(out, f'f{start + i:04d}.png')))
        todo = [i for i in range(n) if want(i)]
        if not todo:
            start += n
            continue
        at, _ = shot(0, None)
        # (shadows from the key light alone: on this software driver every shadowed light costs some five seconds a frame, and the
        #  fires and flashes read as well without theirs. PROBE=noshadow|keyonly|allshadows to see what a frame costs)
        probe = os.environ.get('PROBE', 'keyonly')
        for ob in bpy.data.objects:
            if ob.type == 'LIGHT' and ('noshadow' in probe or ('keyonly' in probe and ob.name not in ('key', 'fill'))):
                ob.data.use_shadow = False
        for i in todo:
            t0 = time.time()
            at(i / FPS)
            bpy.context.scene.render.filepath = os.path.join(out, f'f{start + i:04d}.png')
            bpy.ops.render.render(write_still=True)
            print('frame', start + i, f'{time.time() - t0:.1f} s', flush=True)
            done += 1
            if chunk and done >= chunk:
                print('chunk done', flush=True)
                sys.exit(3)
        start += n
    print('frames', start)


main()
