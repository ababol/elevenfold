"""Run from plane/ with python3 src/dart.py. Coordinates in metres, nose at zero."""
import json, struct, random
from math import pi, sin, cos, hypot
from pathlib import Path

parts = {}
def part(name):
    global mesh
    mesh = parts[name] = []

def add(a,b):
    return tuple(x+y for x,y in zip(a,b))
def sub(a,b):
    return tuple(x-y for x,y in zip(a,b))
def mul(a,s):
    return tuple(x*s for x in a)
def normal(a,b,c):
    x,y,z = sub(b,a)
    i,j,k = sub(c,a)
    n = y*k-z*j,z*i-x*k,x*j-y*i
    return mul(n,1/(hypot(*n) or 1))
def face(color,*points):
    for a,b in zip(points[1:],points[2:]):
        if a != b and a != points[0] and b != points[0]:
            mesh.append((color,points[0],a,b))

gold='ffbc36'
light='ffec89'
milk='fff8dc'
snow='fffff6'
rose='ffcb9e'
peach='ffe2b5'
red='d00e37'
wine='840e3b'
ink='320d38'

def card(points, color=milk, back=red, thickness=.1):
    """A gilt cut edge between two bevels. Winding towards the pale side."""
    n=normal(*points[:3])
    center=tuple(sum(v)/len(v) for v in zip(*points))
    def ring(f,h):
        return [add(add(center,mul(sub(p,center),f)),mul(n,h*thickness)) for p in points]
    rings=[ring(.976,0),ring(1,-.28),ring(1,-.72),ring(.98,-1)]
    face(color,*rings[0])
    face(back,*reversed(rings[-1]))
    for a,b,col in zip(rings,rings[1:],(light,gold,rose)):
        for j in range(len(points)):
            face(col,a[j-1],b[j-1],b[j],a[j])

# The folded keel, a black eye-mask and the hooked gold tip
part('keel')
for s in (1,-1):
    def side(c,*xy,h=.0):
        points=[(x,y,s*(.026*x+h)) for x,y in xy]
        face(c,*(points if s==1 else points[::-1]))
    side(wine,(0,0),(6.1,-2.36),(7.05,0))
    side(red,(0,0),(6.1,-2.36),(5.4,-1.34),h=.012)
    side(gold,(0,0),(6.1,-2.36),(5.9,-2.15),h=.024)
    side(rose,(0,0),(5,-1.47),(3.8,0),h=.033)
    side(milk,(0,0),(3.8,-1.02),(5.2,0),h=.043)
    side(ink,(.86,-.24),(2.6,-.87),(4.36,-.18),(2.8,-.25),h=.062)
    side('4edced',(1.43,-.39),(2.18,-.64),(2.87,-.37),h=.08)
    side(snow,(1.48,-.4),(2.04,-.54),(2.44,-.38),h=.09)
    side(gold,(0,0),(1.39,-.54),(1.12,-.28),(1.6,-.07),h=.1)
    side(gold,(3.4,-1.14),(5.84,-1.8),(6.68,-.46),(5.88,-1.6),h=.043)
face(gold,(0,0,0),(6.1,-2.36,.16),(6.1,-2.36,-.16))
face(red,(6.1,-2.36,-.16),(6.1,-2.36,.16),(7.05,0,.18),(7.05,0,-.18))

for s,name in [(1,'port'),(-1,'starboard')]:
    part(name)
    def wing(c,*xz,h=.018,solid=False):
        points=[(x,h,s*z) for x,z in xz]
        if s==1: points.reverse()
        if solid: card(points,c)
        else: face(c,*points)
    wing(milk,(0,0),(6.7,0),(9.8,4.65),solid=True,h=0)
    wing(peach,(.12,.025),(6.64,.04),(7.52,1.42))
    wing(snow,(.2,.09),(7.52,1.42),(9.62,4.49))
    wing(gold,(.32,.11),(7.6,1.48),(7.5,1.52),h=.03)
    wing(gold,(.12,.04),(9.5,4.17),(9.7,4.57),h=.03)
    wing(wine,(5.2,2.1),(8.64,3.04),(9.66,4.5),h=.04)
    wing(red,(6.65,2.76),(8.94,3.55),(9.66,4.5),h=.05)
    for i in range(3):
        x,z=8.62-i*.25,3.12-i*.37
        wing(gold,(x,z),(x+.09,z+.16),(x-2.27,z-.89),h=.06)
    wing(gold,(6.51,.1),(6.67,.1),(9.43,4.19),h=.065)
    # A deep valley, the same ink mask as on the keel, gold point.
    wing(wine,(.12,.005),(6.68,.005),(6.99,.53),h=.079)
    wing(gold,(.12,.01),(6.99,.53),(7.05,.64),h=.085)
    wing(gold,(.04,.01),(1.88,.18),(1.26,.59),h=.09)
    wing(ink,(1.13,.37),(3.36,.41),(2.55,.93),(1.29,.58),h=.1)
    wing('48e5ff',(1.48,.46),(2.84,.49),(2.15,.73),h=.112)
    wing(snow,(1.48,.46),(2.35,.49),(1.98,.65),h=.12)
    # Gold printing, one large and two small printer's stars
    for x,z,r in [(7.29,1.97,.41),(6.55,1.67,.15),(7.7,2.47,.15)]:
        def point(i):
            t=i*pi/4
            a=r*(.26 if i%2 else 1)
            return x+cos(t)*a,z+sin(t)*a
        for i in range(8):
            wing(gold,(x,z),point(i),point(i+1),h=.07)

# Bookmark trailing from the valley fold
for i in range(6):
    part('silk'+str(i))
    w=.17 if i<4 else .31
    card([(0,-w,0),(.81,-w,0),(.81,w,0),(0,w,0)],red,wine,.065)
    face(gold,(0,.6*w,.012),(.8,.6*w,.012),(.8,.8*w,.012),(0,.8*w,.012))
    if i==5:
        for s in (-1,1):
            card([(.74,-s*w,0),(1.53,-s*.44,0),(.79,0,0)],red,red,.06)

# Reverse fold with a square shoulder. Origin at the centre of the landing.
part('step')
card([(-4.18,-2.65,0),(-.28,-1.53,0),(-2,0,0)],milk,rose)
face(gold,(-4.1,-2.59,.04),(-1.32,-1.62,.04),(-1.52,-1.88,.04))
face(ink,(-3.73,-2.28,.05),(-1.14,-1.28,.05),(-2.87,-1.4,.05))
face('63e5ff',(-3.43,-2.08,.06),(-2.16,-1.48,.06),(-2.83,-1.53,.06))
face(snow,(-3.43,-2.08,.07),(-2.6,-1.61,.07),(-2.83,-1.58,.07))
card([(-2,0,0),(-.28,-1.53,0),(2,0,0)],peach)
card([(-.28,-1.53,0),(4.6,-2.5,0),(2,0,0)],milk)
card([(-2,0,0),(2,0,0),(2,0,-1.65),(-2,0,-1.65)],snow)
face(gold,(-2.08,-.13,.03),(2.11,-.13,.03),(2,0,.03),(-2,0,.03))
face(gold,(-.28,-1.52,.04),(4.53,-2.47,.04),(1.03,-1.39,.04))

# The seal is made in two halves, including the bevel, so the break goes through it.
crack=[(0,-1),(.12,-.55),(-.17,-.29),(.1,.22),(-.13,.48),(0,1)]
for s,name in [(1,'rightWax'),(-1,'leftWax')]:
    part(name)
    prev=None
    for r,h,col in [(1,-.24,ink),(1.1,-.15,wine),(1.1,.04,gold),(1.02,.12,light),
                    (.95,.12,gold),(.93,.135,wine),(.87,.255,'ff162f'),(.78,.28,'ff4952'),
                    (.72,.19,'ad001d'),(.64,.2,'dc001d')]:
        ring=[]
        for i in range(25):
            t=i*pi/24
            a=r*(1+.024*sin(10*t)*sin(t))
            ring.append((s*a*sin(t),-a*cos(t),h))
        if prev:
            for i in range(24):
                c=col
                if i in (15,16,17,20) and h==.28 and s==-1: c='ffdfaa'
                face(c,prev[i],prev[i+1],ring[i+1],ring[i])
        if prev:
            for a,b in zip(crack,crack[1:]):
                def edge(q,r,z): return (q[0]*r,q[1]*r,z)
                face(wine,edge(a,r,h),edge(b,r,h),edge(b,r0,h0),edge(a,r0,h0))
        prev,r0,h0=ring,r,h
    for i in range(24):
        face('fa001f',(s*.36,0,.245),ring[i],ring[i+1])
    for a,b in zip(crack,crack[1:]):
        face('fa001f',(s*.36,0,.245),edge(a,r,h),edge(b,r,h))
    face('ffb794',(s*.55,.26,.26),(s*.41,.45,.26),(s*.24,.46,.26),(s*.43,.37,.26))

# A smooth pressed centre covers the cut until the first impact.
part('waxFace')
for i in range(32):
    def disc(a):
        return (.699*cos(a),.699*sin(a),.31)
    face('ee0026',(0,0,.32),disc(i*pi/16),disc((i+1)*pi/16))
face('ffe3b1',(-.57,.14,.395),(-.32,.31,.395),(-.08,.56,.395),(-.4,.51,.395))
face('fff8df',(-.55,-.04,.393),(-.44,.05,.393),(-.49,.12,.393),(-.57,.1,.393))
face('be0021',(.01,-.54,.35),(.46,-.33,.35),(.59,.12,.35),(.36,-.21,.35))
part('wad')
random.seed(54)
rows=[]
for j in range(9):
    row=[]
    for i in range(14):
        t=i*pi/7+random.uniform(-.17,.17)
        u=pi*j/8
        if j in (0,8): row.append((0,2*cos(u),0))
        else:
            u+=random.uniform(-.14,.14)
            row.append(mul((cos(t)*sin(u),cos(u),sin(t)*sin(u)),random.uniform(1.6,2.48)))
    rows.append(row)
for a,b in zip(rows,rows[1:]):
    for i in range(14):
        for v in [(a[i-1],a[i],b[i]),(a[i-1],b[i],b[i-1])]:
            face(random.choice([milk,snow,milk,peach,rose]),*v)
            if random.random()<.14:
                face(gold,mul(v[0],1.012),mul(v[1],1.012),add(mul(v[1],.91),mul(v[2],.1)))

# One GLTF node per rigid hinge, baked vertex colours, hard normals.
def write():
    data=bytearray()
    nodes=[]; meshes=[]; accessors=[]; views=[]
    def stream(values):
        start=len(data)
        for v in values: data.extend(struct.pack('<3f',*v))
        views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
        accessors.append(dict(bufferView=len(views)-1,componentType=5126,count=len(values),
                              type='VEC3',min=list(map(min,zip(*values))),max=list(map(max,zip(*values)))))
        return len(views)-1
    for name,tris in parts.items():
        p=[]; n=[]; c=[]
        for color,a,b,d in tris:
            p.extend((a,b,d))
            n.extend([normal(a,b,d)]*3)
            c.extend([[(v/255)**2.2 for v in bytes.fromhex(color)]]*3)
        nodes.append(dict(name=name,mesh=len(meshes)))
        meshes.append(dict(primitives=[dict(attributes=dict(POSITION=stream(p),NORMAL=stream(n),COLOR_0=stream(c)),material=0)]))
    doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],
             nodes=nodes,meshes=meshes,materials=[dict(name='paper')],accessors=accessors,
             bufferViews=views,buffers=[dict(byteLength=len(data))])
    j=json.dumps(doc,separators=(',',':')).encode()
    j+=b' '*(-len(j)%4)
    header=struct.pack('<4s4I',b'glTF',2,28+len(j)+len(data),len(j),0x4e4f534a)
    output=header+j+struct.pack('<II',len(data),0x004e4942)+data
    Path('repo/levels/10/silk/dart.glb').write_bytes(output)
    print(sum(map(len,parts.values())),'triangles,',len(output),'bytes')
write()
