import sys; sys.path.insert(0, '.'); from elk import *
# Brontes carries the forge on his shoulders.
E = Elite('sky-B', body=('base',0,1.42,0), chest=('body',0,1.65,0),
    head=('chest',0,3.38,.55), eye=('head',0,3.59,1.02), pupil=('eye',0,3.59,1.26),
    beard=('head',0,3.24,1.01), apron=('body',0,1.65,.59),
    socketL=('chest',1.07,2.77,0), armL=('socketL',1.07,2.77,0), elbowL=('armL',1.22,1.96,-.31), handL=('elbowL',1.17,1.68,.58),
    legL=('body',.46,1.34,0), kneeL=('legL',.49,.81,.39), bootL=('kneeL',.5,.22,0),
    forge=('base',0,2.32,-1.34), prize=('body',0,1.89,.57))
gold, honey, navy, steel = '#c5904a','#ffdf94','#222043','#585683'
skin, heat, wine, hide = '#b67155','#733841','#8b2341','#572338'
smoke, cloud, ink = '#56475e','#d1c4bc','#21172d'
side = (1,0,0)

def build(q):
    near, mid = q==0, q<2
    n,m = (14,9,5)[q], (10,6,4)[q]
    add,both = E.add,E.both
    def orb(at,r,c):
        return ball(at,r,c,n=n,m=(7,4,3)[q]).edges(62)
    def block(j,at,size,c,b=.05):
        add(j,box(size,c,b,at))
    add('body',form([(1.02,.64,.5),(1.39,.86,.61),(1.84,.77,.62)],wine,n))
    # The shoulders slope up to the neck. The bib yields to the paunch.
    add('chest',form([(1.57,.79,.64),(2.21,1,.82,.075),(2.87,1.33,.873),
        (3.17,1.14,.706,-.06),(3.46,.63,.54,.04)],skin,n,edge=54).fade(heat,2.8,1.95).fade('#ebbb96',3.09,3.54))
    add('body',form([(1.49,.86,.65),(1.85,.85,.67)],navy,n))
    add('apron',form([(.704,.458,.101,.79),(.856,.684,.159,.713),(1.64,.718,.18,.55)],hide,m,.52).fade(wine,1.56,.7))
    both('legL',limb([(.46,1.47,0,.445),(.49,.74,.39,.328)],navy,m,up=side))
    both('kneeL',limb([(.49,.835,.398,.303),(.5,.31,.069,.254)],'#503039',m,up=side))
    shoe=[(0,.35,.504,.124,.5),(.17,.37,.53,.127,.5),(.315,.331,.478,.104,.5),(.489,.275,.25,0,.5)]
    both('bootL',form(shoe if mid else shoe[::2],navy,m,.58).fade(ink,.18,0))
    upper=[(1,3.31,.148,.228),(1.047,3.182,.13,.481),(1.09,2.94,.075,.594),
           (1.134,2.677,-.035,.565),(1.176,2.387,-.15,.501),(1.221,1.978,-.315,.338),(1.239,1.805,-.381,.21)]
    both('armL',limb(upper if near else upper[::2] if mid else [upper[1],upper[3],upper[-1]],skin,m,up=side,edge=56)
         .fade(heat,2.61,1.89).fade('#f1c79f',2.93,3.4))
    lower=[(1.22,2.02,-.511,.233),(1.22,1.953,-.365,.355),(1.23,1.88,-.134,.452),
           (1.197,1.775,.154,.402),(1.17,1.682,.496,.274)]
    both('elbowL',limb(lower if near else lower[::2],skin,m,up=side,edge=52).fade('#432836',1.993,1.529))
    palm=[(.244,.2,.208,1.68,1.17),(.391,.292,.302,1.68,1.17),(.741,.301,.325,1.68,1.17),(.873,.202,.24,1.68,1.17)]
    both('handL',form(palm if mid else palm[::2],heat,m,.72,'z',56).fade('#492639',1.85,1.38))
    # Anvil. The horn points away from the head on his back.
    def iron(y,z,w,h,d,c):
        block('forge',(0,2.32+y,-1.34+z),(w,h,d),c)
    iron(.105,0,.99,.21,1.21,navy)
    add('forge',form([(2.49,.44,.55,-1.34),(2.79,.31,.3,-1.34),(3.17,.41,.61,-1.34)],steel,8,.35))
    iron(.93,0,.94,.33,1.39,navy)
    add('forge',form([(-2.56,.028,.028,3.4),(-2.04,.36,.19,3.24),(-1.91,.37,.19,3.24)],steel,m,.75,'z'))
    iron(1.1,0,.97,.09,1.45,gold)
    # Hammer, haft and moon.
    add('handL',limb([(1.17,1.68,.04,.113),(1.17,1.68,1.98,.139)],hide,m,up=side))
    block('handL',(1.17,1.68,1.85),(.76,1.13,1.06),navy,.125)
    for y in (1.14,2.22):
        block('handL',(1.17,y,1.85),(.84,.16,1.16),gold)
    for sign in [-1,1]:
        add('handL',*crescent((1.17+sign*.395,1.735,1.85),.56,.096,90,90,(sign,0,0),wide=.52,n=(15,10,7)[q]))
    # A single eye set in the forehead. Wide lid, coal pupil, hot iris.
    skull=[(2.932,.49,.42,.55),(3.25,.693,.623,.578),(3.58,.743,.64,.534),
           (3.865,.712,.642,.506),(4.113,.58,.506,.46),(4.2,.281,.284,.45)]
    add('head',form(skull if mid else skull[::2],skin,n,edge=62)
        .fade(heat,3.8,3.36).fade('#edbd90',3.907,4.259))
    add('eye',orb((0,3.574,1.044),(.532,.311,.336),'#ffdf95').fade('#ff792c',3.508,3.8).shine(1))
    add('pupil',orb((0,3.523,1.282),(.191,.211,.148),ink))
    add('beard',form([(2.3,.141,.15,1.206),(2.83,.572,.424,1.07),(3.288,.612,.405,.902)],cloud,n).fade(smoke,3.22,2.4))
    both('head',blade([(.0,3.744,1.275,.137),(.29,3.789,1.224,.168),(.592,3.875,.981,.156),(.712,3.928,.531,.017)],heat,.93))
    if mid:
        both('head',orb((.713,3.452,.46),(.12,.21,.159),skin))
        add('pupil',*glow(ball((.082,3.608,1.419),.049,'#fffacd',n=6,m=4)))
        add('head',orb((0,3.258,1.282),(.233,.161,.2),skin))
        both('elbowL',limb([(1.17,1.77,.101,.43),(1.17,1.701,.367,.364)],navy,m,up=side))
        # Thick ash curls flare out at the jaw and taper into smoke.
        for j in range(3 if near else 2):
            x=.138+.205*j
            z=1.335-.125*j
            y=2.27+.166*j
            path=[(x,3.206,z-.203,.191),(x+.054,2.988,z,.241),(x+.022,y+.321,z+.147,.209),
                  (x-.104,y+.082,z+.105,.121),(x-.184,y,z-.087,.014)]
            both('beard',limb(path if near else path[::2],cloud,8 if near else 5,up=side,edge=55).fade(smoke,3.149,y))
        add('chest',form([(1.699,.833,.713),(1.933,.973,.83,.089),(2.19,1.025,.855,.071),(2.602,1.175,.857,.037)],hide,n,edge=57).fade('#914349',1.72,2.63))
    if q==1:
        both('handL',limb([(.99,1.83,.56,.14),(1.113,1.846,.906,.132)],skin,6))
    if mid:
        # Pale edges on the striking faces and a folded bronze cuff.
        for y in (1.193,2.167):
            block('handL',(1.17,y,1.85),(.848,.04,1.17),honey,.014)
        both('elbowL',limb([(1.188,1.745,.244,.422),(1.174,1.712,.361,.396)],gold,m,up=side))
        both('kneeL',limb([(.49,.673,.302,.35),(.49,.792,.376,.361)],gold,m,up=side))
        for i in range(3):
            z=-.21+i*.25
            both('body',blade([(.85,1.28,z+.04,.001),(.897,1.581,z-.066,.066),(.923,1.58,z+.05,.06),(.934,1.902,z-.024,.036)],gold,.56,side))
            if near:
                both('body',limb([(.926,1.821,z-.02,.088),(.93,1.925,z-.026,.086)],honey,6))
    if near:
        # A wave of ash coils back from the temples and breaks into the beard.
        both('head',limb([(.568,3.56,.227,.169),(.666,3.679,.364,.169),
             (.734,3.642,.547,.128),(.738,3.533,.558,.077),(.746,3.541,.431,.031)],cloud,8,up=side,edge=54).fade(smoke,3.748,3.391))
        for i in range(2):
            x=.24+i*.27
            y=2.754+i*.103
            z=1.555-i*.17
            both('beard',limb([(x-.04,y+.343,z-.29,.148),(x+.046,y+.171,z-.042,.127),
                 (x,y,z,.114),(x-.076,y-.045,z-.041,.076),(x-.115,y+.035,z-.133,.026)],cloud,7,up=side,edge=57).fade(smoke,y+.253,y-.221))
        both('head',torus((.795,3.241,.503),.107,.032,gold,axis='x',n=10,m=5))
        both('head',blade([(0,3.714,1.345,.068),(.28,3.764,1.32,.08),(.543,3.842,1.137,.077),(.729,3.96,.821,.01)],ink,.776))
        both('head',blade([(0,3.356,1.211,.022),(.282,3.388,1.207,.052),(.49,3.53,1.132,.053),(.606,3.752,1.022,.03)],heat,.72))
        both('head',blade([(.662,3.584,.809,.116),(.67,3.203,.797,.19),(.639,2.981,.975,.24),(.606,2.69,1.116,.01)],cloud,.67,side).fade(smoke,3.44,2.68))
        both('head',blade([(.189,3.591,.051,.157),(.36,3.702,.013,.235),(.497,3.489,-.113,.204),(.625,3.318,-.426,.023)],cloud,.9,side).fade(smoke,3.701,3.32))
        both('beard',blade([(.012,3.141,1.343,.12),(.199,3.112,1.436,.136),(.425,3.059,1.345,.104),(.733,3.117,1.132,.009)],cloud,.844,edge_col=smoke))
        # Leather braces run from the bib to the anvil.
        both('chest',blade([(.52,2.44,.727,.138),(.695,2.944,.678,.127),(.682,3.189,.251,.131),(.59,3.127,-.494,.136),(.49,2.581,-.721,.133)],hide,.28,(1,0,1)))
        add('body',form([(1.725,.894,.688),(1.857,.866,.674)],gold,n))
        block('body',(0,1.64,.702),(.48,.384,.104),gold)
        block('body',(0,1.64,.754),(.31,.214,.086),navy)
        # Upper arm torcs, finger grooves, calf wraps and hammer collars.
        both('armL',limb([(1.183,2.221,-.22,.462),(1.17,2.308,-.185,.5)],gold,10,up=side))
        both('elbowL',limb([(1.194,1.789,.087,.445),(1.187,1.759,.167,.436)],gold,m,up=side))
        both('handL',limb([(.988,1.879,.594,.157),(.977,1.91,.774,.148),(1.079,1.818,.919,.117),(1.219,1.785,.89,.087)],skin,8,up=side).fade(heat,1.89,1.78))
        for i in range(4):
            z=.855-i*.184
            both('handL',limb([(1.314,1.791,z,.12),(1.454,1.641,z,.111),(1.324,1.401,z,.103),(1.143,1.405,z,.09)],skin,7).fade('#482437',1.834,1.425))
        for z,r in [(.038,.177),(1.178,.205),(1.29,.257)]:
            add('handL',limb([(1.17,1.68,z-.063,r*.886),(1.17,1.68,z+.063,r)],gold,m,up=side))
        iron(.228,0,.888,.081,1.09,gold)
        iron(.806,0,.934,.052,1.345,gold)

E.save(build,'sky-B/sky-B.glb')

# Keep the kit's joint table and exact vertex bytes, compress each stream in Blender.
def compress(path):
    from io_scene_gltf2.io.exp.meshopt import MeshoptEncoder
    ext = 'EXT_meshopt_compression'
    settings = {'gltf_meshopt_extension':ext}
    raw = open(path,'rb').read()
    end = 20 + struct.unpack_from('<I',raw,12)[0]
    doc = json.loads(raw[20:end])
    packed = bytearray()
    for acc in doc['accessors']:
        view = doc['bufferViews'][acc['bufferView']]
        count = acc['count']
        stride = view['byteLength']//count
        data = np.frombuffer(raw,'u1',view['byteLength'],end+8+view['byteOffset'])
        if acc['type']=='SCALAR':
            mode = 'TRIANGLES'
            buf,_ = MeshoptEncoder.encode_index_buffer(data.view('<u4'),settings)
        else:
            mode = 'ATTRIBUTES'
            buf,_ = MeshoptEncoder.encode_attribute('RAW',data.reshape(count,stride),stride,settings)
        view['buffer'] = 1
        view['extensions'] = {ext:dict(buffer=0,byteOffset=len(packed),byteLength=len(buf),
                                       byteStride=stride,count=count,mode=mode)}
        packed.extend(buf)
        packed.extend(bytes(-len(buf)%4))
    doc['buffers'].insert(0,dict(byteLength=len(packed)))
    doc['buffers'][1]['extensions'] = {ext:dict(fallback=True)}
    doc['extensionsRequired'].append(ext)
    doc['extensionsUsed'].append(ext)
    header = json.dumps(doc,separators=(',',':')).encode()
    header += b' '*(-len(header)%4)
    with open(path,'wb') as f:
        f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(packed),len(header),b'JSON'))
        f.write(header)
        f.write(struct.pack('<I4s',len(packed),b'BIN\0'))
        f.write(packed)

compress('sky-B/sky-B.glb')
