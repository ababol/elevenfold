# python3 aaa/tools/bands.py FOLDER     FOLDER holds SPOT-today.jpg and SPOT-astra.jpg. Mean light, colour and fine contrast (0 to 255) of three stripes: behind, where one plays, water
import sys
from PIL import Image,ImageFilter,ImageChops,ImageStat
D=sys.argv[1]
S='day4_2 flood_1 rift1_1 forest_1 garden_1 night4_3 winter_1 boss2_2 title'.split()
B={'back':(.12,.45),'play':(.55,.74),'water':(.86,1)}
print('scene band | light today>astra | colour | fine contrast')
for s in S:
  r=[]
  for v in('today','astra'):
    im=Image.open(f'{D}/{s}-{v}.jpg');w,h=im.size;d={}
    for b,(a,z) in B.items():
      c=im.crop((0,int(a*h),w,int(z*h)));g=c.convert('L');k=c.convert('HSV').getchannel(1)
      e=ImageChops.difference(g,g.filter(ImageFilter.GaussianBlur(6)))
      d[b]=(ImageStat.Stat(g).mean[0],ImageStat.Stat(k).mean[0],ImageStat.Stat(e).mean[0])
    r.append(d)
  print(s,' | '.join(b+' '+' '.join(f'{x:.0f}>{y:.0f}' for x,y in zip(r[0][b],r[1][b])) for b in B))
