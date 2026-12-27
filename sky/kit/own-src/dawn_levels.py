"""Measure the upper four fifths of each frame, above the canal in side view."""
from subprocess import Popen,PIPE
import sys
for file in sys.argv[1:]:
 movie=file.endswith('.mp4')
 w,h=(320,180) if movie else (1600,900)
 cmd=['ffmpeg','-loglevel','error','-i','pitches/dawn/'+file,'-vf',f'scale={w}:{h}','-pix_fmt','rgb24','-f','rawvideo','-']
 lo,hi,values=[],[],[]
 with Popen(cmd,stdout=PIPE) as p:
  while True:
   data=p.stdout.read(3*w*h)
   if not data:break
   S=[255*(max(c)-min(c))/max(1,max(c)) for c in zip(data[::3],data[1::3],data[2::3])]
   cap=w*h*4//5
   lo.append(sum(S[:cap])/cap)
   hi.append(sum(S[:w*h//2])/(w*h//2))
   values.append(sum(data)/len(data))
  assert p.wait()==0 and lo
 print(file,len(lo),'frames. RGB, upper 80% S, upper half S',[(round(min(x),2),round(sum(x)/len(x),2),round(max(x),2)) for x in [values,lo,hi]])
