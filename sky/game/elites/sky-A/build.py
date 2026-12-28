import sys; sys.path.insert(0, '.'); from elk import *
# The eagle wears his flight feathers folded like the train of a royal robe.
E = Elite('sky-A', body=('base',0,1.35,0), breast=('body',0,1.56,0),
    head=('breast',0,2.83,.41), jaw=('head',0,2.94,1.06), crest=('head',0,3.43,.42),
    eyeL=('head',.43,3.16,.94), tail=('body',0,1.45,-.45),
    wingL=('breast',.58,2.27,.1), fanL=('wingL',.78,1.93,-.5),
    flashL=('fanL',.78,1.93,-.5),
    legL=('body',.34,1.36,.04), shinL=('legL',.39,.7,-.34), footL=('shinL',.39,.17,.12),
    prize=('breast',0,2.05,.94))
ink, navy, blue, lake = '#17142b','#293059','#405990','#7798c8'
gold, sun, bronze = '#efaf49','#ffe49a','#a65427'
snow, shade, wine = '#fff4df','#baaecb','#8b3151'
X=(1,0,0)

def build(q):
    near,mid=q==0,q<2
    n,m=(14,8,6)[q],(9,5,4)[q]
    add,both=E.add,E.both
    def feather(path,c,thick=.42):
        return blade(path if mid else [path[0],path[len(path)//2],path[-1]],c,thick,X)
    add('breast',form([(1.03,.39,.45,-.24),(1.49,.65,.79,-.12),(2.12,.78,.94,.06),
        (2.43,.68,.77,.13),(2.78,.41,.45,.28)],navy,n).fade(blue,1.35,2.56))
    add('breast',form([(1.85,.56,.64,.26,0,.2),(2.19,.79,.96,.13,0,.13),
        (2.53,.71,.83,.14)],wine,n))
    add('breast',form([(2.26,.46,.54,.31,0,.16),(2.5,.75,.91,.23),
        (2.76,.68,.8,.29),(3.1,.44,.49,.42)],snow,n).fade(shade,2.85,2.19))
    add('head',form([(2.73,.32,.4,.59),(3,.54,.66,.64),(3.29,.5,.61,.68),
        (3.49,.4,.51,.58),(3.57,.22,.33,.51)],snow,n))
    # A heavy brow over a dark, swept socket and a hooked upper bill.
    both('head',feather([(.27,3.15,1.31,.08),(.469,3.124,.921,.217),(.48,3.21,.61,.16),(.38,3.39,.05,.01)],ink,.54))
    both('eyeL',*glow(ball((.535,3.155,.99),(.093,.14,.181),gold,n=m,m=(6,4,3)[q])))
    if mid: both('eyeL',ball((.612,3.155,1.023),(.038,.108,.073),ink,n=m,m=4))
    both('head',feather([(.211,3.21,1.44,.073),(.549,3.265,.995,.113),(.561,3.333,.66,.117),(.41,3.435,-.211,.003)],snow,1))
    bill=limb([(0,3.057,1.02,.261),(0,3.085,1.387,.245),(0,3.02,1.781,.166),
        (0,2.904,1.967,.107),(0,2.646,1.939,.009)],'#d29137',m,1.08,X)
    bill.paint(ink,lambda v:sm(1.76,1.946,v[:,2]))
    add('head',bill,warn=True)
    add('jaw',limb([(0,2.91,1,.19),(0,2.813,1.337,.124),(0,2.883,1.807,.023)],bronze,m,1.47,X))
    if near:
        both('eyeL',*glow(ball((.644,3.19,1.067),.036,snow,n=6,m=4)))
        both('head',ball((.258,3.129,1.392),(.024,.043,.081),bronze,n=8,m=4))
        both('head',feather([(.308,3,1.24,.015),(.51,2.994,.82,.084),(.52,3.071,.419,.101),(.46,3.19,-.162,.002)],snow,.9))
        add('jaw',limb([(0,2.934,1.02,.155),(0,2.909,1.397,.076),(0,2.891,1.795,.029)],ink,7,1.77,X))
    # A scalloped bank of cloud behind the cheek, ending in long white locks.
    if mid:
        for i in range(5 if near else 3):
            a=(i+.5)*np.pi/(5 if near else 3)
            x,y,z=.574*np.sin(a),2.647-.129*np.cos(a),.28+.718*np.cos(a)
            both('breast',ball((x,y,z),(.32,.33,.365),snow,n=9 if near else 6,m=6 if near else 4).fade(shade,y+.119,y-.25))
            if near:
                both('breast',feather([(x,y+.079,z,.16),(1.2*x,y-.109,z+.1,.214),
                    (1.23*x,y-.316,z+.127,.103),(1.15*x,y-.562,z+.01,.009)],snow,.81).fade(shade,y,y-.433))
        both('head',feather([(.281,3.326,.433,.14),(.413,3.244,.06,.198),(.385,3.311,-.364,.002)],snow,.85))
        # The round clasp echoes the sun on Zeus's breast.
        for r,z,c in [(.374,1.057,bronze),(.316,1.136,gold),(.237,1.181,navy),(.186,1.209,blue)]:
            if not near and c in (bronze,navy): continue
            add('breast',form([(z-.115,r,.98*r,2.057),(z,r,r,2.057),(z+.051,.81*r,.81*r,2.057)],c,n,.94,'z'))
        if near:
            for y in (1.71,1.897):
                both('breast',limb([(0,y,1.011,.042),(.49,y+.133,.883,.041),(.735,y+.339,.483,.04),(.774,y+.437,.01,.031)],gold,6))
            # A bolt through the sun.
            add('breast',slab([(-.115,-.29),(.121,.042),(.019,.042),(.126,.287),(-.113,-.043),(-.01,-.043)],
                .029,sun,.005,(0,2.057,1.275)))
    arc=[]
    for a in np.linspace(-2.04,2.04,(18,11,8)[q]):
        arc.append((0,3.969-.475*np.cos(a),.344+.611*np.sin(a)-.11*a*a,.008+.184*np.cos(a*.769)**.63))
    if mid: add('crest',blade(arc,MOON_D,.73,X))
    add('crest',*glow(blade([(x,y,z,r*.84) for x,y,z,r in arc],MOON,1.19,X)))
    if near:
        both('crest',*glow(blade([(.997*r,y-.46*r,z+.39*(z-.399)*r,.101*r) for x,y,z,r in arc[1:-1]],MOON_L,.49,X)))
        # Split, backswept barbs at the roots of the two royal plumes.
        for d in (-1,1):
            both('crest',feather([(.073,3.495,.342,.101),(.151,3.598,.34+d*.385,.085),
                (.104,3.784,.19+d*.642,.056),(.062,4.024,-.115+d*.717,.006)],gold,.72))
    # Six flight feathers and a curved shoulder.
    for i in range(6 if mid else 4):
        u=i/(5 if mid else 3)
        x=.739+.216*u
        y=1.84-1.68*u+.38*u*u
        z=-2.46+2.01*u**1.25
        f=feather([(.655,2.24,.058,.24),(x,1.97-.31*u,-.81+.48*u,.41),
            (x,.54*y+.769,.62*z-.202,.31),(x,y+.033,z,.008)],navy if i%2 else blue,.43)
        if mid:
            # The last cut on each pinion is dipped in gold.
            c=f.v[12:18]
            tip=f.v[18:24].copy()
            root=c+(tip-c)*np.array([.37,.64,.65,.36,.63,.64])[:,None]
            f.v[18:24]=root
            f.v[-1]=root.mean(0)
            cap=grid([root,tip],gold,'cloth',True,True).edges(20)
            f.f=f.f[:-6]
            cap.f=np.vstack([cap.f[:-12],cap.f[-6:]])
            cap.paint(sun,lambda v:v[:,2]<z+.06)
            both('fanL',cap)
            f.paint(lake,np.r_[np.tile([1,0,0,0,0,0],4),0,0])
            if near:
                def shaft(k):
                    a,b=f.v[6*k+1:6*k+3]
                    return (a+b)*.5
                vein=[(*(shaft(j)+[.017,0,0]),w) for j,w in ((1,.029),(2,.04),(3,.016))]
                both('fanL',blade(vein,gold,.52,X))
                both('flashL',*glow(blade([(x+.02,y,z,r*1.83) for x,y,z,r in vein],'#fff4bf',.4,X)))
        if not near:
            # At phone size a raised triangular stripe replaces each shaft.
            start=f.v[7] if mid else f.v[5]
            end=f.v[19] if mid else f.v[9]
            centre=(start+end)*.5+[.145,0,0]
            axis=unit(np.cross(X,end-start))*.08
            points=[start+[.061,0,0],centre+axis,end+[.052,0,0],centre-axis]
            faces=[(0,1,2),(2,3,0),(2,1,0),(0,3,2)]
            both('flashL',*glow(Part(points,faces,'#fff4bf')))
        both('fanL',f)
    both('wingL',feather([(.555,2.21,.49,.225),(.789,2.095,.03,.644),
        (.88,1.984,-.634,.49),(.87,2.21,-1.47,.014)],blue,.54))
    both('wingL',feather([(.74,2.43,.408,.081),(.956,2.51,-.14,.142),(.94,2.34,-.81,.079),
        (.87,2.21,-1.48,.008)],gold,.68))
    if mid:
        # A second tier of shorter, paler coverts.
        for i in range(4 if near else 2):
            u=i/(3 if near else 1)
            both('wingL',feather([(.86,2.26,.322,.161),(1.07,2.195-.34*u,-.138+.38*u,.296),
                (1.071,2.048-.624*u,-.668+.69*u,.214),(.981,2.198-1.071*u,-1.34+.988*u,.009)],
                lake if i%2==0 else blue,.48).fade(blue,2.1,1.04))
        both('wingL',feather([(.867,2.45,.421,.074),(1.103,2.267,.237,.126),
            (1.186,2.024,-.181,.059),(1.104,1.937,-.705,.003)],gold,.56))
    if near:
        both('wingL',feather([(.841,2.46,.372,.03),(1.06,2.48,.022,.091),
            (1.072,2.361,-.407,.077),(.94,2.23,-1.174,.008)],sun,.51))
    for i in range(3 if mid else 1):
        x=.32*i
        f=feather([(.16*x,1.54,-.453,.184),(x,1.06,-1.34,.286),
            (x,.641+i*.22,-1.931,.209),(x,.511+i*.36,-2.564+i*.19,.007)],navy if i!=1 else wine,1)
        f.paint(gold,lambda v:sm(-1.83,-2.191,v[:,2]))
        (both if i else add)('tail',f)
    if near:
        both('legL',feather([(.546,1.39,.246,.109),(.609,1.081,.09,.241),(.479,.59,-.083,.007)],blue,.56))
        both('footL',*glow(feather([(.601,.093,.092,.005),(.629,.137,.29,.069),(.642,.068,.361,.049),(.66,.121,.618,.002)],sun,.5)))
    # A high hock and hooked gold toes.
    both('legL',limb([(.34,1.61,.14,.318),(.367,1.19,.01,.354),(.39,.66,-.34,.169)],navy,m,1,X))
    both('shinL',limb([(.39,.784,-.376,.15),(.39,.28,.05,.105),(.39,.133,.16,.152)],gold,m,1,X))
    both('footL',limb([(.39,.104,-.245,.02),(.39,.159,.113,.154),(.39,.13,.489,.115),
        (.39,.01,.684,.008)],gold,m,1.49,X))
    if mid:
        both('shinL',limb([(.39,.653,-.326,.164),(.39,.576,-.258,.17),(.39,.473,-.134,.144)],bronze,m,1,X))
        for d in (-1,1):
            both('footL',limb([(.39,.159,.113,.132),(.39+d*.134,.156,.32,.115),
                (.39+d*.211,.102,.473,.074)],gold,7 if near else 4,1,X))
    if near:
        both('shinL',limb([(.39,.645,-.32,.169),(.39,.589,-.267,.176)],sun,8,1,X))
        for d in (-1,0,1):
            z=.464 if d else .561
            x=.39+d*.201
            both('footL',limb([(x,.119,z,.078),(x+.027*d,.105,z+.072,.064),
                (x+.051*d,.061,z+.117,.043),(x+.051*d,.012,z+.136,.006)],ink,6,1,X))
        both('footL',limb([(.39,.111,-.051,.095),(.39,.141,-.217,.074),(.39,.02,-.381,.008)],ink,7,1,X))
# The workshop packer keeps buffer views intact. Encode the kit's separate
# attribute streams here so the installed GLB only carries compressed data.
def attributes(raw, stride):
    data = bytearray([0xa0])
    # Each lane stores signed differences, grouped in runs of 16 vertices.
    v = np.frombuffer(raw, np.uint8).reshape(-1, stride)
    diff = np.diff(v, axis=0, prepend=v[:1]).view(np.int8)
    delta = ((diff << 1) ^ (diff >> 7)).view(np.uint8)
    for i in range(0,len(v),256):
        block = delta[i:i+256]
        for lane in block.T:
            groups = np.pad(lane, (0,-len(lane)%16)).reshape(-1,16)
            header = len(data)
            data.extend(bytes((len(groups)+3)//4))
            for j,g in enumerate(groups):
                if not g.any(): continue
                mode = 1 if (g>=3).sum()<4 else 2 if (g>=15).sum()<8 else 3
                data[header+j//4] |= mode << (2*(j%4))
                if mode==3:
                    data.extend(g.tobytes())
                else:
                    limit = 3 if mode==1 else 15
                    values = g.clip(max=limit)
                    packed = np.packbits(np.unpackbits(values).reshape(16,8)[:,-2*mode:])
                    data.extend(packed.tobytes())
                    data.extend(g[g>=limit].tobytes())
    data.extend(bytes(32-stride)+raw[:stride])
    return data

def indices(raw):
    data = bytearray([0xd0])
    last = 0
    for (i,) in struct.iter_unpack('<I',raw):
        d = i-last
        last = i
        code = ((d << 1) ^ (d >> 31)) << 1
        while code>=128:
            data.append(128 | (code & 127))
            code >>= 7
        data.append(code)
    return data+bytes(4)

def compress(path):
    src = open(path,'rb').read()
    end = 20+struct.unpack_from('<I',src,12)[0]
    doc = json.loads(src[20:end])
    ext = 'EXT_meshopt_compression'
    doc['extensionsRequired'].append(ext)
    doc['extensionsUsed'].append(ext)
    buf = bytearray()
    for view,accessor in zip(doc['bufferViews'],doc['accessors']):
        start = end+8+view['byteOffset']
        raw = src[start:start+view['byteLength']]
        ix = view['target']==34963
        stride = len(raw)//accessor['count']
        coded = indices(raw) if ix else attributes(raw,stride)
        view['buffer']=1
        view['extensions']={ext:dict(buffer=0,byteOffset=len(buf),byteLength=len(coded),
            byteStride=stride,count=len(raw)//stride,mode='INDICES' if ix else 'ATTRIBUTES')}
        buf.extend(coded)
        buf.extend(bytes(-len(buf)%4))
    doc['buffers'][0]['extensions']={ext:{'fallback':True}}
    doc['buffers'].insert(0,dict(byteLength=len(buf)))
    meta = json.dumps(doc,separators=(',',':')).encode()
    meta += b' '*(-len(meta)%4)
    header = struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(buf),len(meta),b'JSON')
    with open(path,'wb') as out:
        out.write(header+meta+struct.pack('<I4s',len(buf),b'BIN\0')+buf)

E.save(build,'sky-A/sky-A.glb',under=.24,ao=.3)
compress('sky-A/sky-A.glb')
