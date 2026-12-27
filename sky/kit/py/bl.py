# Blender helpers for the model sets. Blender is z-up here; the exporter turns it to y-up. Characters and machines face -Y in Blender (= +Z, towards the camera, in the game).
# Use: from bl import *   (run with the Python that has bpy)
import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Matrix, Euler, noise
TAU = math.tau

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def srgb(h):  # '#rrggbb' -> linear rgb
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

_m = {}
def mat(name, color='#ffffff', rough=0.7, metal=0.0, glow=None, power=1.0, alpha=1.0, double=False, image=None):
    """A material. glow = '#hex' makes it shine. Name it ink... for outline shells. image = a bpy image used as colour."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = (*srgb(glow), 1); b.inputs['Emission Strength'].default_value = power
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    if image: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    m.use_backface_culling = not double; m.diffuse_color = (*srgb(color), 1); return m

def link(o, m=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    return o

def new(name, verts, faces, m=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate(); me.update(); o = link(bpy.data.objects.new(name, me), m)
    if smooth: shade(o)
    return o

def from_bm(name, bm, m=None, smooth=False):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), m)
    if smooth: shade(o)
    return o

def at(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; return o

def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); o = at(from_bm(name, bm, m), loc, rot)
    if bevel: soften(o, bevel, seg)
    return o

def cyl(name, r, h, loc=(0, 0, 0), rot=(0, 0, 0), m=None, seg=24, r2=None, bevel=0.0, caps=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = at(from_bm(name, bm, m, True), loc, rot)
    if bevel: soften(o, bevel, 2)
    return o

def ball(name, r, loc=(0, 0, 0), scale=(1, 1, 1), m=None, sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); return at(from_bm(name, bm, m, True), loc, (0, 0, 0), scale)

def torus(name, R, r, loc=(0, 0, 0), rot=(0, 0, 0), m=None, seg=48, side=10, arc=TAU):
    full = abs(arc - TAU) < 1e-4; n = seg if full else seg + 1
    v = [((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for a in (arc * i / seg for i in range(n)) for b in (TAU * k / side for k in range(side))]
    f = [(i * side + k, (i + 1) % n * side + k, (i + 1) % n * side + (k + 1) % side, i * side + (k + 1) % side) for i in range(seg) for k in range(side)]
    if not full: f += [tuple(range(side)), tuple(reversed(range((n - 1) * side, n * side)))]
    return at(new(name, v, f, m, True), loc, rot)

def lathe(name, prof, seg=32, loc=(0, 0, 0), rot=(0, 0, 0), m=None, arc=TAU, smooth=True):
    """Turned shape: prof = [(radius, height), ...] from bottom to top."""
    full = abs(arc - TAU) < 1e-4; n = seg if full else seg + 1; k = len(prof)
    v = [(r * math.cos(a), r * math.sin(a), z) for a in (arc * i / seg for i in range(n)) for r, z in prof]
    f = [(i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1) for i in range(seg) for j in range(k - 1)]
    o = new(name, v, f, m); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if smooth: shade(o)
    return at(o, loc, rot)

def plate(name, pts, depth, loc=(0, 0, 0), rot=(0, 0, 0), m=None, bevel=0.0):
    """A flat outline [(x, z), ...] given a thickness along y. For blades, gables, wings, cloth panels."""
    n = len(pts); v = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in v]; [bm.faces.new([vs[i] for i in q]) for q in f]; o = at(from_bm(name, bm, m), loc, rot)
    if bevel: soften(o, bevel, 2)
    return o

def tube(name, pts, r, m=None, side=8, cyclic=False, res=6, smooth=True, flat=1.0, tilt=0.0):
    """A smooth tube through points. r = one radius or one per point (0 = pointed end). flat < 1 squashes it into a strap or hair lock."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); R = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    for b, p, q in zip(s.bezier_points, pts, R): b.co = p; b.radius = max(q, 1e-4); b.tilt = tilt; b.handle_left_type = b.handle_right_type = 'AUTO'
    s.use_cyclic_u = cyclic; s.resolution_u = res; s.use_smooth = smooth; cu.use_fill_caps = True; prof = bpy.data.curves.new(name + 'p', 'CURVE'); ps = prof.splines.new('POLY'); ps.points.add(side - 1)
    for i, p in enumerate(ps.points): p.co = (math.cos(TAU * i / side), math.sin(TAU * i / side) * flat, 0, 1)
    ps.use_cyclic_u = True; po = bpy.data.objects.new(name + 'p', prof); bpy.context.scene.collection.objects.link(po); cu.bevel_mode = 'OBJECT'; cu.bevel_object = po; o = link(bpy.data.objects.new(name, cu));
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); out = bpy.data.objects.new(name, me); bpy.data.objects.remove(o); bpy.data.objects.remove(po); me.materials.clear(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); link(out, m)
    if smooth: shade(out)
    return out

def blob(name, balls, m=None, res=0.05, tris=None):
    """Melts balls together into one organic body: balls = [(x, y, z, radius[, sx, sy, sz]), ...]. res = voxel size."""
    parts = [ball('b', b[3], b[:3], b[4:7] if len(b) > 4 else (1, 1, 1), None, 3) for b in balls]; o = join(parts, name); apply(o); md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = res; sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = 0.7; sm.iterations = 6; apply(o)
    if tris: thin(o, tris)
    o.data.materials.clear(); m and o.data.materials.append(m); shade(o); return o

# ---------- working on objects ----------
def only(o):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    for x in (o if isinstance(o, (list, tuple)) else [o]): x.select_set(True); bpy.context.view_layer.objects.active = x

def apply(o):
    """Bakes in the position, rotation, scale and modifiers."""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); flip = o.matrix_world.determinant() < 0
    if flip: me.flip_normals()
    o.modifiers.clear(); o.data = me; o.parent = None; o.matrix_world = Matrix(); return o

def join(objs, name=None):
    objs = [o for o in objs if o]; bpy.context.view_layer.update()
    for o in objs: apply(o)
    if len(objs) > 1: only(objs); bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    o = objs[0]
    if name: o.name = name
    return o

def copy(o, loc=None, rot=None, scale=None):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
    if loc is not None: c.location = loc
    if rot is not None: c.rotation_euler = rot
    if scale is not None: c.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return c

def mirror(o, axis='X'):  # a mirrored copy
    bpy.context.view_layer.update(); apply(o); c = copy(o); s = [1, 1, 1]; s['XYZ'.index(axis)] = -1; c.scale = s; bpy.context.view_layer.update(); return apply(c)

def shade(o, angle=None):
    """Smooth shading; with an angle (degrees), edges sharper than it stay hard."""
    for p in o.data.polygons: p.use_smooth = True
    if angle:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(angle)
        bm.to_mesh(o.data); bm.free()
    return o

def soften(o, w=0.02, seg=2, angle=35):
    """Rounded edges that catch the light. Do this on everything man-made."""
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle); b.harden_normals = True; shade(o); return o

def sub(o, n=2): s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = n; return shade(o)
def thick(o, t, off=-1): s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = t; s.offset = off; return o
def thin(o, tris):
    apply(o); o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
    if n > tris: d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = tris / n; apply(o)
    return o

def cut(o, tool, op='DIFFERENCE', keep=False):
    b = o.modifiers.new('bool', 'BOOLEAN'); b.object = tool; b.operation = op; b.solver = 'EXACT'; bpy.context.view_layer.update(); apply(o)
    if not keep: bpy.data.objects.remove(tool)
    return o

def fbm(p, scale=1.0, octaves=4, seed=0):  # noise from about -1 to 1
    return noise.fractal(Vector(p) * scale + Vector((seed * 13.7, seed * 7.1, seed * 3.3)), 1.0, 2.0, octaves)

def rough(o, amp, scale=1.0, octaves=4, seed=0, along=None):
    """Pushes the surface in and out with noise: rock, bark, dents. The mesh needs enough points."""
    apply(o); me = o.data; me.update(); ns = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, ns): v.co += (Vector(along) if along else n) * fbm(v.co, scale, octaves, seed) * amp
    me.update(); return o

def bend(o, f):  # moves every point: f(Vector) -> Vector
    apply(o)
    for v in o.data.vertices: v.co = f(v.co.copy())
    o.data.update(); return o

def outline(o, w=0.012, color='#1b1a26'):
    """An ink line around a model: a shell turned inside out. Use it on characters only, last, after colouring."""
    apply(o); me = o.data.copy(); s = bpy.data.objects.new(o.name + '_ink', me); bpy.context.scene.collection.objects.link(s); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.normal_update()
    for v, n in [(v, v.normal.copy()) for v in bm.verts]: v.co += n * w
    bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(mat('ink', color, double=False))
    for p in me.polygons: p.material_index = 0
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    return s

# ---------- colour ----------
def paint(o, f):
    """Colour per corner, multiplied with the material colour: f(position, normal, base) -> linear rgb (use srgb('#hex'), or grey (g, g, g)). This is where the hand-painted look comes from."""
    apply(o); me = o.data; me.update(); a = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a; me.color_attributes.render_color_index = me.color_attributes.find('Col'); ln = [n.vector.copy() for n in me.corner_normals]; mats = o.data.materials
    base = [Vector(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]) if m and m.use_nodes else Vector((1, 1, 1)) for m in mats] or [Vector((1, 1, 1))]
    for p in me.polygons:
        for li in p.loop_indices: c = f(me.vertices[me.loops[li].vertex_index].co, ln[li], base[min(p.material_index, len(base) - 1)]); a.data[li].color = (c[0], c[1], c[2], 1)
    return o

def painted(o, vary=0.12, scale=2.0, top=0.12, foot=0.25, seed=0):
    """A good start: lighter towards the sky, darker at the foot, gentle uneven colour."""
    apply(o); zs = [v.co.z for v in o.data.vertices]; a, b = min(zs), max(zs)
    def f(p, n, base): g = 1 + vary * fbm(p, scale, 3, seed) + top * n.z - foot * (1 - min(1, (p.z - a) / max(1e-3, (b - a) * 0.45))) ** 2; return (g, g, g)
    return paint(o, f)

def shadows(objs, strength=0.75, samples=24, dist=None, tint=(0.55, 0.6, 0.8)):
    """Bakes soft contact shadows (ambient occlusion) of all the given objects into their colours. Do it once, last, before outline(). It is what makes models look finished."""
    objs = [o for o in (objs if isinstance(objs, (list, tuple)) else [objs]) if o.type == 'MESH']; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.render.bake.target = 'VERTEX_COLORS'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    if dist: sc.world.light_settings.distance = dist
    for o in objs:
        apply(o); me = o.data; keep = me.color_attributes.get('Col')
        if not keep: keep = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); keep.data.foreach_set('color', [1.0] * (4 * len(keep.data)))
        ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ao
        if not me.materials: me.materials.append(mat('plain'))
    for o in objs:
        only(o); bpy.ops.object.bake(type='AO'); me = o.data; n = len(me.loops); A = [0.0] * (4 * n); C = [0.0] * (4 * n); me.color_attributes['AO'].data.foreach_get('color', A); me.color_attributes['Col'].data.foreach_get('color', C)
        for i in range(n):
            d = strength * (1 - min(1, A[4 * i]))
            for k in range(3): C[4 * i + k] *= 1 - d * (1 - tint[k] * 0.45)
        me.color_attributes['Col'].data.foreach_set('color', C); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.find('Col')
    return objs

def texture(o, size=1024, name=None, samples=8):
    """Turns node-based colours (noise, bricks, wear...) of an object's materials into one picture that goes into the .glb."""
    apply(o); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=0.01); bpy.ops.object.mode_set(mode='OBJECT'); img = bpy.data.images.new(name or o.name + '_tex', size, size); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.render.bake.target = 'IMAGE_TEXTURES'; sc.render.bake.margin = 6
    for m in o.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = False; b.use_pass_color = True; bpy.ops.object.bake(type='DIFFUSE'); img.pack(); r = o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value; m = mat(o.name + '_baked', '#ffffff', r, image=img); o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
    return o

# ---------- out ----------
def count():
    n = 0
    for o in bpy.context.scene.objects:
        if o.type == 'MESH': dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
    return n

def export(path):
    """Everything in the file goes out as one .glb."""
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True); n = count(); a = dict(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=85, export_animations=False, export_lights=False, export_cameras=False)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    if 'export_vertex_color' in props: a.update(export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    if 'export_active_vertex_color_when_no_material' in props: a['export_active_vertex_color_when_no_material'] = True
    bpy.ops.export_scene.gltf(**a); print(f'{os.path.basename(path)}: {n} triangles, {os.path.getsize(path) // 1024} KB'); return n
