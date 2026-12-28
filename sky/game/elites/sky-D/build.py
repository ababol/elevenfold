import sys; sys.path.insert(0, '.'); from elk import *
# Briareos carries the red moon in the top of a fan of twelve hands.
ink, storm, mist = '#222342', '#414371', '#a7afd7'
wine, gold, honey = '#982e54', '#d8a556', '#ffe299'
hair, skin, palm = '#e1dcf0', '#654038', '#b48057'
X = (1,0,0)
# Across the road and up, from shoulder to elbow to wrist, then the rake of the palm.
fan = [
    (.38,2.52, .94,3.09, .59,3.62,-46),
    (.63,2.47, 1.18,2.78, 1.36,3.32,8),
    (.80,2.26, 1.49,2.32, 1.86,2.79,47),
    (.85,2.02, 1.41,1.88, 1.88,2.08,76),
    (.78,1.76, 1.24,1.40, 1.68,1.39,121),
    (.54,1.46, 1.48,1.09, 1.23,.45,180)]
joints = {}
for i,(a,b,c,d,e,f,angle) in enumerate(fan):
    for w in (-1,1):
        k = str(i if w>0 else i+6)
        x = (-.21,.04,.16,.28,.46,.32)[i]
        joints['arm'+k] = ('chest',x,b,w*a)
        joints['elbow'+k] = ('arm'+k,x,d,w*c)
        joints['hand'+k] = ('elbow'+k,x,f,w*e)
# Counting fingers move independently from the two taller hands.
for k,w in (('1',1),('7',-1)):
    for j,d in enumerate((-.154,-.052)):
        p=joints['hand'+k]
        joints['count'+k+str(j)]=('hand'+k,p[1],p[2]+.16,p[3]+d*w)
E = Elite('sky-D', body=('base',0,1.24,0), chest=('body',0,2,0),
    head=('chest',.48,2.49,0),
    moon=('chest',-.19,4.14,0), prize=('chest',.78,2,0),
    eyes=('head',1.22,2.7,0), beard=('head',1,2.27,0), **joints)

def build(q):
    def N(a,b,c): return (a,b,c)[q]
    def puff(j,p,r,col,top):
        m = ball(p,r,col,n=N(8,6,5),m=N(5,3,3))
        m.paint(top,lambda v:sm(p[1]-.12*r[1],p[1]+r[1],v[:,1])*.85)
        E.add(j,m)

    # Blend the shoulders and trailing wisps into one continuous storm bank.
    banks=[(0,1.94,0,.81,.94,1.08),(.06,2.38,-.72,.64,.59,.65),
           (.16,2.15,.84,.59,.74,.5),(.04,1.48,-.41,.7,.62,.65),
           (.11,1.12,.33,.61,.52,.54),(.09,.71,-.19,.51,.4,.51),
           (.03,.36,.076,.335,.35,.32)]
    levels=np.linspace(.019,2.966,N(26,13,9))
    theta=np.arange(N(28,16,8))*2*np.pi/N(28,16,8)
    y,a=np.meshgrid(levels,theta,indexing='ij')
    offset=.09*np.sin(y*7)*sm(1.42,.2,y)
    def surface(r):
        x,z=r*np.cos(a),r*np.sin(a)+offset
        return np.stack((x,y,z),axis=-1)
    lo,hi=np.zeros_like(y),np.full_like(y,1.6)
    for k in range(13):
        r=(lo+hi)*.5
        p=surface(r)
        distance=np.full_like(y,2.)
        for b in banks:
            d=(np.linalg.norm((p-b[:3])/b[3:],axis=-1)-1)*b[3]
            distance=np.minimum(distance,d)-np.maximum(.17-np.abs(distance-d),0)**2/.68
        lo=np.where(distance<0,r,lo)
        hi=np.where(distance<0,hi,r)
    bank=grid(surface(lo),ink,'cloth',True,True).edges(65)
    ny=bank.normals()[:,1]
    bank.paint(storm,sm(-.48,.46,ny)).paint(mist,sm(.19,.96,ny)*.84)
    E.add('body',bank)
    if q<2:
        puff('head',(.49,3.07,.08),(.57,.34,.58),mist,hair)
    if q==2:
        puff('head',(.59,2.77,0),(.55,.65,.82),mist,hair)
        puff('beard',(1.05,2.09,0),(.34,.32,.5),mist,hair)
        for w in (-1,1):
            E.add('head',limb([(1.32,2.78,.036*w,.095),(1.14,2.9,.53*w,.085)],hair,3,up=X))
    # Wine sash dipped at the centre, cut with a double border.
    for i,(y,h,col) in enumerate(((1.16,.54,wine),(1.16,.062,gold),(1.32,.033,honey))):
        if i>0 and q==2: break
        r=.86+i*.015
        a=form([(y,r*.92,r),(y+h,r,1.04)],col,n=N(16,10,6))
        a.v[:,1]+=.31*np.abs(a.v[:,2])-.13*a.v[:,0]
        E.add('chest',a)
    if q==0:
        # A second rank of cut hands follows the elbows, in shadow.
        for w in (-1,1):
            for i,(z,y,angle) in enumerate(((.98,3.34,-6),(1.56,2.96,33),(1.89,2.4,61),(1.8,1.81,91))):
                k=str(i+1 if w==1 else i+7)
                path=[(-.11,-.5),(.12,-.5),(.17,.13),(.16,.33),(.10,.31),(.08,.2),(.05,.4),(-.02,.41),(-.045,.22),(-.09,.34),(-.15,.33),(-.13,.09),(-.26,.17),(-.26,.09),(-.134,-.05)]
                part=grid([[(u*.7,v*.7-.18,h) for u,v in path] for h in (-.04,.04)],'#755473','cloth',True,True).turn('y',-90).turn('x',angle).move(-.37,y,z)
                E.add('arm'+k,part if w==1 else part.turn('y',180,(-.37,0,0)))
    # Bronze mask and weathered brows.
    def face(part,j='head'):
        E.add(j,part.turn('y',90))
    face(form([(2.05,.25,.22,.93),(2.28,.45,.352,.9),(2.59,.54,.396,.89),
               (2.8,.59,.395,.855),(3.1,.51,.32,.8),(3.18,.34,.25,.78)],palm,n=N(14,10,6),sq=.68))
    if q==2:
        face(form([(2.44,.138,.152,1.34),(2.81,.046,.065,1.26)],'#c7865b',n=4))
        face(limb([(-.356,2.29,1.132,.04),(0,2.36,1.3,.092),(.356,2.29,1.132,.04)],hair,4))
    if q<2:
        face(form([(2.43,.107,.109,1.32),(2.52,.118,.145,1.36),(2.84,.058,.05,1.26)],'#ca8e5c',n=N(8,5,4)))
        face(blade([(-.27,2.255,1.237,.005),(0,2.312,1.283,.028),(.27,2.255,1.237,.005)],ink,.6))
        puff('beard',(1,2.03,0),(.31,.28,.43),mist,hair)
        face(limb([(-.54,2.975,1.05,.043),(0,2.99,1.224,.066),(.54,2.975,1.05,.043)],gold,N(6,4,3)))
        if q==1:
            for w in (-1,1):
                face(limb([(.009*w,3,1.242,.01),(.17*w,3.092,1.217,.068),(.38*w,3.186,1.1,.008)],honey,4))
        if q==0:
            puff('beard',(1.18,1.94,.014),(.17,.17,.18),mist,hair)
            for w in (-1,1):
                puff('head',(.792,3.04,.42*w),(.333,.25,.35),mist,hair)
                face(blade([(.009*w,3,1.242,.01),(.17*w,3.092,1.217,.068),(.38*w,3.186,1.1,.008)],honey,.62))
    for w in (-1,1):
        if q<2:
            face(limb([(.044*w,2.75,1.303,.075),(.3*w,2.833,1.26,.112),(.61*w,2.9,1.051,.023)],hair,N(7,4,3),flat=.85,edge=56))
            puff('head',(.86,2.63,.536*w),(.274,.37,.242),storm,hair)
            puff('beard',(1.02,2.23,.39*w),(.259,.315,.221),storm,hair)
            puff('beard',(1.17,2.078,.207*w),(.176,.206,.194),mist,hair)
            face(blade([(.04*w,2.4,1.33,.047),(.24*w,2.396,1.28,.08),(.41*w,2.32,1.19,.042),(.54*w,2.39,1.12,.004)],hair,.84))
            face(limb([(.059*w,2.687,1.276,.082),(.282*w,2.706,1.231,.117),(.46*w,2.75,1.152,.061)],ink,N(6,4,3)))
        E.add('eyes',*glow(limb([(1.354,2.662,w*.113,.03),(1.345,2.684,w*.235,.049),(1.256,2.723,w*.397,.01)],'#ffd18a',N(6,4,3),up=X)))
    for i,(*_,angle) in enumerate(fan):
        for w in (-1,1):
            k=str(i if w>0 else i+6)
            a,b,c=[E.at[j+k] for j in ('arm','elbow','hand')]
            bronze='#966c50'
            scale=(.87,.94,.98,1.10,1,1.26)[i]
            def link(j,p,v,rows,col):
                n=N(8,6,3)
                m=limb([(*lerp(p,v,t),r*scale) for t,r in rows],col,n,up=X,edge=58)
                if q==1 and col!=gold:
                    # At this distance the shoulders and elbows cover the root cap.
                    m.f=np.vstack((m.f[:-2*n],m.f[-n:]))
                if q==2 and j=='elbow':
                    m.paint(gold,np.r_[np.zeros(3),np.ones(3),0,0])
                E.add(j+k,m)
            link('arm',a,b,[(-.1,.224),(.58,.224),(1.16,.136)] if q==0 else [(-.1,.248),(1.16,.158)],skin)
            link('elbow',b,c,[(-.17,.155),(.18,.192),(.96,.131)] if q==0 else [(-.17,.195),(1,.134)],bronze)
            if q<2:
                link('elbow',b,c,[(.54,.215),(.8,.19)] if q==1 else [(.49,.215),(.85,.18)],gold)
                if q==0: link('elbow',b,c,[(.54,.22),(.72,.214)],ink)
            def hand(part,joint='hand'+k):
                part.v*=scale
                E.add(joint,part.turn('x',w*angle).move(*c),warn=i in (2,3,4))
            grip=i in (0,5)
            if q==0:
                hand(form([(-.085,.106,.13),(.128,.134,.206),(.269,.09,.211)],bronze,n=8))
                for l,(u,h) in enumerate(zip((-.154,-.052,.052,.154),(.532,.574,.518,.448))):
                    curl=grip or (i==1 and l>=2) or (i==4 and l>0)
                    d=u*w
                    y=.32 if curl else h
                    hand(limb([(.02,.17,d,.078),(.053,y-.075,d*1.35,.067),(.149 if curl else .022,y,d*1.45,.045)],bronze,5,up=X,edge=62),'count'+k+str(l) if i==1 and l<2 else 'hand'+k)
            elif q==1 and not grip:
                hand(form([(-.06,.105,.126),(.255,.108,.223)],bronze,n=6))
                for l,d in enumerate((-.155,-.05,.05,.155)):
                    height=(.53,.59,.51,.42)[l]
                    if (i==1 and l>=2) or (i==4 and l>0): height=.35
                    finger=limb([(.025,.19,w*d,.089),(.052,height,w*d*1.6,.057)],bronze,4,up=X)
                    hand(finger,'count'+k+str(l) if i==1 and l<2 else 'hand'+k)
            elif q==2 and not grip:
                # Smallest drawing keeps finger gaps and thumb as a double-sided cutout.
                shape=[(-.11,-.06),(.11,-.06),(.23,.18),(.27,.44),(.2,.48),(.10,.24),(.08,.57),(.015,.59),(-.035,.25),(-.13,.53),(-.22,.5),(-.19,.18),(-.34,.27),(-.34,.13)]
                vertices=[(.105,.18,0)]+[(0,y,w*d) for d,y in shape]
                faces=[(0,l+1,(l+1)%len(shape)+1) for l in range(len(shape))]
                hand(Part(vertices,faces if w<0 else np.array(faces)[:,::-1],bronze,'cloth'))
            else:
                hand(form([(-.06,.105,.126),(.305,.119,.237)],bronze,n=N(8,6,4)))
            if q<2: hand(limb([(.024,.03,-w*.106,.095),(.074,.166,-w*.25,.09),(.126,.264,-w*.28,.051)],bronze,N(6,3,3),up=X))
    E.add('moon',*crescent(E.at['moon'],.65,.16,132,90,X,wide=.46,n=N(16,10,7)))

# The workshop wraps this GLB in the level, so compress its streams before packing.
def compress(path):
    from io_scene_gltf2.io.exp.meshopt import MeshoptEncoder
    ext='EXT_meshopt_compression'
    settings={'gltf_meshopt_extension':ext}
    with open(path,'rb') as src:
        raw=src.read()
    end=20+struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:end])
    packed=bytearray()
    for acc in doc['accessors']:
        view=doc['bufferViews'][acc['bufferView']]
        count=acc['count']
        stride=view['byteLength']//count
        data=np.frombuffer(raw,'u1',view['byteLength'],end+8+view['byteOffset'])
        if acc['type']=='SCALAR':
            mode='TRIANGLES'
            buf,_=MeshoptEncoder.encode_index_buffer(data.view('<u4'),settings)
        else:
            mode='ATTRIBUTES'
            buf,_=MeshoptEncoder.encode_attribute('RAW',data.reshape(count,stride),stride,settings)
        view['buffer']=1
        view['extensions']={ext:dict(buffer=0,byteOffset=len(packed),byteLength=len(buf),
                                     byteStride=stride,count=count,mode=mode)}
        packed.extend(buf)
        packed.extend(bytes(-len(buf)%4))
    doc['buffers'].insert(0,dict(byteLength=len(packed)))
    doc['buffers'][1]['extensions']={ext:dict(fallback=True)}
    doc['extensionsRequired'].append(ext)
    doc['extensionsUsed'].append(ext)
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    with open(path,'wb') as out:
        out.write(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(packed),len(header),b'JSON'))
        out.write(header)
        out.write(struct.pack('<I4s',len(packed),b'BIN\0'))
        out.write(packed)

path='sky-D/sky-D.glb'
E.save(build,path)
compress(path)
