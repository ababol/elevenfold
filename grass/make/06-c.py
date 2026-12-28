"""Hagi bending over the gunwale, with scattered blue kikyo."""
from canal06 import *

greens=[(78,128,64),(84,145,86),(104,144,63),(135,159,74),(66,138,104),(113,157,92)]
pinks=[((139,48,93),(243,131,170)),((154,45,103),(241,126,160)),((137,51,96),(234,117,164)),((178,67,103),(255,167,183))]
def leaf(x,y,a,l,c):
    dx,dy=cos(a)*l,sin(a)*l
    ribbon(bez((x,y),(x+.18*dx,y+.27*dy),(x+.79*dx,y+.84*dy),(x+dx,y+dy)),
        lambda t:l*.49*sin(t*pi)**.56,lambda t:tone(c,.85+.3*t),9,.9)
def clover(x,y,a,l):
    c=choice(greens)
    for j in (1,-1,0):
        leaf(x,y,a+j*.86,l*U(.7,1.04),tone(c,U(.89,1.18)))
def floret(x,y,s,c):
    dark,light=pinks[c]
    dark=mix(dark,(255,116,194),.53)
    light=mix(light,(255,188,222),.57)
    for j in [1,-1]:
        ribbon(bez((x,y),(x+j*s*.13,y+s*.63),(x+j*s*.55,y+s*.83),(x+j*s*.56,y+s*.95)),
          lambda t:s*.72*sin(t*pi)**.5,lambda t:mix(dark,light,t),7,.57)
    ribbon(bez((x,y-.35*s),(x,y),(x,y+.39*s),(x,y+.69*s)),lambda t:s*.71*sin(t*pi)**.6,
        lambda t:mix(dark,(255,197,194),t),8,.77)
def arch(x,end,h,drop,flowers,c):
    path=bez((x,-6),(x-(end-x)*.29,1.29*h),(end-13,1.32*h),(end,h*(1-drop)))
    ribbon(path,lambda t:9-5*t,lambda t:mix((85,106,65),(140,81,69),t),24,.9)
    for j in range(13):
        t=.19+j*.065
        u,v=path(t)
        a=U(.3,1.5)+(j%2)*2.46-1.42*t
        clover(u,v,a,U(32,54))
        if flowers and (j>6 or j>2 and j%2==0):
            dx=U(-35,35)
            dy=-U(34,75)
            stroke((u,v),(u+dx*.5,v),(u+dx,v+dy*.5),(u+dx,v+dy),5,(146,74,87))
            for k in range(8):
                r=k/8
                floret(u+dx*r+(-1)**k*U(2,13),v+dy*r,29-r*12,c)
def bell(x,y,s,tilt):
    dark,light=(57,78,167),(134,197,253)
    for j in range(5):
        a=tilt+j*pi*.4
        dx,dy=cos(a)*s,sin(a)*s
        ribbon(bez((x,y),(x+dx*.33,y+dy*.5),(x+.7*dx,y+.71*dy),(x+dx,y+dy)),
               lambda t:s*.8*sin(pi*t)**.89,lambda t:mix(dark,light,t),14,.68)
    for j in range(5):
        a=tilt+j*pi*.4
        stroke((x,y),(x,y),(x+cos(a)*9,y+sin(a)*9),(x+cos(a)*s*.23,y+sin(a)*s*.23),6,(206,206,242))
def paint(i):
    if i==15:
        for j in range(4):
            x=116+j%2*250
            y=84+j//2*252
            if j==1:bell(x,y+21,88,.8)
            else:floret(x,y,91,j)
        return
    if i in (5,9):
        for j in range(4):
            x=U(120,390)
            end=U(81,405)
            h=425 if j==0 else U(282,383)
            path=bez((x,-6),(x-25,h*.5),(end+30,h*.69),(end,h))
            ribbon(path,lambda t:10-5*t,lambda t:(112,155,94),16,.85)
            for k in range(9):
                leaf(*path(.25+k*.073),.66+1.86*(k%2),U(47,82),choice(greens))
            bell(end,h,U(54,69),U(0,pi))
        return
    if 4<=i<=11:
        # A long central cane droops under the flowers. Keep air between the sprays.
        for j in range(2):
            end=U(392,444) if not j else U(54,84)
            high=U(411,435) if not j else U(302,408)
            path=bez((245,-7),(245,1.52*high),(end,1.23*high),(end,high*U(.33,.51)))
            ribbon(path,lambda t:9-5*t,lambda t:mix((85,129,66),(169,101,113),t),28,1)
            for k in range(15):
                t=.23+.054*k
                x,y=path(t)
                clover(x,y,(k%2)*pi+U(-.52,.62),U(22,39))
            for k in range(18):
                t=.36+.036*k
                x,y=path(t)
                floret(x+(-1)**k*U(4,18),y,U(24,36)*(1.36-.49*t),i%4)
        return
    if i==13:
        for j in range(6):
            x=U(86,417)
            end=U(59,423)
            path=bez((x,-12),(x,143),(end,230),(end,U(268,439)))
            ribbon(path,lambda t:7-3*t,lambda t:(113,139,72),15)
            for k in range(10):
                u,v=path(.15+.089*k)
                clover(u,v,1.52+(-1)**k*1.41,42)
                if j%2 and k>3:floret(u,v,32,3)
        return
    for j in range(55 if i!=3 else 22):
        x=U(75,416)
        end=U(15,472)
        h=U(231,421)
        col=choice(greens)
        ribbon(bez((x,-10),(x,h*.63),(end,h),(end,h*U(.45,1.07))),
            lambda t:U(7,15)*(1-t**1.7),lambda t:tone(col,.59+.48*t),14,1)
    if i==3:
        for j in range(13):
            x=U(70,357)
            r=U(115,406)
            h=U(309,429)
            stroke((x,-8),(x,h*.59),(r-17,h-57),(r,h),7,(163,159,82))
            ribbon(bez((r,h-24),(r+6,h+9),(r+34,h+43),(r+46,h+36)),lambda t:14*sin(pi*t)**.63,lambda t:mix((156,108,66),(246,206,141),t),12,.94)
    else:
        for j in range(0 if i in (0,12) else 2):
            arch(U(129,367),U(55,433),U(243,391),U(.32,.68),False,0)
atlas('c',paint)
