"""race.py SCENES [ROUNDS]: today, the pushed state (8c2a440) and the joined one in turns, several rounds; best and middle time of each. Fair on a Mac that gets slower meanwhile."""
import helper as h,sys,os,shutil,json,time,subprocess
h.ME='meadow-final'; R=h.H+'/repo'; W=h.H+f'/race-{os.getpid()}'; os.makedirs(W+'/src'); S=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 3
try:
    subprocess.run(f'git -C {R} archive 8c2a440 | tar -x -C {W}/src',shell=True,check=True)
    h.cpu(['node','tools/build.js','01','--copy','--out',W+'/new'],90,R); h.cpu(['node','tools/build.js','01','--copy','--out',W+'/pushed'],90,W+'/src'); shutil.rmtree(W+'/src')
    B={'today':h.OLD,'pushed':W+'/pushed/01','new':W+'/new/01'}; T={k:[] for k in B}; h.take()
    try:
        for i in range(N):
            for k in (list(B) if i%2==0 else list(B)[::-1]):
                if h.left()<30: break
                try: T[k].append(json.loads(h.run(['node',R+'/meadow/tools/time.js',B[k],'2332x1458',S],60,R,9000).strip().split('\n')[-1]))
                except Exception as e: print(k,'failed',e)
    finally: h.give()
    for s in S.split(','): print(s.ljust(7),'   '.join(f"{k} best {min(t[s][1] for t in T[k]):5.1f} all {sorted(round(t[s][1],1) for t in T[k])}" for k in B),flush=True)
finally: shutil.rmtree(W,ignore_errors=True)
