"""Paint the ears and the litter underfoot. Run from repo with Python and Pillow."""
from PIL import Image, ImageDraw
from math import sin, cos, pi
from random import Random

r = Random(31).uniform
S = 3
W = 320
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
    bend=lean*.011+r(-.39,.39)
    for j in range(7):
        a=lean*.006+bend*j/7
        def at(u,v):
            return x+size*(u*cos(a)+v*sin(a)),y+size*(u*sin(a)-v*cos(a))
        line((x,y),at(0,8),3*size,value*.72)
        for side in (-1,1):
            k=side*(1-.055*j)*r(.83,1.12)
            v=value*r(.68,1.02)*(1 if side<0 else .76)
            line(at(5*k,8),at(k*r(8,16),r(19,31)),.88*size,v*1.12)
            hull([at(-.6*side,0),at(4*k,1),at(7*k,6),at(7*k,13),at(k,9)],v*.81)
            hull([at(k,2),at(5*k,6),at(7*k,13),at(2*k,8)],v*1.36)
            line(at(4*k,4),at(7*k,12),1.25*size,v*1.6)
        x,y=at(0,5.9)
for n in range(8):
    im=Image.new("RGBA",(W*S,W*S))
    d=ImageDraw.Draw(im)
    if n<6:
        # Loose sprays for silhouettes, then a deeper wall of stems for the body.
        count=[6,8,24,28,43,48][n]
        for j in range(count):
            x=22+276*((j*.618+r(-.03,.03))%1)
            lean=r(-39,38)+sin(x*.06+n)*15
            stalk(x,r(67,145 if n<4 else 124),lean,r(.73,1.12) if n<4 else r(.48,.89),r(159,249))
    else:
        # Large, bowed ears across the water. Leave gaps between the heads.
        for j in range(5):
            x=37+j*58+r(-13,13)
            stalk(x,r(103,147),r(-36,46),r(1.34,1.62),r(177,243))
    atlas.paste(im.resize((W,W),Image.Resampling.LANCZOS),(W*(n%4),W*(n//4)))
# Keep the coverage in the mip chain so fine hairs don't turn into black edges.
Image.frombytes('RGBA',atlas.size,atlas.convert('RGBa').tobytes()).save('levels/02/plain/ears.png')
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
im.save('levels/02/plain/straw.png')
