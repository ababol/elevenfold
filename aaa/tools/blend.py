# blend.py PICTURES [OLDPICTURES] : do the buildings sit in the picture as today, and are the shadows there? today > now, in boxes on house fronts and on the road
# joints = fine sharp detail (1 to 3 dots: joints, stains, outlines); shade = soft light and dark patches (6 to 40 dots: cast shadows, shaded sides); stand = how far the front lies from what surrounds it, in light and colour
import sys,os,numpy as np
from PIL import Image,ImageFilter
B={ # box as shares of the picture: left, top, right, bottom
'day4_2':{'chapel':(.29,.36,.44,.70),'forge':(.585,.44,.69,.70),'house':(.73,.40,.84,.70),'wall':(.855,.44,.95,.66),'road':(.05,.72,.95,.77)},
'rift1_1':{'house':(.055,.46,.16,.73),'towers':(.27,.40,.48,.73),'arch':(.52,.51,.71,.76),'high arch':(.70,.29,.88,.76),'road':(.40,.755,.87,.785)},
'night4_3':{'tower':(.43,.36,.51,.70),'gate':(.59,.46,.71,.70),'wall':(.51,.42,.58,.62),'road':(.05,.72,.75,.76)},
'flood_1':{'glasshouse':(.42,.30,.69,.68),'pillar':(.25,.10,.30,.70),'road':(.30,.75,.85,.78)},
'boss2_2':{'towers':(.16,.52,.37,.80)},'winter_1':{'glasshouse':(.63,.38,.90,.68)}}
now=sys.argv[1]; old=sys.argv[2] if len(sys.argv)>2 else None
def pair(s):
    for a,b in ((f'{old}/{s}-today.jpg',f'{now}/{s}-astra.jpg'),(f'{old}/b_{s}.png',f'{now}/b_{s}.png'),(os.path.join(os.path.dirname(os.path.dirname(now.rstrip('/'))),'before-pictures/phone',f'b_{s}.png'),f'{now}/b_{s}.png')):
        if os.path.exists(a) and os.path.exists(b): return a,b
def meas(f,x):
    im=Image.open(f).convert('RGB').resize((1180,542),Image.LANCZOS); W,H=im.size; l,t,r,b=int(x[0]*W),int(x[1]*H),int(x[2]*W),int(x[3]*H)
    g=im.convert('L'); G=lambda q:np.asarray(g.filter(ImageFilter.GaussianBlur(q))).astype(float)
    y=np.asarray(g).astype(float); cut=lambda a:a[t:b,l:r]
    c=np.asarray(im).astype(float); m=24; ring=np.ones((H,W),bool); ring[t:b,l:r]=0; w=np.zeros((H,W),bool); w[max(0,t-m):t,max(0,l-m):r+m]=1; w[t:b,max(0,l-m):l]=1; w[t:b,r:r+m]=1; w&=ring
    return cut(y-G(2)).std(),cut(G(4)-G(26)).std(),np.abs(c[t:b,l:r].mean((0,1))-c[w].mean(0)).mean()
for s,bx in B.items():
    p=pair(s)
    if not p: continue
    for n,x in bx.items():
        a,b=meas(p[0],x),meas(p[1],x); say=[]
        if b[0]>a[0]*1.03: say.append('JOINTS TOO SHARP')
        if b[1]<a[1]*.92: say.append('SHADOWS MISSING')
        if n!='road' and b[2]>a[2]+3: say.append('STANDS OUT MORE')
        print(f"{s:9}{n:11} joints {a[0]:5.1f} > {b[0]:5.1f}   shade {a[1]:5.1f} > {b[1]:5.1f}   stand {a[2]:5.1f} > {b[2]:5.1f}   {', '.join(say)}")
# the darkest tenth of the middle stripe, where the shadows live (0 to 255), today > now; and the title: how many points differ from round 7
for s in ('rift1_1','day4_2','forest_1','flood_1','night4_3'):
    p=pair(s)
    if not p: continue
    v=[]
    for f in p: y=np.asarray(Image.open(f).convert('L')).astype(float); y=np.sort(y[len(y)*330//590:len(y)*450//590].ravel()); v.append(y[:len(y)//10].mean())
    print(f"{s:9}darkest tenth {v[0]:5.1f} > {v[1]:5.1f}   {'TOO LIGHT' if v[1]>v[0]*1.05 else 'TOO DARK' if v[1]<v[0]*.85 else ''}")
