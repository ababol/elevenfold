"""The loading pictures, from the captures of the opening. python3 -I tools/stills.py FOLDER   (FOLDER: wide.png, tall.png, square.png, taken at shapes 2200x1003, 868x1400, 1399x1400: the windows of opening.js at the top of the page, as wide as they can get)
Writes first/*.webp and prints the tiny ones that page.css carries as text."""
import sys,os,io,base64
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/first/'
for n,q,t in (('wide',74,(40,18)),('tall',72,(16,26)),('square',72,(26,26))):
    a=Image.open(sys.argv[1]+'/'+n+'.png').convert('RGB');a.save(P+n+'.webp',quality=80,method=6)
    b=io.BytesIO();a.resize(t,Image.LANCZOS).save(b,'WEBP',quality=40,method=6);print(n,a.size,os.path.getsize(P+n+'.webp'),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
b=sys.argv[1]+'/wide2.png' # the same as wide, 3300x1505, for screens with small points
if os.path.exists(b): Image.open(b).convert('RGB').save(P+'wide2.webp',quality=78,method=6)
