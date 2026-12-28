# House of the Moon. Model in road coordinates and convert to Z up at export.
from math import *
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from pathlib import Path
import bpy, sys
out=Path(__file__).parent/'build'
out.mkdir(exist_ok=True)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
D=-1.32
aim=-1.10
half_x=3.445
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
def mat(name,c):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=[(k/255)**2.2 for k in bytes.fromhex(c)]+[1]
    mats[name]=m
    return name

cream=mat('Marble','f4dbb6')
bone=mat('Stone edge','ffe3b4')
clay=mat('Carved stone','bc8162')
gold=mat('Gold','ffba48')
gilt=mat('Sun','bd7c27')
shine=mat('Stars','f0bb55')
sky=mat('Sky','1b4180')
navy=mat('Iron','27204a')
shadow=mat('Deep','181130')
jade=mat('Inlay','28628c')
transom=mat('Transom','ffdda2')
moon=mat('Moon','ffe291')
luna=mat('Crescent','ea9827')
amber=mat('Honey','edb468')
door=mat('Cedar wood','b66438')
oak=mat('Oak','683647')

def reset():
    global vertices,faces,edge
    vertices=[];faces=[];edge=set()
def joints(name,tree):
    # Inspect any decorations that do not touch the structure.
    roots=list(range(len(vertices)))
    def root(a):
        while roots[a]!=a:a=roots[a]
        return a
    def connect(a,b):roots[root(a)]=root(b)
    for f,m,s in faces:
        for i in f[1:]:connect(i,f[0])
    for a,b in tree.overlap(tree):connect(faces[a][0][0],faces[b][0][0])
    groups={}
    for f,m,s in faces:groups.setdefault(root(f[0]),[]).append((f,m))
    print('Parts',name,S,len(groups))
    for group in sorted(groups.values(),key=len,reverse=True)[1:]:
        f,m=group[0]
        print('  ',len(group),m,tuple(round(t,2) for t in vertices[f[0]]))

def obj(name):
    me=bpy.data.meshes.new(name)
    me.from_pydata([(x,-z,y) for x,y,z in vertices],[],[f for f,m,s in faces])
    keys=list(dict.fromkeys(m for f,m,s in faces))
    for k in keys:me.materials.append(mats[k])
    for p,(f,m,s) in zip(me.polygons,faces):
        p.material_index=keys.index(m)
        p.use_smooth=s
    me.update()
    # Darken close joints. Sample a fixed hemisphere so matching courses age alike.
    tree=BVHTree.FromPolygons(vertices,[f for f,m,s in faces])
    if '--joints' in sys.argv:joints(name,tree)
    paint=me.color_attributes.new(name='Shade',type='BYTE_COLOR',domain='CORNER')
    rays=[]
    for i in range(34):
        a=i*2.39996; b=(i+.5)/17-1
        rays.append(V((sqrt(1-b*b)*sin(a),b,sqrt(1-b*b)*cos(a))))
    cache={}
    for p,(f,m,s) in zip(me.polygons,faces):
        for j,k in zip(p.loop_indices,f):
            x,y,z=vertices[k]
            normal=me.vertices[k].normal if s else p.normal
            n=V((normal.x,normal.z,-normal.y))
            key=(k,tuple(round(v,2) for v in n))
            if key not in cache:
                o=V((x,y,z))+n*.015
                occ=0
                for ray in rays:
                    a=n.dot(ray)
                    if a<=0:continue
                    dist=tree.ray_cast(o,ray,.52)[3]
                    if dist is not None:occ+=a*(1-dist/.52)
                cache[key]=min(.8,occ*.107)
            stain=cache[key]
            if m in (moon,shine,luna,transom):stain*=.19
            if m in (cream,bone):stain*=.215
            if m in (clay,jade):stain*=.46
            w=.972+.028*cos(x*8.6+y*5.7+z*2.5)
            if m==amber:
                stain=0
                w*=.41 if k in edge else .93
            if m==sky:
                w*=.41+.59*min(1,max(0,(y-H)/R))**.65
                if x < -2.65:w=.7
            if m in (moon,luna):
                # The pearl has warm lowlands and a cool highlight facing the daylight.
                w*=.51+.46*(y-H-R)/(2*B)
                if S==3:
                    t=(y-H-R-.105-B)/B
                    w*=1-.55*max(0,(hypot(x/B,t)-.6)/.4)
                    for a,b,r in [(.4,-.17,.23),(.22,-.38,.13),(.44,.07,.155),(-.49,.28,.14),(-.29,.49,.088),(-.33,-.59,.119)]:
                        w*=1-.47*min(1,max(0,1.9-hypot(x/B-a,t-b)/r*1.7))
                else:w*=.99-.28*(x-(half_x if S==2 else 0))/B
            paint.data[j].color=(w*(1-.86*stain),w*(1-.98*stain),w*(1-.7*stain),1)
    o=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(o)
    reset()
def add(points,polys,m,s=False):
    a=len(vertices)
    vertices.extend(points)
    for f in polys: faces.append(([i+a for i in f],m,s))
def loft(rows,m,s=False,caps=True,closed=True):
    n=len(rows[0]); end=n*(len(rows)-1)
    for row in rows:assert len(row)==n
    polys=[]
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            a=i*n+j;b=i*n+(j+1)%n
            polys.append([a,b,b+n,a+n])
    if caps:polys.extend([list(reversed(range(n))),list(range(end,end+n))])
    add([p for row in rows for p in row],polys,m,s)
def dial(n):return [tau*i/n for i in range(n)]
def lathe(p,axis,pr,m,n=24,s=False,caps=True):
    axis=V(axis).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    loft([[V(p)+axis*h+r*(u*cos(a)+v*sin(a)) for a in dial(n)] for h,r in pr],m,s,caps)
def block(x,y,z,w,h,d,m,r=0,b=0):
    def row(t,k):
        return [(x+i*(w/2-r)+(r-k)*cos(a*pi/2+t0),y+t,z-j*(d/2-r)-(r-k)*sin(a*pi/2+t0)) for a,(i,j) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t0 in ([0,pi/4,pi/2] if r else [0])]
    if b:r=max(r,b+.001)
    loft([row(0,b),row(b,0),row(h-b,0),row(h,b)] if b else [row(0,0),row(h,0)],m)
def plate(p,u,v,pts,d,m):
    axis=u.cross(v).normalized()
    loft([[V(p)+u*i+v*j+axis*k for i,j in pts] for k in [-d,0]],m)
def arch(x,y,z,w,h,d,m,n=12):
    r=w/2
    pts=[(-r,0),(r,0)]+[(r*cos(a*pi/n),h-r+r*sin(a*pi/n)) for a in range(n+1)]
    plate((x,y,z),X,Y,pts,d,m)
def pane(x,y,z,w,h,d):
    # Recessed honey glass has a darker bevel next to the stone.
    r=w/2
    def rim(inset,q):
        t=r-inset
        return [(x-t,y+inset,z+q),(x+t,y+inset,z+q)]+[(x+t*cos(a*pi/8),y+h-r+t*sin(a*pi/8),z+q) for a in range(9)]
    edge.update(range(len(vertices),len(vertices)+22))
    loft([rim(0,-d),rim(0,0),rim(.24*r,.022)],amber)
def vault(x,y,z,r,spring,th,d,m,n=12):
    path=[(1,0,0)]+[(cos(a*pi/n),sin(a*pi/n),spring) for a in range(n+1)]+[(-1,0,0)]
    loft([[(x+i*t,y+base+j*t,z+q) for t,q in [(r,-d),(r,0),(r+th,0),(r+th,-d)]] for i,j,base in path],m)
def star(p,u,v,r,m=shine,points=4):
    pts=[V(p)+(cos(t)*u+sin(t)*v)*r*(.36 if i%2 else 1) for i,t in enumerate(dial(2*points))]
    normal=u.cross(v).normalized()
    n=len(pts)
    add(pts+[V(p)+normal*r*.29,V(p)-normal*.095],
        [[i,(i+1)%n,n] for i in range(n)]+[[(i+1)%n,i,n+1] for i in range(n)],m)
def rod(p,q,r,m,n=8):
    axis=V(q)-V(p)
    lathe(p,axis,[(0,r),(axis.length,r)],m,n)
def pin(p,r,m):
    lathe(p,Y,[(-r,r*.28),(0,r),(r,r*.28)],m,8,True)

def entry():
    block(0,0,D,4.36,2.55,4.26,cream,.43)
    block(0,0,D,4.64,.34,4.53,clay,.48,.055)
    block(0,.29,D,4.55,.14,4.46,bone,.46)
    for i in [-1,1]:
        # Lamps are recessed into fluted blue corner piers.
        x=i*1.62
        block(x,.39,.78,.84,2.13,.44,bone,.12)
        block(x,.61,.981,.418,1.66,.14,navy,.06)
        pane(x,.89,1.066,.28,1.22,.07)
        block(x,.83,1.025,.42,.09,.16,gold)
        block(x,1.18,1.097,.32,.067,.05,gold)
        block(x,1.90,1.097,.32,.055,.05,gold)
        for y in [.29,2.32]:
            block(x,y,.8,.82,.21,.56,clay,.12)
            block(x,y+.12,.8,.85,.09,.6,gold,.12)
    # Deep reveal, fanlight and paired cedar leaves.
    arch(0,.16,.9,2.37,2.44,.2,shadow,18)
    arch(0,.17,.93,1.84,2.13,.12,transom,16)
    arch(0,.18,.98,1.56,1.74,.10,oak,16)
    arch(0,.19,1,1.4,1.65,.05,door,16)
    for i in range(-2,3):
        x=i*.233
        block(x,.18,1,.022 if i else .046,.95+sqrt(.49-x*x),.033,oak)
    for i in [-1,1]:
        pin((i*.13,.87,1.05),.079,gold)
        for y in [.54,1.21]:
            block(i*.6,y,1.02,.29,.085,.064,gold)
        for t in [.37,.97]:
            rod((i*.32*sin(t),1.36+.32*cos(t),.95),(i*.9*sin(t),1.36+.9*cos(t),.95),.038,gold)
    vault(0,.16,1.085,.915,1.21,.23,.29,navy,16)
    vault(0,.16,1.12,.87,1.21,.08,.23,gold,16)
    vault(0,.16,1.14,1.055,1.21,.177,.24,bone,16)
    for i in [-1,1]:
        for y in [.16,1.29]:
            block(i*1.035,y,1.035,.42,.14,.4,gold,.05)
    plate((0,2.39,1.2),X,Y,[(-.16,-.18),(.16,-.18),(.25,.16),(-.25,.16)],.22,gold)
    star((0,2.41,1.212),X,Y*.99,.145)
    for j in range(2):
        block(0,.10*j,1.06,2.97-.35*j,.108,1.06-.43*j,bone,.2,.025)
    block(0,2.49,D,4.59,.18,4.44,navy,.45)
    block(0,2.57,D,4.74,.13,4.59,gold,.52)

def balcony():
    block(0,2.64,D,4.98,.17,4.98,bone,.55,.045)
    block(0,2.8,D,4.27,H-2.95,4.19,cream,.4)
    for j in range(-2,3):
        x=j*.733
        arch(x,2.8,.85,.57,H-3.06,.12,navy,10)
        if abs(j)==2:pane(x,2.8,.877,.406,H-3.18,.078)
        else:arch(x,2.8,.877,.406,H-3.18,.078,jade,10)
        if S==3:
            vault(x,2.8,.991,.253,H-3.36,.095,.212,bone,10)
            block(x,H-3.36+2.8,1.005,.59,.085,.108,gold)
            if j==0:
                star((x,4.13,.91),X,Y*1.85,.19)
            else:
                block(x,3.32,.926,.43,.075,.103,gold)
                if abs(j)==2:
                    star((x,4.12,.889),X,Y*1.52,.153,gold)
    if S>=2:
        for i in [-2,-1,0,1]:
            x=(i+.5)*.733
            block(x,2.8,.856,.119,H-3.29,.165,bone,.033)
            block(x,H-.655,.856,.206,.142,.219,gold,.04)
    block(0,2.76,1.13,4.32,.15,.23,navy)
    for i in range(-6,7):
        x=i*.344
        block(x,2.85,1.13,.1,.36,.115,gold)
        if i%3==0:
            block(x,2.82,1.13,.17,.43,.17,bone)
            pin((x,3.33,1.13),.105,gold)
    block(0,3.18,1.13,4.41,.10,.19,gold)
    for i in [-1,1]:
        block(i*2.07,3.18,.88,.18,.1,.55,gold)
    lathe((0,3.06,1.205),Z,[(0,.357),(.107,.357),(.16,.3)],gold,12)
    lathe((0,3.06,1.354),Z,[(0,.29),(.035,.29)],navy,12)
    star((0,3.06,1.401),X,Y,.263,shine,8)

def tower():
    x=-3.0;z=-1.05
    h=3.18 if S==2 else H-1.16
    block(x,0,z,1.8,h,2.08,cream,.26)
    block(x,0,z,1.97,.41,2.24,clay,.28,.05)
    for y in [.36,2.09,h-.19]:
        block(x,y,z,1.93,.155,2.22,navy,.24)
        block(x,y+.1,z,1.98,.09,2.25,gold,.24)
    for i in [-1,1]:
        block(x+i*.65,.5,z+.985,.18,h-.6,.24,bone,.06)
    for i,y in enumerate([.62,1.27,2.37]):
        k=x+[-.26,.21,0][i]
        l=.635 if i<2 else h-2.67
        arch(k,y,.058,.448,l,.16,navy,8)
        if i==1:arch(k,y,.08,.277,l-.087,.05,jade,8)
        else:pane(k,y,.08,.277,l-.087,.05)
        block(k,y,.067,.52,.094,.17,gold)
        if l>1:
            block(k,y+l-.259,.109,.36,.069,.069,gold)
    lathe((x,h,z),Y,[(sin(a*pi/16)*.9,cos(a*pi/16)*.93) for a in range(8)],sky,20,True,False)
    for a in [-.82,.82]:
        v=V((cos(a),0,-sin(a)))
        rows=[]
        for i in range(9):
            b=1.41*i/8
            rows.append([V((x,h,z))+sphere(a,b,.929+d)+v*side for side,d in [(-.042,-.067),(-.042,.016),(0,.035),(.042,.016),(.042,-.067)]])
        loft(rows,gold,True)
    star(V((x,h,z))+sphere(0,.465,.929),X,sphere(0,pi/2+.465,1)*1.25,.177)
    lathe((x,h+.824,z),Y,[(0,.24),(.14,.12),(.32,.08)],gold,10)
    pin((x,h+1.075,z),.115,gold)

def phase():
    y=H+R+.105
    # The third price has three rows. Seat the half moon on the high end of the hoop.
    x0=0
    if S==2:
        lathe((0,y-.235,D),Y,[(0,.48),(.108,.43),(.174,.245),(.19,.08)],gold,24)
        x0=half_x
        y=6.602
        lathe((3.55,y-.32,D+.025),Y,[(0,.129),(.217,.158),(.27,.29),(.34,.29),(.44,.109)],gold,16)
    else:
        lathe((0,y-.235,D),Y,[(0,.48),(.15,.43),(.235,.22),(.34,.17)],gold,24)
    if S==3:
        # A shallow lens sits in a turned gold setting.
        lathe((0,y+B,D),Z,[(-.16,.71),(-.04,B),(.07,B),(.141,.736)],gold,40)
        lathe((0,y+B,D),Z,[(.108,.742)]+[(.15+.39*sin(t*.098),.711*cos(t*.098)) for t in range(16)],moon,48,True)
        return
    # Draw a second, eccentric arc between the horns. A gilt edge holds against pale clouds.
    a=[.78,.78,.26][S]
    def pt(i,k,z):
        b=(i/28-.5)*[3.46,3.40,3.1][S]
        h=sin(b)
        outer=-cos(b)
        inner=[.17-.59*(1-h*h),.14-.37*(1-h*h),.0][S]
        x=(outer*(1-k)+inner*k)
        return (x0+B*(x*cos(a)-h*sin(a)+[.23,.23,.25][S])*[1.23,1.23,1.1][S],y+B*(1+x*sin(a)+h*cos(a)),D+z)
    loft([[pt(i,k,z) for k,z in [(0,-.076),(0,.12),(1,.12),(1,-.076)]] for i in range(29)],gold)
    loft([[pt(i,k,z) for k,z in [(.107,.111),(.18,.142),(.73,.162),(.89,.111)]] for i in range(1,28)],luna,True,False,False)
def sphere(a,b,r):
    return r*V((sin(a)*cos(b),sin(b),cos(a)*cos(b)))
def panel(a,b,n,low,high,k,r,m,rot=aim):
    loft([[Y*H+sphere(rot+a+(b-a)*i/n,low+(high-low)*j/k,r)+(Z*D if rot else V((0,0,0))) for i in range(n+1)] for j in range(k+1)],m,True,False,False)
def rib(a,w,r,m,high=1.44,rot=aim):
    rows=[]
    for i in range(13):
        b=high*i/12
        o=Y*H+(Z*D if rot else V((0,0,0)))
        v=V((cos(rot+a),0,-sin(rot+a)))
        rows.append([o+sphere(rot+a,b,r+d)+v*x for x,d in [(-w,-.059),(-w,.026),(0,.061),(w,.026),(w,-.059)]])
    loft(rows,m,True)
def roof():
    lathe((0,H-.22,D),Y,[(0,R-.12),(.08,R+.045),(.21,R+.045)],navy,40)
    lathe((0,H-.08,D),Y,[(0,R+.079),(.105,R+.079),(.174,R-.004)],gold,40)
    # A cut-out in the shell. The shutter slides under both lips.
    panel(.47,tau-.47,36,0,1.51,13,R,sky)
    panel(-.47,.47,8,1.15,1.51,3,R,sky)
    panel(-.48,.48,8,0,1.19,9,R-.185,shadow)
    for i in [-1,1]:rib(i*.47,.056,R,gold,1.16)
    if S:
        for i in range(1,8):
            rib(.47+(tau-.94)*i/8,.045,R,gilt)
    # Gold stars set tangent to the curved enamel.
    for i in range(5):
        a=.47+(tau-.94)*(i+.5)/8
        for da,b,size in [(-.115,.28,.09),(.045,.6,.207),(-.097,.96,.095),(.21,.36,.056)]:
            t=aim+a+da
            v=V((cos(t),0,-sin(t)))
            o=Y*H+Z*D+sphere(t,b,R+.016)
            star(o,v,sphere(t,b+pi/2,1)*1.3,size,shine)
    phase()
def scope():
    for i in [-1,1]:
        a,b=(.29,.68) if i==1 else (-.68,-.29)
        panel(a,b,4,0,1.21,10,R-.065,navy,0)
        rib(i*.29,.064,R-.063,gilt,1.17,0)
    p=Y*H
    elevation=.413 if S==2 else .61
    a=V((0,sin(elevation),cos(elevation)))
    end=R+[1.89,2,2.025,2.05][S]
    # The trunnions meet the moving shutters inside the slit.
    axle=p+a*(R-.097)
    rod(axle-X*.644,axle+X*.644,.119,gold,12)
    # Turn the segments together. Steps in the radius make the brass catch the sun.
    u=a.orthogonal().normalized()
    v=a.cross(u)
    rings=[(-2.39,.275,gold),(-1.73,.362,gold),(-1.71,.411,gold),
        (-1.52,.42,navy),(-1.5,.449,gilt),(-1.43,.471,gilt),
        (-1.36,.428,gilt),(-1.17,.449,gold),(-1.16,.495,gilt),(-1.08,.495,gilt),
        (-1.068,.469,gilt),(-.74,.489,sky),(-.725,.514,gilt),(-.649,.514,gilt),
        (-.631,.466,gilt),(-.48,.473,gold),(-.39,.569,gold),(-.16,.58,gold),
        (-.11,.621,gilt),(-.028,.621,gilt),(0,.58,gilt),(0,.458,gilt),
        (-.16,.423,navy),(-.14,.322,jade),(-.107,.12,jade)]
    n=24
    row=lambda d,r:[p+a*(end+d)+r*(u*cos(t)+v*sin(t)) for t in dial(n)]
    loft([row(d,r) for d,r,m in rings],gold,True)
    base=len(faces)-(len(rings)-1)*n-2
    for i in range(base,len(faces)-2):
        f,_,_=faces[i]
        faces[i]=(f,rings[1+(i-base)//n][2],True)
    faces[-1]=(faces[-1][0],jade,True)
    for t in dial(8):
        normal=X*cos(t)+a.cross(X)*sin(t)
        star(p+a*(end-.916)+normal*.49,a,normal.cross(a),.16)
def orbit(steep=False):
    # The second hoop is set into the back of the drum so only one band crosses the sky.
    if steep:
        o=V((.28,H+.884,D-1.23))
        u,v=V((2.88,1.78,.28)),V((-.82,1.47,-1.34))
    else:
        o=V((0,H+1.32,D+.025))
        u,v=V((R+1.17,.958 if S==2 else .339,0)),V((0,-.814,2.756))
    def ring(a):return o+u*cos(a)+v*sin(a)
    up=v.cross(u).normalized()
    for section,m in [
        ([(.076,-.109),(.099,.088),(.058,.148),(-.088,.118),(-.099,-.126),(.01,-.16)],gold),
        ([(.091,-.085),(.122,-.04),(.11,.07)],gilt),
        ([(.11,.07),(.104,.094),(.047,.154)],shine),
        ([(-.094,.088),(-.109,.064),(-.109,-.067)],gilt)]:
        rows=[]
        for i in range(65):
            a=tau*i/64
            axis=up.cross(v*cos(a)-u*sin(a)).normalized()
            rows.append([ring(a)+axis*r+up*y for r,y in section])
        loft(rows,m,True,False,m==gold)
    for a in [0,pi]:
        p=ring(a)
        pin(p,.18,gold)
        star(p+.155*Z,X,Y,.139,shine)
    if not steep:
        rod((-3,H-.358,-1.11),ring(pi),.104,gold)
        rod((2.29,H-.139,D),ring(0),.093,gold)

def build():
    entry()
    if S:balcony()
    if S>=2:
        tower()
        orbit()
    if S==3:orbit(True)
    roof()
    obj('House')
    scope()
    obj('Track')
reset()
for S,(H,R,B) in enumerate([(2.88,2.17,.56),(3.8,2.25,.62),(4.055,2.44,.727),(5.4,2.65,.8)]):
    build()
    bpy.ops.export_scene.gltf(filepath=str(out/f'hall-b-{S}.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
