"""Colour strength of the same areas today, now and in the reference: python colour.py  (reads out/big, ref)
sat = HSV saturation %, chroma = OKLab chroma x 100, full/empty = % of points with a channel above 250 / below 5."""
import os,numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))
if not os.path.isdir(H+'/out'): H=os.path.dirname(os.path.dirname(os.path.dirname(H)))
def m(f,b):
    a=np.asarray(Image.open(f).convert('RGB').crop((b[0],b[1],b[0]+b[2],b[1]+b[3])),float); p=a.reshape(-1,3)
    mx,mn=p.max(1),p.min(1); sat=100*np.mean((mx-mn)/np.maximum(mx,1)); c=p/255; l=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    L=np.cbrt(l@np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]]).T)
    A=L@np.array([1.9779984951,-2.4285922050,.4505937099]); B=L@np.array([.0259040371,.7827717662,-.8086757660])
    return sat,100*np.mean(np.hypot(A,B)),100*np.mean(mx>250),100*np.mean(mn<5)
R=[('wheat near',(75,800,600,200)),('wheat far',(100,640,500,60)),('sky',(1450,150,350,200))]
S=[('wheat near','wade',(560,800,340,70)),('wheat near 2','herd',(620,800,440,100)),('wheat far','wade',(300,620,900,70)),('wheat far 2','herd',(700,655,600,60)),
('sky','wade',(1100,20,500,60)),('sky low','herd',(760,150,180,120)),('tent roof','wade',(1950,470,180,90)),('leaves','wade',(1370,150,160,130)),('leaves 2','herd',(1980,260,200,110)),
('mill','herd',(1290,470,140,120)),('planks','herd',(700,950,400,35)),('wheat near dusk','dusk',(2330,760,260,110)),('wheat far dusk','dusk',(2050,640,180,40)),('leaves boss2','boss2',(200,880,160,80)),('platform boss2','boss2',(800,720,300,60)),('wheat boss2','boss2',(2380,760,260,120))]
print('%-18s %26s  %26s'%('','sat chroma full empty','sat chroma full empty'))
for n,b in R: print('ref %-14s'%n,'%5.1f %5.1f %5.1f %5.1f'%m(H+'/ref/r01-4s.jpg',b))
for n,s,b in S: print('%-18s'%n,'today %5.1f %5.1f %5.1f %5.1f'%m(H+f'/out/big/{s}-today.jpg',b),'  now %5.1f %5.1f %5.1f %5.1f'%m(H+f'/out/big/{s}-now.jpg',b))
