"""KEEP-GROWS-FILMS: the castle each film is shot on, put together from the map's own kit (kit.py) the way the map lays it (src/keepMapView.ts):
the countryside, the town inside the wall as it stands, the wall's runs and spurs at each side's ring with their towers and the gatehouse,
the buildings on their plots, the Hall of Heroes and the Rookery on their own ground, the outskirts in a belt outside the wall; and the
keep, at the stage the film starts from and at the stage it rises to. A film's castle is a likely castle at that stage (`SETS`), not the
player's own: the film ends close on the keep, where the two agree.
"""
import math
import bpy
from mathutils import Vector
from kit import built, moved

# (the plots built in each film's castle, with each building's level; the sides' rings follow from them as the game's `wallRings` does)
SETS = {
    1: {'N1': ('chapel', 1), 'NW1': ('treasury', 2)},
    2: {'N1': ('chapel', 2), 'NW1': ('treasury', 3), 'NE1': ('barracks', 3), 'SE1': ('library', 2)},
    3: {'N1': ('chapel', 3), 'NW1': ('treasury', 4), 'NE1': ('barracks', 4), 'SE1': ('library', 3), 'SW1': ('armoury', 3), 'N2': ('mageTower', 3)},
    4: {'N1': ('chapel', 3), 'NW1': ('treasury', 5), 'NE1': ('barracks', 5), 'SE1': ('library', 4), 'SW1': ('armoury', 5), 'N2': ('mageTower', 5),
        'NE2': ('stable', 4), 'SE2': ('watchtower', 2)},
    5: {'N1': ('chapel', 3), 'NW1': ('treasury', 5), 'NE1': ('barracks', 7), 'SE1': ('library', 5), 'SW1': ('armoury', 7), 'N2': ('mageTower', 7),
        'NE2': ('stable', 5), 'SE2': ('watchtower', 3), 'SW2': ('hall', 4), 'NW2': ('smithy', 3)},
}
FIXED = {'heroes': (745, 804), 'sanctum': (2 * 512 - 745, 804)}


def rings(plots):
    """Each side's ring (the map's `wallRings`), by the walk's six sides."""
    r = {}
    for s in ('N', 'NE', 'SE', 'SW', 'NW'):
        r[s] = 2 if f'{s}2' in plots else 1 if f'{s}1' in plots else 0
    r['S'] = min(r['SE'], r['SW'])
    return r


def outline(ns, rr):
    """The wall's outline as it stands (metres): each side's run at its ring, joined by the spurs at the corners."""
    G, ground = ns['GEO'], ns['ground']
    walk = G['walk']
    pts = []
    for i, side in enumerate(walk):
        prev = rr[walk[i - 1]]
        if prev != rr[side]:
            pts.append(ground(*G['ringCorners'][prev][i]))
        pts.append(ground(*G['ringCorners'][rr[side]][i]))
    return pts


def build(ns, film):
    """The castle for film `film` (it rises from stage film-1 to film). Returns {'old': keep objects, 'new': keep objects, 'all': ...}."""
    G, ground, M, OBJS = ns['GEO'], ns['ground'], ns['M'], ns['OBJS']
    plots = SETS[film]
    rr = rings(plots)
    top = max(rr.values())
    walk = G['walk']
    wall = outline(ns, rr)
    inside, edge_dist = ns['inside'], ns['edge_dist']
    # (the land: the countryside round the largest wall, as the map's ground is; then a wide meadow out to the horizon under it)
    ns['countryside'](ring=2)
    ns['plane']([(math.cos(a / 48 * math.tau) * 330, math.sin(a / 48 * math.tau) * 330) for a in range(48)], -0.05, M['grass'])
    # (the town: the full castle's, kept only inside the wall as it stands, as the map clips it)
    town = built(ns, lambda: ns['town'](ring=top))
    bpy.context.view_layer.update()
    cut = len(set(rr.values())) > 1
    for o in town:
        if o.type != 'MESH':
            continue
        if o.dimensions.x > 60:
            # (the town's ground is one plane over its whole ring: where the wall stands short of it, it is laid again to the wall's outline)
            o.hide_render = cut
            continue
        c = sum((o.matrix_world @ Vector(v) for v in o.bound_box), Vector()) / 8
        if not inside((c.x, c.y), wall):
            o.hide_render = True
    if cut:
        ns['plane'](wall, 0.021, M['yard'])
    # (the wall: each side's run, the spurs between rings, a tower at every corner, the gatehouse on the south)
    centre = (0.0, 0.0)
    corners = set()
    for i, side in enumerate(walk):
        r = rr[side]
        a, b = ground(*G['ringCorners'][r][i]), ground(*G['ringCorners'][r][(i + 1) % 6])
        ns['wall_run'](a, b, inner=centre)
        corners.add((round(a[0], 2), round(a[1], 2)))
        corners.add((round(b[0], 2), round(b[1], 2)))
        prev = rr[walk[i - 1]]
        if prev != r:
            lo, hi = min(prev, r), max(prev, r)
            ns['wall_run'](ground(*G['ringCorners'][lo][i]), ground(*G['ringCorners'][hi][i]))
    for x, y in corners:
        moved(built(ns, ns['tower']), x, y)
    gx, gy = ground(*G['gates'][rr['S']])
    moved(built(ns, ns['gatehouse']), gx, gy)
    # (the buildings on their plots, at their levels)
    for plot, (bid, L) in plots.items():
        b = G['plots'][plot]
        cx, cy = ground(b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
        fn, t = ns['GOTHIC'][bid]
        moved(built(ns, lambda: fn(min(L, t), t)), cx, cy)
    for key, (u, v) in FIXED.items():
        if film >= 2 or key == 'heroes':
            x, y = ground(u, v)
            moved(built(ns, ns['g_heroes'] if key == 'heroes' else ns['g_sanctum']), x, y)
    # (the outskirts in the belt just outside the wall as it stands)
    import json, os
    spots = json.load(open(os.path.join(ns['ROOT'], 'out', 'keep-map', 'outskirts.json')))
    for u, v, k in spots:
        p = ground(u, v)
        if inside(p, wall) or not (2.5 < edge_dist(p, wall) < 12.0):
            continue
        moved(built(ns, lambda: ns['outskirt'](k)), *p)
    # (the keep: where it stands, and what it rises to)
    old = built(ns, lambda: ns['keep_stage'](film - 1))
    fx = len(ns['FX'])
    new = built(ns, lambda: ns['keep_stage'](film))
    return {'old': old, 'new': new, 'fx_new': ns['FX'][fx:], 'rings': rr, 'wall': wall}
