"""Feather garden. Crinoids, fans and paired rows of polyps on sea pens."""
from pathlib import Path
import runpy
from math import sin,cos,pi,hypot,sqrt
import random as R
art=runpy.run_path(str(Path(__file__).with_name('08-a.py')))
atlas,mix,col,line,poly,dot,U,bubble=[art[k] for k in ('atlas','mix','col','line','poly','dot','U','bubble')]

def plume(d,base,h,angle,bend,w,tone,fringe=1):
    x,y=base
    length=int(h/8)
    def centre(t):
        theta=angle+bend*t
        return (x+h*(cos(angle)-cos(theta))/bend,y+h*(sin(angle)-sin(theta))/bend)
    def hue(t):
        return mix(mix((71,43,99),tone,min(1,t*1.58+.18)),(255,215,201),.38*t**3)
    pts=[centre(j/48) for j in range(49)]
    line(d,pts,col(hue(.38),.87),w*.23)
    for i in range(length):
        t=i/length
        p,q=centre(t)
        line(d,[(p,q),centre((i+1)/length+.003)],hue(t),w*.135+1)
        if i<length*.085:continue
        for sign in (-1,1):
            shoulder=(sin(pi*t)**.58)*w*U(.84,1.14)
            a=angle+bend*t
            ex,ey=cos(a)*sign,sin(a)*sign
            vx,vy=sin(a),-cos(a)
            def point(u,v):
                return (p+shoulder*(ex*u+vx*v),q+shoulder*(ey*u+vy*v))
            r=U(.79,1.08)
            fleck=hue(t)
            c=col(fleck,U(.81,1.02)+.08*sign)
            tip=point(r,fringe)
            poly(d,[(p,q),point(.57,.03),tip,point(.74,fringe*.89),point(.4,.36)],c)
            line(d,[point(.13,.04),point(.7,.44*fringe),tip],col(fleck,1.13),max(2,w*.104))
            dot(d,*tip,U(.057,.104)*w,mix(fleck,(251,203,195),U(.21,.62)))
    line(d,[centre(j/24) for j in range(13,25)],col(hue(.78),1.1),w*.074)
    dot(d,*pts[-1],w*.145,mix(tone,(255,225,230),.64))

def crown(d,x,y,h,c,num,wide=1):
    # Outer arms curl down, inner arms curl back over the disc.
    for j in sorted(range(num),key=lambda j:-abs(j-(num-1)/2)):
        f=2*j/(num-1)-1
        a=f*.73*wide
        arc=f*1.48*wide+U(-.36,.36)
        ink=col(c,U(.84,1.08)*(1-.11*abs(f)))
        plume(d,(x,y),h*U(.83,1.05)*(1-.20*abs(f)),a,arc,h*U(.073,.123),ink)
    dot(d,x,y,.058*h,col(c,.76))

def paint(d,j):
    tones=[(207,123,167),(195,144,233),(239,134,124),(157,137,231)]
    tone=tones[j%4]
    if j in (4,8,7,11):
        # A feather star balances on a stalk above a lower rosette.
        x=U(238,269)
        y=301 if j<8 else 279
        line(d,[(252,514),(242,448),(x,y)],(118,71,120),19)
        line(d,[(258,514),(248,448),(x+3,y)],(196,117,148),6)
        crown(d,251,481,174,col(tone,.79),8)
        crown(d,x,y,y-37,tone,11 if j<8 else 15,.94 if j<8 else .9)
    elif j in (3,5,6,9,10):
        for i,k in enumerate([-1,1,0]):
            h=(U(254,365) if k else 461)
            c=col(tone if j!=3 else (220,139,139),1 if not k else U(.73,.96))
            plume(d,(250+k*32,503),h,.37*k+U(-.15,.15),U(-.37,.37),U(41,58),c,U(.61,1.13))
    else:
        # Cool, low soft coral, kept dark beneath the crowns.
        for i in range(3):
            x=256+(-1+i)*77
            ink=R.choice([(43,157,150),(39,127,148),(63,136,157),(56,144,127)])
            if j==2:ink=mix(ink,(119,96,164),.41)
            crown(d,x,508,U(291,342) if i!=1 else 460,ink,8,.36 if i!=1 else .44)
        for i in range(5):
            x=U(98,401)
            crown(d,x,504,U(120,248),R.choice([(58,135,146),(50,166,154),(57,116,137)]),7,.61)
        if j==13:crown(d,225,402,190,(170,113,193),9)
if __name__=='__main__':atlas('c',paint)
