"""Susuki. The panicle is a comb of filaments swept back along a bowed spine."""
from canal06 import *

def blade(x,h,span,drop,w,shade):
    p=bez((x,-8),(x+span*.07,h*.74),(x+span*.58,h*(1+.25*drop)),(x+span,h*(1-drop)))
    ribbon(p,lambda t:w*(1-t**1.7)**.78,lambda t:tone(shade,.61+.43*sin(t*2.35)+.12*t),18,.97)

def silk(a,b,base,wide):
    x,y=a
    dx,dy=b[0]-x,b[1]-y
    axis=bez(a,(x+dx*.16,y+.56*dy),(x+dx*.67,y+.97*dy),b)
    ribbon(axis,lambda t:5*(1-t),lambda t:base,20)
    for i in range(55):
        t=U(0,.84)
        sign=choice([-1,1])
        u=min(1,t+U(.13,.46))
        x,y=axis(t)
        xx,yy=axis(u)
        w=wide*sign*U(.45,1.08)*sin(pi*(u*.87+.08))**.62
        bright=(255,238,202) if sign>0 else (228,189,168)
        col=tone(mix(base,bright,U(.18,.94)),U(.85,1.09))
        p=bez((x,y),(x+.16*(xx-x)-.34*w,y+.44*(yy-y)+.34*w),
            (xx-.24*(xx-x)-w,yy-.12*(yy-y)+w),(xx-.77*w,yy+.88*w))
        ribbon(p,lambda q:1+U(3,6)*sin(pi*q),lambda q:mix(col,bright,q*.7),9)
        for j in range(4):
            q=U(.3,.94)
            r,s=p(q)
            stroke((r,s),(r+2,s+8),(r+8,s+10),(r+U(8,21),s+U(5,16)),U(1,2.4),mix(col,(255,235,214),U(.15,.83)),4)
def paint(i):
    if i==15:
        for x in (116,372):
            for y in (116,372):
                silk((x-55,y-68),(x+53,y+59),(198,141,123),22)
        return
    if i==13:
        for j in range(49):
            x=U(104,384)
            end=U(10,478)
            col=choice([(115,151,82),(86,142,108),(169,169,86)])
            ribbon(bez((x,-6),(x,128),(end,281),(end,U(249,483))),lambda t:U(9,17)*(1-t**2),lambda t:tone(col,.67+.53*sin(t*2.7)),15,1)
        return
    if 3<=i<=11:
        base=[(167,120,110),(161,116,100),(194,146,101),(172,105,117)][i%4]
        n=5 if i==3 else [3,2,3,2][i%4]
        for j in range(n):
            x=U(45,215)
            top=U(360,465) if j else 463
            end=105+(j+.53)*329/n+U(-20,17)
            root=end-U(84,141)
            start=top-U(106,166)
            p=bez((x,-2),(x+U(-70,40),start*.52),(root-38,start*.84),(root,start))
            ribbon(p,lambda t:9-3*t,lambda t:mix((90,107,61),(224,170,113),t),16,1)
            for h in (.25,.49):
                r,s=p(h)
                d=choice([-1,1])*U(73,147)
                ribbon(bez((r,s),(r+d*.2,s+96),(r+d*.76,s+103),(r+d,s+U(32,111))),lambda t:11*(1-t**1.6),lambda t:(149,154,79),13,1)
            silk((root,start),(end,top),base,12 if i==3 else U(17,24))
        return
    for j in range(69 if i<3 else 46):
        x=U(76,412)
        h=U(258,459)*(1-.32*abs(x-244)/168)
        extent=U(7,480)
        drop=U(.16,.85)*min(1,abs(extent-x)/177)
        col=choice([(105,140,87),(123,147,75),(109,145,111),(175,161,87),(73,117,91),(158,158,80)])
        if j<4: h=U(436,482);drop=U(0,.18)
        blade(x,h,extent-x,drop,U(10,22),tone(col,U(.92,1.25)))
atlas('a',paint)
