# feel.py PAGEDIR FILMDIR TODAYFILMDIR : the three wishes of 27 Dec, today > now. Light 0 to 255.
# plants: sun and shade = lighter and darker fifth inside the plant, step = their difference, colour = strength of colour, dark = share of points below 60
# boss: how strong boss and background are drawn: spread of light, fine drawing, strength of colour; lead = boss divided by background (higher: the boss leads more)
# title: light, warm (red minus blue) and gold (share of points clearly golden) in and around the greenhouse
import sys,os,numpy as np
from PIL import Image,ImageFilter
D,F,T=sys.argv[1:4]
def arr(im): return np.asarray(im).astype(float)
def L(a): return a@[.3,.59,.11]
def plant(im,x):
    c=arr(im.convert('RGB').crop(x)).reshape(-1,3); y=L(c); g=(c[:,1]>=c[:,2]+6)&(c[:,1]>=c[:,0]*.8); c,y=c[g],y[g]; o=np.argsort(y); n=max(1,len(o)//5); s,d=y[o[-n:]].mean(),y[o[:n]].mean()
    return s,d,s-d,(c.max(1)-c.min(1)).mean(),(y<60).mean()*100
def draw(im,xs):
    y=im.convert('L'); f=abs(arr(y)-arr(y.filter(ImageFilter.GaussianBlur(4)))); s=arr(im.convert('RGB')); s=s.max(2)-s.min(2); y=arr(y); m=np.zeros(y.shape,bool)
    for x in xs: m[x[1]:x[3],x[0]:x[2]]=1
    return y[m].mean(),y[m].std(),f[m].mean(),s[m].mean()
def glow(im,x):
    c=arr(im.convert('RGB').crop(x)); w=c[...,0]-c[...,2]; return L(c).mean(),w.mean(),((w>60)&(c[...,0]>120)).mean()*100
def line(n,names,a,b): print(n.ljust(24),'  '.join(f'{k} {p:.0f} > {q:.0f}' for k,p,q in zip(names,a,b)))
P={0:{'crowns':(100,0,880,190),'young trees':(560,185,745,340),'orange tree':(1060,215,1175,315)},50:{'crowns':(0,0,490,190),'young trees':(165,190,350,350),'palm':(545,160,662,270),'orange tree':(650,232,752,325),'ivy':(1080,30,1145,350)},90:{'palm':(35,165,130,250),'orange tree':(110,225,215,320),'far trees':(560,50,760,180)},130:{'far trees':(150,40,560,200),'bushes':(830,190,1080,320)}}
for k,bx in P.items():
    f=[os.path.join(d,'forest','%04d.jpg'%k) for d in (T,F)]
    if not all(map(os.path.exists,f)): continue
    a,b=(Image.open(x) for x in f)
    for n,x in bx.items(): line(f'{k/30:.1f} s {n}',('sun','shade','step','colour','dark %'),plant(a,x),plant(b,x))
p=[f'{D}/boss2_2-{v}.jpg' for v in ('today','astra')]
if all(map(os.path.exists,p)):
    bg=[(150,60,590,330),(1090,150,1300,440)]; bo=[(660,30,910,200),(600,210,1080,490)]; r=[[draw(Image.open(f),x) for x in (bo,bg)] for f in p]; N=('light','spread','drawing','colour')
    for i,n in enumerate(('boss','boss background')): print(n.ljust(24),'  '.join(f'{k} {r[0][i][j]:.1f} > {r[1][i][j]:.1f}' for j,k in enumerate(N)))
    print('boss lead'.ljust(24),'  '.join(f'{N[j]} {r[0][0][j]/r[0][1][j]:.2f} > {r[1][0][j]/r[1][1][j]:.2f}' for j in (1,2,3)))
p=[f'{D}/title-{v}.jpg' for v in ('today','astra')]
if all(map(os.path.exists,p)):
    a,b=(Image.open(f) for f in p)
    for n,x in {'glass':(885,325,1050,382),'roof':(890,262,1045,312),'bushes beside':(845,350,1140,410),'bank in front':(800,415,1120,465),'water below':(830,470,1055,600),'Sella':(705,250,780,440)}.items(): line('title '+n,('light','warm','gold %'),glow(a,x),glow(b,x))
