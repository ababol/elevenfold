# natural.py PAGEDIR : portal and flooded garden, today > now: sunlit colour, light at 10/50/90 %, fine drawing, share of lilac points
import sys,numpy as np
from PIL import Image
D=sys.argv[1]
B=[('rift1_1','big trees',(740,30,930,170)),('rift1_1','far trees',(130,130,420,215)),('rift1_1','trees left',(110,60,310,280)),('rift1_1','stone beam',(930,195,1190,215)),('rift1_1','bushes in shade',(920,250,1140,320)),('rift1_1','hill',(1000,20,1130,110)),('rift1_1','lilac arch',(690,320,930,350)),('rift1_1','lily pads',(375,550,630,603)),
('flood_1','far trees',(540,90,900,200)),('flood_1','near trees',(1020,30,1230,220)),('flood_1','ivy pillar',(325,90,385,440)),('flood_1','lilac',(565,275,675,330)),('flood_1','lily pads',(515,550,790,603)),('flood_1','lily pads left',(0,545,265,603)),('flood_1','water',(100,510,560,600))]
for s,n,x in B:
    r=[]
    for v in ('today','astra'):
        im=np.asarray(Image.open(f'{D}/{s}-{v}.jpg').convert('RGB').crop(x)).astype(float); a=im.reshape(-1,3); y=im@[.3,.59,.11]; o=np.argsort(y.ravel())[-y.size//4:]
        r.append(('/'.join('%.0f'%c for c in a[o].mean(0)),'/'.join('%.0f'%c for c in np.percentile(y,[10,50,90])),'%.1f'%((abs(np.diff(y,axis=0)).mean()+abs(np.diff(y,axis=1)).mean())/2),'%.1f'%((a[:,2]>a[:,1]+15).mean()*100)))
    a,b=r; print(f'{s[:-2]:6}{n:16} sun {a[0]} > {b[0]}   light {a[1]} > {b[1]}   fine {a[2]} > {b[2]}   lilac {a[3]} > {b[3]}')
