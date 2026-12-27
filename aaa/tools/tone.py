# tone.py NOW [OLD] : contrast of the picture without the canal, today > now, and against the round before if OLD is given. 0 to 255.
# dark, bright = the darkest and the brightest twentieth; range = bright minus dark; leaf sun, leaf shade = the lighter and the darker quarter of what is green or on plants (boxes); leaf step = their difference
import sys,os,numpy as np
from PIL import Image,ImageFilter
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
BOX={ # plants: left, top, right, bottom as shares of the picture
'rift1_1':[(.03,.10,.22,.40),(.56,.08,.73,.45),(.66,.38,.77,.62),(.77,.39,.87,.62)],'night4_3':[(.0,.20,.18,.46),(.31,.22,.43,.44),(.52,.22,.60,.45),(.82,.40,.92,.66)],
'day4_2':[(.0,.12,.24,.36),(.74,.12,1,.36)],'flood_1':[(.40,.15,.62,.33),(.68,.12,.82,.45)],'forest_1':[(.07,.05,.75,.55)]}
def V(f):
    im=Image.open(f).convert('RGB').resize((1180,542),Image.LANCZOS); y=np.asarray(im.convert('L')).astype(float); s=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float); return y,s
def M(f,k):
    y,s=V(f); a=np.sort(y[60:430].ravel()); n=len(a)//20; d,b=a[:n].mean(),a[-n:].mean(); L=np.concatenate([s[int(t*542):int(q*542),int(l*1180):int(r*1180)].ravel() for l,t,r,q in BOX[k]]); lo,hi=np.percentile(L,[15,85]); return d,b,b-d,y[60:430].std(),hi,lo,hi-lo
N=('dark','bright','range','spread','leaf sun','leaf shade','leaf step')
for k in BOX:
    p=[H+f'/before-pictures/phone/b_{k}.png']+[os.path.join(x,f'b_{k}.png') for x in reversed(sys.argv[1:3])]
    if not all(map(os.path.exists,p)): continue
    m=[M(f,k) for f in p]; print(k.ljust(9),'  '.join(f"{n} {' > '.join('%.0f'%x[i] for x in m)}" for i,n in enumerate(N)))
