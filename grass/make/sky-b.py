"""Moon grass. Parallel currents of blue silk bending into pale silver ends."""
from pathlib import Path
from runpy import run_path
import random as rng
import math as m

brush=run_path(str(Path(__file__).with_name('sky-a.py')))
ribbon,pearl,atlas=(brush[key] for key in ('ribbon','pearl','atlas'))
R=rng.uniform
colours=[('617ea0','89b8de','d6effb'),('647ca6','7da6da','c5e1fc'),
         ('6a74a7','838ecb','cdd2f3'),('696b9e','a8a5da','ede0fc'),
         ('627fa3','84bbdf','d4f3fc')]

def lock(x,h,v,n,tone,a):
    # The control point sits well above the end: tips turn back on themselves.
    lum=rng.choice(colours)
    for j in range(n):
        pos=(j-(n-1)*.5)*14
        u=min(481,max(6,x+v+R(-37,37)+pos*.64))
        y=505-h+R(-33,43)+abs(pos)*.09
        q=(x+pos*.74+R(-13,10)+a,max(7,y-h*R(.025,.27)))
        p=(x+pos,505)
        base,mid,tip=colours[tone] if j%3 else lum
        ribbon(p,q,(u,y),R(3.2,8.3),base,mid,tip,R(.52,.94),.115)
        if j%3==0:
            ribbon(p,q,(u-8,max(3,y-36)),2,mid,mid,'f2f6ff',.53,.1)

def tile(i):
    if i<4 or i>=12:
        tone=[1,3,4,0][i%4]
        for j in range(5):
            x=68+j*60
            lock(x,R(331,437)-22*abs(j-2),R(138,208),9,tone,R(-41,8))
        for j in range(4):
            lock(63+j*78,R(155,266),R(131,188),8,rng.choice([1,2,4]),-26)
        return
    for j in range(4):
        lock(80+j*64,R(133,247),138,7,2,-18)
    x=R(178,310)
    y=R(103,125)
    ribbon((x-41,516),(x-91,209),(x,y),8,'545d96','859bca','d7b680',stem=True)
    pearl(x,y,R(93,109),R(-.45,.42))
    for j in range(2):
        lock(96+j*85,123,128,6,0,-13)

if __name__=='__main__': atlas('b',tile)
