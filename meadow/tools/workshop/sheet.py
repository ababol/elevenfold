"""sheet.py OUT COLS WIDTH FILES.. [--now]: pictures on one sheet; --now: only the lower half of a pair"""
import sys
from PIL import Image
a=[x for x in sys.argv[1:] if x!='--now']; o,c,w=a[0],int(a[1]),int(a[2]); T=[]
for f in a[3:]:
    im=Image.open(f); 
    if im.mode=='RGBA': b=Image.new('RGB',im.size,(70,95,55)); b.paste(im,(0,0),im); im=b
    im=im.convert('RGB')
    if '--now' in sys.argv: im=im.crop((0,im.height//2+3,im.width,im.height))
    T.append(im.resize((w,round(im.height*w/im.width)),3))
h=T[0].height; S=Image.new('RGB',(c*(w+4),-(-len(T)//c)*(h+4)))
for i,t in enumerate(T): S.paste(t,(i%c*(w+4),i//c*(h+4)))
S.save(o,quality=88); print(S.size)
