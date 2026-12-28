"""final.py a,b,c,d,today [shots|films|phone] [SCENES] [--from=PART] : the delivery into repo/meadow/out-page: LOOK-SCENE.jpg (1920 x 884) and LOOK-SCENE.mp4 (1600 x 736, 60 a second, at most 7 MB), same moments for all looks. Holds the graphics card by the same rules as helper.py, under its own name; one browser per look, two at once."""
import sys,os,shutil,subprocess,time,json,glob,helper as h
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
h.ME='meadow-final'; A=[x for x in sys.argv[1:] if not x.startswith('--')]; part=next((x[7:] for x in sys.argv if x.startswith('--from=')),''); R=f'{h.H}/ws/{part}/repo' if part else h.H+'/repo'; T=h.H+'/repo/meadow/tools'
looks=A[0].split(','); kind=A[1] if len(A)>1 else 'both'; FILMS={'night':8,'run':10,'fight':8,'walk':10}; STILLS=['run','walk','fight','night','forest','town','dusk']
if len(A)>2: S=A[2].split(','); FILMS={k:v for k,v in FILMS.items() if k in S}; STILLS=[s for s in STILLS if s in S]
O=h.H+'/repo/meadow/out-page'; W=h.H+f'/final-{os.getpid()}'; os.makedirs(O,exist_ok=True); os.makedirs(W)
print(h.cpu(['node','tools/build.js','01','--copy','--out',W+'/build'],90,R).strip()[-120:]); NEW=W+'/build/01'
def held(jobs,need):  # (function) jobs, two at once, in holds of at most 4 minutes with a minute between
    while jobs:
        h.take(); t=time.time()
        try:
            while jobs and h.left()>need:
                two,jobs=jobs[:2],jobs[2:]
                with ThreadPoolExecutor(2) as x: list(x.map(lambda f:f(),two))
        finally: h.give()
        time.sleep(h.REST if time.time()-t>100 else h.GAP)
def shots(v):
    r=h.run(['node',T+'/shoot.js',h.OLD if v=='today' else NEW,f'{W}/s-{v}','2880x1326',','.join(STILLS)],200,R,MEADOW='' if v=='today' else v)
    for n in STILLS: im=Image.open(f'{W}/s-{v}/{n}.png').convert('RGB'); im.resize((1920,884),Image.LANCZOS).save(f'{O}/{v}-{n}.jpg',quality=86,subsampling=0)
    print(time.strftime('%H:%M'),v,'pictures',r.strip()[-300:],flush=True)
def phone():  # a and today as an iPhone draws them, 1266x585
    for v in looks:
        r=h.run(['node',T+'/shoot.js',h.OLD if v=='today' else NEW,f'{W}/p-{v}','844x390','walk,night,fight'],200,R,MEADOW='',PHONE='1')
        for n,m in (('walk','day'),('night','night'),('fight','fight')): Image.open(f'{W}/p-{v}/{n}.png').convert('RGB').save(f'{O}/{v}-phone-{m}.jpg',quality=90,subsampling=0)
        print(time.strftime('%H:%M'),v,'phone pictures',r.strip()[-300:],flush=True)
def film(v,n,s):
    r=h.run(['node',T+'/film.js',h.OLD if v=='today' else NEW,f'{W}/f-{v}','1600x736',n,str(s),'60'],200,R,MEADOW='' if v=='today' else v); print(time.strftime('%H:%M'),v,n,r.strip()[-300:],flush=True)
def pack(v,n,s):
    d=f'{W}/f-{v}/{n}'; k=len(glob.glob(d+'/*.jpg'))
    if k<s*60: print(v,n,'NOT COMPLETE',k); return
    rate=int(6.5*8*1000/s)
    for q in (1,2): subprocess.run([h.FF,'-v','error','-y','-framerate','60','-i',d+'/%04d.jpg','-c:v','libx264','-preset','slow','-b:v',f'{rate}k','-maxrate',f'{int(rate*1.6)}k','-bufsize',f'{rate*2}k','-pass',str(q),'-passlogfile',f'{W}/{v}-{n}','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-an','-movflags','+faststart',*(['-f','null','/dev/null'] if q==1 else [f'{O}/{v}-{n}.mp4'])],check=True)
    shutil.rmtree(d); print(v,n,'%.1f MB'%(os.path.getsize(f'{O}/{v}-{n}.mp4')/1e6),flush=True)
try:
    J=[(v,n,s) for n,s in FILMS.items() for v in looks] if kind in ('films','both') else []
    # everything in one list, so that each hold of the graphics card is used to the end; phone pictures only when asked for
    held([lambda j=j:film(*j) for j in J]+([lambda v=v:shots(v) for v in looks] if kind in ('shots','both') else [])+([phone] if kind=='phone' else []),75)
    for j in J: pack(*j)
finally: shutil.rmtree(W,ignore_errors=True)
