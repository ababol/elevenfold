"""wide.py   the wheat in wide areas of the big pictures (out/big), today > now: light, hue, saturation of the mean colour, and how much of the area looks grey (saturation under 30 %)."""
import colorsys,os
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))+'/out/big/'
AREAS={'red':[('behind arch',1960,640,2500,740),('verge',900,1000,2600,1050),('left far',420,620,520,680)],'night':[('field',1960,640,2200,860),('verge',700,980,1130,1050),('front',1450,1190,2700,1245)],
'boss2':[('right far',2330,740,2640,860),('right near',2330,900,2640,1010),('left',70,960,260,1030)],'title':[('right far',2330,740,2640,860),('right near',2330,900,2640,1010)],'boss3':[('right far',2280,800,2500,900),('right near',2300,960,2480,1050)],
'dusk':[('right',2010,660,2260,840)],'wade':[('far',100,620,900,700),('near',560,740,900,860)],'herd':[('far',700,640,1300,720)]}
def tell(n,k,b):
    p=np.asarray(Image.open(f'{H}{n}-{k}.jpg').convert('RGB').crop(b),float).reshape(-1,3); m=p.mean(0); h,s,_=colorsys.rgb_to_hsv(*(m/255)); M=p.max(1); return m@[.2126,.7152,.0722],h*360,s*100,100*((M-p.min(1))/np.maximum(M,1)<.3).mean(),'#%02x%02x%02x'%tuple(m.astype(int))
if __name__=='__main__':
    print('                      light          hue           saturation     grey %         colour')
    for n,l in AREAS.items():
        for name,*b in l:
            t,w=tell(n,'today',b),tell(n,'now',b); print('%-6s %-12s '%(n,name)+'  '.join('%5.0f > %5.0f'%x for x in zip(t[:4],w[:4]))+f'   {t[4]} > {w[4]}')
