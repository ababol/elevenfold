"""all.py NN[+] NN ... : runs these levels, one at a time in this order, two if a second place is given (FIX_PLACES=2); NN+ = repair round (runs/NN-again.md). Never more than eight Astra runs on the whole Mac, none below 25 % battery without power. The picture helper runs as long as this does."""
import concurrent.futures as F,os,re,subprocess,sys,threading,time
H=os.path.dirname(os.path.abspath(__file__)); gate=threading.Lock(); os.makedirs(H+'/logs',exist_ok=True)
def runs():
    out=subprocess.run(['pgrep','-f','codex exec .*gpt-6.3-astra'],capture_output=True,text=True).stdout.split()
    return len([p for p in out if 'node' not in subprocess.run(['ps','-o','comm=','-p',p],capture_output=True,text=True).stdout])
def one(w):
    n=w[:2]; a=[n]+(['again'] if w.endswith('+') else [])
    with gate:
        while runs()>=8: time.sleep(5)
        s=subprocess.run(['pmset','-g','batt'],capture_output=True,text=True).stdout; pc=re.search(r'(\d+)%',s)
        if 'AC Power' not in s and pc and int(pc[1])<25: return print(n,'NOT STARTED: battery',pc[1],flush=True)
        log=f'{H}/logs/{"-".join(a)}.log'; p=subprocess.Popen(['python3','-u','run.py']+a,cwd=H,stdout=open(log,'a'),stderr=subprocess.STDOUT); print(time.strftime('%H:%M'),n,'started',flush=True); time.sleep(8)
    p.wait(); print(open(log).read()[-300:],flush=True)
if os.path.exists(H+'/stop-helper'): os.remove(H+'/stop-helper')
h=subprocess.Popen(['python3','-u','helper.py'],cwd=H,stdout=open(H+'/logs/helper.log','a'),stderr=subprocess.STDOUT)
try:
    with F.ThreadPoolExecutor(int(os.environ.get('FIX_PLACES','1'))) as e: list(e.map(one,sys.argv[1:]))
finally: open(H+'/stop-helper','w').close(); h.wait()
print('ALL DONE',flush=True)
