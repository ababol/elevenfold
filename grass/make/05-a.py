"""Shore rushes. Paint split, folded blades and felted, silver-edged spadices."""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
random.seed(2689)
R=random.uniform
S=3
atlas=Image.new("RGBA",(2048,2048))

def tone(c,k=1):
    return tuple(int(min(255,max(0,t*k))) for t in c)

def mix(a,b,k):
    return tuple(x+(y-x)*k for x,y in zip(a,b))

def poly(points,c):
    pen.polygon([(round(x*S),round(y*S)) for x,y in points],tone(c))

def blade(x,y,h,dx,arc,w,c,curl=0):
    # The ridge rolls from one side to the other.
    phase=R(-2,3)
    ridge=R(.45,.94)
    for i in range(25):
        t=i/24
        a=x+t*(dx+arc*(1-t))
        b=y-h*t+curl*t**5
        r=w*(.6+.5*math.sin(3*t))*(1-t**3.8)*.5
        m=.62*math.sin(phase+4*t)
        p=[(a+f*r,b+f*r*(dx+(1-2*t)*arc)/h) for f in [-1,m-.12,m,1]]
        if i:
            col=tone(c,(.59+.61*t+.14*math.sin(t*5+phase)))
            if curl:
                col=mix(col,(48,104,101),.86*max(0,1-t*1.29))
                col=mix(col,(239,207,149),.66*t**3)
            for j,k in enumerate([ridge,1.44,1.12]):
                poly([last[j],last[j+1],p[j+1],p[j]],tone(col,k))
        last=p

def rush(x,y,h,dx,w,silver):
    length=R(.201,.261)
    arc=R(-36,35)
    def at(t,u=0):
        return (x+t*(dx+arc*(1-t))+w*u,y-h*t)
    def vein(a,b,c,top):
        pts=[at(top*i/16,a) for i in range(17)]+[at(top*i/16,b) for i in reversed(range(17))]
        poly(pts,c)
    vein(-.167,.167,(153,113,80),1.028)
    vein(.035,.145,(226,187,120),1.013)
    col=mix((130,63,59),(192,128,112),silver)
    for i in range(22):
        t=i/21
        r=(.57-.06*t)*min(1,.29+5*t,math.sqrt(7*(1-t)))
        p=[at(1-length*(1-t),u*r) for u in (-1,-.28,.45,.82,1)]
        if i:
            for j,k in enumerate([.69,.99,1.47,1.22]):
                poly([last[j],last[j+1],p[j+1],p[j]],tone(mix(col,(214,201,180),t**4*.58),k*R(.9,1.08)))
        last=p
    for _ in range(110):
        t=R(.025,.97); u=R(-.53,.61)*(1-.18*t)
        a,b=at(1-length*(1-t),u)
        poly([(a-2,b+1),(a+R(-2,4),b-R(1,6)),(a+2,b+1)],tone(mix(col,(227,212,182),t**4*.72),R(.78,1.53)+u*.4))

def finish(cell):
    im=cell.resize((488,488),Image.Resampling.LANCZOS)
    # Propagate edge colours under transparent texels to keep the mips clean.
    a=np.array(im)
    mask=a[:,:,3]>36
    for i in range(16):
        for axis,d in [(0,1),(0,-1),(1,1),(1,-1)]:
            use=np.roll(mask,d,axis)&~mask
            a[use,:3]=np.roll(a[:,:,:3],d,axis)[use]
            mask|=use
    tile=np.pad(a,((12,12),(12,12),(0,0)),mode='edge')
    tile[:12,:,3]=tile[-12:,:,3]=tile[:,:12,3]=tile[:,-12:,3]=0
    return Image.fromarray(tile)

def bits():
    for i in range(4):
        x,y=116+256*(i%2),116+256*(i//2)
        c=[(112,203,205),(166,216,226),(167,127,99),(197,163,142)][i]
        for j in range(4):
            w=(43 if i<2 else 29)*(1-j*.21)
            poly([(x+math.sin(t)*w*(.82+.24*math.cos(t)),y+math.cos(t)*68*(1-.18*j)) for t in np.arange(0,6.3,.16)],tone(c,.68+.23*j))
            x+=6;y-=5

def paint(i,pen):
    fringe=i>=12
    heads=3<=i<=11
    n=(12 if heads else 49 if fringe else 37)
    for j in range(n):
        if j==n//2 and heads:
            m=[3,2,2,2,2,2,2,2,3][i-3]
            for k in range(m):
                rush(108+k*272/(m-1)+R(-23,23),502,R(342,472) if k else 474,R(-33,33),R(48,68) if i!=3 else 48,R(.06,.91) if i==3 else [.08,.66,.29,.86][i%4])
        f=R(-1,1)
        x=244+f*(148 if not heads else 110)
        h=R(293,494)*(1-.18*abs(f))*(1-.19*j/n)
        dx=f*R(53,115)+R(-54,56)
        c=mix((101,81,69),(225,184,111),R(0,1))
        if i%3==0:c=mix(c,(204,157,120),.48)
        blade(x,514,h*(.78 if heads else 1),dx,R(-161,156)-dx*.49,R(12,26) if not fringe else R(13,31),tone(c,R(.78,1.21)),R(8,104))

# The other two shore paintings use the same padding, drops and windblown seeds.
def render(letter,painter):
    global pen
    for i in range(16):
        cell=Image.new('RGBA',(488*S,488*S))
        pen=ImageDraw.Draw(cell)
        if i==15:bits()
        else:painter(i,pen)
        atlas.paste(finish(cell),(i%4*512,i//4*512))
    atlas.save(Path(__file__).resolve().parents[2]/f'levels/05/tex/grass-{letter}.png')

if __name__=='__main__':
    render('a',paint)
