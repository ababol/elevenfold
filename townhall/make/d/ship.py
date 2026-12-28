import bpy, sys, os, math
from math import sin, cos, pi, sqrt
from mathutils import Vector
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.abspath('ref'))
import bl

# Coordinates are in the game's axes, with +z facing the road.
wal='wood walnut'; cedar='wood cedar'; ash='wood honey'; gold='brass'; rope='cloth rope'
teal='wood sea'; coral='cloth coral'; ivory='cloth ivory'; win='Window'; lamp='Lamp'
colors={'leaf':'438765','cloth wine':'962e48',wal:'683445',cedar:'b96641',ash:'dd9454',gold:'ffbd50',rope:'9e582a',teal:'196368',
        coral:'da786d',ivory:'fff0d3',win:'ffc472',lamp:'ffcf78'}
def start():
    global V,F,P
    V=[];F=[];P=[]
def mesh(v,f,m,smooth=False,c=None):
    k=len(V)
    V.extend((x,-z,y) for x,y,z in v)
    for i,face in enumerate(f):
        F.append(tuple(k+a for a in face))
        P.append((m if type(m)==str else m[i],smooth,tuple(c[j] for j in face) if c else (1,)*len(face)))
def finish(name):
    o=bl.new(name,V,F)
    me=o.data
    names=sorted(set(m for m,s,c in P))
    for m in names: me.materials.append(bl.mat(m,'#'+colors[m]))
    attr=me.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
    for p,(m,s,c) in zip(me.polygons,P):
        p.material_index=names.index(m)
        p.use_smooth=s
        for j,t in zip(p.loop_indices,c): attr.data[j].color=(t,t,t,1)
    print(name,sum(len(f)-2 for f in F),[(round(min(v[i] for v in V),2),round(max(v[i] for v in V),2)) for i in (0,2,1)])
    start()
def loft(rows,m,smooth=False,c=None,caps=True,flip=False):
    # Section is counterclockwise when seen from the far end of the run.
    n=len(rows[0]); end=n*(len(rows)-1)
    faces=[(j+i,j+(i+1)%n,j+n+(i+1)%n,j+n+i) for j in range(0,end,n) for i in range(n)]
    if caps: faces += [tuple(reversed(range(n))),tuple(range(end,end+n))]
    if flip:faces=[f[::-1] for f in faces]
    mesh(sum(rows,[]),faces,m,smooth,c)
def plate(pts,z,d,m):
    if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
    loft([[(x,y,h) for x,y in pts] for h in (z-d/2,z+d/2)],m)
def box(x,y,z,w,h,d,m):
    plate([(x+w*a/2,y+h*b/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],z,d,m)
def pole(a,b,r,m,n=7):
    a=Vector(a);b=Vector(b); vec=(b-a).normalized()
    u=vec.orthogonal().normalized();v=vec.cross(u)
    disk=[r*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v) for i in range(n)]
    loft([[p+d for d in disk] for p in (a,b)],m,True)
def ring(n):return [2*pi*k/n for k in range(n)]
def pipe(points,r,m,n=6,smooth=True):
    points=list(map(Vector,points))
    rows=[]
    for i,p in enumerate(points):
        tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        if not i:u=tangent.orthogonal().normalized()
        v=tangent.cross(u).normalized()
        u=v.cross(tangent)
        radius=r if type(r)!=list else r[i]
        rows.append([p+radius*(u*cos(a)+v*sin(a)) for a in ring(n)])
    loft(rows,m,smooth)
def bead(x,y,z,r,m,n=8,q=5,scale=(1,1,1)):
    a,b,c=scale
    rows=[]
    for i in range(q+1):
        t=.19+(pi-.38)*i/q
        rows.append([(x+a*r*sin(t)*cos(u),y+b*r*sin(t)*sin(u),z-c*r*cos(t)) for u in ring(n)])
    loft(rows,m,True)
def rim(x,y,z,profile,m,n=20):
    rows=[[(x+r*cos(a),y+r*sin(a),z+h) for a in ring(n)] for r,h in profile]
    loft(rows,m,True,caps=False)
def beam(x,y,z,w,h,d,m,e=.025):
    rows=[]
    for t,b in [(-h/2,e),(-h/2+e,0),(h/2-e,0),(h/2,e)]:
        rows.append([(x+a*(w*.5-b),y+t,z+c*(d*.5-b)) for a,c in [(-1,-1),(-1,1),(1,1),(1,-1)]])
    loft(rows,m,c=[.55]*4+[.84]*4+[1]*8)
def star(x,y,z,r,m):
    points=[]
    for i,a in enumerate(ring(16)):
        R=r*(1 if i%4==0 else .6 if i%2==0 else .34)
        points.append((x+R*cos(a),y+R*sin(a)*1.25))
    plate(points,z,.055,m)
# Round gores tighten at the gold binding. Shadows sit in the seams.
def balloon(x,y,z,w,h,d,small=False):
    cuts=[.13,.77,1.31,1.83,2.37,pi-.13] if small else [.13,.59,.94,1.33,pi-1.33,pi-.94,pi-.59,pi-.13]
    N=12 if small else 24
    rows=[]; paint=[]; mats=[]
    def here(t,u,r=1):
        radius=sin(t)**.96*r
        return (x-w*.5*cos(t),y+h*.5*radius*cos(u),z+d*.5*radius*sin(u))
    def add(t,r,m,tone):
        if rows:mats.extend([m]*N)
        rows.append([here(t,u,r) for u in ring(N)])
        paint.extend(tone*(.76+.22*cos(u)) for u in ring(N))
    b=.022 if small else .013
    for i,(l,r) in enumerate(zip(cuts,cuts[1:])):
        cloth=coral if i%2==0 else ivory
        if not i:add(l,1,gold,.78)
        else:add(l+b,.956,gold,1)
        if not small:add(l*.78+r*.22,.994,cloth,.89)
        add((l+r)*.5,1.02,cloth,1)
        if not small:add(l*.22+r*.78,.994,cloth,.94)
        add(r-b,.956,cloth,.72)
    loft(rows,mats+[gold,gold],True,paint)
    for s in (-1,1):
        p=x+s*w*.5
        profile=[(-.046,.102),(.035,.084),(.109,.04)] if small else [(-.09,.127),(-.035,.13),(.017,.095),(.075,.088),(.094,.049),(.177,.018)]
        if s<0:profile.reverse()
        loft([[(p+s*t,y+h*r*cos(u),z+d*r*sin(u)) for u in ring(8 if small else 12)] for t,r in profile],gold,True)
    if small:
        for t in cuts[1:-1]:
            pipe([here(t,u*pi/6,.991) for u in range(7)],.031,gold,5)
        return
    # Loops of rope and a guiding star above the gangway.
    for i,(l,r) in enumerate(zip(cuts,cuts[1:])):
        if i==3:continue
        def loop(k):
            a=k/6
            return here(l+(r-l)*a,1.57+.32*sin(a*pi),.991+.04*sin(a*pi))
        pipe([loop(j) for j in range(7)],.041,gold,5)
    for i,t in enumerate(cuts[1:-1]):
        p,q,f=here(t,pi/2,.987)
        bead(p,q,f,.105,gold,6,3)
        if S==3:
            pipe([here(t,u*pi/12,.974) for u in range(-2,16)],.043,gold,5)
    r=h*.192; front=z+d*.51
    if S==2:
        # Keep the star below the third row of coin slots.
        y-=.56
        front-=.037
    rim(x,y,front,[(r*1.14,-.48),(r*1.16,-.075),(r*1.08,.004),(r*.94,.028),(r*.92,-.02)],gold,24)
    pole((x,y,front-.22),(x,y,front+.018),r*.95,teal,24)
    star(x,y,front+.036,r*.89,gold)
    star(x,y,front+.082,r*.65,lamp)
def side(t,a,e=0,b=1):
    # The keel sits below the clouds. Frames flare outwards at the gunwale.
    x=-.32+t*(bow if t<0 else 2.71)*(.57+.43*sqrt(a))
    y=-.38+(deck+.38)*a+(.91 if t<0 else .44)*abs(t)**3*(1.55-.55*a)
    z=-1.05+b*(1.45*(1-(.96 if t<0 else .35)*abs(t)**3)*(.57+.43*sqrt(a))+e)
    return (x,y,z)
def hull():
    steps=20 if S<2 else 26
    ts=[2*i/steps-1 for i in range(steps+1)]
    # Wide strakes with narrow shaded laps.
    profile=[(0,0,wal,.52),(.18,0,cedar,.85),(.2,-.019,wal,.52),(.32,.02,cedar,.91),
             (.34,0,wal,.57),(.46,.036,ash,.95),(.48,.01,wal,.6),(.6,.05,cedar,1),
             (.62,.016,wal,.6),(.74,.04,ash,.96),(.76,0,wal,.64),(.8,.028,cedar,.9),
             (.815,.079,gold,1),(.85,.08,gold,.89),(.86,.06,teal,.88),(.936,.055,teal,.76),
             (.94,.12,wal,.7),(.98,.13,wal,1),(.99,.16,gold,1),(1.025,.16,gold,1),
             (1.04,.115,ash,1),(1.04,-.14,ash,.89)]
    rows=[]; paint=[]
    for t in ts:
        rows.append([side(t,a,e) for a,e,m,l in profile]+[side(t,a,0,-1) for a in (1.04,.84,.32,0)])
        for a,e,m,l in profile:
            x,y,z=side(t,a,e)
            shade=min(1,.52+1.6*max(0,abs(x+.32)-.62))
            paint.append(l*shade*(.91+.065*cos(33*t+17*a)))
        paint.extend([.76]*4)
    loft(rows,([m for a,e,m,l in profile]+[wal,cedar,wal,wal])*steps+[wal,wal],c=paint,flip=True)
    # Rich curved stem and stern posts.
    for sign in (-1,1):
        pipe([side(sign,a,.06) for a in (.02,.17,.41,.69,.95,1.08)],.12,wal,7)
        pipe([side(sign,a,.155) for a in (.02,.17,.41,.69,.95,1.08)],.058,gold,6)
    x,y,z=side(-1,1.03,.06)
    pipe([(x+.15,y-.32,z),(x-.08,y,z),(x-.15,y+.18,z),(x-.08,y+.34,z),(x+.09,y+.35,z),(x+.13,y+.22,z)],.098,gold,7)
    # A pair of rubbing strips follows the belly all the way up the prow.
    for a,r,m in [(.328,.043,ash),(.795,.051,gold),(.93,.046,ash)]:
        pipe([side(t,a,.07) for t in ts],r,m,5)
    for t in (-.77,-.36,.4,.79):
        pipe([side(t,a,.054) for a in (.06,.26,.56,.81)],.068,wal,5)
    entrance()
    frame()
    if S:cabin()
    if S>=2:bowdeck()
def entrance():
    for x in (-1.68,1.04):
        y=1.17+.052*S
        rim(x,y,.41,[(.41,-.49),(.432,-.07),(.4,0),(.295,.04)],wal,18)
        rim(x,y,.41,[(.382,-.03),(.36,.059),(.329,.1),(.28,.11),(.265,.04)],gold,18)
        pole((x,y,.38),(x,y,.48),.275,win,18)
        box(x,y,.49,.5,.045,.045,cedar)
        box(x,y,.49,.045,.52,.045,cedar)
    x=-.32
    def arch(r,z,m):
        plate([(x-r,.12),(x+r,.12)]+[(x+r*cos(a*pi/12),1.27+r*sin(a*pi/12)) for a in range(13)],z-.38,.76,m)
    for r,z,m in [(.855,.52,wal),(.773,.59,gold),(.711,.64,teal),(.625,.667,win)]:arch(r,z,m)
    for k in (-1,1):
        beam(x+k*.31,.775,.71,.602,.88,.094,cedar)
        for j in range(3):
            box(x+k*(.115+j*.193),.764,.777,.176,.78,.067,ash if j!=1 else cedar)
        bead(x+k*.136,.84,.859,.067,gold,7,4)
        beam(x+k*.747,.83,.62,.162,1.26,.2,wal)
        for y in (.39,1.34):beam(x+k*.747,y,.627,.23,.135,.26,gold)
        pole((x,1.276,.713),(x+k*.431,1.729,.713),.036,cedar)
    beam(x,1.253,.733,1.32,.081,.122,gold,.017)
    star(x,1.475,.762,.168,gold)
    for i in range(3):
        beam(x,.066+i*.114,1.368-.251*i,1.7-i*.094,.14+i*.11,.302,wal)
        beam(x,.15+i*.168,1.368-.251*i,1.79-i*.094,.094,.344,ash,.019)
    for s in (-1,1):
        for i in (0,2):
            a=x+s*.853;b=.29+.18*i;f=1.36-.25*i
            pole((a,-.06,f),(a,b+.204,f),.079,wal)
            bead(a,b+.23,f,.093,gold,7,3)
        pole((x+s*.853,.467,1.36),(x+s*.853,.826,.86),.046,gold)
def frame():
    # Fixed shrouds end well inside the cloth through the whole sway.
    for sign in (-1,1):
        a,b,c=side(sign*.58,.86,.13)
        if sign>0 and S:a=.39
        p=(a,b+.52,c)
        pole((a,b-.06,c),p,.094,wal)
        bead(*p,.118,gold,7,4)
        pole(p,(cx+sign*.24*w/2,cy-.19,-.25),.056,rope)
        if sign<0 or not S:
            pole(p,(cx+sign*.85*w/2,cy,-.91),.067,rope)
            pole((a,b,-1.91),(cx+sign*.62*w/2,cy,-1.94),.057,wal)
        else:
            pole((1.45,deck+.65,-.66),(cx+.8*w/2,cy,-.82),.061,rope)
    if S:
        for i in range(8):
            t=-.92+i*.148
            p=Vector(side(t,1.016,.01))
            pole(p,p+Vector((0,.375,0)),.043,gold,5)
        pipe([Vector(side(-.92+i*.148,1.016,.01))+Vector((0,.375,0)) for i in range(8)],.049,gold)
def cabin():
    x=1.384;top=[0,3.74,4.09,4.25][S]
    base=deck+.22
    beam(x,base,-.63,2.06,.21,2.62,wal)
    beam(x,base+.102,-.63,2.15,.095,2.66,gold)
    beam(x,(base+top)/2,-.91,1.6,top-base,1.94,teal,.078)
    beam(x,top-.12,-.91,1.88,.21,2.16,wal,.061)
    beam(x,top,-.91,2.01,.126,2.29,gold,.04)
    beam(x,top+.085,-.91,1.85,.108,2.16,teal)
    for j in range(3):
        q=x+.427*(j-1)
        plate([(q-.181,base+.27),(q+.181,base+.27)]+[(q+.181*cos(i*pi/8),top-.463+.181*sin(i*pi/8)) for i in range(9)],.083,.112,win)
        beam(q,top-.494,.164,.39,.05,.074,ash,.012)
    for s in (-1,1):
        a=x+.77*s
        beam(a,(base+top)/2,.087,.17,top-base,.21,cedar)
        for b in (base+.17,top-.256):
            beam(a,b,.12,.233,.125,.23,gold)
        beam(a,base-.17,.362,.12,.38,.14,wal)
        pole((x+s*.91,base+.1,.63),(x+s*.91,base+.48,.63),.055,wal)
        bead(x+s*.91,base+.526,.63,.089,gold,6,3)
        beam(x+s*.91,base+.453,-.26,.084,.085,1.82,gold,.015)
    beam(x,base+.469,.639,1.94,.09,.093,gold,.018)
    for i in range(5):pole((x-.6+.3*i,base,.63),(x-.6+.3*i,base+.47,.63),.035,gold,5)
    for sign in (-1,1):
        a=x+sign*.48
        beam(a,base+.292,.749,.74,.212,.295,cedar)
        beam(a,base+.401,.749,.8,.084,.337,ash,.018)
        for j in range(5):
            p=a+j*.147-.282
            bead(p,base+.47+.021*sin(j*8),.84,.137,'leaf',5,3)
            bead(p,base+.55+.054*cos(j*4),.94,.084,ivory if j%2 else coral,5,2)
    if S==3:
        for s in (-1,1):
            a=x+s*.73
            beam(a,top-.026,.292,.23,.132,.52,wal)
            beam(a,top+.2,.43,.115,.86,.12,wal)
            beam(a,top+.49,.43,.279,.398,.24,lamp)
            for b in (.268,.707):beam(a,top+b,.43,.36,.1,.326,gold)
            bead(a,top+.82,.43,.096,gold,6,3)
            for k in (-1,1):box(a+.125*k,top+.49,.55,.048,.4,.055,wal)
def bowdeck():
    x,y,z=side(-1,1.026,.08)
    for s in (-1,1):
        pole((x+.45,y-.12,z+.42),(sx+s*.62,sy,.06),.052,rope)
        if S==3:pole((1.57,deck+1,-.28),(2.04+s*.62,5.99,.06),.057,rope)
    for j in range(5):
        a=x+.47+j*.254
        b=deck+.58-j*.136
        beam(a,b,-.15,.315,.16,1.17,cedar)
        beam(a,b+.08,-.15,.328,.074,1.24,ash,.018)
    # Three swept boards make the little wing over the bow.
    for j in range(3):
        a=x+.73;b=deck+.04-j*.256
        plate([(a+1.09,b-.37),(a-.18+j*.15,b-.05),(a-.86+j*.21,b+.52),(a+.07,b+.23),(a+.96,b-.21)],.36+j*.034,.162,teal if j%2 else ash)
        pole((a-.8+j*.21,b+.48,.46+j*.034),(a+.96,b-.21,.46+j*.034),.043,gold)
    a=x+.132;b=y+.117
    pipe([(x+.46,y-.43,z-.04),(x+.27,y-.18,-.34),(a,b-.14,.17),(a,b,.63)],.178,wal,8)
    for p,q,r in [(-.32,0,.303),(.31,.04,.287),(.12,.2,.29),(0,0,.391)]:
        bead(a+p,b+q,.426 if p else .64,r,gold,10,6)
    for s in (-1,1):
        pipe([(a+s*(.163+u*.098),b-.014+.053*u*u,1.005-.041*u) for u in (-1,0,1)],.026,wal,5)
    if S==3:
        for j in range(2):
            c=-.66-j*.29
            pole((c,deck,-.6),(c,4.79-j*.46,-.6),.061,wal)
            bead(c,4.83-j*.46,-.6,.105,gold)
            b=4.7-j*.47
            plate([(c,b),(c-.58,b+.09),(c-1.26,b-.01),(c-2.12,b+.19),(c-1.69,b-.13),(c-2.17,b-.28),(c-1.12,b-.38),(c-.53,b-.27),(c,b-.33)],-.584+.065*j,.068,'cloth wine')
for S in range(4):
    bl.reset();start()
    deck=2.12+.14*S;bow=[2.73,3.12,3.64,4.05][S]
    cx=[-.34,-.6,-1.03,-1.72][S]
    w=[5.53,6.42,6.91,7.24][S]; h=[2.93,3.24,3.54,3.84][S]
    cy=[6.14,7.23,8.24,9.48][S]-h/2
    sx=-3.85 if S==2 else -4.36
    sy=4.87 if S==2 else 5.07
    hull()
    finish('Hull')
    balloon(cx,cy,-1.34,w,h,3.06)
    if S>=2:balloon(sx,sy,.21,2.02,1.57,1.54,True)
    if S==3:balloon(2.04,5.99,.21,2.02,1.57,1.54,True)
    finish('Air')
    bl.export(os.path.abspath('runs/d/hall-d-%d.glb'%S))

