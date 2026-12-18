"""EIDOLON-FILM-Vaelkhar: the Guest Wing's set dressing, so the oldest wing of the keep reads as a once-grand guest wing left three hundred
years under dust rather than bare boxes: faded damask wallpaper over oak panelling and a dado rail, a long runner rug down the corridor (the
clean line in the dust runs down it), the old kings' portraits in gilt frames, side tables with candlesticks, carved stone door frames
(fluted pilasters, capitals, a stepped cornice; a pointed arch and a crest over the last door), and a round table draped in velvet for the
letter, in a papered room with the guest's own portrait on its wall."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import bpy
import prep
from PIL import Image
from prep import ROOT, art, size
from stage import box, card_mat, link, new_mat, plane
from props import lathe, parent_all, worn_metal

# The old kings and queens whose portraits hang in the wing (the game's ruler paintings).
PORTRAITS = ['ruler-iron_stag', 'ruler-rose_duchess', 'ruler-moon_oracle', 'ruler-ember_sovereign', 'ruler-frost_witch', 'ruler-sun_viper',
             'ruler-storm_corsair', 'ruler-starlit_empress']
for _k in PORTRAITS:
    prep.SOURCES.setdefault(_k, (lambda k: lambda: Image.open(os.path.join(ROOT, f'src/art/cine/{k}.webp')).convert('RGB'))(_k))


def _op(nt):
    def op(o, a, b=None, clamp_=False):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = o
        n.use_clamp = clamp_
        for i, v in enumerate([a, b]):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    return op


def _mix(nt, fac, a, b):
    m = nt.nodes.new('ShaderNodeMix')
    m.data_type = 'RGBA'
    nt.links.new(fac, m.inputs['Factor'])
    for slot, v in (('A', a), ('B', b)):
        if isinstance(v, tuple):
            m.inputs[slot].default_value = (*v, 1)
        else:
            nt.links.new(v, m.inputs[slot])
    return m.outputs['Result']


def wallpaper_mat(name, ground=(0.07, 0.045, 0.08), stripe=(0.11, 0.08, 0.1), motif=(0.32, 0.23, 0.09)):
    """Faded damask: broad stripes of dusty plum, a small tarnished-gold motif in rows between them, paler patches where the sun once fell
    and dark water stains running down from the top. In the plane's own metres (x along the wall, z up)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    op = _op(nt)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = 0.9
    wv.inputs['Distortion'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    band = op('GREATER_THAN', wv.outputs['Fac'], 0.5)
    # (the motif: a voronoi's cells, its points' neighbourhood a small diamond of gold)
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 5.0
    vo.inputs['Randomness'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    dot = op('LESS_THAN', vo.outputs['Distance'], 0.11)
    col = _mix(nt, band, ground, stripe)
    col = _mix(nt, op('MULTIPLY', dot, 0.4), col, motif)
    # (faded patches and stains)
    fade = nt.nodes.new('ShaderNodeTexNoise')
    fade.inputs['Scale'].default_value = 0.6
    fade.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], fade.inputs['Vector'])
    col = _mix(nt, op('MULTIPLY', op('SUBTRACT', fade.outputs['Fac'], 0.45, True), 1.2), col, (0.2, 0.17, 0.17))
    stain = nt.nodes.new('ShaderNodeTexNoise')
    stain.inputs['Scale'].default_value = 3.0
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.15)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], stain.inputs['Vector'])
    st = op('MULTIPLY', op('SUBTRACT', stain.outputs['Fac'], 0.58, True), op('MULTIPLY', op('SUBTRACT', sep.outputs['Z'], -1.0), 0.5))
    col = _mix(nt, op('MINIMUM', op('MULTIPLY', st, 3.0), 0.7), col, (0.02, 0.015, 0.015))
    nt.links.new(col, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.85
    p.inputs['Metallic'].default_value = 0.0
    # (the gold motif a little shinier)
    nt.links.new(op('SUBTRACT', 0.85, op('MULTIPLY', dot, 0.45)), p.inputs['Roughness'])
    return m


def rug_mat(name, stripe=0.55, half=0.75, field=(0.13, 0.02, 0.05), border=(0.3, 0.2, 0.06), dust=(0.17, 0.155, 0.14)):
    """A long runner rug of wine-red wool with a gold border and a repeating lozenge down its middle, under three hundred years of grey
    dust, except one perfectly straight clean line `stripe` wide down its middle, where the colours still show. In the object's metres:
    x across the rug (half `half`), its plane's z along it."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    op = _op(nt)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    ax = op('ABSOLUTE', sep.outputs['X'])
    # (the border: two gold bands near the edges)
    b1 = op('MULTIPLY', op('GREATER_THAN', ax, half * 0.72), op('LESS_THAN', ax, half * 0.8))
    b2 = op('MULTIPLY', op('GREATER_THAN', ax, half * 0.86), op('LESS_THAN', ax, half * 0.92))
    # (the lozenges: |x| + |y mod 0.8 - 0.4| < 0.22, an outline)
    ym = op('ABSOLUTE', op('SUBTRACT', op('MODULO', op('ADD', sep.outputs['Z'], 100.0), 0.8), 0.4))
    dd = op('ADD', ax, ym)
    loz = op('MULTIPLY', op('GREATER_THAN', dd, 0.2), op('LESS_THAN', dd, 0.25))
    gold = op('MINIMUM', op('ADD', op('ADD', b1, b2), loz), 1.0)
    col = _mix(nt, gold, field, border)
    # (the wool's nap)
    nap = nt.nodes.new('ShaderNodeTexNoise')
    nap.inputs['Scale'].default_value = 90.0
    nt.links.new(tc.outputs['Object'], nap.inputs['Vector'])
    col = _mix(nt, op('MULTIPLY', nap.outputs['Fac'], 0.35), col, (0.0, 0.0, 0.0))
    # (the dust, all but the clean line)
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 60.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    patch = nt.nodes.new('ShaderNodeTexNoise')
    patch.inputs['Scale'].default_value = 3.0
    patch.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], patch.inputs['Vector'])
    edge = op('ADD', stripe / 2, op('MULTIPLY', op('SUBTRACT', fine.outputs['Fac'], 0.5), 0.04))
    dusty = op('MAXIMUM', op('MINIMUM', op('MULTIPLY', op('SUBTRACT', ax, edge), 14.0), 1.0), 0.0)
    cover = op('MINIMUM', op('MULTIPLY', dusty, op('ADD', 0.6, op('MULTIPLY', patch.outputs['Fac'], 0.5))), 1.0)
    col = _mix(nt, cover, col, dust)
    nt.links.new(col, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.95
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.15
    nt.links.new(nap.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m


def fluted_mat(name, colour=(0.075, 0.068, 0.07)):
    """Carved stone with flutes running up it (a pilaster's grooves, every 6 cm across), weathered."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*(c * 0.6 for c in colour), 1)
    r.color_ramp.elements[1].color = (*(c * 1.4 for c in colour), 1)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], p.inputs['Base Color'])
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.bands_direction = 'X'
    wv.wave_profile = 'SIN'
    wv.inputs['Scale'].default_value = 16.0
    wv.inputs['Distortion'].default_value = 0.0
    mp = nt.nodes.new('ShaderNodeMapping')
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.0)
    nt.links.new(mp.outputs['Vector'], wv.inputs['Vector'])
    # (a second wave across y, so the flutes show on whichever face of a jamb is turned to the corridor)
    wv2 = nt.nodes.new('ShaderNodeTexWave')
    wv2.bands_direction = 'Y'
    wv2.wave_profile = 'SIN'
    wv2.inputs['Scale'].default_value = 16.0
    wv2.inputs['Distortion'].default_value = 0.0
    nt.links.new(mp.outputs['Vector'], wv2.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY'
    nt.links.new(wv.outputs['Fac'], add.inputs[0])
    nt.links.new(wv2.outputs['Fac'], add.inputs[1])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.7
    nt.links.new(add.outputs[0], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = 0.7
    return m


def _bevel(ob, w=0.012):
    b = ob.modifiers.new('bevel', 'BEVEL')
    b.width = w
    b.segments = 2
    return ob


def carved_frame(name, w, h, stone, fluted, loc, face=0.0, gilt=None, crest=None):
    """A carved door surround (built facing -y, turned by `face`, standing on `loc`, the opening's foot in its middle): fluted pilasters on
    plinth blocks, capitals, a stepped entablature (architrave, frieze, cornice); with `crest`, a pointed arch over it holding a gilt
    medallion."""
    root = link(bpy.data.objects.new(name, None))
    t = 0.24
    kids = []
    for s in (-1, 1):
        x = s * (w / 2 + t / 2)
        kids.append(_bevel(box(f'{name}_pil{s}', (t, 0.3, h), (x, -0.05, h / 2), fluted)))
        kids.append(_bevel(box(f'{name}_plinth{s}', (t + 0.08, 0.38, 0.4), (x, -0.07, 0.2), stone)))
        kids.append(_bevel(box(f'{name}_cap{s}', (t + 0.1, 0.38, 0.14), (x, -0.07, h + 0.07), stone)))
        kids.append(_bevel(box(f'{name}_cap2{s}', (t + 0.04, 0.34, 0.06), (x, -0.06, h - 0.03), stone)))
    W = w + 2 * t
    z = h + 0.14
    for i, (dw, dd, hh) in enumerate([(0.12, 0.34, 0.16), (0.12, 0.3, 0.22), (0.3, 0.46, 0.08), (0.4, 0.52, 0.1)]):
        kids.append(_bevel(box(f'{name}_ent{i}', (W + dw, dd, hh), (0, -0.04 - dd * 0.12, z + hh / 2), stone), 0.008))
        z += hh
    if crest:
        from kit import arch_frame
        a = arch_frame(f'{name}_arch', w * 0.8, 0.0, 0.18, 0.3, stone, loc=(0, -0.2, z), peak=0.75)
        kids.append(a)
        g = lathe(f'{name}_crest', [(0.0, 0.0), (0.26, 0.0), (0.3, 0.03), (0.26, 0.07), (0.16, 0.1), (0.0, 0.11)], gilt or stone, steps=40)
        g.rotation_euler = (math.radians(90), 0, 0)
        g.location = (0, -0.22, z + 0.55)
        kids.append(g)
        kids.append(crest_glow(f'{name}_gem', (0, -0.33, z + 0.55)))
    parent_all(root, kids)
    root.location = loc
    root.rotation_euler = (0, 0, face)
    return root


def crest_glow(name, loc):
    from stage import glow_mat
    m = glow_mat(name + '_m', (0.55, 0.15, 1.0), 4.0)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.06, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.data.materials.append(m)
    return ob


def portrait(name, key, w, loc, face, gilt, dust=(0.55, 0.52, 0.56)):
    """An old king's portrait in a gilt frame, hung on a wall (built facing -y, turned by `face`), tipped forward a little as old frames
    hang, its painting dulled with dust."""
    root = link(bpy.data.objects.new(name, None))
    iw, ih = size(key)
    h = w * ih / iw
    m, _ = card_mat(name + '_m', art(key), emit=0.04, alpha=False, tint=dust, rough=0.6)
    pic = plane(name + '_pic', w, h, m)
    pic.location = (0, -0.02, 0)
    t = 0.1
    kids = [pic]
    for i, (sz, at) in enumerate([((w + 2 * t, 0.07, t), (0, -0.03, h / 2 + t / 2)), ((w + 2 * t, 0.07, t), (0, -0.03, -h / 2 - t / 2)),
                                  ((t, 0.07, h), (-w / 2 - t / 2, -0.03, 0)), ((t, 0.07, h), (w / 2 + t / 2, -0.03, 0))]):
        kids.append(_bevel(box(f'{name}_f{i}', sz, at, gilt), 0.025))
    parent_all(root, kids)
    root.location = loc
    root.rotation_euler = (math.radians(6), 0, face)
    return root


def side_table(name, wood, brass, loc, face=0.0):
    """A narrow side table against a wall (built facing -y): a top with a moulded edge, an apron, four turned legs; on it a brass
    candlestick with a burnt-down candle and a small dish."""
    root = link(bpy.data.objects.new(name, None))
    kids = [_bevel(box(f'{name}_top', (1.0, 0.42, 0.05), (0, 0, 0.86), wood), 0.015), box(f'{name}_apron', (0.9, 0.34, 0.1), (0, 0, 0.78), wood)]
    leg = [(0.0, 0.0), (0.03, 0.0), (0.028, 0.15), (0.04, 0.3), (0.022, 0.45), (0.035, 0.6), (0.03, 0.73), (0.04, 0.75), (0.04, 0.84), (0.0, 0.84)]
    for i, (x, y) in enumerate([(-0.42, -0.14), (0.42, -0.14), (-0.42, 0.14), (0.42, 0.14)]):
        l = lathe(f'{name}_leg{i}', leg, wood, steps=16)
        l.location = (x, y, 0)
        kids.append(l)
    stick = lathe(f'{name}_stick', [(0.0, 0.0), (0.07, 0.0), (0.075, 0.015), (0.03, 0.03), (0.018, 0.1), (0.025, 0.14), (0.014, 0.2), (0.035, 0.24), (0.035, 0.26), (0.0, 0.26)], brass, steps=24)
    stick.location = (-0.25, 0, 0.885)
    wax = new_mat(f'{name}_wax')
    wax.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.5, 0.45, 0.38, 1)
    wax.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0.3
    candle = lathe(f'{name}_candle', [(0.0, 0.0), (0.02, 0.0), (0.02, 0.07), (0.016, 0.08), (0.0, 0.075)], wax, steps=16)
    candle.location = (-0.25, 0, 0.885 + 0.26)
    dish = lathe(f'{name}_dish', [(0.0, 0.0), (0.09, 0.0), (0.11, 0.025), (0.1, 0.03), (0.08, 0.01), (0.0, 0.01)], brass, steps=32)
    dish.location = (0.2, 0.02, 0.885)
    kids += [stick, candle, dish]
    parent_all(root, kids)
    root.location = loc
    root.rotation_euler = (0, 0, face)
    return root


def draped_table(name, wood, velvet, gold, r=0.45, h=0.95):
    """A small round table draped in velvet, for the letter: a turned pedestal on a spread foot, and a velvet cloth laid over its top and
    falling in folds, a gold fringe at its hem. Its top at `h`; returns the root."""
    root = link(bpy.data.objects.new(name, None))
    ped = lathe(f'{name}_ped', [(0.0, 0.0), (0.3, 0.0), (0.3, 0.04), (0.12, 0.1), (0.07, 0.2), (0.09, 0.4), (0.05, 0.6), (0.07, h - 0.08), (0.0, h - 0.08)], wood, steps=32)
    top = lathe(f'{name}_top', [(0.0, h - 0.06), (r, h - 0.06), (r, h), (0.0, h)], wood, steps=48)
    # (the cloth: over the top, then hanging, flaring a little, its hem folded)
    hang = 0.55
    prof = [(0.0, h + 0.012), (r + 0.015, h + 0.012), (r + 0.035, h - 0.04)] + [(r + 0.04 + 0.1 * k * k, h - 0.04 - hang * k) for k in (0.25, 0.5, 0.75, 1.0)]
    prof += [(r + 0.12, h - 0.04 - hang), (r + 0.015, h - 0.06), (0.0, h - 0.06)]
    cloth = lathe(f'{name}_cloth', prof, velvet, steps=96)
    for v in cloth.data.vertices:
        drop = max(0.0, (h - 0.04 - v.co.z) / hang)
        if drop > 0:
            a = math.atan2(v.co.y, v.co.x)
            k = 1 + (0.07 * math.sin(a * 9) + 0.03 * math.sin(a * 17 + 1)) * drop
            v.co.x *= k
            v.co.y *= k
    fringe = lathe(f'{name}_fringe', [(r + 0.1, h - 0.04 - hang - 0.04), (r + 0.13, h - 0.04 - hang - 0.04), (r + 0.13, h - 0.04 - hang + 0.01), (r + 0.1, h - 0.04 - hang + 0.01)], gold, steps=96)
    for v in fringe.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + 0.07 * math.sin(a * 9) + 0.03 * math.sin(a * 17 + 1)
        v.co.x *= k
        v.co.y *= k
    parent_all(root, [ped, top, cloth, fringe])
    return root


def dress_wall(prefix, side, length, y0, doors, pilasters, paper, panel, rail, gilt, wood, brass, portraits, tables, y_end=None):
    """Paper one wall of the corridor (`side` -1 left, +1 right; the wall's face at x = side * 2.49) from `y0` for `length`: damask above a
    panelled dado and its rail, raised panels where no door or pilaster stands, and the portraits and side tables named by their y."""
    x = side * 2.49
    face = math.radians(90 if side < 0 else -90)
    wp = plane(f'{prefix}_paper', length, 5.4, paper)
    wp.location = (x, y0 + length / 2, 1.3 + 2.7)
    wp.rotation_euler = (0, 0, face)
    dado = box(f'{prefix}_dado', (0.05, length, 1.25), (x - side * 0.02, y0 + length / 2, 0.625), panel)
    box(f'{prefix}_rail', (0.1, length, 0.07), (x - side * 0.05, y0 + length / 2, 1.28), rail)
    box(f'{prefix}_skirt', (0.08, length, 0.16), (x - side * 0.04, y0 + length / 2, 0.08), rail)
    y = y0 + 0.2
    i = 0
    while y + 0.8 < y0 + length:
        mid = y + 0.4
        if all(abs(mid - d) > 1.3 for d in doors) and all(abs(mid - p) > 0.65 for p in pilasters):
            _bevel(box(f'{prefix}_pan{i}', (0.03, 0.7, 0.75), (x - side * 0.055, mid, 0.62), panel), 0.01)
            i += 1
        y += 0.95
    for j, (py, key) in enumerate(portraits):
        portrait(f'{prefix}_por{j}', key, 0.72, (x - side * 0.08, py, 2.55), face, gilt)
    for j, ty in enumerate(tables):
        side_table(f'{prefix}_tab{j}', wood, brass, (x - side * 0.25, ty, 0), face)
