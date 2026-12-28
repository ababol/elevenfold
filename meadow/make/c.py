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

def ribbon(x,y,dx,h,w,fall,k,mown=False):
    # A bronze leaf folds along a long bow. Its tip falls back to the ground.
    pal = rng.choice([('3f4a27','777339','d7944f'),('43372d','894b34','da784b'),
                      ('364824','698431','b09f42'),('592d36','a34d3f','e2835e')])
    if mown:
        pal=('324827','628036','a5b84a')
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
        shadow,body,face,light='94475b','be6b77','da8f93','fabaa7'
    else:
        shadow,body,face,light='955444','bd7859','e39970','fcc189'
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
    sign = -1 if n==1 else 1
    for j in range(56):
        x=r(55,431)
        ribbon(x,517,sign*r(-74,138),r(244,424),r(17,35),r(15,89),r(.78,1.01))
    for i in range(6):
        x=56+i*58+r(-22,19)
        y= [245,198,282,301,226,327][(i+n)%6]+r(-13,10)
        panicle(x if sign>0 else 488-x,y,sign,r(126,168),r(57,127)*[1,.89,.56][n],
                r(27,36)*[.95,1.06,1][n],r(.83,1.04),(i+n)%3!=0)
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
        cosmos(x,y,r(60,77)*(1-.19*i),n%4)

def paint(n):
    if n in (12,13):
        # Sparse sedges let the earth and old lawn show through on the waterline.
        for j in range(3):
            x=[101,226,365][j]+r(-24,24)
            crown=457 if j==n-11 else r(244,376)
            for i in range(11):
                dx=(i-5)*17+r(-20,17)
                h=crown-r(0,125)-abs(dx)*.58
                ribbon(x+r(-44,44),505,dx,h*1.14,r(12,21),r(4,63),r(.86,1.08),mown=i%4!=0)
        if n==12:
            panicle(170,228,1,206,173,27,.91,False)
    elif n<3:
        grass(n)
    elif n==3:
        for x,y,h,b,w,rose in [(69,301,145,67,33,0),(158,231,211,91,41,1),
                               (307,246,165,137,38,0),(201,327,154,136,35,1)]:
            panicle(x,y,1,h,b,w,1,rose)
    elif n<12:
        flowers(n)
    elif n==14:
        for i in range(82):
            ribbon(r(22,466),524,r(-63,74),r(161,530),r(16,28),r(23,69),r(.69,.94),mown=True)
    else:
        for x,col in [(128,'e95e77'),(384,'f09565')]:
            patch([(x-65,56),(x-22,40),(x-4,56),(x+31,34),(x+79,55),
                   (x+92,113),(x+48,152),(x-29,211),(x-78,128)],col)
            patch([(x-65,56),(x-33,104),(x-29,211),(x-78,128)],col,.75)
        for x in (128,384):
            patch([(x-81,463),(x-42,343),(x+86,313),(x-8,367)],'ffad7f')
            patch([(x-81,463),(x+29,383),(x+77,357),(x-32,439)],'d9675d')
    if n!=15:
        # Break the soil line into small rooted tufts. The bank shows some of the feet.
        fringe=Random(139+n)
        root=fringe.uniform
        for x in range(0,488,6):
            edge=abs((x-244)/244)**3
            skirt=24+15*sin(x*.057+n)+10*sin(x*.126+n)+root(-11,11)
            y=488-int(68*edge+skirt)
            lean=round(root(-6,6))
            pen.polygon([(x*S,488*S),((x+lean)*S,y*S),((x+lean+4)*S,(y-6)*S),
                         ((x+8)*S,488*S)],(0,0,0,0))
            bottom=min(488,y+int(root(9,24)))
            pen.rectangle((x*S,bottom*S,(x+6)*S,488*S),fill=(0,0,0,0))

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
