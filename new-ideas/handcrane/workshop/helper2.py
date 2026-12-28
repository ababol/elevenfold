"""Takes the pictures and films the two Astra jobs order, outside their sandboxes, in the real level 9 with the graphics card. Fixed commands and fixed names only. Ends when 'stop-helper' exists.
The tests, the build and scene.js come from repo/ and this folder (no job writes there), put together in bench/ID with links to the job's own core/ and levels/.
MEASURING (in elevenfold/) is shared with every other job on this Mac: whoever works at the graphics card holds it; after 5 minutes it is given back for a moment."""
import os,re,shutil,subprocess,time,glob,threading
H=os.path.dirname(os.path.abspath(__file__)); K=os.path.dirname(H); MARK=K+'/MEASURING'; ME='level-9-new'; MOST=2; SHOPS=('ivory','hoist','darts','piano','both')
PW=os.environ.get('PW','/Users/ababol/.npm/_npx/9833c18b2d85bc59/node_modules/playwright'); room=threading.Condition(); active=[0]; since=[0]; building=threading.Lock(); N=r'[a-z][A-Za-z0-9]{0,15}'
def say(*a): print(time.strftime('%H:%M:%S'),*a,flush=True)
def holder():
    try: return open(MARK).read().strip() or '?' if time.time()-os.path.getmtime(MARK)<1200 else ''
    except OSError: return ''
def take():
    h=holder()
    if h==ME: return True
    if h: return False
    try: f=os.open(MARK,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(f,ME.encode()); os.close(f)
    except FileExistsError:
        if holder(): return False
        open(MARK,'w').write(ME)
    time.sleep(.3); return holder()==ME
class Turn:
    def __enter__(s):
        t=time.time()
        while True:
            with room:
                full=active[0]>=MOST or (active[0] and time.time()-since[0]>300)
                if not full and take():
                    if not active[0]: since[0]=time.time()
                    active[0]+=1; s.waited=int(time.time()-t); return s
            time.sleep(.4)
    def __exit__(s,*a):
        with room:
            active[0]-=1; rest=False
            if not active[0]:
                if holder()==ME: os.remove(MARK)
                rest=time.time()-since[0]>300
        if rest: time.sleep(2)
def pulse():
    while True:
        time.sleep(60)
        with room:
            if active[0] and holder()==ME: os.utime(MARK)
def run(a,sec,cwd):
    try: r=subprocess.run(a,cwd=cwd,capture_output=True,text=True,timeout=sec,env={**os.environ,'CHROME':'1','PW':PW}); return (r.stdout+r.stderr)[-3000:].replace(H+'/','')
    except subprocess.TimeoutExpired: return 'too slow, stopped after %d s\n'%sec
HELP='''orders:
 still:SCENE:SECONDS[:big][:near][:phone]   moments of a scene of show/scenes.js, for example still:one:0.5,1.2,2   near = the middle of a 1600x900 picture
 film:SCENE                                 the whole scene, 30 pictures a second -> out/SCENE.mp4 and 16 moments in out/film-SCENE.jpg
 model:PLACE[:TURN[:TILT[:ZOOM]]]           one .glb alone, place inside levels/09 without .glb'''
def order(l):
    A=l.strip().split(':'); k=A[0]; fl=[x for x in A[1:] if x in('big','near','phone')]; w=[x for x in A[1:] if x not in fl]
    good={'still':len(w)==2 and re.fullmatch(N,w[0]) and re.fullmatch(r'\d{1,2}(\.\d+)?(,\d{1,2}(\.\d+)?){0,11}',w[1]),'film':len(w)==1 and re.fullmatch(N,w[0]),
      'model':1<=len(w)<=4 and re.fullmatch(r'[\w-]+(/[\w.-]+)*',w[0]) and '..' not in w[0] and all(re.fullmatch(r'-?\d*\.?\d+',x) for x in w[1:])}.get(k)
    return (k,w,fl) if good else None
def work(shop,line):
    o=order(line)
    if not o: return 'order not understood: '+line[:200]+'\n'+HELP
    k,w,fl=o; S=f'{H}/{shop}'; out=S+'/out'; name=re.sub(r'[^\w-]+','_',line.strip().replace(':','-'))[:90]; tmp=f'{H}/bench/now/{time.time_ns()}'; f=tmp+'/x.jpg'; os.makedirs(tmp)
    try:
        if k=='model':
            if not os.path.exists(f'{S}/repo/levels/09/{w[0]}.glb'): return 'no such model: '+w[0]+'.glb'
            with Turn() as T: s=run(['node','shot.js',f'model:../level-9-new/{shop}/repo/levels/09/{w[0]}',f]+w[1:],200,K+'/sky-level')
        else:
            if not os.path.exists(S+'/show/scenes.js'): return 'show/scenes.js does not exist yet'
            shutil.copy(S+'/show/scenes.js',tmp+'/scenes.js')
            with building:
                B=f'{H}/bench/{shop}'; R=S+'/repo'; os.makedirs(B,exist_ok=True); shutil.rmtree(B+'/tools',ignore_errors=True); shutil.copytree(H+'/repo/tools',B+'/tools')
                for x in ('core','levels','online','version.json'):
                    if os.path.exists(f'{R}/{x}') and not os.path.lexists(f'{B}/{x}'): os.symlink(f'{R}/{x}',f'{B}/{x}')
                s=run(['node','tools/build.js','09','--out',tmp],100,B)
            d=tmp+'/09'
            if not os.path.exists(d+'/index.html') or 'Error' in s: return 'THE LEVEL DOES NOT BUILD\n'+s
            c=['node',H+'/scene.js',H+'/repo/tests',d,tmp+'/scenes.js',w[0]]
            if k=='still':
                with Turn() as T: s=run(c+['still',f,w[1]]+fl,200,H)
            else:
                with Turn() as T: s=run(c+['film',tmp+'/film'],420,H)
                if len(glob.glob(tmp+'/film/*.jpg'))<20: return s+'\nNO FILM'
                n=len(glob.glob(tmp+'/film/*.jpg')); i=['ffmpeg','-y','-loglevel','error','-framerate','30','-i',tmp+'/film/%04d.jpg']
                s+=run(i+['-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',f'{out}/{w[0]}.mp4'],300,H)
                s+=run(i+['-vf',f"select='not(mod(n,{max(1,-(-n//16))}))',scale=640:-1,tile=4x4:padding=4",'-frames:v','1','-q:v','3',f'{out}/film-{w[0]}.jpg'],100,H)
                return s+f'\nfilm: out/{w[0]}.mp4, 16 moments: out/film-{w[0]}.jpg\n(waited {T.waited} s for the graphics card)'
        if os.path.exists(f): shutil.move(f,f'{out}/{name}.jpg'); s+=f'\npicture: out/{name}.jpg'
        else: s+='\nNO PICTURE'
        return s+f'\n(waited {T.waited} s for the graphics card)'
    finally: shutil.rmtree(tmp,ignore_errors=True)
def answer(shop,busy):
    t=time.time(); line=open(busy).read().strip(); os.remove(busy); done=busy[:-4]+'done'
    try: s=work(shop,line)
    except Exception as e: s='the helper failed: %r'%e
    open(done+'.t','w').write(s+'\n'); os.rename(done+'.t',done); say(shop,line[:80],int(time.time()-t),'s |',s[-160:].replace('\n',' | '))
threading.Thread(target=pulse,daemon=True).start(); say('helper ready')
while not os.path.exists(H+'/stop-helper'):
    for shop in SHOPS:
        for o in sorted(glob.glob(f'{H}/{shop}/orders/*.order'),key=os.path.getmtime):
            b=o[:-5]+'busy'
            try: os.rename(o,b)
            except OSError: continue
            threading.Thread(target=answer,args=(shop,b)).start()
    time.sleep(.3)
