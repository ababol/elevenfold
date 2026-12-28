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
    v=U(1.7,3.8)*pi
    b=U(.56,1.3)
    def pt(t):
        a=phase+t*v
        bend=sin(t*pi)*(curl*(1-t*1.35)+.14*w*sin(a))
        return x+t*dx+ex*bend,y+t*dy+ey*bend
    def coords(t):
        a=phase+t*v
        r=w*sin(pi*t)**.72*(.82-.22*cos(t*2*pi)+.23*sin(t*16+phase))
        p,q=pt(t)
        return [(p+ex*r*u*(1+.36*sin(a*b+u)),q+ey*r*u*(1+.36*sin(a*b+u))) for u in (-1,-.8,-.08,.06,.82,1)]
    last=coords(0)
    for i in range(1,38):
        t=i/37
        new=coords(t)
        f=cos(phase+t*v*.72)
        hue=mix((87,52,48),c,min(1,t*3))
        hue=mix(hue,(250,208,112),.34*t*t)
        for j,g in enumerate([1.13+.28*f,.92+.23*f,1.32,.84-.24*f,1.04-.19*f]):
            poly(d,[last[j],last[j+1],new[j+1],new[j]],col(hue,g))
        last=new

def float_bladder(d,x,y,w,c):
    # Slender, attached at the neck. Keep them darker than the coins.
    for i in range(8):
        r=w*(1-.105*i)
        dot(d,x-.051*i*w,y-.105*i*w,r,mix((110,53,42),c,sin(i*.23)),1.63)
    dot(d,x-.34*w,y-w,.21*w,(255,227,158),1.8)
    line(d,[(x+.8*w,y-.81*w),(x+.91*w,y),(x+.63*w,y+.98*w)],(242,179,93),.13*w)

def kelp(d,j,c,x,h,s,dx):
    phase=U(-1,1)
    def stem(t):
        return (x+dx*t+sin(phase+t*5.7)*31*s,516-h*t)
    pts=[stem(k/96) for k in range(97)]
    line(d,pts,(90,57,51),23*s)
    line(d,[(x+2,y) for x,y in pts],(169,97,46),14*s)
    line(d,[(x+3,y) for x,y in pts],(225,170,75),4*s)
    n=R.randint(4,5)
    for i in range(n):
        t=.10+.83*(i+U(-.19,.19))/n
        x1,y1=stem(t)
        sign=(-1)**i
        length=U(107,159)*s*(1-.33*t)
        x2=min(488,max(24,x1+sign*length))
        y2=max(27,y1-U(69,143)*s)
        neck=(x1+sign*12*s,y1-10*s)
        line(d,[(x1,y1),neck],(187,103,54),8*s)
        hue=col(c,U(.84,1.11)*(.72+.32*t))
        leaf(d,neck,(x2,y2),U(29,39)*s,hue,-sign*U(66,134)*s,U(-3,3))
        if i%2==0:
            float_bladder(d,*neck,U(19,24)*s,(224,158,78))
    a,b=stem(1)
    float_bladder(d,a,b,29*s,(229,158,82))
    art["bubble"](d,a-13*s,b-31*s,13*s)

def paint(d,j):
    tones=[(183,153,58),(168,164,72),(201,122,56),(211,168,77)]
    c=tones[j%4]
    if 3<=j<12:
        if j in (3,6):kelp(d,j,col(c,.76),230,U(252,364),.72,-98)
        kelp(d,j,c,258,430,1,U(-66,81))
        return
    # Short blades in the shallows are still unbranched.
    low=j>=12
    for i in range(8 if low else 7):
        sign=(-1)**i
        x=U(217,295)
        base=(x,519)
        h=U(263,421) if i else 482
        dx=sign*U(50,193)
        end=(max(34,min(476,x+dx)),512-h)
        tone=R.choice([(170,165,63),(157,155,73),(132,148,63),(190,143,54)])
        if low: tone=mix(tone,(50,92,80),U(.16,.42))
        leaf(d,base,end,U(32,54),col(tone,U(.7,1.1)),U(-146,146),U(-3,3))

if __name__=='__main__':atlas('b',paint)
