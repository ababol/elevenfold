"""Soft lettuce, split wrack, wine kelp. Colour each fold across the lamina."""
from math import sin, cos, pi, sqrt
from pathlib import Path
import runpy, random
base=runpy.run_path(str(Path(__file__).with_name('05-a.py')))
poly,mix,tone,render=[base[k] for k in ('poly','mix','tone','render')]
random.seed(5422)
R=random.uniform
tau=pi*2

def bubble(x,y,r,c):
    for j in range(10):
        f=j/10
        color=mix(tone(c,.57),tone(c,1.51),sqrt(f))
        poly([(x+r*(.34*f+cos(a*tau/18)*(1-f)),y+1.23*r*(-.44*f+sin(a*tau/18)*(1-f))) for a in range(18)],color)
    poly([(x+r*(.43+.22*cos(a*tau/12)),y+r*(-.68+.21*sin(a*tau/12))) for a in range(12)],(242,222,155))

def leaf(x,y,h,dx,w,c,frill=1):
    phase=R(-pi,pi)
    freq=R(7,13)
    curve=R(-32,32)
    def mid(t):
        return x+t*dx+curve*sin(t*3)+frill*21*t*sin(t*freq+phase)
    for i in range(49):
        t=i/48
        a=mid(t)
        b=y-h*t
        slope=(mid(t+.01)-mid(t-.01))/(h*.02)
        width=w*(.16+.84*sin(t*1.76))**1.25*(1-t**9)**.37
        p=[]; colors=[]
        for j in range(27):
            u=(j-13)/13
            wave=phase+t*freq+3*u
            flounce=sin(t*22+u*5+phase)+.41*sin(t*44+u*8)
            offset=u*width*(.93+.24*abs(u)*flounce+.12*cos(wave))
            fold=sin(u*9+phase+2.3*t)
            p.append((a+offset,b+slope*offset*.34+width*.145*fold+.16*width*flounce*abs(u)))
            wet=max(0,cos(wave+fold))**13
            k=(.38+.72*t)*(.95+.22*fold+.135*sin(wave)+.08*cos(4*wave)+.24*abs(u)**3)
            if j in (0,25):k*=1.24
            if j==13:k*=1.29
            colors.append(mix(tone(c,k),(197,243,204),wet*.29*(.25+.75*t)))
        if i:
            for j in range(26):
                poly([last[j],last[j+1],p[j+1],p[j]],colors[j])
        last=p

def wrack(x,y,h,dx):
    phase=R(0,tau)
    def pos(t):return x+t*dx+18*sin(phase+t*8),y-h*t
    for j in range(15):
        a,b=pos(j/15);u,v=pos((j+1)/15)
        poly([(a-7,b+2),(a+7,b+2),(u+7,v-2),(u-7,v-2)],(127,133,56))
    for j in range(6):
        a,b=pos(.18+.144*j)
        sign=(-1)**j
        leaf(a,b,R(56,99),sign*R(35,59),R(15,26),(153,156,51),.21)
        if j in (1,3,4,5):bubble(a+sign*10,b-18,R(14,22),(183,131,43))
    bubble(*pos(.99),17,(182,146,45))

def paint(i,pen):
    if i==14:
        for j in range(5):
            leaf(142+52*j,501,[312,435,484,361,470][j],R(-80,65),R(23,51),
                 (107,166,64) if j%3 else (133,50,62),2)
        return
    focus=i==3 or 4<=i<12
    weed= i in (3,4,5,8,9)
    red=i in (6,10)
    if weed:
        for j in range(3):
            wrack(113+122*j,504,448 if j==1 else R(330,408),R(-48,48))
    if red:
        for j in range(7):
            leaf(118+j*42,508,R(285,473),R(-64,52),R(20,46),tone((163,48,66),R(.8,1.16)),1.62)
    n=4 if weed or red else 9
    for j in range(n):
        pos=R(-1,1)
        if not focus and j==2:pos=0
        h=R(338,472)*(1-.24*abs(pos))*(1-.33*j/n)
        if weed or red:h*=.57
        c=mix((33,138,76),(136,196,61),R(.19,.85))
        if i in (1,7,11,13):c=mix(c,(55,175,119),.59)
        leaf(244+pos*118,514,h,59*pos,R(48,100),tone(c,R(.82,1.16)),1.23)
render('d',paint)
