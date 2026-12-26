# python repo/aaa/tools/read.py [out/computer|out/phone] [before-pictures/computer|before-pictures/phone] : how light and how busy land, people and water are, today > now
import sys,numpy as np,glob,os
from PIL import Image,ImageFilter
B=(sys.argv[1:]+['out/computer'])[0]+'/'; A=(sys.argv[2:]+[B.replace('out/','before-pictures/')])[0]+'/'
def f(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im).astype(float)/255; Y=a@[.2126,.7152,.0722]; low=np.asarray(Image.fromarray((Y*255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float)/255
    S=a.max(2)-a.min(2); return Y,abs(Y-low),S
bands={'back':(0,330),'play':(330,450),'water':(510,590)}
if __name__=='__main__':
    for s in 'day4_2 flood_1 rift1_1 forest_1 garden_1 night4_3 winter_1 boss2_2 title'.split():
        a=f(glob.glob(A+'*'+s+'.png')[0]); b=f(glob.glob(B+'*'+s+'.png')[0]); o=[]
        for n,(y,z) in bands.items():
            y,z=y*len(a[0])//590,z*len(a[0])//590
            o.append(f"{n}: light {a[0][y:z].mean():.2f}>{b[0][y:z].mean():.2f} spread {a[0][y:z].std():.2f}>{b[0][y:z].std():.2f} busy {a[1][y:z].mean()*100:.1f}>{b[1][y:z].mean()*100:.1f} colour {a[2][y:z].mean():.2f}>{b[2][y:z].mean():.2f}")
        print(s.ljust(9),' | '.join(o))
