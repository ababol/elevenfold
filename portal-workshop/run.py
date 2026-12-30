"""run.py [again.md] : one guarded Codex run (gpt-6.3-astra, high, standard speed), allowed to write only in this folder. again.md = a repair round in the same thread; "pictures: a.jpg b.jpg" on its first line attaches them. Starts below 90 % of the weekly allowance; stopped above 93 %, when the paid credit balance moves, or after 150 minutes."""
import subprocess,os,time,sys,json,signal,glob
H=os.path.dirname(os.path.abspath(__file__)); os.makedirs(H+'/runs',exist_ok=True); again=sys.argv[1] if len(sys.argv)>1 else None; k=len(glob.glob(H+'/runs/log*.jsonl'))+1
def used():
    best=None; F=sorted(glob.glob(os.path.expanduser('~/.codex/sessions/*/*/*/*.jsonl')),key=lambda f:os.path.getmtime(f) if os.path.exists(f) else 0,reverse=True)
    for i,f in enumerate(F):
        if i>=24 and best: break
        with open(f,'rb') as h: h.seek(max(0,os.path.getsize(f)-600000)); L=h.read().decode(errors='ignore').split('\n')
        for l in L:
            if '"rate_limits"' in l and len(l)<20000:
                try:
                    j=json.loads(l); r=j['payload'].get('rate_limits')
                    if r and r.get('primary') and (not best or j['timestamp']>best[0]): best=(j['timestamp'],r)
                except Exception: pass
    r=best[1]; return best[0],max(w['used_percent'] for w in (r['primary'],r.get('secondary')) if w),r['credits']['balance']
u0=used(); print(time.strftime('%H:%M'),'try',k,'before',u0,flush=True)
if u0[1]>=90: sys.exit('NOT STARTED: allowance')
b=['-m','gpt-6.3-astra','-c','model_reasoning_effort="high"','-c','service_tier="default"','--skip-git-repo-check','--json','-o',f'{H}/runs/last{k}.txt']
if again:
    p=open(f'{H}/{again}').read(); first,_,rest=p.partition('\n'); pics=first.split()[1:] if first.startswith('pictures:') else []; p=rest if pics else p
    c=['codex','exec','resume']+b+['-c','sandbox_mode="workspace-write"']+[x for f in pics for x in ('-i',f'{H}/{f}')]+[open(H+'/runs/thread.txt').read().strip(),'-']
else: p=open(H+'/BRIEF.md').read(); c=['codex','exec']+b+['-s','workspace-write','-C',H]+[x for f in ('where-he-stood','now-game','evening','arch','party') for x in ('-i',f'{H}/{f}.jpg')]+['-']
P=f'{H}/runs/prompt{k}.txt'; open(P,'w').write(p); L=f'{H}/runs/log{k}.jsonl'; t=time.time(); q=subprocess.Popen(c,stdin=open(P),stdout=open(L,'w'),stderr=open(f'{H}/runs/err{k}.txt','w'),cwd=H,start_new_session=True); why='finished'; last=u0; saved=bool(again); blind=0
while q.poll() is None:
    time.sleep(4)
    try: u=used(); blind=0
    except Exception: blind+=1; u=last
    if not saved:
        for l in open(L):
            if '"thread.started"' in l: open(H+'/runs/thread.txt','w').write(json.loads(l)['thread_id']); saved=True
    if u[1:]!=last[1:]: print(int(time.time()-t),'s',u,flush=True)
    last=u
    if int(time.time())%60<4:
        pw=subprocess.run(['pmset','-g','batt'],capture_output=True,text=True).stdout; m=__import__('re').search(r'(\d+)%; *(\w+)',pw)
        if m and m[2]=='discharging' and int(m[1])<=9: why='STOPPED: battery'; os.killpg(q.pid,signal.SIGTERM); break
    if blind>=15 or u[1]>93 or u[2]!=u0[2] or time.time()-t>9000:
        why='STOPPED by the guard'; os.killpg(q.pid,signal.SIGTERM); time.sleep(3); q.poll() is None and os.killpg(q.pid,signal.SIGKILL); break
print(time.strftime('%H:%M'),'try',k,why,'exit',q.poll(),int((time.time()-t)/60),'min',used(),flush=True)
