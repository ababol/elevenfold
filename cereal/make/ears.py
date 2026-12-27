"""Paint the ears and the litter underfoot. Run from repo with Python and Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw
from math import sin, cos, pi
from random import Random

r = Random(31).uniform
S = 3
W = 320
def publish(image,name):
    path=Path('levels/02/plain',name+'.png')
    temp=path.with_suffix('.next')
    image.save(temp,format='PNG')
    temp.replace(path)
atlas = Image.new("RGBA", (W*4, W*2))
def ink(v):
    c = int(max(1, min(255, v)))
    return (c,c,c,255)
def line(a,b,w,v):
    d.line([tuple(x*S for x in p) for p in (a,b)], ink(v), max(1,round(w*S)))
def hull(pts,v):
    d.polygon([(x*S,y*S) for x,y in pts],ink(v))
def stalk(x,y,lean,size,value):
    # A bent straw with two folded leaves
    p=lambda t:(x-lean*(1-t*t),324+(y-324)*t)
    for i in range(14):
        line(p(i/14),p((i+1)/14),2.6*size,value*(.28+i*.033))
    for sign in (-1,1):
        a,b=p(r(.18,.66))
        l=sign*r(24,60)*size
        hull([(a,b),(a+l*.38,b-38),(a+l,b-55),(a+l*.42,b-29)],value*r(.38,.72))
        line((a,b),(a+l*.42,b-34),1,value*.78)
    # Opposite ranks of kernels. Every glume carries its own awn.
    bend=lean*.016+r(-.21,.32)
    for j in range(7):
        a=lean*.010+bend*j/6
        def at(u,v):
            return x+size*(u*cos(a)+v*sin(a)),y+size*(u*sin(a)-v*cos(a))
        line((x,y),at(0,8),3*size,value*.72)
        for side in (-1,1):
            k=side*(1-.055*j)*r(.83,1.12)
            v=value*r(.67,1.02)*(1 if side<0 else .66)
            line(at(5*k,8),at(k*r(8,16),r(21,37)),1.02*size,v*1.12)
            hull([at(-.6*side,0),at(4*k,1),at(7*k,6),at(7*k,13),at(k,9)],v*.63)
            hull([at(k,2),at(5*k,6),at(7*k,13),at(2*k,8)],v*1.36)
            line(at(4*k,4),at(7*k,12),1.25*size,v*1.6)
        x,y=at(0,5.9)
for n in range(8):
    im=Image.new("RGBA",(W*S,W*S))
    d=ImageDraw.Draw(im)
    # Each tuft has its own arch. Overlapping ranks give the undersides a pocket of shade.
    if n in (2,3,4,5):
        for j in range(38):
            x=r(16,304)
            stalk(x,r(159,259),r(-30,33),r(.65,1.1),r(72,134))
    if n<6:
        groups=[2,2,4,4,6,6][n]
        for j in range(groups):
            center=49+215*(j+.5)/groups+r(-30,26)
            tilt=r(6,64)
            if center>220: tilt=-abs(tilt)
            y=r(110,153) if n<2 else r(89,159) if n<4 else r(73,116)
            count=3 if n<2 else 8
            for k in range(count):
                off=r(-40,40)
                h=y+.37*abs(off)+r(-19,22)+k*4
                size=r(1.42,1.84) if n<2 else r(1.04,1.47) if n<4 else r(.77,1.12)
                stalk(center+off,h,tilt+off*.41,size,r(181,247)-k*8)
    else:
        for j in range(2 if n==6 else 3):
            x=70+j*94+r(-21,22)
            tilt=r(23,66)*(1 if x<175 else -1)
            stalk(x,r(112,177),tilt,r(1.47,2.01),r(193,247))
    atlas.paste(im.resize((W,W),Image.Resampling.LANCZOS),(W*(n%4),W*(n//4)))
# Keep the coverage in the mip chain so fine hairs don't turn into black edges.
publish(Image.frombytes('RGBA',atlas.size,atlas.convert('RGBa').tobytes()),'ears')
im=Image.new("L",(512,512),50)
d=ImageDraw.Draw(im)
for i in range(17500):
    x,y=r(0,512),r(0,512)
    a=r(-pi,pi)
    l=r(12,54) if i<1550 else r(.5,4)
    v=int(r(13,236 if i<1550 else 96))
    for dx in ([0,512] if x<45 else [0,-512] if x>467 else [0]):
        for dy in ([0,512] if y<45 else [0,-512] if y>467 else [0]):
            d.line((x+dx,y+dy,x+dx+l*sin(a),y+dy+l*cos(a)),v,1+i%3)
publish(im,'straw')
