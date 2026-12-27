"""Takes the pictures Astra orders, outside its sandbox, two at a time. Only this one command, with checked values. Ends when 'stop-helper' exists.
'same', 'speed' and 'leave NAME [SIZE]' compare with base/01 and base/02, the builds before this work (extra.js, tests/same-pictures.sh).
Order, one value per line: film FROM TO STEP NAME [SIZE] [x,y,w,h] [joined=1,2,3] [phone]"""
import os,re,subprocess,time,glob,threading
H=os.path.dirname(os.path.abspath(__file__)); G=threading.Semaphore(2); B=threading.Lock(); ONE=threading.Lock()
def quiet(): # somebody times the game on this Mac: no pictures meanwhile (a mark older than 20 minutes is forgotten)
    while True:
        try:
            if time.time()-os.path.getmtime(os.path.dirname(H)+'/MEASURING')>1200: return
        except OSError: return
        time.sleep(2)
def answer(o,done):
    a=open(o).read().split('\n')[:-1]; os.remove(o); s='order not understood: '+' '.join(a)[:200]; num=r'\d{1,3}(\.\d{1,3})?'
    if len(a)>=5 and a[0]=='film' and all(re.fullmatch(num,x) for x in a[1:4]) and re.fullmatch(r'[\w-]{1,40}',a[4]) and all(re.fullmatch(r'\d{3,4}x\d{3,4}|\d+,\d+,\d+,\d+|joined=[\d,]*|phone',x) for x in a[5:]):
        n=(float(a[2])-float(a[1]))/max(.01,float(a[3]))+1; out=f'{H}/out/{a[4]}.jpg'
        if not 0<n<=48: s='1 to 48 pictures at a time'
        else:
            e={**os.environ,'CHROME':'1','BEST':'1'}
            for x in a[5:]:
                if x.startswith('joined='): e['JOINED']=x[7:]
                if x=='phone': e['PHONE']='1'
            size=[x for x in a[5:] if re.fullmatch(r'\d+x\d+',x)] or ['1280x720']; crop=[x for x in a[5:] if re.fullmatch(r'\d+,\d+,\d+,\d+',x)]
            with G:
                quiet(); t=time.time(); d=f'{H}/shots/{os.path.basename(done)}'
                try:
                    with B: r=subprocess.run(['node','tools/build.js','01','--out',d],cwd=H+'/repo',capture_output=True,text=True,timeout=120)
                    at=next((p for p in (d+'/01',d) if os.path.exists(p+'/index.html')),H+'/repo/build/01')
                    q=subprocess.run(['node','tests/title.js',at,*a[1:4],out,*size,*crop],cwd=H+'/repo',capture_output=True,text=True,timeout=400,env=e); s=(r.stderr+q.stdout+q.stderr)[-2500:]
                except subprocess.TimeoutExpired: s='too slow, stopped'
                subprocess.run(['rm','-rf',d])
            s+='\npicture: out/'+a[4]+'.jpg' if os.path.exists(out) and os.path.getmtime(out)>=t-1 else '\nNO PICTURE'
    elif a==['check']:
        with G:
            quiet(); d=f'{H}/shots/{os.path.basename(done)}'
            try:
                with B: r=subprocess.run(['node','tools/build.js','01','--out',d],cwd=H+'/repo',capture_output=True,text=True,timeout=120)
                q=subprocess.run(['node','tests/title-check.js',d+'/01'],cwd=H+'/repo',capture_output=True,text=True,timeout=900,env={**os.environ,'CHROME':'1'}); s=(r.stderr+q.stdout+q.stderr)[-6000:]+f'\nexit code {q.returncode}'
            except subprocess.TimeoutExpired: s='too slow, stopped'
            subprocess.run(['rm','-rf',d])
    elif a in (['same'],['speed']) or (a and a[0]=='leave' and 2<=len(a)<=3 and re.fullmatch(r'[\w-]{1,40}',a[1]) and all(re.fullmatch(r'\d{3,4}x\d{3,4}',x) for x in a[2:])):
        with G:
            quiet(); d=f'{H}/shots/{os.path.basename(done)}'; e={**os.environ,'CHROME':'1','REPO':H+'/repo'}; s=''
            def go(c,limit,**k):
                q=subprocess.run(c,cwd=H+'/repo',capture_output=True,text=True,timeout=limit,env={**e,**k}); return (q.stdout+q.stderr)[-2500:]+f'\nexit code {q.returncode}\n'
            try:
                with B:
                    for n in ('01','02') if a[0]=='same' else ('01',): s+=subprocess.run(['node','tools/build.js',n,'--out',d],cwd=H+'/repo',capture_output=True,text=True,timeout=120).stderr
                if a[0]=='same': # level 1 pixel by pixel; in level 2 small things move out of step even between two runs of one build, so there whole areas are compared (areas.py)
                    from concurrent.futures import ThreadPoolExecutor
                    sets=(('level 1, computer','01',{}),('level 1, phone','01',{'PHONE':'1'}),('level 2, computer','02',{})); subprocess.run(['rm','-rf',f'{H}/out/same'])
                    def part(j):
                        (what,n,k),i=j; q=subprocess.run(['node','tests/same-pictures.js',f'{H}/base/{n}',f'{d}/{n}',f'part={i}','of=6',f"out={H}/out/same/{what.replace(' ','').replace(',','-')}"],cwd=H+'/repo',capture_output=True,text=True,timeout=300,env={**e,'START':'100000',**k}); return what,(q.stdout+q.stderr).split('\n')
                    with ThreadPoolExecutor(3) as pool: got=list(pool.map(part,[(x,i) for x in sets for i in range(6)]))
                    wrong=False
                    for what,_,_ in sets:
                        l=[x for w,lines in got if w==what for x in lines if x]; few_points=lambda x: float((re.search(r'([\d.]+)% of the picture',x) or [0,'100'])[1])<.5; same=sum(x.startswith('same ') or x.startswith('DIFFERENT ') and few_points(x) and 'title-0' not in x for x in l); diff=[x for x in l if x.startswith('DIFFERENT ') and not x.startswith('DIFFERENT title-0') and not few_points(x)]; ill=[x for x in l if x.startswith('FAILED') or x.startswith('new:') and not x.startswith('new: 0 errors')]
                        for x in [x for x in l if x.startswith('DIFFERENT title-0')]: s+=f'{what}: the title screen itself differs, as it should\n'
                        moved=len(diff)
                        if what.startswith('level 2') and diff:
                            subprocess.run(['rm','-f']+glob.glob(f"{H}/out/same/{what.replace(' ','').replace(',','-')}/title-0-*")); q=subprocess.run(['python3',H+'/areas.py',f"{H}/out/same/{what.replace(' ','').replace(',','-')}"],capture_output=True,text=True); s+=f'{what}: {len(diff)} scenes with small moving things out of step. '+q.stdout+q.stderr; diff=[x for x in q.stdout.split('\n') if x.startswith('LOOK CHANGED')] if q.returncode==1 else diff if q.returncode else []
                        few=same+(moved if what.startswith('level 2') else len(diff))<25; wrong|=bool(diff or ill or few); s+=f"{what}: {same+moved-len(diff)} scenes the same, {len(diff)} different{', TOO FEW SCENES' if few else ''}\n"+''.join(x[:220]+'\n' for x in diff[:14]+ill)
                    s+='CHANGED OUTSIDE THE TITLE (pairs in out/same)' if wrong else 'NOTHING ELSE CHANGED'
                elif a[0]=='speed': # alone on this Mac: tell the other threads, and take no pictures of our own meanwhile
                    with ONE:
                        G.acquire(); mark=os.path.dirname(H)+'/MEASURING'
                        try:
                            quiet(); open(mark,'w').write('title-light'); time.sleep(3); s+=go(['node',H+'/extra.js','speed',H+'/base/01',d+'/01'],400)
                        finally:
                            G.release()
                            if os.path.exists(mark) and open(mark).read()=='title-light': os.remove(mark)
                else: s+=go(['node',H+'/extra.js','leave',d+'/01',f'{H}/out/{a[1]}.jpg',*a[2:]],400)
            except subprocess.TimeoutExpired: s+='too slow, stopped'
            subprocess.run(['rm','-rf',d])
    open(done+'.t','w').write(s+'\n'); os.rename(done+'.t',done)
for f in ('orders','out','shots'): os.makedirs(f'{H}/{f}',exist_ok=True)
while not os.path.exists(H+'/stop-helper'):
    for o in glob.glob(H+'/orders/*.order'):
        try: os.rename(o,o[:-5]+'busy')
        except OSError: continue
        threading.Thread(target=answer,args=(o[:-5]+'busy',o[:-5]+'done')).start()
    time.sleep(.3)
