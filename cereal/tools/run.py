"""run.py [round2] : one guarded Codex run (model from the variable MODEL, high, standard speed), allowed to write only in this folder. Prompt = TASK.md; with a name: a further round in the same conversation, from repo/cereal/brief/NAME.md, whose first line may name pictures (\"pictures: out/a.jpg out/b.jpg\", places from this folder). Starts below 92 % of the weekly allowance; stopped at 93 %, when the paid credit balance moves, or after 180 minutes."""
import subprocess,os,time,sys,json,signal,glob
H=os.path.dirname(os.path.abspath(__file__)); n='cereal'; again=len(sys.argv)>1; k=len(glob.glob(f'{H}/runs/{n}-log*.jsonl'))+1
def used():
    best=None
    def when(f):
        try: return os.path.getmtime(f)
        except OSError: return 0
    for i,f in enumerate(sorted(glob.glob(os.path.expanduser('~/.codex/sessions/*/*/*/*.jsonl')),key=when,reverse=True)):
        if i>=24 and best: break  # the newest files may hold no reading yet: then look further back
        with open(f,'rb') as h:
            h.seek(max(0,os.path.getsize(f)-600000)); L=h.read().decode(errors='ignore').split('\n')
        for l in L:
            if '"rate_limits"' in l and len(l)<20000:
                try:
                    j=json.loads(l); r=j['payload'].get('rate_limits')
                    if r and r.get('primary') and (not best or j['timestamp']>best[0]): best=(j['timestamp'],r)
                except Exception: pass
    r=best[1]; return best[0],max(w['used_percent'] for w in (r['primary'],r.get('secondary')) if w),r['credits']['balance']
u0=used(); print(time.strftime('%H:%M'),n,'try',k,'before',u0,flush=True)
if u0[1]>=92: sys.exit('NOT STARTED: allowance')
os.makedirs(H+'/runs',exist_ok=True)
b=['-m',os.environ['MODEL'],'-c','model_reasoning_effort="high"','-c','service_tier="default"','--skip-git-repo-check','--json','-o',f'{H}/runs/{n}-last{k}.txt']
if again:
    p=open(f'{H}/repo/cereal/brief/{sys.argv[1]}.md').read(); first,_,rest=p.partition('\n'); pics=first.split()[1:] if first.startswith('pictures:') else []; p=rest if pics else p
    c=['codex','exec','resume']+b+['-c','sandbox_mode="workspace-write"']+[x for f in pics if os.path.exists(f'{H}/{f}') for x in ('-i',f'{H}/{f}')]+[open(f'{H}/runs/{n}-thread.txt').read().strip(),'-']
else:
    p=open(f'{H}/TASK.md').read()
    c=['codex','exec']+b+['-s','workspace-write','-C',H]+[x for f in ('ref/r01-4s.jpg','ref/r03-27s.jpg','ref/r04-63s.jpg','ref/r06-139s.jpg','ref/r07-141s.jpg','ref/motion-2s-6-pictures-a-second.jpg','before/tents.jpg','before/mown.jpg') for x in ('-i',f'{H}/{f}')]+['-']
P=f'{H}/runs/{n}-prompt{k}.txt'; open(P,'w').write(p); L=f'{H}/runs/{n}-log{k}.jsonl'; t=time.time(); p=subprocess.Popen(c,stdin=open(P),stdout=open(L,'w'),stderr=open(f'{H}/runs/{n}-err{k}.txt','w'),cwd=H,start_new_session=True); why='finished'; last=u0; saved=False
while p.poll() is None:
    time.sleep(4); u=used()
    if not saved:
        for l in open(L):
            if '"thread.started"' in l: open(f'{H}/runs/{n}-thread.txt','w').write(json.loads(l)['thread_id']); saved=True
    if u[1:]!=last[1:]: print(n,int(time.time()-t),'s',u,flush=True)
    last=u
    if u[1]>=93 or u[2]!=u0[2] or time.time()-t>10800:
        why='STOPPED by the guard'; os.killpg(p.pid,signal.SIGTERM); time.sleep(3)
        if p.poll() is None: os.killpg(p.pid,signal.SIGKILL)
        break
print(time.strftime('%H:%M'),n,'try',k,why,'exit',p.poll(),int((time.time()-t)/60),'min',used(),flush=True)
