"""Silver sage, branching yucca and sprays of copper fountain grass."""
from canyon07 import *

def branch(x,y,ex,ey,width,tone):
    # Pairs of thick silver leaves curled up at their edges.
    stem=(x,y),((x+ex)*.5,ey*.73+y*.27),(ex,ey)
    blade(*stem,width*.26,scale(tone,.76),.2,.27)
    for k in range(7):
        t=.19+k*.119
        a,b=curve(*stem,t)
        s=width*(1.02-.39*t)
        for side in (-1,1):
            angle=pi*.5+side*R(.48,1.34)*(1.12-.43*t)-(ex-x)*.003
            length=s*R(2.07,3.54)
            tip=(a+length*cos(angle),b+length*sin(angle))
            # Leave a blunt lip on the outer edge.
            color=scale(tone,(.7+.35*t)*R(.84,1.16))
            sx,sy=(a+tip[0])/2,(b+tip[1])/2
            lens(sx,sy,length*.54,s*.55,angle,color,.23)
            line([(a,b),(sx,sy),(sx+length*.34*cos(angle),sy+length*.34*sin(angle))],
                 scale(color,1.34),2.4)
            if k>4:
                for q in (-.58,.63):
                    lens(tip[0]+s*.41*cos(angle+q),tip[1]+s*.41*sin(angle+q),
                         s*.83,s*.37,angle+q,scale(color,R(1,1.15)),.24)

def mound(i):
    tones=['628290','7b9b9c','70859a','759490','839e99']
    for h,num,r in [(404,18,178),(345,16,197),(241,13,170),(141,11,149)]:
        for j in range(num):
            t=2*(j+R(.04,.96))/num-1
            color=scale(choice(tones),R(.84,1.14)*(.82+h*.0005))
            branch(256+t*101,-2,256+t*r,h*sqrt(1-.56*t*t)*R(.71,1.07),R(13,25),color)

def sword(x,y,s):
    for k in range(29):
        d=R(-1,1)
        h=R(124,239)*(1-.83*d*d)*s
        blade((x+d*32*s,y),(x+d*80*s,y+h*.89),(x+d*212*s,y+h),
              R(17,31)*s,choice(['376c75','447983','538b8b','518893']),.32,.014,9,.43)

def bell(x,y,s,side,c):
    a=pi*1.5+side*.5
    lens(x+side*5*s,y-9*s,s*15,s*7,a,scale(c,.8))
    for j in (-1,1,0):
        petal(x,y,a+j*.47,(24+6*abs(j))*s,9*s,scale(c,1-.08*j),side*s*2)
    lens(x,y,6*s,5*s,a,'afad69')

def candle(x,y,s,lean):
    base=(x-lean*.47,-6)
    mid=(x-lean*.82,y*.56)
    blade(base,mid,(x,y),14*s,'738963',.36,.41)
    for i in range(10):
        t=i/10
        a,b=curve(base,mid,(x,y),1-t*.54)
        side=(-1)**i
        length=(14+t*76)*s
        u,v=a+side*length,b+R(13,22)*s
        blade((a,b),(u,b+57*s),(u,v),7*s,'a8ae69',.17,.54)
        for j in range(1,4):
            q=j/3
            f=(.58+.47*t)*s
            bell(a+side*length*q,b+(1-q)*17+R(0,12),f,side,choice(['ffedba','e8d4a9','f0dfb1']))
        bell(a,b+7*s,f,side,'f5e1b4')
    for j in range(5):
        d=R(-1,1)
        lens(x+d*16,y+12-j*6,16*s,7*s,pi*.5-d*.68,'efdfb6',.08)

def fountain(i):
    # A cascade of red strap leaves below long plumes of silky awns.
    light=['c4775b','a84d41','bc5c52','cc7866']
    wine=['763039','8c3940','853443','913638']
    for j in range(54):
        d=R(-1,1)
        h=R(167,319)*(1-.84*d*d)
        blade((256+d*49,0),(256+d*59,275),(256+229*d,h),R(9,19),
              choice(wine+light),.21,.04,12,.21)
    for j in range(6 if i in (3,10) else 4):
        d=(j-2.52)*.36+R(-.12,.12)
        h=R(412,473)-d*d*147
        stalk=(256+d*46,-6),(256+d*41,h*(1.02+.27*d*d)),(256+d*216,h)
        blade(*stalk,6,'993942',.21,.41)
        color=choice(['b44c55','bd5f61','982c48','a63853'])
        for k in range(34):
            t=.48+k*.014
            x,y=curve(*stalk,t)
            r=R(.71,1.1)*(.34+.66*sin(k*pi/34)**.75)
            for side in (-1,1):
                u,v=curve(*stalk,t+.078)
                u+=side*18*r
                col=mix(color,'f3aa88',R(0,.29)+.27*(k/34)**3)
                blade((x,y),((x+u)*.5+side*7*r,(y+v)*.5),(u,v),16*r,col,.17,.22,6)
                line([(x,y),(u+side*R(2,7)*r,v+R(3,14))],mix(col,'ffd1ac',R(.19,.62)),R(1,3))
    for j in range(23):
        d=R(-1,1)
        blade((256+d*38,-5),(256+d*63,189),(256+d*208,R(71,219)),R(9,16),choice(light+wine),.2,.03)

def draw(i):
    if i==15:
        for j in range(4):
            x=128+j%2*256; y=371-j//2*256
            if j<2:petal(x-55,y-45,.77,147,51,'f0d7a1',13)
            else:lens(x,y,53,24,1.3,'c88455',.3)
    elif i in (0,1,12):mound(i)
    elif i in (2,3,6,10,13,14):fountain(i)
    else:
        candle(256+R(-54,54),R(416,445),R(.88,1.16),R(-97,97))
        if i%4==1:candle(146,331,.71,-106)
        sword(256,-6,1)
paint('c',draw)
