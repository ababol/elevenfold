"""Periodic height fields in metres of texture space. RG slopes, B cavity/albedo, A roughness offset."""
from pathlib import Path
import numpy as np
from PIL import Image

rng = np.random.default_rng(42)
N = 512
y,x = np.mgrid[:N,:N] / N
tau = 2*np.pi
clip = lambda a: np.clip(a,0,1)

def noise(w,h=None):
    h = h or w
    g = rng.normal(size=(h,w))
    a,b = x*w,y*h
    i,j = a.astype(int),b.astype(int)
    u,v = a-i,b-j
    u,v = u*u*(3-2*u),v*v*(3-2*v)
    row = lambda r: g[r,i]*(1-u)+g[r,(i+1)%w]*u
    return row(j)*(1-v)+row((j+1)%h)*v

layers = []
def layer(height,albedo,wear):
    def slope(axis):
        return (np.roll(height,-1,axis)-np.roll(height,1,axis))*.25+.5
    layers.append(np.stack([slope(1),slope(0),albedo*.5,.8+.19*np.tanh(wear)],2))

broad,mid,fine,dust = noise(6),noise(26),noise(90),noise(320)
rock = .52*broad+.28*mid+.14*fine+.06*dust
pits = clip(-dust*1.35-.31*mid-1.75)*.43
layer(.42*rock,.99+.04*rock,.6*mid) # enamel
scratch = clip(-noise(5,210)-1.2)
layer(.17*rock-.13*scratch,1+.11*rock-.21*scratch,.9*mid+scratch*2+.3*dust)
for k in range(2):
    p = pits*(1-.65*k)
    layer(1.72*rock-.76*p,1+.11*broad+.126*mid+.12*fine-.37*p,.5*fine+p-rock)
grain = np.sin(tau*(14*x+.48*noise(7,3)+.18*noise(20,5)))
grain = .43*grain+.36*noise(65,5)+.19*noise(182,25)+.16*broad
layer(.65*grain,1+.45*grain,-grain)
def bevel(nx,ny):
    d=np.minimum(abs((x*nx+.5)%1-.5)/nx,abs((y*ny+.5)%1-.5)/ny)
    return clip(1-d*42+.1*fine)
joint=bevel(3,3)
layer(.27*rock-2*joint,1+.09*mid-.46*joint,mid*.42+joint*4)
bark = abs(np.sin(tau*(6*x+.28*noise(6,4)+.09*noise(16,6))))+.21*noise(51,8)
layer(2*bark+rock, .7+.49*bark+.2*rock,rock-bark)
layer(3.2*rock-pits,1+.24*rock-.29*pits,mid-pits)
warp,weft = np.sin(tau*39*x),np.sin(tau*39*y)
thread = warp*weft+.32*(warp+weft)
layer(.19*thread,1+.235*thread+.075*mid,-thread)
layer(2*rock+.15*dust,1+.32*rock+.1*fine,mid+rock)
layer(1.8*rock,1+.39*rock+.18*fine,fine)
joint=bevel(2,4)
layer(1.6*rock-pits-2*joint,1+.23*rock-.42*pits-.5*joint,mid+joint)
Image.fromarray(np.round(clip(np.vstack(layers))*255).astype('uint8')).save(
    Path(__file__).resolve().parents[2]/'core/tex/detail.png')
