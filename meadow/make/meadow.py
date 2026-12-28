"""Paint wild grasses, poppies, ox-eyes and cornflowers with Pillow."""
from pathlib import Path
from math import sin, cos, pi, hypot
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

def flower(x,y,R,kind,profile=0):
    # Tip a whole corolla towards the viewer. Keep the centre even at small sizes.
    tilt = r(-.56,.56)
    squash = [.82,.45,.6,.93][profile]
    if kind==0 and profile in (1,2):
        # Show a pleated cup from the side among the open faces.
        def cup(pts,col):
            patch([(x+R*(u*cos(tilt)-v*sin(tilt)),y+R*(v*cos(tilt)+u*sin(tilt))*.82)
                   for u,v in pts],col)
        cup([(-1.16,-.51),(-.78,-.89),(-.14,-1),(.1,-.77),(.85,-.83),
             (1.22,-.41),(.56,.38),(.03,.61),(-.62,.36)],'e56b55')
        cup([(-1.16,-.51),(-.74,-.7),(-.1,-.42),(.58,-.16),(1.22,-.41),
             (.84,.31),(.26,.65),(-.39,.54),(-.89,.16)],'ae3847')
        cup([(-.48,.46),(-.85,-.4),(-.31,-.28),(.11,.64)],'d95548')
        cup([(.15,.43),(.31,-.51),(.77,-.36),(1.22,-.41),(.67,.27)],'f58560')
        cup([(.72,-.36),(1.22,-.41),(.95,-.16)],'ffb87b')
        return
    n = [5,12,8][kind]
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
                   (1.05,.14),(.95,.5),(.69,.68),(.34,.52)],'a23e46')
            petal([(.27,0),(.72,-.63),(.96,-.4),(.93,-.14),(1.05,.14),
                   (.95,.5),(.71,.64)],'db604e')
            petal([(.55,-.18),(.99,-.35),(.95,-.14),(.78,-.11)],'ffad7c')
            petal([(.56,.1),(1.05,.14),(.95,.5),(.86,.54)],'f48769')
            petal([(.35,-.3),(.77,-.63),(.96,-.4),(.77,-.48)],'f5927a')
            petal([(0,0),(.46,.19),(.31,-.04),(.42,-.22)],'831f39')
        elif kind == 1:
            petal([(.14,0),(.67,-.23),(1,-.17),(1.05,.09),(.84,.24),(.48,.16)],'d3be99')
            petal([(.28,0),(.67,-.23),(1,-.17),(1.05,.09),(.81,.11)],'f8eab9')
        else:
            petal([(0,0),(.8,-.39),(1.04,-.29),(.86,-.11),(1.22,.03),
                   (.72,.15),(.98,.41),(.56,.28)],'4b54aa')
            petal([(.34,0),(.79,-.32),(1.04,-.29),(.86,-.11),(1.22,.03),
                   (.72,.15),(.98,.41),(.69,.2)],'719fe8')
    w = R*[.26,.36,.33][kind]
    dot(x,y,w*1.25,w*.78,['38202c','ac5826','342760'][kind])
    dot(x-.09*w,y-.31*w,.95*w,.48*w,['683236','f5ad2f','4b3b97'][kind])
    dot(x+.29*w,y-.56*w,.36*w,.28*w,['dda453','ffe676','b6cafc'][kind])

def blade(x,y,dx,h,w,k,arch=0,fringe=False):
    # The ridge rolls into the sun as the blade bows.
    dark,leaf,edge = rng.choice([('435525','719539','bdd157'),('2c532d','558938','9fbc58'),
                                ('445d29','829c37','c2ce69'),('2c502f','548941','9ac861')])
    # All blades in a clump spring from a small crown.
    if y>=500 and not fringe:
        slide=(244-x)*.74
        x+=slide
        dx-=slide
    dx = max(6-x,min(482-x,dx))
    # Use the crown height, independent of how far the tip hangs over.
    h = min(y-6,h)
    arch = max(0,min(.64*h,arch,abs(dx)*.73))
    apex = 1/(1+(arch/h)**.5) if arch else 1.36
    lift = h/(1-max(0,1-1/apex)**2)
    turn = r(.15,.43)
    curl = 1 if dx>0 else -1
    left,mid,right=[],[],[]
    for i in range(13):
        t=i/12
        u=x+dx*(turn*t+(1-turn)*t*t)
        v=y-lift*(1-(1-t/apex)**2)
        # Keep the blade broad as it turns over the bank.
        du=dx*(turn+2*(1-turn)*t)
        dv=-2*lift*(1-t/apex)/apex
        width=w*(.22+.8*sin(pi*t)**.6)*(1-t**4)*curl/max(1,hypot(du,dv))
        for out,a in [(left,-.5),(mid,.22*cos(5*t)),(right,.5)]:
            out.append((u-dv*width*a,v+du*width*a))
    patch(left+right[::-1],dark,k)
    patch(mid+right[::-1],leaf,k)
    patch(left[4:]+mid[:3:-1],edge,k)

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

def seeds(x,y,dx,z,k,kind):
    stem(x,y,dx,7*z,k,2)
    sign=1 if dx>0 else -1
    def p(u,v):
        return x+3.5*z+sign*z*(u-3+.18*v+.002*v*v), y-z*v
    def twig(a,b,w,c):
        patch([(a[0]-w,a[1]),(a[0]+w,a[1]),(b[0]+w,b[1]),(b[0]-w,b[1])],c,k)
    for i in range(6):
        twig(p(3,i*16),p(3,(i+1)*16),2.6*z,'d1b75c')
    if kind=='tail':
        # Bristles break the outline of one tapering, curved brush.
        for i in range(19):
            v=5*i
            w=(.24+.76*sin(pi*i/19)**.5)*10
            patch([p(-w,v),p(w,v),p(w*.85,v+12),p(-w*.8,v+13)],'bc8536',k)
            patch([p(-.35*w,v),p(w,v),p(w*.85,v+12),p(-.2*w,v+13)],'dbab49',k)
            for s in [-1,1]:
                patch([p(0,v),p(s*w,v),p(s*(w+6),v+r(12,26))],'f9d376',k)
        return
    # Open panicles. The outer spikelets hang below their branch.
    for j in range(6):
        v=j*16+r(-3,3)
        side=(-1)**j
        spread=(1-j*.082)*side*r(54,75)
        a,b,c=p(3,v),p(spread*.37,v+26),p(spread,v+r(33,40))
        twig(a,b,2.1*z,'cfa849')
        twig(b,c,2.1*z,'efca70')
        length=r(.77,1.11)*z
        def grain(points,col):
            patch([(c[0]+sign*side*i*length,c[1]+t*length) for i,t in points],col,k)
        if kind=='oat':
            grain([(0,-2),(-5,17),(5,30),(25,48),(16,19)],'b4782d')
            grain([(0,-2),(14,7),(19,25),(25,48),(9,25)],'efbb52')
            grain([(0,-2),(15,6),(19,25),(13,15)],'ffe39a')
            grain([(2,19),(11,28),(16,46)],'f3cb74')
        else:
            grain([(0,-2),(-12,10),(-11,21),(2,30),(14,18),(14,10)],'b48147')
            grain([(0,-2),(-12,10),(-2,20),(14,14),(12,5)],'ebc283')
            grain([(0,-2),(-12,10),(0,9),(12,5)],'ffe793')

def grass(n):
    sweep = [53, -46, 79][n]
    for i in range(6):
        x=60+i*74+r(-17,17)
        crown=[387,461,352][n]+r(-61,36)
        for j in range(8):
            root=.68*x+78-sweep*.54+r(-28,28)
            dx=x-root+r(-109,106)+sweep
            h=495 if j==0 and i==n+2 else crown-r(0,120)
            blade(root,503,dx,h,r(14,25),r(.79,1.08),r(-43,6)+abs(dx)*.14)
    if n==0:
        seeds(287,150,46,.9,.82,'tail')
    if n==2:
        seeds(181,156,-23,.86,.89,'quake')
    for j in range(39):
        blade(r(24,464),510,r(-153,153),r(121,274),r(14,33),r(.63,1.02),r(-42,66))

def bouquet(n):
    kind=n%4
    # These cells are taller than wide in the field.
    for i in range(13):
        blade(r(120,375),512,r(-108,104),r(97,237),r(17,32),r(.71,1),r(-25,40))
    pts = [(216,54),(93,114),(361,168)] if n<8 else [(312,50),(178,93),(378,186),(88,218)]
    for j,(u,v) in enumerate(pts):
        x,y=u+r(-17,17),max(54,v+r(-17,17))
        stem(x,y,.58*(x-244),8,1,4)
        flower(x,y,r(44,53)*[1,.74,.91,.65][j],kind,j)

def paint(n):
    if n in (12,13):
        # Three small fans share the slope. Stagger the roots to keep the
        # clump from coming to a point where the bank shows through.
        lean=-41 if n==12 else 33
        for j in range(3):
            x=[101,226,365][j]+r(-24,24)
            crown=487 if j==n-11 else r(331,423)
            for i in range(8):
                dx=(i-3.5)*52+r(-20,17)
                h=crown-r(0,106)-abs(dx)*.17
                base=244+(x-244)*.48+r(-22,22)
                blade(base,507,dx+lean,h,r(12,22),r(.86,1.13),r(-37,41)+abs(dx)*.49,fringe=True)
        for x,d in [(203,166),(264,-170),(230,232),(265,-242)]:
            blade(x,502,d,r(231,345),r(17,26),1.03,195,fringe=True)
        for i in range(9):
            blade(r(158,320),511,r(-163,156),r(120,226),r(17,24),r(.8,1),87,fringe=True)
        if n==13:
            stem(159,153,-72,8,.95,2)
            flower(159,153,25,1)
    elif n<3:
        grass(n)
    elif n==3:
        for args in [(125,201,-77,.95,.94,'oat'),(218,142,-29,1.09,1,'quake'),
                     (302,161,83,1.04,1.02,'oat')]:
            seeds(*args)
    elif n in (7,11):
        # The fourth drift is a patch of ripe grasses.
        for j in range(4):
            x=[101,174,289,370][j]
            y=[206,131,175,216][j]
            seeds(x,y,.6*(x-224),r(.85,1.02),r(.87,1.06),
                  'oat' if n==11 and j in [1,3] else 'tail')
    elif n<12:
        bouquet(n)
    elif n==14:
        for i in range(78):
            h=478-i*4+r(-23,13)
            blade(r(19,469),535,r(-56,56),h,r(13,30),r(.72,1.03),-47)
    else:
        for i,col in enumerate(('dd604b','f9eabc')):
            x=128+256*i
            patch([(x-65,52),(x,38),(x+31,58),(x+73,55),(x+91,103),
                   (x+77,142),(x-28,213),(x-79,134)],col)
            patch([(x-65,52),(x-36,91),(x-28,213),(x-79,134)],col,.75)
        for x in (128,384):
            patch([(x-61,462),(x-40,365),(x+63,291),(x+31,394)],'d8a64d')
            patch([(x-61,462),(x-40,365),(x+63,291)],'ffe085')
    if n!=15:
        # Break the soil line where the bank shows through.
        fringe=Random(139+n)
        root=fringe.uniform
        for x in range(0,488,8):
            edge=abs((x-244)/244)
            skirt=23+13*sin(x*.057+n)+10*sin(x*.126+n)+root(-12,10)
            y=488-int(51*edge**2+skirt)
            lean=round(root(-5,5))
            pen.polygon([(x*S,488*S),((x+lean)*S,y*S),((x+lean+4)*S,(y-19)*S),
                         ((x+10)*S,488*S)],(0,0,0,0))
            bottom=min(488,y+int(root(13,28)))
            pen.rectangle((x*S,bottom*S,(x+8)*S,488*S),fill=(0,0,0,0))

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
        rng.seed(134+n)
        w=512 if n==15 else 488
        art=Image.new('RGBA',(w*S,w*S))
        pen=ImageDraw.Draw(art)
        paint(n)
        cell=Image.new('RGBA',(512,512))
        cell.paste(art.resize((w,w),Image.Resampling.LANCZOS),((512-w)//2,)*2)
        atlas.paste(bleed(cell),(512*(n%4),512*(n//4)))
    # Preserve colour under transparent pixels for smaller mip levels.
    path=Path(__file__).resolve().parents[2]/'levels/01/tex/meadow.webp'
    tmp=path.with_suffix('.tmp')
    atlas.save(tmp, 'WEBP', quality=65, alpha_quality=25, method=6, exact=True)
    tmp.replace(path)
