# Short rays into the stone joints darken the sheltered corners.
from mathutils.bvhtree import BVHTree
from bl import *
from math import sin, cos, sqrt
def finish(o):
 apply(o)
 me=o.data
 tree=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons])
 rays=[]
 for i in range(32):
  z=(i+.5)/16-1
  r=sqrt(1-z*z)
  rays.append(Vector((r*sin(i*2.4),r*cos(i*2.4),z)))
 def colour(p,n,base):
  a=p+n*.016
  shade=0
  for v in rays:
   k=n.dot(v)
   if k<.04:continue
   hit=tree.ray_cast(a,v,.53)[3]
   if hit!=None:shade+=k*(1-hit/.53)
  ink=min(.68,shade*.091)
  tone=1+.13*fbm(p,3,3)+.09*n.z
  return tuple(tone*(1-ink*t) for t in (.93,1.05,1.08))
 old=me.color_attributes.get('Col')
 glaze={}
 if old:
  for poly in me.polygons:
   if me.materials[poly.material_index].name=='casting':
    for i in poly.loop_indices:
     glaze[i]=old.data[i].color[:]
 paint(o,colour)
 for poly in me.polygons:
  # Keep the long plaster faces bright. Occlusion at their corners would
  # otherwise darken the entire wall under the gallery.
  name=me.materials[poly.material_index].name
  if name in ('lime plaster','marble honey'):
   weight=.86 if name=='lime plaster' else .31
   for i in poly.loop_indices:
    corner=o.data.color_attributes['Col'].data[i]
    corner.color=tuple(a*(1-weight)+b*weight for a,b in zip(corner.color,(1.,.945,.905,1.)))
  if name=='dawn':
   for i in poly.loop_indices:
    corner=o.data.color_attributes['Col'].data[i]
    corner.color=(.95,.90,.86,1)
 for i,c in glaze.items():
  if c[0]>.01:
   o.data.color_attributes['Col'].data[i].color=c

def course(x,y,z,levels,m,bevel=0):
 # The four sides can taper together, with an unbroken rim at each level.
 v=[(x+u*w/2,-z+t*d/2,y+h) for h,w,d in levels for u,t in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 faces=[(3,2,1,0),tuple(range(len(v)-4,len(v)))]
 for a in range(0,len(v)-4,4):
  for j in range(4):
   i=a+j;k=a+(j+1)%4
   faces.append((i,k,k+4,i+4))
 o=new('course',v,faces,m)
 return soften(o,bevel,1) if bevel else o

def contacts(o):
 # Audit separate castings and masonry before packing.
 import bmesh
 bm=bmesh.new()
 bm.from_mesh(o.data)
 pieces=[]
 for v in bm.verts:
  if v.tag: continue
  v.tag=True
  vs=[v]
  for a in vs:
   for e in a.link_edges:
    b=e.other_vert(a)
    if not b.tag: vs.append(b); b.tag=True
  ids={a:i for i,a in enumerate(vs)}
  pts=[a.co.copy() for a in vs]
  faces=[[ids[b] for b in f.verts] for f in set(f for a in vs for f in a.link_faces)]
  pieces.append((BVHTree.FromPolygons(pts,faces,epsilon=.001),sum(pts,Vector())/len(vs)))
 bm.free()
 parents=list(range(len(pieces)))
 def root(i):
  while parents[i]!=i: i=parents[i]
  return i
 for i,(a,_) in enumerate(pieces):
  for j in range(i):
   if a.overlap(pieces[j][0]): parents[root(i)]=root(j)
 groups={}
 for i,(a,p) in enumerate(pieces):
  groups.setdefault(root(i),[]).append(' '.join('%.2f'%v for v in (p.x,p.z,-p.y)))
 for g in sorted(groups.values(),key=len,reverse=True)[1:]: print('Check contact',o.name,len(g),g[:3])
