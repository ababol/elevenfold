"""figures.py TODAYDIR NOWDIR   light and colour of the figures, today > now, only at points a figure covers in both pictures (3 points inside its edge)."""
import sys,glob,os
import numpy as np
from PIL import Image,ImageFilter
A,B=sys.argv[1:3]
def inner(im): m=im.convert('RGB').point(lambda v:255 if v else 0).convert('L').point(lambda v:255 if v else 0); return np.asarray(m.filter(ImageFilter.MinFilter(5)))>0
def tell(p): p=p.astype(float); M=p.max(1); m=p.min(1); return p@[.2126,.7152,.0722],100*(M-m)/np.maximum(M,1),p.mean(0)
print('scene     light today > now    share    saturation     mean colour today > now')
for f in sorted(glob.glob(B+'/*.png')):
    n=os.path.basename(f); a,b=(Image.open(d+'/'+n).convert('RGB') for d in (A,B)); k=inner(a)&inner(b)
    if k.sum()<50: print(n,'too few points'); continue
    (l,s,c),(L,S,C)=tell(np.asarray(a)[k]),tell(np.asarray(b)[k])
    print('%-8s %6.1f > %6.1f   %+5.1f %%   %5.1f > %5.1f   %s > %s   %d points'%(n[:-4],l.mean(),L.mean(),100*(L.mean()/l.mean()-1),s.mean(),S.mean(),c.round().astype(int),C.round().astype(int),k.sum()))
