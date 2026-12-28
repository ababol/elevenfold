"""Small brush kit shared by the canal paintings. Work in a 488 square, y up."""
from PIL import Image, ImageDraw
import numpy as np
from random import uniform as U, choice, seed
from math import sin, cos, pi, hypot
from pathlib import Path
S=3
def mix(a,b,t):
    return tuple(int(min(255,max(0,x+(y-x)*t))) for x,y in zip(a,b))
def tone(c,k):
    return mix((0,0,0),c,k)
def bez(a,b,c,d):
    return lambda t: tuple((1-t)**3*w+3*t*(1-t)**2*x+3*t*t*(1-t)*y+t**3*z for w,x,y,z in zip(a,b,c,d))
def poly(points,c):
    draw.polygon([(round(x*S),round((488-y)*S)) for x,y in points],fill=c)
def ribbon(path,width,color,n=18,fold=.0):
    # Light catches one side of the crease and a fine stroke down the rib.
    strips=[]
    for j in range(n+1):
        t=j/n
        x,y=path(t)
        x1,y1=path(t-.001)
        w=width(t)*.5/max(.00001,hypot(x-x1,y-y1))
        u,v=w*(y-y1),w*(x1-x)
        strips.append([(x+k*u,y+k*v) for k in (-1,-.03,.12,1)])
    for j,(a,b) in enumerate(zip(strips,strips[1:])):
        c=color((j+.5)/n)
        poly([a[0],a[3],b[3],b[0]],c)
        if fold:
            poly([a[0],a[1],b[1],b[0]],tone(c,1-.34*fold))
            poly([a[1],a[2],b[2],b[1]],tone(c,1+.32*fold))
def stroke(a,b,c,d,w,col,n=10):
    ribbon(bez(a,b,c,d),lambda t:w*(1-.82*t),lambda t:col,n)
def atlas(name,paint):
    global draw
    seed(606)
    img=Image.new('RGBA',(2048,2048))
    for i in range(16):
        cell=Image.new('RGBA',(488*S,488*S))
        draw=ImageDraw.Draw(cell)
        paint(i)
        img.paste(cell.resize((488,488),Image.Resampling.LANCZOS),(12+i%4*512,12+i//4*512))
    # Fill transparent texels towards the nearest colour for filtered mip levels.
    rgba=np.array(img)
    alpha=rgba[:,:,3]
    alpha[alpha<6]=0
    valid=alpha>0
    rgb=rgba[:,:,:3]
    for j in range(14):
        for axis in (0,1):
            for d in (-1,1):
                take=~valid & np.roll(valid,d,axis)
                rgb[take]=np.roll(rgb,d,axis)[take]
                valid|=take
    result=Path(__file__).resolve().parents[2]/'levels/06/tex'/('grass-'+name+'.png')
    temp=result.with_suffix('.tmp')
    Image.fromarray(rgba).save(temp,format='PNG')
    temp.replace(result)

def petal(x,y,dx,dy,w,base,tip,bow=0,curl=0,ripple=0):
    """Spread colour from the throat to a scalloped edge along fine radial veins."""
    length=hypot(dx,dy)
    nx,ny=-dy/length,dx/length
    def at(t,u):
        r=t*(1-(.26+.04*curl)*u*u+.05*ripple*sin(u*11))
        lateral=bow*sin(t*pi)+w*u*(.06+.94*sin(t*2.15)**1.25)
        droop=curl*t*t*(1-u*u)
        return x+r*dx+lateral*nx,y+r*dy+lateral*ny-droop*w
    prev=None
    for j in range(24):
        u=(j-11.5)/11.5
        row=[at(i/12,u) for i in range(13)]
        if prev:
            k=U(.93,1.04)+.09*sin(11*u)
            for i in range(12):
                col=tone(mix(base,tip,(i/11)**.73),k+(.16 if i==11 else 0))
                poly([prev[i],prev[i+1],row[i+1],row[i]],col)
        prev=row
