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
laurel = palette('112f29 1f4637 2c5e40 447846 75a053 b7cc78')
fern = palette('18372c 2f5033 467039 709147 9eb758 ced67c')
iris = palette('112c2a 1c4137 235845 34735a 689862 b1c175')
rose = palette('8c4560 a65f7b be748a d58fa7 f0bbc6 ffe6d9')
apricot = palette('923e5a c3727b e59d8e f8bca7 ffdbb8 fff2dc')
blush = palette('98536d ba7887 da919e e8b4b8 f9d3ca fff0d9')
cream = palette('a05970 c78490 e5ada3 f7d0bc ffebce fff3dd')
hosta = palette('102929 143735 1e4c49 316968 669584 aac994')
geranium = palette('242354 393380 504fb3 686edd 909eff dfe9ff')
campanula = palette('2c2459 4a3c89 6255ac 867bda b6b1f0 e3dcfe')
daisy = palette('785344 967554 b6a178 d8c593 f3e2be fff4d8')
verge = palette('153d48 195862 2a706e 478c81 72a992 adcda3')
shaft = palette('405936 527042 749342 9ab35e bed079 e7e599')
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


def hosta_leaf(a, b, width, curl, light):
    c = shade(hosta,light)
    # A short petiole lifts a heart-shaped blade, with pale veins fanning
    # towards the upturned point. Let the two sides cup in opposite light.
    stem = a*.65+b*.35
    stalk(curve(a,a*.5+stem*.5,stem),8,c)
    path = curve(stem,(stem+b)*.5+curl*.83,b)
    edge = [(0,0),(-.13,.37),(-.05,.8),(.11,1),(.39,1.04),
            (.62,.93),(.77,.74),(.86,.43),(.91,.18),(1,0)]
    normal = 1j*(b-stem)/abs(b-stem)
    for sign in (-1,1):
        fold = .80 if sign>0 else 1.07
        previous = [path(i/9) for i in range(10)]
        for stripe in range(1,6):
            row = []
            for j,(u,k) in enumerate(edge):
                t = stripe*.2
                d = j/9
                twist = sign*.16*sin(2*pi*d)
                row.append(path(d+(u-d)*t)+normal*width*sign*k*t*(fold+twist))
            for j in range(9):
                aa,bb = previous[j:j+2]
                cc,dd = row[j:j+2]
                value = 1.32+.92*(sign>0)+1.3*sin(j*.42)+.11*stripe+.12*cos(stripe*3)
                fill(c(value),aa,bb,dd,cc)
                fill(c(value+.84),aa,bb,dd*.31+bb*.69,cc*.31+aa*.69)
                if stripe==5:
                    fill(c(value+.83),cc,dd,dd*.69+bb*.31)
            previous = row


def flower_stem(pos, root):
    path = curve(root, (root+pos)*.5-19j, pos)
    stalk(path,5,shade(verge,1))
    for sign in (-1,1):
        p = path(.43+.12*sign)
        blade(p, p+sign*50-52j, -36j, 16, shade(verge,.95),.12)


def rosette(pos, radius, turn, cream=False):
    # Broad gaps between the five lobes survive downsampling.
    c = shade(daisy if cream else geranium,1)
    count = 8 if cream else 5
    scale = radius/40
    # The low cards are wide and the stems bend. Keep each flower face tall
    # enough that its eye and the wedges between petals stay open.
    def face(angle):
        def paint(v,*points):
            def project(x,y):
                a = complex(x,y)*complex(cos(angle),sin(angle))
                return pos+scale*complex(.82*a.real,1.30*a.imag)
            fill(c(v),*(project(x,y) for x,y in points))
        return paint
    for i in range(count):
        a = turn+i*2*pi/count
        p = face(a)
        v = (3.93 if cream else 2.92)+cos(a)*.67
        if cream:
            p(v,(-3,0),(-8,-27),(-6,-38),(1,-41),(8,-36),(7,-23),(3,-1))
            p(v+.68,(0,-8),(1,-41),(8,-36),(7,-23))
        else:
            p(v,(0,0),(-8,-16),(-15,-31),(-11,-39),(-4,-41),
              (0,-37),(7,-41),(15,-36),(14,-26),(6,-14))
            p(v+.82,(-9,-17),(-15,-31),(-10,-39),(-4,-41),(0,-37),
              (7,-41),(14,-36),(6,-32),(0,-25),(-8,-31))
            p(1.37,(0,0),(-5,-19),(1,-14),(6,-23),(5,-9))
            p(4.95,(0,-3),(-4,-13),(-1,-23),(2,-13),(5,-17),(4,-8))
    # A light eye and deep pupil on the cranesbill, ochre button on the daisy.
    d = face(0)
    d(.19 if cream else 4.93,(-14,-4),(-6,-14),(8,-13),(14,-3),(12,7),(2,13),(-10,10))
    if cream:
        fill((216,144,63),*(pos+scale*q for q in (-9-5j,-5-15j,6-13j,9-4j,5+7j,-6+6j)))
    else:
        d(.12,(-10,-2),(-3,-10),(8,-8),(10,2),(4,10),(-6,8))


def harebells(root, tip, scale):
    # Nodding bells with three flared points and a recessed opening.
    path = curve(tip, (tip+root)*.5+25, root)
    stalk(path,5*scale,shade(shaft,.89))
    c = shade(campanula,1)
    bud(tip,scale*1.14,c)
    for i,side in enumerate([1,-1,1]):
        p = path(.08+.18*i)
        k = scale*(.84+.13*i)
        end = p+k*(side*(28+9*i)-4j)
        fill(shaft[3],p-3j,p+4j,end+5j,end-4j)
        f = local(end,k*complex(1,-side*(.51-.11*i)),c,side)
        f(1.65,(-4,0),(-13,10),(-13,29),(-18,40),(-29,48),(-14,50),
          (-6,59),(6,52),(16,54),(27,47),(17,39),(14,12),(5,0))
        f(3.21,(-4,0),(-12,10),(-11,26),(-16,40),(-23,46),(-4,44),
          (2,47),(12,42),(22,46),(12,31),(10,9))
        f(4.41,(-4,1),(-12,10),(-10,27),(-6,13),(0,7),(3,28),
          (9,39),(8,13),(6,5))
        f(.46,(-25,48),(-11,40),(-2,44),(12,40),(23,47),
          (9,53),(-5,57),(-11,49))
        f(4.84,(-29,48),(-9,37),(1,42),(11,37),(26,47),(10,43),
          (-2,50),(-11,44))
        f(5,(-5,51),(0,49),(1,59),(-3,61))


def foliage(n, w, h):
    # Break up the foot with a few draping leaves, keeping a solid core.
    if n == 3:
        for x, y, bow in [(56,230,94),(334,174,-90),(108,73,125)]:
            frond(complex(188,h+10), complex(x,y), complex(bow,-208 if y!=73 else -130),
                  shade(fern if y==73 else laurel, r(.87,1.04)), 1.16)
        fan(190,h+20,168,250,6,iris,.89)
        return
    if n == 14:
        for j in range(9):
            fan(23+j*33,h+5,35,r(49,109),7,laurel if j%2 else fern,r(.67,1),True)
        return
    if n in (12,13):
        # Narrow feet on the slope, arching over the ochre bank.
        if n==12:
            # Save flowers for wider patches. The narrow cards pinch petals.
            fan(w*.45,h+18,.52*w,h*.87,8,verge,.95,True)
            for x,y,bow,width in [(47,128,56,36),(245,32,-55,56),
                                  (332,113,-48,32),(118,65,57,51)]:
                blade(183+264j,complex(x,y),complex(bow,-97),width,
                      shade(verge,r(.86,1.04)),.08)
            frond(162+261j,302+75j,-54-119j,shade(iris,1.18),.79)
        else:
            fan(w*.49,h+12,.51*w,.83*h,9,verge,.96,True)
            fan(w*.41,h+25,.45*w,h+23,6,laurel,.94)
            fan(w*.7,h+5,w*.31,h*.91,7,verge,.99,True)
        for j in range(5):
            fan(w*(.19+.15*j),h+5,w*.22,h*r(.34,.7),5,
                verge if j%2 else iris,1.03,True)
        return
    for i in range(3):
        x = w*(.22+.27*i)
        fan(x,h+33,.24*w,h*r(.62,.85),7,iris,.68,True)
    if n == 1:
        for x,y,bow in [(364,194,-43),(114,55,77),(64,242,19)]:
            frond(complex(205,h+27), complex(x,y), complex(bow,-176 if y>110 else -80),
                  shade(fern if y<120 else laurel,.90),1.04)
    elif n == 2:
        fan(w*.51,h+26,.48*w,h+35,10,laurel,.95,True)
    else:
        for x,y,width,bow in [(87,115,74,60),(267,32,104,-55),(405,167,81,-52),
                              (172,78,87,-41),(323,173,85,12),(44,207,54,23)]:
            hosta_leaf(210+430j,complex(x,y),width,complex(bow,-100),r(.86,1.11))
    for j in (-1,1):
        fan(w*(.5+j*.22),h+23,w*.29,h*r(.49,.81),6,
            fern if n==2 else laurel,.87,n==0)
    fan(w*.5,h+35,.46*w,h*.56,7,iris,.78,n==2)
    if n==0:
        hosta_leaf(227+417j,101+157j,87,28-68j,1.02)
        hosta_leaf(211+417j,343+210j,74,-12-89j,.88)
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
    # The cream skirt turns out from the tube, flecked with wine.
    f = local(pos,axis,c,side)
    f(1.99,(0,0),(7,-6),(23,-4),(33,5),(38,21),(32,30),(18,27),(7,13))
    f(3.1,(1,0),(6,-6),(19,-7),(29,-2),(36,9),(38,18),(21,15),(12,6))
    f(4.5,(5,-4),(18,-8),(29,-3),(36,8),(25,4),(20,-1))
    rim = local(pos,axis,shade(cream,1),side)
    rim(4.05,(12,20),(16,16),(25,13),(36,18),(43,25),(37,31),(31,29),(25,33),(19,30))
    f(1.84,(14,19),(21,14),(29,15),(34,21),(26,19),(18,23))
    for x,y in [(22,24),(27,27),(31,23),(35,26)]:
        f(.65,(x-1.6,y),(x,y-1.6),(x+2,y),(x,y+2))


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
    leaf = shade(shaft if kind==0 else laurel,light)
    path = curve(b,(a+b)*.5+lean,a)
    stalk(path, (9 if kind==0 else 7)*s, leaf)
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
    count = [8,14,4][kind]
    for j in range(count):
        t = (j+.5)/count
        pos = path(.067+.405*t+.009*sin(j*4.4))
        side = (-1)**j
        scale = s*(.71+.46*t)*r(.93,1.05)
        if kind==0:
            scale *= 1.34 if side>0 else 1.15
            angle = r(-.19,.25)
            bell(pos, complex(scale*cos(angle),side*scale*sin(angle)),
                 shade(cream if j==3 else blush if j<2 else rose, light*r(.96,1.08)),side)
        elif kind==2:
            scale *= 1.48
            pos += scale*side*r(17,23)
            bloom(pos,scale*complex(1,r(-.36,.36)),shade(cream,light) if j==1 else c,True)
        else:
            pos += scale*side*r(8,16)
            bloom(pos,scale*complex(1,r(-.38,.38)),c,False)


def young(kind, w, h):
    # Low sprays share the leaf patches. Tall spires stay in the back rank.
    fan(w*.5,h+20,w*.49,h*.46,9,laurel,.77,True)
    if kind==0:
        # Velvety folded leaves support the nodding bells.
        for x,y,turn in [(89,93,35),(265,166,-26),(151,40,44),(40,231,51),
                         (292,274,-31),(203,142,-60),(100,181,4)]:
            blade(167+537j,complex(x,y),complex(turn,-78),r(42,65),
                  shade(laurel,r(.78,.89)),.065)
    elif kind==1:
        for x,y,curl in [(65,177,106),(141,48,70),(269,159,-75)]:
            frond(167+552j,complex(x,y),complex(curl,-175),shade(fern,r(.7,.82)),1.02)
    elif kind==2:
        for x,y,width,bow in [(247,141,-1,-64),(66,185,-1,50),(152,47,1,-45),
                              (303,259,1,-40),(46,254,1,25),(215,205,1,59)]:
            hosta_leaf(171+554j,complex(x,y),98+width*9,complex(bow,-85),r(.84,1.04))
    else:
        fan(w*.49,h+29,w*.5,h+23,12,iris,.90,True)
        fan(w*.42,h+12,w*.39,h*.85,8,laurel,.81,True)
    fan(w*.5,h+17,w*.47,h*.51,7,iris,.74,True)
    if kind==0:
        harebells(184+518j,124+47j,2.13)
    if kind in (1,3):
        heads = ([(77,159,61),(222,79,64),(211,244,51)] if kind==1 else
                 [(99,73,55),(232,151,47)])
        for x,y,size in heads:
            pos = complex(x,y)
            flower_stem(pos,165+518j)
            rosette(pos,size,r(-1,1),kind==3)


def flowers(n, w, h):
    kind = n%4
    if n<8:
        young(kind,w,h)
        return
    top = 88 if kind==3 else 27
    # Each flower patch is a little family with its own spacing.
    root = .46*w+1j*h
    if kind==0:
        spike(0,root,.21*w+178j,.98,36,.97)
        spike(0,root,.68*w+1j*top,1.13,-24,1)
    elif kind==1:
        spike(1,root,.28*w+1j*top,1.18,30,1)
        spike(1,root,.71*w+154j,.96,-18,.86)
    elif kind==2:
        spike(2,root,.21*w+198j,.88,7,.87)
        spike(2,root,.64*w+1j*top,1.16,-46,1)
    else:
        spike(3,root,.59*w+1j*top,1.16,16,1)
        spike(3,root,.22*w+201j,.94,34,.97)
        spike(3,root,.77*w+282j,.87,-12,.87)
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
    rng.seed(365+n)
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
    for i in range(-60,w+60,7):
        depth = cuts.uniform(.06,.265 if n<8 or n in (12,13) else .08)*h
        depth += (.028+.018*sin(i*.091))*h
        draw.polygon([((64+i+cuts.uniform(-7,7))*S,(64+h-depth)*S),
                      ((64+i-5)*S,(64+h)*S),
                      ((64+i+6)*S,(64+h)*S)],(0,0,0,0))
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
    target = Path(__file__).resolve().parents[2]/'levels/01/tex/meadow-d.png'
    staged = target.with_suffix('.next')
    atlas.save(staged, format='PNG')
    staged.replace(target)
