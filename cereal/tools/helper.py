"""Takes the pictures and runs the checks Astra orders, outside its sandbox. Fixed commands and fixed names only. Lives in the work folder beside repo/ (the clone) and before/02 (level 2 today); ends when 'stop-helper' exists.
One order at a time, at most two browsers at once. MEASURING (one folder up) is shared with every other job on this Mac: whoever works at the graphics card holds it."""
import json,os,shutil,subprocess,time,glob,re
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); R=H+'/repo'; T=R+'/cereal/tools'; MARK=os.path.join(os.path.dirname(H),'MEASURING'); ME='cereal-field'; OLD=H+'/before/02'; NEW=H+'/now/02'
PY=os.path.expanduser('~/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'); PW=os.path.dirname(H)+'/title-screens/node_modules/playwright'
def holder():
    try: return open(MARK).read().strip() if time.time()-os.path.getmtime(MARK)<1200 else ''
    except OSError: return ''
HOLD=240; REST=62; GAP=12; use=[0.,0.,0.]  # house rule: the card at most 4 minutes at a time, then free for a minute; use = taken at, given back at, seconds held since the last full rest
def quiet():  # quiet.txt: '2026-12-28 05:35 05:45' (Mac time): the card stays free then, or until a run has begun in nerys-heart; nothing starts that could still hold it at the first of the two
    try: d,a,b=open(H+'/quiet.txt').read().split(); a,b=[time.mktime(time.strptime(d+' '+x,'%Y-%m-%d %H:%M')) for x in (a,b)]
    except (OSError,ValueError): return False
    return a-HOLD-10<time.time()<b and not any(os.path.getmtime(f)>a for f in glob.glob(os.path.dirname(H)+'/nerys-heart/runs/*log*.jsonl'))
def take():
    if use[1]:
        if time.time()-use[1]<REST and use[2]>100: time.sleep(max(0,REST-(time.time()-use[1])))  # the next order may not fit any more
        elif time.time()-use[1]<GAP: time.sleep(GAP-(time.time()-use[1]))  # a gap after every order: whoever waits gets the card
        if time.time()-use[1]>=REST: use[2]=0
    while True:
        while quiet() or holder() not in ('',ME): time.sleep(.4)
        if holder()=='':  # an old mark (20 minutes) or an empty one is taken away first
            try:
                if os.path.exists(MARK) and time.time()-os.path.getmtime(MARK)>5: os.remove(MARK)
                f=os.open(MARK,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(f,ME.encode()); os.close(f)  # only one can create it: two names can no longer mix
            except OSError: time.sleep(.4); continue
        time.sleep(.6)
        if holder()==ME: use[0]=time.time(); return
def give():
    if holder()==ME: os.remove(MARK)
    if use[0]: use[1]=time.time(); use[2]+=use[1]-use[0]; use[0]=0
def left(): return HOLD-use[2]-(time.time()-use[0]) if use[0] else HOLD
def breathe(need):  # between the parts of a long order: gives the card back for a minute when the next part may not fit
    if use[0] and left()<need: give(); use[2]=HOLD; take()
def run(a,sec,keep=5000,**e):
    try: r=subprocess.run(a,cwd=R,capture_output=True,text=True,timeout=max(20,min(sec,left())),env={**os.environ,'CHROME':'1','PW':PW,'NODE_PATH':os.path.dirname(PW),**e}); return (r.stdout+r.stderr)[-keep:].replace(H+'/','')
    except subprocess.TimeoutExpired: return 'too slow, stopped: the graphics card may be held 4 minutes at most. Order it again later or in smaller parts (fewer scenes, fewer seconds).\n'
def two(jobs):
    with ThreadPoolExecutor(2) as x: return list(x.map(lambda f:f(),jobs))
def errors(l): return '\n'.join(sorted({y for x in l for y in x.split('\n') if y.strip() and y!='no errors'}))[:3000] or 'no errors'
def halves(l): return [x for x in (l[::2],l[1::2]) if x]
def stamp(names,size): return json.dumps([[json.load(open(T+'/scenes.json'))[n] for n in names],size])
FREE=5e9  # bytes: films and series start only with this much room on the disk
def short(): return os.path.exists(H+'/DISK-SHORT') or shutil.disk_usage(H).free<FREE
def deny(a):
    # Little room on the disk: no films and no series, only one small strip or one small picture at a time. Said at once, without waiting for the graphics card.
    if not a or not short(): return ''
    k,rest=a[0],a[1:]; num=[x for x in rest if re.fullmatch(r'\d+(\.\d+)?',x)]; L=[x for x in rest if x!='phone' and x not in num]
    if k in ('film','calm','big','switch') or k=='shots' and len(L)!=1 or k=='strip' and ('phone' in rest or len(num)<2 or float(num[1])>4) or shutil.disk_usage(H).free<1.5e9:
        return 'disk is short (%.1f GB free, 5 needed), wait: no films, no big pictures, no series for now. Go on with the code. Allowed: strip NAME FROM SECONDS with SECONDS at most 4 (it comes out small, 844 wide), shots NAME (one scene), read, time, rules, count.'%(shutil.disk_usage(H).free/1e9)
def work(a):
    k=a[0]; rest=a[1:]; phone='phone' in rest; S=json.load(open(T+'/scenes.json')); num=[x for x in rest if re.fullmatch(r'\d+(\.\d+)?',x)]; L=[x for x in rest if x!='phone' and x not in num]
    if k not in ('shots','big','film','strip','calm','switch','read','time','rules','count') or any(x not in S for x in L): return 'order not understood: '+' '.join(a)[:200]
    small=short()
    s=run(['node','tools/build.js','02','--out',H+'/now'],90)
    if not os.path.exists(NEW+'/index.html') or 'Error' in s: return 'THE LEVEL DOES NOT BUILD\n'+s
    g='phone' if phone else 'computer'; e={'PHONE':'1'} if phone else {}
    if k=='count': return f'{sum(len(f) for _,_,f in os.walk(NEW))} files, today {sum(len(f) for _,_,f in os.walk(OLD))}, at most 512'
    if k=='rules': return run(['bash','tests/same.sh',OLD,NEW,'seeds=1','seconds=15','games=1'],900)
    if k in ('shots','big'):
        L=L or (list(S) if k=='shots' else ['tents','wade','herd','mown']); size='2880x1326' if k=='big' else '844x390' if phone else '1280x590'; new=f'{H}/out/{"big-png" if k=="big" else g}'; old=f'{H}/before/{"big" if k=="big" else g}'; os.makedirs(old,exist_ok=True)
        def lack(n):  # today's picture is taken again only when the scene itself has changed
            f=f'{old}/{n}.txt'; return not os.path.exists(f'{old}/{n}.png') or not os.path.exists(f) or open(f).read()!=stamp([n],size)
        M=[n for n in L if lack(n)]; r=two([lambda x=x:run(['node',T+'/shoot.js',OLD,old,size,','.join(x)],280,**e) for x in halves(M)]+[lambda x=x:run(['node',T+'/shoot.js',NEW,new,size,','.join(x)],280,**e) for x in halves(L)])
        for n in M: open(f'{old}/{n}.txt','w').write(stamp([n],size))
        o='out/big' if k=='big' else f'out/pairs-{g}'; q=run([PY,T+'/pictures.py','quarters' if k=='big' else 'pairs',old,new,f'{H}/{o}',*L],200)
        if k=='big': shutil.rmtree(new,ignore_errors=True)
        return errors(r)+'\n'+q+o+'/: '+' '.join(L)
    if k in ('film','calm'):
        n=L[0] if L and k=='film' else 'calm' if k=='calm' else 'wade'; d=f'{H}/out/film-'; w='-phone' if phone else ''; o=['1.5','60'] if k=='calm' else ['6','30']; 
        def one(v,t): shutil.rmtree(f'{d}{t}{w}/{n}',ignore_errors=True); return run(['node',T+'/film.js',v,f'{d}{t}{w}','1280x590' if k=='calm' else '1180x542',n,*o],280,**e)
        r=errors([one(OLD,'today'),one(NEW,'now')]); A,B=f'{d}today{w}/{n}',f'{d}now{w}/{n}'
        breathe(60); q=run([PY,T+'/pictures.py','flicker',A,B],100) if k=='calm' else run([PY,T+'/pictures.py','moments',A,B,f'{d}{n}{w}.jpg'],100)+f'12 moments, today left, now right: out/film-{n}{w}.jpg'
        for x in (A,B): shutil.rmtree(x,ignore_errors=True)  # the sheet is made: the single pictures go
        return r+'\n'+q
    if k=='strip':
        n=L[0] if L else 'walk'; at=float(num[0]) if num else 0; sec=min(20,float(num[1])) if len(num)>1 else 12; w='-phone' if phone else ''; d=f'{H}/out/strip{w}'; shutil.rmtree(f'{d}/{n}',ignore_errors=True)
        r=run(['node',T+'/film.js',NEW,d,'844x390' if phone or small else '1600x736',n,str(sec),'60'],580,**e)
        for f in glob.glob(f'{d}/{n}*-from*.jpg'): os.remove(f)
        q=run([PY,T+'/beside.py',f'{d}/{n}',str(at),H+'/ref',f'{d}/{n}'],200); shutil.rmtree(f'{d}/{n}',ignore_errors=True)
        return r+q+f'The single pictures are deleted now (the disk was full). They are all in the film: python3 repo/cereal/tools/frames.py {n}{" phone" if phone else ""} FIRST STEP COUNT puts some back as out/strip{w}/{n}/0000.jpg, same numbers as before'
    if k=='switch':
        L=['tents','herd','boss1']; r=two([lambda:run(['node',T+'/shoot.js',OLD,H+'/out/switch-old','1280x590',','.join(L)],280),lambda:run(['node',T+'/shoot.js',NEW,H+'/out/switch-new','1280x590',','.join(L)],280,FIELD='today')])
        return errors(r)+'\n'+run([PY,'-c',"import sys\nimport numpy as np\nfrom PIL import Image\nfor n in sys.argv[3:]:\n a,b=(np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(int) for d in sys.argv[1:3]); d=abs(a-b).max(2); print(n,'points that differ by more than 8: %.2f %%'%(100*(d>8).mean()))",H+'/out/switch-old',H+'/out/switch-new',*L],60)
    if k=='read':
        L=L or ['town','tents','wade','yard','herd','mown','night','red','boss1','boss2','boss3']; x=','.join(L); r=two([lambda v=v:run(['node',T+'/read.js',v,'844x390' if phone else '1280x590',x],290,9000,**e) for v in (OLD,NEW)])
        try: A,B=(json.loads(y.strip().split('\n')[-1]) for y in r)
        except Exception: return 'read.js failed\n'+'\n'.join(r)
        return ''.join(y for y in r if 'ERRORS' in y)+f'figures against what is behind them, today > now ({g})\n'+'\n'.join('%-7s light %5.1f > %5.1f   colour %5.1f > %5.1f   area %5.2f > %5.2f %s'%(n,p['light'],q['light'],p['colour'],q['colour'],p['area'],q['area'],'' if q['light']>=p['light']*.98 and q['colour']>=p['colour']*.98 and q['area']>=p['area']*.93 else '  < TODAY IS CLEARER') for n in L for p,q in [(A.get(n),B.get(n))] if p and q)
    if phone:
        r=''
        for n,v in (('today',OLD),('now',NEW)): breathe(200); r+=f'== {n}\n'+run(['node','tests/cost.js',v,n,'slow'],290,9000)
        return r
    x=','.join(L or ['town','tents','wade','herd','mown','night','boss1','boss2','boss3']); r=[]
    for v in (OLD,NEW,NEW,OLD): breathe(70); r.append(run(['node',T+'/time.js',v,'2332x1458',x],200,9000))  # there and back: a Mac that gets warm slows both down
    try: J=[json.loads(y.strip().split('\n')[-1]) for y in r]
    except Exception: return 'time.js failed\n'+'\n'.join(r)
    m=lambda a,b,n,i:min(a[n][i],b[n][i]); return 'ms a picture, today > now (the better of two runs), 2332x1458\n'+'\n'.join('%-7s ours %4.1f > %4.1f   all %5.1f > %5.1f  (%+.1f)   orders %d > %d   thousand triangles %d > %d'%(n,m(J[0],J[3],n,0),m(J[1],J[2],n,0),m(J[0],J[3],n,1),m(J[1],J[2],n,1),m(J[1],J[2],n,1)-m(J[0],J[3],n,1),J[0][n][2],J[1][n][2],J[0][n][3]/1000,J[1][n][3]/1000) for n in J[0])
if __name__=='__main__':
    for d in ('orders','out','logs'): os.makedirs(f'{H}/{d}',exist_ok=True)
    print(time.strftime('%H:%M'),'helper ready',flush=True)
    while not os.path.exists(H+'/stop-helper'):
        for o in sorted(glob.glob(H+'/orders/*.order'),key=os.path.getmtime):
            a=[x for x in open(o).read().split('\n') if x]; os.remove(o); t=time.time()
            try:
                t1=t; s=deny(a)
                if not s: take(); t1=time.time(); s=work(a) if a else 'empty order'
            except Exception as x: s='the helper failed: %r'%x; t1=t
            finally: give()
            done=o[:-5]+'done'; open(done+'.t','w').write(s+f'\n({int(time.time()-t1)} s, waited {int(t1-t)} s)\n'); os.rename(done+'.t',done); print(time.strftime('%H:%M'),a,int(time.time()-t1),'s',s[-200:].replace('\n',' | '),flush=True)
        time.sleep(.3)
