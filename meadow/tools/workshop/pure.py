"""pure.py SCENES [phone] : level 1 with ?meadow=today against today's level, both taken alone and in the same way; control: today against today."""
import sys,os,shutil,time,helper as h
from PIL import Image,ImageChops
h.ME='meadow-final'; R=h.H+'/repo'; W=h.H+f'/pure-{os.getpid()}'; os.makedirs(W)
h.cpu(['node','tools/build.js','01','--copy','--out',W+'/build'],90,R); NEW=W+'/build/01'
def one(b,n,s): h.run(['node',R+'/meadow/tools/shoot.js',b,f'{W}/{n}','844x390' if P else '1280x590',s],100,R,MEADOW='' if b==h.OLD else 'today',**P); return Image.open(f'{W}/{n}/{s}.png').convert('RGB')
def off(a,b):
    d=ImageChops.difference(a,b); r,g,l=d.split(); m=ImageChops.lighter(ImageChops.lighter(r,g),l).histogram(); return 100*sum(m[9:])/sum(m)
P={'PHONE':'1'} if 'phone' in sys.argv else {}; S=sys.argv[1].split(',')
try:
    while S:
        h.take()
        try:
            while S and h.left()>45:
                s=S.pop(0); a=one(h.OLD,'t1',s); b=one(h.OLD,'t2',s); c=one(NEW,'n',s); print(f'{s:8} today/today {off(a,b):6.2f} %   today/?meadow=today {min(off(a,c),off(b,c)):6.2f} %',flush=True)
        finally: h.give()
        if S: time.sleep(h.REST)
finally: shutil.rmtree(W,ignore_errors=True)
