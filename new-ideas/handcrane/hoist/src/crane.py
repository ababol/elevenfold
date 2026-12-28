"""Aurora harbour crane. Metres, +Y up, +Z to camera. Run from hoist/."""
import math, struct, json
from math import sin, cos, pi
gold='#d99744'
edge='#ffda82'
green='#107469'
shade='#10434b'
ink='#162536'
cream='#ffe4b2'
mint='#127f84'
parts={}
def joint(name,at,parent=None):
    global buckets
    buckets={}
    parts[name]=at,parent,buckets

def tri(col,a,b,c):
    buckets.setdefault(col,[]).extend((a,b,c))

def turn(x,y,z,profile,col,n=16,face=False):
    # successive rings form a turned casting, with a colour for each course
    rows=[]
    for h,r in profile:
        rows.append([(x+r*sin(t),y-r*cos(t),z+h) if face else
                     (x+r*sin(t),y+h,z+r*cos(t)) for t in (2*pi*i/n for i in range(n))])
    for j,(aa,bb) in enumerate(zip(rows,rows[1:])):
        k=col[j] if isinstance(col,list) else col
        for i in range(n):
            a,b,c,d=aa[i-1],aa[i],bb[i],bb[i-1]
            if a!=b: tri(k,a,b,c)
            if c!=d: tri(k,a,c,d)

def bar(a,b,r,s,col,n=6):
    x,y,z=a
    dx,dy,dz=[v-u for u,v in zip(a,b)]
    l=math.hypot(dx,dy)
    rings=[]
    for at,w in [(a,r),(b,s)]:
        row=[]
        for i in range(n):
            t=2*pi*(i+.5)/n
            row.append((at[0]-dy/l*w*cos(t),at[1]+dx/l*w*cos(t),at[2]+w*sin(t)))
        rings.append(row)
    u,v=rings
    for i in range(n):
        tri(col,u[i-1],u[i],v[i])
        tri(col,u[i-1],v[i],v[i-1])

def hub(x,y,z,r):
    turn(x,y,z,[(-.29,0),(-.29,r),(.12,r),(.22,.88*r),(.22,.7*r),(.2,.6*r),(.2,.35*r),(.28,.29*r),(.28,0)],
         [shade,shade,gold,edge,gold,ink,green,shade],14,True)

# Both winch drums have the same brass bezel and slightly domed glass.
def eye(name,parent,x,y,z,n=18):
    turn(x,y,z,[(-.29,.82),(-.08,.88),(.08,.84),(.17,.75),(.17,.66),(.12,.59),(.12,0)],
         [shade,green,gold,edge,gold,ink],n,True)
    joint(name,(x,y,z+.13),parent)
    turn(x,y,z+.13,[(0,.57),(.09,.47),(.14,.31),(.16,0)],['#104552',mint,'#41b7ae'],n,True)

joint('rail',(0,0,-1.2))
bar((-5,.18,-.83),(5,.18,-.83),.16,.16,shade)
bar((-5,.28,-.75),(5,.28,-.75),.057,.057,gold)
for x,name in [(-5,'port'),(5,'foot')]:
    joint(name,(x,0,-1.2))
    turn(x,0,-1.2,[(-.35,1),(.12,1),(.24,.91),(.32,.84),(.42,.82),(.52,.72),
                    (1.66,.68),(1.77,.8),(1.87,.8),(1.97,.65),(2.03,0)],
         [ink,gold,shade,edge,green,green,gold,edge,shade,green],12)
    eye(name+'Glass',name,x,1.1,-.54)

joint('mast',(5,1.78,-1.2))
turn(5,0,-1.2,[(1.68,.64),(2.14,.63),(2.23,.56),(4.97,.42),(5.12,.52),(5.24,.52),(6,.44),(6,0)],
     [shade,gold,shade,gold,edge,green,green],10)
for d in (-1,1):
    bar((5+d*.47,2.1,-.89),(5+d*.32,5.1,-.93),.085,.065,gold)
joint('boom',(5,5.8,-1.2))
bar((5,5.8,-1.2),(2.44,8.39,-.59),.57,.42,gold,8)
bar((5,5.8,-.81),(2.44,8.39,-.30),.38,.26,green)
bar((5,5.8,-1.2),(5,7.9,-1.2),.2,.107,gold)
bar((5,7.9,-1.2),(6.32,4.35,-1.53),.08,.08,gold)
bar((5,5.8,-1.2),(6.42,4.24,-1.53),.45,.65,shade)
bar((6.2,4.48,-1.48),(6.34,4.33,-1.51),.64,.66,gold)
hub(5,5.8,-.14,.76)
joint('stay',(5,7.9,-1.2),'boom')
bar((5,7.9,-1.2),(0,10.85,0),.087,.055,edge)
joint('jib',(2.5,8.325,-.6),'boom')
bar((2.58,8.245,-.62),(0,10.85,0),.43,.26,gold,8)
bar((2.58,8.245,-.32),(0,10.85,.19),.26,.13,green)
bar((2.65,8.175,-.63),(2.4,8.426,-.58),.48,.46,gold,8)
hub(0,10.85,.15,.46)
joint('ropes',(0,10.85,0))
for d in (-1,1):
    bar((.31*d,10.85,0),(.31*d,8.35,0),.065,.065,gold)
joint('bell',(0,7.4,0))
turn(0,7.4,0,[(-1.04,0),(-1.04,2.13),(-.92,2.34),(-.63,2.34),(-.52,2.26),(-.4,2.26),(-.34,2.17),(.29,2.05),(.39,2.04),(.8,1.63),(1.02,1.05),(1.05,.68),(1.22,.63),(1.3,.51),(1.3,0)],
     [shade,ink,shade,gold,edge,ink,green,gold,cream,cream,gold,shade,gold,gold],24)
for d in (-1,1):
    bar((d*.31,8.58,0),(d*1.78,7.8,1),.115,.12,gold)
    for i in range(2,7):
        t=i*pi/8*d
        bar((2.29*sin(t),7,2.29*cos(t)),(2.07*sin(t),7.78,2.07*cos(t)),.114,.105,gold)
# Broad diagonal ivory shoes around the magnetic pole.
for i in range(-4,5):
    rows=[]
    for y,off in [(6.47,0),(6.76,.115)]:
        rows.append([(2.40*sin(t),y,2.40*cos(t)) for t in (i*.39+off-.10,i*.39+off+.10)])
    (a,b),(d,c)=rows
    tri(cream,a,b,c)
    tri(cream,a,c,d)
joint('bezel',(0,7.4,2.16),'bell')
eye('lens','bezel',0,7.4,2.16,22)

# One GLB node per rigid joint, split normals for the bevels.
data=bytearray()
doc=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
def acc(rows):
    offset=len(data)
    for row in rows: data.extend(struct.pack('<3f',*row))
    i=len(doc['accessors'])
    doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(data)-offset))
    doc['accessors'].append(dict(bufferView=i,componentType=5126,count=len(rows),type='VEC3',min=list(map(min,zip(*rows))),max=list(map(max,zip(*rows)))))
    return i
def sub(a,b): return [x-y for x,y in zip(a,b)]
mats={}
count=0
for i,(name,(at,parent,groups)) in enumerate(parts.items()):
    origin=parts[parent][0] if parent else [0]*3
    target=doc['nodes'][list(parts).index(parent)]['children'] if parent else doc['scenes'][0]['nodes']
    target.append(i)
    doc['nodes'].append(dict(name=name,mesh=i,translation=sub(at,origin),children=[]))
    prim=[]
    for col,points in groups.items():
        if col not in mats:
            mats[col]=len(mats)
            rgb=[((int(col[k:k+2],16)/255+.055)/1.055)**2.4 for k in (1,3,5)]
            doc['materials'].append(dict(name=('satin brass' if col in (gold,edge) else 'enamel')+col,pbrMetallicRoughness={'baseColorFactor':rgb+[1]}))
        normals=[]
        for k in range(0,len(points),3):
            a,b,c=points[k:k+3]
            x,y,z=sub(b,a)
            u,v,w=sub(c,a)
            N=(y*w-z*v,z*u-x*w,x*v-y*u)
            normals.extend([[q/math.hypot(*N) for q in N]]*3)
        count+=len(points)//3
        prim.append(dict(attributes=dict(POSITION=acc([sub(p,at) for p in points]),NORMAL=acc(normals)),material=mats[col]))
    doc['meshes'].append(dict(name=name,primitives=prim))
for n in doc['nodes']:
    if not n['children']: del n['children']
doc['buffers']=[dict(byteLength=len(data))]
raw=json.dumps(doc).encode()
raw+=b' '*(-len(raw)%4)
with open('repo/levels/09/aurora/crane.glb','wb') as f:
    f.write(struct.pack('<4sIII4s',b'glTF',2,len(raw)+len(data)+28,len(raw),b'JSON')+raw+struct.pack('<I4s',len(data),b'BIN\0')+data)
print(count,'triangles')
