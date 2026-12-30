# A plain stand-in, only to show the interface. NOT a design.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *
joint('base', 0, 0, 0); joint('view', 0, 1.5, -.25, 'base'); joint('crown', 0, 3.4, 0, 'base')
def box(x, y, z, w, h, d, m, j):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(x, y, z)); o = bpy.context.object; o.scale = (w, d, h); o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = .06; b.segments = 2; return put(o, j)
pink, gold = mat('coral latex', '#ff8f86'), mat('gold foil', '#ffc93f')
box(-1.3, 1.6, 0, .5, 3.2, .6, pink, 'base'); box(1.3, 1.6, 0, .5, 3.2, .6, pink, 'base'); box(0, 3.4, 0, 3.4, .5, .7, gold, 'crown')
bpy.ops.mesh.primitive_plane_add(size=1, location=P(0, 1.55, -.25), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (2.1, 3.1, 1); o.data.materials.append(mat('night', '#1a2a66')); put(o, 'view')
save()
