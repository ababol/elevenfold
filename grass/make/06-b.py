"""Hanashobu. Three low falls and three curled standards over a fan of sword leaves."""
from canal06 import *

pairs=[((43,25,92),(160,105,213)), ((30,42,119),(91,161,245)),
       ((87,92,155),(224,221,233)), ((55,20,110),(116,86,215))]
greens=[(94,172,140),(102,172,139),(86,160,148),(128,179,112),(113,189,145),(88,181,173)]
def iris(x,y,s,c):
    dark,light=pairs[c]
    tilt=U(-.24,.24)
    face=U(.79,1.08)
    def pt(dx,dy):
        return (x+s*(dx-tilt*dy),y+s*(dy+tilt*dx))
    # Three upright standards, lighter along the narrow folded inner lip.
    for j in [-1,1,0]:
        h=U(47,61) if j else U(62,71)
        axis=bez(pt(0,-2),pt(4*j,h*.52),pt(j*51,h*.64),pt(j*41,h))
        ribbon(axis,lambda t:s*(44 if j else 52)*sin(pi*t)**.52,
               lambda t:mix(dark,tone(light,1.31),.21+.79*t),21,1)
        stroke(axis(.09),axis(.6),axis(.73),axis(1),5,tone(light,1.18))
    # The outer falls rise at the throat, then droop. Paint a fluted edge
    # and yellow signal on each, following the same curve as the blade.
    for j in [-1,1,0]:
        side=j*(face if j<0 else 1)
        axis=bez(pt(0,0),pt(side*51,28 if j else 7),
                 pt(side*71,-9 if j else -33),pt(side*65,-56 if j else -76))
        def fall(t,u):
            r=t*(1-.18*u*u+.035*sin(11*u))
            a,b=axis(r)
            radius=s*(41 if j else 39)*(.21+.79*sin(pi*r*.81)**1.29)
            return a+u*radius*(.52+.48*r),b+u*radius*j*(1-r)*.88
        for k in range(20):
            u=(k-10)*.1
            g=.97+.14*cos(u*8)+U(-.07,.06)
            for q in range(13):
                t=q/13
                col=tone(mix(dark,light,.22+.73*t),g+(.19 if q==12 else 0))
                poly([fall(t,u),fall(t,u+.1),fall(t+1/13,u+.1),fall(t+1/13,u)],col)
        ribbon(lambda t:axis(t*.49),lambda t:13*s*sin(t*pi)**.65,lambda t:(226,203,183),16)
        ribbon(lambda t:axis(t*.46),lambda t:9*s*sin(t*pi)**.5,lambda t:(252,187,54),14)
def sword(x,span,h,w,col,bend):
    path=bez((x,-6),(x+span*.19,h*.43),(x+.5*span,h*.85+bend),(x+span,h))
    ribbon(path,lambda t:w*(1-.46*t**2-.54*t**7),lambda t:tone(col,.7+.47*t),20,1.04)
    stroke(path(.12),path(.43),path(.74),path(1),5,(165,217,180))
def paint(i):
    if i==15:
        for j in range(4):
            x=70+j%2*250
            y=34+j//2*252
            petal(x,y,95,142,58,*pairs[j],9,.33,.92)
        return
    if i==13:
        # A few long, wet blades drape over the gunwale.
        for j in range(11):
            x=U(212,270)
            end=U(18,470)
            col=tone(choice(greens),U(.65,.94))
            ribbon(bez((x,-6),(x,129),(end,230),(end,U(261,480))),
                   lambda t:31*(1-t**1.7),lambda t:tone(col,.69+.45*sin(t*2.7)),15,1)
        return
    if 3<i<=11:
        x=U(174,292)
        end=U(201,287)
        y=U(356,368)
        ribbon(bez((x,-2),(x,120),(end,281),(end,y)),lambda t:22-7*t,lambda t:(112,169,116),17,1)
        for sign in (-1,1):
            sword(x,end-x+sign*U(58,111),y*.66,39,choice(greens),0)
            petal(end,y-88,sign*25,81,12,(54,101,64),(159,183,77))
        iris(end,y,U(1.48,1.58),i%4)
        return
    if i==3:
        for j in range(12):
            x=U(97,351)
            end=U(38,445)
            y=U(245,397)
            stroke((x,-2),(x,140),(end,240),(end,y),9,(142,155,83))
            ribbon(bez((end,y-12),(end,y+18),(end+4,y+41),(end+4,y+69)),lambda t:14*sin(pi*t)**.25,lambda t:mix((85,64,69),(163,117,86),t),12,1)
        return
    # One open fan to each rhizome. The outer leaves fold down to the water.
    for j in [0,-4,4,-3,3,1,-1,2,-2]:
        x=U(216,270)
        span=j*46+U(-16,16)
        h=U(368,480)*(1-abs(j)*U(.07,.135))
        sword(x,span,h,U(34,54),choice(greens),U(0,39))
atlas('b',paint)
