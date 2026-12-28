"""Intertidal reef. Paint solid antlers, lobed shelves and brain coral, then soft polyps."""
from math import sin, cos, pi, sqrt
from pathlib import Path
import runpy, random
base=runpy.run_path(str(Path(__file__).with_name('05-a.py')))
poly,mix,tone,render,S=[base[k] for k in ('poly','mix','tone','render','S')]
random.seed(5232)
R=random.uniform
tau=pi*2
rose=(213,99,111)
cream=(229,189,147)
aqua=(48,177,170)
lilac=(167,118,192)
blush=(238,158,148)

def dot(x,y,r,c,ratio=1):
    pen.ellipse(((x-r)*S,(y-r*ratio)*S,(x+r)*S,(y+r*ratio)*S),tone(c))

def bough(x,y,u,v,r,s,c):
    # A side-lit cylinder with a soft cap.
    for i in range(10):
        f=i/10
        a=x+.36*r*f;b=u+.36*s*f
        k=.5+.71*sqrt(f)
        p,q=r*(1-f),s*(1-f)
        poly([(a-p,y),(a+p,y),(b+q,v),(b-q,v)],tone(c,k))
        dot(a,y,p,tone(c,k))
        dot(b,v-i*.05*s,q,tone(c,k+.07))

def horn(x,y,length,lean,r,c,depth):
    u=x+length*lean
    v=y-length*R(.84,1.08)
    u=max(28,min(460,u))
    bough(x,y,u,v,r,r*.79,c)
    if depth:
        for d in (-1,1):
            horn(u,v,length*R(.61,.79),lean*.31+d*R(.36,.88),r*.72,
                 mix(c,cream,.105),depth-1)
        if depth==2:
            horn(u,v,length*.62,R(-.15,.15),r*.59,tone(c,1.13),1)
    else:
        dot(u+2,v-r*.36,r*.58,mix(c,(255,225,199),.57),.67)

def brain(x,y,r,c):
    for j in range(36):
        f=j/36
        dot(x+r*.16*f,y-r*.43*f,r*(1-f),tone(c,.49+.69*sqrt(f)),.97)
    for k in range(-5,6):
        pts=[]
        for j in range(80):
            v=(j-40)/40
            u=k*.174+.048*sin(v*13+k)+.024*sin(v*21+k*.7)
            if u*u+v*v>.81:continue
            pts.append(((x+r*(u+.056*v))*S,(y+r*v)*S))
        for dx,dy,width,t in [(0,0,.097,.57),(2,-3,.067,1.22),(1,-1,.026,.81)]:
            if len(pts)>1:pen.line([(a+dx*S,b+dy*S) for a,b in pts],tone(c,t),width=int(width*r*S))

def shelf(x,y,r,c):
    bough(x,506,x,y+11,r*.34,r*.23,tone(c,.73))
    for j in range(16):
        t=j/15
        w=r*(.23+.72*t**1.5)
        dot(x,y+r*.62*(1-t),w,tone(c,.45+t*.46),.24)
    for i in range(14):
        a=tau*i/14
        dot(x+.82*r*cos(a),y+.21*r*sin(a),.18*r,mix(c,cream,.33),.47)
    for j in range(8):
        t=j/8
        dot(x,y,r*(.9-.81*t),tone(c,.99+.32*(1-t)),.235)
    for i in range(75):
        a=tau*i/75;d=R(.13,.88)
        dot(x+r*d*cos(a),y+r*.22*d*sin(a),r*.019,tone(c,R(.68,1.31)))

def fan(x,y,r,c):
    ends=[]
    for j in range(23):
        angle=(j-11)/11*1.04
        path=[(x,y)]
        for t in range(1,10):
            d=t/9*r
            p=x+d*.56*sin(angle)+R(-7,7)
            q=y-d*cos(.68*angle)+R(-9,9)
            if ends and R(0,1)<.47:
                pen.line([(int(a*S),int(b*S)) for a,b in [ends[t-1],(p,q)]],tone(c,R(.55,1)),4*S)
            path.append((p,q))
        pen.line([(int(a*S),int(b*S)) for a,b in path],tone(c,R(.81,1.2)),8*S)
        dot(p,q,6,mix(c,cream,.48))
        ends=path

def anemone(x,y,r,c):
    for j in range(18):
        t=R(-1,1)
        u=x+r*t
        v=y-r*R(.67,1.16)+t*t*.44*r
        bough(x+t*.23*r,y,u,v,.085*r,.053*r,tone(c,R(.75,1.17)))
        dot(u,v,.072*r,mix(c,cream,.5))

def star(x,y,r,c):
    # Crinoids have a double row of soft pinnules along each arm.
    for arm in range(9):
        angle=(arm-4)*.305
        length=r*R(.7,1.08)
        a,b=x,y
        for i in range(1,21):
            t=i/20
            theta=angle+.41*sin(4.5*t+arm*.71)
            u=a+length*.05*sin(theta)
            v=b-length*.05*cos(theta)
            pen.line([(a*S,b*S),(u*S,v*S)],tone(c,.58+.51*t),8*S)
            for d in (-1,1):
                f=theta+.84*d
                reach=length*.16*(1-.82*t**3)
                pen.line([(u*S,v*S),((u+reach*sin(f))*S,(v-reach*cos(f))*S)],tone(c,.64+.48*t+.15*d),5*S)
            a,b=u,v

def shell(x,y,r):
    for layer in (-1,1):
        for j in range(18):
            t=(j-8.5)/8.5
            cx=x+r*t
            cy=y+r*layer*(.39-.2*t*t)+r*.14*t
            pen.line([(x*S,(y+layer*r*.14)*S),(cx*S,cy*S)],tone((192,156,182),1-.26*t*t),int(.15*r*S))
            dot(cx,cy,r*.082,cream,.83)
        dot(x,y,r*.89,(83,62,107),.23)
    dot(x+22,y+5,r*.36,(143,103,158),.32)

def paint(i,p):
    global pen
    pen=p
    if i in (0,1,2,12,13):
        if i==0:brain(232,314,202,aqua)
        if i==1:
            shelf(280,142,171,rose)
            shelf(153,277,137,blush)
            shelf(314,366,125,cream)
        if i==2:
            brain(282,292,167,lilac)
            brain(125,382,110,blush)
        if i==12:
            brain(273,342,153,aqua)
            shelf(139,248,118,(106,168,170))
            shelf(342,307,120,lilac)
        if i==13:
            shelf(195,245,156,blush)
            brain(340,385,98,cream)
            shell(221,360,144)
    elif i==14:
        star(222,502,251,tone((195,142,181),.94))
        star(310,494,164,(76,187,172))
    elif i==3:
        anemone(218,503,221,lilac)
        anemone(304,507,154,(111,191,181))
        anemone(128,509,109,blush)
    else:
        c=[rose,cream,aqua,lilac][i%4]
        if i in (7,11):fan(245,476,401,c)
        else:
            horn(243,503,149,R(-.18,.18),39,c,3)
            horn(152,496,121,-.24,29,tone(c,.91),2)
            horn(303,504,109,.42,26,tone(c,1.1),2)
        brain(248,486,73,tone(c,.73))
    for x in range(119,395,61):
        dot(x,502,R(27,65),tone((60,88,107),R(.68,1.14)))
render('e',paint)
