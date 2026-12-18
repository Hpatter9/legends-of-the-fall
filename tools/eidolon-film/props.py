"""EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): the props modelled in Blender for Askel's films, in place of plain shapes: the
Kennel Bell (a hand bell turned on a lathe, its handle and clapper), the Kennel Collar (a riveted iron band with a brass buckle and the
keep's crest), and worn metal for both (its colour, roughness and bumps varied by noise, darker in the hollows). The Ember Heart is the
piece's own painting (`prep.py`, 'ember-heart'). Each is built at the origin, sized in metres, and placed by the shot."""
import math
import bmesh
import bpy
from stage import glow_mat, link, new_mat


def worn_metal(name, colour, rough=0.4, grime=0.55, scale=14.0, bump=0.25, glow=None, glow_strength=0.0):
    """Old metal: the colour darkened in patches of grime, the roughness varied (polished where hands go, dull in the hollows), a fine
    hammered bump; an optional glow (a heated rim)."""
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Metallic'].default_value = 1.0
    tc = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.6
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*(c * (1 - grime) for c in colour), 1)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    rr = nt.nodes.new('ShaderNodeMapRange')
    rr.inputs['To Min'].default_value = rough * 0.55
    rr.inputs['To Max'].default_value = min(1.0, rough * 1.6)
    nt.links.new(noise.outputs['Fac'], rr.inputs['Value'])
    nt.links.new(rr.outputs['Result'], p.inputs['Roughness'])
    fine = nt.nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = scale * 6
    fine.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], fine.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.02
    nt.links.new(fine.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    if glow:
        p.inputs['Emission Color'].default_value = (*glow, 1)
        p.inputs['Emission Strength'].default_value = glow_strength
    return m


def wood_mat(name, colour=(0.12, 0.05, 0.02)):
    m = new_mat(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = 6.0
    wave.inputs['Distortion'].default_value = 4.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*(c * 0.5 for c in colour), 1)
    ramp.color_ramp.elements[1].color = (*colour, 1)
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.45
    return m


def lathe(name, profile, mat, steps=64):
    """A solid turned on a lathe: `profile` is a closed outline of (radius, height) points, spun round the upright axis."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    edges = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.spin(bm, geom=vs + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_merge=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    link(ob)
    me.materials.append(mat)
    return ob


def parent_all(root, kids):
    for k in kids:
        k.parent = root
    return root


def kennel_bell(name, metal, wood):
    """The Kennel Bell: a hand bell some 0.5 m tall, its mouth flared, two raised bands, a clapper hanging inside and a turned wooden
    handle. Its mouth sits on the ground (z 0)."""
    # (the bell's outline from the lip up the outside to the crown, then back down the inside: a shell about 2 cm thick)
    outer = [(0.25, 0.0), (0.245, 0.02), (0.22, 0.05), (0.19, 0.1), (0.168, 0.16), (0.155, 0.22), (0.148, 0.28), (0.14, 0.32), (0.11, 0.36), (0.05, 0.38), (0.0, 0.385)]
    inner = [(0.0, 0.36), (0.045, 0.355), (0.1, 0.335), (0.125, 0.3), (0.13, 0.24), (0.14, 0.17), (0.16, 0.1), (0.195, 0.045), (0.23, 0.0)]
    body = lathe(name, outer + inner, metal)
    bands = [lathe(f'{name}Band{i}', [(r - 0.004, z - 0.008), (r + 0.008, z - 0.006), (r + 0.008, z + 0.006), (r - 0.004, z + 0.008)], metal)
             for i, (r, z) in enumerate([(0.2, 0.08), (0.15, 0.27)])]
    clapper = lathe(f'{name}Clapper', [(0.0, 0.03), (0.03, 0.035), (0.04, 0.06), (0.03, 0.085), (0.008, 0.1), (0.008, 0.36), (0.0, 0.36)], metal, steps=24)
    handle = lathe(f'{name}Handle', [(0.0, 0.38), (0.035, 0.38), (0.03, 0.42), (0.022, 0.46), (0.026, 0.58), (0.03, 0.66), (0.04, 0.69), (0.03, 0.72), (0.0, 0.725)], wood, steps=32)
    return parent_all(body, bands + [clapper, handle])


def kennel_collar(name, iron, brass, crest_colour=(1.0, 0.5, 0.12), radius=0.9, width=0.24, thick=0.07):
    """The Kennel Collar: an iron band `radius` round (to its inside), `width` deep and `thick` thick, lying flat on the ground (z 0);
    a ring of rivets round its outside; at the front (towards -y) a brass buckle plate with the keep's crest glowing in it and a D-ring
    hanging from it. Returns the band (the rest is parented to it) and the crest's material (its glow is the shot's to pulse)."""
    r0, r1, h = radius, radius + thick, width
    band = lathe(name, [(r0, 0.0), (r1, 0.0), (r1 + 0.01, h * 0.15), (r1 + 0.01, h * 0.85), (r1, h), (r0, h), (r0 - 0.008, h * 0.5)], iron, steps=96)
    kids = []
    rivet_mat = iron
    for i in range(18):
        a = i / 18 * math.tau + math.pi / 36
        for z in (h * 0.22, h * 0.78):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=0.045, location=(math.cos(a) * (r1 + 0.008), math.sin(a) * (r1 + 0.008), z))
            rv = bpy.context.object
            rv.name = f'{name}Rivet{i}_{z:.2f}'
            rv.scale = (0.8, 0.8, 0.6)
            rv.data.materials.append(rivet_mat)
            kids.append(rv)
    # (the buckle: a brass plate standing on the band's outside at the front, its edges bevelled)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -(r1 + 0.03), h / 2))
    plate = bpy.context.object
    plate.name = f'{name}Buckle'
    plate.scale = (0.36, 0.05, h * 1.25)
    bev = plate.modifiers.new('bevel', 'BEVEL')
    bev.width = 0.015
    bev.segments = 3
    plate.data.materials.append(brass)
    kids.append(plate)
    crest = glow_mat(f'{name}Crest', crest_colour, 1.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.075, depth=0.03, location=(0, -(r1 + 0.06), h / 2), rotation=(math.radians(90), 0, 0))
    gem = bpy.context.object
    gem.name = f'{name}CrestGem'
    gem.data.materials.append(crest)
    kids.append(gem)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.075, minor_radius=0.016, location=(0, -(r1 + 0.07), -0.02), rotation=(math.radians(70), 0, 0))
    ring = bpy.context.object
    ring.name = f'{name}DRing'
    ring.data.materials.append(brass)
    kids.append(ring)
    for k in kids:
        if k.type == 'MESH':
            for poly in k.data.polygons:
                poly.use_smooth = True
    return parent_all(band, kids), crest
