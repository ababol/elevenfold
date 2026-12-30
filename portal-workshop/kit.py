"""from kit import *  at the top of build.py; save() at its end. Runs inside Blender.
P(x, y, z): a place in the GAME's axes (x to the right, y up, z towards the player) as Blender's (x, -z, y).
joint(name, x, y, z, parent=None): a named point parts turn round. Put meshes on it with put(mesh_object, 'joint').
mat(name, '#hex', glow=False): a plain painted colour. glow: it shines by itself, always. 'glow | lamp a', 'glow | lamp b', 'glow | lamp c': lamps that blink in turn on the beat."""
import bpy, bmesh, json, os, math, sys
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
HERE = os.path.dirname(os.path.abspath(__file__)); J = {}; M = {}
def P(x, y, z): return Vector((x, -z, y))
def joint(name, x, y, z, parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o)
    if parent: o.parent = J[parent]; o.location = P(x, y, z) - J[parent].matrix_world.translation
    else: o.location = P(x, y, z)
    bpy.context.view_layer.update(); J[name] = o; return o
def put(o, name):
    bpy.context.view_layer.update(); w = o.matrix_world.copy(); o.parent = J[name]; o.matrix_parent_inverse = J[name].matrix_world.inverted(); o.matrix_world = w; return o
def rgb(h):
    c = [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [*[v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c], 1]
def mat(name, h, glow=False):
    name = name if not glow or name.startswith('glow') else 'glow | ' + name
    if name in M: return M[name]
    m = M[name] = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb(h); b.inputs['Roughness'].default_value = .55
    if glow: b.inputs['Emission Color'].default_value = rgb(h); b.inputs['Emission Strength'].default_value = 1
    return m
def save(most=8000):
    """One mesh for each joint (parts are joined, modifiers applied), then portal.glb and a check of the numbers."""
    if 'base' not in J: joint('base', 0, 0, 0)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); groups = {}
    for o in list(bpy.context.scene.objects):
        if o.type not in ('MESH', 'CURVE', 'SURFACE', 'FONT', 'META'): continue
        p = o
        while p and p.name not in J: p = p.parent
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world); groups.setdefault(p.name if p else 'base', []).append(me)
        if o.matrix_world.determinant() < 0: me.flip_normals()
    for o in list(bpy.context.scene.objects):
        if o.name not in J: bpy.data.objects.remove(o)
    tris = 0; lo = [9e9] * 3; hi = [-9e9] * 3
    for name, meshes in groups.items():
        parts = []
        for me in meshes:
            o = bpy.data.objects.new('part', me); bpy.context.collection.objects.link(o); parts.append(o)
            for v in me.vertices:
                q = (v.co.x, v.co.z, -v.co.y); lo = [min(a, b) for a, b in zip(lo, q)]; hi = [max(a, b) for a, b in zip(hi, q)]
            me.calc_loop_triangles(); tris += len(me.loop_triangles)
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts: o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.data.transform(J[name].matrix_world.inverted()); o.name = name + '-mesh'; o.parent = J[name]; o.matrix_parent_inverse = Matrix(); o.matrix_basis = Matrix()
    out = os.path.join(HERE, 'portal.glb'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_texcoords=False, export_cameras=False, export_lights=False)
    print('BUILT', tris, 'triangles,', len(J), 'joints,', round(os.path.getsize(out) / 1024), 'KB')
    print('x %.2f to %.2f   y %.2f to %.2f   z %.2f to %.2f' % (lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
    bad = []
    if tris > most: bad.append(f'more than {most} triangles')
    if len(J) > 24: bad.append('more than 24 joints')
    if 'view' not in groups: bad.append('no mesh on a joint called view')
    if lo[0] < -2.55 or hi[0] > 2.55 or lo[1] < -.35 or hi[1] > 5.4 or lo[2] < -1.7 or hi[2] > 1.25: bad.append('outside of the space it has')
    print('TO REPAIR: ' + '; '.join(bad) if bad else 'the numbers are fine')
