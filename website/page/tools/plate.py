"""The picture of the port and its depth, from the captures in /tmp/y1. python3 -I tools/plate.py [2]"""
import sys,os
from PIL import Image,ImageFilter
n='/tmp/y1/plate'+(sys.argv[1] if len(sys.argv)>1 else '');P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/first/'
a=Image.open(n+'.png').convert('RGB').resize((2040,1676),Image.LANCZOS);a.save(P+'port.webp',quality=76,method=6)
d=Image.open(n+'-depth.png').convert('L');d.save(P+'port-depth.png',optimize=True)
print(os.path.getsize(P+'port.webp'),os.path.getsize(P+'port-depth.png'))
