"""After slim.py: the models of tools/lite.mjs and pictures that carry less than they did, the same to the eye.
First: node lite.mjs OUT (beside pack.mjs, in a folder with the npm parts of tools/all.mjs). Then python3 -I tools/lite.py OUT"""
import os,sys,shutil
from PIL import Image
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';O=sys.argv[1]+'/'
for f in ('models/castle','models/quay','plain/vault','people/linnea'): shutil.copy(O+f+'.glb.js',P+f+'.glb.js')
def save(f,i,to=None,**k): i.save(P+(to or f),'WEBP',method=6,exact=True,**k)
for f in ('plain/ears.webp','plain/woods.webp'): i=Image.open(P+f);i.load();save(f,i,quality=90,alpha_quality=70)
i=Image.open('/tmp/y1/raw/tex/leaf.png');save('tex/leaf.webp',i.resize((1024,i.size[1]*1024//i.size[0]),Image.LANCZOS),quality=86,alpha_quality=70)
for f in ('tex/finish','first/port-depth'): # without loss
    if os.path.exists(P+f+'.png'): save('',Image.open(P+f+'.png'),f+'.webp',lossless=True,quality=100);os.remove(P+f+'.png')
