"""pictures.py pairs OLD NEW OUT names.. | quarters OLD NEW OUT names.. | moments OLD NEW OUT.jpg | flicker OLD NEW
pairs: today above, now below. quarters: the four quarters of a 2880 wide picture, today above now, no scaling. moments: 12 moments of a film, today left, now right. sheet FILMDIR OUT.jpg: 12 moments of one film.
flicker: how much single points jump to and fro between neighbouring pictures of a film in which nobody moves (land only), in three heights of the picture; smooth movement counts little."""
import sys,glob,os
from PIL import Image
k,a,b,o,*L=sys.argv[1:]+['']*3
L=[x for x in L if x]; op=lambda f: Image.open(f).convert('RGB')
def stack(x,y):
    s=Image.new('RGB',(x.width,x.height*2+6),'white'); s.paste(x,(0,0)); s.paste(y,(0,x.height+6)); return s
if k=='pairs':
    os.makedirs(o,exist_ok=True)
    for n in L: stack(op(f'{a}/{n}.png'),op(f'{b}/{n}.png')).save(f'{o}/{n}.jpg',quality=90)
if k=='quarters':
    os.makedirs(o,exist_ok=True)
    for n in L:
        x,y=op(f'{a}/{n}.png'),op(f'{b}/{n}.png'); x.save(f'{o}/{n}-today.jpg',quality=92); y.save(f'{o}/{n}-now.jpg',quality=92); w,h=x.width//2,x.height//2
        for i in range(4):
            c=(i%2*w,i//2*h,i%2*w+w,i//2*h+h); stack(x.crop(c),y.crop(c)).save(f'{o}/{n}-quarter{i+1}.jpg',quality=92)
if k=='moments':
    A,B=(sorted(glob.glob(d+'/*.jpg')) for d in (a,b)); s=Image.new('RGB',(960*2+6,442*12),'white')
    for i in range(12):
        for c,F in enumerate((A,B)): s.paste(op(F[int(i*(len(F)-1)/11)]).resize((960,440),Image.LANCZOS),(c*966,i*442))
    s.save(o,quality=88)
if k=='sheet':  # sheet FILMDIR OUT.jpg : 12 moments, 3 across
    F=sorted(glob.glob(a+'/*.jpg')); s=Image.new('RGB',(960*3+8,442*4),'white')
    for i in range(12): s.paste(op(F[int(i*(len(F)-1)/11)]).resize((960,440),Image.LANCZOS),(i%3*964,i//3*442))
    s.save(b,quality=88)
if k=='flicker':
    import numpy as np
    for w,d in (('today',a),('now',b)):
        F=[np.asarray(Image.open(f).convert('L')).astype(np.float32) for f in sorted(glob.glob(d+'/*.jpg'))]; h=F[0].shape[0]; j=sum(np.abs(F[i-1]-2*F[i]+F[i+1]) for i in range(1,len(F)-1))/(len(F)-2); m=sum(np.abs(F[i]-F[i-1]) for i in range(1,len(F)))/(len(F)-1)
        print(w.ljust(6),'  '.join(f'{n}: to and fro {j[int(h*p):int(h*q)].mean():.2f}, worst hundredth {np.percentile(j[int(h*p):int(h*q)],99):.1f}, moving {m[int(h*p):int(h*q)].mean():.2f}' for n,p,q in (('sky and far land',0,.45),('field',.45,.72),('front',.72,1))))
