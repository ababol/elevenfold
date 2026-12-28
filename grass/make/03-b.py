"""One-sided racemes. The petal tips curl out beneath the dark mouth."""
from wood import *

greens=[(29,78,79),(45,118,92),(90,157,107),(144,189,129)]
blues=[(96,133,229),(130,115,216),(123,163,232),(186,208,204)]
def bell(p,r,c,tilt,lily=False):
    d=vec(pi/2+tilt)*r
    across=-1j*d
    def q(x,y):return p+d*y+across*x
    if lily:
        outline=[(0,0),(.38,.09),(.67,.51),(.65,1.02),(.5,1.16),(.57,1.42),(.18,1.31),(0,1.53)]
    else:
        outline=[(0,0),(.34,.08),(.52,.3),(.55,1.04),(.68,1.24),(.89,1.2),(.74,1.48),(.47,1.51),(0,1.4)]
    poly([q(s*x,y) for s in (1,-1) for x,y in outline[::s]],tone(c,.81))
    poly([q(-x,y) for x,y in outline]+[q(.14,1.35),q(.29,.51),q(.1,.04)],c)
    line([q(-.46,.86),q(-.43,.34),q(-.26,.15),p],mix(c,(220,228,255),.54),r*.15)
    poly([q(-.64,1.32),q(-.16,1.12),q(.45,1.22),q(.59,1.42),q(0,1.6)],tone(c,.51))
    if lily:
        for j in [-1,0,1]:
            dot(q(.43*j,1.22),r*.23,tone(c,.94-j*.11))
        return
    line(path(q(-.65,1.28),q(-.05,.94),q(.63,1.32)),mix(c,(213,225,249),.7),r*.12)
    for j in [-1,0,1]:
        a=q(.47*j,.42)
        b=q(j*.68,1.94-.29*abs(j))
        poly([a,q(.46*j-.21,1.29),q(.56*j-.17,1.58),b,q(.48*j+.22,1.36)],tone(c,1.12-j*.11))
    if not lily:line([q(.02,1.61),q(.07,1.79)],(210,186,177),r*.118)
def spike(p,tip,col,scale):
    s=1 if tip.real>p.real else -1
    lily=col==3
    c=blues[col]
    apex=complex(tip.real-s*157,tip.imag-75)
    spine=path(p,apex,tip,60)
    line(spine,greens[0],8)
    line(spine,greens[2],4)
    for i in range(6 if lily else 4):
        a=spine[25+i*6 if lily else 24+i*10]
        side=-s if i in (0,2) else s
        start=a+complex(side*U(49,77),-U(8,21))
        line(path(a,a+complex(side*29,-36),start),greens[2],4)
        bud=1-.5*(i/5.5)**2
        bell(start,(22 if lily else 57)*scale*bud,tone(c,U(.84,1.11)),side*U(-.84,-.19),lily)
    for j in range(3):
        q=spine[56+j*2]
        leaf(q,q+complex(s*18,-9),q+complex(s*(37-j*6),12-j*6),10,mix(c,(208,211,255),.29))
def fan(p,h,n,w):
    for j in range(n):
        dx=U(-212,212)
        a=p+U(-106,106)
        q=p+dx-U(.5,.99)*h*(1-.38*abs(dx/212))*1j
        c=mix(greens[j%2],greens[2+j%2],U(.06,.77))
        leaf(a,p+dx*.42-U(.61,1.2)*h*1j,q,w*U(.48,1.2),c,1.23,.85)
def draw(i):
    p=244+500j
    if i==15:
        for j in range(4):
            q=116+256*(j%2)+1j*(116+256*(j//2))
            if j<2:bell(q-71j,87,blues[j*2],.24)
            else:leaf(q+55+72j,q-64j,q-71-62j,38,greens[j])
    elif i<3 or i==14:
        fan(p,484,37,14)
        spray(p,424,224,40,greens[1],greens[3],7)
        fan(p,298,23,17)
    elif i==3 or 12<=i<=13:
        fan(p,466 if i==13 else 370,33,16)
        for j,x in enumerate((119,345) if i!=13 else ()):
            spike(p+U(-46,46),complex(165 if j==0 else 315,U(84,127)),(2 if i==12 else 3),1.01)
        fan(p,197,17,14)
    else:
        col=i%4
        if i>=8 or col==3:
            spike(p-81,172+U(128,162)*1j,col,.85)
        spike(p+41,complex(U(290,312),U(72,78)),col,1.09)
        fan(p,218,14,16 if col!=3 else 37)
paint('b',draw)
