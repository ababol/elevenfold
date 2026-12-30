# The models are first packed smaller with tools/pack.mjs + all.mjs (they need meshoptimizer and @gltf-transform, installed in /tmp/y1/npm).
"""What the page serves: every model, face and picture it asks for (tools/files.txt, written by the test browser), packed. The full copies stay in RAW.
python3 -I tools/slim.py"""
import os,gzip,base64,shutil,io,glob
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';RAW='/tmp/y1/raw/';D=('models','plain','people','tex','props')
if not os.path.isdir(RAW):
    os.makedirs(RAW)
    for d in D: shutil.copytree(P+d,RAW+d)
want=sorted({l.strip().replace('.glb.js','.glb').replace('.webp','').replace('.png','') for l in open(P+'tools/files.txt') if l.split('/')[0] in D})
for d in D: shutil.rmtree(P+d,ignore_errors=True)
n=0
def put(rel,b):
    global n
    os.makedirs(os.path.dirname(P+rel),exist_ok=True);open(P+rel,'wb').write(b);n+=len(b)
# [across, times smaller in both directions, quality]
SMALL={'tex/detail':(256,64),'tex/leaf':(1024,86),'tex/clouds':(2048,78)}
for w in want:
    if w.endswith('.glb'):
        put(w+'.js',b'export const packed=1;export default "'+base64.b64encode(gzip.compress(open('/tmp/y1/packed/'+w,'rb').read(),9,mtime=0))+b'"\n');continue
    f=next(f for f in glob.glob(RAW+w+'.*'))
    if w in('tex/finish',) or os.path.getsize(f)<20000: put(os.path.relpath(f,RAW),open(f,'rb').read());continue
    im=Image.open(f);q=90
    if w in SMALL: a,q=SMALL[w];im=im.resize((a,im.size[1]*a//im.size[0]),Image.LANCZOS)
    if f.endswith('.webp') and w not in SMALL: put(os.path.relpath(f,RAW),open(f,'rb').read());continue
    o=io.BytesIO();im.save(o,'WEBP',quality=q,method=6,exact=True);put(w+'.webp',o.getvalue())
print(len(want),'files',n//1024,'KB')
