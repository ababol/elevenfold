"""Firewood. Millimetres, from the front seam round the right side to the back."""
from pk import Prop, Part, hexc, np, unit

BARK = ['#836552', '#745441', '#8e6e5a', '#785946', '#927260']
SAP = '#e2c89b'
GRAIN = '#a57c5a'
HEART = '#c9a981'
RIM = '#aa8666'

# Five ridges. Each row spans half the circumference.
FOOT = [(22,78),(67,49),(81,-8),(64,-47),(32,-73)]
HEAD = [(18,70),(55,50),(77,5),(65,-37),(33,-68)]


def arc(corners, bevel=3.7):
    p = np.array(corners, float)
    ext = np.vstack((-p[-1], p, -p[0]))
    seam = ext[0] + (p[0]-ext[0])*(-ext[0,0]/(p[0,0]-ext[0,0]))
    seam[0] = 0
    directions = unit(np.diff(ext,axis=0))
    normals = directions[:,::-1]*[-1,1]
    points = [seam]
    for j,c in enumerate(p):
        points.extend([c-bevel*directions[j], c+bevel*directions[j+1]])
    return np.vstack([*points,-seam]), np.repeat(normals,2,axis=0)


class Surface:
    def __init__(self):
        self.vertices = {}
        self.faces = []

    def panel(self, points, color, reverse=False):
        ids = []
        for pos,n in points:
            key = (tuple(pos),tuple(n),color)
            ids.append(self.vertices.setdefault(key,len(self.vertices)))
        # A long bevel can finish at a single point on the end rim.
        ids = list(dict.fromkeys(ids))
        for i in range(1,len(ids)-1):
            tri = (ids[0],ids[i],ids[i+1])
            self.faces.append(tri[::-1] if reverse else tri)

    def part(self):
        v,n,c = zip(*self.vertices)
        p = Part(v,self.faces,[hexc(col) for col in c]).scale(.001)
        p.n = np.array(n)
        return p


def along(a,b,t,offset=0):
    pos = (1-t)*np.array(a[0])+t*np.array(b[0])
    normal = unit((1-t)*a[1]+t*b[1])
    return pos+offset*normal,normal


def branch(mesh,patch):
    # Replace the facet itself. The bottom of the branch is an opening in
    # the bark and the bevel shares its normals with the little cut face.
    a,b,c,d = patch
    def at(y):
        return [along(l,h,(y-l[0][1])/(h[0][1]-l[0][1])) for l,h in [(a,d),(b,c)]]
    center,axis = along(*at(186),.51)
    axis = unit(axis*[1,0,1])
    across = np.cross([0,1,0],axis)
    up = np.array([0,1,0])

    def loop(n,r,h,tilt,stretch=1):
        points = []
        for j in range(n):
            angle = j*2*np.pi/n - 3*np.pi/4
            x,y = np.cos(angle),np.sin(angle)
            radial = x*across+y*up
            p = center + h*axis + r*(x*across+y*stretch*up)
            if h == 0:
                p -= up*(11*min(0,y)**2)
            if r < 10:
                p += up*(1.4*y-.8) + across*(.9*y+.7*x*y+.5)
            points.append((p,unit(axis+tilt*radial)))
        return points

    base = loop(8,17.6,0,.09,1.36)
    shoulder = loop(8,15,6.2,1.7)
    face = loop(10,13,8,0)
    outer = loop(10,7.9,8,0)
    inner = loop(10,5.7,8,0)
    for i in range(4):
        j = i*2
        u,v = patch[i],patch[(i+1)%4]
        mesh.panel([u,v,base[j+1]],BARK[1])
        mesh.panel([u,base[j+1],base[j]],BARK[1])
        mesh.panel([v,base[(j+2)%8],base[j+1]],BARK[1])
    for low,high,col in [(base,shoulder,BARK[0]),(shoulder,face,BARK[4]),
                         (face,outer,SAP),(outer,inner,GRAIN)]:
        flip = len(low)<len(high)
        if flip:
            low,high = high,low
        n,m = len(low),len(high)
        for i in range(n):
            j,k = round(i*m/n),round((i+1)*m/n)
            quad = [low[i],low[(i+1)%n],high[k%m]]
            if j != k:
                quad.append(high[j])
            mesh.panel(quad,col,flip)
    mesh.panel(inner,HEART)


def bark(mesh):
    rows = []
    # The foot recedes by 6 mm over the first quarter. Beyond that each
    # ridge follows its own straight, slightly oblique line to the saw cut.
    foot = np.array(FOOT,dtype=float)
    shaft = foot-6*unit(foot)
    for y,corners,r,tilt in [(0,FOOT,.964,-.62),(3,FOOT,1,-.10),
                             (68,shaft+(HEAD-shaft)*.24,1,0),
                             (277,HEAD,1,0),(280,HEAD,.964,.62)]:
        points,normals = arc(corners)
        row = []
        for j,((x,z),(a,b)) in enumerate(zip(points*r,normals)):
            normal = unit(np.array([a,tilt,b]))
            h = [68,57,57,75,75,63,63,82,82,55,55,68][j] if y==68 else y
            row.append(((x,h,z),normal))
        if y in (0,280):
            # The wide sawn lip terminates each narrow side bevel.
            for j in range(1,11,2):
                row[j] = row[j+1] = along(row[j],row[j+1],.5)
        rows.append(row)
    # A fork rising out of the foot and another descending from the cut.
    # Land their tips on different bevels, sharing the new vertices there.
    root = along(rows[1][8],rows[1][9],.48)
    ridge = along(rows[2][8],rows[2][9],.67,1.3)
    join = along(rows[2][9],rows[3][9],.56)
    crown = along(rows[3][4],rows[3][5],.53)
    fork = along(rows[2][5],rows[3][5],.21)
    for section,(low,high) in enumerate(zip(rows,rows[1:])):
        for i in range(11):
            patch = [low[i],low[i+1],high[i+1],high[i]]
            col = RIM if section in (0,3) else BARK[((i+1)//2)%5]
            if section==2 and i==2:
                branch(mesh,patch)
            elif section==1 and i==8:
                mesh.panel([low[i],root,ridge,high[i]],col)
                mesh.panel([root,low[i+1],high[i+1],ridge],BARK[3])
            elif section==2 and i==8:
                mesh.panel([low[i],ridge,join,high[i+1],high[i]],col)
                mesh.panel([ridge,low[i+1],join],BARK[3])
            elif section==2 and i==4:
                mesh.panel([low[i],low[i+1],fork,crown,high[i]],col)
                mesh.panel([fork,high[i+1],crown],BARK[3])
            elif section==2 and i in (5,9):
                tip = fork if i==5 else join
                mesh.panel([low[i+1],high[i+1],high[i],tip,low[i]],col)
            elif section==0 and i==8:
                mesh.panel([low[i],low[i+1],high[i+1],root,high[i]],col)
            elif section==3 and i==4:
                mesh.panel([high[i],low[i],crown,low[i+1],high[i+1]],col)
            else:
                mesh.panel(patch,col)
    return rows


def end(mesh,row,sign):
    y = 140 + 140*sign
    # One point per ridge on the flat rim, two on the recessed cut.
    rim,inner = [],[]
    # Keep the original sawn edge intact beneath the simpler rim.
    contour,_ = arc(HEAD if sign>0 else FOOT)
    for i,((x,_,z),_) in enumerate(row):
        u,v = contour[i]*.964
        inner.append(((.85*u,y-6*sign,.85*v),(0,sign,0)))
        if i and i%2==0:
            continue
        rim.append(((.89*x,y-.45*sign,.89*z),unit(np.array([-.45*x/76,sign,-.45*z/76]))))
    rows = [row,rim,inner]
    cut = y-6*sign
    normal = (0,sign,0)

    def ring(r,n):
        points = []
        for j,t in enumerate(np.linspace(0,np.pi,n+1)):
            if r>30:
                radius = r*(1+.039*np.sin(4*t+sign*.4)+.054*np.sin(2*t))
                if r==45.5:
                    radius += .95*np.sin(6*t+sign*.8)
            else:
                radius = r*(1+.095*np.sin(2*t+sign*.65)+.045*np.sin(4*t-sign*.2))
            x = radius*np.sin(t) if 0<j<n else 0
            points.append(((x,cut,radius*np.cos(t)),normal))
        points[-1] = ((0,cut,-points[0][0][2]),normal)
        return points

    outer,late = ring(49,11),ring(45.5,11)
    small,core = ring(17.5,7),ring(14,7)
    center = ((0,cut,0),normal)
    # Keep the original edge of the split and insert the new intersections
    # on its straight segments. All of these stations are exactly at x=0.
    seam = [inner[-1],outer[-1],late[-1]]
    for r in (26,22):
        z = r*(1+.039*np.sin(sign*.4))
        if r==22:
            z += .95*np.sin(sign*.8)
        seam.append(((0,cut,-z),normal))
    seam += [center]+[((0,cut,-p[2]),normal) for p,_ in reversed(seam)]
    tip = inner[0][0][2]*.52
    extra = {2:[((0,cut,-tip),normal)], 4:[small[-1],core[-1]],
             5:[core[0],small[0]], 7:[((0,cut,tip),normal)]}

    # Each half supplies one bank of both checks. The two banks change
    # width differently at the growth ring and exchange on a half-turn.
    edges = [inner.copy(),outer,late]
    for j,widths in [(0,(2.5,2.25,.78)),(-1,(2.5,1.05,1.65))]:
        for edge,width in zip(edges,widths):
            p = np.array(edge[j][0])
            delta = np.array(edge[1 if j==0 else -2][0])-p
            edge[j] = (p+delta*(width/delta[0]),normal)

    for i in range(11):
        j,k = (i+1)//2,(i+2)//2
        lip = [row[i],row[i+1],rim[k]]
        wall = [rim[j],inner[i+1],inner[i]]
        if j!=k:
            lip.append(rim[j])
            wall.insert(1,rim[k])
        if i in (0,10):
            wall.insert(-1,edges[0][0 if i==0 else -1])
        mesh.panel(lip,RIM,sign<0)
        mesh.panel(wall,BARK[1],sign<0)

    crack = '#593d38'
    for i,(a,b) in enumerate(zip(edges,edges[1:])):
        for j in range(11):
            quad = [a[j],a[j+1],b[j+1],b[j]]
            if i==0:
                u,v,w,t = np.array([p for p,n in quad])
                if np.linalg.norm(u-w)>np.linalg.norm(v-t):
                    quad = quad[1:]+quad[:1]
            mesh.panel(quad,SAP if i==0 else GRAIN,sign<0)
        mesh.panel([seam[-1-i],a[0],b[0],seam[-2-i]],crack,sign<0)
        mesh.panel([a[-1],seam[i],seam[i+1],b[-1]],crack,sign<0)
    mesh.panel([seam[8],late[0],extra[7][0]],crack,sign<0)
    mesh.panel([late[-1],seam[2],extra[2][0]],crack,sign<0)

    # Join the finer outer ring to the smaller, gently oval heart.
    for i in range(11):
        j,k = round(i*7/11),round((i+1)*7/11)
        panel = [late[i],late[i+1],small[k],small[j]]
        if i==0:
            panel = panel[1:]+[seam[6],seam[7],extra[7][0],late[0]]
        elif i==10:
            panel = panel[:2]+[extra[2][0],seam[3],seam[4]]+panel[2:]
        mesh.panel(panel,'#d8bd98',sign<0)
    for i in range(7):
        mesh.panel([small[i],small[i+1],core[i+1],core[i]],GRAIN,sign<0)
        mesh.panel([core[i],core[i+1],center],HEART,sign<0)
    return rows,seam,extra


def split(mesh,sides,base,top):
    # The grain returns to the cut at both ends. Only the outside edges
    # follow the narrower shaft. The hollows stay inside +X.
    flat = (-1,0,0)
    def fibres(y,z,weight):
        depth = [.6,2.7,3.8,1,.6,1.9,3.4,3.8,1.9,1.6,.6]
        tilt = [0,.12,0,-.14,0,.065,.09,0,-.084,-.064,0]
        return [((.6+(x-.6)*weight,y,w),unit(np.array([-1,0,t*weight])))
                for x,w,t in zip(depth,z,tilt)]

    rows = [base[1],
            fibres(9,[-62,-48,-44,-26,-22,0,22,26,44,48,62],0),
            fibres(68,[-59,-53,-50,-32,-30,-6,16,19,43,44,59],1),
            fibres(129,[-60,-54,-52,-27,-22,1,25,27,52,55,60],1),
            fibres(214,[-58,-42,-41,-15,-13,7,32,35,48,51,58],1),
            fibres(271,[-57,-50,-46,-26,-22,0,22,26,46,50,57],0),
            top[1]]
    cols = [SAP,'#bb9573','#e5cda4','#b89371',HEART,HEART,
            '#bc9672','#e1bf90','#bf9977',SAP]
    for a,b in zip(rows,rows[1:]):
        for i,col in enumerate(cols):
            # Keep the same diagonal and split only the edge of the end triangle.
            if a is base[1] and i in base[2]:
                mesh.panel([b[i+1],b[i],a[i],*base[2][i],a[i+1]],col)
            elif b is top[1] and i in top[2]:
                mesh.panel([a[i],a[i+1],b[i+1],*reversed(top[2][i]),b[i]],col)
            else:
                mesh.panel([a[i],a[i+1],b[i+1],b[i]],col)

    for j,d in [(-1,-1),(0,1)]:
        side = [r[j] for r in sides]
        foot,low,mid,upper,head = [r[-1-j] for r in rows[1:-1]]
        edge = ((.6,68,side[2][0][2]-d*4),flat)
        for endrows,corner,inside,high in [(base[0],side[1],foot,False),
                                           (top[0],side[-2],head,True)]:
            v = [corner]+[r[j] for r in endrows]
            tip = ((.6,271 if high else 9,corner[0][2]-d*4),flat)
            v.append(inside)
            for a,b in zip(v,v[1:]):
                mesh.panel([a,b,tip],BARK[0],high != (d>0))
            mesh.panel([side[2],corner,tip,edge],BARK[0],high != (d>0))
            between = upper if high else low
            mesh.panel([edge,tip,inside,between,mid],BARK[0],high != (d>0))


def build(half):
    mesh = Surface()
    sides = bark(mesh)
    base = end(mesh,sides[0],-1)
    top = end(mesh,sides[-1],1)
    if half:
        split(mesh,sides,base,top)
    p = mesh.part()
    q = Prop().add(p)
    if not half:
        turn = [-1,1,-1]
        q.add(Part(p.v*turn,p.f,p.c))
        q.P[-1].n = p.n*turn
    return q


def check(log,half):
    """Check all exterior triangles, including the cut ends and their seam."""
    from collections import Counter

    def triangles(q):
        tris = np.vstack([p.v[p.f] for p in q.P]).astype(np.float32)
        edges = Counter((tuple(a),tuple(b)) for tri in tris
                        for a,b in zip(tri,tri[[1,2,0]]))
        assert all(n == 1 and edges[b,a] == 1 for (a,b),n in edges.items())
        return tris

    whole = triangles(log)
    piece = triangles(half)
    # Both builds emit the exterior first. Only the half adds the split surface.
    shell = piece[:len(whole)//2]
    face = piece[len(shell):]
    assert piece[:,:,0].min() == 0 and face[:,:,0].max() <= .004
    joined = np.vstack([shell,shell*[-1,1,-1]])
    error = np.linalg.norm(whole-joined,axis=2).max()
    print(f'Maximum reassembly error: {error*1000:.6f} mm')
    assert error == 0


if __name__ == '__main__':
    log,half = build(False),build(True)
    check(log,half)
    log.save('log', 900)
    half.save('log-half', 700)

