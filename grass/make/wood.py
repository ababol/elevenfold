"""Small brush kit shared by the three Breathing Wood sheets. Run 03-a/b/c.py."""
from PIL import Image, ImageDraw
from random import uniform as U, seed, choice, random
from math import sin, cos, pi
from pathlib import Path
import numpy as np

S=3
def pt(p):return round(S*p.real),round(S*p.imag)
def unit(p):return p/max(.001,abs(p))
def vec(a):return complex(cos(a),sin(a))
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def tone(c,k):return tuple(min(255,max(0,round(v*k))) for v in c)
def poly(ps,c):brush.polygon([pt(p) for p in ps],tone(c,1))
def line(ps,c,w):brush.line([pt(p) for p in ps],tone(c,1),round(max(1,w*S)),joint='curve')
def dot(p,r,c):brush.ellipse([pt(p-r*(1+1j)),pt(p+r*(1+1j))],tone(c,1))
def path(p,q,r,n=14):
    return [p*(1-t)**2+2*t*(1-t)*q+t*t*r for t in (i/n for i in range(n+1))]
def leaf(p,q,r,w,c,light=1.18,broad=.74):
    mid=path(p,q,r)
    edge=[1j*unit(mid[min(14,i+1)]-mid[max(0,i-1)])*w*sin(pi*i/14)**broad for i in range(15)]
    poly([m-e for m,e in zip(mid,edge)]+[m+e for m,e in zip(mid[::-1],edge[::-1])],tone(c,.82))
    poly([m+e for m,e in zip(mid,edge)]+mid[::-1],tone(c,light))
    if w>5:line(mid[:-2],tone(c,1.3),w*.12)
def spray(p,h,w,n,base,tip,thick=8):
    for i in range(n):
        d=U(-1,1)
        end=p+d*w-1j*h*(1-.39*abs(d))*U(.5,1.08)
        leaf(p+U(-w*.26,w*.26),p+w*d*.24-1j*h*U(.48,.97),end,U(.6,1.4)*thick,mix(base,tip,random()))
def bleed(im):
    a=np.array(im)
    mask=a[:,:,3]>92
    for _ in range(14):
        old=mask.copy()
        for d in (-1,1):
            for axis in (0,1):
                hit=~mask & np.roll(old,d,axis)
                a[hit,:3]=np.roll(a,d,axis)[hit,:3]
                mask|=hit
    return Image.fromarray(a)
def paint(name,draw):
    global brush
    sheet=Image.new('RGBA',(2048,2048))
    for i in range(16):
        seed(3107+i)
        raw=Image.new('RGBA',(488*S,488*S))
        brush=ImageDraw.Draw(raw)
        draw(i)
        cell=Image.new('RGBA',(512,512))
        cell.paste(raw.resize((488,488),Image.Resampling.LANCZOS),(12,12))
        sheet.paste(bleed(cell),(512*(i%4),512*(i//4)))
    sheet.save(Path(__file__).resolve().parents[2]/'levels/03/tex'/('grass-'+name+'.png'))
