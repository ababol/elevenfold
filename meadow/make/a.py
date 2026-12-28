"""Paint wild grasses, poppies, ox-eyes and cornflowers with Pillow."""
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

def flower(x,y,R,kind):
    # Tip a whole corolla towards the viewer. Keep the centre even at small sizes.
    tilt = r(-.56,.56)
    squash = r(.64,.99)
    n = [5,11,9][kind]
    phase = r(0,2*pi)
    for i in sorted(range(n),key=lambda j: sin(phase+2*pi*j/n)):
        a = phase+2*pi*i/n+r(-.06,.06)
        length = R*r(.83,1.08)
        def p(u,v):
            dx = length*(u*cos(a)-v*sin(a))
            dy = length*(u*sin(a)+v*cos(a))*squash
            return (x+1.23*(dx*cos(tilt)-dy*sin(tilt)),y+.86*(dx*sin(tilt)+dy*cos(tilt)))
        def petal(points,c):
            patch([p(u,v) for u,v in points],c,k)
        k = r(.92,1.07)*(.98-.1*sin(a))
        if kind == 0:
            petal([(0,0),(.38,-.55),(.8,-.72),(1,-.38),(.96,-.16),
                   (1.05,.14),(.95,.5),(.69,.68),(.34,.52)],'ae3646')
            petal([(.27,0),(.72,-.63),(.96,-.4),(.93,-.14),(1.05,.14),
                   (.95,.5),(.71,.64)],'d85948')
            petal([(.55,-.18),(.99,-.35),(.95,-.14),(.78,-.11)],'ff9251')
            petal([(0,0),(.46,.19),(.31,-.04),(.42,-.22)],'831f39')
        elif kind == 1:
            petal([(.14,0),(.67,-.23),(1,-.17),(1.05,.09),(.84,.24),(.48,.16)],'d3be99')
            petal([(.28,0),(.67,-.23),(1,-.17),(1.05,.09),(.81,.11)],'f8eab9')
        else:
            petal([(0,0),(.8,-.39),(1.04,-.29),(.86,-.11),(1.16,.03),
                   (.87,.15),(.98,.37),(.56,.28)],'4453be')
            petal([(.34,0),(.79,-.32),(1.04,-.29),(.86,-.11),(1.16,.03),
                   (.87,.15),(.98,.37),(.69,.2)],'7194ec')
    w = R*[.26,.36,.33][kind]
    dot(x,y,w*1.25,w*.78,['38202c','ac5826','343075'][kind])
    dot(x-.09*w,y-.31*w,.95*w,.48*w,['683236','f5ad2f','5152a5'][kind])
    dot(x+.29*w,y-.56*w,.36*w,.28*w,['dda453','ffe676','b6cafc'][kind])

def blade(x,y,dx,h,w,k,arch=0):
    # A blade twists halfway up, showing its lighter underside.
    pal = rng.choice([('415a28','7c962e','b7c15b'),('324f2a','64862c','9bb951'),
                      ('465e28','889d31','b3c963'),('304d30','598331','94b85c')])
    x = min(462,max(26,x))
    dx = max(11-x,min(477-x,dx))
    arch = max(h-y+5,arch)
    bend = r(.27,.78)
    base = x,y
    a = x+dx*.17*bend,y-h*.39
    b = x+dx*.56*bend,y-h*.77
    c = x+dx*.75,y-h
    tip = x+dx,y-h+arch
    sign = 1 if dx>0 else -1
    def side(p,f):
        return p[0]+w*f*sign,p[1]+w*f*abs(dx/h)*.3
    patch([side(base,-.36),side(a,-.52),side(b,-.44),side(c,-.26),tip,
           side(c,.29),side(b,.56),side(a,.51),side(base,.36)],pal[0],k)
    patch([side(base,.12),a,side(b,-.09),side(c,-.26),tip,side(c,.29),
           side(b,.56),side(a,.51),side(base,.36)],pal[1],k)
    patch([side(a,-.5),side(b,-.44),side(c,-.26),tip,c,side(b,-.06)],pal[2],k)

def stem(x,y,dx,w,k,leaves):
    def p(t):
        return x-dx*(1-t*t),502-(502-y)*t
    for i in range(8):
        a,b=p(i/8),p((i+1)/8)
        patch([a,b,(b[0]+w,b[1]),(a[0]+w,a[1])],'718334',(.73+i*.065)*k)
        if i>=3:
            patch([a,b,(b[0]+w*.33,b[1]),(a[0]+w*.33,a[1])],'b8b949',k)
    for i in range(leaves):
        a,b=p(.18+.47*(i+r(0,.8))/leaves)
        d=(-1)**i*r(43,93)
        blade(a,b,d,r(72,123),r(15,27),k,r(-15,25))

def seeds(x,y,dx,z,k):
    # A spray of oat-like spikelets hanging from a branching stem.
    stem(x,y,dx,6.5*z,k,2)
    lean = dx*.006+r(-.29,.29)
    for j in range(6):
        def p(u,v):
            return x+z*(u*cos(lean)+v*sin(lean)),y+z*(u*sin(lean)-v*cos(lean))
        patch([p(-2.6,0),p(2.6,0),p(2.6,19),p(-2.6,19)],'bbab4f',k)
        a = (-1)**j*(1-j*.115)
        branch = a*r(18,38)
        patch([p(0,0),p(branch,22),p(branch,27),p(0,7)],'c7ab44',k)
        for f in ([.64,1.04] if j<4 else [1]):
            u,v = branch*f,23*f
            def flake(points,col):
                patch([p(u+i*a,v+t) for i,t in points],col,k)
            flake([(-3,-4),(6,2),(15,19),(4,16),(-5,7)],'b88936')
            flake([(-3,0),(6,6),(15,19),(4,16),(-5,7)],'e3c474')
            flake([(-4,6),(15,19),(4,16)],'f8e39c')
        x,y=p(0,16)
        lean+=dx*.00118
    patch([p(-3,-2),p(4,4),p(1,28),p(-6,13)],'efcc6a',k)

def grass(n):
    # Different crowns and broken margins keep the repeating squares out of sight.
    for i in range(7):
        x=44+i*66+r(-13,13)
        y=r(97,170)
        if i==n%4+2: y=7
        for j in range(9):
            root = .77*x+56+r(-26,26)
            dx = x-root+r(-77,77)
            h=490-y-r(-10,43)-j*r(8,26)
            blade(root,503,dx,max(h,88),r(13,25),r(.86,1.14),r(-14,50))
    for i in range([2,1,3][n]):
        x=[107,191,340][i]+r(-32,42)+n%2*137
        seeds(x,r(152,226),r(-60,64),r(.8,1.04),r(.74,.97))
    for j in range(62):
        x=r(16,470)
        blade(x,510,r(-104,98),r(106,276),r(14,32),r(.63,1.02),r(-16,37))

def bouquet(n):
    kind=[0,1,2,1][n%4]
    # These cells are taller than wide in the field.
    for i in range(13):
        blade(r(120,375),512,r(-108,104),r(97,237),r(17,32),r(.71,1),r(-25,40))
    pts = [(224,49),(102,134),(367,105)] if n<8 else [(310,51),(167,109),(391,169),(95,201)]
    if n%4==3:
        pts=[(320,56),(189,69),(90,147),(255,179),(398,132)]
    for j,(u,v) in enumerate(pts):
        x,y=u+r(-22,22),max(57,v+r(-10,10))
        stem(x,y,.58*(x-244),8,1,4)
        flower(x,y,r(42,54)*(1 if j==0 else .84),kind)

def paint(n):
    if n in (12,13):
        # Sparse sedges let the earth and old lawn show through on the waterline.
        for j in range(3):
            x=[101,226,365][j]+r(-24,24)
            crown=457 if j==n-11 else r(244,376)
            for i in range(11):
                dx=(i-5)*17+r(-20,17)
                h=crown-r(0,125)-abs(dx)*.58
                blade(x+r(-37,37),507,dx,h,r(11,21),r(.73,.98),r(-44,40))
    elif n<3:
        grass(n)
    elif n==3:
        for x,y,dx,z,k in [(85,244,-38,.94,.85),(162,148,-21,1.09,.98),
                          (219,184,19,.87,.82),(296,190,57,1.08,1.02),(365,243,29,.92,.89)]:
            seeds(x,y,dx,z,k)
    elif n<12:
        bouquet(n)
    elif n==14:
        for i in range(78):
            h=478-i*4+r(-23,13)
            blade(r(19,469),535,r(-56,56),h,r(13,30),r(.72,1.03),-47)
    else:
        for i,col in enumerate(('d54338','fff0b6')):
            x=128+256*i
            patch([(x-65,52),(x,38),(x+31,58),(x+73,55),(x+91,103),
                   (x+77,142),(x-28,213),(x-79,134)],col)
            patch([(x-65,52),(x-36,91),(x-28,213),(x-79,134)],col,.75)
        for x in (128,384):
            patch([(x-61,462),(x-40,365),(x+63,291),(x+31,394)],'d8a64d')
            patch([(x-61,462),(x-40,365),(x+63,291)],'ffe085')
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
    atlas.save(Path(__file__).resolve().parents[2]/'levels/01/tex/meadow-a.png')
