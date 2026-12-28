"""Needlegrass. Successive fans of rolled leaves and a loose spray of seeds."""
from canyon07 import *
def panicle(x,y,x1,y1,tone,sz):
    bow=R(-44,44)
    p=lambda t: curve((x,y),(x*.74+x1*.26+bow,y1*.92),(x1,y1),t)
    line([p(i/16) for i in range(17)],tone,5*sz)
    for j in range(9):
        t=.63+.04*j
        u,v=p(t)
        side=1 if j%2 else -1
        length=R(24,56)*(1.43-t)*1.5*sz
        dx=(x1-x)/560+side*R(.31,.83)
        end=(u+dx*length,v+length)
        blade((u,v),(u+dx*length*.8,v+length*.43),end,3.8*sz,tone,0,.4,6)
        for k in range(2):
            s=1-.23*k
            a=u+dx*length*s+R(-2,2);b=v+length*s
            gold=scale(choice(['ffdc88','e9b55c','f8d78e']),R(.85,1.05))
            d=dx+R(-.35,.35)
            blade((a,b),(a+5*d*sz,b+6*sz),(a+12*d*sz,b+15*sz),sz*5,gold,.17,.03,5,.67)
def tuft(n,h,tone,spread):
    # A thin base and long blades, with a small break where each one folds.
    for j in range(n):
        d=R(-1,1)
        x=256+d*R(12,40)+R(-16,16)
        x1=256+d*R(142,242)*spread
        y1=h*(1-.46*abs(d)**1.62)*R(.7,1)
        mid=(x+R(-37,29)+.26*(x1-x),y1*(.61+.56*d*d))
        col=scale(choice(tone),R(.81,1.08))
        w=R(7,15)
        blade((x,-8),mid,(x1,y1),w,col,R(.16,.36),R(.025,.16),13,.07)
        if j%4==0:
            line([curve((x,-8),mid,(x1,y1),k/12) for k in range(3,12)],scale(col,1.27),w*.22)
def draw(i):
    if i==15:
        for j in range(4):
            x=128+j%2*256; y=371-j//2*256
            lens(x,y,74 if j<2 else 43,19 if j<2 else 28,.7,choice(['eac47b','cf9b56']),.35)
            line([(x-65,y-56),(x+80,y+75)],'ffe2ad',5)
        return
    copper=['ac582e','bd7635','c98c44','b5692e']
    gold=['cd9242','d49f4c','dda557','da9641']
    straw=['e6bb6d','f2ce82','e3ac56','f4cd74']
    if 3<=i<=11:
        tone=[straw,copper,gold,straw][i%4]
        for j in range(7 if i==3 else 5):
            d=(j-2.6)/3.35
            panicle(256+d*32,0,256+d*183+R(-36,36),R(326,414)-d*d*61,choice(tone),R(1.09,1.55))
        tuft(23,261,tone,.91)
    else:
        tone=[gold,straw,copper][i%3]
        tuft(32,455,copper,1)
        tuft(25,492,tone,1)
        tuft(18,347,gold,.99)
        tuft(12,295,straw,.91)
        tuft(10,225,tone,.77)
paint('a',draw)
