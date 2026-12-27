# leafcolour.py PAGEDIR : colour of sun and shade on leaves, grass, road and stone, today > now. Mean red, green, blue and colour strength (largest minus smallest channel) of the lighter and the darker quarter of each box
import sys,numpy as np
from PIL import Image
D=sys.argv[1]
B={'rift1_1':{'trees left':(110,60,310,280),'trees behind':(730,50,960,260),'bush right':(1010,235,1115,345),'bush arch':(725,335,825,400),'verge':(200,480,1000,505),'paving':(20,452,500,478),'earth road':(720,455,1130,478),'pillar':(938,215,962,430)},
'flood_1':{'trees':(520,60,800,240),'verge':(200,480,1000,505),'path':(250,450,1000,475)}}
def q(f,x):
    a=np.asarray(Image.open(f).convert('RGB').crop(x)).astype(float).reshape(-1,3); y=a@[.3,.59,.11]; g=(a[:,1]>=a[:,2]) if x[3]<420 else np.ones(len(a),bool); a,y=a[g],y[g]; o=np.argsort(y); n=len(o)//4
    return [a[i].mean(0) for i in (o[-n:],o[:n])]
for s,bx in B.items():
    for n,x in bx.items():
        t,m=q(f'{D}/{s}-today.jpg',x),q(f'{D}/{s}-astra.jpg',x)
        print(f'{s:8}{n:13}','   '.join(f"{w} {'/'.join('%.0f'%v for v in a)} ({a.max()-a.min():.0f}) > {'/'.join('%.0f'%v for v in b)} ({b.max()-b.min():.0f})" for w,a,b in (('sun',t[0],m[0]),('shade',t[1],m[1]))))
