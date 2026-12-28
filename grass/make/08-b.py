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
        r=w*sin(pi*t)**.72*(.91-.07*cos(t*2*pi)+.24*sin(t*16+phase))
        p,q=pt(t)
        return [(p+ex*r*u*(1+.36*sin(a*b+u)),q+ey*r*u*(1+.36*sin(a*b+u))) for u in (-1,-.8,-.08,.06,.82,1)]
    last=coords(0)
    for i in range(1,38):
        t=i/37
        new=coords(t)
        f=cos(phase+t*v*.72)
        hue=mix((87,52,48),c,min(1,t*3))
        hue=mix(hue,(250,208,112),.34*t*t)
        for j,g in enumerate([1.37+.22*f,.91+.19*f,1.27,.77-.18*f,1.26-.19*f]):
            poly(d,[last[j],last[j+1],new[j+1],new[j]],col(hue,g))
        last=new

def float_bladder(d,x,y,w,c):
    # Slender, attached at the neck. Keep them darker than the coins.
    for i in range(8):
        r=w*(1-.105*i)
        dot(d,x-.051*i*w,y-.105*i*w,r,mix((110,53,42),c,sin(i*.23)),1.32)
    dot(d,x-.34*w,y-w,.21*w,(255,227,158),1.8)
    line(d,[(x+.8*w,y-.81*w),(x+.91*w,y),(x+.63*w,y+.98*w)],(242,179,93),.13*w)

def kelp(d,c,x,h,s,dx):
    phase=U(-.84,.84)
    def stem(t):
        return (x+dx*t+sin(phase+t*5.7)*31*s,516-h*t)
    pts=[stem(k/96) for k in range(97)]
    line(d,pts,(91,47,63),20*s)
    line(d,[(x+2,y) for x,y in pts],(169,97,46),14*s)
    line(d,[(x+5,y) for x,y in pts],(240,189,102),5*s)
    # Long paired straps stay low. Leave the chain of floats in silhouette.
    n=4 if h>373 else 3
    for i in range(n):
        t=.11+.49*(i+U(-.18,.18))/n
        x1,y1=stem(t)
        sign=(-1)**i
        length=U(104,158)*s*(1-.41*t)
        x2=min(467,max(43,x1+sign*length))
        y2=max(74,y1-U(108,158)*s)
        neck=(x1+sign*12*s,y1-10*s)
        line(d,[(x1,y1),neck],(187,103,54),8*s)
        hue=col(c,U(.84,1.11)*(.72+.32*t))
        leaf(d,neck,(x2,y2),U(32,44)*s,hue,sign*U(42,109)*s,U(-3,3))
    for j,t in enumerate((.62,.79,.978)):
        a,b=stem(t)
        r=(20+6*j)*s
        float_bladder(d,a,b,r,(227,149,69))
        if j==2:
            art['bubble'](d,a-.5*r,b-1.26*r,.74*r)
            art['bubble'](d,a+.4*r,b-1.55*r,.32*r)

def paint(d,j):
    tones=[(192,155,57),(164,169,72),(201,122,56),(210,164,72)]
    c=tones[j%4]
    if 3<=j<12:
        if j in (3,6,8,11):kelp(d,col(c,.8),252,U(263,352),.74,-127)
        kelp(d,c,258,437,1,U(15,77))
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
        tone=R.choice([(170,165,63),(157,155,73),(132,148,63),(190,143,54)])
        if low: tone=mix(tone,(50,92,80),U(.16,.42))
        leaf(d,base,end,U(31,43),col(tone,U(.7,1.1)),U(-102,102),U(-3,3))

if __name__=='__main__':atlas('b',paint)
