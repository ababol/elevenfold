"""Paint rose feather grass and cosmos with Pillow."""
from pathlib import Path
from math import sin, cos, pi
from random import Random
from PIL import Image, ImageDraw

rng = Random(134)
r = rng.uniform

def tint(rgb, gain=1):
    if isinstance(rgb, str):
        rgb = bytes.fromhex(rgb)
    return tuple(min(255,round(c*gain)) for c in rgb)

def patch(points, col, gain=1):
    pen.polygon([(x*S,y*S) for x,y in points], tint(col,gain))

def dot(x,y,w,h,col):
    pen.ellipse(((x-w)*S,(y-h)*S,(x+w)*S,(y+h)*S),tint(col))


def strip(at,lo,hi,col,k=1,start=0,end=1,count=10):
    t = [start+(end-start)*i/count for i in range(count+1)]
    patch([at(f,lo) for f in t]+[at(f,hi) for f in reversed(t)],col,k)

def ribbon(x,y,dx,h,w,fall,k):
    # A bronze leaf folds along a long bow. Its tip falls back to the ground.
    pal = rng.choice([('403e29','7f5a2c','d7944f'),('56332d','864031','d66942'),
                      ('354628','62732e','b89c43'),('592d36','a34d3f','e2835e')])
    dx=min(469-x,max(19-x,dx))
    def at(t,u):
        width = u*w*(1-t**1.65)
        return (x+dx*t**1.62+width, y-h*t*(1.72-.72*t)+fall*t**4+width*dx/h*t)
    strip(at,-.47,.5,pal[0],k)
    strip(at,-.46,.06,pal[1],k)
    strip(at,.06,.36,pal[1],k,.47,.86)
    strip(at,-.45,-.08,pal[2],k,.34)

def panicle(x,y,sign,h,b,w,k,rose):
    # From the planted foot through the first bend and on into a soft hooked tip.
    base = x-sign*43
    def stem(t,u):
        return base+sign*43*t**2+u,506+(y-506)*t
    strip(stem,-3,3,'98483a',k)
    strip(stem,-2.8,-.25,'e59657',k,.25)
    for i in range(3):
        a,c=stem(.16*i,0)
        ribbon(a,c,r(42,109)*(-1)**i,r(95,164),r(15,26),r(6,54),k)
    if rose:
        shadow,body,face,light='a04457','cd676f','e78986','ffb397'
    else:
        shadow,body,face,light='9b4c39','c36b49','e69463','ffb474'
    def at(t,u):
        width=w*(.06+max(0,sin(pi*t))**.67)
        a=t*1.35+.19
        return (x+sign*(b*(.28*t+.72*t*t)+width*u*cos(a)),
                y-h*t*(1.94-.94*t)+width*u*sin(a))
    strip(at,-.69,.67,shadow,k)
    strip(at,-.61,.26,body,k)
    for j in range(12):
        t=.78*j/11
        for side in (-1,1):
            # Layer whole tapered tufts, each split into two or three locks.
            end=min(1,t+r(.23,.36))
            length=r(.66,.93)*side
            mid=(end+t)/2
            col=face if side<0 else body
            tone=k*r(.91,1.04)*(.88+.25*t)
            patch([at(t,-.12*side),at(mid,length*.68),at(end,length),
                   at(mid,.25*length),at(t+.04,-.2*side)],col,tone)
            for i in range(3):
                top=min(1,end+r(-.06,.08))
                u=length*r(.79,1.33)
                patch([at(t,.22*length),at(top,u),at(mid,.67*length)],
                      light if side<0 else face,tone)
            if side<0:
                patch([at(t,0),at(mid,-.34),at(end,-.53),at(mid,-.14)],face,tone*1.04)
    patch([at(.6,.11),at(.91,-.45),at(1.055,-.84),at(.95,.12)],face,k)
    patch([at(.81,-.44),at(1.055,-.84),at(.93,-.62)],light,k)

def grass(n):
    short = n>=12
    sign = -1 if n in (1,13) else 1
    for j in range(56):
        x=r(55,431)
        ribbon(x,517,sign*r(-74,138),r(244,424),r(17,35),r(15,89),r(.78,1.01))
    if not short:
        for i in range(6):
            x=56+i*58+r(-22,19)
            y= [245,198,282,301,226,327][(i+n)%6]+r(-13,10)
            panicle(x if sign>0 else 488-x,y,sign,r(127,167),r(62,125),
                    r(27,36),r(.83,1.04),(i+n)%3!=0)
    else:
        for i in range(3):
            x=92+103*i
            panicle(x if sign>0 else 488-x,190+i*37,sign,168,139,28,.94,i==1)
    for j in range(55):
        ribbon(r(29,459),514,sign*r(-102,119),r(124,239),r(21,32),r(7,81),r(.66,.93))

def cosmos(x,y,R,kind):
    deep,face,light=[('91314a','df5574','ff9c97'),('b64e43','f58b64','ffc485'),
                     ('802149','c93d65','fb7696'),('ae4d57','ed8783','ffc7ac')][kind]
    tilt=r(-.56,.54)
    squash=r(.45,.63)
    phase=r(0,pi)
    for i in sorted(range(8),key=lambda j:sin(phase+j*pi/4)):
        a=phase+i*pi/4+r(-.07,.07)
        span=R*r(.93,1.07)
        def p(u,v):
            dx=span*(u*cos(a)-v*sin(a))
            dy=span*(u*sin(a)+v*cos(a))*squash
            return x+dx*cos(tilt)-dy*sin(tilt),y+dx*sin(tilt)+dy*cos(tilt)
        k=r(.92,1.03)*(.96-.09*sin(a))
        def petal(pts,col):
            patch([p(u,v) for u,v in pts],col,k)
        petal([(0,0),(.62,-.38),(.91,-.31),(1,.19),(.76,.46),(.45,.32)],deep)
        petal([(.17,0),(.62,-.38),(.91,-.31),(1,-.15),(.93,-.04),(1.05,.05),
               (.97,.31),(.73,.38)],face)
        petal([(.48,-.13),(.91,-.31),(1,-.15),(.93,-.04)],light)
        petal([(.17,0),(.62,.11),(.45,.14)],deep)
    dot(x,y,R*.25,R*.17,'7a312e')
    dot(x,y-R*.05,R*.2,R*.15,'db7a2c')
    dot(x-R*.04,y-R*.12,R*.147,R*.075,'ffcd64')

def flowers(n):
    for i in range(12):
        ribbon(r(145,351),514,r(-145,145),r(133,266),r(15,27),r(8,50),r(.66,.96))
    count=1 if n in (5,6,8,11) else 2
    for i in range(count):
        x=(238 if count==1 else 168+i*169)+r(-35,35)
        y=[62,r(113,169)][i]
        def stem(t,u):
            return 241+(x-241)*t+u+(-1)**i*44*sin(pi*t),505+(y-505)*t
        strip(stem,-4,4,'773634')
        strip(stem,-4,-1,'d28953')
        for side in (-1,1):
            a,b=stem(r(.43,.69),0)
            for j in range(3):
                ribbon(a,b,side*(36+j*33),r(37,76),11,r(6,33),1.04)
        cosmos(x,y,r(59,73)*(1-.19*i),n%4)

def paint(n):
    if n<3 or n in (12,13):
        grass(n)
    elif n==3:
        for x,y,h,b,w,rose in [(51,280,157,83,39,0),(134,226,197,163,43,1),
                               (310,283,163,146,36,0),(239,329,139,122,39,1)]:
            panicle(x,y,1,h,b,w,1,rose)
    elif n<12:
        flowers(n)
    elif n==14:
        for i in range(82):
            ribbon(r(22,466),524,r(-63,74),r(161,530),r(16,28),r(23,69),r(.69,.94))
    else:
        for x,col in [(128,'e95e77'),(384,'f6a069')]:
            patch([(x-65,56),(x-22,40),(x-4,56),(x+31,34),(x+79,55),
                   (x+92,113),(x+48,152),(x-29,211),(x-78,128)],col)
            patch([(x-65,56),(x-33,104),(x-29,211),(x-78,128)],col,.75)
        for x in (128,384):
            patch([(x-81,463),(x-42,343),(x+86,313),(x-8,367)],'ffad7f')
            patch([(x-81,463),(x+29,383),(x+77,357),(x-32,439)],'d9675d')
    if n!=15:
        # Fray exposed feet and keep a few tall points inside the live area.
        for x in range(0,488,5):
            y=int(476+9*sin(x*.049)+r(-19,12))
            pen.polygon([(x*S,488*S),((x+3)*S,y*S),((x+6)*S,488*S)],(0,0,0,0))

# Propagate solid colour into the transparent gutter for texture filtering.
def bleed(im):
    import numpy as np
    a=np.array(im)
    y,x=np.indices(a.shape[:2],dtype=np.int16)
    solid=a[:,:,3]>=240
    left=np.maximum.accumulate(np.where(solid,x,-1000),axis=1)
    right=np.minimum.accumulate(np.where(solid,x,1500)[:,::-1],axis=1)[:,::-1]
    near=np.where(x-left<right-x,left,right)
    d=np.minimum(abs(x-near),100)**2
    best=np.full_like(x,225)
    xx,yy=x.copy(),y.copy()
    for j in range(-14,15):
        row=(y+j).clip(0,511)
        cost=d[row,x]+j*j
        closer=cost<best
        best=np.minimum(cost,best)
        xx=np.where(closer,near[row,x],xx)
        yy=np.where(closer,row,yy)
    mask=~solid
    a[mask,:3]=a[yy[mask],xx[mask],:3]
    return Image.fromarray(a)

S=3
if __name__ == '__main__':
    atlas=Image.new('RGBA',(2048,2048))
    for n in range(16):
        w=512 if n==15 else 488
        art=Image.new('RGBA',(w*S,w*S))
        pen=ImageDraw.Draw(art)
        paint(n)
        cell=Image.new('RGBA',(512,512))
        cell.paste(art.resize((w,w),Image.Resampling.LANCZOS),((512-w)//2,)*2)
        atlas.paste(bleed(cell),(512*(n%4),512*(n//4)))
    atlas.save(Path(__file__).resolve().parents[2]/'levels/01/tex/meadow-c.png')
