# steps.py TODAYDIR NOWDIR OUT.jpg : sudden jumps of light between neighbouring pictures of a film, in the left, middle and right third of the land; OUT = six moments, today above now
import sys,glob,numpy as np
from PIL import Image
a,b,out=sys.argv[1:4]
def load(d): return sorted(glob.glob(d+'/*.jpg'))
for name,d in (('today',a),('now',b)):
    v=[]
    for f in load(d):
        y=np.asarray(Image.open(f).convert('L').resize((300,138))).astype(float)[:95]; v.append([y[:,i*100:i*100+100].mean() for i in range(3)])
    s=np.diff(np.array(v),axis=0); print(name.ljust(6),'  '.join(f"{w}: biggest jump {s[abs(s[:,i]).argmax(),i]:+.1f} at picture {abs(s[:,i]).argmax()+1}" for i,w in enumerate(('left','middle','right'))))
A,B=load(a),load(b); k=[int(len(B)*x/6) for x in range(6)]; W,H=590,271; o=Image.new('RGB',(W*3,H*4))
for i,x in enumerate(k):
    for r,l in enumerate((A,B)): o.paste(Image.open(l[x]).resize((W,H)),(i%3*W,(i//3*2+r)*H))
o.save(out,quality=88)
