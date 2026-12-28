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
atlas = Image.new("RGBA", (W*4, W*3))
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
    leaf=min(size,1.33)
    for sign in (-1,1):
        a,b=p(r(.18,.66))
        l=sign*r(24,60)*leaf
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
    if n in (2,3):
        # A low, ragged bed between the stalks hides the bright ground at their feet.
        roots=Random(170+n)
        hull([(x,roots.randrange(218,257)) for x in range(0,321,6)]
             +[(x,roots.randrange(272,314)) for x in range(320,-1,-3)],88)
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
                value=r(181,247)-k*8
                if n in (2,3):
                    # Three sunlit heads to a bunch. Shorter ears sit below them in shadow.
                    turn=(1 if j in (0,2) else -1) * (18+abs(tilt)*.48)
                    if n==3: turn=-turn*.66
                    if k<3:
                        x=160+(center+off*.91-160)*.88
                        tilt2=max((54-x)*.47,min((266-x)*.47,turn+off*.69))
                        stalk(x,max(72*size*1.52,h+21),tilt2,size*1.52,value*(.49 if k==1 else 1))
                    else:
                        stalk(center+off,max(179,h+52),turn+off*.6, size, value*(.24 if k<6 else .63))
                else:
                    stalk(center+off,h,tilt+off*.41,size,value)
    else:
        for j in range(2 if n==6 else 3):
            x=70+j*94+r(-21,22)
            tilt=r(23,66)*(1 if x<175 else -1)
            stalk(x,r(112,177),tilt,r(1.47,2.01),r(193,247))
    if n in (2,3):
        # Exposed roots have broken ends even where two dense clumps overlap.
        for x in range(0,W,2):
            end=min(320,312+7*sin(x*.19)+roots.randrange(-16,12))
            d.rectangle((x*S,end*S,(x+2)*S,324*S),fill=(0,0,0,0))
    atlas.paste(im.resize((W,W),Image.Resampling.LANCZOS),(W*(n%4),W*(n//4)))
# Separate drills of short stems. The crowns wander so their cut edge never repeats as a line.
for n in range(4):
    im=Image.new("RGBA",(W*S,W*S))
    d=ImageDraw.Draw(im)
    if n<2:
        for i in range(24):
            x=12+i*12.7+r(-5,5)
            y=r(274,291)
            tip=x+r(-5,5),y
            line((x,320),tip,r(2.8,5.1),r(116,204))
            line(tip,(tip[0],y+6),4.4,251)
    else:
        # Loose upright ears peeking above the dense bundles.
        for j in range(5):
            x=46+j*54+r(-29,27)
            stalk(x,r(127,219),r(-43,46),r(1.87,2.31),r(182,251))
    atlas.paste(im.resize((W,W),Image.Resampling.LANCZOS),(W*n,W*2))
# Four small bundles for the crossing fit over the two stubble tiles.
# Irregular crowns keep the ears distinct against neighbouring rows.
rng=Random(471)
for n in range(4):
    im=Image.new("RGBA",(160*S,244*S))
    d=ImageDraw.Draw(im)
    for j in range(5):
        x=25+j*27+rng.uniform(-7,7)
        y=rng.uniform(76,119) if j!=2 else 66
        root=x+rng.uniform(-17,17)
        v=rng.uniform(110,220)
        def stem(t):
            return root+(x-root)*t*t,247+(y-247)*t
        for i in range(12):
            line(stem(i/12),stem((i+1)/12),rng.uniform(4.4,6.1),v*(.56+.033*i))
        a,b=stem(.44)
        side=1 if j<2 else -1
        hull([(a,b),(a+side*15,b-23),(a+side*32,b-40),(a+side*12,b-13)],v*.58)
        # One rachis, two rows of glumes and short silky awns.
        color=rng.uniform(175,250)
        for i in range(6):
            lean=(n-1.5)*.64+(x-root)*.061+(j-2)*.12*i
            line((x,y),(x+lean,y-6),5,color*.6)
            for sign in (-1,1):
                w=sign*(11.2-i*.78)
                tone=color*(1.12 if sign<0 else .65)*rng.uniform(.78,1.10)
                line((x+w*.61,y-5),(x+w*1.35+lean*2,y-rng.uniform(16,28)),1.45,tone*.9)
                hull([(x,y+4),(x+w,y-1),(x+w*.82+lean,y-11),(x,y-6)],tone*.58)
                hull([(x,y+1),(x+w*.71,y-3),(x+w*.82+lean,y-11),(x,y-5)],tone)
                line((x,y+1),(x+w*.78+lean,y-10),2.55,tone*1.52)
            x,y=x+lean,y-7
    atlas.paste(im.resize((160,244),Image.Resampling.LANCZOS),(160*n,640))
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
# Pack a bank elevation and a plan of the drills beside the litter.
bank=Image.new('L',im.size,126)
d=ImageDraw.Draw(bank)
for i in range(28000):
    x,y=r(0,512),r(0,512)
    w=r(.6,3)
    d.ellipse((x,y,x+w,y+w*1.6),int(r(99,154)))
for i in range(56):
    x,y=r(7,505),r(30,490)
    w=r(1.4,5.6)
    d.ellipse((x-w,y,x+w,y+w*6),77)
    d.ellipse((x-w,y-2,x+w,y+w*3.4),int(r(151,192)))
for i in range(36):
    x,y=r(12,500),0
    for j in range(int(r(6,19))):
        a,b=x+r(-3,3),y+r(12,26)
        d.line((x,y,a,b),int(69+j*3),2)
        x,y=a,b
drills=Image.new('L',im.size,23)
d=ImageDraw.Draw(drills)
for j in range(11):
    for i in range(74):
        x,y=i*6.8+5+r(-2,2),j*46+21+r(-6,6)
        d.line((x,y,x-5,y+5),4,4)
        d.line((x,y,x+1,y+2),int(r(140,255)),3)
publish(Image.merge('RGB',(im,bank,drills)),'straw')
