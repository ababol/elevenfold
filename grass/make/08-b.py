"""Young kelp. Alternating bronze pinnae with olive folds and pear-shaped floats."""
from pathlib import Path
import runpy
from math import sin,cos,pi,hypot,sqrt
import random as R
art=runpy.run_path(str(Path(__file__).with_name('08-a.py')))
atlas,mix,col,line,poly,dot,U=[art[k] for k in ('atlas','mix','col','line','poly','dot','U')]

# Curled lamina. The two sides turn into the light independently.
def leaf(d,base,end,w,c,curl,phase):
    x,y=base
    dx,dy=end[0]-x,end[1]-y
    k=hypot(dx,dy)
    ex,ey=-dy/k,dx/k
    v=U(1.6,2.4)*pi
    b=U(.56,1.3)
    def pt(t):
        a=phase+t*v
        bend=sin(t*pi)*(curl*(1-t*1.35)+.14*w*sin(a))
        return x+t*dx+ex*bend,y+t*dy+ey*bend
    def coords(t):
        a=phase+t*v
        r=w*sin(pi*t)**.57*(.96+.09*sin(t*12+phase))
        p,q=pt(t)
        return [(p+ex*r*u*(1+.17*sin(a*b+u)),q+ey*r*u*(1+.17*sin(a*b+u))) for u in (-1,-.89,-.055,.052,.92,1)]
    last=coords(0)
    for i in range(1,38):
        t=i/37
        new=coords(t)
        f=cos(phase+t*v*.72)
        hue=mix((87,52,48),c,min(1,t*3))
        hue=mix(hue,(250,208,112),.34*t*t)
        for j,g in enumerate([1.28+.09*f,.95+.11*f,1.11,.84-.12*f,1.18-.08*f]):
            poly(d,[last[j],last[j+1],new[j+1],new[j]],col(hue,g))
        last=new

def float_bladder(d,x,y,w,c):
    # Slender, attached at the neck. Keep them darker than the coins.
    for i in range(8):
        r=w*(1-.105*i)
        dot(d,x-.051*i*w,y-.105*i*w,r,mix((110,53,42),c,sin(i*.23)),1.32)
    dot(d,x-.34*w,y-w,.21*w,(221,177,103),1.8)
    line(d,[(x+.8*w,y-.81*w),(x+.91*w,y),(x+.63*w,y+.98*w)],(213,152,80),.13*w)

def kelp(d,c,x,h,s,dx):
    phase=U(-.84,.84)
    def stem(t):
        return (x+dx*t+sin(phase+t*5.7)*31*s,516-h*t)
    pts=[stem(k/96) for k in range(97)]
    line(d,pts,(91,47,63),20*s)
    line(d,[(x+2,y) for x,y in pts],(169,97,46),14*s)
    line(d,[(x+5,y) for x,y in pts],(240,189,102),5*s)
    # Leave space along the stipe for the olive bladders.
    n=5 if h>373 else 3
    for i in range(n):
        t=.12+.7*(i+U(-.18,.18))/n
        x1,y1=stem(t)
        sign=(-1)**i
        length=U(129,185)*s*(1-.33*t)
        x2=min(467,max(43,x1+sign*length))
        y2=max(28,y1-U(58,141)*s)
        neck=(x1+sign*12*s,y1-10*s)
        line(d,[(x1,y1),neck],(187,103,54),8*s)
        hue=col(c,U(.9,1.13)*(.89+.2*t))
        leaf(d,neck,(x2,y2),U(39,53)*s,hue,-sign*U(47,108)*s,U(-3,3))
    for j,t in enumerate((.34,.55,.76)):
        a,b=stem(t)
        r=(15+3*j)*s
        float_bladder(d,a,b,r,(189,132,60))
    # Finish with a broad flag, with no ring or bright point at the tip.
    top=stem(.79)
    end=(min(465,top[0]+91*s),516-h-36*s)
    leaf(d,top,end,37*s,c,-91*s,phase)

def paint(d,j):
    tones=[(173,141,61),(153,150,68),(183,128,53),(191,150,67)]
    c=tones[j%4]
    if 3<=j<12:
        if j in (3,6,11):kelp(d,col(c,.8),252,U(263,352),.74,-127)
        kelp(d,c,258,437,1,U(-42,52))
        return
    # Short blades in the shallows are still unbranched.
    low=j>=12
    for i in range(6 if low else 5):
        sign=(-1)**i
        x=U(217,295)
        base=(x,519)
        h=U(263,421) if i else 482
        dx=sign*U(50,193)
        end=(max(34,min(476,x+dx)),512-h)
        tone=R.choice([(154,133,61),(150,139,61),(129,136,68),(161,133,52)])
        if low: tone=mix(tone,(50,92,80),U(.16,.42))
        leaf(d,base,end,U(34,48),col(tone,U(.7,1.1)),U(-102,102),U(-3,3))

if __name__=='__main__':atlas('b',paint)
