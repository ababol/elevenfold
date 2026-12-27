# change.py MAINDIR NOWDIR OUT.jpg : biggest steps of light and colour from picture to picture in five fields, main and now; OUT = ten moments, main above now
import sys,glob,numpy as np
from PIL import Image
a,b,out=sys.argv[1:4]; F=[sorted(glob.glob(d+'/*.jpg')) for d in (a,b)]
for n,l in zip(('main','now'),F):
    v=[]
    for f in l:
        q=np.asarray(Image.open(f).convert('RGB').resize((300,138))).astype(float); v.append([q[y:y+w,x:x+100].mean((0,1)) for y,w,x in ((0,50,0),(0,50,200),(50,45,0),(50,45,100),(50,45,200))])
    d=np.abs(np.diff(np.array(v),axis=0)).max(2); L=[]
    for i,k in enumerate(('sky left','sky right','land left','land middle','land right')): L.append(f'{k} {d[:,i].max():.1f} at {d[:,i].argmax()+1}')
    print(n.ljust(5),'biggest step (of 255, 15 pictures a second):','  '.join(L))
W,H=480,221; o=Image.new('RGB',(W*5,H*4)); N=len(F[1])
for i in range(10):
    k=min(N-1,int(N*(i+.5)/10))
    for r in (0,1): o.paste(Image.open(F[r][k]).resize((W,H),Image.LANCZOS),(i%5*W,(i//5*2+r)*H))
o.save(out,quality=88)
