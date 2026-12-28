"""Paint the Sleeping Hills atlas. Coordinates are in the live part of a 512px tile."""
from pathlib import Path
import math as m
import random as rng
import numpy as np
from PIL import Image, ImageDraw

R=rng.uniform
S=2
def rgb(c):
    return tuple(bytes.fromhex(c)) if isinstance(c,str) else c
def mix(a,b,t):
    t=min(1,max(0,t))
    return tuple(round(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))
def mul(c,t):
    return tuple(min(255,round(x*t)) for x in rgb(c))
def point(x,y): return round(S*x),round(S*y)
def dot(x,y,r,c):
    pen.ellipse([point(x-r,y-r),point(x+r,y+r)],fill=rgb(c))

# A folded leaf or petal. Paint the two planes, a fine edge and a broken central ridge.
def ribbon(p,q,end,w,root,mid,tip,shape=.86,fold=.18,stem=False):
    x,y=p; a,b=q; u,v=end
    prev=None
    for j in range(25):
        t=j/24; l=1-t
        cx=x*l*l+2*a*t*l+u*t*t; cy=y*l*l+2*b*t*l+v*t*t
        ang=m.atan2((v-b)*t+(b-y)*l,(u-a)*t+(a-x)*l)
        r=w*((1-.59*t) if stem else max(0,m.sin(m.pi*(.06+.94*t)))**shape)
        dx=m.sin(ang)*r; dy=-m.cos(ang)*r
        skew=.25*m.cos(t*4.2)
        row=[point(cx+dx*d,cy+dy*d) for d in (-1,-.84,skew-.09,skew+.07,1)]
        col=mix(root,mid,t*1.85) if t<.54 else mix(mid,tip,(t-.54)/.46)
        if prev:
            for i,f in enumerate((1+fold,.98-fold*.6,1+fold*1.4,1+fold*.36)):
                pen.polygon([prev[i],prev[i+1],row[i+1],row[i]],fill=mul(col,f))
        prev=row

def fan(x,y,h,n,spread,palette,width=1):
    for i in range(n):
        base,mid,tip=rng.choice(palette)
        t=R(-1,1)
        dx=spread*t; p=x+R(-.26,.26)*spread
        end=min(486,max(2,x+dx))
        height=h*(1-.5*abs(t))*R(.61,1.03)
        ribbon((p,y),(p+.17*dx,max(21,y-height*R(.86,1.48))),(end,max(5,y-height)),
               width*R(13,24),base,mid,tip,R(.58,.93),R(.09,.15))

def pearl(x,y,r,turn):
    for i in [0,2,4,1,3,5]:
        angle=turn+i*m.pi/3
        dx=r*m.sin(angle)
        dy=-r*m.cos(angle)*.68-r*.15
        ribbon((x,y),(x+.52*dx,y+.5*dy+r*.11),(x+dx,y+dy),
               r*.223,'ffd6a2','fffdf6','fffffd',.93,.072)
    dot(x,y,r*.115,'efad52')
    for j in range(5):
        dot(x+.105*r*m.sin(1.257*j),y+.067*r*m.cos(1.257*j),.035*r,'fff2b0')

leaves=[('5a7376','99bba8','d5e6ca'),('5c7184','9ebcb1','cae2de'),
        ('575e85','a1aebf','d9d4eb'),('57717a','a4c4ae','d0e7ce')]
def tile(i):
    if i<4 or i in [12,13,14]:
        fan(244,510,498,12,243,leaves,.99)
        fan(244,511,346,5,248,leaves,.88)
        return
    x=R(185,306)
    y=R(111,142)
    fan(244,502,202,9,209,leaves,.86)
    ribbon((244,517),(x+R(-54,54),321),(x,y),8,'52698a','60908b','aea262',stem=True)
    for k in [-1,1]:
        ribbon(((244+x)*.5,364), (x+k*45,268),(x+k*R(73,134),y+R(69,160)),12,*rng.choice(leaves))
    pearl(x,y,R(97,119),R(-.51,.51))
    fan(244,518,163,6,205,leaves,.81)

def atlas(letter,paint):
    global pen
    rng.seed(1297+ord(letter))
    out=Image.new('RGBA',(2048,2048))
    for i in range(16):
        im=Image.new('RGBA',(488*S,488*S))
        pen=ImageDraw.Draw(im)
        if i==15:
            for j in range(4):
                x=116+256*(j%2); y=116+256*(j//2)
                ribbon((x-46,y+74),(x+64,y+30),(x+53,y-85),49,'ffb15e','fff0d6','fffefa',.72)
        else: paint(i)
        out.paste(im.resize((488,488),Image.Resampling.LANCZOS),(12+512*(i%4),12+512*(i//4)))
    # Carry the nearest painted colour into transparent texels for the smaller mip levels.
    a=np.array(out)
    valid=a[:,:,3]>30
    for _ in range(15):
        for axis in (0,1):
            for d in (-1,1):
                at=np.roll(valid,d,axis)&~valid
                yy,xx=np.where(at)
                a[yy,xx,:3]=a[(yy-d*(axis==0))%2048,(xx-d*(axis==1))%2048,:3]
                valid|=at
    Image.fromarray(a).save(Path(__file__).resolve().parents[2]/'levels'/'sky'/'tex'/('grass-'+letter+'.png'))

if __name__=='__main__': atlas('a',tile)
