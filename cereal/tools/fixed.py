"""fixed.py NAME OUT FIRST STEP COUNT X Y W H COLS SCALE EVERY : one place of the field while the camera moves on (the shift is measured from picture to picture)"""
import sys; import numpy as np
from PIL import Image
n,o=sys.argv[1:3]; f,s,c,x,y,w,h,C=map(int,sys.argv[3:11]); z=float(sys.argv[11]); e=int(sys.argv[12]); T=[]; prev=None; px=float(x)
def g(im,x): return np.asarray(im.convert('L').crop((int(x)-60,y+h//3,int(x)+w+60,y+h))).astype(float)
for i in range(c):
    im=Image.open(f'out/strip/{n}/{f+i*s:04d}.jpg')
    if prev is not None:
        a=g(prev,px); best=min(range(-60,61),key=lambda d:np.abs(g(im,px+d)[:, 60:-60]-a[:,60:-60]).mean()); px+=best
    prev=im
    if i%e==0: T.append(im.crop((int(px),y,int(px)+w,y+h)).resize((int(w*z),int(h*z)),3))
S=Image.new('RGB',(T[0].width*C,T[0].height*-(-len(T)//C)))
for i,t in enumerate(T): S.paste(t,(i%C*t.width,i//C*t.height))
S.save(o,quality=92); print(S.size,px)
