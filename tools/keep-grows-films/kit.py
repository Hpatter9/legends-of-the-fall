"""KEEP-GROWS-FILMS (docs/notes/keep-grows-films.md): the Castle map's own Blender kit, loaded for the films.

The map's castle is built from code in tools/keep-map/blender/build.py (the walls, towers, gatehouse, the keep in six stages, the ten
buildings at every level, the town and the countryside). That file renders its pieces when run; here its source is run only up to its list
of jobs, so every part of the kit (`keep_stage`, `town`, `countryside`, `GOTHIC`, the materials in `M`) is ready to call and nothing is
rendered. The film's scene is then turned from the map's (Cycles, one orthographic camera, a shadow catcher) into a film set (EEVEE, a
moving camera, a sky, haze), so the keep the player sees on the map is the same keep in the film, to the stone.

Nothing in tools/keep-map/ is changed.
"""
import math, os, sys
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'tools', 'keep-map', 'blender', 'build.py')


def load(dusk=False):
    """Run the map's build.py up to its jobs and hand back its namespace (`ns['keep_stage']`, `ns['M']`, `ns['OBJS']` ...)."""
    src = open(BUILD).read()
    cut = src.index('\nJOBS = []')
    argv = sys.argv
    sys.argv = [BUILD] + (['--dusk'] if dusk else [])
    ns = {'__file__': BUILD, '__name__': 'keep_map_build'}
    try:
        exec(compile(src[:cut], BUILD, 'exec'), ns)
    finally:
        sys.argv = argv
    return ns


def built(ns, make):
    """Call `make()` (a part of the kit) and return the objects it made (lights included)."""
    before = len(ns['OBJS'])
    make()
    return ns['OBJS'][before:]


def moved(objs, dx, dy):
    for o in objs:
        o.location.x += dx
        o.location.y += dy
    return objs


def box_of(objs):
    """The objects' box in metres: (x0, y0, z0, x1, y1, z1)."""
    bpy.context.view_layer.update()
    xs, ys, zs = [], [], []
    for o in objs:
        if o.type != 'MESH':
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            xs.append(p.x)
            ys.append(p.y)
            zs.append(p.z)
    return min(xs), min(ys), min(zs), max(xs), max(ys), max(zs)


def freeze(objs):
    """Join everything that never moves into one mesh (its modifiers applied first): EEVEE syncs every object every frame, and a castle
    of ten thousand parts cost half a minute a frame before anything was drawn."""
    objs = [o for o in objs if o.type == 'MESH' and o.name in bpy.data.objects]
    gone = [o for o in objs if o.hide_render]
    objs = [o for o in objs if not o.hide_render]
    for o in gone:
        bpy.data.objects.remove(o, do_unlink=True)
    if not objs:
        return None
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active
