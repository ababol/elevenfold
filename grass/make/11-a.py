"""Ling, bell heather and purple moor grass."""
from hunt11 import *

seed(1163)
base=['737240','636735','889152','586538','727647']
dry=['b38b4a','bb9d59','979046','c2a15f','938045']
heath=['b15d85','925693','795288','c27b8a']

def plume(x,height,lean):
    p=x-12j; b=p+complex(lean*.24,height*.61); q=p+complex(lean,height)
    straw=choice(['d6b363','cca25c','c59a53','dfbd7b'])
    line([curve(p,b,q,i/16) for i in range(17)],tint(straw,.88),4.4)
    for i in range(15):
        t=.69+.019*i
        pt=curve(p,b,q,t)
        step=(1-t)*height
        side=(-1)**i
        tip=pt+complex(side*U(8,25)*sqrt(1-t)+lean*.093,step*.24+13)
        line([pt,tip],straw,2.4)
        leaf(pt*.6+tip*.4,tip,tip+complex(lean*.03+side*2,9),U(4,8),tint(straw,U(.87,1.12)))

def spike(p,q,ink,scale):
    b=p*.55+q*.45+U(-12,10)
    line([curve(p,b,q,i/12) for i in range(13)],'635036',5*scale)
    for i in range(28):
        t=.018+i*.034
        a=curve(p,b,q,t)
        v=complex((-1)**i*U(9,18),U(6,19))*scale
        leaf(a,a+.65*v-3j,a+v,6*scale,tint(choice(base),U(.7,1.12)))
    # Bells hang in little pairs down the last few inches of each branch.
    for i in range(22):
        t=.52+i*.021
        a=curve(p,b,q,t)
        side=(-1)**i
        r=(1-.48*t)*U(11,16)*scale
        o=a+complex(side*U(.3,1.35),U(-.45,.65))*r
        c=tint(ink,U(.8,1.18)*(.72+.36*t))
        oval(o,r*1.04,1.29*r,tint(c,.73))
        oval(o+.32j*r,.91*r,1.04*r,c)
        oval(o+r*(.26+.66j),r*.48,r*.53,mix(c,'f8cacc',.46))
        oval(o-.81j*r,r*.69,.28*r,tint(c,.65))
        if i%3==0:oval(o-1j*r,.3*r,.25*r,'e9b584')

def cushion(col,n,h):
    grass(26,h*.57,base,1.18)
    for j in range(n):
        side=U(-1,1)
        p=244+side*99+U(-26,26)-10j
        q=complex(244+side*193+U(-18,18),h*(1-side*side*.33)*U(.89,.99)*(1-.29*j/n))
        spike(p,q,tint(col,U(.86,1.06)),U(1.05,1.33))
        if j%2:
            spike(p+.25*(q-p),q+complex(U(-40,40),-U(35,85)),col,.88)
    grass(11,h*.38,base+dry,.71)

for j in range(15):
    start()
    if j<3:
        grass(58,452,base+dry if j==1 else base,1.05)
        grass(21,336,dry if j!=2 else base,.78)
        for i in range([1,3,0][j]):plume(U(113,333),U(360,465),U(-68,99))
    elif j==3:
        grass(26,257,dry+base,.8)
        for i in range(7):plume(U(118,336),U(350,480),U(-99,127))
    elif j<12:
        cushion(heath[j%4],18 if j<8 else 15,469)
    elif j==13:cushion(heath[0],14,435)
    else:grass(67,474,base+dry,1.17,1.14)
    finish(j)
save('a')
