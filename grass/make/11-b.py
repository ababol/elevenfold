"""Bracken on the turn. Folded pinnae along an arching rachis."""
from hunt11 import *

seed(1164)
greens=['386039','4c693c','677439','405d35']
rust=['ca7832','c18b3b','b96636','d49342']
gold=['ecb959','e9b468','db9144','f0bb70']

def pinna(p,v,w,c,side,light):
    # Scallop the two sides separately. A slight curl exposes the underside.
    edge=[[],[]]; mid=[]
    d=1j*v/abs(v)
    n=7
    for j in range(2*n+1):
        t=j/(2*n)
        o=p+v*t+side*d*w*t*(1-t)*1.24
        mid.append(o)
        for k in range(2):
            wave=1 if j%2 else .62
            span=(sin(t*pi)**.57+.27*(1-t))*wave*(.59 if k else .55)
            point=o+d*(2*k-1)*span*w+(v*.041 if j%2 else 0)
            edge[k].append(point)
    poly(edge[0]+edge[1][::-1],tint(c,.76))
    poly(mid+edge[1][::-1],tint(c,light))
    line(mid,tint(c,1.22),max(.62,w*.062))
    for j in [3,7,11]:
        line([mid[j-2],edge[1][j]],tint(c,light*1.14),w*.047)

def frond(p,q,r,span,n,c1,c2,c3):
    mid=[curve(p,q,r,i/36) for i in range(37)]
    line(mid,tint(c1,.64),8)
    line(mid,mix(c1,c2,.48),5)
    line(mid[6:],tint(c2,1.19),2)
    for i in range(n):
        for side in (-1,1):
            t=.17+.79*(i+.22*side)/n
            a=curve(p,q,r,t)
            e=(q-p)*(1-t)+(r-q)*t
            e=e/abs(e)
            l=span*(sin(t*pi)**.76+.05)*(1.23-.67*t)*U(.82,1.09)
            f=complex(.32+.45*t+U(-.08,.08),side*(1-.23*t))
            v=e*f*l
            c=mix(c1,c2,min(1,t*1.83))
            c=mix(c,c3,max(0,t*2.35-1.34))
            w=max(6,min(38,1.53*abs(r-p)/n))*(1-.44*t)
            pinna(a,v,w,tint(c,U(.84,1.06)),side,U(1.05,1.25))
    pinna(mid[-3],(r-mid[-3])*1.63,16,c3,1,1.13)

def unfurl(x,y,s,c):
    a=complex(x,y)
    path=[curve(x-s*46-20j,x+s*74+y*.76j,a,t/31) for t in range(32)]
    for i in range(43):
        angle=i*.244
        path.append(a+s*complex(cos(angle),sin(angle))*(38-i*.81)-38*s)
    line(path,tint(c,.71),10)
    line(path,c,6)
    for p in path[35::3]:oval(p,4,4,tint(c,1.2))

def silk(a,b,o):
    # A partial web against the leaflets. Vary droplet sizes with tension.
    rays=[a+(b-a)*t/7-44j*sin(t*pi/7) for t in range(8)]
    for v in rays:line([v,o],'d1c99b',2.8)
    for j in range(4):
        t=.44+j*.18
        path=[]
        for u,v in zip(rays,rays[1:]):
            p=o*(1-t)+u*t; q=o*(1-t)+v*t
            path.extend([p,.5*(p+q)-5j,q])
            if random()<.47:
                pt=path[-2]
                r=U(3.2,6.1)
                oval(pt,r,r*1.22,'9aa98e')
                oval(pt+1j,r*.66,r*.72,'e1dec2')
        line(path,'b5b59f',2.3)

for i in range(15):
    start()
    grass(23,214 if i<12 else 352,greens,1.06)
    j=i%4
    if i<3 or i>=12:
        for s in (-1,1):
            x=244+s*45
            frond(x-12j,x+76*s+368j,x+164*s+U(210,330)*1j,74,11,choice(greens),choice(greens),choice([rust[1],'899040','a39845']))
        frond(214-10j,236+264j,231+U(407,445)*1j+U(-91,81),126,13,'355138',choice(['788438','8c8031','6c773b']),choice(['bbb453','cf993e','939144']))
        if i%2:unfurl(355,340,1,'b69b4c')
        if i==13:frond(194-16j,160+382j,50+374j,76,11,'4a5d34',rust[2],gold[2])
    elif i==3:
        frond(201-14j,142+330j,44+362j,73,11,'485331',rust[2],gold[1])
        frond(286-14j,299+337j,417+416j,82,13,'676634',rust[0],gold[0])
        silk(91+351j,373+421j,223+181j)
    else:
        s=1 if i%2 else -1
        if j==2:unfurl(286,301,-1,'bcc057')
        if i<8 or j==0:
            frond(221-21j,197-s*18+322j,218-175*s+262j,73,11,'596332',rust[(j+1)%4],gold[j])
        x=244-56*s
        r=244+s*U(72,159)+U(328,431)*1j
        frond(x-22j,238-s*U(-8,72)+U(310,399)*1j,r,132 if i<8 else 146,12 if i<8 else 14,choice(greens),rust[j],gold[j])
    grass(13,173,greens,.62)
    finish(i)
save('b')
