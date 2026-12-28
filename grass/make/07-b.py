"""The short spring. Palmate lupine leaves, pea flowers, owl's clover and four-petal cups."""
from canyon07 import *

def leaves(x,y,h,n):
    for j in range(n):
        d=R(-1,1)
        u,v=x+d*R(116,183),y+h*(1-.41*abs(d))*R(.24,.91)
        c=scale(choice(['628340','568344','6e9148','538056','799548']),R(.8,1.07))
        blade((x+d*74,y-6),((u+x)/2,(v+y)*.59),(u,v),R(8,13),scale(c,.76),.2,.53)
        fan(u,v,pi/2-d*.98,R(41,81),R(9,17),c,7,1.47)

def primrose(x,y,s):
    angle=R(.3,1.6)
    for k in range(4):
        petal(x,y,angle+k*pi/2,50*s,39*s,choice(['dbcdb0','ebdfc4','e7dbc8']),R(-6,6))
    lens(x,y,14*s,12*s,0,'bd7742')
    for k in range(7):
        a=k*2*pi/7
        u,v=x+cos(a)*s*15,y+sin(a)*s*15
        line([(x,y),(u,v)],'ecc054',3*s)
        lens(u,v,4*s,3*s,a,'f6cf78')

def spike(x,y,s,species,dx):
    # The taper is made of smaller, paler flowers near the bud.
    if species==2:
        primrose(x,y,s)
        return
    clover=species==1
    n=6 if clover else 9
    base=['5636a8','a22968',None,'493286'][species]
    top=['b8a3fa','f27ca9',None,'a383e9'][species]
    for j in range(n,0,-1):
        t=j/n
        X,Y=x-dx*t*61*s,y-(117 if clover else 171)*t*s
        r=(.36+.76*t**.68)*s
        c=mix(base,top,.09+.49*(1-t))
        for sign in (-1,1):
            u,v=X+sign*7*r,Y+R(-6,6)*r
            if clover:
                petal(X,Y-14*r,pi*.5-sign*.81,46*r,16*r,c)
                petal(u,v,pi*.5-sign*.48,44*r,15*r,mix(c,top,.35),sign*7)
                lens(u,v+20*r,7*r,4*r,1.45,'ffcabd')
            else:
                lens(u+sign*13*r,v+10*r,19*r,16*r,pi*.5-sign*.6,c,.25)
                lens(u+sign*10*r,v+14*r,10*r,6*r,pi*.5-sign*.84,mix(top,'ebe4fc',.56))
                petal(u-sign*6*r,v,pi*.5-sign*1.52,36*r,12*r,mix(c,top,.24))
        lens(X,Y-1,12*r,13*r,.42,scale(c,.87),.21)
    lens(x-dx*5,y-7,9*s,17*s,pi*.5-dx*.4,top,.11)

def draw(i):
    if i==15:
        for j in range(4):
            x=128+j%2*256; y=371-j//2*256
            if j<2:petal(x-55,y-45,.77,147,63,['ad86ed','e96b91'][j],13)
            else:lens(x,y,53,28,1.3,'ceac70',.35)
        return
    if 4<=i<=11:
        species=i%4
        leaves(256,0,188,15)
        n=5 if species==2 else 4 if i>=8 else 3
        for j in range(n):
            d=(j-(n-1)*.5)*.51+R(-.12,.12)
            u=256+max(-177,min(177,186*d))
            y=(393 if species==2 else 461)-abs(d)*R(47,178)+R(-41,13)
            s=R(.87,1.16)
            base=256+R(-51,51)
            blade((base,-5),(base,y*.44),(u,y),12,'58813f',.36,.4)
            for k in range(3):
                t=.23+.17*k
                a,b=curve((base,-5),(base,y*.44),(u,y),t)
                fan(a,b,pi*.5+(-1)**k*1.1,R(54,85),10,'72944a',5,1.1)
            spike(u,y,s,species,d)
        leaves(256,0,125,10)
    else:
        airy=i==3
        for k in range(63):
            d=R(-1,1)
            h=R(227,475)*(1-.55*d*d)
            blade((256+d*87,-7),(256+R(-97,97),h*.97),(256+221*d,h),
                  R(11,24),choice(['65783c','59814a','7b9b52','407450']),.24,.04,10,.64)
        leaves(256,0,390 if not airy else 240,32)
        if airy:
            for j in range(9):
                x,y=R(59,422),R(272,460)
                blade((256,0),((x+256)/2,y*.64),(x,y),6,'95a458',.32,.42)
                for k in range(6):
                    lens(x+(-1)**k*10,y-k*8,15,7,pi*.5+(-1)**k*.64,'b4bf72',.16)
        leaves(256,0,228,27)
paint('b',draw)
