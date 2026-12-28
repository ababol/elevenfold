"""Bubble Trench. Paint folded seagrass blades and the little bubbles they catch."""
from pathlib import Path
from PIL import Image,ImageDraw
from math import sin,cos,pi,hypot,sqrt
import random as R
import numpy as np
U=R.uniform
S=3
def mix(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))
def col(c,l=1):
    return tuple(int(max(0,min(255,x*l))) for x in c)
def xy(p):
    return (p[0]*S,p[1]*S)
def poly(d,pts,c):
    d.polygon([xy(p) for p in pts],col(c))
def line(d,pts,c,w):
    d.line([xy(p) for p in pts],col(c),width=max(1,round(w*S)),joint='curve')
def dot(d,x,y,r,c,ratio=1):
    d.ellipse([xy((x-r,y-r*ratio)),xy((x+r,y+r*ratio))],col(c))
def bubble(d,x,y,r):
    dot(d,x,y,r,(85,171,205,225))
    dot(d,x,y,.86*r,(107,232,240,217))
    dot(d,x,y,.71*r,(52,128,171,78))
    dot(d,x+.11*r,y+.13*r,.59*r,(54,96,164,50))
    dot(d,x-.33*r,y-.45*r,.245*r,(223,250,255,255),.8)
    dot(d,x+.49*r,y+.42*r,.11*r,(169,230,252,238))
def atlas(letter,paint):
    out=Image.new('RGBA',(2048,2048))
    for j in range(16):
        R.seed(8130+113*j)
        pic=Image.new('RGBA',(512*S,512*S))
        d=ImageDraw.Draw(pic)
        if j==15:
            for i in range(4): bubble(d,128+(i%2)*256,128+i//2*256,100-4*i)
        else: paint(d,j)
        tile=np.array(pic.resize((512,512),Image.Resampling.LANCZOS))
        tile[:12]=tile[500:]=tile[:,:12]=tile[:,500:]=0
        # Bleed into the mip levels without touching coverage.
        mask=tile[:,:,3]>90
        rgb=tile[:,:,:3]
        for k in range(15):
            grown=mask.copy()
            for axis,delta in [(0,1),(0,-1),(1,1),(1,-1)]:
                take=np.roll(mask,delta,axis)&~grown
                rgb[take]=np.roll(rgb,delta,axis)[take]
                grown|=take
            mask=grown
        out.paste(Image.fromarray(tile),(512*(j%4),512*(j//4)))
    out.save(Path(__file__).resolve().parents[2]/'levels'/'08'/'tex'/('grass-'+letter+'.png'))

def ribbon(d,x,h,dx,w,sway,phase,pigment,pearl):
    # The long axis rolls. Light passes across the fold to the other edge.
    twist=U(-2,2)
    extent=U(3.7,6.6)
    freq=U(5.1,7.7)
    top=U(.18,.48)
    ribs=(-1,-.75,-.24,-.05,.08,.51,.86,1)
    def row(t):
        a=t*extent+twist
        r=w*(.64+.36*sin(a)**2)*(.34+.68*sin(pi*t*.84))*min(1,((1-t)*4.3)**.56)
        def centre(t):
            return x+dx*t**1.5+sway*t*sin(phase+t*freq),508-h*t
        cx,cy=centre(t)
        xl,yl=centre(t+.001)
        nx,ny=yl-cy,cx-xl
        length=hypot(nx,ny)
        return [(cx+v*r*nx/length,cy+v*r*ny/length) for v in ribs]
    last=row(0)
    pearlAt=R.randint(41,54)
    for n in range(1,65):
        t=n/64
        this=row(t)
        lit=sin(t*extent+twist)
        body=mix((13,48,81),pigment,min(1,t*1.47))
        body=mix(body,(134,243,210),max(0,(t-.60)*2.5)**2*top)
        f=.79+.14*sin(t*8+phase)+.15*t
        for i,v in enumerate([1.23+.18*lit,1+.28*lit,1.08+.31*lit,1.26,.91-.26*lit,.84-.23*lit,1.08-.23*lit]):
            c=col(body,v*f) if i else col(mix(body,(155,247,218),.53+.4*t),.78+.22*t)
            poly(d,[last[i],last[i+1],this[i+1],this[i]],c)
        last=this
        if n==pearlAt: edge=this[0]
    if pearl:
        bubble(d,*edge,U(14,18))
        if U(0,1)<.53: bubble(d,*row((pearlAt-6)/64)[0],U(7,11))

def paint(d,j):
    low=j>=12
    mass=j<3 or low
    n=(7 if not low else 5) if mass else 4
    palette=[(30,170,133),(28,148,160),(40,179,156),(73,198,168),
             (75,199,147),(45,187,190),(93,211,183),(51,159,186)]
    p=palette[j if j<8 else j-4 if j<12 else [2,0,1][j-12]]
    for i in range(n):
        k=2*i/(n-1)-1
        x=256+k*38
        h=U(312,463) if i!=j%n else 482
        dx=k*(142 if mass else 112)+U(-13,13)
        w=U(33,47) if low else U(23,36) if mass else U(29,42)
        ph=U(0,6.28)
        pigment=col(mix(p,R.choice(palette[:4]),U(0,.35)),U(.76,1.08))
        ribbon(d,x,h,dx,w,U(17,35),ph,pigment,not mass and i==j%n)
if __name__=='__main__': atlas('a',paint)
