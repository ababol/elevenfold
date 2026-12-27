from bl import *
from math import sin,cos,pi,sqrt
from random import uniform as U,choice as pick
reset()
random.seed(47)
gold=mat('chased gold','efad4a',.26,.68)
edge=mat('bright lip','ffdf8d',.25,.58)
bronze=mat('aged copper','ae542f',.37,.61)
green=mat('verdigris','206463',.44,.34)
ink=mat('enamel','10152b',.36,.29)
deep=mat('deep blue silk','122041',.53,.1,double=True)
teal=mat('teal silk','006779',.49,.14,double=True)
red=mat('madder','b62c22',.52,double=True)
lamp=mat('lantern','ffd47b',.3,.1,'ff8c26',4)
def P(x,y,z):return (x,-z,y)
def egg(m,p,r,n=2):
    a,b,c=r
    return ball('ovoid',1,P(*p),(a,c,b),m,n)
def line(m,r,*pts,n=7,k=3,f=1):
    return tube('sweep',[P(*p) for p in pts],r,m,side=n,res=k,flat=f)
def coin(m,r,d,p,n=24,b=.008):
    return cyl('boss',r,d,P(*p),(pi/2,0,0),m,n,bevel=b)
def slab(m,p,size,b=.016):
    return box('tile',(size[0],size[2],size[1]),P(*p),m=m,bevel=b,seg=1)
def band(m,r,h,p,r2=None,n=20,b=.012):return cyl('collar',r,h,P(*p),m=m,seg=n,r2=r2,bevel=b)
def sheet(m,rows,wrap=False):
    a=len(rows[0]);v=[P(*p) for row in rows for p in row]
    faces=[(i+j,i+(j+1)%a,i+a+(j+1)%a,i+a+j) for i in range(0,len(v)-a,a) for j in range(a if wrap else a-1)]
    return new('fold',v,faces,m,True)
def loft(m,rows,n=16):
    return sheet(m,[[(x+rx*sin(a*TAU/n),y,z+rz*cos(a*TAU/n)) for a in range(n)] for x,y,z,rx,rz in rows],True)
def end(name,ao=.73):
    o=join(list(bpy.context.scene.objects),name)
    painted(o,.124,2.4,.09,.19)
    shadows(o,ao,10)
    export('own/horses-'+name+'.glb')

def oak(s,start,tip,width):
    # Folded leaf in relief. Lobes are part of the silhouette on both crowns.
    x,y,z=start
    u,v,w=[a-b for a,b in zip(tip,start)]
    rows=[]
    for i,k in enumerate([.09,.32,.71,.75,.49,.95,1,.65,1.08,.98,.62,.75,.55,.09]):
        a=i/13
        rows.append([(s*(x+u*a+b*k*width),y+v*a-b*k*width*.35,z+w*a+width*(.68-.56*abs(b))) for b in (-1,0,1)])
    sheet(edge if s>0 else gold,rows if s>0 else rows[::-1])
    line(gold,[.12*width,.134*width,.018*width],rows[0][1],rows[7][1],rows[-1][1],n=5,k=2)
