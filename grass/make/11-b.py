"""Bracken on the turn. Folded pinnae along an arching rachis."""
from hunt11 import *

seed(1164)
greens=['386039','4c693c','677439','405d35']
rust=['ca7832','c18b3b','b96636','d49342']
gold=['ecb959','e9b468','db9144','f0bb70']

def leaflet(p,v,w,c,side):
    # The notches turn toward the point and get shallower near the tip.
    edge=[[],[]]; mid=[]
    d=1j*v/abs(v)
    n=6
    bend=-side*U(.45,1.56)
    for j in range(2*n+1):
        t=j/(2*n)
        o=p+v*t+d*w*t*(1-t)*bend
        mid.append(o)
        for k in range(2):
            wave=1 if j%2 else .53+.27*t
            span=(sin(t*pi)**.65+.37*(1-t))*(1-.46*t)*wave
            edge[k].append(o+d*(k-.5)*span*w+(v*.084 if j%2 else 0))
    poly(edge[0]+edge[1][::-1],tint(c,.83))
    poly(mid+edge[1][::-1],tint(c,1.09))
    line(mid,tint(c,1.27),max(.66,w*.08))
    for j in [3,5,7,9]:
        line([mid[j-2],edge[1][j]],tint(c,1.24),w*.042)
    line(edge[1][2:7],tint(c,1.34),.75)

def branch(p,q,r,span,n,c1,c2,c3):
    mid=[curve(p,q,r,i/36) for i in range(37)]
    line(mid,tint(c1,.64),6)
    line(mid,mix(c1,c2,.48),4)
    line(mid[6:],tint(c2,1.23),2.1)
    for i in range(n):
        for side in (-1,1):
            t=.11+.78*(i+.22*side)/n
            a=curve(p,q,r,t)
            e=(q-p)*(1-t)+(r-q)*t
            e=e/abs(e)
            l=span*(1-t)**.81*U(.92,1.09)
            v=e*complex(.56+.38*t+U(-.09,.1),side*(1-.21*t))*l
            c=mix(c1,c2,min(1,t*3.35))
            c=mix(c,c3,max(0,t*1.49-.49))
            w=max(6,min(40,1.19*abs(r-p)/n))*(1-.37*t)
            leaflet(a,v,w,tint(c,U(.84,1.12)),side)
    leaflet(mid[-6],(r-mid[-6])*1.12,19,c3,1)

def frond(j,base,amber,tip):
    # The low forks bow outwards. A third, longer branch leans into the wind.
    s=(-1)**j
    trunk=complex(244-s*U(-15,49),-15)
    fork=complex(244-s*U(2,38),U(98,146))
    knee=.5*(fork+trunk)-s*U(-28,15)
    path=[curve(trunk,knee,fork,i/12) for i in range(13)]
    line(path,tint(base,.68),10)
    line(path,tint(amber,.84),6)
    line(path,tint(amber,1.21),1.9)
    for k in (-1,1):
        height=U(169,207)-15*k*s
        r=complex(244+k*U(193,219),height)
        q=complex(244+k*U(80,145),height+U(96,140))
        branch(fork,q,r,U(53,78),7,base,tint(amber,.84),mix(amber,tip,.64))
    arc=(j%3==0)
    q=complex(fork.real+s*U(-48,24),U(419,459) if arc else U(300,387))
    r=complex(244+s*(U(157,198) if arc else U(66,151)),U(369,399) if arc else U(440,456))
    branch(fork,q,r,U(108,136),9,base,amber,tip)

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
    grass(21,224 if i<12 else 297,greens,.95)
    j=i%4
    if i<3 or i>=12:
        if i%2:unfurl(355,340,1,'b69b4c')
        frond(i,'355138',choice(['788438','8c8031','6c773b']),choice(['bbb453','cf993e','939144']))
        if i==13:branch(211-16j,160+382j,50+374j,79,10,'4a5d34',rust[2],gold[2])
    elif i==3:
        branch(201-14j,142+330j,44+362j,73,11,'485331',rust[2],gold[1])
        branch(286-14j,299+337j,417+416j,82,13,'676634',rust[0],gold[0])
        silk(91+351j,373+421j,223+181j)
    else:
        if j==2:unfurl(340,303,-1,'bcc057')
        frond(i,choice(greens),rust[j],gold[j])
    grass(13,173,greens,.62)
    finish(i)
save('b')
