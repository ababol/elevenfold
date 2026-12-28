"""The escaped garden. Run with Pillow and NumPy from any directory."""
from math import sin, cos, pi
from random import Random
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np

S = 3
rng = Random(2601)
r = rng.uniform


def palette(hexes):
    return [bytes.fromhex(c) for c in hexes.split()]


# Cool recesses, warm planes catching light from above.
laurel = palette('19362f 245239 3d6745 57844d 89aa59 cad683')
fern = palette('233f33 375736 517c42 7b9b4a a5bc62 d8d980')
iris = palette('1a3530 22503f 306951 508961 7eaa64 b8c877')
rose = palette('542943 843664 b04f7d d9769f f3a6b0 fdd3bc')
apricot = palette('662d41 983d51 ca6c64 e6927e febf9a fce2bc')
blue = palette('302454 4c468a 5c64aa 7690d5 9cc6ef d2e6f4')
lilac = palette('302249 50467d 7567a3 9d90cb c5b8ee e9e4ff')


def fill(col, *points):
    draw.polygon([(round((p.real+64)*S), round((p.imag+64)*S)) for p in points],
                 tuple(round(c) for c in col))


def shade(pal, light):
    def get(t):
        t = min(4.999, max(0, t * light))
        i = int(t)
        return tuple(a + (b-a)*(t-i) for a,b in zip(pal[i],pal[i+1]))
    return get


def curve(a, mid, b):
    return lambda t: a*(1-t)**2 + mid*2*t*(1-t) + b*t*t


def stalk(path, w, c):
    for i in range(10):
        p, q = path(i/10), path((i+1)/10)
        h = w * (1-i*.045)
        fill(c(1+i*.24), p-h, p+h, q+h, q-h)
        fill(c(2+i*.27), p+h*.42, p+h, q+h, q+h*.42)


def blade(a, b, bow, width, c, tooth=0):
    # A bent, folded leaf. Offset the folds on opposite sides of its rib.
    path = curve(a, (a+b)/2 + bow, b)
    def normal(t):
        v = path(t+.005)-path(t-.005)
        return 1j*v/abs(v)
    # The rim turns up near a broad leaf's tip. Shorter facets catch the sun.
    broad = width>abs(b-a)*.107
    widths = ([0,.37,.71,.96,1,.96,.78,.46,.23,0] if broad else
              [0,.48,.74,.92,1,.9,.72,.48,.27,0])
    def rib(j):
        return path(j/9-.125*sin(j*pi/9))
    for sign in (-1, 1):
        roll = r(.78,1.04)
        def edge(j):
            t = j/9
            return path(t)+normal(t)*width*sign*widths[j]*roll*r(.92,1.08)
        outline = [edge(j) for j in range(10)]
        for j in range(9):
            f,g = rib(j),rib(j+1)
            u,v = outline[j:j+2]
            lit = max(0, .35-sign*(normal(j/9).imag+.33*normal(j/9).real))
            value = 1.48+min(1.38,lit)+1.24*sin(j*pi/14)+r(-.17,.17)
            nick = v+(g-v)*tooth
            fill(c(value),f,u,nick,g)
            if j in (2,4,5,7):
                fill(c(value+.48),f,u,u*.57+nick*.43)
            if broad and j in (4,5,6,7,8):
                fill(c(value+.78),u,nick,nick*.87+g*.13)
            fill(c(4.05),f,f+normal(j/9)*sign*width*.063*sin(j*pi/9),
                 g+normal((j+1)/9)*sign*width*.063*sin((j+1)*pi/9),g)


def frond(a, b, bow, c, size=1):
    path = curve(a, (a+b)/2+bow, b)
    stalk(path, 5*size, c)
    # Pairs of long, jagged leaflets fold together into a spear at the tip.
    for i in range(10, -1, -1):
        for side in (-1, 1):
            t = .14+i*.075+r(-.012,.012)
            base = path(t)
            v = path(t+.05)-base
            tip = base + v/abs(v) * (38+1j*side*(72-i*5))*size*r(.91,1.14)
            blade(base, tip, complex(0,-16*size), (13-.5*i)*size,
                  lambda k: c(k*(.88+.021*i)), .24)


def fan(x, y, w, h, count, pal, level, slim=False):
    for i in range(count):
        u = 2*(i+r(.1,.9))/count-1
        a = complex(x+u*w*.18, y)
        b = complex(x+w*u, y-h*r(.64,1.02)*(1-.64*u*u))
        blade(a,b,complex(w*r(-.34,.34)-u*w*.17,-abs(u)*h*r(.36,.7)),
              h*r(.045,.08) if slim else h*r(.12,.19),
              shade(pal,level*r(.74,1.08)), .06 if slim else 0)


def foliage(n, w, h):
    # Break up the foot with a few draping leaves, keeping a solid core.
    if n == 3:
        for x, y, bow in [(56,187,78),(327,135,-79),(123,48,127)]:
            frond(complex(188,h+10), complex(x,y), complex(bow,-125 if y!=48 else -40),
                  shade(fern if y==48 else laurel, r(.87,1.04)), 1.16)
        fan(190,h+20,168,250,6,iris,.89)
        return
    if n == 14:
        for j in range(9):
            fan(23+j*33,h+5,35,r(49,109),7,laurel if j%2 else fern,r(.67,1),True)
        return
    if n in (12,13):
        # Narrow feet on the slope, arching over the ochre bank.
        fan(w*.49,h+12,.51*w,.83*h,9,laurel,.89,True)
        if n==12:
            for j in (-1,1):
                frond(complex(w*(.5+j*.1),h+26),complex(w*(.5+j*.31),h*(.2+.09*j)),
                      complex(-52*j,-79),shade(fern,1.05),.79)
        else:
            fan(w*.41,h+25,.45*w,h+23,6,laurel,1.01)
        for j in range(5):
            fan(w*(.19+.15*j),h+5,w*.22,h*r(.34,.7),5,
                iris if j%2 else fern,.95,True)
        return
    for i in range(3):
        x = w*(.22+.27*i)
        fan(x,h+33,.24*w,h*r(.62,.85),7,iris,.68,True)
    if n == 1:
        for x,y,bow in [(360,144,-55),(141,48,89),(72,207,12),(252,155,60)]:
            frond(complex(205,h+27), complex(x,y), complex(bow,-117 if y>110 else -38),
                  shade(fern if y<120 else laurel,.96),1.04)
    else:
        fan(w*r(.4,.6),h+26,.48*w,h+35,9 if n!=0 else 6,
            iris if n==2 else laurel, 1.04, n==2)
    for j in (-1,1):
        fan(w*(.5+j*.22),h+23,w*.29,h*r(.49,.81),6,
            fern if n==2 else laurel,.87,n==0)
    fan(w*.5,h+35,.46*w,h*.56,7,iris,.78,n==2)
    if n==0:
        state = rng.getstate()
        for tip, bend, width, level in [(87,67,61,1),(253,64,74,.86),(360,-51,48,1.08)]:
            blade(complex(222,h+15),complex(tip,h*r(.22,.45)),
                  complex(bend,-78),width,shade(iris,level),.035)
        rng.setstate(state)
    # A fringe of bent tips breaks up the contact line at the bank.
    for i in range(16):
        t = r(-.39,.39)
        a = complex(w*(.5+t*.72),h-r(.08,.18)*h)
        b = complex(w*(.5+t),h+r(.01,.08)*h)
        blade(a,b,complex(w*t*.31,-.23*h),w*r(.013,.029),shade(laurel,r(.48,.69)))


def local(p, axis, c, flip=1):
    def paint(v,*points):
        fill(c(v), *(p+axis*complex(x*flip,y) for x,y in points))
    return paint


def bud(pos, axis, c):
    f = local(pos,axis,c)
    f(2.6,(0,3),(-6,-3),(-5,-13),(1,-19),(6,-13),(7,-4))
    f(4.5,(-5,-11),(1,-19),(6,-13),(3,-5),(2,-12))


def bell(pos, axis, c, side):
    # Foxglove lips flare down and out, with a bright edge around a dark throat.
    f = local(pos,axis,c,side)
    f(1.7,(0,0),(3,-7),(18,-10),(26,-5),(32,6),(40,15),(35,19),(21,19),(6,9))
    f(3.2,(0,0),(4,-7),(17,-11),(25,-7),(32,4),(40,15),(27,9),(16,6),(9,2))
    f(4.6,(4,-6),(18,-11),(25,-7),(32,4),(19,-4))
    f(4.5,(15,14),(18,8),(26,6),(36,10),(41,15),(39,21),(32,21),(28,19),(23,21))
    f(.65,(17,13),(22,9),(30,10),(36,15),(31,17),(25,16),(22,18))
    f(5,(23,20),(31,17),(39,17),(35,23),(29,21),(25,23))


def bloom(pos, axis, c, mallow):
    # Round folded sails on the mallow, pointed spurs on delphinium.
    radius = abs(axis)
    for i in [3,0,4,1,2]:
        angle = 2*pi*i/5
        p = local(pos,axis*complex(cos(angle),sin(angle)),c)
        value = 2.3+cos(angle)*1.12+r(-.25,.25)
        if mallow:
            p(value,(0,0),(-15,-12),(-16,-23),(-8,-28),(-1,-26),(5,-30),(16,-25),(19,-16),(10,-7))
            p(value+1,(0,0),(6,-22),(-1,-26),(5,-30),(16,-25),(19,-16),(10,-8),(15,-17),(9,-19))
            p(value+.65,(0,-4),(-13,-17),(-15,-23),(-8,-28),(-8,-21))
        else:
            p(value,(0,0),(-10,-9),(-10,-17),(-3,-25),(6,-23),(7,-19),(13,-19),(10,-9))
            p(value+1.4,(-8,-14),(-3,-25),(6,-23),(5,-16),(0,-18),(-1,-5))
    p = local(pos,axis,c)
    p(.23 if mallow else 1.06,(-12,-7),(-1,-5),(6,-11),(7,-4),(13,1),(6,6),(1,12),(-4,7),(-10,6))
    p(5 if mallow else 4.68,(-5,0),(-2,-5),(3,-4),(6,-1),(2,5),(-3,4))
    if mallow:
        fill((255,204,120),pos-3*radius,pos+(1-11j)*radius,pos+(6-9j)*radius,pos+3j*radius)


def globe(pos, scale, c):
    # Radial bunch of little lilies. Leave sky through the lower spokes.
    for i in range(31):
        t = i*2.4+.68
        axis = complex(cos(t),sin(t))*scale
        side = axis.real/scale
        tip = pos - axis*1j*r(34,52)*(1 if i<15 else .56 if i<25 else .27) - 13j*scale
        fill(c(1.8),pos-2*axis,pos+2*axis,tip+axis,tip-axis)
        p = local(tip,axis if i<25 else axis*1j,c)
        v = (2.12 if i<15 else 2.62)+side*.81+r(-.25,.3)
        p(v,(-3,4),(-16,-16),(-7,-12),(0,-23),(4,-14),(13,-17),(5,5))
        p(v+1.25,(-16,-16),(-8,-16),(0,-7),(0,-23),(6,-14),(13,-17),(6,-7),(-3,-2))
        p(4.3,(-5,-10),(2,-12),(3,-7),(-2,-6))
    for j in range(5):
        a = j*1.257
        p = local(pos-11j*scale,complex(cos(a),sin(a))*scale,c)
        p(3+j*.24,(-3,1),(-7,-8),(-1,-18),(5,-9),(2,0))


def spike(kind, a, b, s, lean, light):
    c = shade([rose, blue, apricot, lilac][kind],light)
    leaf = shade(laurel,light)
    path = curve(b,(a+b)*.5+lean,a)
    stalk(path, 7*s, leaf)
    for j in range(6):
        side = (-1)**j
        p = path(.43+j*.076)
        blade(p,p+complex(side*r(36,81),-r(23,89))*s,-43j*s,
              s*r(9,17),shade(laurel,r(.62,.99)),.1)
    if kind==3:
        globe(b,s,c)
        return
    for j in range(4):
        pos = path(.02*j)
        bud(pos,complex(s*(.55+j*.14),j*s*(-1)**j*.15), c if j else leaf)
    count = [11,14,7][kind]
    for j in range(count):
        t = (j+.5)/count
        pos = path(.08+.39*t+.009*sin(j*4.4))
        side = (-1)**j
        scale = s*(.71+.46*t)*r(.89,1.09)
        if kind==0:
            # Half-turned bells crowd the inside of the arch.
            scale *= 1.34 if side>0 else .96
            angle = r(-.03,.43)+.13*sin(j*1.76)
            bell(pos, complex(scale*cos(angle),side*scale*sin(angle)), c, side)
        else:
            pos += scale*side*r(8,16)
            bloom(pos,scale*complex(1,r(-.38,.38)),c,kind==2)


def flowers(n, w, h):
    kind = n%4
    top = 88 if kind==3 else 27
    if n>=8:
        spike(kind,.51*w+1j*h,.21*w+1j*(top+[153,189,159,115][kind]),
              .82,[-36,-34,-28,42][kind],.86)
    spike(kind,.45*w+1j*h,w*(.67 if n>=8 else .48)+1j*top,
          1.03 if n>=8 else .99,[-71 if n>=8 else -107,41,-38,37][kind],1)
    fan(.5*w,h+32,.48*w,h*r(.38,.57),8,iris if kind==3 else laurel,.91,kind!=2)


def bits():
    for x, pal in [(128, rose),(384,lilac)]:
        p = local(complex(x,128),1,shade(pal,1))
        p(2,(-96,54),(-69,-31),(31,-78),(78,-65),(92,-25),(39,27),(-53,67))
        p(3.5,(-96,54),(-69,-31),(31,-78),(78,-65),(23,-30),(-34,29))
        p(5,(-96,54),(-69,-31),(31,-78),(7,-52))
        bud(complex(x,466),9,shade(fern if x==128 else apricot,1))


def tile(n,w,h):
    global draw
    image = Image.new("RGBA", ((w+128)*S,(h+128)*S))
    draw = ImageDraw.Draw(image)
    if n==15:
        bits()
        return image.crop((64*S,64*S,576*S,576*S)).resize((512,512),Image.Resampling.LANCZOS)
    if 4<=n<=11:
        flowers(n,w,h)
    else:
        foliage(n,w,h)
    # Avoid a ruler-straight baseline when the camera can see down to the roots.
    cuts = Random(87+n)
    for i in range(-60,w+60,5):
        depth = cuts.uniform(.01,.087 if n<4 or n>=12 else .048)*h
        depth += (.028+.018*sin(i*.091))*h
        draw.polygon([((64+i)*S,(64+h-depth)*S),
                      ((64+i-4)*S,(64+h)*S),
                      ((64+i+5)*S,(64+h)*S)],(0,0,0,0))
    x,y,end,_ = image.getbbox()
    half = max(w*S//2,(64+w//2)*S-x,end-(64+w//2)*S)
    mid = (64+w//2)*S
    image = image.crop((mid-half,y,mid+half,(64+h)*S))
    cell = Image.new("RGBA",(512,512))
    cell.paste(image.resize((488,488),Image.Resampling.LANCZOS),(12,12))
    return cell


def bleed(cell):
    # Grow just the colour under clear texels so filtering cannot darken edges.
    a = np.array(cell)
    live = a[:, :, 3] >= 128
    y, x = np.indices(live.shape, dtype=np.int32)
    left = np.maximum.accumulate(np.where(live, x, -999), axis=1)
    right = np.minimum.accumulate(np.where(live, x, 999)[:, ::-1], axis=1)[:, ::-1]
    near = np.where(x-left < right-x, left, right)
    dx2 = (near-x)**2
    distance = np.full_like(x, 17**2+1)
    # The closest pixel in each row is enough. A diagonal of 12 fits in 17.
    for step in range(-17, 18):
        d = np.roll(dx2, -step, axis=0) + step**2
        j, i = np.nonzero((d < distance) & ~live & (y+step >= 0) & (y+step < cell.height))
        distance[j, i] = d[j, i]
        a[j, i, :3] = a[j+step, near[j+step, i], :3]
    return Image.fromarray(a)


# Work at 400 units per metre to respect each card's aspect ratio.
sizes = ([(440,400)]*3 + [(400,492)] + [(328,520)]*4 + [(420,632)]*4
         + [(368,248)]*2 + [(312,104),(512,512)])

if __name__ == '__main__':
    atlas = Image.new('RGBA',(2048,2048))
    for n,(w,h) in enumerate(sizes):
        atlas.paste(bleed(tile(n,w,h)),(n%4*512,n//4*512))
    atlas.save(Path(__file__).resolve().parents[2]/'levels/01/tex/meadow-d.png')
