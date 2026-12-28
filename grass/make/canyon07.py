"""Drawing tools for the Canyon of Twins. Coordinates in a 512 square, y up."""
from PIL import Image, ImageDraw, ImageColor
from pathlib import Path
import numpy as np
from random import uniform as R, choice, seed, random
from math import sin, cos, pi, sqrt, hypot
base = Path(__file__).resolve().parents[2]/'levels/07/tex'
atlas = Image.new('RGBA',(2048,2048))
S=2
def rgb(c):
    return ImageColor.getrgb('#'+c) if isinstance(c,str) else c
def scale(c,v):
    return tuple(min(255,max(0,round(k*v))) for k in rgb(c))
def mix(a,b,t):
    return tuple(round(i+(j-i)*t) for i,j in zip(rgb(a),rgb(b)))
def point(p):
    return (round(S*p[0]),round(S*(499-p[1])))
def poly(ps,c):
    pen.polygon([point(p) for p in ps],rgb(c))
def line(ps,c,w):
    pen.line([point(p) for p in ps],rgb(c),max(1,round(w*S)),joint='curve')
def lens(x,y,w,h,ang,c,shine=0):
    # Ellipse with the long axis along (cos,sin).
    a,b=cos(ang),sin(ang)
    ps=[(x+w*a*cos(i*pi/8)-h*b*sin(i*pi/8),y+w*b*cos(i*pi/8)+h*a*sin(i*pi/8)) for i in range(16)]
    poly(ps,c)
    if shine:poly(ps[:9],scale(c,1+shine))
def curve(a,b,c,t):
    r=1-t
    return (r*r*a[0]+2*r*t*b[0]+t*t*c[0],r*r*a[1]+2*r*t*b[1]+t*t*c[1])
def blade(a,b,c,w,col,light=.24,tip=.02,n=12,bulge=.2):
    # Fold along a midrib with the bright face narrowing at the end.
    ps=[];left=[];right=[]
    for i in range(n+1):
        t=i/n
        x,y=curve(a,b,c,t)
        dx=(b[0]-a[0])*(1-t)+(c[0]-b[0])*t
        dy=(b[1]-a[1])*(1-t)+(c[1]-b[1])*t
        r=w*.5*(1-t+t*tip+bulge*sin(pi*t))/max(.001,hypot(dx,dy))
        ps.append((x,y));left.append((x-dy*r,y+dx*r));right.append((x+dy*r,y-dx*r))
    poly(left+right[::-1],col)
    if light:poly(left+ps[::-1],scale(col,1+light))
def paint(letter,draw):
    global pen
    for i in range(16):
        seed(777+i)
        im=Image.new('RGBA',(512*S,512*S))
        pen=ImageDraw.Draw(im)
        draw(i)
        im=im.resize((512,512),Image.Resampling.LANCZOS)
        atlas.paste(im.crop((12,12,500,500)),(512*(i%4)+12,512*(i//4)+12))
    # Carry colour across transparent texels before the GPU makes mip levels.
    a=np.array(atlas)
    mask=a[:,:,3]>26
    for step in (1,1,1,1,2,2,4,4,8,16,32):
        for axis in (0,1):
            for d in (step,-step):
                live=np.roll(mask,d,axis)
                use=live&~mask
                np.copyto(a[:,:,:3],np.roll(a[:,:,:3],d,axis),where=use[:,:,None])
                mask|=live
    Image.fromarray(a).save(base/('grass-'+letter+'.png'))
def petal(x,y,angle,length,width,color,skew=0):
    # A scalloped end and a pair of fluted creases.
    u,v=cos(angle),sin(angle)
    def p(t,w):
        w=w*width+skew*t*t
        return (x+length*t*u-w*v,y+length*t*v+w*u)
    poly([p(0,0),p(.41,-.68),p(.72,-1),p(.91,-.83),p(1,-.38),p(.91,0),p(.98,.56),p(.86,.95),p(.55,.89)],color)
    poly([p(0,0),p(.71,.34),p(.98,.56),p(.86,.95),p(.55,.89)],scale(color,1.14))
    poly([p(0,0),p(.48,-.38),p(.83,-.57),p(.3,-.03)],scale(color,.81))
    line([p(.71,-.92),p(.9,-.79),p(1,-.38),p(.91,0),p(.98,.56)],mix(color,'fff2e0',.32),max(1,width*.107))

def fan(x,y,angle,length,width,color,count=7,spread=1.38):
    # Radial leaves share a short stalk. Paint the shaded rear ones first.
    for j in sorted(range(count),key=lambda j:-abs(j-count*.5)):
        t=(j/(count-1)-.5)*2
        a=angle+t*spread
        q=length*(1-.35*t*t)*R(.84,1.1)
        ex,ey=x+cos(a)*q,y+sin(a)*q
        blade((x,y),(x+q*.5*cos(a-t*.19),y+q*.5*sin(a-t*.19)),(ex,ey),
              width*R(.74,1.07),scale(color,(1.02-.21*t*t)*R(.88,1.12)),.26,.12,7,1.74)
