"""Paint lavender and garden lupins for Glasshouse Gardens."""
from math import sin, cos
from pathlib import Path
from random import Random
import numpy as np
from PIL import Image, ImageDraw

# 1280 working pixels for each 488-pixel painting, plus room at the sides.
S = 4
W = 320
rng = Random(827)
r = rng.uniform

def paint(points, colour):
    d.polygon([(round((x+80)*S), round(y*S)) for x,y in points], colour)

def mix(a, b, t):
    t = min(1,max(0,t))
    return tuple(round(x+(y-x)*t) for x,y in zip(a,b))

def leaf(v):
    if silver:
        return mix(mix((32,59,54), (101,141,111), v*1.7), (192,204,145), (v-.59)*1.8)
    return mix(mix((26,59,48), (100,143,82), v*1.7), (202,212,101), (v-.59)*1.8)

# The two violets are close enough for a continuous sweep of lavender.
colours = [
    ((60,49,94), (134,125,179), (208,188,237)),
    ((87,47,72), (183,113,139), (236,185,158)),
    ((37,66,92), (98,127,178), (177,198,227)),
    ((66,49,93), (139,117,180), (215,183,235)),
]
palette = colours[0]
silver = False

def bloom(v):
    dark, body, light = palette
    return mix(mix(dark,body,v*1.68), light,(v-.59)*2.12)

def blade(x,y,dx,dy,w,v):
    # A fold catches light on one side of the leaf.
    length = max(1,(dx*dx+dy*dy)**.5)
    def p(t,n):
        return x+t*dx-n*w*dy/length,y+t*dy+n*w*dx/length
    paint([p(0,0),p(.5,-.83),p(.81,-.65),p(1,0),p(.72,.85),p(.38,.57)], leaf(v*.68))
    paint([p(0,0),p(.63,-.12),p(1,0),p(.72,.85),p(.38,.57)], leaf(v))

def fan(x,y,scale,tilt,v):
    for i in (-3,3,-2,2,-1,1,0):
        a = tilt+i*.52+r(-.1,.1)
        length = (36-abs(i)*2.1)*scale*r(.83,1.14)
        blade(x,y,length*sin(a),-length*cos(a),5.8*scale, v*r(.67,1.25))

def spike(x,top,lean,span,width,tone,lav=False,bud=False):
    # Steep at the root and bending gently from the middle.
    h = W-top
    def axis(y):
        return x-lean*(1-max(0,1-y/h)**1.55),top+y
    stem = 3.1 if lav else 3.6
    for j in range(12):
        a,b = axis(h*j/12)
        c,e = axis(h*(j+1)/12)
        paint([(a-stem,b),(a+stem,b),(c+stem,e+1),(c-stem,e+1)],leaf(tone*(.93-j*.071)))
    for i in range(6):
        a,b = axis(r(span+6,h-4))
        sign = (-1)**i
        length = sign*r(18,39)
        if lav:
            blade(a,b,length*.64,-r(21,51),4,r(.28,.65)*tone)
        else:
            c,e = a+length,b-r(13,32)
            paint([(a-2,b),(a+2,b),(c+1,e),(c-1,e)],leaf(.39*tone))
            fan(c,e,r(.67,1.17),sign*.48,tone*r(.45,.86))
    # Buds at the top. Open blossoms lower down turn away from the stem.
    count = rng.randint(6,7) if lav else rng.randint(9,11)
    for j in range(count,-1,-1):
        t = j/count
        y = (t*.74+t*t*.26)*span
        a,b = axis(y)
        w = width*(.28+.72*sin(t*2.05))*r(.91,1.11)
        height = span/count*(.85 if lav else 1.06)
        value = tone*(.77-.34*t)+r(-.045,.045)
        # The unopened end of a spike keeps its green sepals.
        def petal(v):
            return mix(bloom(v),leaf(.2+.71*v),max(0,1-t*3.7)) if bud else bloom(v)
        for side in (-1,1):
            level = r(-.35,.27)
            reach = r(.78,1.11)
            def p(u,v):
                return a+u*w*reach*side-lean*1.35/h*height*v,b+height*(v+level)
            light = value+(.17 if side>0 else -.07)
            paint([p(-.18,-.42),p(.77,-.65),p(1,-.17),p(.9,.22),p(.53,.57),p(.08,.52)],petal(light-.17))
            paint([p(.03,-.12),p(.23,-.76),p(.65,-.88),p(.95,-.57),p(1,-.17),p(.6,.11)],petal(light))
            paint([p(.21,-.31),p(.23,-.76),p(.65,-.88),p(.95,-.57),p(.53,-.57)],petal(light+.23))
        if j==0:
            # Small winged bracts distinguish the lavender even in silhouette.
            if lav:
                paint([p(-.52,0),p(-1.78,-1.47),p(-1.62,-2),p(-.24,-1.42),p(.32,-.18)],petal(value+.09))
                paint([p(.03,-.08),p(.3,-1.52),p(1.43,-2.16),p(1.22,-.91)],petal(value+.25))
            paint([p(-.52,0),p(-.46,-1.1),p(.12,-1.52),p(.74,-.99),p(.52,-.19)],petal(value+.13))
            paint([p(-.13,-.98),p(.12,-1.52),p(.74,-.99),p(.51,-.57)],petal(value+.31))
        if not lav and j%3!=1:
            paint([p(-.45,-.11),p(-.24,-.58),p(.17,-.55),p(.5,-.18),p(.33,.31),p(0,.62),p(-.28,.29)],petal(value+.07))
            paint([p(-.4,-.17),p(-.24,-.58),p(.17,-.55),p(.41,-.22),p(.08,-.24),p(-.11,.02)],petal(value+.38))

def tuft(x,y,h,width,v,short=False):
    # Break the skyline with pairs of silver leaves above the cushion.
    for i in range(8):
        s = r(-1,1)
        dx = s*width
        dy = -h*(1-.44*abs(s))*r(.71,1.05)
        a = x+s*width*.3
        b = y+r(-6,13)
        if short:
            blade(a,b,dx,dy,5,v*r(.42,1.12))
            continue
        def pos(t):
            return a+dx*(.55*t+.45*t*t),b+dy*t
        paint([pos(0),pos(.48),pos(.87), (a+dx+2,b+dy*.87), (pos(.48)[0]+3,pos(.48)[1]),(a+4,b)],leaf(v*.51))
        for k in range(6):
            t = k*.142
            length = min(.43*h,h*(1-t))*r(.66,1)
            side = (-1)**k
            blade(*pos(t),dx*length/h+side*r(.18,.65)*length,-length,
                  r(3.8,7.2), v*(.56+.61*t)*r(.74,1.18))

def fringe(cell):
    # Keep the new bank plants on their own seed so the mown lawn stays the same.
    global palette
    state = rng.getstate()
    rng.seed(541+cell)
    if cell==12:
        palette = colours[0]
        for x,y,lean in [(97,89,-47),(148,53,-19),(189,109,26)]:
            spike(x,y,lean,87,14,.91,True)
    else:
        palette = colours[3]
        spike(209,29,53,107,21,.85,False,True)
    rng.setstate(state)
    # Gaps from the root to the tip keep a tiny plant legible on the bank.
    rr = Random(213+cell).uniform
    shoots = ([(74,184,-24),(155,144,-8),(235,231,31)] if cell==12 else
              [(66,134,-13),(116,263,-35),(185,158,25),(251,208,19)])
    for x,h,lean in shoots:
        foot = rr(296,319)
        for offset,scale in [(-45,.57),(5,1),(39,.78),(-18,.38)]:
            length = h*scale*rr(.72,1.12)
            dx = lean*scale+offset+rr(-14,14)
            a = x+offset*.11
            blade(a,foot,dx,-length,rr(4.8,7.1),rr(.54,1.06))
            if scale==1:
                side = -1 if lean<0 else 1
                blade(a+dx*.42,foot-length*.42,dx*.32+side*35,-length*.34,5.1,.69)

def leaves(cell):
    short = cell == 14
    for j in range(3):
        for k in range(6 if short else 5):
            x = 42+((W-84)*k/(5 if short else 4))+r(-11,11)
            h = (315-j*75)*r(.52,1.02)
            if j==0 and k==2:
                h = 309
            tuft(x,323,h,26 if short else r(21,39),r(.69,1.01)-.12*j,short)
        if cell in (0,2):
            for i in range(7):
                fan(r(38,282),r(138,225)+j*41,r(.82,1.38),r(-1,1),r(.45,1.02)-j*.1)

def flowers(cell):
    global palette
    palette = colours[cell%4]
    tall = cell>=8
    lavender = cell%4==0
    if tall:
        # The back rank takes a little sky colour, with open space around the spikes.
        palette = tuple(mix(c,(175,190,209),.085) for c in palette)
    for k in range(3):
        tuft(67+91*k,325,r(126,182),r(27,39),r(.58,.8))
    # A couple of lower spikes gather round each tall one.
    if lavender:
        locations = [(39,67),(277,47),(120,51),(201,94),(163,22),(77,36),(232,58)]
    elif tall:
        locations = [(53,49),(266,81),(132,22),(204,57)]
    else:
        locations = [(54,82),(258,44),(142,22)]
    for i,(x,y) in enumerate(locations):
        x += r(-13,13)
        top = y+(19 if lavender else 9)+r(-1,1) if y==22 else y+r(-9,33)
        lean = (x-160)*(.72 if lavender else .57)+r(-33,33)
        if (cell,i) in ((4,1),(6,0),(7,1),(8,0),(9,3),(10,0),(11,2)):
            lean += 38 if x>160 else -38
            top += 14
        bud = (cell,i) in ((4,2),(5,0),(7,1),(8,3),(9,2),(10,3),(11,1))
        if i and y!=22:
            top += 13*sin(cell*1.7+i)
        scale = (W-top)/W
        width = (r(20,25) if lavender else r(28,36))*scale
        span = (r(100,122) if lavender else r(117,151))*scale
        spike(x,top,lean,span,width,r(.83,1.07),lavender,bud)
    for k in range(3):
        tuft(68+93*k,318,r(69,118),32,r(.56,.86))

    # Interlace the separate crowns at their feet.
    for k in range(18):
        x = 36+k*14
        blade(x,321,33*sin(k*1.4),-44-31*sin(k*.6)**2,9,.55+.13*cos(k*8))

def bits():
    for k in range(4):
        x,y = 80+160*(k%2),80+160*(k//2)
        def poly(points,c):
            paint([(x-u if k%2 else x+u,y+v) for u,v in points],c)
        if k<2:
            a,b,c = colours[3 if k else 0]
            poly([(-52,-19),(-44,-43),(-21,-58),(13,-41),(47,-44),(56,-12),(28,34),(-21,51)],b)
            poly([(-52,-19),(-14,21),(28,34),(-21,51)],mix(a,b,.54))
            poly([(-52,-19),(-44,-43),(-21,-58),(13,-41),(47,-44),(56,-12),(15,-25),(-9,-12)],c)
        else:
            poly([(-31,11),(14,-51),(34,-45),(28,9),(-14,47),(-34,28)],leaf(.68))
            poly([(-33,23),(14,-51),(34,-45),(10,-31)],(220,207,137))

def roots(cell):
    # These sparse fans already have tapered feet. Cuts would sever the stems.
    if cell in (12,13):
        return
    # Small irregular tufts break the straight edge where a clump meets the bank.
    rr = Random(31+cell).uniform
    if cell<12:
        # Spaces between roots matter where the rising soil cuts across a tussock.
        for x in range(0,320,13):
            x += rr(-4,4)
            y = rr(165,229) if cell<4 else rr(204,264)
            tip = x+rr(-19,19)
            width = rr(3.1,6.6)
            paint([(x-width,322),(x-.64*width,246),(tip,y),
                   (x+.68*width,241),(x+width,322)], (0,0,0,0))
        for i in range(22 if cell<4 else 12):
            blade(rr(29,291),322,rr(-52,52),-rr(61,131),rr(3,6),rr(.25,.55))
    fringe = 87 if cell<4 else 40
    base = []
    for x in range(-80,402,3):
        y = W-fringe*(.39+.22*sin(.077*x)+rr(-.23,.22))
        base.extend([(x,y),(x+rr(0,7),y+rr(4,fringe*.52))])
    d.polygon([((x+80)*S,y*S) for x,y in base+[(401,340),(-80,340)]],(0,0,0,0))

# Publish one card at a time to keep the masks and bleed separate.
def bleed(im):
    pixels = np.array(im)
    mask = pixels[:,:,3] >= 128
    # Carry the colour of the closest solid edge underneath the alpha fringe.
    y,x = np.indices(mask.shape,dtype=np.int32)
    near = np.where(mask,y*512+x,-1)
    for delta in [32,16,8,4,2,1,1]:
        trial = near.copy()
        dist = np.where(near<0,1<<25,(near//512-y)**2+(near%512-x)**2)
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            c = np.roll(trial,(dy*delta,dx*delta),(0,1))
            cost = (c//512-y)**2+(c%512-x)**2
            update = (c>=0)&(cost<dist)
            near[update] = c[update]
            dist[update] = cost[update]
    change = (~mask)&(near>=0)
    pixels[change,:3] = pixels.reshape(-1,4)[near[change],:3]
    return Image.fromarray(pixels)

def main():
    global d, silver
    rng.seed(827)
    atlas = Image.new("RGBA",(2048,2048))
    for n in range(16):
        silver = n in (1,3,4,8,13)
        im = Image.new("RGBA",(S*(W+160),S*W))
        d = ImageDraw.Draw(im)
        if n==3:
            for i in range(6):
                tuft(68+i*36,322,r(231,313),43,r(.64,1))
        elif 4<=n<=11:
            flowers(n)
        elif n in (12,13):
            fringe(n)
        elif n==15:
            bits()
        else:
            leaves(n)
        if n!=15:
            roots(n)
            bounds = im.getbbox()
            im = im.crop((min(80*S,bounds[0])-S,bounds[1]-S,max(400*S,bounds[2])+S,S*W))
        else:
            im = im.crop((S*80,0,S*400,S*W))
        card = Image.new("RGBA",(512,512))
        card.paste(im.resize((488,488),Image.Resampling.LANCZOS),(12,12))
        atlas.paste(bleed(card),(512*(n%4),512*(n//4)))
    atlas.save(Path(__file__).resolve().parents[2]/"levels/01/tex/meadow-b.png")

if __name__=="__main__":
    main()
