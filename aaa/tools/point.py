# point.py MAINDIR NOWDIR OUTDIR : daylight must be main's picture, point for point. More than 1 of 255 apart counts; where: fields of 1/16 x 1/8 of the picture. OUT: the points that differ, white
import sys,glob,os,numpy as np
from PIL import Image
a,b,o=sys.argv[1:4]; os.makedirs(o,exist_ok=True)
for f in sorted(glob.glob(b+'/b_*.png')):
    n=os.path.basename(f); x,y=(np.asarray(Image.open(q).convert('RGB')).astype(int) for q in (a+'/'+n,f))
    if x.shape!=y.shape: print(n,'SIZE DIFFERS',x.shape,y.shape); continue
    d=abs(x-y).max(2); m=d>1; h,w=m.shape; L=[]
    for r in range(8):
        for c in range(16):
            s=m[r*h//8:(r+1)*h//8,c*w//16:(c+1)*w//16].mean()
            if s>.002: L.append((s,r,c))
    print(f"{n[2:-4]:12} {'THE SAME' if not m.any() else '%.3f %% of the points differ, biggest %d'%(m.mean()*100,d.max())}  "+'  '.join(f'row {r+1} column {c+1}: {s*100:.1f} %' for s,r,c in sorted(L,reverse=True)[:6]))
    if m.any(): Image.fromarray((np.clip(d*8,0,255)).astype('uint8')).save(f'{o}/{n[2:-4]}.png')
