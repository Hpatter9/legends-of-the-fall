"""INTRO-FILM v2 (docs/notes/intro-film-v2.md): a painting given depth, so that a moving camera sees it part like a real place, its near
rocks sliding past its far towers and its towers past the sky.

The painting is laid on a finely divided sheet, each point of which is pushed out along the line from an eye (`eye`) to the depth the
painting's own place there is at (`depth(u, v)`, in metres from the eye; u from the left, v from the top). Seen from the eye, the sheet is
exactly the painting; seen from anywhere near it, the near parts move across the far ones. Where a near thing meets a far one the sheet
stretches between them, so a shot keeps its camera within a few metres of the eye and lays mist or smoke where the stretch would show.

The depths are written by hand for each painting (`DEPTHS`), from a few shapes: bands down the picture (`band`), and soft blobs drawn
nearer than what is round them (`blob`); the nearest wins, with a soft join.
"""
import math
import bpy
from mathutils import Vector
from stage import card_mat, link
from prep import art, size


def band(v, stops):
    """A depth by height in the picture: `stops` [(v, depth), ...] from the top down, straight between them."""
    if v <= stops[0][0]:
        return stops[0][1]
    for (v0, d0), (v1, d1) in zip(stops, stops[1:]):
        if v <= v1:
            k = (v - v0) / max(1e-6, v1 - v0)
            return d0 + (d1 - d0) * k
    return stops[-1][1]


def blob(u, v, cx, cy, rx, ry, d, soft=0.35):
    """(depth, weight): a thing at depth `d` filling the ellipse about (cx, cy), its edge soft over `soft` of its size."""
    r = math.hypot((u - cx) / rx, (v - cy) / ry)
    w = 1.0 if r < 1 - soft else max(0.0, (1 - r) / soft)
    w = w * w * (3 - 2 * w)
    return d, w


def nearest(base, blobs):
    """The base depth with each blob drawn over it where it is nearer, blended by its weight."""
    d = base
    for bd, w in blobs:
        if bd < d:
            d = d + (bd - d) * w
    return d


# (each painting's depths: hand-read from the painting on a grid; u across from the left, v down from the top)

def _keep(u, v):
    # the sky far off; the valley's horizon at the right; the keep on its crag; the cliffs and the road coming down to the lens
    base = band(v, [(0.0, 90), (0.26, 80), (0.33, 60), (0.36, 34), (0.55, 20), (0.75, 11), (1.0, 6.5)])
    return nearest(base, [blob(u, v, 0.37, 0.24, 0.27, 0.16, 32, 0.4), blob(u, v, 0.37, 0.31, 0.3, 0.08, 30, 0.5),
                          blob(u, v, 0.07, 0.48, 0.1, 0.3, 9.0, 0.5), blob(u, v, 0.12, 0.7, 0.16, 0.12, 8.0, 0.5),
                          blob(u, v, 0.92, 0.75, 0.12, 0.1, 8.0, 0.5)])


def _graveyard(u, v):
    base = band(v, [(0.0, 90), (0.2, 70), (0.27, 42), (0.45, 24), (0.7, 15), (1.0, 12)])
    return nearest(base, [blob(u, v, 0.14, 0.32, 0.16, 0.28, 18, 0.45), blob(u, v, 0.88, 0.38, 0.14, 0.2, 16, 0.45),
                          blob(u, v, 0.55, 0.15, 0.25, 0.07, 55, 0.5)])


def _volcano(u, v):
    base = band(v, [(0.0, 95), (0.16, 80), (0.3, 50), (0.45, 30), (0.7, 16), (1.0, 12)])
    return nearest(base, [blob(u, v, 0.08, 0.38, 0.1, 0.3, 14, 0.45), blob(u, v, 0.74, 0.2, 0.2, 0.15, 45, 0.45)])


def _warcamp(u, v):
    base = band(v, [(0.0, 95), (0.2, 75), (0.28, 45), (0.45, 26), (0.7, 16), (1.0, 12)])
    return nearest(base, [blob(u, v, 0.17, 0.35, 0.18, 0.28, 15, 0.45), blob(u, v, 0.62, 0.42, 0.22, 0.12, 22, 0.5)])


def _sky(u, v):
    # a vista's sky and far land (cropped above its battlefield): clouds far off, the land's horizon at its foot
    return band(v, [(0.0, 140), (0.55, 120), (0.8, 90), (1.0, 70)])


DEPTHS = {'keep': _keep, 'graveyard': _graveyard, 'volcano': _volcano, 'warcamp': _warcamp, 'highlands-sky': _sky, 'plains-sky': _sky}


def relief(name, key, eye, lens=30.0, cover=1.12, res=(96, 144), emit=0.5, tint=(1, 1, 1), depth=None, scale=1.0, lift=0.0):
    """The painting `key` given its depths, seen exactly as painted from `eye` looking along +y through a lens of `lens` mm (the frame's
    height a 24 mm sensor's), filling `cover` times the frame's height. `scale` stretches every depth (a bigger place, the same picture);
    `lift` turns the eye's view up (a fraction of the frame's height) so a low camera sees the painting's middle."""
    fn = depth or DEPTHS[key]
    iw, ih = size(key)
    aspect = iw / ih
    th = math.tan(math.atan(12.0 / lens)) * cover
    nx, ny = res
    e = Vector(eye)
    verts, uvs = [], []
    for j in range(ny + 1):
        v = j / ny
        for i in range(nx + 1):
            u = i / nx
            d = fn(u, v) * scale
            ray = Vector(((u - 0.5) * 2 * th * aspect, 1.0, (0.5 - v) * 2 * th + lift * 2 * th))
            verts.append(tuple(e + ray * d))
            uvs.append((u, 1 - v))
    faces = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + nx + 1, a + nx + 2, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
    m, _ = card_mat(name, art(key), emit=emit, alpha=False, tint=tint, spec=0.0)
    me.materials.append(m)
    ob = link(bpy.data.objects.new(name, me))
    ob.visible_shadow = False
    return ob, m
