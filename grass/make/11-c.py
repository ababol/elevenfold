"""Cow parsley, angelica and teasels against the copper archways."""
from hunt11 import *

seed(1165)
sage=['805435','936342','a78449','8c7741','727348']
willow=['ba945c','cba875','979570','c5a366']
cream=['e9ce95','ebd7a4','e7bf80','dab981']

def stem(p,q,r,col,w):
    path=[curve(p,q,r,i/16) for i in range(17)]
    line(path,tint(col,.73),w)
    line([a+.21*w for a in path],tint(col,1.22),.34*w)

def lace(a,v,width,c):
    q=a+.5*v+.18j*v
    stem(a,q,a+v,c,3)
    for i in range(8):
        t=.13+.1*i
        pt=curve(a,q,a+v,t)
        d=v*(1+.36j*(1-2*t))/abs(v)
        side=(-1)**i
        b=pt+d*complex(.19*abs(v),width*side*(1-t))
        leaf(pt,(pt+b)*.5+d*7j*side,b,width*.34,c)
        leaf(pt+.28*(b-pt),b-7*d,b+side*6j*d,width*.18,tint(c,1.07))
    leaf(a+.76*v,a+.87*v,a+v*1.1,width*.28,c)

def umbel(o,r,c,high):
    # Groups of florets nest on separate ribs, with sky visible between them.
    n=int(5+r*.058)
    for k in range(n):
        t=2*k/(n-1)-1
        span=r*U(.87,1.04)
        above=r*(high-.22*t*t)+U(-.08,.08)*r
        p=o+complex(t*span,above)
        stem(o,(o+p)*.5-1j*span*.11,p,'a67552',max(2.2,r*.039))
        dia=(.12+.09*random())*r+1
        for j in range(7):
            a=p+complex(U(-1,1)*dia,U(.16,.84)*dia)
            line([p,a],'a98056',2)
            v=U(.27,.44)*dia+1.93
            oval(a,v*1.1,v*.85,tint(c,U(.63,.9)))
            oval(a+v*.63j,v,v*.75,tint(c,U(.91,1.06)))
            oval(a+v*(.47+1.05j),.57*v,.55*v,mix(c,'fff2c9',U(.29,.83)))

def parsley(x,y,s,c,large):
    p=x-13j; q=p+complex(-31*s,y*.57); end=x+s*U(12,29)+y*1j
    stem(p,q,end,'632b35',9)
    for i in range(3):
        a=curve(p,q,end,.17+i*.11)
        v=complex((-1)**i*U(56,96),U(35,79))*(1-i*.09)
        lace(a,v,33,tint(choice(sage),1.14))
    for k in ([-1,1] if large else [s]):
        a=curve(p,q,end,U(.49,.67))
        tip=end+complex(k*U(93,126),-U(72,126))
        stem(a,a+complex(k*78,36),tip,'804438',5.7)
        umbel(tip,U(38,51),tint(c,U(.9,1.08)),.63)
    umbel(end,U(95,119) if large else U(72,93),c,.72 if large else .51)

def teasel(x,y,d):
    a=x-7j; b=x+d*.18+1j*y*.6; o=x+d+1j*y
    stem(a,b,o,'643442',6)
    for i in range(3):
        at=curve(a,b,o,.24+.19*i)
        for k in (-1,1):
            w=U(43,75)
            leaf(at,at+complex(w*k*.51,w*.9),at+complex(w*k,w*.73),15-i*2,choice(sage))
    for k in (-1,1):
        for j in range(3):
            leaf(o-29j,o+complex(k*U(26,42),-26),o+complex(k*U(22,51),U(-12,33)),5,'adad79')
    oval(o,18,37,'773e39')
    for j in range(13):
        t=j/12
        for k in range(6):
            dx=(k-2.5)*7*(.46+.54*sin(t*pi))
            pt=o+complex(dx,U(-2,1)+67*t-32)
            c=tint(choice(['a46b46','946744','bc9555']),.81+.21*t+.1*k/5)
            leaf(pt-4j,pt,pt+complex(dx*.35,U(5,13)),9,c,1.24)

for i in range(15):
    start()
    if i<3 or i>11:
        grass(33,433,sage,.61)
        grass(18,423,willow,.58)
        for j in range(2):
            p=U(120,342)-4j
            lace(p,complex(U(-116,127),U(88,181)),45,choice(sage))
        if i in (0,13):
            for j in range(3):
                x=U(82,398); end=x+U(-65,58)+U(333,460)*1j
                stem(x-10j,x+222j,end,choice(willow),3.6)
                leaf(end-27j,end,end+21j,8,'d5a967')
    elif i==3 or i%4==3:
        grass(14,206,sage,.6)
        for k in range(3 if i==3 else 2):
            teasel(158+99*k,U(295,435),U(-72,89))
    else:
        grass(12,166,sage,.54)
        if i%4==0:
            parsley(174,292,-1,cream[2],False)
            parsley(268,414,1,cream[0],False)
        elif i%4==1:
            parsley(246,364 if i==5 else 378,-1,cream[1],True)
        else:
            parsley(232,406,1,cream[2],False)
            teasel(154,334,-39)
    finish(i)
save('c')
