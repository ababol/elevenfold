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

# Reverse fold. The crease across the top is the exact four-metre foothold.
# The two panels under it turn inwards like the back of a closed envelope.
part('step')
tip=(-4.64,-3.2,-.44)
heel=(4.48,-1.62,-.28)
left=(-2,0,0)
right=(2,0,0)
valley=(.58,-.91,.12)
base=(.14,-1.47,-.12)
card([tip,base,valley],peach,milk)
card([base,heel,valley],rose,peach)
card([tip,valley,left],snow,milk)
card([valley,heel,right],milk,peach)
card([left,valley,right],peach,milk)
card([left,right,(2,0,-1.74),(-2,0,-1.74)],snow,milk,.14)
# Foil along the valleys and folded over the ramp.
face(gold,(-2,0,.045),(.58,-.91,.16),(.61,-.81,.16))
face(light,(.58,-.91,.16),(2,0,.045),(.61,-.81,.16))
face(light,(-4.6,-3.12,-.39),(-2.01,-.05,.05),(-1.75,-.24,.06))
face(gold,(1.75,-.12,.06),(4.46,-1.61,-.24),(2,0,.05))
face(gold,(-2.08,-.14,.07),(2.21,-.14,.07),(2,0,.07),(-2,0,.07))
face(light,(-2,-.04,.08),(2,-.04,.08),(2,0,.08),(-2,0,.08))
face(gold,(-4.57,-3.12,-.39),(.14,-1.47,-.08),(.09,-1.35,-.06))
face(gold,(.14,-1.47,-.08),(4.4,-1.61,-.24),(.09,-1.35,-.06))
face(light,(1.18,-.83,.14),(3.86,-1.42,-.19),(2.35,-.89,.065))

# The bright iris shuts inside its ink mask when the point gets jammed.
# Keep the original print in flight, with independent hinges for the lids.
for name in ['port','starboard','keel']:
    eye=[tri for tri in parts[name] if tri[0] in ('4edced','48e5ff')]
    if name=='keel':
        eye += [tri for tri in parts[name] if tri[0]==snow]
    else:
        eye += [tri for tri in parts[name] if tri[0]==snow and tri[1][1] == .12]
    parts[name+'Eye']=eye
    parts[name]=[tri for tri in parts[name] if tri not in eye]

# A single seal, from its stamped cap down to the underside. The axial
# profile is compressed in flight. Its jagged seam runs through the rim.
jade='006f68'
teal='00b18c'
mint='0affc3'
crack=[(0,-1),(.12,-.55),(-.17,-.29),(.1,.22),(-.13,.48),(0,1)]
profile=[(.97,-.25,'81411d',0),(1.1,-.21,gold,.04),(1.1,-.07,light,.01),
         (1.03,-.025,gold,-.03),(1.04,.04,jade,-.072),(1.04,.29,teal,.052),
         (.97,.47,'00e5ac',-.022),(.85,.59,mint,.024),(.71,.64,'6bffda',0),
         (.66,.63,jade,0),(.635,.63,teal,0)]
for s,name in [(1,'rightWax'),(-1,'leftWax')]:
    part(name)
    prev=None
    for r,h,col,jog in profile:
        ring=[]
        for i in range(25):
            t=i*pi/24
            a=r*(1+.018*sin(10*t)*sin(t))
            ring.append((s*a*sin(t)+jog*cos(t)**4,-a*cos(t),h))
        if prev:
            for i in range(24):
                c=col
                if i in (2,3,17) and h==.47 and s==-1: c='eaffee'
                if i in (4,5) and h==.59 and s==1: c='cefff2'
                face(c,prev[i],prev[i+1],ring[i+1],ring[i])
            for a,b in zip(crack,crack[1:]):
                def edge(q,r,z,j): return (q[0]*r+j,q[1]*r,z)
                face(jade,edge(a,r,h,jog),edge(b,r,h,jog),edge(b,r0,h0,j0),edge(a,r0,h0,j0))
        else:
            bottom=ring
        prev,r0,h0,j0=ring,r,h,jog
    for cap,z,c in [(ring,.63,'00d59f'),(bottom,-.25,jade)]:
        for i in range(24):
            face(c,(s*.36,0,z),cap[i],cap[i+1])
        for a,b in zip(crack,crack[1:]):
            face(c,(s*.36,0,z),edge(a,r,z,0),edge(b,r,z,0))
    # Gold impression of a pair of swept wings. Each stays on its half.
    face(gold,(0,-.32,.675),(s*.57,.32,.675),(s*.07,.11,.675))
    face(light,(0,-.32,.68),(s*.57,.32,.68),(s*.35,-.14,.68))
    face(gold,(s*.08,-.36,.68),(s*.38,-.2,.68),(s*.17,-.4,.68))

part('waxFace')
for i in range(32):
    def disc(a):
        return (.638*cos(a),.638*sin(a),.65)
    face('00d59f',(0,0,.65),disc(i*pi/16),disc((i+1)*pi/16))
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
def write(filename):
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
    (Path('repo/levels/10/silk')/filename).write_bytes(output)
    print(sum(map(len,parts.values())),'triangles,',len(output),'bytes')
write('dart.glb')

# The tear sits directly on the carpet, outside the boss's depth compression.
parts.clear()
part('tear')
lip=[(-1.39,.03,0),(-.47,.05,.22),(-.92,.04,.87),(-.03,.04,.82),
     (.6,.03,.92),(.46,.06,.37),(1.29,.04,.1),(.7,.04,-.32),
     (.79,.05,-.51),(.04,.04,-.53),(-.62,.03,-.62),(-.49,.045,-.38)]
for i,a in enumerate(lip):
    b=lip[i-1]
    face('200d2d',(0,.04,0),b,a)
    face('a55059',a,b,mul(b,1.15),mul(a,1.15))
for x,z,dx,h,w in [(-.56,.04,-.7,.76,.34),(-.35,.39,-.24,.49,.24),
                    (.36,.38,.32,.36,.25),(.74,.12,.87,.49,.29),
                    (-.79,-.23,-.33,1.06,.21),(.28,-.34,.4,.73,.32)]:
    lo=(x-w,.03,z)
    hi=(x+w,.03,z+.1)
    peak=(x+dx,h,z+.16)
    card([lo,hi,peak],peach,gold,.062)
    face(light,lo,add(peak,(0,0,.035)),(x,.06,z+.13))
write('snag.glb')
