"""One wraparound painting per depth. Sizes are in metres at 16 pixels per metre."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from random import Random
from math import sin,cos,pi
r=Random(708).uniform
W,H=4096,512
sheet=Image.new("RGBA",(W,H*3))
for layer in range(3):
    pad=192
    im=Image.new("RGBA",(W+pad*2,H))
    d=ImageDraw.Draw(im)
    def col(rgb,v):
        return tuple(int(k*v) for k in rgb)
    def bush(x,y,w,h,c):
        for i in range(20):
            a=r(0,6.28)
            f=r(0,.84)
            u,v=x+w*f*cos(a),y+h*f*sin(a)
            b=r(.23,.51)
            d.ellipse((u-w*b,v-h*b,u+w*b,v+h*b),col(c,r(.92,1.08)-.15*sin(a)))
    def fir(x,y,h,c):
        d.line((x,y,x,y-h),col(c,.78),max(1,int(h*.022)))
        for j in range(30):
            k=.04+.86*j/30
            v=y-h+h*k
            for sign in (-1,1):
                w=sign*h*(k**.71)*r(.1,.22)
                a=col(c,r(.83,1.15)+(.09 if sign<0 else -.04))
                d.polygon([(x,v-h*.085),(x+w*.82,v+h*.016),(x+w,v),(x+w*.6,v+h*.035),(x,v+h*.045)],a)
                for i in range(7):
                    q=r(.12,1.)
                    d.line((x+w*q,v+h*(q-.76)*.08,x+w*q*1.14,v+h*r(-.006,.054)),a,2)
    if layer==2:
        for i,c in enumerate([(141,176,199),(118,161,182),(103,150,161)]):
            for x in range(-pad,W+pad):
                a=x*2*pi/W
                v=H-288+86*i+63*sin(a*2+i*3)+29*sin(a*5+i)+16*sin(a*13)+6*sin(a*27)
                d.line((x+pad,v,x+pad,H),c)
    else:
        for j in range(2):
            c=[[(59,97,96),(42,80,74)],[(76,117,127),(61,99,111)]][layer][j]
            for i in range(135):
                x=r(0,W)
                h=(.69+.22*sin(x*pi*10/W+j)+.21*cos(x*pi*16/W))*(1.15 if layer else 1)
                x+=pad
                h*=r(56,212) if layer else r(35,169)
                col0=col(c,r(.88,1.18))
                if r(0,1)<.7:fir(x,H-58,h,col0)
                else:
                    d.line((x,H,x,H-55-h),col0,4)
                    for k in range(5):bush(x+r(-.16,.16)*h,H-57-h*r(.51,.89),h*r(.13,.25),h*.17,col0)
        for i in range(520):
            x=r(0,W)
            bush(x+pad,H-64,r(10,48),r(8,28),col((65,103,71) if not layer else (71,112,106),r(.77,1.15)))
        for x in range(-pad,W+pad):
            a=x*2*pi/W
            d.line((x+pad,H-68-8*sin(9*a)-r(0,5),x+pad,H),col((124,145,61),.86+.12*cos(13*a)+.02*sin(71*a)))
        # Recover the crowns that grew beyond either end, then blur across the join.
        im.alpha_composite(im.crop((0,0,pad,H)),(W,0))
        im.alpha_composite(im.crop((W+pad,0,W+2*pad,H)),(pad,0))
        im.paste(im.crop((W,0,W+pad,H)),(0,0))
        im.paste(im.crop((pad,0,pad*2,H)),(W+pad,0))
    im=im.filter(ImageFilter.GaussianBlur([.7,1.65,4][layer]))
    sheet.paste(im.crop((pad,0,W+pad,H)),(0,H*layer))
path=Path("levels/02/plain/woods.png")
temp=path.with_suffix(".next")
sheet.resize((3072,1152),Image.Resampling.LANCZOS).save(temp,format="PNG")
temp.replace(path)
