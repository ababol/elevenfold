"""Build the two rigid parts of the Sling Ring, in metres, with Python 3."""
import math, struct, json, pathlib
from math import sin,cos,pi

out=pathlib.Path(__file__).resolve().parents[1]/'repo/levels/09/aurora'
colors={'satin brass':'edaa4b','gilt':'ffda80','bronzed recess':'723913',
        'malachite':'046858','oxide':'092e39','porcelain':'a0f4dc','winding':'c97135'}
faces={}
def tri(m,a,b,c):
    x,y,z=[i-j for i,j in zip(b,a)]
    u,v,w=[i-j for i,j in zip(c,a)]
    n=(y*w-z*v,z*u-x*w,x*v-y*u)
    L=math.hypot(*n)
    if L<1e-8:return
    p,q=faces.setdefault(m,([],[]))
    for f in (a,b,c):
        p.extend(f);q.extend(i/L for i in n)

def join(m,a,b):
    for i in range(len(a)):
        tri(m,a[i-1],b[i-1],b[i])
        tri(m,a[i-1],b[i],a[i])

def hoop(m,r,w,d,cut=.04,angle=0,arc=2*pi,n=40):
    a,b=r-w/2,r+w/2
    profile=[(a,-d+cut),(a,d-cut),(a+cut,d),(b-cut,d),(b,d-cut),(b,-d+cut),(b-cut,-d),(a+cut,-d)]
    for i in range(n+1):
        t=angle+arc*(i/n-.5)
        row=[(x*cos(t),x*sin(t),z) for x,z in profile]
        if i:join(m,row,prev)
        if arc<2*pi and i in (0,n):
            cap=row if i==n else row[::-1]
            for j in range(2,len(cap)):tri(m,cap[0],cap[j-1],cap[j])
        prev=row

def write(name):
    data=bytearray()
    g=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'mesh':0,'name':name}],
        meshes=[{'primitives':[]}],materials=[],accessors=[],bufferViews=[])
    def attr(f):
        i=len(g['accessors'])
        g['accessors'].append(dict(bufferView=i,componentType=5126,count=len(f)//3,type='VEC3',
            min=[min(f[k::3]) for k in range(3)],max=[max(f[k::3]) for k in range(3)]))
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=4*len(f)))
        data.extend(struct.pack('<%df'%len(f),*f))
        return i
    for m,(p,q) in faces.items():
        rgb=[(c/255)**2.2 for c in bytes.fromhex(colors[m])]
        g['meshes'][0]['primitives'].append(dict(material=len(g['materials']),attributes=dict(POSITION=attr(p),NORMAL=attr(q))))
        g['materials'].append(dict(name=m,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],roughnessFactor=.48,metallicFactor=.28)))
    g['buffers']=[dict(byteLength=len(data))]
    js=json.dumps(g).encode()
    js+=b' '*(-len(js)%4)
    (out/(name+'.glb')).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data)
    print(name,len(data)//72,'triangles')
    faces.clear()

hoop('malachite',1.72,.45,.26,.067)
hoop('satin brass',1.913,.094,.28,.022)
hoop('gilt',1.518,.088,.28,.02)
hoop('porcelain',1.451,.055,.17,.012)
for i in range(4):
    t=(i+.5)*pi/2
    hoop('oxide',1.72,.612,.33,.06,t,.59,6)
    for s in (-1,1):
        hoop('satin brass',1.72,.714,.39,.046,t+s*.255,.083,2)
    for s in (-1,0,1):
        hoop('porcelain',1.72,.675,.37,.036,t+s*.137,.117,2)
# Chased gold flights on the two cheeks. Each points into the hollow.
for side in [-1,1]:
    def flight(dx,y,z):
        return (side*(1.72+dx),side*y,z)
    def plate(offset,z):
        return [flight(x+offset,y,z) for x,y in
                [(-.37,0),(.17,-.46),(.055,0),(.17,.46)]]
    rim,face=plate(0,.27),plate(0,.36)
    join('bronzed recess',face,rim)
    tri('satin brass',face[0],face[1],face[2])
    tri('gilt',face[2],face[3],face[0])
    for s in [-1,1]:
        a=flight(.12,s*.63,.27)
        b=flight(-.09,s*.43,.30)
        c=flight(.03,s*.37,.32)
        tri('satin brass',a,b if s>0 else c,c if s>0 else b)
write('sling')
def shoe(m,y,w,d,h,top):
    def row(y,w):
        k=.17
        return [(x,y,z) for x,z in [(-w,-d+k),(-w+k,-d),(w-k,-d),(w,-d+k),(w,d-k),(w-k,d),(-w+k,d),(-w,d-k)]]
    a,b=row(y,w),row(y+h,top)
    join(m,a,b)
    for j in range(8):tri(m,(0,y+h,0),b[j],b[j-1])
shoe('oxide',0,1.18,.56,.14,1.14)
shoe('satin brass',.14,1.15,.565,.09,1.09)
shoe('malachite',.23,1.07,.49,.25,.84)
shoe('gilt',.48,.89,.5,.065,.84)
write('sling-foot')
