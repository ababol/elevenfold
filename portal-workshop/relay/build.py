"""Last stop in Paradise. Profiles drawn directly in the player's plane."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from math import sin, cos, pi, sqrt

joint('base',0,0,0)
honey=mat('butter yellow','#ffda64')
amber=mat('honey','#ef9745')
ink=mat('cocoa','#3b1832')
milk=mat('starlight','#fff6ae',True)
mint=mat('peppermint','#91f3d9')
blue=mat('twilight','#283661')
night=mat('night','#131e48')
rose=mat('candy','#ff8073')

def mesh(points,faces,m,j='base',smooth=True):
    me=bpy.data.meshes.new('toy')
    me.from_pydata([P(*p) for p in points],[],faces)
    me.update()
    o=bpy.data.objects.new('piece',me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    for f in me.polygons: f.use_smooth=smooth
    put(o,j)
    return o

def ball(x,y,z,w,h,d,m,j='base',n=16,k=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=k,location=P(x,y,z))
    o=bpy.context.object
    o.scale=(w,d,h)
    o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    return put(o,j)

def path(p,*parts):
    a=Vector(p)
    out=[a]
    for part in parts:
        if len(part)==2: out.append(Vector(part))
        else:
            n,x,y,u,v,r,s=part
            for i in range(1,n+1):
                t=i/n
                out.append(a*(1-t)**3+Vector((x,y))*(3*t*(1-t)**2)+
                           Vector((u,v))*(3*t*t*(1-t))+Vector((r,s))*t**3)
        a=out[-1]
    return out

def shell(line,back,front,r,m,j='base',steps=4):
    # Counterclockwise outline, rolled edges, broad flat face.
    if sum(p.x*q.y-q.x*p.y for p,q in zip(line,line[1:]+line[:1]))<0:
        line=line[::-1]
    n=len(line)
    offsets=[]
    for i,p in enumerate(line):
        a=(p-line[i-1]).normalized()
        b=(line[(i+1)%n]-p).normalized()
        offsets.append(Vector((-a.y-b.y,a.x+b.x))/(1+a.dot(b)))
    bands=[]
    for sign,edge in ((-1,back+r),(1,front-r)):
        for i in range(steps+1):
            t=(i if sign==1 else steps-i)*pi/(2*steps)
            bands.append((r*(1-cos(t)),edge+sign*r*sin(t)))
    vs=[(*(p+v*d),z) for d,z in bands for p,v in zip(line,offsets)]
    fs=[list(reversed(range(n)))]
    for k in range(len(bands)-1):
        for i in range(n):
            a=k*n+i
            b=k*n+(i+1)%n
            fs.append((a,b,b+n,a+n))
    fs.append(list(range(len(vs)-n,len(vs))))
    return mesh(vs,fs,m,j)

def tube(line,z,radii,m,j='base',n=10,depth=1):
    vs=[]; fs=[]
    for i,(p,r) in enumerate(zip(line,radii)):
        v=(line[min(i+1,len(line)-1)]-line[max(i-1,0)]).normalized()
        for b in range(n):
            t=2*pi*b/n
            vs.append((p.x-r*v.y*cos(t),p.y+r*v.x*cos(t),z+depth*r*sin(t)))
            if i:
                a=(i-1)*n+b; c=(i-1)*n+(b+1)%n
                fs.append((a,c,c+n,a+n))
    fs.extend([list(reversed(range(n))),list(range(len(vs)-n,len(vs)))])
    mesh(vs,fs,m,j)

# One unbroken sweep, from the left heel round the horn to the right heel,
# then back under the arch. The night is inset into a deep rebate.
rim=path((-2.02,-.10),(-2.02,1.43),
    (6,-2.14,1.9,-2.32,2.24,-2.28,2.92),
    (10,-2.19,4.32,-.91,5.23,.46,5.23),
    (7,1.04,5.23,1.55,5.10,1.85,4.87),
    (5,2.05,4.70,1.97,4.55,1.76,4.58),
    (8,.94,4.69,.13,4.39,-.27,3.64),
    (9,.85,3.69,1.73,3.18,1.73,2.01),
    (1.73,-.10),(1.075,-.10),(1.075,2.03))
rim += [Vector((1.075*cos(i*pi/20),2.03+1.075*sin(i*pi/20))) for i in range(1,21)]
rim.append(Vector((-1.075,-.10)))
shell(rim,-.83,.38,.16,honey)
joint('view',0,1.57,-.44,'base')
mesh([(-1.14,-.02,-.44),(1.14,-.02,-.44),(1.14,3.16,-.44),(-1.14,3.16,-.44)],[(0,1,2,3)],night,'view',False)
shell(path((-1.13,-.04),(1.13,-.04),(1.13,3.15),(-1.13,3.15)),-.76,-.48,.06,blue,steps=2)
shell(path((-1.14,-.074),(1.14,-.074),(1.14,.08),(-1.14,.08)),-.48,.66,.055,amber,steps=3)

# Face. The sleepy lid turns into a delighted crescent.
joint('lid',-1.31,3.89,.38,'base')
tube(path((-1.66,4.03),(10,-1.62,3.72,-1.25,3.68,-.98,3.95)),.40,
     [.015,.048,.069,.077,.08,.08,.075,.069,.06,.044,.014],ink,'lid')
joint('eye',-1.31,3.89,.38,'base')
ball(-1.31,3.89,.398,.157,.21,.076,ink,'eye')
ball(-1.36,3.976,.47,.045,.055,.022,milk,'eye',10,6)
ball(-.66,3.59,.41,.338,.293,.315,mat('lemon drop','#fff098'),n=20,k=12)
tube(path((-1.76,3.46),(10,-1.72,3.16,-1.43,3.02,-1.16,3.14)),.39,
     [.008,.03,.039,.043,.044,.046,.045,.043,.036,.027,.009],ink)
ball(-1.88,3.61,.378,.166,.087,.038,rose,n=12,k=6)

# A fat star with a recessed luminous centre.
joint('pendant',1.755,4.725,0,'base')
tube(path((1.755,4.73),(1.755,4.04)),0,[.043,.043],amber,'pendant')
def star(r):
    pts=[]
    for i in range(10):
        a=pi*.5+pi*.2*i
        d=r*(1 if i%2==0 else .60)
        pts.append(Vector((1.755+d*cos(a),3.83+d*sin(a))))
    return pts
shell(star(.51),-.19,.19,.078,amber,'pendant',3)
shell(star(.374),.157,.217,.024,milk,'pendant',2)

# Make each cloud bank a single closed skin. Only these volumes enter
# the voxel union, so the polished rim and its normals stay untouched.
def cloud(side):
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=16,radius=1)
    bm.verts.index_update()
    unit=[v.co.copy() for v in bm.verts]
    faces=[tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    points=[]
    polygons=[]
    def puff(x,y,z,w,h,d):
        transform=Matrix.Translation(P(side*x,y,z)) @ Matrix.Diagonal((w,d,h,1))
        start=len(points)
        points.extend(transform @ v for v in unit)
        polygons.extend(tuple(start+i for i in f) for f in faces)

    puff(1.80,.48,-.10,.67,.61,.90)
    puff(1.87,1.12,-.13,.575,.605,.76)
    puff(1.53,.46,.405,.45,.52,.545 if side<0 else .43)
    puff(1.875,.405,.39,.57,.53,.58 if side<0 else .45)
    if side==1:
        puff(1.66,.68,.45,.573,.57,.40)
        puff(1.91,1.92,-.13,.425,.48,.57)
        puff(1.82,1.31,.28,.61,.635,.55)
    else:
        puff(1.65,1.13,.36,.56,.60,.53)
        puff(1.78,1.62,.21,.642,.592,.50)

    # Roll the crest out of the bank and ease its tip back into the puff.
    x,y=(1.757,1.66) if side<0 else (1.624,.63)
    curl=path((x+.08,y-.55),(18,x+.72,y-.38,x+.48,y+.45,x-.05,y+.35),
              (18,x-.53,y+.26,x-.35,y-.32,x-.04,y-.17),
              (12,x+.12,y-.10,x+.06,y+.06,x,y+.04))
    radii=[.26,.284,.273,.257,.244,.24,.23,.218,.213,.202,.193,.18,.17,.16,.145,.116,.066]
    for i,point in enumerate(curl):
        k=min(i//3,len(radii)-2)
        r=radii[k]+(radii[k+1]-radii[k])*(i/3-k)
        z=(.62 if side<0 else .741)+.06*sin(pi*i/48)+.05*(i/48)
        puff(*point,z,r,r,1.15*r)

    obj=mesh([],[],mint)
    obj.data.from_pydata(points,[],polygons)
    obj.data.update()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.data.remesh_voxel_size=.024
    bpy.ops.object.voxel_remesh()
    smooth=obj.modifiers.new('Soften joins','SMOOTH')
    smooth.factor=.85
    smooth.iterations=14
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    obj.data.calc_loop_triangles()
    reduce=obj.modifiers.new('Cloud budget','DECIMATE')
    reduce.ratio=2360/len(obj.data.loop_triangles)
    reduce.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=reduce.name)
    for f in obj.data.polygons: f.use_smooth=True

    bm=bmesh.new()
    bm.from_mesh(obj.data)
    assert all(e.is_contiguous for e in bm.edges)
    assert len(bm.verts)-len(bm.edges)+len(bm.faces)==2
    bm.free()

cloud(-1)
cloud(1)
save()
