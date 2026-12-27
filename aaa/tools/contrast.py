# python3 aaa/tools/contrast.py     (set D to the folder with SPOT-today.jpg and SPOT-astra.jpg) light at 2, 10, 25, 50, 75, 90, 98 % of the points, spread and colour, by part of the picture
from PIL import Image,ImageStat
import sys
D=(sys.argv[1] if len(sys.argv)>1 else "aaa/shots/round8/page")+"/"
def lv(im):
  h=im.convert('L').histogram();n=sum(h);o=[]
  for p in(.02,.1,.25,.5,.75,.9,.98):
    t=0
    for i,c in enumerate(h):
      t+=c
      if t>=p*n:o.append(i);break
  return o
B={'whole':(0,0,1311,603),'trees':(0,40,1000,230),'buildings':(40,130,640,430),'arches':(690,150,1190,430),'portal':(1130,230,1311,440),'road':(0,425,1311,450)}
for s in('rift1_1','day4_2','flood_1','night4_3'):
  print(s)
  for b,x in (B.items() if s=='rift1_1' else {'whole':(0,0,1311,603),'trees':(0,40,900,230),'middle':(0,230,1311,445)}.items()):
    r=[]
    for v in('today','astra'):
      c=Image.open(f'{D}{s}-{v}.jpg').crop(x);r.append((lv(c),ImageStat.Stat(c.convert('L')).stddev[0],ImageStat.Stat(c.convert('HSV')).mean[1]))
    print(f' {b:10} today {r[0][0]} sd {r[0][1]:.0f} sat {r[0][2]:.0f}\n            astra {r[1][0]} sd {r[1][1]:.0f} sat {r[1][2]:.0f}')
import subprocess,os
print(subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'natural.py'),sys.argv[1]],capture_output=True,text=True).stdout)
