"""Needlegrass. Successive fans of rolled leaves and a loose spray of seeds."""
from canyon07 import *
from math import atan2

def panicle(x,y,x1,y1,tone,sz):
    # The panicle hangs to one side with its weight. Small paired seeds
    # lean out further on the outside of the bend.
    drift=(x1-x)/174
    mid=(x+R(-43,35)+drift*28, y1*(.61+.62*abs(drift)))
    p=lambda t: curve((x,y),mid,(x1,y1),t)
    blade((x,y),mid,(x1,y1),sz*9,tone,.23,.47,16,.07)
    for j in range(8):
        t=.69+.038*j
        u,v=p(t)
        side=1 if j%2 else -1
        length=R(18,42)*(1.57-t)*sz
        dx=x1-mid[0];dy=y1-mid[1]
        a=atan2((1-t)*mid[1]+t*dy,(1-t)*(mid[0]-x)+t*dx)+side*R(.31,.82)
        ex,ey=u+cos(a)*length,v+sin(a)*length
        line([(u,v),(ex,ey)],tone,sz*3.9)
        for k in range(2):
            s=.63+.37*k
            X,Y=u+(ex-u)*s,v+(ey-v)*s
            gold=scale(choice(['ffdc88','e9b55c','f8d78e']),R(.84,1.05))
            angle=a-side*R(.14,.46)
            lens(X,Y,sz*7.7,sz*3.35,angle,gold,.17)
            line([(X,Y),(X+sz*17*cos(angle),Y+sz*17*sin(angle))],gold,sz*1.85)

def tuft(n,h,tone,spread):
    # A thin base and long blades, with a small break where each one folds.
    for j in range(n):
        d=R(-1,1)
        x=256+d*R(12,40)+R(-16,16)
        x1=256+d*R(142,242)*spread
        y1=h*(1-.46*abs(d)**1.62)*R(.7,1)
        mid=(x+R(-37,29)+.26*(x1-x),y1*(.61+.56*d*d))
        col=scale(choice(tone),R(.81,1.08))
        w=R(8,15)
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
        for j in range(5 if i==3 else 4):
            d=(j-1.85)/2.55
            panicle(256+d*32,0,256+d*183+R(-36,36),R(401,443)-d*d*117,choice(tone),R(1.05,1.39))
        tuft(17,223,tone,.91)
    else:
        tone=[gold,straw,copper][i%3]
        tuft(20,442,copper,1)
        tuft(18,482,tone,1)
        tuft(12,377,gold,.99)
        tuft(9,285,straw,.91)
        tuft(8,207,tone,.77)
paint('a',draw)
