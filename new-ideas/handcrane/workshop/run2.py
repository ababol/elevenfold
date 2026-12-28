"""run.py ID [again] : one guarded Codex run (gpt-6.3-astra, high, standard speed) for the two halves of the picked fight of level 9 (ivory = the hand, hoist = the cranes). It may write only in its own folder level-9-new/ID. Prompt = runs/COMMON2.md + ID.md with the pictures of runs/show2/; again = a further round in the same conversation from runs/ID-again.md with the pictures in runs/ID-show/.
Only the weekly allowance: starts below 88 %, stopped at 90 %, when the paid credit balance moves, or after 150 minutes. Waits while eight Astra runs are active on this Mac."""
import subprocess,os,time,sys,json,signal,glob,fcntl
H=os.path.dirname(os.path.abspath(__file__)); n=sys.argv[1]; again=len(sys.argv)>2; k=len(glob.glob(f'{H}/runs/{n}-log*.jsonl'))+1; assert n in('ivory','hoist','darts','piano'); D=f'{H}/{n}'
def used():
    best=None
    def when(f):
        try: return os.path.getmtime(f)
        except OSError: return 0
    for i,f in enumerate(sorted(glob.glob(os.path.expanduser('~/.codex/sessions/*/*/*/*.jsonl')),key=when,reverse=True)):
        if i>=24 and best: break
        with open(f,'rb') as h:
            h.seek(max(0,os.path.getsize(f)-600000)); L=h.read().decode(errors='ignore').split('\n')
        for l in L:
            if '"rate_limits"' in l and len(l)<20000:
                try:
                    j=json.loads(l); r=j['payload'].get('rate_limits')
                    if r and r.get('primary') and (not best or j['timestamp']>best[0]): best=(j['timestamp'],r)
                except Exception: pass
    r=best[1]; return best[0],max(w['used_percent'] for w in (r['primary'],r.get('secondary')) if w),r['credits']['balance']
lock=open(f'{H}/runs/{n}.lock','w')
try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
except OSError: sys.exit('NOT STARTED: this one already runs')
gate=open(f'{H}/runs/start.lock','w'); fcntl.flock(gate,fcntl.LOCK_EX) # one after the other, so that the count below is right
active=lambda: len([l for l in subprocess.run(['ps','-Ao','command'],capture_output=True,text=True).stdout.split('\n') if l.startswith('codex exec')])
while active()>=8: time.sleep(10)
u0=used(); print(time.strftime('%H:%M'),n,'try',k,'before',u0,flush=True)
if u0[1]>=88: sys.exit('NOT STARTED: allowance')
b=['-m','gpt-6.3-astra','-c','model_reasoning_effort="high"','-c','service_tier="default"','--skip-git-repo-check','--json','-o',f'{H}/runs/{n}-last{k}.txt']; pics=lambda d:[x for f in sorted(glob.glob(f'{H}/runs/{d}/*.jpg')) for x in ('-i',f)]
if again: p=open(f'{H}/runs/{n}-again.md').read(); c=['codex','exec','resume']+b+['-c','sandbox_mode="workspace-write"']+pics(n+'-show')+[open(f'{H}/runs/{n}-thread.txt').read().strip(),'-']
else: p=''.join(open(f'{H}/runs/{x}.md').read() for x in ('COMMON2',n)); c=['codex','exec']+b+['-s','workspace-write','-C',D]+pics('show2')+['-']
P=f'{H}/runs/{n}-prompt{k}.txt'; open(P,'w').write(p); L=f'{H}/runs/{n}-log{k}.jsonl'; t=time.time(); p=subprocess.Popen(c,stdin=open(P),stdout=open(L,'w'),stderr=open(f'{H}/runs/{n}-err{k}.txt','w'),cwd=D,start_new_session=True); why='finished'; last=u0; saved=False
time.sleep(8); fcntl.flock(gate,fcntl.LOCK_UN)
while p.poll() is None:
    time.sleep(4); u=used()
    if not saved:
        for l in open(L):
            if '"thread.started"' in l: open(f'{H}/runs/{n}-thread.txt','w').write(json.loads(l)['thread_id']); saved=True
    if u[1]!=last[1]: print(n,int(time.time()-t),'s',u,flush=True)
    last=u
    if u[1]>=90 or u[2]!=u0[2] or time.time()-t>9000:
        why='STOPPED by the guard'; os.killpg(p.pid,signal.SIGTERM); time.sleep(3)
        if p.poll() is None: os.killpg(p.pid,signal.SIGKILL)
        break
print(time.strftime('%H:%M'),n,'try',k,why,'exit',p.poll(),int((time.time()-t)/60),'min',used(),flush=True)
