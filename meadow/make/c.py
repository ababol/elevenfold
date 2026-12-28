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

def ribbon(x,y,dx,h,w,fall,k,mown=False,bank=False):
    # A bronze leaf folds along a long bow. Its tip falls back to the ground.
    pal = rng.choice([('41562e','827d39','c59f51'),('495028','948247','cb9958'),
                      ('364824','698431','b09f42'),('465331','868443','cbab64')])
    if mown:
        pal=('3f5b2c','769643','afbc5b')
    if bank:
        pal=('2f5c3a','629948','acc86b')
    dx=min(469-x,max(19-x,dx))
    def at(t,u):
        width = u*w*(1-t**1.65)
        return (x+dx*t**1.62+width, y-h*t*(1.72-.72*t)+fall*t**4+width*dx/h*t)
    strip(at,-.47,.5,pal[0],k)
    strip(at,-.46,.06,pal[1],k)
    strip(at,.06,.36,pal[1],k,.47,.86)
    strip(at,-.45,-.08,pal[2],k,.34)

def plume(x,y,dx,h,w,colour,k=1):
    # A straw continues into a thin bent spine. Tapered sprays
    # split off it at different heights, leaving air between them.
    root=x-dx*.43
    def stem(t,u):
        return root+(x-root)*t*t+u,506+(y-506)*t
    strip(stem,-3.3,3.3,'908153',k)
    strip(stem,-3,1.3,'e3cb96',k,.23)
    shade,mid,lit,edge=[
        ('835562','bb8092','dfa7b2','f7d8ad'),
        ('88603d','c0895a','dfaa72','f1d59d'),
        ('786343','aa926f','cfb58a','ecd199')][colour]
    arc=min(.82,abs(dx)/247)
    sign=1 if dx>0 else -1
    def at(t,u):
        s=sign*w*u
        return (x+dx*t*(.37+.63*t)+s*(1-.83*arc*t),
                y-h*t*(1+.97*arc*(1-t))+w*u*arc*t)
    strip(at,-.18,.18,mid,k)
    # Fluffy centre and longer, lighter wisps on the side catching the sun.
    for i in range(7):
        a,b=i*.12,i*.12+.245
        width=.55*sin(pi*(a+.12))
        patch([at(a,0),at(a+.1,-width),at(b,0),at(a+.1,width)],mid,k)
    for i in range(12):
        t=i*.068
        for side in (-1,1):
            t0=t+r(-.027,.023)
            end=min(1.04,t0+r(.18,.34))
            reach=side*r(.63,1.36)*(.34+.68*sin(pi*(t0+.1)))
            centre=.5*(t0+end)
            tone=r(.87,1.07)*k
            patch([at(t0,0),at(centre,reach*.58),at(end,reach),
                   at(centre,reach*.23)],shade if side>0 else mid,tone)
            for j in range(3):
                tip=min(1.03,end+r(-.065,.063))
                width=reach*(.54+j*.43)
                patch([at(t0+.025,.02*side),at(centre,width*.56),
                       at(tip,width),at(centre,width*.26)],
                      (mid if side>0 else lit) if j!=2 else (lit if side>0 else edge),tone)
    if w>=18:
        # Gold just along the crest. Allow breaks between groups of filaments.
        for i in (.13,.21,.38,.48,.54,.67,.75):
            length=.25 if i<.7 else .21
            u=-.98*sin(pi*(i+.1))
            patch([at(i,-.23),at(i+.08,u*.74),at(i+length,u*1.29),
                   at(i+.11,u*.65)],edge,k)
    patch([at(.74,0),at(.91,-.22),at(1.025,0),at(.92,.13)],lit,k)

def tuft(x,h,span,count,olive=False):
    for i in range(count):
        d=r(-1,1)
        ribbon(x+r(-span*.47,span*.47),507,d*span,h*r(.61,1.09),
               r(10,15),r(8,78),r(.75,1.06),mown=olive)

def grass(n):
    for i in range(5):
        tuft(70+86*i,r(275,399),99,10)
    # A few barely open buds break the lip of the leaves.
    for i in range(3):
        plume(112+i*120,[158,128,199][(n+i)%3],r(-64,65),111,r(7,12),2,.87)
    for i in range(5):
        tuft(72+i*86,r(208,291),112,8,True)

def cosmos(x,y,R,kind):
    deep,face,light=[('844451','cb7c88','e9b3b0'),('ad8556','ead39c','f8e6bf'),
                     ('5e2230','943247','c5686d')][kind]
    tilt=r(-.39,.37)
    squash=r(.52,.72)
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

def flower(x,y,radius,kind):
    def stem(t,u):
        return 226+(x-226)*t+u+28*sin(pi*t),505+(y-505)*t
    strip(stem,-3.4,3.4,'716536')
    strip(stem,-3,-.6,'b49857')
    for side in (-1,1):
        a,b=stem(r(.39,.61),0)
        for j in range(3):
            ribbon(a,b,side*(36+j*26),r(37,76),10,r(6,33),1.04)
    cosmos(x,y,radius,kind)

def spray(n):
    # Keep a drift of plumes together with the same grouping as the flowers.
    # A field of mixed pink and bronze on every card would read as one colour.
    for j in range(3):
        tuft(110+129*j,r(202,290),104,5,olive=n==3)
    if n==3:
        # The waterline uses this cell too. Keep it open and olive.
        plume(143,247,-67,135,10,2,.86)
        plume(242,179,73,154,17,2,.94)
        plume(385,282,29,116,8,2,.8)
        return
    palette=n%2
    if n==4:
        plume(109,233,54,143,16,palette)
        plume(267,249,-129,228,35,palette)
        plume(348,263,76,160,20,palette,.95)
    elif n==5:
        plume(119,265,-63,150,18,palette)
        plume(282,239,102,181,25,palette)
        flower(176,60,61,1)
    elif n in (6,7):
        plume(124,264,-58,142,18,palette)
        plume(182,332,66,103,10,palette,.88)
        plume(192,251,109,218,30,palette)
        plume(376,253,-23,151,15,palette,.9)
    else:
        plume(101,236,-40,137,19,palette,.94)
        plume(239,241,-82,216,30,palette)
        plume(322,262,97,163,16,palette,.94)
        if n==9:
            flower(323,60,57,2)
        elif n==10:
            flower(116,57,62,0)
        elif n==11:
            flower(121,87,52,1)
            flower(300,62,55,0)
            flower(383,159,48,1)

def paint(n):
    if n in (12,13):
        # Sparse sedges let the earth and old lawn show through on the waterline.
        for j in range(3):
            x=[146,226,322][j]+r(-22,22)
            crown=457 if j==n-11 else r(244,376)
            for i in range(11):
                dx=(i-5)*19+r(-22,22)+(j-1)*38
                h=crown-r(0,125)-abs(dx)*.58
                ribbon(x+r(-33,33),505,dx,h*1.14,r(9,17),r(4,63),r(1,1.14),bank=True)
        if n==12:
            plume(177,192,109,162,22,0,1.01)
        # Keep the cut lawn on its own random sequence.
        state=rng.getstate()
        if n==13:
            plume(285,221,-122,159,18,0,.98)
        else:
            plume(305,242,80,134,13,1,.97)
        # Fine blades fan out from a tighter foot on the sloping bank.
        for i in range(31):
            x=144+i*6.6+r(-26,26)
            ribbon(x,505,x-245+r(-99,99),r(171,304),r(7,13),r(8,48),r(.89,1.15),bank=True)
        rng.setstate(state)
    elif n<3:
        grass(n)
    elif n<12:
        spray(n)
    elif n==14:
        for i in range(82):
            ribbon(r(22,466),524,r(-63,74),r(161,530),r(16,28),r(23,69),r(.69,.94),mown=True)
    else:
        for x,col in [(128,'c77984'),(384,'efd697')]:
            patch([(x-65,56),(x-22,40),(x-4,56),(x+31,34),(x+79,55),
                   (x+92,113),(x+48,152),(x-29,211),(x-78,128)],col)
            patch([(x-65,56),(x-33,104),(x-29,211),(x-78,128)],col,.75)
        for x in (128,384):
            patch([(x-81,463),(x-42,343),(x+86,313),(x-8,367)],'ecd29d')
            patch([(x-81,463),(x+29,383),(x+77,357),(x-32,439)],'c39777')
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
