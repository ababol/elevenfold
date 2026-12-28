"""Pearl grass. Folded seagrass ribbons with an iridescent wet edge."""
from math import sin, cos, pi
from pathlib import Path
import runpy, random
base=runpy.run_path(str(Path(__file__).with_name('05-a.py')))
poly,mix,tone,render=[base[k] for k in ('poly','mix','tone','render')]
random.seed(51051)
R=random.uniform

def bead(x,y,r):
    # A little bit of sky and a dark rim where the ribbon holds the bead.
    for dx,dy,k,c in [(0,.18,1.14,(17,66,79)),(0,0,1,(119,172,188)),
                      (0,-.09,.88,(172,197,213)),(-.12,-.2,.65,(217,222,235)),
                      (.13,.35,.32,(202,163,214)),(-.3,-.4,.28,(251,254,244))]:
        poly([(x+dx*r+cos(t*pi/10)*k*r,y+dy*r+sin(t*pi/10)*k*r) for t in range(20)],c)

def ribbon(x,h,span,w,c,phase,pearl,tail=False):
    twist=R(-2,3)
    sweep=R(35,67)
    length=R(4.5,6.8)
    if tail:
        length*=1.53
    def centre(t):
        return x+t*span+sweep*(sin(t*length+phase)-sin(phase))*(.2+.8*t)
    for i in range(49):
        t=i/48
        y=505-t*h
        a=centre(t)
        roll=sin(t*6+twist)
        # One surface rolls out of sight, the underside picks up the sun.
        width=w*(.4+.62*abs(roll))*(1-t**5)**.46
        normal=(centre(t+.01)-centre(t-.01))/(h*.02)
        p=[(a+f*width,y+normal*f*width) for f in [-.5,-.4,-.085,.06,.37,.5]]
        if i:
            gloss=max(0,cos(t*10+twist+1))**9
            val=(.34+.87*t**.6)*(.9+.21*roll)
            colour=mix(tone(c,val),(222,236,215),.67*gloss)
            for j,k in enumerate([1.4,.94,1.31,.74,1.04]):
                poly([last[j],last[j+1],p[j+1],p[j]],tone(colour,k))
        last=p
    if pearl:
        t=R(.79,.945)
        bead(centre(t),505-t*h,R(17,23))

def paint(i,pen):
    if i==14:
        # A few long strands left hanging over the lip, in place of crop stubble.
        for j in range(7):
            ribbon(108+45*j,[310,397,482,333,451,373,322][j],R(-49,44),R(26,53),
                   mix((44,111,118),(151,214,178),R(.19,.89)),R(0,2.4),False,True)
        return
    accent=3<=i<=11
    n=10 if accent else 18
    turn=R(-1,1)
    for j in range(n):
        pos=R(-1,1)
        x=232+pos*138
        h=R(310,482)*(1-.18*abs(pos))*(1-j/n*.24)
        if j==3:h=491
        c=mix((38,110,110),(129,203,146),R(.06,1))
        if i%4==0:c=mix(c,(157,207,136),.54)
        if i%4==2:c=mix(c,(92,173,170),.48)
        ribbon(x,h,R(-37,32)+pos*24,R(28,57),tone(c,R(.82,1.18)),
               turn+R(-.44,.44),accent and j in [3,n-3,n-1])
render('b',paint)
