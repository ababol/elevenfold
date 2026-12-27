# against14.py ROUND14DIR NOWDIR OUTDIR : is the look still that of round 14? Each picture in 4 x 3 fields: light, colour, and light at 10/50/90 %. Lists the fields that differ by more than 5; OUT: round 14 above, now below
import sys,glob,os,numpy as np
from PIL import Image
a,b,o=sys.argv[1:4]; os.makedirs(o,exist_ok=True)
for f in sorted(glob.glob(b+'/b_*.png')):
    n=os.path.basename(f); g=a+'/'+n
    if not os.path.exists(g): print(n,'has no picture of round 14'); continue
    x,y=(Image.open(q).convert('RGB') for q in (g,f)); s=Image.new('RGB',(x.width,x.height*2)); s.paste(x,(0,0)); s.paste(y.resize(x.size),(0,x.height)); s.save(f'{o}/{n[2:-4]}.jpg',quality=92)
    X,Y=(np.asarray(q.resize((640,300),Image.LANCZOS)).astype(float) for q in (x,y)); out=[]
    fine=[(abs(np.diff(q@[.3,.59,.11],axis=0)).mean()+abs(np.diff(q@[.3,.59,.11],axis=1)).mean())/2 for q in (X,Y)]
    for r in range(3):
        for c in range(4):
            u,v=(q[r*100:r*100+100,c*160:c*160+160].reshape(-1,3) for q in (X,Y)); m=v.mean(0)-u.mean(0); p,q=(np.percentile(w@[.3,.59,.11],[10,50,90]) for w in (u,v))
            if abs(m).max()>5 or abs(q-p).max()>8: out.append(f"   {('top','middle','bottom')[r]} {c+1}/4: colour {'/'.join('%.0f'%i for i in u.mean(0))} > {'/'.join('%.0f'%i for i in v.mean(0))}   light {'/'.join('%.0f'%i for i in p)} > {'/'.join('%.0f'%i for i in q)}")
    print(f"{n[2:-4]:10} mean difference {abs(X-Y).mean():.1f}   fine drawing {fine[0]:.1f} > {fine[1]:.1f}   {'as round 14' if not out else str(len(out))+' of 12 fields differ'}"); print('\n'.join(out)) if out else None
