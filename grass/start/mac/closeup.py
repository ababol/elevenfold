"""closeup.py NAME OUT CX CY W H COLS FIRST STEP COUNT SCALE : same cut (fractions) of consecutive pictures"""
import sys
from PIL import Image
n,o=sys.argv[1:3]; cx,cy,w,h=map(float,sys.argv[3:7]); C,f,s,c=map(int,sys.argv[7:11]); z=float(sys.argv[11]); S=None
for i in range(c):
    im=Image.open(f'out/strip/{n}/{f+i*s:04d}.jpg'); W,H=im.size; b=[int((cx-w/2)*W),int((cy-h/2)*H),int((cx+w/2)*W),int((cy+h/2)*H)]; t=im.crop(b); t=t.resize((int(t.width*z),int(t.height*z)),3)
    if S is None: S=Image.new('RGB',(t.width*C,t.height*-(-c//C)))
    S.paste(t,(i%C*t.width,i//C*t.height))
S.save(o,quality=92); print(S.size)
