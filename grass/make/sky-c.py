"""Rose bells of Olympus. Nodding flowers on loose, branched spires."""
from pathlib import Path
from runpy import run_path
import random as rng
import math as m

brush=run_path(str(Path(__file__).with_name('sky-a.py')))
ribbon,pearl,atlas,dot=(brush[key] for key in ('ribbon','pearl','atlas','dot'))
R=rng.uniform
leaves=[('526b72','92b69e','d3e2be'),('555e78','92acac','c2d5ce'),
        ('545e78','879daf','cbcbdd'),('516269','92b0a1','d8e6d0')]
flowers=[('a75078','efa7bd','fff1eb'),('ac5383','e789af','ffd8e4'),
         ('a15b8a','dba5c1','fff1f4')]

def bell(x,y,s,tilt,colour):
    # A scalloped mouth and a pair of small hanging stamens, viewed from below.
    def at(a,b):
        return (x+s*(a+tilt*b),y+s*(b-tilt*a))
    ribbon(at(-39,63),at(0,51),at(39,63),10*s,'b15378','bb5e86','d58daf',.54,.07)
    for k in [-1,1]:
        ribbon(at(0,34),at(0,56),at(k*8,76),2*s,'913762','ffd49f','fff6e3',stem=True)
        dot(*at(k*8,76),3*s,'ffe9cd')
    for j in [-2,2,-1,1,0]:
        ribbon(at(0,-4),at(j*12,18),at(j*19,67-abs(j)*3),18*s,*colour,.56,.11)
    ribbon(at(-12,10),at(-5,-9),at(15,9),6*s,'a89d9a','a67c89','deacb7')

def fronds(h,n):
    for j in range(n):
        off=R(-1,1)
        x=240+off*R(35,128)
        u=240+off*229
        end=501-h*(1-.38*abs(off))*R(.67,.97)
        ribbon((x,510),(240+off*83,max(10,end-R(20,155))),(u,end),
               R(13,25),*rng.choice(leaves),.84,.13)

def tile(i):
    if i<4 or i>=12:
        fronds(486,17)
        fronds(245,7)
        return
    fronds(209,9)
    if i%4==3:
        # A pearl star, with gold at the base, nestled between bells.
        ribbon((212,506),(179,232),(230,108),8,'545e78','859e9b','c1a47f',stem=True)
        pearl(230,108,102,.12)
    else:
        tone=flowers[i%4]
        bend=R(-69,69)
        def stem(t):
            return 244+bend*t*t,505-461*t
        ribbon(stem(0),(244,274),stem(1),8,'506176','809a90','9c737e',stem=True)
        for j in range(5):
            k=(-1)**j
            t=.98-.118*j
            x,y=stem(t)
            d=k*(37+j*11)
            ribbon((x,y+21),(x+d*.64,y-24),(x+d,y+4),5,'9f7889','a3818c','ce92a8',stem=True)
            bell(x+d,y+5,.67+.15*j,k*R(.25,.55),tone)
        x,y=stem(1)
        ribbon((x,y+8),(x-22,y-18),(x-34,y-25),10,*tone,.57)
    fronds(152,6)

if __name__=='__main__': atlas('c',tile)
