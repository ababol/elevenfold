"""strip.py FILMDIR OUT.jpg X Y W H FIRST STEP COUNT : the same cut-out of a film picture after picture, to see how things move"""
import sys
from PIL import Image
d,o,*n=sys.argv[1:]; x,y,w,h,f,s,c=map(int,n); C=3; im=Image.new('RGB',(w*C,h*-(-c//C)))
for i in range(c): im.paste(Image.open(f'{d}/{f+i*s:04d}.jpg').crop((x,y,x+w,y+h)),(i%C*w,i//C*h))
im.save(o,quality=90); print(im.size)
