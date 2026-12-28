"""Sea lavender in branching sprays, pink thrift buttons and waxy spoon leaves."""
from math import sin, cos, pi, sqrt
from pathlib import Path
import runpy, random
base=runpy.run_path(str(Path(__file__).with_name('05-a.py')))
poly,mix,tone,render,blade=[base[k] for k in ('poly','mix','tone','render','blade')]
random.seed(1827)
R=random.uniform
tau=pi*2

def ellipse(x,y,w,h,t,c,n=11):
    poly([(x+cos(t)*w*cos(i*tau/n)-sin(t)*h*sin(i*tau/n),
           y+sin(t)*w*cos(i*tau/n)+cos(t)*h*sin(i*tau/n)) for i in range(n)],c)

def spoon(x,h,dx,w,c):
    bow=R(-40,48)
    for i in range(19):
        t=i/18
        a=x+t*(dx+bow*(1-t))
        b=510-h*t
        width=w*(.16+.91*t**1.6)*sqrt(max(0,1-t**6))
        p=[(a+f*width,b+f*width*(dx+(1-2*t)*bow)/h) for f in [-1,-.07,.06,.92,1]]
        if i:
            for j,k in enumerate([.79,1.31,1.0,1.24]):
                poly([last[j],last[j+1],p[j+1],p[j]],tone(c,k*(.46+.64*t)))
        last=p

def florets(x,y,r,c,thrift):
    # A domed head. Lower cups are in shade with a fine rim of reflected sky.
    ellipse(x,y,r*.92,r*.76,0,tone(c,.57))
    for j in range(35 if thrift else 14):
        a=j*2.399
        d=sqrt(1-j/(35 if thrift else 14))
        i=x+r*d*cos(a)
        b=y+r*(.79*d*sin(a)-.23*(1-d))
        lit=.81+.32*(y-b)/r+.11*(i-x)/r+.18*(1-d)
        petal=tone(c,lit*R(.8,1.14))
        size=r*R(.185,.29)*(1 if thrift else 1.53)
        ellipse(i,b+size*.19,size,size*.94,a,tone(petal,.74),7)
        for k in range(5):
            f=a+k*tau/5
            ellipse(i+size*.57*cos(f),b+size*.49*sin(f),size*.69,size*.49,f,tone(petal,1.11-.16*sin(f)),6)
        ellipse(i,b,size*.29,size*.24,0,mix(petal,(253,212,177),.46),6)

def stem(x,y,u,v,w,c):
    poly([(x-w,y),(x+w,y),(u+w*.66,v),(u-w*.66,v)],tone(c,.68))
    poly([(x,y),(x+w,y),(u+w*.66,v),(u,v)],tone(c,1.22))

def paint(i,pen):
    bloom=i in range(4,12)
    heads=i==3
    kind=i%4
    thrift=kind in (1,3)
    c=[(166,112,224),(226,146,181),(136,117,218),(222,165,204)][kind]
    leaves=14 if bloom else 32
    for j in range(leaves):
        if bloom and j==leaves//2:
            n=5 if thrift else 4
            for k in range(n):
                f=2*k/(n-1)-1
                u=244+f*151+R(-15,15)
                v=83+92*f*f+R(-13,56)
                green=(111,145,116)
                x=244+(u-244)*.68
                stem(x,507,u,v,6,green)
                if thrift:
                    florets(u,v,R(38,59),tone(c,R(.87,1.09)),True)
                else:
                    for side in (-1,1):
                        for l in range(3):
                            a=u+side*(l*14+19)+R(-13,10)
                            b=v+l*37+R(-6,17)
                            stem(u+(x-u)*.31,b+83,a,b,4,green)
                            florets(a,b,R(16,28),tone(c,R(.84,1.17)),False)
                    florets(u,v-19,R(22,34),tone(c,1.07),False)
        f=R(-1,1)
        x=244+f*138
        h=R(271,479)*(1-.32*abs(f))*(1-.35*j/leaves)
        green=mix((43,108,103),(147,184,136),R(.06,1))
        if heads or j%4==0:
            blade(x,505,h*(.78 if bloom else 1.07),f*71+R(-34,37),R(-36,36),R(10,21),tone(green,1.19))
        else:
            spoon(x,h*(.59 if bloom else 1),f*85+R(-38,38),R(20,46),green)
    if i==13:
        for j in range(3):
            florets(R(89,398),R(146,270),R(24,36),(167,127,202),False)
render('c',paint)
