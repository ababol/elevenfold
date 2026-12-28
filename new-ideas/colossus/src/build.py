"""Lodestone, in metres. Run from workshop with python3 src/build.py."""
from math import sin, cos, pi, hypot
import json, struct
from pathlib import Path

# Rigid joints, one vertex-coloured primitive per surface on each joint.
model = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])],
             nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[])
data = bytearray()
def add(key, obj):
    model[key].append(obj)
    return len(model[key])-1

def accessor(v):
    start = len(data)
    for p in v:
        data.extend(struct.pack('<3f', *p))
    view = add('bufferViews', dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
    return add('accessors',dict(bufferView=view,componentType=5126,count=len(v),type='VEC3',
                                min=list(map(min,zip(*v))),max=list(map(max,zip(*v)))))

nodes, surfaces, bags = {}, {}, {}
def joint(name, at=(0,0,0), parent=None):
    global current
    current = name
    here = model['scenes'][0]['nodes']
    rel = at
    if parent:
        i, origin = nodes[parent]
        here = model['nodes'][i].setdefault('children',[])
        rel = [a-b for a,b in zip(at,origin)]
    index = add('nodes',dict(name=name,translation=rel))
    nodes[name] = index, at
    here.append(index)
    bags[name] = {}

def enamel(p, rgb, kind):
    # Painted occlusion in the rebates. Warm porcelain rolls into a
    # lavender reflected shade along the inside of the casting.
    x,y,z = p
    if kind.startswith('glow'): return rgb
    u = abs(x)-R
    bevel = min(1,max(.25,z*.68+.2))
    brightness = .56+.44*bevel
    if current.startswith('arch'):
        radius = hypot(x,y-H)
        if z<=1.45 and y<9.0:
            brightness *= .38+.74*min(1,max(0,(radius-2.6)/1.82))
            brightness *= .59+.41*min(1,hypot(u,y-H)/2.3)
        else:
            brightness *= .87
    if current.startswith('eye'):
        brightness *= .71+.34*(y-9.05)/1.34+.16*(1-abs(x)/2.4)
    if current.startswith('pole'):
        brightness *= (.61+.34*(1-u*.48))
        if y<=3.31:
            brightness *= .61+.45*sin(max(0,(y-.25)/3.18)*pi)
        if 3.8<y<5.7: brightness *= .7
    if current.startswith('lid'): brightness *= .74+.26*(y-4)/1.76
    if kind=='gilt':
        brightness = (.93+.32*sin(x*2+y*2.35))*(.88+.12*bevel)
    elif kind=='porcelain':
        brightness *= .92+.12*cos(3*u+y)
        # Pearl highlights run across the domed glaze. A cool edge is
        # reflected from the water, with a warmer light over the crest.
        line = abs(x)+.42*y
        shine = .24*max(0,1-abs(sin(line*1.37)) * 3)**2
        rgb = [v+shine*f for v,f in zip(rgb,[.64,.86,1])]
    elif current.startswith('pole') and .58<y<3.28:
        brightness *= .70+.27*sin((y-.5)*1.12)
        reflection = max(0,1-abs(x-(R if x>0 else -R)+.68-.077*y)*4.3)
        rgb = [v+reflection*.072 for v in rgb]
    return [v*max(.20,brightness)**power for v,power in zip(rgb,[1.35,1.14,.79])]

def face(c,*points):
    kind = {'*':'glow','+':'gilt'}.get(c[0],'paint')
    if c in ('ecd7b2','e4caa2','cfb58f'): kind='porcelain'
    if c in ('cc574f','49afa9'): kind='malachite'
    rgb = [(v/255)**2.2 for v in bytes.fromhex(c[-6:])]
    if kind=='glow':
        kind += c[-6:]
        if kind not in surfaces:
            surfaces[kind] = add('materials',dict(name=kind,pbrMetallicRoughness=dict(baseColorFactor=[*rgb,1])))
    elif kind not in surfaces:
        surfaces[kind] = add('materials',dict(name=kind))
    vertices,normals,colors = bags[current].setdefault(kind,([],[],[]))
    for j in range(2,len(points)):
        a,b,d = points[0],points[j-1],points[j]
        x,y,z = [p-q for p,q in zip(b,a)]
        u,v,w = [p-q for p,q in zip(d,a)]
        n = y*w-z*v,z*u-x*w,x*v-y*u
        if hypot(*n)<1e-8: continue
        for p in (a,b,d):
            vertices.append([a-b for a,b in zip(p,nodes[current][1])])
            normals.append([i/hypot(*n) for i in n])
            colors.append(enamel(p,rgb,kind))

def smooth_normals(vertices,normals):
    groups = {}
    for i,point in enumerate(vertices):
        groups.setdefault(tuple(point),[]).append(i)
    for indices in groups.values():
        incident = [normals[i] for i in indices]
        for i in indices:
            close = [n for n in incident if sum(a*b for a,b in zip(n,normals[i]))>.92]
            avg = list(map(sum,zip(*close)))
            normals[i] = [v/hypot(*avg) for v in avg]

def save():
    count = 0
    for name,pieces in bags.items():
        # Mirrored assemblies use identical pinions and eye lenses.
        shared = {'gearR':'gearL','gazeR':'gazeL','wheel2':'wheel1'}.get(name)
        if shared:
            model['nodes'][nodes[name][0]]['mesh'] = model['nodes'][nodes[shared][0]]['mesh']
            count += sum(len(v)//3 for v,n,c in pieces.values())
            continue
        prim = []
        for kind,(v,n,c) in pieces.items():
            if kind in ('malachite','porcelain'):
                smooth_normals(v,n)
            attrs = dict(POSITION=accessor(v),NORMAL=accessor(n),COLOR_0=accessor(c))
            prim.append(dict(attributes=attrs, material=surfaces[kind]))
            count += len(v)//3
        if prim:
            model['nodes'][nodes[name][0]]['mesh'] = add('meshes',dict(primitives=prim))
    model['buffers'] = [dict(byteLength=len(data))]
    js = json.dumps(model).encode()
    js += b' '*(-len(js)%4)
    header = struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(data),len(js),b'JSON')
    Path('repo/levels/09/aurora/lodestone.glb').write_bytes(header+js+struct.pack('<I4s',len(data),b'BIN\0')+data)
    print(count,'triangles',len(nodes),'nodes',len(model['meshes']),'meshes')

def skin(rows,c,ends=True):
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        for j in range(len(a)):
            face(c if type(c)==str else c[i],a[j-1],a[j],b[j],b[j-1])
    if ends:
        face(c[0] if type(c)!=str else c,*reversed(rows[0]))
        face(c[-1] if type(c)!=str else c,*rows[-1])

def octagon(w,h,r):
    return [(w-r,h),(-w+r,h),(-w,h-r),(-w,-h+r),(-w+r,-h),(w-r,-h),(w,-h+r),(w,h-r)]
def oval(w,h,n=24):
    return [(w*cos(i*2*pi/n),h*sin(i*2*pi/n)) for i in range(n)]
def medal(x,y,z,poly,d,b,c):
    skin([[(x+i*k,y+j*k,z+a) for i,j in poly] for a,k in [(-d,1-b),(-d*.7,1),(d*.6,1),(d,1-b)]],c)

R,H = 3.6,5.6
cream, coral, mint = 'ecd7b2','cc574f','49afa9'
gold, green, ink, iron = '+bc874a','17443f','102730','51606a'

def gem():
    joint('gem',(0,4,0))
    # A long step cut. Alternate crown facets give a sharp break between
    # the honey-coloured girdle and the light trapped under the table.
    def tier(w,h,z,turn=0):
        return [(w*sin(i*pi/4+turn),4+h*cos(i*pi/4+turn),z) for i in range(8)]
    tiers = [tier(.52,.74,-.88),tier(1.28,1.71,-.18),tier(1.28,1.71,.12),
             tier(.91,1.21,.69,pi/8),tier(.50,.75,.93)]
    skin([row[::-1] for row in tiers[:3]],['*ae5906','*a45403'],False)
    for i in range(8):
        back,base,a,b,d = tiers
        face('*ce7707',back[i],back[i-1],(0,4,-1.02))
        face(('*ffcb0b','*e88504','*bd6904','*f8ac02')[i%4],a[i-1],a[i],b[i-1])
        face(('*ffad00','*ffdb53','*ffb00a','*a35002')[i%4],a[i],b[i],b[i-1])
        face(('*ffda42','*ffb60c','*ffcd19')[i%3],b[i-1],b[i],d[i])
        face(('*ffed64','*ffca10','*ffda39')[i%3],b[i-1],d[i],d[i-1])
        face('*fffab0' if i in (0,1,7) else '*ffe44b',d[i],d[i-1],(0,4,1.02))
    

def wheel(i):
    joint('wheel'+str(i))
    r = 1.94 if not i else 1.36
    poly = []
    for tooth in range(12):
        for delta,scale in [(-.5,.84),(-.31,.84),(-.215,1),(.215,1),(.31,.84)]:
            angle = (tooth+delta)*pi/6
            poly.append((cos(angle)*r*scale,sin(angle)*r*scale))
    medal(0,0,0,poly,.5,.055,['+996537','25455b','+d89950'])
    for k,(w,z,col) in enumerate([(.79,.43,'+d2a261'),(.7,.47,ink),(.51,.5,'537789'),(.31,.57,'+cf8e43'),(.2,.62,ink)]):
        medal(0,0,z,oval(w*r,w*r,24 if k<3 else 8),.12,.09,col)
    for j in range(6):
        a = j*pi/3
        medal(.605*r*cos(a),.605*r*sin(a),.58,oval(.13,.13,8),.06,.22,'+cb9c62')

def rivet(x,y,z,r=.103):
    medal(x,y,z,oval(r*1.21,r*1.21,10),r*.32,.23,'634732')
    medal(x,y,z+.035,oval(r,r,10),r*.71,.32,'+d7a663')

def bearing(s,k):
    # Recessed bed and dark backing. The casting stays still around the pinion.
    x = s*R
    medal(x,H,1.35,oval(1.17,1.17,32),.183,.075,[ink,'+916644',ink])
    joint('gear'+k,(x,H,1.53),'arch'+k)
    medal(x,H,1.166,oval(1.09,1.09,24),.303,.071,[ink,'+815631',ink])
    teeth = []
    for i in range(10):
        for d,r in [(-.5,.81),(-.29,.81),(-.21,1.045),(.21,1.045),(.29,.81)]:
            a = (i+d)*pi/5
            teeth.append((r*cos(a),r*sin(a)))
    medal(x,H,1.53,teeth,.109,.055,['+78472d','+ad7138','+b58550'])
    medal(x,H,1.63,oval(.691,.691),.067,.105,['+d4b377','+9c6a37',green])
    for i in range(5):
        a = i*2*pi/5+.32
        medal(x+.469*cos(a),H+.469*sin(a),1.69,
              [(u*cos(a)-v*sin(a),v*cos(a)+u*sin(a)) for u,v in octagon(.21,.081,.035)],
              .041,.12,'+ac783e')
    medal(x,H,1.74,oval(.378,.378,16),.1,.18,['+ad8037','+e0b366','+8f592e'])
    medal(x,H,1.84,oval(.242,.242,6),.085,.22,['38444a','+9a8061','+dbba87'])

def arch(s,k):
    joint('arch'+k,(0,H,0))
    def band(start,end,w,d,lip,c):
        # Curved, chamfered tiles. Offset the grooves around the perimeter
        # on the very same radius so the gold follows the glaze.
        def point(theta,i,z):
            a = theta+i*.031*min(1,theta*3,(pi/2-theta)*4)
            return s*(R+i)*sin(a),H+(R+i)*cos(a),z
        def row(theta,shrink):
            section = octagon(w-shrink,d-shrink,.42-shrink*.57)
            return [point(theta,i,z) for i,z in section[::s]]
        a,b=start+lip/4,end-lip/4
        skin([row(start,lip)]+[row(a+(b-a)*i/10,0) for i in range(11)]+[row(end,lip)],c)
        if not lip: return
        a,b=a+.036,b-.036
        span=w-.59
        def frame(shrink):
            outline=[]
            for side in [1,-1]:
                for i in range(11):
                    t=i/10 if side==1 else 1-i/10
                    outline.append(point(a+shrink/4+(b-a-shrink/2)*t,side*(span-shrink),d+.012))
            return outline[::s]
        skin([frame(0),frame(.063)],'+b68a51',False)
        # Worn highlights on the outer rolled edge, polished by contact.
        for t,length in ((.22,.13),(.39,.052)):
            angle=a+t*(b-a)
            finish=angle+length*(b-a)
            face('+e4bf83',point(angle,w-.421,d+.008),
                 point(finish,w-.424,d+.008),point(angle+.014,w-.506,d+.008))
        if start<.9:
            for i in [-1,1]:
                rivet(*point((a+b)/2,i*(span-.26),d+.02))
    band(0,pi/2,1.24,1.19,0,green)
    band(.535,.975,1.51,1.42,.155,cream)
    band(1.037,1.539,1.43,1.31,.14,'e4caa2')

    # A continuous straight lintel. Its two closed end faces meet at x=0.
    def ridge(profile,c):
        rows=[]
        for i in range(13):
            u=i/12
            rows.append([(s*x*u,y-drop*u**4,z-.23*u*u)
                          for x,y,z,drop in profile[::-s]])
        skin(rows,c)
    ridge([(1.49,8.29,1.18,.07),(1.85,8.5,1.53,.1),(2.01,9.79,1.49,.18),
           (2.03,9.94,-1.23,.25),(1.59,8.29,-1.22,.05)],'0b2932')
    ridge([(1.14,7.99,1.16,.0),(1.36,8.22,1.54,.02),(1.74,8.47,1.73,.02),
           (1.84,8.57,1.61,.0),(1.81,8.55,.97,.0),(1.13,7.99,.91,.0)],'cfb58f')
    ridge([(1.71,8.41,1.71,0),(1.75,8.48,1.75,0),(1.75,8.49,1.67,0)],gold)
    # The section is capped all the way through, including the back of the visor.
    def seal(y,top,z):
        def loop(offset,factor):
            return [(s*offset,y+(top-y)*(.5+v*factor),u*factor)
                    for u,v in octagon(z,.5,.16)[::s]]
        skin([loop(.012,1),loop(-.006,.95),loop(-.021,.76),loop(-.04,.66)],
             [ink,gold,'*68a89f'])
    seal(8.13,9.39,1.48)
    bearing(s,k)
    joint('eye'+k,(s*.75,H+3.54,1.5),'arch'+k)
    ridge([(1.81,9.19,1.17,0),(1.96,9.19,1.79,0),(2.15,9.37,1.97,0),
           (2.23,9.78,1.88,.08),(2.24,10.22,1.54,.28),(2.14,10.69,1.04,.46),
           (2.14,10.69,-1.08,.46),(2.02,10.33,-1.34,.37),(1.78,9.16,-1.24,0)],cream)
    ridge([(2.12,9.44,1.975,0),(2.13,9.51,1.967,.01),(2.12,9.50,1.89,0)],'+c08c4b')
    ridge([(2.09,10.18,1.598,.255),(2.08,10.25,1.551,.27),(2.08,10.25,1.38,.26)],gold)
    rivet(1.71*s,9.76,1.726,.114)
    seal(9.26,10.47,1.21)
    joint('gaze'+k,(s*.88,8.906,1.65),'arch'+k)
    # A long lens with a thin brighter turquoise centre.
    for w,h,z,col in [(.586,.164,1.64,'*3fb7ae'),(.406,.116,1.682,'*97eee2')]:
        medal(s*.88,8.906,z,[(x,y*(1-.39*abs(x/w))) for x,y in oval(w,h,16)],.034,.23,col)

def pole(s,k,color):
    joint('pole'+k,(R*s,H,0),'arch'+k)
    def cuff(c,*profile):
        def section(y,w,d,r):
            outline = octagon(w,d,r)
            if c==color:
                # The broad face is slightly barrelled, like fired enamel.
                outline[1:1]=[((w-r)*cos(i*pi/12),d+.106*sin(i*pi/12)**2) for i in range(1,12)]
            return [(s*R+x,y,z) for x,z in reversed(outline)]
        skin([section(*row) for row in profile],c)
    cuff(green,(3.18,1.39,1.24,.32),(5.76,1.35,1.21,.32))
    cuff(cream,(3.73,1.37,1.23,.33),(3.92,1.55,1.41,.4),(5.28,1.42,1.34,.4),(5.48,1.31,1.24,.3))
    cuff(gold,(3.51,1.59,1.46,.38),(3.63,1.59,1.46,.38))
    cuff(ink,(3.14,1.55,1.43,.34),(3.36,1.63,1.5,.4),(3.55,1.59,1.46,.38))
    cuff(color,(.48,1.55,1.39,.31),(.74,1.69,1.59,.41),(1.41,1.67,1.59,.41),
         (2.59,1.61,1.54,.4),(3.07,1.61,1.53,.39),(3.27,1.5,1.41,.31))
    cuff('+b5864d',(.43,1.612,1.47,.37),(.5,1.603,1.46,.37))
    cuff('+b5864d',(3.99,1.552,1.44,.41),(4.05,1.548,1.44,.41))
    for side in (-1,1):
        rivet(s*R+side*.916,4.282,1.419)
    cuff(['797d77',iron,'29393b','1a3033'],(.005,1.31,1.18,.32),(.17,1.57,1.43,.34),
         (.43,1.6,1.46,.37),(.53,1.57,1.45,.36),(.58,1.48,1.35,.35))

def shield(s,k):
    joint('lid'+k,(0,4,0))
    # Two domed half shells. The brass rail steps up to the enamel,
    # leaving a deep, uninterrupted vertical parting line.
    def ring(r,z):
        return [(s*(.038+1.6*r*cos(a)),4+1.78*r*sin(a),z)
                for i in range(-10,11) for a in [i*pi/20]][::s]
    skin([ring(.93,.73),ring(1,.92),ring(.99,1.08),ring(.91,1.18),
          ring(.86,1.17),ring(.83,1.26),ring(.73,1.36),ring(.62,1.43),
          ring(.58,1.46),ring(.4,1.54),ring(.17,1.58)],
         [ink,'+916639','+d3a25c',ink,'+a17b49','21554f','245f58',
          '+c99a5c','24605b','205650'],False)
    face('23514c',*ring(.17,1.58))
    # Raised meeting edges follow the shell from top to bottom.
    rows=[]
    for i in range(21):
        a = (i-10)*pi/20
        rows.append([(s*(x+.138),4+1.68*sin(a),1.11+.505*cos(a)+z)
                     for x,z in octagon(.091,.059,.03)[::-s]])
    skin(rows,'+b3854e')
    rivet(1.16*s,4,1.373,.117)

for s,k,color in [(-1,'L',coral),(1,'R',mint)]:
    arch(s,k)
    pole(s,k,color)
    shield(s,k)
gem()
for i in range(3): wheel(i)
save()
