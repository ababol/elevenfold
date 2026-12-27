# fit.py PAGEDIR : does the boss sit in the picture, and is the forest warm and deep? today > now. Mean red/green/blue, colour strength in brackets, of the lighter and the darker fifth of each box; black = share of points below 25
import sys,numpy as np
from PIL import Image
D=sys.argv[1]
B={'boss2_2':{'boss body':(740,235,940,420),'boss feet':(735,430,910,492),'grass at the feet':(700,455,1000,492),'path':(690,496,1060,508),'path left':(400,496,640,508),'blossom trees':(160,60,560,260),'boss flower':(665,30,910,170)},
'forest_2':{'back trees':(120,0,470,150),'front trees':(125,195,345,365),'blossom':(0,220,130,300),'ivy':(1135,25,1210,410),'path':(130,440,470,462),'floor':(550,400,900,435)}}
def q(f,x):
    a=np.asarray(Image.open(f).convert('RGB').crop(x)).astype(float).reshape(-1,3); y=a@[.3,.59,.11]; o=np.argsort(y); n=len(o)//5; return a[o[-n:]].mean(0),a[o[:n]].mean(0),(y<25).mean()*100,y.mean()
t=lambda v:'/'.join('%.0f'%c for c in v)+' (%.0f)'%(v.max()-v.min())
for s,bx in B.items():
    for n,x in bx.items():
        a,b=(q(f'{D}/{s}-{v}.jpg',x) for v in ('today','astra')); print(f'{n:18} light {a[3]:.0f} > {b[3]:.0f}   sun {t(a[0])} > {t(b[0])}   shade {t(a[1])} > {t(b[1])}   black {a[2]:.1f} > {b[2]:.1f} %')
print("NOTE: repo/aaa/brief/round13-more.md has a NEW point 4 (portal and flooded garden, Arnaud's words of 01:59 UTC). Please read it again before you go on")
