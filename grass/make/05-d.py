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
    freq=R(6,10)
    curve=R(-32,32)
    def mid(t):
        return x+t*dx+curve*sin(t*3)+frill*17*t*sin(t*freq+phase)
    for i in range(49):
        t=i/48
        a=mid(t)
        b=y-h*t
        slope=(mid(t+.01)-mid(t-.01))/(h*.02)
        width=w*(.08+.92*sin(t*1.69))**1.25*(1-t**10)**.38
        p=[]; colors=[]
        for j in range(27):
            u=(j-13)/13
            wave=phase+t*freq+3*u
            flounce=sin(t*22+u*5+phase)+.41*sin(t*44+u*8)
            offset=u*width*(.93+.24*abs(u)*flounce+.12*cos(wave))
            fold=sin(u*9+phase+2.3*t)
            p.append((a+offset,b+slope*offset*.23+width*.145*fold+.16*width*flounce*abs(u)))
            wet=max(0,cos(wave+fold*1.26))**38
            k=(.44+.69*t)*(.94+.26*fold+.165*sin(wave)+.06*cos(4*wave)+.21*abs(u)**3)
            if j in (0,25):k*=1.35
            if j==13:k*=1.21
            colors.append(mix(tone(c,k),(189,241,234),(.58*wet+.29*(i==48))*(.19+.81*t)))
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
        if j in (1,3,4,5):bubble(a+sign*10,b-18,R(20,27),(162,123,55))
    bubble(*pos(.99),24,(175,137,53))

def ribbon(x,y,h,dx,w,c,drift):
    # The tip turns back on itself under the pull of the tide.
    phase=R(-2.1,2.1)
    for i in range(71):
        t=i/70
        a=x+dx*t+drift*t**3+31*sin(phase+9*t)
        b=y-h*(t-.23*t**9)
        radius=w*(.51+.42*sin(t*pi)+.21*cos(12*t))*(1-t**8)**.49
        p=[]; colors=[]
        for j in range(21):
            u=(j-10)/10
            fold=sin(u*3.4+phase+8*t)
            edge=sin(21*t+4*u)*u*u
            p.append((a+u*radius*(1+.18*edge),b+radius*(.54*fold+.17*edge)))
            k=(.54+.7*t)*(1+.37*fold+.11*edge)
            shine=max(0,cos(u*3.4+phase+8*t))**24
            if j in (0,19):k*=1.39
            colors.append(mix(tone(c,k),(245,183,195),shine*.46*t))
        if i:
            for j in range(20):poly([last[j],last[j+1],p[j+1],p[j]],colors[j])
        last=p

def paint(i,pen):
    if i==14:
        for j in range(4):
            leaf(142+67*j,503,[341,431,468,386][j],R(-66,70),R(34,53),
                 (43,152,119) if j==2 else (149,52,79),1.69)
        return
    if i in (3,4,5,8,9):
        for j in range(3):
            wrack(121+119*j,504,448 if j==1 else R(330,408),R(-26,26))
    elif i in (6,10):
        for j in range(4):
            ribbon(156+56*j,504,553 if j==1 else R(412,526),R(-26,26),R(38,59),
                   tone((159,46,74),R(.81,1.14)),(j-1.62)*66)
    else:
        for j in range(3):
            pos=(0,-1,1)[j] if i%2 else (1,0,-1)[j]
            h=R(404,463)*(1-.24*abs(pos))
            c=mix((27,151,119),(121,195,77),R(.13,.74))
            if i in (1,7,11,13):c=mix(c,(36,177,142),.55)
            leaf(244+pos*56,514,h,32*pos,144 if not pos else R(98,118),tone(c,R(.86,1.07)),1.28)
render('d',paint)
