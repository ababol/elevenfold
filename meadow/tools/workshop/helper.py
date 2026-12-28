"""Takes the pictures and runs the checks that the Astra runs order, outside their sandboxes. Fixed commands and fixed names only.
One helper for all workshops ws/NAME (each: repo/ = its clone, orders/, out/); before/01 = level 1 today. Ends when 'stop-helper' exists.
At most two orders at once (one browser each). MEASURING (one folder up) is shared with every other job on this Mac: whoever works at the graphics card holds it, at most 4 minutes, then it is free for a minute."""
import json,os,shutil,subprocess,time,glob,re,threading,sys
H=os.path.dirname(os.path.abspath(__file__)); UP=os.path.dirname(H); MARK=UP+'/MEASURING'; ME='meadow-field'; OLD=H+'/before/01'
PY=os.path.expanduser('~/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'); PW=UP+'/title-screens/node_modules/playwright'; FF='/opt/homebrew/bin/ffmpeg'
HOLD=236; REST=62; GAP=12
CARD=threading.Lock(); st={'at':0,'until':0}
def holder():
    try: return open(MARK).read().strip()
    except OSError: return None
def take():
    while True:
        try: f=os.open(MARK,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(f,ME.encode()); os.close(f)  # only one can create it
        except OSError: time.sleep(.4); continue
        if holder()==ME: st['at']=time.time(); return
def give():
    if holder()==ME: os.remove(MARK)
    st['at']=0
def left(): return HOLD-(time.time()-st['at'])
def run(a,sec,cwd,keep=5000,**e):
    try: r=subprocess.run(a,cwd=cwd,capture_output=True,text=True,timeout=max(5,min(sec,left())),env={**os.environ,'CHROME':'1','PW':PW,'NODE_PATH':os.path.dirname(PW),**e}); return (r.stdout+r.stderr)[-keep:].replace(H+'/','')
    except subprocess.TimeoutExpired: return 'TOO SLOW, stopped: the graphics card may be held 4 minutes at most. Order it again, or in smaller parts (fewer scenes, fewer seconds).\n'
def cpu(a,sec,cwd):  # work that needs no graphics card
    r=subprocess.run(a,cwd=cwd,capture_output=True,text=True,timeout=sec); return (r.stdout+r.stderr)[-4000:].replace(H+'/','')
def errors(l): return '\n'.join(sorted({y for x in l for y in x.split('\n') if y.strip() and y!='no errors'}))[:3000] or 'no errors'
OLDLOCK=threading.Lock()
def todays(names,size,T,R,phone):
    d=f'{H}/before/{size}{"-phone" if phone else ""}'; os.makedirs(d,exist_ok=True); S=json.load(open(T+'/scenes.json')); r=''
    with OLDLOCK:
        lack=[n for n in names if not os.path.exists(f'{d}/{n}.png') or not os.path.exists(f'{d}/{n}.txt') or open(f'{d}/{n}.txt').read()!=json.dumps(S[n])]
        if lack:
            r=run(['node',T+'/shoot.js',OLD,d,size,','.join(lack)],200,R,MEADOW='',**({'PHONE':'1'} if phone else {}))
            for n in lack:
                if os.path.exists(f'{d}/{n}.png'): open(f'{d}/{n}.txt','w').write(json.dumps(S[n]))
    return d,r
WEIGHT={'shots':60,'big':90,'film':110,'calm':60,'same':60,'read':80,'time':90,'rules':150,'count':5}  # seconds an order may need: none starts that no longer fits
def parse(a,w):
    phone='phone' in a; a=[x for x in a if x!='phone']; k=a[0] if a else ''; num=[x for x in a[1:] if re.fullmatch(r'\d+(\.\d+)?',x)]; looks=[x for x in a[1:] if x in ('a','b','c','d')]; L=[x for x in a[1:] if x not in num and x not in looks]
    S=json.load(open(f'{w}/repo/meadow/tools/scenes.json')); bad=k not in WEIGHT or any(x not in S for x in L); return k,num,looks or ['a'],L,phone,bad
def work(w,a):
    R=w+'/repo'; T=R+'/meadow/tools'; k,num,looks,L,phone,bad=parse(a,w); O=w+'/out'; g='phone' if phone else 'computer'; e={'PHONE':'1'} if phone else {}
    if bad: return 'order not understood: '+' '.join(a)[:200]
    if shutil.disk_usage(H).free<4.5e9: return 'disk is short, no pictures for now'
    b=f'{w}/now/{threading.get_ident()}'; NEW=b+'/01'; s=cpu(['node','tools/build.js','01','--out',b],60,R)
    try:
        if not os.path.exists(NEW+'/index.html') or 'Error' in s: return 'THE LEVEL DOES NOT BUILD\n'+s
        if k=='count': return f'{sum(len(f) for _,_,f in os.walk(NEW))} files, today {sum(len(f) for _,_,f in os.walk(OLD))}, at most 512'
        if k=='rules': return run(['bash','tests/same.sh',OLD,NEW,'seeds=1','seconds=15','games=1'],230,R)
        if k=='same':
            L=L or ['run','town','flood','portal']; d,r=todays(L,'1280x590',T,R,False); n=w+'/out/same'; r+=run(['node',T+'/shoot.js',NEW,n,'1280x590',','.join(L)],200,R,MEADOW='today')
            return errors([r])+'\nwith ?meadow=today, against the old build:\n'+cpu([PY,'-c',"import sys\nimport numpy as np\nfrom PIL import Image\nfor n in sys.argv[3:]:\n a,b=(np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(int) for d in sys.argv[1:3]); d=abs(a-b).max(2); print(n,'points that differ by more than 8: %.2f %%'%(100*(d>8).mean()))",d,n,*L],60,R)
        if k in ('shots','big'):
            L=L or ['run','walk','forest','night']; size='2880x1326' if k=='big' else '844x390' if phone else '1280x590'; d,r=todays(L,size,T,R,phone); out=''
            for m in looks:
                n=f'{O}/raw-{k}-{g}/{m}'; shutil.rmtree(n,ignore_errors=True); r+='\n'+run(['node',T+'/shoot.js',NEW,n,size,','.join(L)],200,R,MEADOW=m,**e); got=[x for x in L if os.path.exists(f'{n}/{x}.png')]
                if got: out+=cpu([PY,T+'/pictures.py','quarters' if k=='big' else 'pairs',d,n,f'{O}/{k}{"-phone" if phone else ""}/{m}',*got],120,R)+f'\nout/{k}{"-phone" if phone else ""}/{m}/: '+' '.join(got)
                shutil.rmtree(n,ignore_errors=True)
            return errors([r])+out
        m=looks[0]; e['MEADOW']=m
        if k=='film':
            n=L[0] if L else 'run'; S=json.load(open(T+'/scenes.json')); at=num[0] if num else '0'; sec=min(12,float(num[1]) if len(num)>1 else S[n].get('film',6)); d=f'{O}/film/{m}-{n}'; shutil.rmtree(d,ignore_errors=True); os.makedirs(O+'/film',exist_ok=True)
            r=run(['node',T+'/film.js',NEW,d,'1600x736',n,str(sec),'60',at],200,R,**e); F=f'{d}/{n}'
            if not os.path.isdir(F): return r
            cpu([FF,'-v','error','-y','-framerate','60','-i',F+'/%04d.jpg','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',d+'.mp4'],120,R)
            q=cpu([PY,T+'/pictures.py','sheet',F,d+'.jpg'],100,R); shutil.rmtree(d,ignore_errors=True)
            return r+q+f'out/film/{m}-{n}.mp4 ({sec:g} s, 60 a second, 1600x736) and 12 moments of it in out/film/{m}-{n}.jpg'
        if k=='calm':
            r=''; D={}
            for v,q in (('today',OLD),('now',NEW)): D[v]=f'{O}/calm/{v}'; shutil.rmtree(D[v],ignore_errors=True); r+=run(['node',T+'/film.js',q,D[v],'1280x590','calm','1.5'],100,R,**({**e,'MEADOW':''} if v=='today' else e))
            q=cpu([PY,T+'/pictures.py','flicker',D['today']+'/calm',D['now']+'/calm'],100,R); shutil.rmtree(O+'/calm',ignore_errors=True); return errors([r])+'\n'+q
        if k=='read':
            L=L or ['run','walk','fight','forest','night']; r=[run(['node',T+'/read.js',v,'844x390' if phone else '1280x590',','.join(L)],200,R,9000,**({**e,'MEADOW':''} if v==OLD else e)) for v in (OLD,NEW)]
            try: A,B=(json.loads(y.strip().split('\n')[-1]) for y in r)
            except Exception: return 'read.js failed\n'+'\n'.join(r)
            return ''.join(y for y in r if 'ERRORS' in y)+f'look {m}: figures against what is behind them, today > now ({g})\n'+'\n'.join('%-7s light %5.1f > %5.1f   colour %5.1f > %5.1f   area %5.2f > %5.2f %s'%(n,p['light'],q['light'],p['colour'],q['colour'],p['area'],q['area'],'' if q['light']>=p['light']*.95 and q['colour']>=p['colour']*.95 and q['area']>=p['area']*.75 else '  < TODAY IS CLEARER') for n in L for p,q in [(A.get(n),B.get(n))] if p and q)
        x=','.join(L or ['walk','fight','forest','night']); r=[run(['node',T+'/time.js',v,'844x390' if phone else '2332x1458',x],110,R,9000,**({**e,'MEADOW':'' if v==OLD else m})) for v in (OLD,NEW,NEW,OLD)]  # there and back: a Mac that gets warm slows both down
        try: J=[json.loads(y.strip().split('\n')[-1]) for y in r]
        except Exception: return 'time.js failed\n'+'\n'.join(r)
        z=lambda a,b,n,i:min(a[n][i],b[n][i]); return f'look {m}: ms a picture, today > now (the better of two runs), {g}\n'+'\n'.join('%-7s ours %4.1f > %4.1f   all %5.1f > %5.1f  (%+.1f)   orders %d > %d   thousand triangles %d > %d'%(n,z(J[0],J[3],n,0),z(J[1],J[2],n,0),z(J[0],J[3],n,1),z(J[1],J[2],n,1),z(J[1],J[2],n,1)-z(J[0],J[3],n,1),J[0][n][2],J[1][n][2],J[0][n][3]/1000,J[1][n][3]/1000) for n in J[0])
    finally: shutil.rmtree(b,ignore_errors=True)
def one(o,w,a):
    t=time.time()
    try: s=work(w,a)
    except Exception as x: s='the helper failed: %r'%x
    done=o[:-5]+'done'; open(done+'.t','w').write(s+f'\n({int(time.time()-t)} s)\n'); os.rename(done+'.t',done); print(time.strftime('%H:%M'),os.path.basename(w),' '.join(a),int(time.time()-t),'s',s[-160:].replace('\n',' | '),flush=True)
def waiting():
    l=[]
    for o in sorted(glob.glob(H+'/ws/*/orders/*.order'),key=os.path.getmtime): 
        try: l.append((o,os.path.dirname(os.path.dirname(o)),[x for x in open(o).read().split('\n') if x]))
        except OSError: pass
    return l
if __name__=='__main__':
    print(time.strftime('%H:%M'),'helper ready',flush=True); busy=[]; last=None
    while not os.path.exists(H+'/stop-helper'):
        q=waiting()
        if not q: time.sleep(.3); continue
        take(); held=time.time(); alone=False
        while True:  # one hold of the card: up to two orders side by side; a timing always alone
            busy=[b for b in busy if b[0].is_alive()]; q=waiting(); q.sort(key=lambda o:(o[1]==last,os.path.getmtime(o[0]) if os.path.exists(o[0]) else 0)); began=False
            for o,w,a in q:
                k=a[0] if a else ''; need=WEIGHT.get(k,5)*(max(1,len([x for x in a if x in 'abcd'])) if k in('shots','big') else 1); solo=k in ('time','rules')
                if len(busy)>=2 or alone or solo and busy or left()<min(need,200) or any(b[1]==w and False for b in busy): continue
                os.remove(o); last=w; alone=solo; h=threading.Thread(target=one,args=(o,w,a)); h.start(); busy.append((h,w)); began=True; break
            if not busy: alone=False
            if began: continue
            if not busy: break
            time.sleep(.2)
            if not any(b[0].is_alive() for b in busy): alone=False
        n=time.time()-held; give(); time.sleep(REST if n>100 else GAP)
    print('helper ended',flush=True)
