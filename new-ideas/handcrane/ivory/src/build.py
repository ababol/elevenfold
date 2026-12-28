"""Run from hand/ with Blender's bundled Python. Rigid plates on one glTF skin."""
import sys, json, struct
from pathlib import Path
sys.path.insert(0, '../../hydra')
from kit import np, grid, ring, loft, ball, torus, plate, tube, hexc, sm
from math import sin, cos, pi

ivory, shade, teal, gold = '#fff1d2', '#c79586', '#125450', '#efb55b'
bones, parts = {}, []
def joint(name, parent=None, pos=(0,0,0)):
    bones[name] = (parent, np.array(pos, float))
    return name

def put(j, part, kind='china'):
    parts.append((j,part.on(j).split(),kind))

def shell(rings, color, square=.74, n=16):
    return grid([ring(y,w,d,n,square=square) for y,w,d in rings],color,closed_u=True,caps=True)

palm = joint('palm')
cuff = joint('cuff',palm,(0,-2.86,0))
put(palm,shell([(-3.24,1.35,.93),(-2.39,1.61,1.08),(-1.55,2.38,1.25),
                (-.53,2.95,1.38),(.64,3.18,1.34),(1.72,3.06,1.15),
                (2.27,2.7,.94),(2.64,1.65,.72),(2.73,.58,.47)],ivory,.87,32).fade(shade,-1.7,-3))
put(palm,ball((-2.08,-1.05,.44),(1.22,1.75,1.06),ivory,n=24,m=12)
    .turn('z',-28,(-2.08,-1.05,.44)).fade(shade,-1,-2.74))
put(cuff,loft([(-4.22,2.44,1.61),(-4.05,2.55,1.66),(-3.17,1.74,1.19),(-2.65,1.6,1.12)],teal,smooth=1),'joint')
for h,w,d in [(-4.18,2.52,1.68),(-2.85,1.65,1.18)]:
    put(cuff,torus((0,h,0),w,.16,gold,m=8).scale((1,1,d/w)),'gilt')

# Half gauntlets. The back extends past the pivot and wraps over the
# next segment, leaving room on the inside for the finger to close.
for i,(x,y,r,lengths) in enumerate([(2.17,1.87,.64,[2.22,1.56,1.52]),(.78,2.4,.74,[2.52,1.76,1.71]),
        (-.76,2.56,.77,[2.73,1.97,1.84]),(-2.23,2.19,.76,[2.51,1.74,1.66]),(-2.46,-1.36,.98,[1.88,1.86,1.98])]):
    parent = palm
    z = .47 if i==4 else 0
    # A rim and a dark recessed enamel seat. The socket rolls towards
    # the audience as its dart snaps free.
    seat=joint(f'seat{i}',palm,(x,y,z))
    put(seat,torus((x,y+.32,z),r*.84,.102,gold,n=16,m=6),'gilt')
    put(seat,loft([(-.35,.72*r,.72*r),(.26,.86*r,.86*r),(.31,.77*r,.77*r)],
        '#062c37',n=16,smooth=1).move(x,y,z),'joint')
    for k,L in enumerate(lengths):
        j=joint(f'd{i}{k}',parent,(x,y,z))
        put(j,ball((x,y,z),r*.88,teal,n=12,m=7),'joint')
        # A porcelain bearing keeps the exposed knuckle of the fist white.
        put(j,ball((x,y,z-.32*r),(.82*r,.86*r,.76*r),ivory,n=14,m=8))
        end = k==2
        rings=[(.068,.68),(.126,.96),(.24,.99),(.58,.8),(.83,.71),(.94,.53),(1,.23)] if end else [
            (.065,.76),(.118,1.02),(.22,1.06),(.56,.9),(.84,.80),(.89,.83),(.935,.67)]
        rows=[]
        for u,w in rings:
            row=ring(L*u,r*w,r*w*1.04,16,square=.78)
            back=np.maximum(0,-row[:,2]/r)
            if not end: row[:,1]+=sm(.61,.95,u)*r*back*1.11
            row[:,1]-=(1-sm(.09,.45,u))*r*back*.39
            rows.append(row)
        shellpart=grid(rows,ivory,closed_u=True,caps=True).fade('#bb8670',.38*L,-.14*L)
        put(j,shellpart.move(x,y,z))
        # Sweep a narrow gilt edge along the relief of each plate.
        for n in ([1] if end else [1,5]):
            line=rows[n].copy(); line[:,[0,2]]*=1.006
            edge=grid([line-[0,.045,0],line+[0,.045,0]],gold,closed_u=True)
            put(j,edge.move(x,y,z),'gilt')
        if not end:
            # Fine tapering inlay on each flank.
            for side in (-1,1):
                line=[(x+side*r*w,y+L*u,z+.42*r) for w,u in [(.96,.11),(.93,.22),(.84,.46),(.76,.67)]]
                put(j,tube(line,[.017,.053,.036,.008],gold,n=5,steps=6),'gilt')
        # One curling line of liquid in the face of each plate, gold until
        # the last phase. Start each inlay at the seam and taper it to a point.
        if not end:
            path=[]
            for u,dx,w in [(.14,-.38,1.016),(.26,-.29,1.004),(.44,-.06,.997),(.61,.26,.88),(.75,.35,.80)]:
                path.append((x+dx*r,y+L*u,z+w*r))
            put(j,tube(path,[.015,.057,.068,.048,.009],gold,n=5,steps=9),'gilt')
        if end:
            nail=[(0,-.55),(.29,-.29),(.26,.26),(0,.48),(-.26,.26),(-.29,-.29)]
            for s,c in [(1,gold),(.77,teal)]:
                put(j,plate(nail,.095,c,.042).scale((s*r*1.6,s*L*.61,1)).turn('x',7)
                    .move(x,y+L*.52,z-r*(.97-.14*s)),'gilt' if s==1 else 'joint')
        parent=j
        y+=L
        r*=.87

# The scalloped cuff, with a fluted enamel lining.
for i in range(14):
    a=2*pi*i/14
    def rim(t,h):
        w=1.73+(-h-3.1)*.81
        return (w*sin(t),h,w*.66*cos(t))
    put(cuff,tube([rim(a+t*pi/7,h) for t,h in [(0,-4.13),(.23,-3.84),(.5,-3.26),(.77,-3.84),(1,-4.13)]],.085,gold,n=5,steps=10),'gilt')
    put(cuff,ball(rim(a,-3.68),.135,ivory,n=8,m=5),'gilt')
put(cuff,torus((0,-3.12,0),1.78,.075,gold,m=6).scale((1,1,.68)),'gilt')
put(cuff,loft([(-4.27,2.38,1.56),(-4.24,2.45,1.59)],'#4a2430',smooth=1),'joint')
# A fan of gilded leaves on the back of the hand.
for i in range(-2,3):
    leaf=[(0,-1.34),(.31,.44),(.26,.86),(0,1.33),(-.26,.86),(-.31,.44)]
    for s,c,z in [(1,gold,0),(.72,teal,-.064)]:
        g=plate(leaf,.12,c,.05).scale((s,s*(1-abs(i)*.08),1)).move(0,1.43,0).turn('z',i*25).move(0,-1.9,z-1.505)
        g.v[:,2]+=.046*g.v[:,0]**2+.048*g.v[:,1]**2
        put(palm,g,'gilt' if s==1 else 'joint')
# Recessed malachite cup and six cupped, overlapping porcelain leaves.
put(palm,loft([(.84,1.72,1.72),(1.23,2.31,2.31),(1.49,2.22,2.22),(1.55,2.05,2.05)],'#032823',n=40,smooth=1).turn('x',90),'joint')
put(palm,torus((0,0,1.47),2.16,.088,gold,axis='z',n=40,m=6),'gilt')
for i in range(6):
    a=60*i
    j=joint('petal'+str(i),palm,(0,0,1.6))
    # Each leaf is modelled on +Y. The hinge in ivory.js sets the radial angle.
    rows=[]
    for u,w,h in [(0,.64,.10),(.16,.88,.16),(.38,1.15,.18),(.61,1.06,.16),
                   (.78,.72,.15),(.91,.33,.12),(1,.035,.034)]:
        row=ring(2.18*u,w,h,20,square=.63)
        dx=row[:,0]
        row[:,2]+=.36*dx**2+.15*dx-.25*sin(pi*u)+.25*u**3
        row[:,0]+=.44*u**2
        rows.append(row)
    petal=grid(rows,ivory,closed_u=True,caps=True)
    petal.c*= (1-.64*sm(1.14,.05,petal.v[:,1]))[:,None]
    put(j,petal.move(0,0,1.6))
    for n in (5,15):
        path=[row[n]+[0,0,1.6] for row in rows]
        put(j,tube(path,[.02,.054,.06,.056,.045,.032,.01],gold,n=5,steps=11),'gilt')
    put(j,tube([(0,.08,1.68),(.02,.4,1.65),(.08,.81,1.56),(.17,1.26,1.59),(.27,1.63,1.74)],
               [.104,.076,.044,.027,.012],gold,n=5,steps=10),'gilt')
    put(j,tube([(0,.08,1.43),(.02,.58,1.28),(.11,1.18,1.32),(.2,1.72,1.54)],
               [.115,.056,.04,.01],gold,n=6,steps=9),'gilt')

# A single eight-sided amber. Alternate the crown facets and light the core.
heart=joint('heart',palm,(0,0,1.6))
outline=np.array([(sin(a)*1.39,-cos(a)*1.62) for a in np.arange(8)*pi/4])
rows=[np.c_[outline*r,np.full(8,1.61+h)] for r,h in [(.83,-.2),(1,.04),(.78,.32),(.47,.53),(.23,.6)]]
g=grid(rows,'#ffa400',closed_u=True,caps=True)
# Split hard facets. Alternate shades across faces, preserving one bright core.
g=g.on(heart).edges(1).split()
for k,face in enumerate(g.f):
    layer=min(4,k//16)
    bright=[.33,.73,.5,1.14,.56,.98,.46,.9][(k//2+layer)%8]
    if k%2: bright*=.49
    for v in face:
        h=g.v[v,2]-1.61
        if h<.26: g.c[v]=[.32*bright,.049*bright,.001]
        elif h<.48: g.c[v]=[.16+.9*bright,.012+.27*bright,0]
        elif h<.58: g.c[v]=[.54+.84*bright,.071+.52*bright,.001]
        else: g.c[v]=[1.68,1.14 if h<.616 else 1.49,.044]
    if k==26: g.c[face]=[1.85,1.35,.17]
put(heart,g,'fire')

# Warm contact shadows, cooler glazes on the flanks, specular band at the left.
for j,g,kind in parts:
    u,v,w=g.normals().T
    if kind=='china':
        g.c *= (1.04-.62*u**2-.32*v**2-.205*u)[:,None]
        g.c += (np.exp(-((u+.42)/.18)**2)*.24)[:,None]
        g.c += u[:,None]**2*[.068,.078,.16]
    if kind=='joint':
        g.c *= (.75+.49*w**2-.43*u)[:,None]
    if kind=='gilt':
        g.c *= (.85+.43*np.sin(7*u+v*3)-.19*u)[:,None]
def export():
    data = bytearray()
    views, acc, mats, prims = [], [], [], []
    def write(a, typ, code=5126):
        a=np.array(a, dtype={5126:'<f4',5125:'<u4',5121:'u1'}[code])
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
        data.extend(a.tobytes())
        info=dict(bufferView=len(views)-1,componentType=code,count=len(a),type=typ)
        if typ=='VEC3': info.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        acc.append(info)
        return len(acc)-1
    nodes=[]
    names=list(bones)
    inv=np.tile(np.eye(4),(len(names),1,1))
    for ix,(j,(parent,p)) in enumerate(bones.items()):
        node=dict(name=j,translation=(p-(bones[parent][1] if parent else 0)).tolist())
        children=[i for i,n in enumerate(names) if bones[n][0]==j]
        if children: node['children']=children
        nodes.append(node)
        inv[ix,3,:3]=-p
    count=0
    for mat in dict.fromkeys(m for _,_,m in parts):
        V,N,C,F,J=[],[],[],[],[]
        for j,g,m in parts:
            if mat!=m: continue
            V.append(g.v); N.append(g.normals()); C.append(g.c); F.append(g.f+len(J))
            J.extend([[names.index(j),0,0,0]]*len(g.v))
            count+=len(g.f)
        attr=dict(POSITION=write(np.vstack(V),'VEC3'),NORMAL=write(np.vstack(N),'VEC3'),
                  COLOR_0=write(np.vstack(C),'VEC3'),JOINTS_0=write(J,'VEC4',5121),
                  WEIGHTS_0=write([[1,0,0,0]]*len(J),'VEC4'))
        prims.append(dict(attributes=attr,material=len(mats),indices=write(np.vstack(F).ravel(),'SCALAR',5125)))
        mats.append(dict(name=mat,pbrMetallicRoughness=dict(metallicFactor=.7 if mat=='gilt' else .05)))
    skin=dict(joints=list(range(len(names))),skeleton=0,inverseBindMatrices=write(inv.reshape(-1,16),'MAT4'))
    nodes.append(dict(mesh=0,skin=0))
    doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0,len(names)])],nodes=nodes,
             skins=[skin],meshes=[dict(primitives=prims)],materials=mats,accessors=acc,
             bufferViews=views,buffers=[dict(byteLength=len(data))])
    s=json.dumps(doc,separators=(',',':')).encode()
    s+=b' '*(-len(s)%4)
    head=struct.pack('<5I',0x46546C67,2,len(s)+len(data)+28,len(s),0x4E4F534A)
    Path('repo/levels/09/aurora/ivory.glb').write_bytes(head+s+struct.pack('<II',len(data),0x004E4942)+data)
    print(count,'triangles',len(names),'bones',len(prims),'primitives')
export()
