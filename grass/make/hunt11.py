"""Small brushes for the three Hunting Park sheets. Coordinates run up from the roots."""
from math import sin, cos, pi, hypot, sqrt
from random import uniform as U, choice, seed, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageColor

S=3
size=488
atlas=Image.new('RGBA',(2048,2048))

def start():
    global card,brush
    card=Image.new('RGBA',(size*S,size*S))
    brush=ImageDraw.Draw(card)

def finish(index):
    tile=card.resize((size,size),Image.Resampling.LANCZOS)
    atlas.paste(tile,(512*(index%4)+12,512*(index//4)+12))

def rgb(c):
    return ImageColor.getrgb('#'+c) if isinstance(c,str) else c

def tint(c,m):
    return tuple(max(0,min(255,int(x*m))) for x in rgb(c))

def mix(a,b,t):
    return tuple(int(x*(1-t)+y*t) for x,y in zip(rgb(a),rgb(b)))

def xy(p):
    return round(S*p.real),round(S*(size-p.imag))

def poly(pts,c):
    brush.polygon([xy(p) for p in pts],rgb(c))

def line(pts,c,w):
    brush.line([xy(p) for p in pts],rgb(c),max(1,round(w*S)),joint='curve')

def oval(p,r,h,c):
    x,y=xy(p)
    brush.ellipse((x-r*S,y-h*S,x+r*S,y+h*S),rgb(c))

def curve(a,b,c,t):
    return a*(1-t)**2+2*b*t*(1-t)+c*t*t

def leaf(a,b,c,width,col,light=1.24,shape=.7):
    # A glossy fold, with a second, narrower plane catching the sky.
    mid=[]; left=[]; right=[]
    for i in range(13):
        t=i/12
        p=curve(a,b,c,t)
        v=(b-a)*(1-t)+(c-b)*t
        d=1j*v/max(.001,abs(v))*width*(sin(pi*t)**shape+.25*(1-t))
        left.append(p+d*.58)
        mid.append(p)
        right.append(p-d*.42)
    poly(left+right[::-1],col)
    poly(mid+right[::-1],tint(col,light))

def grass(n,h,col,thick=1,fan=1):
    for i in range(n):
        k=U(-1,1)
        p=244+U(-92,92)+55*k-23j
        x=(k*123+U(-80,80))*fan
        y=h*U(.48,1.04)*(1-.32*abs(k))*(1-.45*i/n)
        q=p+complex(x,y)
        b=p+complex(x*U(.02,.49),y*U(.62,1.16))
        c=tint(choice(col),U(.76,1.16))
        leaf(p,b,q,U(8,21)*thick,c,U(1.1,1.42),1.1)

def flying():
    start()
    for i in range(4):
        o=complex(116+256*(i%2),372-256*(i//2))
        d=(.6+.8j) if i%2 else (-.72+.69j)
        if i<2:
            c=['c37a39','af5530'][i]
            a=o-d*85
            line([a-37*d,o+91*d],'a26a36',5)
            for s in [-1,1]:
                path=[a]
                for j in range(1,20):
                    t=j/20
                    path.append(a+d*(182*t+s*1j*(sin(pi*t)**.86)*(47+7*(j%2))))
                poly(path+[a+182*d],tint(c,1+.17*s))
                for j in range(6):
                    t=j*.128+.02
                    line([a+182*d*t,a+d*(182*t+36+s*47j*sin(pi*(t+.2)))],tint(c,1.38),2)
            line([a,o+88*d],'edb965',3)
        else:
            for j in range(8):
                leaf(o,o+42*d,o+d*complex(U(68,111),U(-36,36)),5,'d1ac77')
            leaf(o-d*74,o-d*36,o+d*12,32,'c79b61')
    finish(15)

def save(name):
    flying()
    # Dilate the premultiplied colours before building mip levels.
    rgba=np.array(atlas)
    for j in range(16):
        x=512*(j%4); y=512*(j//4)
        tile=rgba[y:y+512,x:x+512]
        filled=tile[:,:,3]>28
        for _ in range(18):
            old=filled.copy()
            for v,w in [(0,1),(1,0),(0,-1),(-1,0)]:
                src=(slice(1,None) if v>0 else slice(None,-1) if v<0 else slice(None),
                     slice(1,None) if w>0 else slice(None,-1) if w<0 else slice(None))
                dst=(slice(None,-1) if v>0 else slice(1,None) if v<0 else slice(None),
                     slice(None,-1) if w>0 else slice(1,None) if w<0 else slice(None))
                mask=old[src]&~filled[dst]
                tile[dst][:,:,:3][mask]=tile[src][:,:,:3][mask]
                filled[dst]|=mask
    Image.fromarray(rgba).save(Path(__file__).resolve().parents[2]/'levels'/'11'/'tex'/f'grass-{name}.png')
