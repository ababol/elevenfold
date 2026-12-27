"""Fiddlehead. Dimensions in millimetres until binding."""
from pk import *

WALNUT = '#3e3938'
BOARD = '#736257'
ASH = '#bca887'
RIM = '#5a4236'
BRASS = '#b18e57'
PLUM = '#604059'
HIDE = '#fff3d8'

q = Prop(strum=('base', 0, 0, .02), fretB=('base', 0, .19, 0), fretA=('base', 0, .35, 0),
         **{f'string{i+1}': ('base', -.0135+i*.009, .17, .016) for i in range(4)})


def add(*parts):
    for p in parts:
        q.add(p.scale(.001))


def flat_ends(p, n):
    """Triangulate the two convex end caps without centre vertices."""
    end = len(p.v)-2-n
    caps = [(0,i+1,i) for i in range(1,n-1)]
    caps += [(end,end+i,end+i+1) for i in range(1,n-1)]
    p.f = np.vstack((p.f[:-2*n],caps))
    p.v, p.c = p.v[:-2], p.c[:-2]
    return p


def drum():
    # Continuous cross section from the centre of the resonator to the skin.
    angles = np.arange(32)*pi/16

    def row(r, z):
        return np.c_[r*np.cos(angles), r*np.sin(angles), z+angles*0]

    def strip(profile, col, mat='cloth'):
        return grid([row(*s) for s in profile], col, mat, True).edges(36)

    def disk(r, z, col, back=False):
        f = [(32, i, (i+1)%32) for i in range(32)]
        return Part([*row(r, z), (0, 0, z)], np.array(f)[:, ::-1] if back else f, col)

    # Eight fluted panels. The two sides of each rib share a raised crest.
    bowl = strip([(18,-62), (76,-56), (113,-46), (125,-38)], '#826454')
    for j in range(32):
        a = angles[j]
        if j%4 == 0:
            bowl.v[32+j,2] -= 5
            bowl.v[64+j,2] -= 4
            bowl.c[j::32] = hexc('#b4a184')
        if j%2:
            a += (-1 if j%4 == 1 else 1)*.134
            for k,r in [(32,76),(64,113)]:
                bowl.v[k+j,:2] = [r*cos(a),r*sin(a)]
            bowl.c[j::32] = hexc('#654d42')
    skin = disk(98,0,HIDE)
    skin.c[-1] = hexc('#ecd1ad')
    # Match the back edge to the rolled lip. Keep the carved ribs' normals.
    corner = bowl.f.ravel()
    bowl = bowl.on('base').split()
    # Carry the smooth bevel through the last row of the flutes.
    for j in range(64,96):
        on_lip = corner == j
        bowl.n[on_lip] = unit(bowl.n[on_lip].sum(0))
    edge = bowl.v[:,2] == -38
    bowl.n[edge] = unit(bowl.v[edge]*[1,1,0] + [0,0,-125])

    add(disk(13, -65, BRASS, True),
        strip([(13,-65), (18,-62)], BRASS, 'metal'),
        bowl, *tension_ring(),
        strip([(111,0), (100,0)], HIDE),
        strip([(100,0), (98,0)], '#ae7882', 'line'), skin)


def tension_ring():
    # A single surface. Each hook replaces a narrow strip of the hoop.
    # Rows run from back to front. Radius, depth, normal tilt, half seat width.
    rim = [(125,-38,-45,0), (127.5,-35,-16,6.6), (127.5,-31,2,8.1),
           (127.5,-29,-3,7.6), (129,-11,-7,7), (130,-7,-6,7.6),
           (130,-3,10,9.5), (127.5,-.4,78,9.6), (116,-.4,90,6.5), (111,0,90,0)]
    # The crown is a shallow arch. The outer two rails roll into the seat.
    crown = [(125,-38,-45,0), (130.5,-36,-60,3.2), (133,-33,-19,4.2),
             (132.6,-29,3,3.5), (133.4,-11,-2,3.1), (135,-7,-5,4.1),
             (134,1.3,46,5.8), (120,3.2,99,5.4)]
    v, normals, faces, colours = [], [], [], []
    indices = {}

    def point(pos, normal):
        key = tuple(np.round(pos,7))
        if key not in indices:
            indices[key] = len(v)
            v.append(pos)
            normals.append(normal)
        return indices[key]

    def panel(a,b,c,d,colour):
        for tri in [(a,b,c),(a,c,d)]:
            if len(set(tri)) == 3:
                faces.append(tri)
                colours.append(colour)

    for i in range(8):
        phi = (2+4*i)*pi/16
        radial = np.array([cos(phi),sin(phi),0])
        tangent = np.array([-sin(phi),cos(phi),0])
        front = np.array([0,0,1])

        def rail(r,z,tilt,w):
            angle = tilt*pi/180
            axis = cos(angle)*radial+sin(angle)*front
            return [point(r*radial+s*w*tangent+(z-.7*abs(s)*sin(angle))*front
                          -.7*abs(s)*cos(angle)*radial,unit(axis+(.58 if z<-7 else .85)*s*tangent))
                    for s in (-1,0,1)]

        rows = []
        for j,(r,z,tilt,w) in enumerate(rim):
            def lathe(a):
                direction = cos(a)*radial+sin(a)*tangent
                angle = tilt*pi/180
                return point(r*direction+z*front,cos(angle)*direction+sin(angle)*front)
            half = [pi/8,pi/16,math.asin(w/r)]
            left = [lathe(-a) for a in half]
            right = [lathe(a) for a in reversed(half)]
            if j in (0,8,9):
                middle = [left[-1],left[-1],right[0]]
            else:
                middle = rail(*crown[j])
                if j in (3,4):
                    middle[1] = middle[0]
            rows.append(left+middle+right)
        for j,(lo,hi) in enumerate(zip(rows,rows[1:])):
            band = ('back','back','fade','ash','band','band','rim','rim','rim')[j]
            for k in range(8):
                kind = 'hook' if 2<=k<6 and j<8 else band
                panel(lo[k],lo[k+1],hi[k+1],hi[k],kind)

    # Split only for colour and material. Keep the welded surface normals.
    v,normals,faces = map(np.asarray,(v,normals,faces))
    parts = []
    for kind in dict.fromkeys(colours):
        ids, inverse = np.unique(faces[np.array(colours)==kind],return_inverse=True)
        col = dict(back=RIM,fade=RIM,ash=ASH,band=BRASS,rim=RIM,hook='#846244')[kind]
        p = Part(v[ids],inverse.reshape(-1,3),col,'metal' if kind in ('band','hook') else 'cloth')
        p.n = normals[ids]
        if kind == 'fade':
            p.paint(ASH,sm(-31,-29,p.v[:,2]))
        if kind == 'band':
            p.paint('#81633c',sm(-8,-3,p.v[:,2]))
        if kind == 'hook':
            p.paint('#e4c69a',sm(-1,3,p.v[:,2])*(.12+.88*sm(-.1,.65,p.n[:,1])))
        parts.append(p)
    return parts


def stock(rows, col):
    # A flat top over a round back.
    def outline(y, w, top, bottom, x=0):
        return [(x+u*w,y,top+(bottom-top)*v) for u,v in
                [(.86,0),(1,.11),(1,.53),(.72,.89),(0,1),
                 (-.72,.89),(-1,.53),(-1,.11),(-.86,0)]]
    return flat_ends(grid([outline(*r) for r in rows],col,'cloth',True,True),9).edges(48)


def neck():
    add(stock([(124,22,3,-37),(135,21,3,-34),(149,18,3,-21),
               (394,18,3,-21),(405,19,3,-21),(416,25,1,-24),(434,26,-4,-30),
               (440,23,-6,-32,3),(444,11,-8,-32,15)], WALNUT),
        box((36,282,6),BOARD,(0,264,5),1.4),
        crossbar([(401,7),(409,7),(409,10),(405,14.6),(402,14.6)],19,HIDE),
        flat_ends(form([(-1,28,6),(4,26,6),(11,19,4),(14.6,20,3)],
                       WALNUT,8,.35,'cloth',35),8).turn('x',90).move(0,-45,0))
    for y in [198,231,268,309,354]:
        add(crossbar([(y-2,7.5),(y+2,7.5),(y+1,10),(y-1,10)],16.5,BRASS,'metal'))
    for y in [215,289,377]:
        pearl = [(4.6*cos(t*pi/4),y+4.6*sin(t*pi/4),7.96) for t in range(8)]
        add(Part(pearl+[(0,y,8.52),(0,y,7.8)],
                 [(i,(i+1)%8,8) for i in range(8)]+[((i+1)%8,i,9) for i in range(8)],
                 HIDE,'line').edges(35))


def crossbar(profile, width, col, mat='cloth'):
    sides = [[(x,y,z) for y,z in profile] for x in (-width,width)]
    return flat_ends(grid(sides,col,mat,True,True),len(profile)).edges(36)


def fern():
    # Shorten each successive quarter turn, keeping the tangents continuous.
    path = [(15,441,11),(18,450,10.4)]
    for cx,cy,w,h,start,n,r0,r1 in [(-5,459,24,22.5,0,5,9.8,8.5),
                                   (-5,462,26,19.5,1,5,8.5,7),
                                   (-17,462,14,12.5,2,4,7,5.2),
                                   (-17,458.5,12,9,3,3,5.2,3.6)]:
        for i in range(n):
            a = (start+i/n)*pi/2
            path.append((cx+w*cos(a),cy+h*sin(a),lerp(r0,r1,i/n)))
    # Slightly pinched stem swelling into a round, closed bud.
    path.extend([(-5,458.5,3.6),(-6,461.6,3.4),(-8.5,463.25,3.6),
                 (-11.25,463.6,4.7),(-14,463.6,5.2),(-17,463.6,4.2),(-18.6,463.6,2.4)])
    curl = tube([(x,y,0) for x,y,r in path], [r for x,y,r in path],
                BOARD, n=6, steps=len(path))
    curl.v[-1,0] = -19.2
    curl.v[:,1] += 490-curl.v[:,1].max()
    # Cut the coil on a bias so the eye is open in profile as well.
    curl.v[:,2] -= 20 + .19*(curl.v[:,1]-441) + .67*(16-curl.v[:,0])
    curl.paint(ASH,sm(0,5,np.arange(len(curl.v))//6))
    curl.paint('#d0b386',sm(20,24,np.arange(len(curl.v))//6))
    curl.c[-2] = hexc(BOARD)
    add(curl)
    for side in (-1,1):
        for y,z in [(415,-11),(434,-16)]:
            peg = form([(18,3,3),(31,3,3),(36,6.5,6.5),(43,7,7),(47,4,4)],
                       BRASS, 6, 1, 'metal', 67)
            peg.paint('#58483f',peg.v[:,1]>=36).fade('#82674f',43,47)
            add(flat_ends(peg,6).turn('z',-90*side).move(0,y,z))


def courses():
    for i,x in enumerate([-13.5,-4.5,4.5,13.5]):
        outer = abs(x)>9
        px = np.sign(x)*(17 if outer else 8)
        py,pz = (415,9) if outer else (434,3)
        post = form([(-9,4,4),(pz+3,4,4)], BRASS, 6,1,'metal',65)
        add(flat_ends(post,6).turn('x',90).move(px,py,0))
        # One continuous strand. The post and nut stay on the base.
        rows = [(x,y,16) for y in [-45,25,97,109,117,170,248,327,405]] + [(px,py,pz)]
        # Keep each cross section exactly in its Y plane, even at the break angle.
        section = np.array([(-1.5,0,0),(0,0,1.4),(1.5,0,0),(0,0,-1.4)])
        s = flat_ends(grid([p+section for p in rows], '#fff0c8','line',True,True),4)
        y = s.v[:,1]
        s.paint('#654529',sm(117,109,y))
        k = np.clip(1-abs(y-170)/np.where(y<170,215,235),0,1)
        assert np.all(k[y>=405]==0) and np.all(k[y==-45]==0) and np.all(k[y==170]==1)
        assert np.allclose([min(s.v[y==a,2]) for a in (-45,405)],14.6)
        s.w = {'base':1-k, f'string{i+1}':k}
        add(s)


def fringe():
    # One closed hem. Cut six little bundles at different lengths, with
    # a higher, shaded fold between each pair.
    cap = form([(-2,3,3),(3,7,7),(8,5,5),(12,5,5),(15,6,6)],PLUM,6,1)
    cap.paint(BRASS, (cap.v[:,1]>=8)&(cap.v[:,1]<=12))
    v,f,c = list(cap.v[:-2]),list(cap.f[:-12]),list(cap.c[:-2])
    f.extend((0,i+1,i) for i in range(1,5))
    v.append((0,28,0))
    c.append(hexc('#41283f'))
    for i,length in enumerate([32,29,34,31,33,30]):
        a,b = 24+i,24+(i+1)%6
        j,k = 31+i*3,31+((i+1)%6)*3
        for offset,y,r in [(0,25+i%3,6.8),(.2,length,10.6),(.8,length-1,11)]:
            t = (i+offset)*pi/3
            v.append((r*sin(t),y,r*cos(t)))
            c.append(hexc('#89657d' if offset else '#4c3248'))
        f.extend([(a,j+1,j),(a,b,j+1),(b,j+2,j+1),(b,k,j+2),
                  (j,j+1,30),(j+1,j+2,30),(j+2,k,30)])
    return Part(v,f,c).edges(67)


def tassel():
    tie = form([(26,4,4),(28.5,6,6),(31,4,4)],PLUM,6,1,'cloth',70)
    cord = tube([(28.5,432,-14),(32,426,-8),(49,422,1),(75,410,4)],
                2.5, PLUM,n=5, steps=7)
    add(flat_ends(tie,6).turn('z',-90).move(0,434,-16),flat_ends(cord,5),
        fringe().turn('z',-116).move(75,410,4))


drum()
neck()
fern()
courses()
tassel()
q.save('banjo-a', 3000)
