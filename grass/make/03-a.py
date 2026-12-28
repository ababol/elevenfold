"""Shield ferns, croziers and wood anemones."""
from wood import *

deep=(22,73,71)
jade=(53,140,106)
lime=(163,208,139)
def fern(p,control,end,w,n,c):
    # Shape pinnae in physical space. The sheet is nearly twice as wide as high.
    scale=lambda a: complex(a.real*1.76,a.imag)
    ink=lambda a: complex(a.real/1.76,a.imag)
    spine=path(scale(p),scale(control),scale(end),64)
    line(list(map(ink,spine)),tone(c,.58),13)
    for i in range(n):
        t=i/n
        for sign in (-1,1):
            j=round(11+49*(t+.14*sign/n))
            pos=spine[j]
            along=unit(spine[j+1]-spine[j-1])
            side=sign*along*1j
            l=w*(1-.83*t**1.59)*U(.92,1.08)
            col=tone(mix(c,lime,t**2*.65),(.83 if sign<0 else 1.09)*U(.96,1.06))
            a=pos-along*12
            b=pos+side*l+along*l*(.53+.67*t)
            q=pos+side*l*.92+along*(l*.1)
            leaf(ink(a),ink(q),ink(b),19*(1-.65*t*t),col,1.15,.54)
    a=list(map(ink,spine))
    line(a,mix(c,lime,.55),7)
    line(a[19:],tone(lime,1.16),3.7)
    leaf(a[-6],a[-2],a[-1]+unit(a[-1]-a[-3])*19,11,mix(c,lime,.78),1.2,.72)
def fiddle(p,h,dx,s):
    r=h*.079
    top=p+dx-1j*(h-r*1.1)
    stem=path(p,p+dx*.27-1j*h*.72,top+r*s)
    curl=[top+complex(s*cos(t*.27),-sin(t*.27))*r*(1-.032*t) for t in range(29)]
    line(stem+curl,jade,16)
    line(stem+curl,lime,10)
    for i in range(0,16,2):dot(curl[i],5,mix(lime,(230,238,167),random()))
    for i in range(6,14):
        a=stem[i]
        leaf(a,a+14*s-9j,a+17*s-29j,5,mix(jade,lime,i/14))
def star(p,r):
    a=U(0,1)
    for i in range(6):
        d=vec(a+i*pi/3)
        v=d*r*U(.86,1.14)
        v=complex(v.real,v.imag*.78)
        leaf(p,p+v*.78,p+v,r*.34,tone((207,224,220),U(.84,1.05)),1.12,.4)
    dot(p,r*.24,(113,141,83))
    for i in range(9):dot(p+vec(i*2.79)*r*.23,r*.08,(245,216,135))
def draw(i):
    p=244+500j
    if i==15:
        for j in range(4):
            q=116+256*(j%2)+1j*(116+256*(j//2))
            leaf(q-60+66j,q-29-44j,q+64-76j,44 if j<2 else 24,[(181,219,174),(196,219,234),lime,jade][j],1.2,.51)
        return
    if 4<=i<8:
        for j in range(2+i%2):
            q=complex(U(51,430),U(48,180) if j else 52)
            line(path(p,p.real+U(-155,155)+225j,q),(86,136,102),7)
            star(q,U(31,47))
        spray(p,234,225,22,deep,jade,17)
        return
    if i==3:
        for x,h in [(-114,364),(52,476)]:fiddle(p,h,x,choice([-1,1]))
        fern(p,278+151j,449+183j,81,8,jade)
    else:
        spray(p,155,204,21,deep,tone(jade,.91),18)
        # One dark heart. The outer pair hang down, the middle pair unfold.
        lean=U(-49,49)
        fern(p,244+lean*.32+107j,244+lean+37j,81,9,tone(jade,U(.78,.97)))
        for d in (-1,1):
            col=tone(jade,U(.83,1.14))
            fern(p,244+43*d+U(-52,75)*1j,244+d*U(137,175)+U(84,141)*1j,83,9,col)
        if i in (0,10):fiddle(p,414,81,-1)
        for d in (-1,1):
            col=tone(jade,U(.89,1.22))
            fern(p,244+88*d+U(30,149)*1j,244+d*204+U(254,357)*1j,74,8,col)
        if i in (1,9,13):
            fern(p,201+211j,128+274j,69,6,jade)
        if i==13:star(268+244j,36)
    spray(p,116,137,19,deep,jade,10)
paint('a',draw)
