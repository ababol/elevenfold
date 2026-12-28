"""Hanashobu. Three low falls and three curled standards over a fan of sword leaves."""
from canal06 import *

pairs=[((43,25,92),(160,105,213)), ((30,42,119),(91,161,245)),
       ((87,92,155),(224,221,233)), ((55,20,110),(116,86,215))]
greens=[(94,172,140),(102,172,139),(86,160,148),(128,179,112),(113,189,145),(88,181,173)]
def iris(x,y,s,c):
    dark,light=pairs[c]
    tilt=U(-.31,.31)
    facing=U(.68,1)
    def fall(x,y,dx,dy,w,*args):
        petal(x,y,dx*(1 if dx>0 else facing)-dy*tilt,dy+dx*tilt,w*(.72+.28*facing),*args)
    for j in [-1,1]:
        fall(x,y,j*92*s,U(1,21)*s,29*s,dark,light,9*s*j,.61,1)
    for j in [-1,1,0]:
        fall(x,y,(29*j+U(-8,8))*s,(U(32,45) if j else 62)*s,(15 if j else 19)*s,
              dark,tone(light,1.22),-j*9*s,.16,1)
    for j in [-1,1,0]:
        fall(x,y,j*67*s,(-23 if j else -58)*s,31*s,dark,light,j*8*s,.62,.9)
        fall(x,y,j*35*s,(-9 if j else -28)*s,8*s,(255,196,62),(243,224,142),0,.14,.5)
    for j in [-1,0,1]:
        fall(x,y,18*j*s,18*s,7*s,light,(214,204,238))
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
        end=U(186,303)
        y=U(372,388)
        ribbon(bez((x,-2),(x,120),(end,281),(end,y)),lambda t:22-7*t,lambda t:(112,169,116),17,1)
        for sign in (-1,1):
            sword(x,end-x+sign*U(58,111),y*.71,39,choice(greens),0)
            petal(end,y-88,sign*25,81,12,(54,101,64),(159,183,77))
        iris(end,y,U(1.37,1.52),i%4)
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
